import { notFound } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCategories } from '@/lib/dao/categories';
import { IngestedDetail } from './ingested-detail';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function IngestedReviewPage({ params }: Props) {
  const { id } = await params;
  const admin = createAdminClient();
  const { data: item, error } = await admin
    .from('ingested_tools')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !item) notFound();

  const categories = await getCategories();

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Review Ingested Tool</h1>
      <IngestedDetail item={item as any} categories={categories} />
    </div>
  );
}
