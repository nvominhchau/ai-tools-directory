interface DirectoryConfig {
  targetUrl: string;
  selector: string;
  nameSelector: string;
  urlSelector: string;
  descSelector?: string;
}

function validateConfig(config: Record<string, unknown>): DirectoryConfig {
  const errors: string[] = [];
  if (!config.targetUrl || typeof config.targetUrl !== 'string') errors.push('targetUrl is required (string)');
  if (!config.selector || typeof config.selector !== 'string') errors.push('selector is required (string, e.g., "div.tool-item")');
  if (!config.nameSelector || typeof config.nameSelector !== 'string') errors.push('nameSelector is required (string, e.g., "h3 a")');
  if (!config.urlSelector || typeof config.urlSelector !== 'string') errors.push('urlSelector is required (string, e.g., "a.title")');
  if (errors.length > 0) throw new Error(`Directory scraper config invalid: ${errors.join('; ')}`);
  return config as unknown as DirectoryConfig;
}

export async function scrapeDirectory(rawConfig: Record<string, unknown>): Promise<Array<{
  name: string;
  description: string;
  url: string;
  tags: string[];
}>> {
  const config = validateConfig(rawConfig);

  const res = await fetch(config.targetUrl, {
    headers: { 'User-Agent': 'ai-tools-directory/1.0' },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch ${config.targetUrl}: ${res.status}`);
  }

  const html = await res.text();
  const results: Array<{ name: string; description: string; url: string; tags: string[] }> = [];

  const tagName = config.selector.split(' ')[0];
  const itemRegex = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)</${tagName}>`, 'gi');
  const matches = html.matchAll(itemRegex);

  for (const match of matches) {
    const itemHtml = match[0];
    const nameMatch = itemHtml.match(new RegExp(`<${config.nameSelector}[^>]*>(.*?)</${config.nameSelector.split(' ')[0]}>`, 'i'));
    const urlMatch = itemHtml.match(new RegExp(`<${config.urlSelector}[^>]*?href=["']([^"']+)["']`, 'i')) || itemHtml.match(/href=["']([^"']+)["']/i);
    const descMatch = config.descSelector
      ? itemHtml.match(new RegExp(`<${config.descSelector}[^>]*>(.*?)</${config.descSelector.split(' ')[0]}>`, 'i'))
      : null;

    if (nameMatch && urlMatch) {
      results.push({
        name: nameMatch[1].replace(/<[^>]+>/g, '').trim(),
        url: urlMatch[1],
        description: descMatch ? descMatch[1].replace(/<[^>]+>/g, '').trim() : '',
        tags: [],
      });
    }
  }

  return results;
}
