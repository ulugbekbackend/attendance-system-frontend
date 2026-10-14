import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useOutletContext } from 'react-router'

import { api, errorText, unwrap } from '../../../shared/api/client'
import type { Branch } from '../../../shared/api/types'
import { Badge, Button, EmptyRow, ErrorBox, Field, Input, Modal, PageHeader, Spinner, Table } from '../../../shared/ui/ui'
import type { AdminContext } from '../AdminLayout'

export function BranchesPage() {
  const { profile } = useOutletContext<AdminContext>()
  const [editing, setEditing] = useState<Branch | 'new' | null>(null)
  const branches = useQuery({ queryKey: ['branches'], queryFn: () => unwrap(api.GET('/api/v1/manage/branches/')) })

  return (
    <>
      <PageHeader
        title="Filiallar"
        subtitle="Ofis koordinatalari va ruxsat etilgan radius — xodim shu hududda turib davomat qayd etadi"
        actions={profile.is_admin && <Button onClick={() => setEditing('new')}>+ Filial qo'shish</Button>}
      />
      {branches.isError && <ErrorBox>{branches.error.message}</ErrorBox>}
      {branches.isPending ? (
        <Spinner />
      ) : (
        <Table head={['Filial', 'Koordinata', 'Radius', 'Xodimlar', 'Holat', '']}>
          {branches.data?.length ? (
            branches.data.map((b) => (
              <tr key={b.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="font-semibold text-ink">{b.name}</div>
                  <div className="text-xs text-muted">{b.address}</div>
                </td>
                <td className="px-4 py-3 font-mono text-xs">
                  {b.lat.toFixed(6)}, {b.lng.toFixed(6)}
                </td>
                <td className="px-4 py-3">{b.radius_m} m</td>
                <td className="px-4 py-3">{b.employee_count}</td>
                <td className="px-4 py-3">{b.is_active ? <Badge>Faol</Badge> : <Badge tone="neutral">Nofaol</Badge>}</td>
                <td className="px-4 py-3 text-right">
                  {profile.is_admin && (
                    <Button variant="ghost" onClick={() => setEditing(b)}>
                      Tahrirlash
                    </Button>
                  )}
                </td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={6}>Filiallar yo'q</EmptyRow>
          )}
        </Table>
      )}
      {editing && <BranchForm branch={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function BranchForm({ branch, onClose }: { branch?: Branch; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    name: branch?.name ?? '',
    address: branch?.address ?? '',
    lat: String(branch?.lat ?? ''),
    lng: String(branch?.lng ?? ''),
    radius_m: String(branch?.radius_m ?? 100),
    is_active: branch?.is_active ?? true,
  })
  const [error, setError] = useState<string | null>(null)
  const set = (key: 'name' | 'address' | 'lat' | 'lng' | 'radius_m') => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value })

  const save = useMutation({
    mutationFn: () => {
      const body = {
        name: form.name,
        address: form.address,
        lat: Number(form.lat),
        lng: Number(form.lng),
        radius_m: Number(form.radius_m),
        is_active: form.is_active,
      }
      return branch
        ? unwrap(api.PATCH('/api/v1/manage/branches/{id}/', { params: { path: { id: branch.id } }, body }))
        : unwrap(api.POST('/api/v1/manage/branches/', { body }))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] })
      queryClient.invalidateQueries({ queryKey: ['profile'] })
      onClose()
    },
    onError: (e) => setError(errorText(e)),
  })

  /** Google Maps'dan nusxalangan "41.311081, 69.240562" ni bitta maydonga qo'yish. */
  function pasteCoordinates(text: string) {
    const match = text.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/)
    if (match) setForm({ ...form, lat: match[1], lng: match[2] })
  }

  return (
    <Modal title={branch ? 'Filialni tahrirlash' : 'Yangi filial'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setError(null)
          save.mutate()
        }}
        className="space-y-4"
      >
        <Field label="Nomi">
          <Input value={form.name} onChange={set('name')} required />
        </Field>
        <Field label="Manzil">
          <Input value={form.address} onChange={set('address')} />
        </Field>
        <Field label="Koordinatalar" hint="Google Maps'da ofis nuqtasini bosing va '41.31..., 69.24...' ni shu yerga joylang">
          <Input placeholder="41.311081, 69.240562" onChange={(e) => pasteCoordinates(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kenglik (lat)">
            <Input type="number" step="any" value={form.lat} onChange={set('lat')} required />
          </Field>
          <Field label="Uzunlik (lng)">
            <Input type="number" step="any" value={form.lng} onChange={set('lng')} required />
          </Field>
        </div>
        <Field label="Radius (metr)" hint="Ofis markazidan ruxsat etilgan masofa, metrda kiritiladi. Masalan: 100">
          <Input type="number" min={1} value={form.radius_m} onChange={set('radius_m')} required />
        </Field>
        <label className="flex items-center gap-2 text-sm font-semibold text-ink">
          <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
          Faol
        </label>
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
