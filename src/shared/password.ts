/** Backend talablari bilan bir xil (accounts.validators + MinimumLengthValidator). */
export const PASSWORD_RULES = [
  { label: 'Kamida 8 belgi', test: (p: string) => p.length >= 8 },
  { label: 'Kichik harf (a–z)', test: (p: string) => /[a-z]/.test(p) },
  { label: 'Katta harf (A–Z)', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Raqam (0–9)', test: (p: string) => /\d/.test(p) },
]

export function isPasswordValid(password: string): boolean {
  return PASSWORD_RULES.every((rule) => rule.test(password))
}

export function passwordStrength(password: string): { label: string; level: number; color: string } {
  if (!password) return { label: '', level: 0, color: 'bg-slate-200' }
  if (!isPasswordValid(password)) return { label: 'Zaif', level: 1, color: 'bg-danger' }
  const strong = password.length >= 12 || /[^A-Za-z0-9]/.test(password)
  return strong ? { label: 'Kuchli', level: 3, color: 'bg-success' } : { label: "O'rtacha", level: 2, color: 'bg-warning' }
}

/** Tasodifiy kuchli parol: 12 belgi, har turdan kamida bittasi (o'xshash belgilar — 0/O, 1/l — chiqarilgan). */
export function generatePassword(): string {
  const sets = ['abcdefghijkmnpqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '-_!@#']
  const all = sets.join('')
  const random = (max: number) => crypto.getRandomValues(new Uint32Array(1))[0] % max
  const chars = sets.map((set) => set[random(set.length)])
  while (chars.length < 12) chars.push(all[random(all.length)])
  for (let i = chars.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}
