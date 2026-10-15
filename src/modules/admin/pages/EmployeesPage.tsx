import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useOutletContext } from 'react-router'

import { api, errorText, unwrap } from '../../../shared/api/client'
import type { Employee, EmployeeType } from '../../../shared/api/types'
import { phone } from '../../../shared/format'
import {
  Badge,
  Button,
  EmptyRow,
  ErrorBox,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Spinner,
  Table,
} from '../../../shared/ui/ui'
import { isPasswordValid } from '../../../shared/password'
import { PasswordField } from '../../../shared/ui/PasswordField'
import type { AdminContext } from '../AdminLayout'

type Action = 'open-enroll' | 'close-enroll' | 'reset-face' | 'deactivate' | 'activate'

const EMPLOYEE_TYPES: Record<EmployeeType, string> = {
  office: 'Ofis xodimi',
  collector: 'Undiruvchi',
}

const ACTIONS: Record<Action, { label: string; confirm?: string }> = {
  'open-enroll': { label: "Yuz ro'yxatini ochish" },
  'close-enroll': { label: "Yuz ro'yxatini yopish" },
  'reset-face': { label: "Yuzni qayta o'rnatish", confirm: "Eski yuz ma'lumotlari o'chiriladi va xodim yuzini qaytadan ro'yxatdan o'tkazadi. Davom etasizmi?" },
  deactivate: { label: 'Deaktiv qilish', confirm: "Xodim tizimga kira olmaydi, yuz ma'lumotlari o'chiriladi (davomat tarixi qoladi). Davom etasizmi?" },
  activate: { label: 'Qayta faollashtirish', confirm: "Xodim yana tizimga kira oladi. Yuz ma'lumotlari deaktivda o'chirilgan — yuzini qaytadan ro'yxatdan o'tkazadi. Davom etasizmi?" },
}

export function EmployeesPage() {
  const { profile } = useOutletContext<AdminContext>()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [active, setActive] = useState<'true' | 'false' | 'all'>('true')
  const [type, setType] = useState<EmployeeType | ''>('')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<{ type: 'create' } | { type: 'edit' | 'password'; employee: Employee } | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const query = { page, active, ...(type ? { type } : {}), ...(search.trim() ? { search: search.trim() } : {}) }
  const employees = useQuery({
    queryKey: ['employees', query],
    queryFn: () => unwrap(api.GET('/api/v1/manage/employees/', { params: { query } })),
  })

  const action = useMutation({
    mutationFn: ({ id, kind }: { id: number; kind: Action }) => {
      const path = {
        'open-enroll': '/api/v1/manage/employees/{id}/open-enroll/',
        'close-enroll': '/api/v1/manage/employees/{id}/close-enroll/',
        'reset-face': '/api/v1/manage/employees/{id}/reset-face/',
        deactivate: '/api/v1/manage/employees/{id}/deactivate/',
        activate: '/api/v1/manage/employees/{id}/activate/',
      } as const
      return unwrap(api.POST(path[kind], { params: { path: { id } } }))
    },
    onSuccess: (_, { kind }) => {
      setMessage(`${ACTIONS[kind].label}: bajarildi`)
      queryClient.invalidateQueries({ queryKey: ['employees'] })
    },
    onError: (e) => setMessage(errorText(e)),
  })

  function run(employee: Employee, kind: Action) {
    const confirmText = ACTIONS[kind].confirm
    if (confirmText && !window.confirm(`${employee.first_name} ${employee.last_name}: ${confirmText}`)) return
    action.mutate({ id: employee.id, kind })
  }

  return (
    <>
      <PageHeader
        title="Xodimlar"
        subtitle="Login (telefon) va parolni shu yerda berasiz; xodim ilovaga shu bilan kiradi"
        actions={<Button onClick={() => setModal({ type: 'create' })}>+ Xodim qo'shish</Button>}
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <Input
          className="max-w-xs"
          placeholder="Ism, telefon yoki lavozim..."
          value={search}
          onChange={(e) => (setSearch(e.target.value), setPage(1))}
        />
        <Select className="max-w-[180px]" value={active} onChange={(e) => (setActive(e.target.value as typeof active), setPage(1))}>
          <option value="true">Faol xodimlar</option>
          <option value="false">Deaktiv qilinganlar</option>
          <option value="all">Hammasi</option>
        </Select>
        <Select className="max-w-[180px]" value={type} onChange={(e) => (setType(e.target.value as EmployeeType | ''), setPage(1))}>
          <option value="">Barcha turlar</option>
          {(Object.keys(EMPLOYEE_TYPES) as EmployeeType[]).map((key) => (
            <option key={key} value={key}>
              {EMPLOYEE_TYPES[key]}
            </option>
          ))}
        </Select>
      </div>
      {message && (
        <div className="mb-4 flex items-center justify-between rounded-xl bg-info px-4 py-3 text-sm text-primary">
          {message}
          <button onClick={() => setMessage(null)}>×</button>
        </div>
      )}
      {employees.isError && <ErrorBox>{employees.error.message}</ErrorBox>}
      {employees.isPending ? (
        <Spinner />
      ) : (
        <Table head={['Xodim', 'Filial / smena', 'Holat', 'Amallar']}>
          {employees.data?.results.length ? (
            employees.data.results.map((e) => (
              <tr key={e.id} className="align-top hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="font-semibold text-ink">
                    {e.first_name} {e.last_name}
                  </div>
                  <div className="text-xs text-muted">
                    {phone(e.phone)}
                    {e.position && ` · ${e.position}`}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div>{e.branch.name}</div>
                  <div className="text-xs text-muted">{e.shift.name}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {e.employee_type === 'collector' && <Badge tone="info">Undiruvchi</Badge>}
                    {!e.is_active && <Badge tone="neutral">Deaktiv</Badge>}
                    {e.is_enrolled ? <Badge>Yuz ro'yxatda</Badge> : <Badge tone="warning">Yuz yo'q</Badge>}
                    {e.can_enroll && <Badge tone="info">Ro'yxat ochiq</Badge>}
                    {!e.has_consent && <Badge tone="warning">Rozilik yo'q</Badge>}
                  </div>
                </td>
                <td className="px-4 py-3">
                  {!e.is_active && (
                    <Button variant="secondary" onClick={() => run(e, 'activate')}>
                      Qayta faollashtirish
                    </Button>
                  )}
                  {e.is_active && (
                    <div className="flex flex-wrap gap-1">
                      <Button variant="ghost" onClick={() => setModal({ type: 'edit', employee: e })}>
                        Tahrirlash
                      </Button>
                      <Button variant="ghost" onClick={() => setModal({ type: 'password', employee: e })}>
                        Parol
                      </Button>
                      {e.is_enrolled && (
                        <Button variant="ghost" onClick={() => run(e, 'reset-face')}>
                          Yuzni qayta o'rnatish
                        </Button>
                      )}
                      {e.can_enroll ? (
                        <Button variant="ghost" onClick={() => run(e, 'close-enroll')}>
                          Yuz ro'yxatini yopish
                        </Button>
                      ) : (
                        !e.is_enrolled && (
                          <Button variant="ghost" onClick={() => run(e, 'open-enroll')}>
                            Yuz ro'yxatini ochish
                          </Button>
                        )
                      )}
                      <Button variant="danger" onClick={() => run(e, 'deactivate')}>
                        Deaktiv
                      </Button>
                    </div>
                  )}
                </td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={4}>Xodimlar topilmadi</EmptyRow>
          )}
        </Table>
      )}
      {employees.data && employees.data.count > 50 && (
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" disabled={!employees.data.previous} onClick={() => setPage((p) => p - 1)}>
            ← Oldingi
          </Button>
          <Button variant="secondary" disabled={!employees.data.next} onClick={() => setPage((p) => p + 1)}>
            Keyingi →
          </Button>
        </div>
      )}

      {modal?.type === 'create' && <EmployeeForm branches={profile.branches} onClose={() => setModal(null)} />}
      {modal?.type === 'edit' && (
        <EmployeeForm branches={profile.branches} employee={modal.employee} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'password' && <PasswordForm employee={modal.employee} onClose={() => setModal(null)} />}
    </>
  )
}

function EmployeeForm({
  branches,
  employee,
  onClose,
}: {
  branches: { id: number; name: string }[]
  employee?: Employee
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const shifts = useQuery({ queryKey: ['shifts'], queryFn: () => unwrap(api.GET('/api/v1/manage/shifts/')) })
  const [form, setForm] = useState({
    phone: '',
    password: '',
    first_name: employee?.first_name ?? '',
    last_name: employee?.last_name ?? '',
    position: employee?.position ?? '',
    branch: String(employee?.branch.id ?? branches[0]?.id ?? ''),
    shift: String(employee?.shift.id ?? ''),
    employee_type: (employee?.employee_type ?? '') as EmployeeType | '',
  })
  const [error, setError] = useState<string | null>(null)
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value })

  const save = useMutation({
    mutationFn: () => {
      const common = {
        first_name: form.first_name,
        last_name: form.last_name,
        position: form.position,
        branch: Number(form.branch),
        shift: Number(form.shift),
        employee_type: form.employee_type as EmployeeType,
      }
      return employee
        ? unwrap(api.PATCH('/api/v1/manage/employees/{id}/', { params: { path: { id: employee.id } }, body: common }))
        : unwrap(api.POST('/api/v1/manage/employees/', { body: { ...common, phone: `+998${form.phone}`, password: form.password, can_enroll: true } }))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] })
      onClose()
    },
    onError: (e) => setError(errorText(e)),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    save.mutate()
  }

  return (
    <Modal title={employee ? 'Xodimni tahrirlash' : "Yangi xodim"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {!employee && (
          <>
            <Field label="Telefon raqami (login)">
              <div className="flex items-center gap-2">
                <span className="rounded-xl bg-info px-3 py-2.5 text-sm font-semibold text-primary">+998</span>
                <Input
                  inputMode="numeric"
                  placeholder="90 123 45 67"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 9) })}
                  required
                />
              </div>
            </Field>
            <PasswordField value={form.password} onChange={(password) => setForm({ ...form, password })} />
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Ism">
            <Input value={form.first_name} onChange={set('first_name')} required />
          </Field>
          <Field label="Familiya">
            <Input value={form.last_name} onChange={set('last_name')} required />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Xodim turi">
            <Select value={form.employee_type} onChange={set('employee_type')} required>
              <option value="">Tanlang</option>
              {(Object.keys(EMPLOYEE_TYPES) as EmployeeType[]).map((key) => (
                <option key={key} value={key}>
                  {EMPLOYEE_TYPES[key]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Lavozim">
            <Input value={form.position} onChange={set('position')} />
          </Field>
        </div>
        {form.employee_type === 'collector' && (
          <p className="text-xs text-muted">
            Undiruvchi ofisdan tashqarida ham Keldim/Ketdim qila oladi (shartnoma raqami bilan) — uni "Undiruvchilar
            davomati" bo'limida tekshiruvchi tasdiqlaydi.
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Filial">
            <Select value={form.branch} onChange={set('branch')} required>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Smena">
            <Select value={form.shift} onChange={set('shift')} required>
              <option value="">Tanlang</option>
              {shifts.data?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {!employee && <p className="text-xs text-muted">Yangi xodimga yuz ro'yxati avtomatik ochiladi.</p>}
        {error && <ErrorBox>{error}</ErrorBox>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" disabled={save.isPending || (!employee && !isPasswordValid(form.password))}>
            {save.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function PasswordForm({ employee, onClose }: { employee: Employee; onClose: () => void }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const save = useMutation({
    mutationFn: () =>
      unwrap(api.POST('/api/v1/manage/employees/{id}/set-password/', { params: { path: { id: employee.id } }, body: { password } })),
    onSuccess: () => setDone(true),
    onError: (e) => setError(errorText(e)),
  })

  return (
    <Modal title={`Yangi parol — ${employee.first_name} ${employee.last_name}`} onClose={onClose}>
      {done ? (
        <div className="space-y-4">
          <p className="text-sm text-ink">Parol yangilandi. Uni xodimga xavfsiz yo'l bilan yetkazing.</p>
          <Button onClick={onClose}>Yopish</Button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setError(null)
            save.mutate()
          }}
          className="space-y-4"
        >
          <PasswordField label="Yangi parol" value={password} onChange={setPassword} />
          {error && <ErrorBox>{error}</ErrorBox>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Bekor qilish
            </Button>
            <Button type="submit" disabled={save.isPending || !isPasswordValid(password)}>
              Saqlash
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
