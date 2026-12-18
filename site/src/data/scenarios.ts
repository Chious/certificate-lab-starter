// 六個情境的單一資料來源：首頁、學習地圖與進度元件共用，避免同一份 Roadmap 在多處各寫一次。
export interface Scenario {
  no: string;
  slug: string;
  title: string;
  scale: string;
  problem: string;
  /** 讀者完成後應該能自己解釋的機制，不是要安裝的工具清單。 */
  focus: string;
}

export const scenarios: Scenario[] = [
  { no: '01', slug: '01-public-blog', title: '部署自己的網站', scale: '單一 VM · 公開網路',
    problem: '把網站放上 VM，讓別人能用網域、安全地瀏覽。',
    focus: 'IP、Port、DNS、HTTP、HTTPS' },
  { no: '02', slug: '02-multi-service', title: '一台主機提供多個服務', scale: '單一 VM · 多個應用程式',
    problem: '一個 IP、一個 443，多個子網域怎麼透過同一個 Proxy 存取不同服務？',
    focus: '子網域分流、Host 與 SNI、公開 CA 的 ACME 發證' },
  { no: '03', slug: '03-private-cloud', title: '建立公司私有雲', scale: '一台 VM · 多個內部服務',
    problem: "內部系統不對外公開，Let's Encrypt 幫不上忙，憑證要從哪裡來？",
    focus: '信任來源、私有 CA、簽發與換發' },
  { no: '04', slug: '04-edge-devices', title: '將私有雲延伸到邊緣裝置', scale: '原本的 VM + 一台邊緣裝置',
    problem: '服務開始分布到另一台設備，它怎麼取得憑證？設備關機後會發生什麼？',
    focus: '跨主機取得憑證、元件的依賴關係、停機影響' },
  { no: '05', slug: '05-factory', title: '管理整座智慧農場', scale: '一座智慧農場 · 多台邊緣裝置',
    problem: '設備不只一台，也不會永遠在線。怎麼掌握整座農場的狀況？',
    focus: '設備清冊、憑證總覽、離線設備、設備身分' },
  { no: '06', slug: '06-delivery', title: '交付與維運', scale: '長期維運 · 人員交接',
    problem: '把前面理解的機制轉化為別人也能執行的政策與流程。',
    focus: '交付政策、休假前檢查、告警、故障復原' },
];
