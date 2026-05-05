import { getCategories } from '@/lib/dao/categories';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default async function CategoriesAdminPage() {
  const categories = await getCategories();

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Categories</h1>

      <form action="/api/admin/categories" method="POST" className="bg-white rounded-xl border border-gray-200 p-6 mb-6 space-y-4">
        <h2 className="font-semibold">Add Category</h2>
        <Input name="name" label="Name" required placeholder="e.g., Healthcare & Biotech" />
        <Input name="slug" label="Slug" required placeholder="healthcare-biotech" />
        <Input name="description" label="Description" />
        <Input name="sort_order" label="Sort Order" type="number" defaultValue="0" />
        <Button type="submit">Add Category</Button>
      </form>

      <div className="bg-white rounded-xl border border-gray-200 divide-y">
        {categories.map((cat) => (
          <div key={cat.id} className="p-4 flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">{cat.name}</p>
              <p className="text-sm text-gray-500">/{cat.slug} &middot; Order: {cat.sort_order}</p>
            </div>
            <form action={`/api/admin/categories/${cat.id}`} method="POST">
              <button name="action" value="delete" className="text-sm text-red-600 hover:text-red-700">Delete</button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
