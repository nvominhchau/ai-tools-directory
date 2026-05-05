import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { createClient } from '@supabase/supabase-js';

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function main() {
  const { data: sources } = await admin.from('ingestion_sources').select('*');
  if (!sources || sources.length === 0) { console.log('No sources found.'); return; }
  for (const s of sources) {
    console.log(`ID: ${s.id}`);
    console.log(`Name: ${s.name}`);
    console.log(`Type: ${s.source_type}`);
    console.log(`Config: ${JSON.stringify(s.config)}`);
    console.log('---');
  }
}
main();
