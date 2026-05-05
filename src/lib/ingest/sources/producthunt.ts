interface ProductHuntConfig {
  topic?: string;
  maxPosts?: number;
  apiToken?: string;
}

export async function fetchProductHunt(config: ProductHuntConfig): Promise<Array<{
  name: string;
  description: string;
  url: string;
  tags: string[];
}>> {
  const { topic = 'ai', maxPosts = 30, apiToken } = config;

  if (!apiToken) {
    throw new Error('Product Hunt source requires an API token in config: {"apiToken": "your-token"}');
  }

  const query = `
    query {
      posts(first: ${maxPosts}, topic: "${topic}", order: RANKING) {
        edges {
          node {
            name
            tagline
            website
            topics { edges { node { name } } }
            url
          }
        }
      }
    }
  `;

  const res = await fetch('https://api.producthunt.com/v2/api/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiToken}`,
    },
    body: JSON.stringify({ query }),
  });

  if (!res.ok) {
    throw new Error(`Product Hunt API returned ${res.status}: ${await res.text().then(t => t.slice(0, 200))}`);
  }

  const data = await res.json();

  if (data.errors) {
    throw new Error(`Product Hunt API error: ${JSON.stringify(data.errors).slice(0, 300)}`);
  }

  const edges = data?.data?.posts?.edges || [];

  return edges.map((edge: any) => ({
    name: edge.node.name,
    description: edge.node.tagline || '',
    url: edge.node.website || edge.node.url,
    tags: (edge.node.topics?.edges || []).map((t: any) => t.node.name),
  }));
}
