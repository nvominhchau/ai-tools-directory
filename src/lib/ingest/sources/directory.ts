interface DirectoryConfig {
  targetUrl: string;
  selector: string;
  nameSelector: string;
  urlSelector: string;
  descSelector?: string;
}

export async function scrapeDirectory(config: DirectoryConfig): Promise<Array<{
  name: string;
  description: string;
  url: string;
  tags: string[];
}>> {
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
    const urlMatch = itemHtml.match(/href=["']([^"']+)["']/i);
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
