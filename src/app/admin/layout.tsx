import { AdminSidebar } from '@/components/layout/admin-sidebar';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex">
      <AdminSidebar />
      <div className="flex-1 min-w-0 bg-gray-50 min-h-screen">
        <div className="p-8">{children}</div>
      </div>
    </div>
  );
}
