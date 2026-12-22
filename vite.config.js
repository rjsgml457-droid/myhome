import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const key = loadEnv(mode, process.cwd(), 'TOUR_').TOUR_API_KEY?.trim()
  // 포털은 인코딩된 키와 디코딩된 키를 둘 다 준다. 어느 쪽을 넣어도 되게 맞춘다.
  const encodedKey = key && (key.includes('%') ? key : encodeURIComponent(key))

  return {
    plugins: [react()],
    server: {
      proxy: {
        // FastAPI 백엔드. '/api'로만 쓰면 /api-guide 화면까지 넘어간다.
        '^/api/': 'http://127.0.0.1:8000',
        // 인증키를 브라우저에 내보내지 않으려고 개발 서버에서 붙인다.
        '/tour-api': {
          target: 'https://apis.data.go.kr',
          changeOrigin: true,
          rewrite: (path) => {
            const url = path.replace(/^\/tour-api/, '/B551011/KorService2')
            return encodedKey ? `${url}&serviceKey=${encodedKey}` : url
          },
        },
      },
    },
  }
})
