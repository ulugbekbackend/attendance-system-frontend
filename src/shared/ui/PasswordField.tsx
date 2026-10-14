import { useState } from 'react'

import { generatePassword, PASSWORD_RULES, passwordStrength } from '../password'
import { Field, Input } from './ui'

export function PasswordField({
  label = 'Parol',
  value,
  onChange,
}: {
  label?: string
  value: string
  onChange: (value: string) => void
}) {
  const [visible, setVisible] = useState(false)
  const s = passwordStrength(value)

  return (
    <Field label={label}>
      <div className="flex gap-2">
        <Input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="new-password"
          required
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          className="shrink-0 rounded-xl bg-info px-3 text-sm font-semibold text-primary"
          title={visible ? 'Yashirish' : "Ko'rsatish"}
        >
          {visible ? 'Yashirish' : "Ko'rsatish"}
        </button>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <div className="flex flex-1 gap-1">
          {[1, 2, 3].map((n) => (
            <div key={n} className={`h-1.5 flex-1 rounded-full ${n <= s.level ? s.color : 'bg-slate-200'}`} />
          ))}
        </div>
        <span className="w-16 text-right text-xs font-semibold text-muted">{s.label}</span>
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-1 text-xs">
        {PASSWORD_RULES.map((rule) => {
          const ok = rule.test(value)
          return (
            <li key={rule.label} className={ok ? 'text-success' : 'text-muted'}>
              {ok ? '✓' : '○'} {rule.label}
            </li>
          )
        })}
      </ul>
      <button
        type="button"
        className="mt-2 text-xs font-semibold text-primary hover:underline"
        onClick={() => {
          onChange(generatePassword())
          setVisible(true)
        }}
      >
        🔑 Kuchli parol yaratish
      </button>
    </Field>
  )
}
