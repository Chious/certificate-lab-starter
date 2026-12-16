# 02 — OpenSSL 私有 CA

```mermaid
flowchart TD
  R[Root CA 私鑰: 離線保存] -->|簽一次| I[Intermediate CA 私鑰]
  I -->|簽 CSR| L[網站憑證 + 中繼鏈]
  L --> P[Nginx]
  R -. 公開根憑證 .-> B[Browser / curl]
  B -->|驗證名稱與信任鏈| P
```

```bash
./lab ca-init
./lab manual 7
./lab inspect
```

`ca-init` 會詢問根私鑰密碼多次，請輸入一致的密碼（不要放進 shell history）。根有效期 10 年、中繼 5 年、網站 7 天，縮短是為了實驗；非公司 20/10 年與 825 天政策。根 key 有密碼加密，中繼 key 為未加密的實驗用檔案，權限 0600；此腳本不提供 Name Constraints、撤銷清單或跨程序並行安全。

可將 `runtime/pki/root/root.key` 移到離線加密媒體（請保留 root.crt、備份密碼及確認能還原）；再跑 `./lab manual 7`，應仍可簽發。這驗證了中繼 CA 不需要根私鑰即可簽發。不要把 root 私鑰搬進 Proxy container。

```bash
openssl verify -CAfile runtime/pki/root/root.crt \
  -untrusted runtime/pki/issuing/ca.crt runtime/pki/server/web.lab.test/cert.pem
curl --resolve web.lab.test:8443:127.0.0.1 --cacert runtime/pki/root/root.crt \
  https://web.lab.test:8443/api/connection
# 負向測試：名稱錯誤，即使根 CA 正確也應失敗
curl --resolve wrong.lab.test:8443:127.0.0.1 --cacert runtime/pki/root/root.crt \
  https://wrong.lab.test:8443/api/connection
# 負向測試：錯誤信任來源（需先完成 Phase 01）
curl --resolve web.lab.test:8443:127.0.0.1 --cacert runtime/pki/self/fullchain.pem \
  https://web.lab.test:8443/api/connection
```

接著 `./lab inspect` 記錄序號和指紋，再 `./lab manual 7`、`./lab inspect`。序號/指紋應改變、根 CA 保持不變，curl 不需重新安裝根憑證。手動換發會重新產生 leaf 私鑰。`runtime/pki/server/web.lab.test/request.csr` 是申請書，`cert.pem` 是簽完的 leaf，`fullchain.pem` 是 leaf + intermediate；它們與 `privkey.pem` 不是同一件東西。

選修：複製 fullchain 備份後，手動將 `runtime/tls/fullchain.pem` 暫時換成單獨 leaf，執行 `docker compose exec proxy nginx -t` 及 `docker compose exec proxy nginx -s reload`；全新 curl 應因缺少 intermediate 而失敗，再執行 `./lab manual 7` 恢復。不要在真實服務做此實驗。

瀏覽器實驗（非必要）：將 root.crt 安裝到獨立測試環境的信任庫，並設定 hosts，再開 `https://web.lab.test:8443`。Chrome/Firefox/OS 的信任庫行為可能不同。完成後移除該根憑證。
