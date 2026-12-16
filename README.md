# Certificate Lab

從 Nginx Proxy Manager / Let's Encrypt 的使用經驗出發，理解私有 HTTPS、兩層 CA、自動換發，以及 ATAK 類型的 mTLS。新增 Astro + Starlight 學習網站；不需要 Kubernetes、資料庫或應用程式前端框架。

**這是學習環境，不是生產用 PKI。** 請使用全新測試 CA，不要匯入公司 CA 金鑰；預設只綁定 localhost。CA 與 API 不對外開放。沒有真正的設備註冊、撤銷、簽發政策及 HA。不要將測試根 CA 安裝到公司電腦。

## 看學習教材（網站）

教材以網站呈現，透過 Docker 建置與執行，主機**不需要** Node.js 或 `npm install`。

### 1. 事前檢查（只需一次）

需要 Linux / macOS（Windows 用 WSL2）、Bash、Docker Engine 與 Compose v2。用一般使用者執行：

```bash
docker compose version   # 應顯示 v2 以上
docker info              # 不應出現 permission denied
```

若出現 permission denied：`sudo usermod -aG docker "$USER"`，然後登出再登入。**不要用 `sudo ./lab`**。

### 2. 啟動

在專案根目錄（有 `lab` 這個檔案的目錄）執行：

```bash
cp -n .env.example .env   # 選用：要改 port 才需要；已有 .env 時不會覆蓋
./lab portal
```

首次建置要下載 images 與 npm 套件，需要網路，會花幾分鐘。

### 3. 開啟網站

瀏覽器開 **<http://127.0.0.1:4321>**，左側選單可切換章節。`.env` 改過 `PORTAL_PORT` 的話，以下網址的 port 要跟著換。

網站只綁定本機。若專案跑在遠端主機，先在自己的電腦建立 SSH tunnel，再開同一個網址：

```bash
ssh -L 4321:127.0.0.1:4321 使用者@主機
```

| 內容 | 網址 |
|---|---|
| 學習路線 | <http://127.0.0.1:4321/roadmap/> |
| 01 HTTP 與 Reverse Proxy | <http://127.0.0.1:4321/01-http/> |
| 02 憑證與信任 | <http://127.0.0.1:4321/02-trust/> |
| 03 兩層私有 CA | <http://127.0.0.1:4321/03-private-ca/> |
| 04 自動換發 | <http://127.0.0.1:4321/04-acme/> |
| 05 mTLS 設備身分 | <http://127.0.0.1:4321/05-mtls/> |
| 06 私有雲維運 | <http://127.0.0.1:4321/06-operations/> |
| 即時觀察台 | <http://127.0.0.1:4321/observe/> |

`docs/*.md` 的操作手冊也收錄在網站左側的「原始操作手冊」。

### 4. 關閉與再次開啟

`./lab down` 停止所有容器（含實驗容器），資料保留。下次執行 `./lab portal` 即可再開。修改教材後也是重跑 `./lab portal`。

### 打不開時

| 狀況 | 處理方式 |
|---|---|
| `runtime/...` 拒絕不符權限的操作 / `無法寫入 .../runtime` | 在專案根目錄執行 `sudo chown -R "$(id -u):$(id -g)" runtime`，再跑 `./lab portal` |
| `bind source path does not exist` | 直接用了 `docker compose up`。改用 `./lab`，它會先建立 `runtime/` 目錄 |
| `port is already allocated` | 在 `.env` 改 `PORTAL_PORT`，再跑 `./lab portal` |
| 瀏覽器連不上 | 執行 `docker compose --profile learning ps`，確認 `portal` 是 Up；否則看 `docker compose --profile learning logs portal` |

## Quick start（Linux / macOS Bash；Windows 建議 WSL2）

需要 Docker Engine + Compose v2、Bash、OpenSSL（建議 3.x）、curl。Linux 上 Docker 權限需先設定；避免用 sudo 執行整個 lab，否則生成的檔案可能變成 root 所有。Docker 本身須能拉取 images。

```bash
cp -n .env.example .env   # 僅首次需要；已有 .env 時不會覆蓋
./lab portal
./lab http
curl http://127.0.0.1:8080/api/health
```

先開 `http://127.0.0.1:4321`（若 `.env` 改過 `PORTAL_PORT`，使用該 port）閱讀六章教材、概念模擬與即時觀察台。初次建置需下載 npm 套件及 Docker images。

**只看學習網站不需要在主機安裝 Node.js 或執行 `npm install`**：`./lab portal` 會透過 Docker Compose，在容器內安裝套件、建置 Astro 並以 Nginx 提供網頁。只看網站時，執行 `./lab portal` 一個指令即可（`./lab http` 是啟動實驗目標）。

實驗目標的瀏覽器開 `http://127.0.0.1:8080`，按重新檢查會顯示實際的 Nginx 回報資料。HTTPS 練習用 `web.lab.test`：在本機 hosts 加入 `127.0.0.1 web.lab.test`，使用 `https://web.lab.test:8443`。私有 ACME 則使用 Compose 的 network alias，不依賴外部 DNS。

## Astro 學習網站

- `./lab portal`：建置網站、啟動獨立 Observer。修改教材後重跑此指令。
- `./lab stop-target`：停掉實驗 proxy / api，教學網站仍可用；再執行相應 lab 指令恢復。
- 網站進度及觀察到的指紋變化記在瀏覽器 localStorage，非實際 Git commit 或完整稽核記錄。`notes/TEMPLATE.md` 可用於 Git 學習紀錄。
- 開發教材（選用，只有需要存檔即時預覽時；主機需有 Node.js 與 npm）：先執行 `./lab portal`，再 `cd site && npm install && npm run dev`；開 `http://127.0.0.1:4322`。Dev server 的 `/observer` 轉發到預設 portal 4321；若改 PORTAL_PORT 也需改 vite 設定。原始操作手冊在 `docs/`，建置/開發前由 sync script 匯入，勿直接修改生成的 reference 目錄。
- Observer 只讀公開憑證，固定對 Compose proxy 的 80/443 發送診斷與嚴格驗證請求，不能指定任意主機、不能控制 CA 或讀取私鑰；結果不是瀏覽器信任判斷。mTLS 成功情境仍由 curl 或獨立測試瀏覽器觀察。
- GCP 私有實驗：SSH tunnel 另外加 `-L 4321:127.0.0.1:4321`。Portal 永遠綁定 loopback，不隨 LAB_BIND 改變。

## 學習順序

完整的 [ROADMAP.md](ROADMAP.md) 提供學習目標、驗收與術語表。建議從[網站版教材](#看學習教材網站)閱讀；下表是各階段對應的 Markdown 操作手冊與指令（分段方式與網站六章不同）：

| 階段 | 文件 | 主要指令 |
|---|---|---|
| 01 HTTP / HTTPS 與自簽 | [01](docs/01-http-self.md) | `./lab http`, `./lab self` |
| 02 OpenSSL 兩層私有 CA | [02](docs/02-manual-ca.md) | `./lab ca-init`, `./lab manual` |
| 03 step-ca + Certbot | [03](docs/03-private-acme.md) | `./lab step-init`, `./lab private`, `./lab renew-private --force` |
| 04 mTLS / PKCS#12 | [04](docs/04-mtls.md) | `./lab client edge-01`, `./lab mtls`, `./lab p12 edge-01` |
| 05 選修 GCP / Let's Encrypt | [05](docs/05-gcp-public.md) | `./lab public DOMAIN EMAIL staging` |

一套 Proxy 同時間只執行一種 TLS 配置；切換階段會替換它目前提供的憑證。Phase 03 使用獨立的 step-ca 根 CA，與 Phase 02 不同；Phase 04 切回 OpenSSL CA。請勿同時執行多個 `lab` 操作或在切換階段時執行排程。

```mermaid
flowchart LR
  B[Browser or curl] -->|HTTP 8080 / HTTPS 8443| P[Nginx]
  P --> W[Static Web]
  P -->|HTTP 3000| A[Node API]
  C[Certbot] -->|ACME HTTPS| S[step-ca 9000]
  S -->|HTTP-01 check| P
  C -->|Certificate files| H[Host lab script]
  H -->|Deploy and reload| P
```

## 原始碼

- `site/`：Astro + Starlight 六章互動教材、Roadmap、Observer UI。
- `observer/`：固定目標的唯讀 TLS 探測服務。
- `portal/`：獨立教學站 Nginx 配置。
- `web/`：HTML/CSS/JS，顯示真實 request 的協定、TLS 版本、mTLS 驗證狀態。
- `server/server.mjs`：Node HTTP API（無外部 npm 套件），接收 Nginx 覆寫的診斷 headers；不是可泛用的認證服務。
- `nginx/`：HTTP、TLS、mTLS 三種設定。
- `scripts/pki.sh`：OpenSSL 產生 root / issuing / leaf / client 與 P12。
- `lab`：本機操作入口，包含 Certbot ACME、部署與 reload。
- `compose.yaml`：兩個基本服務、選用的 CA 與 Certbot、獨立教學網站與 Observer。
- `runtime/`（執行後產生）：憑證、私鑰、CA 狀態匯出與 Nginx 設定，全部排除於 Git。step-ca 的資料另外存於 Docker named volume。

## 停止與 Git

`./lab down` 停止容器、保留資料。再次操作相應階段即可重啟。不要把 `docker compose down -v` 當一般停止指令：它會刪除 step-ca 的 CA 狀態；本機 runtime 不受影響，若要清除應先確認備份與取消測試根 CA 信任。

```bash
git init
git add .
git diff --cached --name-only   # 確認無 .env、runtime、私鑰或憑證
git commit -m 'feat: add certificate learning lab'
```

推送到自己的遠端 Git 前請再次檢查 staged files；`.gitignore` 不是防洩漏的完整保障。

驗證方式見 [tests/README.md](tests/README.md)。本專案刻意不使用 Kubernetes，也沒有自製 CA 管理平台。工具映像以可讀版本標籤為主，未做供應鏈安全掃描或 digest 鎖定。

## 這次 Astro 改版的驗證狀態

主機測試（真實 Nginx / Node / OpenSSL）已通過，包含 Observer 負向驗證及停機。此執行環境無 Docker 且不能下載 npm 套件，因此 Astro build、瀏覽器與 Docker 整合需自行驗收；詳見 [tests/README.md](tests/README.md)。首次成功執行 `cd site && npm install` 後建議提交 lockfile，以便 Git 重現版本。
