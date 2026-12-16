# Certificate Lab — 學習路線

目標：從「申請 SSL 並把 80 改成 443」進階到能解釋誰簽發、誰信任、誰使用、誰換發，以及如何驗證新憑證真的生效。全程同一 Web/API，不用 K8s。預估 6–10 小時（個人練習估算，不含 DNS 傳播）。

## 網站版學習路線（Astro）

啟動 `./lab portal`，在 `http://127.0.0.1:4321` 依序進行六章。原本五個實驗與指令均保留，公開憑證改成第六章選修。網站進度需自行勾選，實驗結果以真實探測及 CLI 為準。

| 章節 | 觀察元件 | 建議 Git checkpoint |
|---|---|---|
| 01 HTTP 與 Reverse Proxy | Request Flow + 真實連線 | v0.1.0 |
| 02 憑證與信任 | Trust Chain + 負向驗證 | v0.2.0 |
| 03 兩層私有 CA | Chain Inspector + 換發前後 | v0.3.0 |
| 04 ACME | 期限模擬 + 指紋觀察紀錄 | v0.4.0 |
| 05 mTLS | Identity Playground + CLI 真實驗證 | v0.5.0 |
| 06 維運與 GCP | 故障探測 + 公有憑證選修 | v1.0.0 |

每個 checkpoint 自行寫下 `notes/`、實作變更與驗收；不預建 Git tag。UI 概念模擬不代表真實憑證狀態。

## 原始實驗 Roadmap

| 階段 | 主要問題 | 操作 | 驗收 |
|---|---|---|---|
| 01 · 40–60 min | HTTPS 是什麼？ | HTTP、自簽憑證、觀察 TLS | HTTP 200；HTTPS 未信任失敗；明確信任後成功 |
| 02 · 90–120 min | 為何需要兩層 CA？ | root、issuing、CSR、SAN、手動換發 | 正確 CA/名稱成功；錯誤 CA/名稱失敗；換發後序號變化 |
| 03 · 90–150 min | 如何消除人工簽發？ | step-ca、Certbot、HTTP-01、reload | 自動申請；強制換發序號變化；CA 停機不影響尚有效網站憑證 |
| 04 · 60–90 min | ATAK 為何要匯入 P12？ | clientAuth、mTLS、P12 | 無客戶端憑證被拒；正確憑證成功；HTTP 不可繞過 |
| 05 · 60–120 min（選修） | 公有 CA 與私有 CA 差在哪？ | GCP VM、公開 DNS、Let's Encrypt | 公有憑證不需自裝根 CA（正式環境）；staging 不受信任 |

## 心智模型

```mermaid
flowchart TD
  R[Root CA: 信任起點] -->|授權簽發| I[Intermediate CA: 日常簽發]
  I -->|簽名| S[Server certificate: 網站身分]
  I -->|簽名| C[Client certificate: 設備身分]
  R -. 公開根憑證 .-> T[Client trust store]
  S --> P[Nginx]
  C --> D[Edge / ATAK]
  T --> D
  D <-->|TLS / mTLS| P
```

| 名詞 | 白話 | 實驗位置 |
|---|---|---|
| CA | 發證機構 | OpenSSL 腳本或 step-ca；Let's Encrypt 是公有 CA |
| Root CA | 最終信任來源 | 根憑證可公開，根私鑰要隔離 |
| Intermediate CA | 被授權日常發證的機構 | 用它的私鑰簽 server/client cert |
| 私鑰 | 持有身分的秘密證明 | 不應交給其他人，或放進 Git |
| CSR | 包含公鑰及申請資訊的簽名請求 | Phase 02 request.csr |
| SAN | 憑證適用的 DNS 名稱或 IP | web.lab.test；IP 要另列 IP SAN |
| Trust Store | 客戶端信任的根憑證集合 | curl --cacert；OS/browser 的 store |
| Fullchain | 網站憑證及必要的中繼憑證 | Nginx fullchain.pem；通常不傳根 |
| ACME | 自動申請/續發的協定 | Certbot → step-ca 或 Let's Encrypt |
| TLS termination | Proxy 解密後轉發 | Nginx → Node API 仍為 HTTP |
| mTLS | 伺服器與客戶端互相驗證 | Phase 04 |
| PKCS#12 | 憑證、私鑰、鏈的打包格式 | edge-01.p12 |
| Fingerprint | 對憑證內容做雜湊得到識別值 | inspect；不是私鑰或簽章 |
| PKI | 整套信任、簽發、更新、撤銷體系 | 所有階段 |

## 每階段紀錄

建議在 Git 裡另建 `notes.md`（不要貼私鑰、密碼、真實客戶資料）。紀錄「實際結果」「為何成功或失敗」「對應工作情境」。觀察 serial、issuer、SAN、notAfter、fingerprint；不要只看瀏覽器鎖頭。

## 回到 SMARTFA

- Phase 02 對應現行 OpenSSL 01–03；`install_pair` 與 Nginx reload 對應 04–06；inspect + curl 對應 07。
- Phase 03 把日常簽發移到常駐 CA，Certbot 負責申請/更新；在 Kubernetes 中可用 cert-manager 代替這部分，但此 lab 不需要它。
- Phase 04 對應 TAK client cert；可延伸到 SMB Edge 設備身分，但 mTLS 不等於業務授權。
- 現場要再討論根 CA 分發、Name Constraints / 簽發政策、撤銷、到期監控、離線可用性、備份、CA 金鑰輪替及客戶隔離。本 lab 未模擬完整生產政策。
