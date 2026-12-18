import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';
export default defineConfig({
  output: 'static',
  // 關閉智慧引號：CJK 字型會把 ’ 排成全形，讓 Let's Encrypt 中間出現大空格。
  markdown: { smartypants: false },
  // 舊版網址（書籤、README）導向新位置，避免改版後出現 404。
  redirects: {
    '/roadmap': '/learn/',
    '/architecture': '/reference/lab/',
    '/observe': '/reference/observer/',
    '/01-http': '/reference/https/',
    '/02-trust': '/reference/trust/',
    '/03-private-ca': '/reference/private-ca/',
    '/04-acme': '/reference/renewal/',
    '/05-mtls': '/reference/device-identity/',
    '/06-operations': '/reference/troubleshooting/',
    '/reference/01-http-self': '/reference/https/',
    '/reference/02-manual-ca': '/reference/private-ca/',
    '/reference/03-private-acme': '/reference/renewal/',
    '/reference/04-mtls': '/reference/device-identity/',
    '/reference/05-gcp-public': '/reference/renewal/',
    // 技術參考重構：原六章與原始操作手冊合併為依問題撰寫的文章。
    '/reference/guided/architecture': '/reference/lab/',
    '/reference/guided/01-http': '/reference/https/',
    '/reference/guided/02-trust': '/reference/trust/',
    '/reference/guided/03-private-ca': '/reference/private-ca/',
    '/reference/guided/04-acme': '/reference/renewal/',
    '/reference/guided/05-mtls': '/reference/device-identity/',
    '/reference/guided/06-operations': '/reference/troubleshooting/',
    '/reference/manuals/01-http-self': '/reference/https/',
    '/reference/manuals/02-manual-ca': '/reference/private-ca/',
    '/reference/manuals/03-private-acme': '/reference/renewal/',
    '/reference/manuals/04-mtls': '/reference/device-identity/',
    '/reference/manuals/05-gcp-public': '/reference/renewal/',
    // 情境 04–06 重新劃分：04 改為第一台邊緣裝置，05 改為整座智慧農場（網址維持 05-factory）。
    '/learn/04-scale-out': '/learn/04-edge-devices/',
    '/learn/05-edge-devices': '/learn/05-factory/',
  },
  integrations: [
    // mermaid 必須放在 starlight 之前，``` mermaid 區塊才會被轉成圖表。
    mermaid({ autoTheme: true, mermaidConfig: { flowchart: { curve: 'basis' }, sequence: { mirrorActors: false } } }),
    starlight({
      title: 'Certificate Lab',
      defaultLocale: 'root',
      locales: { root: { label: '繁體中文', lang: 'zh-TW' } },
      customCss: ['./src/styles/lab.css'],
      // 首頁 Hero 改為專案願景與系統演進圖（只有首頁使用 hero）。
      components: { Hero: './src/components/HomeHero.astro' },
      sidebar: [
        { label: '學習專案', items: [
          { label: '學習地圖', slug: 'learn' },
          { label: '01 · 部署自己的網站', slug: 'learn/01-public-blog' },
          { label: '02 · 一台主機提供多個服務', slug: 'learn/02-multi-service' },
          { label: '03 · 建立公司私有雲', slug: 'learn/03-private-cloud' },
          { label: '04 · 將私有雲延伸到邊緣裝置', slug: 'learn/04-edge-devices' },
          { label: '05 · 管理整座智慧農場', slug: 'learn/05-factory' },
          { label: '06 · 交付與維運', slug: 'learn/06-delivery' },
        ] },
        { label: '我的實作紀錄', items: [
          { label: '架構演進', slug: 'journal/evolution' },
          { label: '實驗與決策', slug: 'journal/decisions' },
        ] },
        { label: '入門補充', items: [
          { label: '第一次使用遠端主機', slug: 'reference/first-vm' },
          { label: '網域與 DNS 是怎麼找到網站的？', slug: 'reference/first-site-dns' },
          { label: '第一個 HTTPS 網站背後發生了什麼？', slug: 'reference/first-site-https' },
        ] },
        { label: '理解背後的原理', items: [
          { label: '為什麼網站需要 HTTPS？', slug: 'reference/https' },
          { label: '瀏覽器為什麼相信一個網站？', slug: 'reference/trust' },
          { label: '公司如何自己簽發憑證？', slug: 'reference/private-ca' },
          { label: '憑證到期了怎麼辦？', slug: 'reference/renewal' },
          { label: '如何確認是哪台設備在連線？', slug: 'reference/device-identity' },
        ] },
        { label: '遇到問題時', items: [
          { label: '常見錯誤與排查', slug: 'reference/troubleshooting' },
          { label: '工具與指令速查', slug: 'reference/commands' },
          { label: '連線觀察工具', slug: 'reference/observer' },
        ] },
        { label: '延伸研究', items: [
          { label: '官方文件與技術文章', slug: 'reference/resources' },
          { label: '參考實作與 Source Code', slug: 'reference/lab' },
        ] },
      ],
    }),
  ],
  vite: { server: { proxy: { '/observer': { target: 'http://127.0.0.1:4321', changeOrigin: true } } } },
});
