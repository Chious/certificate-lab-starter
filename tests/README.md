# 驗證與限制

## 已執行的測試

建立此專案的環境已執行 Bash 語法檢查、Node JS 語法檢查、Compose YAML 解析與 `python3 tests/host-smoke.py`。主機有 OpenSSL 3.5、Node 22、Nginx、curl；未提供 Docker Engine。

Host smoke test 會在暫存目錄建立獨立 CA，以真實 Nginx、Node、curl 測試（只改 port/path，不使用 Docker）：

- Root / intermediate / server / client 產生、用途驗證與移出根私鑰後換發。
- HTTP 反代與自簽憑證的信任失敗／成功。
- 私有 TLS 正向與錯誤 hostname、錯誤 CA 的負向驗證。
- Nginx reload 後實際對外 serial 改變，原根 CA 繼續可用。
- mTLS 正確客戶端、無憑證拒絕、HTTP 不可繞過、偽造 header 被覆寫、server EKU 不可用作 client。

## 仍需在 Docker 環境驗收

Compose image pull、container DNS/volume permissions、step-ca 初始化與 ACME 簽發/續發、P12 匯入 Android、GCP 真實公開網域/Let's Encrypt 尚未做端到端測試。YAML 解析不等同 `docker compose config` 驗證。以下依序執行（在你自己的 Linux/macOS/WSL host）：

```bash
cp .env.example .env   # 若已設定請不要覆蓋
./lab http
docker compose --profile acme --profile tools config --quiet
curl -fsS http://127.0.0.1:8080/api/health
./lab self
./lab ca-init
./lab manual 7
./lab step-init
./lab private
./lab inspect
./lab renew-private --force
./lab inspect
./lab client edge-01
./lab mtls
./lab p12 edge-01
./lab down
```

每階段再依 docs 補做正負向 curl 測試。若 step-ca 無法初始化，先看 `docker compose logs step-ca`，如果 ACME HTTP-01 失敗，先確認 `web.lab.test` 可在 Docker network 解析、挑戰檔案權限與 Nginx 80 端口；不要使用 `--no-verify-ssl` 來掩蓋 CA 信任錯誤。正式公有 CA 需要 DNS 與 firewall，請先 staging。

## 主機測試（選用）

安裝 Python 3、Node.js、Nginx、OpenSSL、curl，執行：

```bash
bash -n lab scripts/pki.sh
node --check server/server.mjs
node --check web/app.js
python3 tests/host-smoke.py
```

此測試使用暫存目錄，不會修改 lab runtime，不需要 sudo 或對外連線。測試本身沒有模擬 Certbot 或 step-ca。

## Astro 學習網站新增的驗證

主機整合測試已擴充並實際通過：Observer HTTP-only、讀取未受信任的 peer metadata 與嚴格驗證分離、明確信任 self-signed、兩層 CA 鏈、錯誤 hostname、錯誤 CA、缺少信任錨、reload 後 leaf fingerprint 改變、mTLS 無 client cert 遭拒、Proxy 停機。另執行 docs sync、Node/Bash 語法檢查、Compose YAML 解析。

此環境無 Docker Engine，且 npm registry DNS 無法解析，因此 **Astro/Starlight 安裝及實際 build、瀏覽器互動、Compose 端到端均未驗證**。未生成 npm lockfile。首次成功安裝後，請提交 `site/package-lock.json`，再使用 `npm ci` 重現版本。原始碼保留完整依賴宣告，未以靜態 mock 冒充完成的 build。

有 Docker 的環境可執行下列驗收：

```bash
./lab portal
./lab http
curl -fsS http://127.0.0.1:4321/learn/ >/dev/null
curl -fsS 'http://127.0.0.1:4321/observer/probe?trust=system&target=lab'
./lab stop-target
curl -fsS http://127.0.0.1:4321/reference/observer/ >/dev/null
curl -fsS 'http://127.0.0.1:4321/observer/probe?trust=system&target=lab'
./lab http
```

第二次 probe 應回報 target 連線失敗（Observer HTTP API 本身仍回 200，表示探測有完成）。開啟學習地圖確認進度可保存；開啟「技術參考 › 參考實作」各頁，驗證概念模擬可操作、探測結果與 CLI 一致。若 Portal 不在 4321，請依 `.env` 調整。

網站內容可在主機直接檢查（需 Node.js）：`cd site && npm ci && npm run build`，建置應無錯誤，舊網址（如 `/roadmap/`、`/01-http/`）會產生導向新位置的頁面。
