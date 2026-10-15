# attendance-system-frontend

Attendance — xodimlar davomati tizimining web qismi: HR, menejer va adminlar uchun **boshqaruv paneli**.
Keyinchalik boshqa web modullar ham shu repoda (`src/modules/<nom>/`) bo'ladi.

## Boshqaruv paneli (`/admin`)

| Sahifa | Nima bor |
|---|---|
| Bosh sahifa | Sana va filial bo'yicha: ish kuni, kelganlar, kechikkanlar, kelmaganlar, ketganlar; kunlik jadval (kelish selfisi bilan, holat bo'yicha filtr) |
| Hisobot | Tanlangan davr (≤ 62 kun): kechikishlar soni va daqiqalari, kelmagan kunlar, erta ketishlar, o'rtacha kelish vaqti — jami va har xodim bo'yicha |
| Shubhali urinishlar | Rad etilgan kelish / ketish / yuz ro'yxati urinishlari: sabab, masofa, GPS aniqligi, dalil rasmi |
| Xodimlar | Qidiruv, qo'shish (telefon + parol), tahrirlash, parolni yangilash, yuz ro'yxatini ochish / yopish / qayta o'rnatish, deaktiv qilish va qayta faollashtirish |
| Filiallar | Koordinata va radius (Google Maps'dan nusxalangan "lat, lng" ni joylash mumkin) |
| Smenalar | Har hafta kuni uchun ish vaqti, kechikishga ruxsat |
| Bayramlar | Umumiy yoki filialga xos bayram kunlari — shu kuni kelmagan xodim "kelmadi" deb hisoblanmaydi |
| Rozilik matni | Biometrik rozilik matni versiyalari: qoralama, tahrirlash, faol qilish (faqat admin) |

- **Kim kiradi:** menejer va admin. Menejer faqat o'ziga biriktirilgan filiallarni ko'radi; filial, smena va bayramlarni
  faqat admin o'zgartiradi; rozilik matni bo'limi faqat admin uchun.
- Biometrik rasmlar faqat himoyalangan endpoint orqali (token bilan) yuklanadi.
- Hamma vaqtlar Toshkent vaqtida ko'rsatiladi.

## Stek

React 19 + TypeScript, Vite, TanStack Query, React Router, Tailwind CSS.
API klienti backend OpenAPI sxemasidan generatsiya qilinadi (`openapi-typescript` + `openapi-fetch`).

## Ishga tushirish

Backend lokal ishlab turishi kerak (`http://localhost:8000`, `attendance-system-backend`).

```bash
cp .env.example .env # VITE_API_URL — backend manzili (standart: http://localhost:8000)
npm install
npm run dev          # http://localhost:5173/admin
```

Backend `.env` dagi `CORS_ALLOWED_ORIGINS` ga panel manzili (`http://localhost:5173`) kiritilgan bo'lishi kerak.
`VITE_API_URL` bo'sh qoldirilsa, so'rovlar panel bilan bir domenga ketadi (prod'da Nginx `/api` ni backend'ga uzatadi).
`.env` o'zgarsa — `npm run dev` / `npm run build` qayta ishga tushiriladi (qiymat build vaqtida qo'yiladi).

Menejer yoki admin hisobi bilan kiring (telefon + parol). Menejerni filialga Django admin'da biriktirasiz
(`Filiallar → menejerlar`).

## Buyruqlar

```bash
npm run gen:api      # backend sxemasidan tiplar: src/shared/api/schema.d.ts
npm run lint         # eslint
npm run typecheck    # tsc --noEmit
npm run build        # production build (dist/)
```

API o'zgarsa: `npm run gen:api` → `npm run typecheck` mos kelmagan joylarni ko'rsatadi.

## Tuzilma

```
src/
├── shared/          # api klient, auth, UI komponentlar, formatlash
└── modules/admin/   # boshqaruv paneli sahifalari
```

## Bog'liq repolar

- Backend (API): `attendance-system-backend`
- Mobil ilova: `attendance-system-mobile`

## Yo'l xaritasi

Butun tizim bo'yicha (backend, web panel, mobil ilova):

- ✅ **Poydevor** — Django API skeleti, yuz servisi, Docker, CI
- 🟡 **MVP** — ✅ ma'lumotlar modeli va admin · ✅ yuzni tanish servisi · ✅ check-in / check-out API · ✅ mobil ilova · ⬜ bitta filialda pilot
- ⬜ **Ishonchlilik** — rasm bilan aldashdan himoya (server tomonda), yuk testi, xatolarni kuzatish
- 🟡 **Boshqaruv paneli** — ✅ bosh sahifa, shubhali urinishlar, xodimlar, filiallar, smenalar · ✅ bayram kunlari, davr hisoboti, rozilik matni · ⬜ filialni xaritada tanlash
- ✅ **Undiruvchilar davomati** — ofisdan tashqarida Keldim/Ketdim (shartnoma raqami bilan), panelda tekshiruvchi tasdig'i · ⬜ Telegram xabarlari
- ⬜ **Avtomatlashtirish** — kelmaganlarni avtomatik belgilash, oylik Excel tabel, Telegram xabarlari
