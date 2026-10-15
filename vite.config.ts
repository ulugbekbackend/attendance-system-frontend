import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// Backend manzili — `.env` dagi VITE_API_URL (src/shared/api/client.ts). Backend'da CORS_ALLOWED_ORIGINS ga
// panel manzili (masalan http://localhost:5173) qo'shilgan bo'lishi kerak.
export default defineConfig(({ mode }) => {
  // Prefikssiz o'qiladi: DEV_ALLOWED_HOSTS faqat dev server uchun, brauzer kodiga tushmaydi.
  const env = loadEnv(mode, '.', '')
  const allowedHosts = (env.DEV_ALLOWED_HOSTS ?? '')
    .split(',')
    .map((host) => host.trim())
    .filter(Boolean)
  return {
    plugins: [react(), tailwindcss()],
    server: { port: 5173, allowedHosts },
  }
})
