import { createServerSupabase } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Tool, ToolFormData } from '@/lib/types';
import { generateSlug } from '@/lib/validation';

export async function getToolsByCategory(
  categorySlug: string,
  page = 1,
  limit = 24
): Promise<{ tools: Tool[]; total: number }> {
  const supabase = await createServerSupabase();
  const offset = (page - 1) * limit;

  const { data: category } = await supabase
    .from('categories')
    .select('id')
    .eq('slug', categorySlug)
    .single();

  if (!category) return { tools: [], total: 0 };

  const { data, error, count } = await supabase
    .from('tools')
    .select('*, category:categories(*)', { count: 'exact' })
    .eq('category_id', category.id)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(`Failed to fetch tools: ${error.message}`);
  return { tools: data as Tool[], total: count || 0 };
}

export async function getToolBySlug(slug: string): Promise<Tool | null> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from('tools')
    .select('*, category:categories(*)')
    .eq('slug', slug)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(`Failed to fetch tool: ${error.message}`);
  return data as Tool | null;
}

export async function getTrendingTools(limit = 12): Promise<Tool[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from('tools')
    .select('*, category:categories(*)')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to fetch trending tools: ${error.message}`);
  return data as Tool[];
}

export async function createTool(data: ToolFormData): Promise<Tool> {
  const admin = createAdminClient();
  const slug = generateSlug(data.name);

  const { data: created, error } = await admin
    .from('tools')
    .insert({
      name: data.name,
      slug,
      description: data.description,
      url: data.url,
      category_id: data.category_id,
      pricing_model: data.pricing_model,
      platform_web: data.platform_web,
      platform_mobile: data.platform_mobile,
      platform_desktop: data.platform_desktop,
      platform_api: data.platform_api,
      tags: data.tags,
      use_cases: data.use_cases,
      supported_languages: data.supported_languages,
      source: 'manual',
    })
    .select('*, category:categories(*)')
    .single();

  if (error) throw new Error(`Failed to create tool: ${error.message}`);
  return created as Tool;
}

export async function updateTool(id: string, data: Partial<ToolFormData>): Promise<void> {
  const admin = createAdminClient();
  const updateData: Record<string, unknown> = {};
  if (data.name !== undefined) {
    updateData.name = data.name;
    updateData.slug = generateSlug(data.name);
  }
  if (data.description !== undefined) updateData.description = data.description;
  if (data.url !== undefined) updateData.url = data.url;
  if (data.category_id !== undefined) updateData.category_id = data.category_id;
  if (data.pricing_model !== undefined) updateData.pricing_model = data.pricing_model;
  if (data.platform_web !== undefined) updateData.platform_web = data.platform_web;
  if (data.platform_mobile !== undefined) updateData.platform_mobile = data.platform_mobile;
  if (data.platform_desktop !== undefined) updateData.platform_desktop = data.platform_desktop;
  if (data.platform_api !== undefined) updateData.platform_api = data.platform_api;
  if (data.tags !== undefined) updateData.tags = data.tags;
  if (data.use_cases !== undefined) updateData.use_cases = data.use_cases;
  if (data.supported_languages !== undefined) updateData.supported_languages = data.supported_languages;
  updateData.updated_at = new Date().toISOString();

  const { error } = await admin.from('tools').update(updateData).eq('id', id);
  if (error) throw new Error(`Failed to update tool: ${error.message}`);
}

export async function deleteTool(id: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from('tools').delete().eq('id', id);
  if (error) throw new Error(`Failed to delete tool: ${error.message}`);
}

export async function getToolsAdmin(
  page = 1,
  limit = 50,
  search?: string
): Promise<{ tools: Tool[]; total: number }> {
  const admin = createAdminClient();
  const offset = (page - 1) * limit;
  let query = admin.from('tools').select('*, category:categories(*)', { count: 'exact' });

  if (search) {
    query = query.ilike('name', `%${search}%`);
  }

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(`Failed to fetch tools: ${error.message}`);
  return { tools: data as Tool[], total: count || 0 };
}
