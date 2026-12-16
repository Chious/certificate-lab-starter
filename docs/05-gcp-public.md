# 05 — GCP / Let's Encrypt（選修）

前四階段都可在本機免費練習。若要使用 GCP coupon，選 Compute Engine 單 VM 即可；建議 Ubuntu LTS、2 vCPU / 2–4GB RAM，台灣區域或依費用選擇。費用、優惠與公網 IPv4 額外計價依帳戶與區域而異。建立獨立 project、設定預算告警（不會自動停機），不要使用正式客戶域名或資料。

## 私有實驗在 GCP 上執行

維持 `.env` 的 localhost bind。在 VM clone repo、安裝 Docker Compose、執行 ./lab 指令。本機開 SSH tunnel（替換 VM 與帳號）：

```bash
ssh -N -L 4321:127.0.0.1:4321 -L 8080:127.0.0.1:8080 -L 8443:127.0.0.1:8443 USER@VM_IP
```

若使用 gcloud IAP，改用 `gcloud compute ssh VM --zone ZONE --tunnel-through-iap -- -N -L 4321:127.0.0.1:4321 -L 8080:127.0.0.1:8080 -L 8443:127.0.0.1:8443`；需依官方文件設定 IAM、IAP firewall。一般 SSH 則只開可信來源。從可信 SSH 通道下載 *公開* root.crt 到本機（例如 scp）；本機 hosts 指向 127.0.0.1。不要開 CA 9000 或 API 3000 對外。

## 公有憑證：對照過去的 Nginx Proxy Manager

需要自己控制的公開 DNS hostname、VM public IP、DNS A 記錄正確（移除錯誤 AAAA），HTTP-01 需要 Internet 可連到 TCP 80；TCP 443 用於 HTTPS。防火牆只開所需 port；SSH 限來源或 IAP。確認無其他 Nginx/NPM 佔用 80/443。

1. 停止私有續發排程、`./lab down`。
2. 修改 `.env` 為 `LAB_BIND=0.0.0.0`、`HTTP_PORT=80`、`HTTPS_PORT=443`。只在公開練習時使用；不要讓私有或 mTLS 階段直接暴露在網路。
3. 用你自己的網域與 email 替換下列範例。先 staging 測試，確認申請成功才 live：

```bash
./lab public YOUR.DOMAIN YOUR_EMAIL staging
./lab inspect 127.0.0.1:443 YOUR.DOMAIN
# Staging CA 不在公開信任庫，瀏覽器警告是預期，不要忽略警告。
./lab public YOUR.DOMAIN YOUR_EMAIL live
./lab inspect 127.0.0.1:443 YOUR.DOMAIN
curl https://YOUR.DOMAIN/api/connection
./lab renew-public live
```

此階段使用原生 Nginx + Certbot，讓你看到 NPM 以前幫你完成的工作。HTTP 預設保留是為了比對；正式環境通常加上 HTTP→HTTPS redirect，但 ACME challenge 仍需可達。可在 `nginx/tls.conf` 第一個 server 中將 `include ...routes.inc;` 改為 `location / { return 301 https://$host$request_uri; }`（公開 443 情境），再重新載入。生產環境應限制合法 Host 而不是直接信任任意 Host header。

此 lab 預設不開啟自動續發排程，需自行設 host cron 執行 `./lab renew-public live`，勿使用 force renewal；切回其他階段前停用。不要同時執行多個 lab 或 cron 任務。

完成後：`./lab down`、關閉不需要的 GCP 防火牆規則、刪除 VM / 任何未使用的 persistent disk / reserved IP 等資源，檢查 Billing。若還要本機實驗，把 `.env` 恢復 localhost 與 8080/8443。

參考：[Let's Encrypt HTTP-01](https://letsencrypt.org/docs/challenge-types/)、[staging](https://letsencrypt.org/docs/staging-environment/)、[GCP IAP TCP forwarding](https://cloud.google.com/iap/docs/using-tcp-forwarding)、[GCP budgets](https://cloud.google.com/billing/docs/how-to/budgets)。
