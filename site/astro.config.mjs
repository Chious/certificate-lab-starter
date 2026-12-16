import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';
export default defineConfig({
  output: 'static',
  integrations: [
    // mermaid 必須放在 starlight 之前，``` mermaid 區塊才會被轉成圖表（含 docs/ 匯入的原始手冊）。
    mermaid({ autoTheme: true, mermaidConfig: { flowchart: { curve: 'basis' }, sequence: { mirrorActors: false } } }),
    starlight({
      title: 'Certificate Lab',
      defaultLocale: 'root',
      locales: { root: { label: '繁體中文', lang: 'zh-TW' } },
      customCss: ['./src/styles/lab.css'],
      sidebar: [
        { label: '開始學習', items: [
          { label: '學習路線', slug: 'roadmap' },
          { label: '整體架構', slug: 'architecture' },
          { label: '即時觀察台', slug: 'observe' },
        ] },
        { label: '六個章節', items: [
          { label: '01 · HTTP 與 Reverse Proxy', slug: '01-http' },
          { label: '02 · 憑證與信任', slug: '02-trust' },
          { label: '03 · 兩層私有 CA', slug: '03-private-ca' },
          { label: '04 · 自動換發', slug: '04-acme' },
          { label: '05 · mTLS 設備身分', slug: '05-mtls' },
          { label: '06 · 私有雲維運', slug: '06-operations' },
        ] },
        { label: '原始操作手冊', collapsed: true, autogenerate: { directory: 'reference' } },
      ],
    }),
  ],
  vite: { server: { proxy: { '/observer': { target: 'http://127.0.0.1:4321', changeOrigin: true } } } },
});
