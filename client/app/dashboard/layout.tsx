import { DashboardSidebar } from "@/components/dashboard/sidebar"
import { ALL_ROLES, requireRole } from "@/lib/server-auth"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { role } = await requireRole(ALL_ROLES)

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      <DashboardSidebar role={role} />
      <section aria-label="Dashboard content" className="min-w-0 flex-1">
        {children}
      </section>
    </div>
  )
}
