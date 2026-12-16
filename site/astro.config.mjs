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
    '/architecture': '/reference/guided/architecture/',
    '/observe': '/reference/observer/',
    '/01-http': '/reference/guided/01-http/',
    '/02-trust': '/reference/guided/02-trust/',
    '/03-private-ca': '/reference/guided/03-private-ca/',
    '/04-acme': '/reference/guided/04-acme/',
    '/05-mtls': '/reference/guided/05-mtls/',
    '/06-operations': '/reference/guided/06-operations/',
    '/reference/01-http-self': '/reference/manuals/01-http-self/',
    '/reference/02-manual-ca': '/reference/manuals/02-manual-ca/',
    '/reference/03-private-acme': '/reference/manuals/03-private-acme/',
    '/reference/04-mtls': '/reference/manuals/04-mtls/',
    '/reference/05-gcp-public': '/reference/manuals/05-gcp-public/',
  },
  integrations: [
    // mermaid 必須放在 starlight 之前，``` mermaid 區塊才會被轉成圖表（含 docs/ 匯入的原始手冊）。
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
          { label: '01 · 部署自己的部落格', slug: 'learn/01-public-blog' },
          { label: '02 · 一台主機的多個服務', slug: 'learn/02-multi-service' },
          { label: '03 · 建立公司私有雲', slug: 'learn/03-private-cloud' },
          { label: '04 · 管理 20 台主機', slug: 'learn/04-scale-out' },
          { label: '05 · 建立你的第一座虛擬工廠', slug: 'learn/05-edge-devices' },
          { label: '06 · 私有雲交付及維運', slug: 'learn/06-delivery' },
        ] },
        { label: '我的實作紀錄', items: [
          { label: '架構演進', slug: 'journal/evolution' },
          { label: '實驗與決策', slug: 'journal/decisions' },
        ] },
        { label: '技術參考', items: [
          { label: '概念與工具', slug: 'reference' },
          { label: '外部學習資源', slug: 'reference/resources' },
          { label: '診斷工具：Observer', slug: 'reference/observer' },
          { label: '參考實作（原六章）', collapsed: true, items: [
            { label: '實驗環境架構', slug: 'reference/guided/architecture' },
            { label: 'HTTP 與 Reverse Proxy', slug: 'reference/guided/01-http' },
            { label: '憑證與信任', slug: 'reference/guided/02-trust' },
            { label: '兩層私有 CA', slug: 'reference/guided/03-private-ca' },
            { label: '自動換發（ACME）', slug: 'reference/guided/04-acme' },
            { label: 'mTLS 設備身分', slug: 'reference/guided/05-mtls' },
            { label: '維運與故障排查', slug: 'reference/guided/06-operations' },
          ] },
          { label: '原始操作手冊', collapsed: true, autogenerate: { directory: 'reference/manuals' } },
        ] },
      ],
    }),
  ],
  vite: { server: { proxy: { '/observer': { target: 'http://127.0.0.1:4321', changeOrigin: true } } } },
});
