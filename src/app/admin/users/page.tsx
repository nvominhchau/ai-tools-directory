import { getUsers } from '@/lib/dao/users';
import { DataTable } from '@/components/admin/data-table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

interface Props {
  searchParams: Promise<{ search?: string; role?: string; status?: string; page?: string }>;
}

const statusColor: Record<string, 'success' | 'danger'> = { active: 'success', suspended: 'danger' };
const roleColor: Record<string, 'info' | 'warning'> = { submitter: 'info', admin: 'warning' };

export default async function UsersAdminPage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = parseInt(sp.page || '1', 10);
  const { users, total } = await getUsers(page, 50, sp.search, sp.role as any, sp.status as any);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Users ({total})</h1>
      <form className="mb-4 flex gap-3">
        <Input name="search" placeholder="Search by name..." defaultValue={sp.search} />
        <select name="role" defaultValue={sp.role || ''} className="px-3 py-2 border rounded-lg text-sm">
          <option value="">All Roles</option>
          <option value="submitter">Submitter</option>
          <option value="admin">Admin</option>
        </select>
        <select name="status" defaultValue={sp.status || ''} className="px-3 py-2 border rounded-lg text-sm">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm">Filter</button>
      </form>
      <div className="bg-white rounded-xl border border-gray-200">
        <DataTable
          columns={[
            { key: 'display_name', header: 'Name' },
            { key: 'role', header: 'Role', render: (u: any) => <Badge variant={roleColor[String(u.role)] || 'default'}>{String(u.role)}</Badge> },
            { key: 'status', header: 'Status', render: (u: any) => <Badge variant={statusColor[String(u.status)] || 'default'}>{String(u.status)}</Badge> },
            { key: 'submission_count', header: 'Submissions' },
            { key: 'created_at', header: 'Joined', render: (u: any) => new Date(String(u.created_at)).toLocaleDateString() },
          ]}
          data={users}
          getRowHref={(u: any) => `/admin/users/${u.id}`}
        />
      </div>
    </div>
  );
}
