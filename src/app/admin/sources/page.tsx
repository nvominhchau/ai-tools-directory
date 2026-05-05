import Link from 'next/link';
import { getSources } from '@/lib/dao/sources';
import { DataTable } from '@/components/admin/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default async function SourcesAdminPage() {
  const sources = await getSources();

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
            { key: 'source_type', header: 'Type', render: (s: any) => <Badge>{String(s.source_type)}</Badge> },
            { key: 'status', header: 'Status', render: (s: any) => <Badge variant={s.status === 'active' ? 'success' : s.status === 'paused' ? 'warning' : 'danger'}>{String(s.status)}</Badge> },
            { key: 'tools_ingested', header: 'Tools Ingested' },
            { key: 'last_run_at', header: 'Last Run', render: (s: any) => s.last_run_at ? new Date(String(s.last_run_at)).toLocaleString() : 'Never' },
          ]}
          data={sources}
          getRowHref={(s: any) => `/admin/sources/${s.id}`}
        />
      </div>
    </div>
  );
}
