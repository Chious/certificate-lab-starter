// 六個情境的單一資料來源：首頁、學習地圖與進度元件共用，避免同一份 Roadmap 在多處各寫一次。
export interface Scenario {
  no: string;
  slug: string;
  title: string;
  scale: string;
  problem: string;
  research: string;
}

export const scenarios: Scenario[] = [
  { no: '01', slug: '01-public-blog', title: '部署自己的部落格', scale: '單一 VM · 公開網路',
    problem: '把 Astro 部落格放上 VM，讓別人能用網域、安全地瀏覽。',
    research: "DNS、Reverse Proxy、Let's Encrypt" },
  { no: '02', slug: '02-multi-service', title: '一台主機的多個服務', scale: '單一 VM · 多個應用程式',
    problem: '部落格旁邊多了 API、文件站與管理後台，入口該怎麼統一？',
    research: 'Virtual Host、SNI、憑證共用、服務隔離' },
  { no: '03', slug: '03-private-cloud', title: '建立公司私有雲', scale: '多台 VM · 內部網路',
    problem: 'ERP、監控、文件、API 不能暴露到 Internet，但員工仍需安全存取。',
    research: 'Private DNS、私有 CA、信任派發、網路隔離' },
  { no: '04', slug: '04-scale-out', title: '管理 20 台主機', scale: '多服務 · 自動化維運',
    problem: '人工管理憑證開始出事，需要統一簽發、派發、換發與監控。',
    research: 'step-ca、ACME、Ansible、憑證盤點' },
  { no: '05', slug: '05-edge-devices', title: '建立你的第一座虛擬工廠', scale: '兩台 VM · 數十台虛擬設備',
    problem: '用容器模擬工廠設備：中央系統要確認資料來源、承受斷線，並能停用個別設備。',
    research: 'REST / MQTT、mTLS、離線補傳、設備註冊與撤銷' },
  { no: '06', slug: '06-delivery', title: '私有雲交付及維運', scale: '多個客戶 · 離線環境 · 長期維運',
    problem: '不同客戶、不同網域、斷網與人員交接，架構要能長期維護。',
    research: 'PKI 架構選型、信任隔離、備份、故障復原' },
];
