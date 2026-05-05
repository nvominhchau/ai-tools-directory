import { getDashboardStats } from '@/lib/dao/audit';
import { StatsCards } from '@/components/admin/stats-cards';

export default async function AdminDashboard() {
  const stats = await getDashboardStats();

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Dashboard</h1>
      <StatsCards stats={stats} />
    </div>
  );
}
