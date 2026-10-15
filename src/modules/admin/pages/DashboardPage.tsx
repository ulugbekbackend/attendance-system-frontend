import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useOutletContext } from 'react-router'

import { api, unwrap } from '../../../shared/api/client'
import type { DailyRow, DailySummary } from '../../../shared/api/types'
import { duration, phone, time, todayIso } from '../../../shared/format'
import { Badge, Button, Card, EmptyRow, ErrorBox, Field, Input, PageHeader, Select, Spinner, Table, type Tone } from '../../../shared/ui/ui'
import type { AdminContext } from '../AdminLayout'
import { PhotoModal } from '../PhotoModal'

const STATUS: Record<DailyRow['status'], { label: string; tone: Tone }> = {
  present: { label: "O'z vaqtida", tone: 'success' },
  late: { label: 'Kechikdi', tone: 'danger' },
  absent: { label: 'Kelmadi', tone: 'danger' },
  waiting: { label: 'Kutilmoqda', tone: 'neutral' },
  holiday: { label: 'Bayram', tone: 'info' },
  day_off: { label: 'Dam olish', tone: 'info' },
}

export function DashboardPage() {
  const { profile } = useOutletContext<AdminContext>()
  const [date, setDate] = useState(todayIso)
  const [branch, setBranch] = useState('')
  const [status, setStatus] = useState<DailyRow['status'] | ''>('')
  const [photo, setPhoto] = useState<DailyRow | null>(null)
  const query = { date, ...(branch ? { branch: Number(branch) } : {}) }

  const summary = useQuery({
    queryKey: ['dashboard', query],
    queryFn: () => unwrap(api.GET('/api/v1/manage/dashboard/', { params: { query } })),
    refetchInterval: 60_000,
  })
  const rowsQuery = { ...query, ...(status ? { status } : {}) }
  const rows = useQuery({
    queryKey: ['daily', rowsQuery],
    queryFn: () => unwrap(api.GET('/api/v1/manage/attendance/daily/', { params: { query: rowsQuery } })),
    refetchInterval: 60_000,
  })

  const s = summary.data
  return (
    <>
      <PageHeader
        title="Bosh sahifa"
        subtitle="Kunlik davomat — kim keldi, kim kechikdi, kim kelmadi"
        actions={
          <>
            <Field label="Sana">
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            {profile.branches.length > 1 && (
              <Field label="Filial">
                <Select value={branch} onChange={(e) => setBranch(e.target.value)}>
                  <option value="">Hammasi</option>
                  {profile.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            <Field label="Holat">
              <Select value={status} onChange={(e) => setStatus(e.target.value as DailyRow['status'] | '')}>
                <option value="">Hammasi</option>
                {(Object.keys(STATUS) as DailyRow['status'][]).map((key) => (
                  <option key={key} value={key}>
                    {STATUS[key].label}
                  </option>
                ))}
              </Select>
            </Field>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        <Stat
          label="Bugun ishlashi kerak"
          value={s?.scheduled}
          hint={s ? offHint(s) : ''}
        />
        <Stat
          label="Keldi"
          value={s?.came}
          hint={
            s
              ? `shundan ${s.on_time} tasi o'z vaqtida` +
                (s.pending_review ? `; ${s.pending_review} tasi tasdiq kutmoqda (ofisdan tashqarida)` : '')
              : ''
          }
          tone="text-success"
        />
        <Stat label="Kechikib keldi" value={s?.late} hint="ish boshlanishidan kech kelganlar" tone="text-danger" />
        <Stat
          label="Kelmadi"
          value={s?.absent}
          hint={s?.waiting ? `yana ${s.waiting} tasi hali kelmagan — smena davom etyapti` : 'smenasi tugagan, kelmaganlar'}
          tone="text-danger"
        />
        <Stat label="Ishdan ketdi" value={s?.checked_out} hint={'"Ketdim"ni bosganlar'} />
      </div>

      {rows.isError && <ErrorBox>{rows.error.message}</ErrorBox>}
      {rows.isPending ? (
        <Spinner />
      ) : (
        <Table head={['Xodim', 'Filial', 'Holat', 'Kelish', 'Ketish', 'Ishlagan', 'Reja', '']}>
          {rows.data?.length ? (
            rows.data.map((row) => (
              <tr key={row.employee.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="font-semibold text-ink">{row.employee.full_name}</div>
                  <div className="text-xs text-muted">
                    {phone(row.employee.phone)}
                    {row.employee.employee_type === 'collector' && ' · Undiruvchi'}
                  </div>
                </td>
                <td className="px-4 py-3 text-muted">{row.employee.branch}</td>
                <td className="px-4 py-3">
                  <Badge tone={STATUS[row.status].tone}>{STATUS[row.status].label}</Badge>
                  {row.holiday && <div className="mt-1 text-xs text-muted">{row.holiday}</div>}
                </td>
                <td className="px-4 py-3">
                  <div className={`font-semibold ${row.status === 'late' ? 'text-danger' : 'text-ink'}`}>{time(row.check_in_at)}</div>
                  {row.status === 'late' && <div className="text-xs text-danger">+{duration(row.late_minutes)}</div>}
                  <ReviewNote review={row.check_in_review} />
                </td>
                <td className="px-4 py-3">
                  <div className="font-semibold text-ink">{time(row.check_out_at)}</div>
                  {row.check_out_status === 'early_leave' && (
                    <div className="text-xs text-warning">{duration(row.early_leave_minutes)} erta</div>
                  )}
                  <ReviewNote review={row.check_out_review} />
                </td>
                <td className="px-4 py-3">{duration(row.worked_minutes)}</td>
                <td className="px-4 py-3 text-muted">
                  {row.expected_start ? `${time(row.expected_start)}–${time(row.expected_end)}` : '—'}
                </td>
                <td className="px-4 py-3 text-right">
                  {row.has_check_in_photo && (
                    <Button variant="ghost" onClick={() => setPhoto(row)}>
                      Rasm
                    </Button>
                  )}
                </td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={8}>{status ? `"${STATUS[status].label}" holatida xodim yo'q` : "Xodimlar yo'q"}</EmptyRow>
          )}
        </Table>
      )}

      {photo?.attendance_id && (
        <PhotoModal
          path={`/api/v1/photos/check-in/${photo.attendance_id}/`}
          title={`${photo.employee.full_name} — kelish (${time(photo.check_in_at)})`}
          onClose={() => setPhoto(null)}
        />
      )}
    </>
  )
}

/** Undiruvchining ofisdan tashqari qaydi: tekshiruvchi qarori (ofisda bo'lsa — hech narsa). */
function ReviewNote({ review }: { review: string }) {
  if (review === 'pending') return <div className="text-xs font-semibold text-warning">📍 tasdiq kutilmoqda</div>
  if (review === 'approved') return <div className="text-xs text-success">📍 tasdiqlangan</div>
  if (review === 'rejected') return <div className="text-xs font-semibold text-danger">📍 rad etilgan</div>
  return null
}

/** "6 ta faol xodimdan; 2 tasi dam olishda, 1 tasi bayramda". */
function offHint(s: DailySummary): string {
  const off = [s.day_off && `${s.day_off} tasi dam olishda`, s.holiday && `${s.holiday} tasi bayramda`].filter(Boolean)
  return `${s.employees} ta faol xodimdan` + (off.length ? `; ${off.join(', ')}` : '')
}

function Stat({ label, value, hint, tone = 'text-ink' }: { label: string; value?: number; hint?: string; tone?: string }) {
  return (
    <Card className="!p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</div>
      <div className={`mt-1 text-3xl font-extrabold ${tone}`}>{value ?? '—'}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </Card>
  )
}
