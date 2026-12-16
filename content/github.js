// One source of truth for Netlify, the local server and the direct browser fallback.
export const account = "wregR";

export async function publicRepositories(get = fetch, signal) {
  const items = new Map();
  for (let page = 1; ; page++) {
    const url = new URL("https://api.github.com/users/" + account + "/repos");
    url.search = new URLSearchParams({ type: "owner", sort: "pushed", direction: "desc", per_page: 100, page });
    const response = await get(url, {
      signal, credentials: "omit", referrerPolicy: "no-referrer", headers: { Accept: "application/vnd.github+json" },
    });
    if (!response.ok) throw Error("GitHub " + response.status);
    const data = await response.json();
    if (!Array.isArray(data)) throw Error("Invalid GitHub response");
    for (const repo of data) {
      if (repo.private !== false || repo.owner?.login?.toLowerCase() !== account.toLowerCase()) continue;
      if (!/^[a-z\d_.-]+$/i.test(repo.name) || !Number.isInteger(repo.id)) continue;
      items.set(repo.id, {
        id: repo.id, name: repo.name, description: repo.description || "",
        stars: repo.stargazers_count, language: repo.language || "",
        pushedAt: repo.pushed_at || repo.updated_at, fork: !!repo.fork, archived: !!repo.archived,
        topics: repo.topics || []
      });
    }
    if (data.length < 100) break;
    if (page >= 50) throw Error("Incomplete GitHub snapshot");
  }
  return { items: [...items.values()], updatedAt: new Date().toISOString() };
}
