import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 乙4試験対策アプリ Vite設定
// 静的ホスティング（サブディレクトリ配置含む）のため base: './' を指定
// 同一LAN内のスマートフォンからアクセスできるよう server.host: true を指定
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        // ベンダー・問題データ・要点資料をチャンク分割して初期読込とキャッシュ効率を最適化
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons';
          }
          if (id.includes('/src/data/questions/') || id.includes('\\src\\data\\questions\\')) {
            if (/year_202[456]/.test(id)) return 'data-questions-recent';
            if (/year_202[123]/.test(id)) return 'data-questions-mid';
            if (/year_20(17|18|19|20)/.test(id)) return 'data-questions-archive';
            if (/mock_0[123]/.test(id)) return 'data-questions-mocks';
            return 'data-questions-index';
          }
          if (id.includes('/src/data/studyGuide') || id.includes('\\src\\data\\studyGuide')) {
            return 'data-study-guide';
          }
          return undefined;
        },
      },
    },
  },
});
