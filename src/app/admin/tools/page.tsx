import { getToolsAdmin } from '@/lib/dao/tools';
import { getCategories } from '@/lib/dao/categories';
import { DataTable } from '@/components/admin/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Link from 'next/link';

interface Props {
  searchParams: Promise<{ search?: string; page?: string }>;
}

export default async function ToolsAdminPage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = parseInt(sp.page || '1', 10);
  const { tools, total } = await getToolsAdmin(page, 50, sp.search);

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
            { key: 'source', header: 'Source', render: (t: any) => <Badge>{String(t.source)}</Badge> },
            { key: 'category', header: 'Category', render: (t: any) => (t as any).category?.name || '-' },
            { key: 'created_at', header: 'Created', render: (t: any) => new Date(String(t.created_at)).toLocaleDateString() },
          ]}
          data={tools}
        />
      </div>
    </div>
  );
}
