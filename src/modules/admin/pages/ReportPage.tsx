import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useOutletContext } from 'react-router'

import { api, unwrap } from '../../../shared/api/client'
import type { StatsEmployeeRow } from '../../../shared/api/types'
import { duration, phone, todayIso } from '../../../shared/format'
import { Card, EmptyRow, ErrorBox, Field, Input, PageHeader, Select, Spinner, Table } from '../../../shared/ui/ui'
import type { AdminContext } from '../AdminLayout'

const SORTS: Record<string, { label: string; compare: (a: StatsEmployeeRow, b: StatsEmployeeRow) => number }> = {
  name: { label: 'Familiya', compare: () => 0 }, // backend familiya bo'yicha qaytaradi
  late: { label: "Ko'p kechikkan", compare: (a, b) => b.late_minutes - a.late_minutes || b.late - a.late },
  absent: { label: "Ko'p kelmagan", compare: (a, b) => b.absent - a.absent },
}

export function ReportPage() {
  const { profile } = useOutletContext<AdminContext>()
  const [dateTo, setDateTo] = useState(todayIso)
  const [dateFrom, setDateFrom] = useState(() => `${todayIso().slice(0, 8)}01`)
  const [branch, setBranch] = useState('')
  const [sort, setSort] = useState('name')
  const query = { date_from: dateFrom, date_to: dateTo, ...(branch ? { branch: Number(branch) } : {}) }

  const stats = useQuery({
    queryKey: ['stats-summary', query],
    queryFn: () => unwrap(api.GET('/api/v1/manage/stats/summary/', { params: { query } })),
  })

  const t = stats.data?.totals
  const rows = [...(stats.data?.employees ?? [])].sort(SORTS[sort].compare)
  return (
    <>
      <PageHeader
        title="Hisobot"
        subtitle="Raqamlar barcha xodimlar bo'yicha qo'shib hisoblanadi: 5 xodim 10 kundan ishlasa — 50 ish kuni. Davr ko'pi bilan 62 kun."
        actions={
          <>
            <Field label="Dan">
              <Input type="date" value={dateFrom} max={dateTo} onChange={(e) => setDateFrom(e.target.value)} />
            </Field>
            <Field label="Gacha">
              <Input type="date" value={dateTo} min={dateFrom} onChange={(e) => setDateTo(e.target.value)} />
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
          </>
        }
      />

      {stats.isError && <ErrorBox>{stats.error.message}</ErrorBox>}
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Stat
          label="Ish kunlari"
          value={t?.work_days}
          hint={t ? `barcha xodimlar bo'yicha jami${t.holiday ? `; ${t.holiday} kun bayram — kirmagan` : ''}` : ''}
        />
        <Stat label="Kelgan kunlar" value={t?.came} hint={t ? `shundan ${t.on_time} tasida o'z vaqtida` : ''} tone="text-success" />
        <Stat
          label="Kechikishlar"
          value={t?.late}
          hint={t?.late ? `jami ${duration(t.late_minutes)} kechikilgan` : "kechikish yo'q"}
          tone="text-danger"
        />
        <Stat label="Kelmagan kunlar" value={t?.absent} hint="ish kuni bo'la turib kelinmagan" tone="text-danger" />
        <Stat label="Erta ketishlar" value={t?.early_leave} hint="smena tugashidan oldin ketilgan" tone="text-warning" />
        <Stat
          label="O'rtacha kelish"
          value={t?.average_check_in ?? undefined}
          hint={t?.late ? `bitta kechikish o'rtacha ${duration(t.average_late_minutes)}` : ''}
        />
      </div>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Xodimlar bo'yicha</h2>
        <Select value={sort} onChange={(e) => setSort(e.target.value)} className="!w-48">
          {Object.entries(SORTS).map(([key, s]) => (
            <option key={key} value={key}>
              {s.label}
            </option>
          ))}
        </Select>
      </div>
      {stats.isPending ? (
        <Spinner />
      ) : (
        <Table head={['Xodim', 'Ish kuni', 'Keldi', 'Kechikdi', "O'rtacha kelish", 'Erta ketdi', 'Kelmadi', 'Ishlagan']}>
          {rows.length ? (
            rows.map((row) => (
              <tr key={row.employee.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="font-semibold text-ink">{row.employee.full_name}</div>
                  <div className="text-xs text-muted">
                    {phone(row.employee.phone)} · {row.employee.branch}
                  </div>
                </td>
                <td className="px-4 py-3">{row.work_days}</td>
                <td className="px-4 py-3">{row.came}</td>
                <td className="px-4 py-3">
                  {row.late ? (
                    <>
                      <div className="font-semibold text-danger">{row.late} marta</div>
                      <div className="text-xs text-danger">{duration(row.late_minutes)}</div>
                    </>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="px-4 py-3">{row.average_check_in ?? '—'}</td>
                <td className="px-4 py-3">{row.early_leave || <span className="text-muted">—</span>}</td>
                <td className={`px-4 py-3 ${row.absent ? 'font-semibold text-danger' : ''}`}>
                  {row.absent || <span className="text-muted">—</span>}
                </td>
                <td className="px-4 py-3">{duration(row.worked_minutes)}</td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={8}>Xodimlar yo'q</EmptyRow>
          )}
        </Table>
      )}
    </>
  )
}

function Stat({ label, value, hint, tone = 'text-ink' }: { label: string; value?: number | string; hint?: string; tone?: string }) {
  return (
    <Card className="!p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</div>
      <div className={`mt-1 text-3xl font-extrabold ${tone}`}>{value ?? '—'}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </Card>
  )
}
