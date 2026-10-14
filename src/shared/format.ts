/** Hamma vaqtlar Toshkent bo'yicha (server Asia/Tashkent), brauzer vaqt zonasiga bog'liq emas. */
const TZ = 'Asia/Tashkent'

export function time(value?: string | null): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('uz-UZ', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(
    new Date(value),
  )
}

export function dateTime(value?: string | null): string {
  if (!value) return '—'
  const d = new Date(value)
  const day = new Intl.DateTimeFormat('ru-RU', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' }).format(d)
  return `${day} ${time(value)}`
}

/** 70 → "1 soat 10 daq", 45 → "45 daq". */
export function duration(minutes?: number | null): string {
  if (minutes == null) return '—'
  if (minutes < 60) return `${minutes} daq`
  const rest = minutes % 60
  return rest ? `${Math.floor(minutes / 60)} soat ${rest} daq` : `${minutes / 60} soat`
}

/** Bugungi sana (Toshkent) YYYY-MM-DD. */
export function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date())
}

export const WEEKDAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba']

export function phone(value: string): string {
  const d = value.replace(/\D/g, '')
  return d.length === 12 ? `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}` : value
}
