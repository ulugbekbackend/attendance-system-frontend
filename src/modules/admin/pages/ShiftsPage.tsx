import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useOutletContext } from 'react-router'

import { api, errorText, unwrap } from '../../../shared/api/client'
import type { Shift, ShiftDay } from '../../../shared/api/types'
import { WEEKDAYS } from '../../../shared/format'
import { Button, EmptyRow, ErrorBox, Field, Input, Modal, PageHeader, Spinner, Table } from '../../../shared/ui/ui'
import type { AdminContext } from '../AdminLayout'

const hm = (value: string) => value.slice(0, 5)

export function ShiftsPage() {
  const { profile } = useOutletContext<AdminContext>()
  const [editing, setEditing] = useState<Shift | 'new' | null>(null)
  const shifts = useQuery({ queryKey: ['shifts'], queryFn: () => unwrap(api.GET('/api/v1/manage/shifts/')) })

  return (
    <>
      <PageHeader
        title="Smenalar"
        subtitle="Har hafta kuni uchun ish vaqti; belgilanmagan kun — dam olish"
        actions={profile.is_admin && <Button onClick={() => setEditing('new')}>+ Smena qo'shish</Button>}
      />
      {shifts.isError && <ErrorBox>{shifts.error.message}</ErrorBox>}
      {shifts.isPending ? (
        <Spinner />
      ) : (
        <Table head={['Smena', 'Ish kunlari', 'Kechikishga ruxsat', 'Xodimlar', '']}>
          {shifts.data?.length ? (
            shifts.data.map((s) => (
              <tr key={s.id} className="align-top hover:bg-slate-50">
                <td className="px-4 py-3 font-semibold text-ink">{s.name}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {[...s.days]
                      .sort((a, b) => a.weekday - b.weekday)
                      .map((d) => (
                        <span key={d.weekday} className="rounded-lg bg-info px-2 py-1 text-xs text-primary">
                          {WEEKDAYS[d.weekday].slice(0, 2)} {hm(d.start_time)}–{hm(d.end_time)}
                        </span>
                      ))}
                  </div>
                </td>
                <td className="px-4 py-3">{s.grace_minutes} daq</td>
                <td className="px-4 py-3">{s.employee_count}</td>
                <td className="px-4 py-3 text-right">
                  {profile.is_admin && (
                    <Button variant="ghost" onClick={() => setEditing(s)}>
                      Tahrirlash
                    </Button>
                  )}
                </td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={5}>Smenalar yo'q</EmptyRow>
          )}
        </Table>
      )}
      {editing && <ShiftForm shift={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  )
}

type DayRow = { enabled: boolean; start: string; end: string }

function ShiftForm({ shift, onClose }: { shift?: Shift; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(shift?.name ?? '')
  const [grace, setGrace] = useState(String(shift?.grace_minutes ?? 10))
  const [days, setDays] = useState<DayRow[]>(() =>
    WEEKDAYS.map((_, weekday) => {
      const day = shift?.days.find((d) => d.weekday === weekday)
      return day
        ? { enabled: true, start: hm(day.start_time), end: hm(day.end_time) }
        : { enabled: !shift && weekday < 5, start: '09:00', end: '18:00' }
    }),
  )
  const [error, setError] = useState<string | null>(null)

  const update = (index: number, patch: Partial<DayRow>) => setDays(days.map((d, i) => (i === index ? { ...d, ...patch } : d)))
  const copyToAll = (index: number) =>
    setDays(days.map((d) => (d.enabled ? { ...d, start: days[index].start, end: days[index].end } : d)))

  const save = useMutation({
    mutationFn: () => {
      const body = {
        name,
        grace_minutes: Number(grace),
        days: days.flatMap((d, weekday) =>
          d.enabled ? [{ weekday: weekday as ShiftDay['weekday'], start_time: d.start, end_time: d.end }] : [],
        ),
      }
      return shift
        ? unwrap(api.PATCH('/api/v1/manage/shifts/{id}/', { params: { path: { id: shift.id } }, body }))
        : unwrap(api.POST('/api/v1/manage/shifts/', { body }))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shifts'] })
      onClose()
    },
    onError: (e) => setError(errorText(e)),
  })

  return (
    <Modal title={shift ? 'Smenani tahrirlash' : 'Yangi smena'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setError(null)
          save.mutate()
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nomi">
            <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="9:00-18:00" />
          </Field>
          <Field label="Kechikishga ruxsat (daq)">
            <Input type="number" min={0} value={grace} onChange={(e) => setGrace(e.target.value)} required />
          </Field>
        </div>
        <div className="space-y-2">
          {days.map((d, i) => (
            <div key={WEEKDAYS[i]} className="flex items-center gap-2">
              <label className="flex w-32 items-center gap-2 text-sm font-semibold text-ink">
                <input type="checkbox" checked={d.enabled} onChange={(e) => update(i, { enabled: e.target.checked })} />
                {WEEKDAYS[i]}
              </label>
              {d.enabled ? (
                <>
                  <Input type="time" value={d.start} onChange={(e) => update(i, { start: e.target.value })} required />
                  <span className="text-muted">–</span>
                  <Input type="time" value={d.end} onChange={(e) => update(i, { end: e.target.value })} required />
                  <button type="button" title="Barcha ish kunlariga nusxalash" className="px-1 text-primary" onClick={() => copyToAll(i)}>
                    ⧉
                  </button>
                </>
              ) : (
                <span className="text-sm text-muted">Dam olish</span>
              )}
            </div>
          ))}
        </div>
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
