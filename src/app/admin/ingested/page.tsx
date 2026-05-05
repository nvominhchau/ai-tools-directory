import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { DataTable } from '@/components/admin/data-table';
import { Badge } from '@/components/ui/badge';

interface Props {
  searchParams: Promise<{ status?: string; page?: string }>;
}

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
      <div className="bg-white rounded-xl border border-gray-200">
        <DataTable
          columns={[
            { key: 'name', header: 'Name' },
            { key: 'url', header: 'URL' },
            {
              key: 'status',
              header: 'Status',
              render: (item: any) => <Badge>{String(item.status)}</Badge>,
            },
            {
              key: 'created_at',
              header: 'Ingested',
              render: (item: any) => new Date(String(item.created_at)).toLocaleDateString(),
            },
          ]}
          data={data || []}
          getRowHref={(item: any) => `/admin/ingested/${item.id}`}
        />
      </div>
      <p className="text-sm text-gray-500 mt-4">
        Showing {data?.length || 0} of {count || 0}
      </p>
    </div>
  );
}
