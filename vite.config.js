import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // 개발 서버가 /api 요청을 백엔드로 중계한다.
      // 브라우저 입장에서는 동일 출처라 CORS가 발생하지 않고,
      // 서버가 내려주는 상대 경로(/api/covers/...)도 그대로 동작한다.
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
});