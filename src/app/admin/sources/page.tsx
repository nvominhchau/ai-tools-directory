import Link from 'next/link';
import { getSources } from '@/lib/dao/sources';
import { DataTable } from '@/components/admin/data-table';
import { Button } from '@/components/ui/button';

const statusBadgeColors: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  paused: 'bg-yellow-100 text-yellow-700',
  error: 'bg-red-100 text-red-700',
};

export default async function SourcesAdminPage() {
  const sources = await getSources();

  const rows = sources.map((s) => ({
    id: s.id,
    name: s.name,
    source_type: s.source_type,
    status: s.status,
    tools_ingested: String(s.tools_ingested),
    last_run_at: s.last_run_at ? new Date(s.last_run_at).toLocaleString() : 'Never',
  }));

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Ingestion Sources</h1>
        <Link href="/admin/sources/new"><Button>Add Source</Button></Link>
      </div>
      <div className="bg-white rounded-xl border border-gray-200">
        <DataTable
          columns={[
            { key: 'name', header: 'Name' },
            { key: 'source_type', header: 'Type' },
            { key: 'status', header: 'Status', type: 'badge', badgeColors: statusBadgeColors },
            { key: 'tools_ingested', header: 'Ingested' },
            { key: 'last_run_at', header: 'Last Run' },
          ]}
          data={rows}
          rowHrefPrefix="/admin/sources"
        />
      </div>
    </div>
  );
}
