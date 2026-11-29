import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // 서버 CORS가 http://localhost:5174 만 허용하므로 포트를 고정합니다.
  server: { port: 5174, strictPort: true },
  preview: { port: 5174, strictPort: true },
})
