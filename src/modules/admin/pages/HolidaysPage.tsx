import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useOutletContext } from 'react-router'

import { api, errorText, unwrap } from '../../../shared/api/client'
import type { Holiday } from '../../../shared/api/types'
import { todayIso, WEEKDAYS } from '../../../shared/format'
import { Badge, Button, EmptyRow, ErrorBox, Field, Input, Modal, PageHeader, Select, Spinner, Table } from '../../../shared/ui/ui'
import type { AdminContext } from '../AdminLayout'

/** "2026-09-01" → "01.09.2026, Seshanba" (sana mahalliy kun sifatida, vaqt zonasiz). */
function dayLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const weekday = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7
  return `${iso.split('-').reverse().join('.')}, ${WEEKDAYS[weekday]}`
}

export function HolidaysPage() {
  const { profile } = useOutletContext<AdminContext>()
  const queryClient = useQueryClient()
  const [year, setYear] = useState(() => Number(todayIso().slice(0, 4)))
  const [editing, setEditing] = useState<Holiday | 'new' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const holidays = useQuery({
    queryKey: ['holidays', year],
    queryFn: () => unwrap(api.GET('/api/v1/manage/holidays/', { params: { query: { year } } })),
  })
  const remove = useMutation({
    mutationFn: (id: number) => unwrap(api.DELETE('/api/v1/manage/holidays/{id}/', { params: { path: { id } } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['holidays'] }),
    onError: (e) => setError(errorText(e)),
  })

  function confirmRemove(holiday: Holiday) {
    if (window.confirm(`${dayLabel(holiday.date)} — "${holiday.name}" o'chirilsinmi?`)) remove.mutate(holiday.id)
  }

  return (
    <>
      <PageHeader
        title="Bayram kunlari"
        subtitle="Shu kunlari kelmagan xodim 'kelmadi' deb hisoblanmaydi. Kelgan xodim odatdagidek qayd etiladi."
        actions={
          <>
            <Select value={year} onChange={(e) => setYear(Number(e.target.value))} className="!w-28">
              {[year - 1, year, year + 1].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </Select>
            {profile.is_admin && <Button onClick={() => setEditing('new')}>+ Bayram qo'shish</Button>}
          </>
        }
      />
      {(holidays.isError || error) && <ErrorBox>{error ?? holidays.error?.message}</ErrorBox>}
      {holidays.isPending ? (
        <Spinner />
      ) : (
        <Table head={['Sana', 'Nomi', 'Qaysi filial', '']}>
          {holidays.data?.length ? (
            holidays.data.map((h) => (
              <tr key={h.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-semibold text-ink">{dayLabel(h.date)}</td>
                <td className="px-4 py-3">{h.name}</td>
                <td className="px-4 py-3">
                  {h.branch_name ? <Badge tone="neutral">{h.branch_name}</Badge> : <Badge tone="info">Barcha filiallar</Badge>}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  {profile.is_admin && (
                    <>
                      <Button variant="ghost" onClick={() => setEditing(h)}>
                        Tahrirlash
                      </Button>
                      <Button variant="ghost" className="!text-danger" onClick={() => confirmRemove(h)}>
                        O'chirish
                      </Button>
                    </>
                  )}
                </td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={4}>{year}-yil uchun bayram kunlari kiritilmagan</EmptyRow>
          )}
        </Table>
      )}
      {editing && (
        <HolidayForm holiday={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />
      )}
    </>
  )
}

function HolidayForm({ holiday, onClose }: { holiday?: Holiday; onClose: () => void }) {
  const { profile } = useOutletContext<AdminContext>()
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    date: holiday?.date ?? todayIso(),
    name: holiday?.name ?? '',
    branch: holiday?.branch ? String(holiday.branch) : '',
  })
  const [error, setError] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: () => {
      const body = { date: form.date, name: form.name, branch: form.branch ? Number(form.branch) : null }
      return holiday
        ? unwrap(api.PATCH('/api/v1/manage/holidays/{id}/', { params: { path: { id: holiday.id } }, body }))
        : unwrap(api.POST('/api/v1/manage/holidays/', { body }))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['holidays'] })
      queryClient.invalidateQueries({ queryKey: ['daily'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      onClose()
    },
    onError: (e) => setError(errorText(e)),
  })

  return (
    <Modal title={holiday ? 'Bayramni tahrirlash' : 'Yangi bayram kuni'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setError(null)
          save.mutate()
        }}
        className="space-y-4"
      >
        <Field label="Sana">
          <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
        </Field>
        <Field label="Nomi">
          <Input
            placeholder="Mustaqillik kuni"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </Field>
        <Field label="Filial" hint="Bo'sh qoldirilsa — barcha filiallar uchun bayram">
          <Select value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })}>
            <option value="">Barcha filiallar</option>
            {profile.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </Field>
        {error && <ErrorBox>{error}</ErrorBox>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" disabled={save.isPending}>
            Saqlash
          </Button>
        </div>
      </form>
    </Modal>
  )
}
