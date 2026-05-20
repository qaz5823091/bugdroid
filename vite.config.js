import { defineConfig } from 'vite';

// 此專案綁定獨立子網域 (bugdroid.cppdesigns.cc),所以一律走根目錄。
// 若未來改回 user.github.io/bugdroid/ 形式,把這行改成
//   base: process.env.BASE_PATH || '/'
// 並依賴 workflow 中 actions/configure-pages 注入的 BASE_PATH。
export default defineConfig({
  base: '/',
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
