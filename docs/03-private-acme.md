# 03 — step-ca + Certbot：自己的 Let's Encrypt

```mermaid
sequenceDiagram
  participant C as Certbot
  participant S as step-ca
  participant N as Nginx
  C->>S: 申請 web.lab.test
  S-->>C: HTTP-01 challenge
  C->>N: 放驗證 token 到 shared webroot
  S->>N: HTTP GET token（container port 80）
  S-->>C: 簽發網站憑證
  C->>C: 儲存 lineage
  Note over C,N: ./lab 複製新憑證、nginx -t、reload
```

與 Phase 02 分開建一套 CA 是刻意的教學決策，可直接比較不同 Root CA 的信任結果，並避免匯入既有私鑰。step-ca 只在 Compose network 內聽 9000，沒有 host port。Certbot 使用 `REQUESTS_CA_BUNDLE` 信任它；CA 透過 Compose DNS 解析 `web.lab.test` 到 Proxy，HTTP-01 無需公開網路。Docker 下載 images 仍需網路。

```bash
./lab step-init
./lab private
./lab inspect
curl --resolve web.lab.test:8443:127.0.0.1 --cacert runtime/trust/step-root.crt \
  https://web.lab.test:8443/api/connection
```

檢視 `docker compose logs step-ca`（不要公開可能含初始密碼的 log）。預設初始化由 image entrypoint 處理，通常 leaf 24h，實際期限以 inspect 為準。此 CA 沒有設定正式簽發白名單，因此只供隔離 lab 使用。

## Root 私鑰隔離（選修，但務必理解）

初始化後 root key 預設仍在 Docker volume；這不是真正的離線 CA。可將加密 root key、初始化密碼、root 公開憑證轉移至離線媒體備份。以下僅匯出 key，路徑需換成你自己已掛載的加密媒體，不要貼到終端機或 Git：

```bash
umask 077
# 先確認 /path/to/offline-media 是真正的加密離線媒體掛載點，再替換路徑
# docker compose exec -T step-ca cat /home/step/secrets/root_ca_key > /path/to/offline-media/root_ca_key
# docker compose exec -T step-ca cat /home/step/secrets/password > /path/to/offline-media/ca-password
# cp runtime/trust/step-root.crt /path/to/offline-media/root_ca.crt
```

確認備份完整、密碼能解密、key 公鑰與 root cert 相符，才可用 `docker compose exec -T step-ca rm /home/step/secrets/root_ca_key` 移除 volume 內的 root key；之後重啟與簽發應可運作。保留 runtime 需要的 intermediate password。真正生產環境應從離線主機建立 root、簽 intermediate，而非先在常駐 CA 容器產生根私鑰。

## 換發實驗

```bash
./lab inspect
./lab renew-private --force
./lab inspect
```

兩次 serial 應不同。`renew-private` 正常不帶 `--force` 時，Certbot 只更新到達續發條件的憑證。腳本會複製 lineage 並重新載入 Nginx；不是只檢查磁碟。`--force` 僅供實驗，不要拿來排程。若要觀察正常自動化，可在 **Linux Docker host** 裝 cron（WSL/macOS 視環境而定），設定每小時執行一次：

```cron
0 * * * * cd /ABSOLUTE/PATH/certificate-lab && /bin/bash ./lab renew-private >> runtime/renew.log 2>&1
```

先手動確認同一個使用者可以執行、cron PATH 可找到 docker/openssl；替換路徑。排程不是預設開啟，切換階段前務必移除。真正生產要另加互斥鎖、故障回復、告警及監控，這裡只示範簽發/部署流程。此流程不需要將 Docker socket 掛入 Certbot container。

## CA 暫停實驗

```bash
docker compose stop step-ca
curl --resolve web.lab.test:8443:127.0.0.1 --cacert runtime/trust/step-root.crt \
  https://web.lab.test:8443/api/connection
./lab renew-private --force  # 預期失敗；舊憑證仍在
./lab step-init
./lab renew-private --force
```

網站憑證尚有效時，CA 停機不會立刻使普通 TLS 連線失效（本實驗不強制查詢線上撤銷服務）。但新憑證不能簽發，期限到達後就會失敗。這與工廠 CA 可達性直接相關。

參考：[step-ca Docker](https://hub.docker.com/r/smallstep/step-ca/)、[ACME client setup](https://smallstep.com/docs/tutorials/acme-protocol-acme-clients/)、[Certbot renew](https://eff-certbot.readthedocs.io/en/stable/using.html)。
