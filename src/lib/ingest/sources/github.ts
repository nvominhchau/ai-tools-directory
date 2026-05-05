interface GitHubSourceConfig {
  language?: string;
  since?: 'daily' | 'weekly' | 'monthly';
  maxRepos?: number;
}

export async function fetchGitHubTrending(config: GitHubSourceConfig): Promise<Array<{
  name: string;
  description: string;
  url: string;
  tags: string[];
}>> {
  const { language, maxRepos = 30 } = config;

  const query = `topic:ai+topic:tool${language ? `+language:${language}` : ''}`;
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=${maxRepos}`;

  const res = await fetch(url, {
    headers: {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'ai-tools-directory/1.0',
    },
  });

  if (!res.ok) {
    throw new Error(`GitHub API returned ${res.status}`);
  }

  const data = await res.json();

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
