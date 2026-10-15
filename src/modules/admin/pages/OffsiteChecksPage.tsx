import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useOutletContext } from 'react-router'

import { api, errorText, unwrap } from '../../../shared/api/client'
import type { OffsiteCheck } from '../../../shared/api/types'
import { dateTime, duration, phone, time } from '../../../shared/format'
import { Badge, Button, Card, ErrorBox, Field, Input, Modal, PageHeader, Select, Spinner, type Tone } from '../../../shared/ui/ui'
import type { AdminContext } from '../AdminLayout'
import { PhotoModal } from '../PhotoModal'

type StatusFilter = OffsiteCheck['status'] | 'all'

const STATUS_TONE: Record<OffsiteCheck['status'], Tone> = { pending: 'warning', approved: 'success', rejected: 'danger' }

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'pending', label: 'Tasdiq kutilmoqda' },
  { value: 'approved', label: 'Tasdiqlangan' },
  { value: 'rejected', label: 'Rad etilgan' },
  { value: 'all', label: 'Hammasi' },
]

const LINK = 'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-primary'

/** Xaritada ochish: plitka serveri shart emas — koordinata bilan Yandex / Google havolasi. */
function yandexMap(c: OffsiteCheck) {
  return `https://yandex.uz/maps/?pt=${c.lng},${c.lat}&z=17&l=map`
}

function googleMap(c: OffsiteCheck) {
  return `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`
}

/** Undiruvchilarning ofisdan tashqaridagi Keldim/Ketdim'lari: tekshiruvchi lokatsiyani ko'rib tasdiqlaydi. */
export function OffsiteChecksPage() {
  const { profile } = useOutletContext<AdminContext>()
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<StatusFilter>('pending')
  const [branch, setBranch] = useState('')
  const [page, setPage] = useState(1)
  const [photo, setPhoto] = useState<OffsiteCheck | null>(null)
  const [rejecting, setRejecting] = useState<OffsiteCheck | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const query = { page, status, ...(branch ? { branch: Number(branch) } : {}) }

  const checks = useQuery({
    queryKey: ['offsite-checks', query],
    queryFn: () => unwrap(api.GET('/api/v1/manage/offsite-checks/', { params: { query } })),
    refetchInterval: 60_000,
  })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['offsite-checks'] })
    queryClient.invalidateQueries({ queryKey: ['offsite-count'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    queryClient.invalidateQueries({ queryKey: ['daily'] })
  }

  const approve = useMutation({
    mutationFn: (check: OffsiteCheck) =>
      unwrap(api.POST('/api/v1/manage/offsite-checks/{id}/approve/', { params: { path: { id: check.id } }, body: { comment: '' } })),
    onSuccess: (check) => {
      setMessage(`${check.employee.full_name}: ${check.kind_display.toLowerCase()} tasdiqlandi`)
      refresh()
    },
    onError: (e) => {
      setMessage(errorText(e))
      refresh()
    },
  })

  return (
    <>
      <PageHeader
        title="Undiruvchilar davomati"
        subtitle="Ofisdan tashqarida qayd etilgan Keldim / Ketdim — lokatsiya va shartnomani tekshirib tasdiqlang"
        actions={
          <>
            <Field label="Holat">
              <Select value={status} onChange={(e) => (setStatus(e.target.value as StatusFilter), setPage(1))}>
                {FILTERS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </Select>
            </Field>
            {profile.branches.length > 1 && (
              <Field label="Filial">
                <Select value={branch} onChange={(e) => (setBranch(e.target.value), setPage(1))}>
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
      {message && (
        <div className="mb-4 flex items-center justify-between rounded-xl bg-info px-4 py-3 text-sm text-primary">
          {message}
          <button onClick={() => setMessage(null)}>×</button>
        </div>
      )}
      {checks.isError && <ErrorBox>{checks.error.message}</ErrorBox>}
      {checks.isPending ? (
        <Spinner />
      ) : checks.data?.results.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {checks.data.results.map((c) => (
            <Card key={c.id} className={c.is_overdue ? 'ring-2 ring-danger/40' : ''}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-ink">{c.employee.full_name}</div>
                  <div className="text-xs text-muted">
                    {phone(c.employee.phone)} · {c.employee.branch}
                    {c.employee.position && ` · ${c.employee.position}`}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {c.is_overdue && <Badge tone="danger">24 soatdan ko'p javobsiz</Badge>}
                  <Badge tone={STATUS_TONE[c.status]}>{c.status_display}</Badge>
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
                <Item label={c.kind_display}>
                  {dateTime(c.checked_at)}
                  {c.kind === 'check_in' && c.check_in_status === 'late' && (
                    <span className="block text-xs text-danger">+{duration(c.late_minutes)} kechikish</span>
                  )}
                </Item>
                <Item label="Shartnoma">
                  <span className="font-mono font-semibold">{c.contract_number}</span>
                </Item>
                <Item label="Ofisdan masofa">{formatDistance(c.distance_m)}</Item>
                <Item label="GPS aniqligi">{c.accuracy == null ? '—' : `±${c.accuracy} m`}</Item>
                <Item label="Yuz mosligi">{c.score == null ? '—' : `${Math.round(c.score * 100)}%`}</Item>
                <Item label="Koordinata">
                  <span className="text-xs">
                    {c.lat.toFixed(6)}, {c.lng.toFixed(6)}
                  </span>
                </Item>
              </dl>

              {c.status !== 'pending' && (
                <div className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-xs text-muted">
                  {c.reviewed_by_name ?? '—'} · {dateTime(c.reviewed_at)}
                  {c.review_comment && <div className="mt-1 text-sm text-ink">“{c.review_comment}”</div>}
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <a href={yandexMap(c)} target="_blank" rel="noreferrer" className={`${LINK} bg-info hover:bg-blue-100`}>
                  🗺 Yandex xarita
                </a>
                <a href={googleMap(c)} target="_blank" rel="noreferrer" className={`${LINK} hover:bg-info`}>
                  Google xarita
                </a>
                {c.has_photo && (
                  <Button variant="ghost" onClick={() => setPhoto(c)}>
                    Rasm
                  </Button>
                )}
                {c.status === 'pending' && (
                  <div className="ml-auto flex gap-2">
                    <Button variant="danger" disabled={approve.isPending} onClick={() => setRejecting(c)}>
                      Rad etish
                    </Button>
                    <Button disabled={approve.isPending} onClick={() => approve.mutate(c)}>
                      Tasdiqlash
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="py-10 text-center text-muted">
          {status === 'pending' ? 'Tasdiq kutayotgan qaydlar yo\'q 👍' : 'Qaydlar topilmadi'}
        </Card>
      )}

      {checks.data && checks.data.count > 50 && (
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" disabled={!checks.data.previous} onClick={() => setPage((p) => p - 1)}>
            ← Oldingi
          </Button>
          <Button variant="secondary" disabled={!checks.data.next} onClick={() => setPage((p) => p + 1)}>
            Keyingi →
          </Button>
        </div>
      )}

      {photo && (
        <PhotoModal
          path={`/api/v1/photos/${photo.kind === 'check_in' ? 'check-in' : 'check-out'}/${photo.attendance_id}/`}
          title={`${photo.employee.full_name} — ${photo.kind_display.toLowerCase()} (${time(photo.checked_at)})`}
          onClose={() => setPhoto(null)}
        />
      )}
      {rejecting && (
        <RejectForm
          check={rejecting}
          onClose={() => setRejecting(null)}
          onDone={(text) => {
            setRejecting(null)
            setMessage(text)
            refresh()
          }}
        />
      )}
    </>
  )
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 text-ink">{children}</dd>
    </div>
  )
}

function formatDistance(meters: number) {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${meters} m`
}

function RejectForm({ check, onClose, onDone }: { check: OffsiteCheck; onClose: () => void; onDone: (message: string) => void }) {
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)
  const reject = useMutation({
    mutationFn: () =>
      unwrap(api.POST('/api/v1/manage/offsite-checks/{id}/reject/', { params: { path: { id: check.id } }, body: { comment } })),
    onSuccess: () => onDone(`${check.employee.full_name}: ${check.kind_display.toLowerCase()} rad etildi`),
    onError: (e) => setError(errorText(e)),
  })

  return (
    <Modal title={`Rad etish — ${check.employee.full_name}`} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          setError(null)
          reject.mutate()
        }}
      >
        <p className="text-sm text-muted">
          {check.kind === 'check_in'
            ? 'Rad etilgan kelish hisobotda "kelmadi" deb hisoblanadi.'
            : 'Rad etilgan ketish bo\'yicha ishlagan vaqt hisoblanmaydi.'}
        </p>
        <Field label="Sabab">
          <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Masalan: mijoz manzilida emas" required />
        </Field>
        {error && <ErrorBox>{error}</ErrorBox>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" variant="danger" disabled={reject.isPending || !comment.trim()}>
            Rad etish
          </Button>
        </div>
      </form>
    </Modal>
  )
}
