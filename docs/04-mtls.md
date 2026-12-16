# 04 — mTLS、設備身分與 P12

先完成 Phase 02。本階段切回 OpenSSL CA，不是 step-ca。請關閉 Phase 03 的續發排程。一般 HTTPS 是客戶端驗證 Server，mTLS 再增加 Server 驗證客戶端憑證。這就是 ATAK 類型的使用情境。

```bash
./lab client edge-01
./lab client edge-02
./lab mtls
```

先測無客戶端憑證，預期 TLS 或 HTTP 層拒絕（Nginx 可能回傳 HTTP 400 而非握手失敗）：

```bash
curl --fail --resolve web.lab.test:8443:127.0.0.1 --cacert runtime/pki/root/root.crt \
  https://web.lab.test:8443/api/connection
```

再帶上設備的 fullchain 和私鑰（curl 預設 PEM）：

```bash
curl --fail --resolve web.lab.test:8443:127.0.0.1 --cacert runtime/pki/root/root.crt \
  --cert runtime/pki/clients/edge-01/fullchain.pem --key runtime/pki/clients/edge-01/privkey.pem \
  https://web.lab.test:8443/api/connection
```

應看到 `clientVerification: SUCCESS`、subject 包含 `edge-01`、serial。改成 edge-02 可看到另一身分。驗證 HTTP 不能繞過：`curl --fail http://127.0.0.1:8080/api/connection` 預期 403。試著在合法請求加 `-H 'X-Lab-Client-Subject: fake'`，仍應看到真正的 edge-01，因為 Nginx 覆寫該 header，Node 沒有 host port。這只是信任 Proxy 的簡化模式，不能假設其他同網路容器也可信。

負向測試：把 `--cert`/`--key` 換成 `runtime/pki/self/fullchain.pem`/`runtime/pki/self/privkey.pem`，應被拒絕（不同簽發來源及用途）。也可以嘗試用同一 CA 的 server cert 當 client cert，預期因 EKU 不適用而失敗。

## ATAK 的 P12 概念

```bash
./lab p12 edge-01
openssl pkcs12 -in runtime/pki/clients/edge-01/edge-01.p12 -info -noout
```

輸入匯出時設定的密碼。P12 包含客戶端私鑰、leaf 和中繼憑證；另外的 `runtime/pki/root/root.crt` 是伺服器信任的根憑證公開檔。它們對應 Android App 的 client keystore 和 truststore。若瀏覽器支援，可在獨立測試 profile 匯入 P12 與測試 root，再瀏覽 mTLS 網站。完成後移除身分及根憑證。不要將 P12 傳給不應取得該設備身分的人。

**限制：** 此 lab 沒有設備註冊、角色授權、CRL/OCSP 或 per-device allowlist。只要同 CA 有效且符合 clientAuth 即可通過；重新簽一張 client cert 不會使舊 cert 自動失效。這正是生產 PKI 還需要其他管理功能的原因。

參考：[Nginx ssl_verify_client](https://nginx.org/en/docs/http/ngx_http_ssl_module.html#ssl_verify_client)。
