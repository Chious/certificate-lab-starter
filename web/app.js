const fields = {protocol:'外部協定',tlsVersion:'TLS 版本',cipher:'加密套件',clientVerification:'客戶端驗證',clientSubject:'客戶端身分',clientSerial:'客戶端憑證序號',upstream:'內部連線',time:'檢查時間'};
async function refresh(){
  const status=document.querySelector('#status');
  const details=document.querySelector('#details');
  details.replaceChildren();
  try {
    const response=await fetch('/api/connection',{cache:'no-store'});
    if(!response.ok) throw new Error(`HTTP ${response.status}`);
    const data=await response.json();
    for(const [key,label] of Object.entries(fields)){
      const row=document.createElement('div'), dt=document.createElement('dt'), dd=document.createElement('dd');
      dt.textContent=label; dd.textContent=data[key]??'—'; row.append(dt,dd);details.append(row);
    }
    status.textContent='API 可達；瀏覽器協定：'+location.protocol;
    document.querySelector('#protocol').textContent=`→ ${data.protocol.toUpperCase()} →`;
  } catch(error){ status.textContent='API 無法取得：'+error.message; }
}
document.querySelector('#refresh').addEventListener('click',refresh);refresh();
