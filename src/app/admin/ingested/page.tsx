import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { IngestedTable } from './ingested-table';

interface Props {
  searchParams: Promise<{ status?: string; page?: string }>;
}

const statusBadgeColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  discarded: 'bg-red-100 text-red-700',
};

export default async function IngestedPage({ searchParams }: Props) {
  const params = await searchParams;
  const status = params.status || 'pending';
  const page = parseInt(params.page || '1', 10);
  const limit = 50;
  const offset = (page - 1) * limit;

  const admin = createAdminClient();
  let query = admin.from('ingested_tools').select('*', { count: 'exact' });

  if (status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(error.message);

  const rows = (data || []).map((item: any) => ({
    id: item.id,
    name: item.name,
    url: item.url,
    status: item.status,
    created_at: new Date(item.created_at).toLocaleDateString(),
  }));

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Ingested Tools</h1>
        <div className="flex gap-2">
          {['pending', 'approved', 'discarded', 'all'].map((s) => (
            <Link
              key={s}
              href={`/admin/ingested?status=${s}`}
              className={`px-3 py-1 text-sm rounded-lg ${
                status === s ? 'bg-indigo-100 text-indigo-700 font-medium' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Link>
          ))}
        </div>
      </div>

      <IngestedTable rows={rows} statusBadgeColors={statusBadgeColors} currentStatus={status} />

      <p className="text-sm text-gray-500 mt-4">
        Showing {rows.length} of {count || 0}
      </p>
    </div>
  );
}
