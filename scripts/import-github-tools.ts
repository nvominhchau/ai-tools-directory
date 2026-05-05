import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { createClient } from '@supabase/supabase-js';
import { generateDedupKey } from '../src/lib/auth';

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function searchGitHub(query: string, maxRepos: number) {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=${maxRepos}`;
  const res = await fetch(url, {
    headers: { 'Accept': 'application/vnd.github.v3+json', 'User-Agent': 'ai-tools-directory/1.0' },
  });
  if (!res.ok) throw new Error(`GitHub API returned ${res.status}`);
  const data = await res.json();
  return (data.items || []).map((repo: any) => ({
    name: repo.name,
    description: repo.description || '',
    url: repo.html_url,
    tags: [...(repo.topics || []).slice(0, 8), repo.language].filter(Boolean),
    stars: repo.stargazers_count,
  }));
}

function classifyCategory(tool: { name: string; description: string; tags: string[] }): string | null {
  const text = (tool.name + ' ' + tool.description + ' ' + tool.tags.join(' ')).toLowerCase();
  if (text.match(/chat|llm|gpt|claude|gemini|chatbot|conversation|assistant|langua.?model/)) return 'chat-assistants';
  if (text.match(/image|diffusion|stable.?diffusion|midjourney|dall.?e|photo|picture|art|generative.?art|img2img/)) return 'image-design';
  if (text.match(/code|programming|developer|copilot|autocomplete|ide|refactor|debug/)) return 'code-development';
  if (text.match(/audio|voice|speech|music|sound|tts|text.to.speech|transcription|whisper/)) return 'audio-voice';
  if (text.match(/video|animation|deepfake|motion|film/)) return 'video-animation';
  if (text.match(/text|writing|copy.?writing|content|blog|summari|paraphras/)) return 'text-writing';
  if (text.match(/data|analytics|visualization|business.intelligence|dashboard|sql/)) return 'data-analytics';
  if (text.match(/agent|automation|workflow|orchestration|no.?code|low.?code|scraping|browser/)) return 'productivity-automation';
  if (text.match(/3d|modeling|render|blender|three\.js|mesh/)) return '3d-modeling';
  if (text.match(/marketing|seo|social.media|ads|advertising|email.campaign/)) return 'marketing-seo';
  if (text.match(/education|learning|tutor|course|study|research|paper/)) return 'education-research';
  if (text.match(/finance|trading|stock|crypto|business|legal|law|hr|recruit/)) return 'business-finance';
  return null;
}

async function main() {
  console.log('Searching GitHub for AI tools...\n');

  // Multiple broad queries for AI-related repos
  const queries = [
    'topic:machine-learning stars:>500',
    'topic:ai stars:>300',
    'topic:deep-learning stars:>500',
    'topic:llm stars:>200',
    'ai agent tool language:python stars:>300',
    'ai generator tool stars:>200',
  ];

  const allRepos: Map<string, any> = new Map();

  for (const query of queries) {
    console.log(`  Searching: ${query}`);
    try {
      const results = await searchGitHub(query, 20);
      for (const repo of results) {
        if (!allRepos.has(repo.url)) {
          allRepos.set(repo.url, repo);
        }
      }
      console.log(`    Found ${results.length} repos`);
    } catch (err: any) {
      console.log(`    Failed: ${err.message}`);
    }
  }

  const tools = Array.from(allRepos.values())
    .sort((a, b) => b.stars - a.stars)
    .slice(0, 80);

  console.log(`\nTotal unique repos: ${tools.length}`);

  // Ensure source exists
  let { data: source } = await admin
    .from('ingestion_sources')
    .select('id')
    .eq('source_type', 'github')
    .single();

  if (!source) {
    const { data: newSource } = await admin
      .from('ingestion_sources')
      .insert({ name: 'GitHub Trending', source_type: 'github', schedule: 'manual' })
      .select('id')
      .single();
    source = newSource;
  }

  console.log(`Source ID: ${source!.id}\n`);

  // Cache categories
  const { data: categories } = await admin.from('categories').select('id, slug');

  let inserted = 0;
  let duplicates = 0;

  for (const tool of tools) {
    const dedupKey = generateDedupKey(tool.name, tool.url);

    const { data: existing } = await admin
      .from('ingested_tools')
      .select('id')
      .eq('dedup_key', dedupKey)
      .maybeSingle();

    if (existing) { duplicates++; continue; }

    const categorySlug = classifyCategory(tool);
    const categoryId = categorySlug
      ? categories?.find((c: any) => c.slug === categorySlug)?.id || null
      : null;

    const { error } = await admin.from('ingested_tools').insert({
      name: tool.name,
      description: tool.description.slice(0, 500),
      url: tool.url,
      tags: tool.tags.slice(0, 8),
      source_id: source!.id,
      dedup_key: dedupKey,
      status: 'pending',
      pricing_model: 'free',
      platform_web: true,
      platform_api: tool.tags.some((t: string) => t.match(/api|sdk|library/)),
      category_id: categoryId,
      raw_data: { source: 'github', stars: tool.stars, tags: tool.tags },
    });

    if (error) {
      console.log(`  ✗ ${tool.name}: ${error.message}`);
    } else {
      inserted++;
      if (inserted % 10 === 0) console.log(`  ... ${inserted} inserted ...`);
    }
  }

  console.log(`\nDone! Inserted: ${inserted}, Duplicates: ${duplicates}, Total in DB: ${inserted + duplicates}`);
}

main().catch(console.error);
