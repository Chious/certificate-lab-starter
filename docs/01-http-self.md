# 01 — HTTP、HTTPS、自簽憑證

**目標：** HTTPS 有加密，但還需要驗證對方是誰。先不碰 CA Server。

```bash
./lab http
curl -s http://127.0.0.1:8080/api/connection
./lab self
./lab inspect
```

先看 HTTP 回報 `protocol: http`，TLS version 為空。再看 inspect 的 subject 和 issuer 一樣（自簽）。以下預期第一條失敗、第二條成功，兩者皆連到同一個 Nginx；`--resolve` 同時指定 DNS 對應，不需改 hosts。

```bash
curl --resolve web.lab.test:8443:127.0.0.1 https://web.lab.test:8443/api/connection
curl --resolve web.lab.test:8443:127.0.0.1 \
  --cacert runtime/pki/self/fullchain.pem https://web.lab.test:8443/api/connection
```

第二條是明確信任這張自簽 leaf（部分 TLS 後端不接受 leaf 作為 trust anchor，遇到此情況直接進 Phase 02）；不是略過驗證。瀏覽器可能仍出現錯誤，無須點選忽略警告。不要用 `curl -k` 作為驗收。

觀察 HTTPS 回報的 TLS 版本、cipher，和後端 HTTP 欄位。Nginx 已經完成 TLS termination，Node API 不持有私鑰。

進階：`openssl x509 -in runtime/pki/self/fullchain.pem -text -noout` 查看 SAN、有效期間、key usage。`./lab inspect` 檢視的是線上端點而非本機檔案，但不執行信任驗證。

**反思：** 為何未信任憑證的連線不能當作安全的 HTTPS？換發自簽 leaf 後原本明確信任它的客戶端會怎樣？
