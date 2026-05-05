import { notFound } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCategories } from '@/lib/dao/categories';
import { ToolsEditForm } from './tools-edit-form';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ToolsEditPage({ params }: Props) {
  const { id } = await params;
  const admin = createAdminClient();

  const { data: tool, error } = await admin
    .from('tools')
    .select('*, category:categories(*)')
    .eq('id', id)
    .single();

  if (error || !tool) notFound();

  const categories = await getCategories();

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Edit Tool: {tool.name}</h1>
      <ToolsEditForm tool={tool as any} categories={categories} />
    </div>
  );
}
