import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { createClient } from '@supabase/supabase-js';

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function main() {
  // Fix Directory Scraper source
  const { data: dirSource } = await admin
    .from('ingestion_sources')
    .select('id, config')
    .eq('source_type', 'directory')
    .single();

  if (dirSource) {
    await admin.from('ingestion_sources')
      .update({
        config: {
          targetUrl: 'https://theresanaiforthat.com',
          selector: 'div.grid-item',
          nameSelector: 'h3',
          urlSelector: 'a',
          descSelector: 'p'
        }
      })
      .eq('id', dirSource.id);
    console.log('Fixed Directory Scraper source');
  }

  // Fix Product Hunt source
  const { data: phSource } = await admin
    .from('ingestion_sources')
    .select('id')
    .eq('source_type', 'producthunt')
    .single();

  if (phSource) {
    await admin.from('ingestion_sources')
      .update({
        config: { topic: 'ai', maxPosts: 30, apiToken: 'placeholder-token' },
        status: 'paused'
      })
      .eq('id', phSource.id);
    console.log('Fixed Product Hunt source (paused — needs real API token)');
  }

  console.log('Done');
}
main();
