interface GitHubSourceConfig {
  language?: string;
  query?: string;
  maxRepos?: number;
}

export async function fetchGitHubTrending(config: GitHubSourceConfig): Promise<Array<{
  name: string;
  description: string;
  url: string;
  tags: string[];
}>> {
  const { language, maxRepos = 30, query } = config;

  const searchQuery = query || `topic:machine-learning+stars:>100${language ? `+language:${language}` : ''}`;
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(searchQuery)}&sort=stars&order=desc&per_page=${maxRepos}`;

  const res = await fetch(url, {
    headers: {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'ai-tools-directory/1.0',
    },
  });

  if (!res.ok) {
    throw new Error(`GitHub API returned ${res.status}: ${await res.text().then(t => t.slice(0, 200))}`);
  }

  const data = await res.json();

  if (!data.items) {
    throw new Error(`GitHub API response missing items: ${JSON.stringify(data).slice(0, 200)}`);
  }

  return (data.items || []).map((repo: any) => ({
    name: repo.name,
    description: repo.description || '',
    url: repo.html_url,
    tags: [
      ...(repo.topics || []).slice(0, 5),
      repo.language,
    ].filter(Boolean),
  }));
}
