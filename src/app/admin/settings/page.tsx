import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function SettingsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Settings</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Homepage Curation</h2>
        <p className="text-sm text-gray-500">These settings affect what appears on the public homepage.</p>
        <Input label="Number of trending tools to show" name="trending_count" type="number" defaultValue="12" />
        <div className="text-sm text-gray-500">More settings coming in future updates — featured tools, hero text, SEO metadata.</div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Search Index</h2>
        <p className="text-sm text-gray-500">Rebuild the PostgreSQL full-text search index if search results seem stale.</p>
        <form action="/api/admin/reindex" method="POST">
          <Button type="submit" variant="secondary">Reindex All Tools</Button>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Admin Users</h2>
        <p className="text-sm text-gray-500">
          Manage who has admin access from the <a href="/admin/users" className="text-indigo-600 hover:underline">Users page</a>.
        </p>
      </div>
    </div>
  );
}
