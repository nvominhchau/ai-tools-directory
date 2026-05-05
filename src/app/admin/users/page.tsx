import { getUsers } from '@/lib/dao/users';
import { DataTable } from '@/components/admin/data-table';
import { Input } from '@/components/ui/input';

interface Props {
  searchParams: Promise<{ search?: string; role?: string; status?: string; page?: string }>;
}

const roleBadgeColors: Record<string, string> = {
  submitter: 'bg-blue-100 text-blue-700',
  admin: 'bg-yellow-100 text-yellow-700',
};

const statusBadgeColors: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  suspended: 'bg-red-100 text-red-700',
};

export default async function UsersAdminPage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = parseInt(sp.page || '1', 10);
  const { users, total } = await getUsers(page, 50, sp.search, sp.role as any, sp.status as any);

  const rows = users.map((u) => ({
    id: u.id,
    display_name: u.display_name || '-',
    role: u.role,
    status: u.status,
    submission_count: String(u.submission_count),
    created_at: new Date(u.created_at).toLocaleDateString(),
  }));

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Users ({total})</h1>
      <form className="mb-4 flex gap-3">
        <Input name="search" placeholder="Search by name..." defaultValue={sp.search} />
        <select name="role" defaultValue={sp.role || ''} className="px-3 py-2 border rounded-lg text-sm bg-white">
          <option value="">All Roles</option>
          <option value="submitter">Submitter</option>
          <option value="admin">Admin</option>
        </select>
        <select name="status" defaultValue={sp.status || ''} className="px-3 py-2 border rounded-lg text-sm bg-white">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700">Filter</button>
      </form>
      <div className="bg-white rounded-xl border border-gray-200">
        <DataTable
          columns={[
            { key: 'display_name', header: 'Name' },
            { key: 'role', header: 'Role', type: 'badge', badgeColors: roleBadgeColors },
            { key: 'status', header: 'Status', type: 'badge', badgeColors: statusBadgeColors },
            { key: 'submission_count', header: 'Submissions' },
            { key: 'created_at', header: 'Joined' },
          ]}
          data={rows}
          rowHrefPrefix="/admin/users"
        />
      </div>
    </div>
  );
}
