import { notFound } from 'next/navigation';
import { getSourceById, getSourceLogs } from '@/lib/dao/sources';
import { Badge } from '@/components/ui/badge';

interface Props { params: Promise<{ id: string }>; }

export default async function SourceDetailPage({ params }: Props) {
  const { id } = await params;
  const source = await getSourceById(id);
  if (!source) notFound();

  const logs = await getSourceLogs(id);

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">{source.name}</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <dl className="grid grid-cols-2 gap-4 mb-6">
          <div><dt className="text-sm text-gray-500">Type</dt><dd><Badge>{source.source_type}</Badge></dd></div>
          <div><dt className="text-sm text-gray-500">Status</dt><dd><Badge variant={source.status === 'active' ? 'success' : source.status === 'paused' ? 'warning' : 'danger'}>{source.status}</Badge></dd></div>
          <div><dt className="text-sm text-gray-500">Schedule</dt><dd>{source.schedule}</dd></div>
          <div><dt className="text-sm text-gray-500">Last Run</dt><dd>{source.last_run_at ? new Date(source.last_run_at).toLocaleString() : 'Never'}</dd></div>
          <div><dt className="text-sm text-gray-500">Tools Ingested</dt><dd>{source.tools_ingested}</dd></div>
          <div><dt className="text-sm text-gray-500">Config</dt><dd className="text-xs font-mono whitespace-pre-wrap">{JSON.stringify(source.config, null, 2)}</dd></div>
        </dl>

        <form action={`/api/admin/sources/${id}`} method="POST" className="flex flex-wrap gap-3">
          {source.status === 'active' && <button name="action" value="pause" className="px-4 py-2 bg-yellow-600 text-white rounded-lg text-sm">Pause</button>}
          {source.status === 'paused' && <button name="action" value="resume" className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm">Resume</button>}
          <button name="action" value="run" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm">Run Now</button>
          <button name="action" value="delete" className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm">Delete</button>
        </form>
      </div>

      <h2 className="text-lg font-semibold mb-3">Recent Scrape Logs</h2>
      <div className="bg-white rounded-xl border border-gray-200 divide-y">
        {logs.map((log) => (
          <div key={log.id} className="p-3 text-sm">
            <span className="font-medium">{log.tool_name || 'Unknown'}</span>
            {log.status_code && <span className="ml-2 text-gray-500">HTTP {log.status_code}</span>}
            {log.error_message && <span className="ml-2 text-red-600">{log.error_message}</span>}
            <span className="ml-2 text-gray-400">{new Date(log.created_at).toLocaleString()}</span>
          </div>
        ))}
        {logs.length === 0 && <p className="p-4 text-gray-500 text-sm">No logs yet.</p>}
      </div>
    </div>
  );
}
