import { useQuery } from '@tanstack/react-query'
import { NavLink, Navigate, Outlet } from 'react-router'

import { api, ApiError, unwrap } from '../../shared/api/client'
import type { Profile } from '../../shared/api/types'
import { useAuth } from '../../shared/auth/auth'
import { Button, Spinner } from '../../shared/ui/ui'

type NavItem = { to: string; label: string; icon: string; end?: boolean; adminOnly?: boolean; reviewerOnly?: boolean }

const NAV: NavItem[] = [
  { to: '/admin', label: 'Bosh sahifa', icon: '🏠', end: true },
  { to: '/admin/report', label: 'Hisobot', icon: '📊' },
  { to: '/admin/attempts', label: 'Shubhali urinishlar', icon: '⚠️' },
  { to: '/admin/offsite-checks', label: 'Undiruvchilar davomati', icon: '📍', reviewerOnly: true },
  { to: '/admin/employees', label: 'Xodimlar', icon: '👥' },
  { to: '/admin/branches', label: 'Filiallar', icon: '🏢' },
  { to: '/admin/shifts', label: 'Smenalar', icon: '🕘' },
  { to: '/admin/holidays', label: 'Bayramlar', icon: '🎉' },
  { to: '/admin/consent-texts', label: 'Rozilik matni', icon: '📄', adminOnly: true },
]

export type AdminContext = { profile: Profile }

export function AdminLayout() {
  const { hasToken, profile, logout } = useAuth()
  const canReview = profile.data?.can_review_collector_attendance ?? false
  // Telegram hali yo'q — tekshiruvchi yangi qaydlarni menyudagi hisoblagichdan biladi (har daqiqada yangilanadi).
  const offsiteCount = useQuery({
    queryKey: ['offsite-count'],
    queryFn: () => unwrap(api.GET('/api/v1/manage/offsite-checks/count/')),
    enabled: canReview,
    refetchInterval: 60_000,
  })

  if (!hasToken) return <Navigate to="/admin/login" replace />
  if (profile.isPending) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Spinner />
      </div>
    )
  }
  if (profile.isError) {
    const forbidden = profile.error instanceof ApiError && profile.error.status === 403
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div className="max-w-sm space-y-4">
          <p className="text-lg font-semibold text-ink">
            {forbidden ? "Boshqaruv paneli faqat menejer va adminlar uchun." : profile.error.message}
          </p>
          <Button onClick={logout}>Chiqish</Button>
        </div>
      </div>
    )
  }

  const me = profile.data
  return (
    <div className="min-h-screen lg:flex">
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:border-r lg:border-b-0">
        <div className="flex items-center gap-3 px-5 py-4">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-info text-xl text-primary">✓</div>
          <div>
            <div className="font-extrabold text-primary">Attendance</div>
            <div className="text-xs text-muted">Boshqaruv paneli</div>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
          {NAV.filter((item) => (!item.adminOnly || me.is_admin) && (!item.reviewerOnly || canReview)).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                  isActive ? 'bg-primary text-white' : 'text-ink hover:bg-info'
                }`
              }
            >
              <span>{item.icon}</span>
              {item.label}
              {item.reviewerOnly && !!offsiteCount.data?.pending && (
                <span
                  title={offsiteCount.data.overdue ? `${offsiteCount.data.overdue} tasi 24 soatdan ko'p javobsiz` : undefined}
                  className={`ml-auto rounded-full px-2 py-0.5 text-xs font-bold text-white ${
                    offsiteCount.data.overdue ? 'bg-danger' : 'bg-warning'
                  }`}
                >
                  {offsiteCount.data.pending}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex-1">
        <header className="flex items-center justify-end gap-3 px-6 py-4">
          <div className="text-right">
            <div className="text-sm font-bold text-ink">{me.full_name}</div>
            <div className="text-xs text-muted">
              {me.is_admin ? 'Admin' : 'Menejer'} · {me.branches.map((b) => b.name).join(', ') || 'filial biriktirilmagan'}
            </div>
          </div>
          <Button variant="secondary" onClick={logout}>
            Chiqish
          </Button>
        </header>
        <main className="px-4 pb-10 sm:px-6">
          <Outlet context={{ profile: me } satisfies AdminContext} />
        </main>
      </div>
    </div>
  )
}
