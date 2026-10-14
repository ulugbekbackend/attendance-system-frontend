import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { api, unwrap } from '../../../shared/api/client'
import type { Attempt } from '../../../shared/api/types'
import { dateTime, phone } from '../../../shared/format'
import { Badge, Button, EmptyRow, ErrorBox, Field, Input, PageHeader, Spinner, Table } from '../../../shared/ui/ui'
import { PhotoModal } from '../PhotoModal'

/** Rad etilgan urinishlar: kim, qachon, nima sababdan — dalil rasmi bilan. */
export function AttemptsPage() {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [photo, setPhoto] = useState<Attempt | null>(null)
  const query = { page, ...(dateFrom ? { date_from: dateFrom } : {}), ...(dateTo ? { date_to: dateTo } : {}) }

  const attempts = useQuery({
    queryKey: ['attempts', query],
    queryFn: () => unwrap(api.GET('/api/v1/manage/attempts/', { params: { query } })),
  })

  return (
    <>
      <PageHeader
        title="Shubhali urinishlar"
        subtitle="Rad etilgan kelish / ketish / yuz ro'yxati urinishlari (standart: oxirgi 7 kun)"
        actions={
          <>
            <Field label="Dan">
              <Input type="date" value={dateFrom} onChange={(e) => (setDateFrom(e.target.value), setPage(1))} />
            </Field>
            <Field label="Gacha">
              <Input type="date" value={dateTo} onChange={(e) => (setDateTo(e.target.value), setPage(1))} />
            </Field>
          </>
        }
      />
      {attempts.isError && <ErrorBox>{attempts.error.message}</ErrorBox>}
      {attempts.isPending ? (
        <Spinner />
      ) : (
        <>
          <Table head={['Vaqt', 'Xodim', 'Turi', 'Sabab', 'Masofa', 'GPS', '']}>
            {attempts.data?.results.length ? (
              attempts.data.results.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 whitespace-nowrap">{dateTime(a.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-ink">{a.employee.full_name}</div>
                    <div className="text-xs text-muted">
                      {phone(a.employee.phone)} · {a.employee.branch}
                    </div>
                  </td>
                  <td className="px-4 py-3">{a.kind_display}</td>
                  <td className="px-4 py-3">
                    <Badge tone="danger">{a.reason_display}</Badge>
                  </td>
                  <td className="px-4 py-3">{a.distance_m == null ? '—' : `${a.distance_m} m`}</td>
                  <td className="px-4 py-3 text-muted">{a.accuracy == null ? '—' : `±${Math.round(a.accuracy)} m`}</td>
                  <td className="px-4 py-3 text-right">
                    {a.has_photo && (
                      <Button variant="ghost" onClick={() => setPhoto(a)}>
                        Rasm
                      </Button>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <EmptyRow colSpan={7}>Shubhali urinishlar yo'q 👍</EmptyRow>
            )}
          </Table>
          {attempts.data && attempts.data.count > 0 && (
            <div className="mt-4 flex items-center justify-between text-sm text-muted">
              <span>Jami: {attempts.data.count}</span>
              <div className="flex gap-2">
                <Button variant="secondary" disabled={!attempts.data.previous} onClick={() => setPage((p) => p - 1)}>
                  ← Oldingi
                </Button>
                <Button variant="secondary" disabled={!attempts.data.next} onClick={() => setPage((p) => p + 1)}>
                  Keyingi →
                </Button>
              </div>
            </div>
          )}
        </>
      )}
      {photo && (
        <PhotoModal
          path={`/api/v1/photos/attempt/${photo.id}/`}
          title={`${photo.employee.full_name} — ${photo.reason_display}`}
          onClose={() => setPhoto(null)}
        />
      )}
    </>
  )
}
