import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { createClient } from '@supabase/supabase-js';

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function main() {
  const { data: items, error: fetchErr } = await admin
    .from('ingested_tools')
    .select('*')
    .eq('status', 'pending');

  if (fetchErr) { console.error('Fetch error:', fetchErr); return; }
  if (!items || items.length === 0) { console.log('No pending tools found.'); return; }

  console.log(`Pending tools: ${items.length}\n`);

  let approved = 0;
  let skipped = 0;

  for (const item of items) {
    const slug = (item.name || 'tool')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      + '-' + Date.now().toString(36);

    const { error: insertErr } = await admin.from('tools').insert({
      name: item.name,
      slug,
      description: item.description || '',
      url: item.url,
      category_id: item.category_id,
      pricing_model: item.pricing_model || 'free',
      platform_web: item.platform_web ?? true,
      platform_mobile: item.platform_mobile ?? false,
      platform_desktop: item.platform_desktop ?? false,
      platform_api: item.platform_api ?? false,
      tags: item.tags || [],
      use_cases: item.use_cases || [],
      supported_languages: item.supported_languages || ['English'],
      source: 'ingested',
    });

    if (insertErr) {
      console.log(`  ✗ ${item.name}: ${insertErr.message}`);
      skipped++;
    } else {
      await admin.from('ingested_tools').update({ status: 'approved' }).eq('id', item.id);
      approved++;
    }
  }

  console.log(`\nApproved: ${approved}, Skipped: ${skipped}`);
}

main().catch(console.error);
