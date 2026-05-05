import Link from 'next/link';
import { getSubmissions } from '@/lib/dao/submissions';
import { DataTable } from '@/components/admin/data-table';
import { Badge } from '@/components/ui/badge';

interface Props {
  searchParams: Promise<{ status?: string; page?: string }>;
}

const statusColor: Record<string, 'warning' | 'success' | 'danger'> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
};

export default async function SubmissionsPage({ searchParams }: Props) {
  const params = await searchParams;
  const status = params.status || 'pending';
  const page = parseInt(params.page || '1', 10);
  const { submissions, total } = await getSubmissions(status, page);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Submissions</h1>
        <div className="flex gap-2">
          {['pending', 'approved', 'rejected', 'all'].map((s) => (
            <Link
              key={s}
              href={`/admin/submissions?status=${s}`}
              className={`px-3 py-1 text-sm rounded-lg ${
                status === s
                  ? 'bg-indigo-100 text-indigo-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Link>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-xl border border-gray-200">
        <DataTable
          columns={[
            { key: 'name', header: 'Name' },
            { key: 'url', header: 'URL' },
            {
              key: 'status',
              header: 'Status',
              render: (sub: any) => (
                <Badge variant={statusColor[String(sub.status)] || 'default'}>
                  {String(sub.status)}
                </Badge>
              ),
            },
            {
              key: 'created_at',
              header: 'Submitted',
              render: (sub: any) => new Date(String(sub.created_at)).toLocaleDateString(),
            },
          ]}
          data={submissions}
          getRowHref={(sub: any) => `/admin/submissions/${sub.id}`}
        />
      </div>
      <p className="text-sm text-gray-500 mt-4">
        Showing {submissions.length} of {total} submissions
      </p>
    </div>
  );
}
