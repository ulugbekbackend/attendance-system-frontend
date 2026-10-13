# attendance-system-frontend

Attendance — xodimlar davomati tizimining web qismi (React): HR va rahbarlar uchun boshqaruv paneli,
keyinchalik boshqa web modullar ham shu repoda bo'ladi.

## Holat

Kod hali yo'q — panel keyin quriladi.

## Rejalashtirilgan stek

React 19 + TypeScript, Vite, TanStack Query, React Router, Tailwind CSS, `react-leaflet`,
API klienti backend OpenAPI sxemasidan generatsiya qilinadi (`openapi-typescript` + `openapi-fetch`).

## Bog'liq repolar

- Backend (API): `attendance-system-backend`
- Mobil ilova: `attendance-system-mobile`

## Yo'l xaritasi

Butun tizim bo'yicha (backend, web panel, mobil ilova):

- ✅ **Poydevor** — Django API skeleti, yuz servisi, Docker, CI
- 🟡 **MVP** — ✅ ma'lumotlar modeli va admin · ⬜ yuzni tanish servisi · ⬜ check-in / check-out API · ⬜ mobil ilova · ⬜ bitta filialda pilot
- ⬜ **Ishonchlilik** — rasm bilan aldashdan himoya (liveness), yuk testi, xatolarni kuzatish
- ⬜ **Boshqaruv paneli** — HR va rahbarlar uchun web panel
- ⬜ **Avtomatlashtirish** — kelmaganlarni avtomatik belgilash, oylik Excel tabel, Telegram xabarlari
