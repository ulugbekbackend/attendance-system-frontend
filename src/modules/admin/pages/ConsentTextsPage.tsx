import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useOutletContext } from 'react-router'

import { api, errorText, unwrap } from '../../../shared/api/client'
import type { ConsentText } from '../../../shared/api/types'
import { dateTime } from '../../../shared/format'
import { Badge, Button, EmptyRow, ErrorBox, Field, Modal, PageHeader, Spinner, Table } from '../../../shared/ui/ui'
import type { AdminContext } from '../AdminLayout'

function state(text: ConsentText) {
  if (text.is_active) return <Badge>Faol</Badge>
  if (text.is_locked) return <Badge tone="neutral">Eski</Badge>
  return <Badge tone="warning">Qoralama</Badge>
}

export function ConsentTextsPage() {
  const { profile } = useOutletContext<AdminContext>()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState<ConsentText | 'new' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const texts = useQuery({
    queryKey: ['consent-texts'],
    queryFn: () => unwrap(api.GET('/api/v1/manage/consent-texts/')),
    enabled: profile.is_admin,
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['consent-texts'] })
  const activate = useMutation({
    mutationFn: (id: number) =>
      unwrap(api.POST('/api/v1/manage/consent-texts/{id}/activate/', { params: { path: { id } } })),
    onSuccess: refresh,
    onError: (e) => setError(errorText(e)),
  })
  const remove = useMutation({
    mutationFn: (id: number) => unwrap(api.DELETE('/api/v1/manage/consent-texts/{id}/', { params: { path: { id } } })),
    onSuccess: refresh,
    onError: (e) => setError(errorText(e)),
  })

  if (!profile.is_admin) return <ErrorBox>Bu bo'lim faqat admin uchun.</ErrorBox>

  function confirmActivate(text: ConsentText) {
    const message =
      `v${text.version} faol qilinsinmi? Ilova yangi xodimlarga shu matnni ko'rsatadi. ` +
      "Faol bo'lgandan keyin matnni o'zgartirib bo'lmaydi."
    if (window.confirm(message)) {
      setError(null)
      activate.mutate(text.id)
    }
  }

  return (
    <>
      <PageHeader
        title="Rozilik matni"
        subtitle="Biometrik ma'lumotga rozilik matni versiyalari. Yangi versiya avval qoralama bo'ladi, keyin faol qilinadi."
        actions={<Button onClick={() => setOpen('new')}>+ Yangi versiya</Button>}
      />
      {(texts.isError || error) && <ErrorBox>{error ?? texts.error?.message}</ErrorBox>}
      {texts.isPending ? (
        <Spinner />
      ) : (
        <Table head={['Versiya', 'Holat', 'Rozi bo\'lganlar', 'Yaratilgan', '']}>
          {texts.data?.length ? (
            texts.data.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="font-semibold text-ink">v{t.version}</div>
                  <div className="max-w-md truncate text-xs text-muted">{t.text}</div>
                </td>
                <td className="px-4 py-3">{state(t)}</td>
                <td className="px-4 py-3">{t.accepted_count} ta xodim</td>
                <td className="px-4 py-3 text-muted">{dateTime(t.created_at)}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <Button variant="ghost" onClick={() => setOpen(t)}>
                    {t.is_locked ? "Ko'rish" : 'Tahrirlash'}
                  </Button>
                  {!t.is_locked && (
                    <>
                      <Button variant="ghost" onClick={() => confirmActivate(t)} disabled={activate.isPending}>
                        Faol qilish
                      </Button>
                      <Button
                        variant="ghost"
                        className="!text-danger"
                        onClick={() => window.confirm(`v${t.version} qoralamasi o'chirilsinmi?`) && remove.mutate(t.id)}
                      >
                        O'chirish
                      </Button>
                    </>
                  )}
                </td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={5}>Rozilik matni hali kiritilmagan — ilova xodimni ro'yxatdan o'tkaza olmaydi</EmptyRow>
          )}
        </Table>
      )}
      {open && <ConsentTextForm text={open === 'new' ? undefined : open} onClose={() => setOpen(null)} />}
    </>
  )
}

function ConsentTextForm({ text, onClose }: { text?: ConsentText; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [body, setBody] = useState(text?.text ?? '')
  const [error, setError] = useState<string | null>(null)
  const readOnly = Boolean(text?.is_locked)

  const save = useMutation({
    mutationFn: () =>
      text
        ? unwrap(api.PATCH('/api/v1/manage/consent-texts/{id}/', { params: { path: { id: text.id } }, body: { text: body } }))
        : unwrap(api.POST('/api/v1/manage/consent-texts/', { body: { text: body } })),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['consent-texts'] })
      onClose()
    },
    onError: (e) => setError(errorText(e)),
  })

  return (
    <Modal title={text ? `Rozilik matni v${text.version}` : 'Yangi versiya (qoralama)'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setError(null)
          save.mutate()
        }}
        className="space-y-4"
      >
        <Field label="Matn" hint={readOnly ? "Ishlatilgan matn — o'zgartirish uchun yangi versiya yarating" : undefined}>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            readOnly={readOnly}
            required
            rows={14}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-info read-only:bg-slate-50"
          />
        </Field>
        {error && <ErrorBox>{error}</ErrorBox>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            {readOnly ? 'Yopish' : 'Bekor qilish'}
          </Button>
          {!readOnly && (
            <Button type="submit" disabled={save.isPending}>
              Saqlash
            </Button>
          )}
        </div>
      </form>
    </Modal>
  )
}
