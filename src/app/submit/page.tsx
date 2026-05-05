import { getCategories } from '@/lib/dao/categories';
import { getCurrentUser } from '@/lib/auth';
import { ToolForm } from '@/components/tools/tool-form';

export default async function SubmitPage() {
  const [categories, userResult] = await Promise.all([
    getCategories(),
    getCurrentUser(),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <ToolForm
        categories={categories}
        userStatus={userResult?.profile?.status}
      />
    </div>
  );
}
