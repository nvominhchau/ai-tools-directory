import { getCategories } from '@/lib/dao/categories';
import { ToolForm } from '@/components/tools/tool-form';

export default async function NewToolPage() {
  const categories = await getCategories();

  return (
    <div className="max-w-7xl mx-auto">
      <ToolForm categories={categories} mode="admin_create" />
    </div>
  );
}
