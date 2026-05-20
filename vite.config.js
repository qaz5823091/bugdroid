import { defineConfig } from 'vite';

// GitHub Pages 部署在 https://<user>.github.io/<repo>/ 之下,
// CI 會把 actions/configure-pages 算出的 base_path (例如 "/bugdroid/")
// 經由 BASE_PATH 環境變數注入。本機 dev 時 BASE_PATH 未定義,fallback 為 "/"。
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: false,
  },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
});
