import type { ToolFormData, PricingModel } from '@/lib/types';

export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    + '-' + Date.now().toString(36);
}

export function validateUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateToolForm(data: FormData): {
  valid: boolean;
  data?: ToolFormData;
  errors?: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  const name = (data.get('name') as string)?.trim();
  if (!name || name.length < 2) errors.name = 'Name must be at least 2 characters';

  const url = (data.get('url') as string)?.trim();
  if (!url || !validateUrl(url)) errors.url = 'Valid URL is required (include https://)';

  const description = (data.get('description') as string)?.trim();
  if (!description || description.length < 10) errors.description = 'Description must be at least 10 characters';

  const category_id = (data.get('category_id') as string);
  if (!category_id) errors.category_id = 'Category is required';

  const pricing_model = (data.get('pricing_model') as PricingModel);
  if (!['free', 'freemium', 'paid'].includes(pricing_model)) errors.pricing_model = 'Invalid pricing model';

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      name,
      description,
      url,
      category_id,
      pricing_model,
      platform_web: data.get('platform_web') === 'true',
      platform_mobile: data.get('platform_mobile') === 'true',
      platform_desktop: data.get('platform_desktop') === 'true',
      platform_api: data.get('platform_api') === 'true',
      tags: (data.get('tags') as string)?.split(',').map((t: string) => t.trim()).filter(Boolean) || [],
      use_cases: (data.get('use_cases') as string)?.split(',').map((u: string) => u.trim()).filter(Boolean) || [],
      supported_languages: (data.get('supported_languages') as string)?.split(',').map((l: string) => l.trim()).filter(Boolean) || ['English'],
    },
  };
}
