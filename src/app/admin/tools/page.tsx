import { getToolsAdmin } from '@/lib/dao/tools';
import { DataTable } from '@/components/admin/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Link from 'next/link';

interface Props {
  searchParams: Promise<{ search?: string; page?: string }>;
}

const sourceBadgeColors: Record<string, string> = {
  ingested: 'bg-purple-100 text-purple-700',
  submitted: 'bg-blue-100 text-blue-700',
  manual: 'bg-gray-100 text-gray-700',
};

export default async function ToolsAdminPage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = parseInt(sp.page || '1', 10);
  const { tools, total } = await getToolsAdmin(page, 50, sp.search);

  const rows = tools.map((t: any) => ({
    id: t.id,
    name: t.name,
    url: t.url,
    source: t.source,
    category: t.category?.name || '-',
    created_at: new Date(t.created_at).toLocaleDateString(),
  }));

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Tools ({total})</h1>
        <Link href="/admin/tools/new">
          <Button>Add Tool</Button>
        </Link>
      </div>
      <form className="mb-4">
        <Input name="search" placeholder="Search tools by name..." defaultValue={sp.search} />
      </form>
      <div className="bg-white rounded-xl border border-gray-200">
        <DataTable
          columns={[
            { key: 'name', header: 'Name' },
            { key: 'url', header: 'URL' },
            { key: 'source', header: 'Source', type: 'badge', badgeColors: sourceBadgeColors },
            { key: 'category', header: 'Category' },
            { key: 'created_at', header: 'Created' },
          ]}
          data={rows}
          rowHrefPrefix="/admin/tools"
        />
      </div>
    </div>
  );
}
