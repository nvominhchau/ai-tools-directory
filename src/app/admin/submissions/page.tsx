import Link from 'next/link';
import { getSubmissions } from '@/lib/dao/submissions';
import { DataTable } from '@/components/admin/data-table';

interface Props {
  searchParams: Promise<{ status?: string; page?: string }>;
}

const statusBadgeColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
};

export default async function SubmissionsPage({ searchParams }: Props) {
  const params = await searchParams;
  const status = params.status || 'pending';
  const page = parseInt(params.page || '1', 10);
  const { submissions, total } = await getSubmissions(status, page);

  const rows = submissions.map((s) => ({
    id: s.id,
    name: s.name,
    url: s.url,
    status: s.status,
    created_at: new Date(s.created_at).toLocaleDateString(),
  }));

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
            { key: 'status', header: 'Status', type: 'badge', badgeColors: statusBadgeColors },
            { key: 'created_at', header: 'Submitted' },
          ]}
          data={rows}
          rowHrefPrefix="/admin/submissions"
        />
      </div>
      <p className="text-sm text-gray-500 mt-4">
        Showing {submissions.length} of {total} submissions
      </p>
    </div>
  );
}
