import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Backend manzili — `.env` dagi VITE_API_URL (src/shared/api/client.ts). Backend'da CORS_ALLOWED_ORIGINS ga
// panel manzili (masalan http://localhost:5173) qo'shilgan bo'lishi kerak.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
})
