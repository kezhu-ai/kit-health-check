#!/usr/bin/env node
// kit-health-check — audit a multi-repo open-source kit.
//
// Usage:
//   node src/index.js <owner> <repo1> [repo2 ...]
//   node src/index.js --kit=kezhu-ai
//
// Outputs a Markdown health report to stdout.

const https = require('https');
const { URL } = require('url');

function fetchJSON(url, options = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = https.get({
      hostname: u.hostname,
      path: u.pathname + u.search,
      headers: {
        'User-Agent': 'kit-health-check/0.1',
        'Accept': 'application/vnd.github+json',
        ...(options.token ? { 'Authorization': `Bearer ${options.token}` } : {}),
        ...(options.headers || {}),
      },
    }, (res) => {
      let body = '';
      res.on('data', (c) => body += c);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try { resolve(JSON.parse(body)); }
          catch (e) { reject(new Error(`parse ${url}: ${e.message}`)); }
        } else {
          reject(new Error(`GET ${url} -> ${res.statusCode}`));
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function checkRepo(owner, repo) {
  const base = `https://api.github.com/repos/${owner}/${repo}`;
  const token = process.env.GITHUB_TOKEN;

  try {
    const r = await fetchJSON(base, { token });
    const issues = await fetchJSON(`${base}?path=/issues`, { token }).catch(() => null);

    return {
      name: r.full_name,
      description: r.description || '',
      stars: r.stargazers_count,
      forks: r.forks_count,
      open_issues: r.open_issues_count,
      license: r.license ? r.license.spdx_id : 'NONE',
      archived: r.archived,
      pushed_at: r.pushed_at,
      has_issues: r.has_issues,
      has_wiki: r.has_wiki,
      default_branch: r.default_branch,
      topics: r.topics || [],
      url: r.html_url,
    };
  } catch (e) {
    return { name: `${owner}/${repo}`, error: e.message };
  }
}

function daysAgo(iso) {
  if (!iso) return '?';
  const then = new Date(iso).getTime();
  const now = Date.now();
  return Math.floor((now - then) / 86400000);
}

function grade(repo) {
  if (repo.error) return { grade: 'N/A', emoji: '⚠️', reason: repo.error };
  let score = 0;
  if (repo.stars >= 10) score++;
  if (repo.stars >= 100) score++;
  if (repo.stars >= 1000) score++;
  if (!repo.archived) score++;
  if (daysAgo(repo.pushed_at) < 90) score++;
  if (repo.license !== 'NONE') score++;
  if (repo.open_issues < 50) score++;
  if (repo.has_issues) score++;
  if (repo.description) score++;
  return {
    grade: ['F', 'D', 'C', 'B', 'A'][Math.min(4, Math.floor(score / 2))] || 'A+',
    score: `${score}/9`,
  };
}

function renderRow(repo) {
  if (repo.error) {
    return `| \`${repo.name}\` | ⚠️ error | ${repo.error} |`;
  }
  const g = grade(repo);
  return `| [${repo.name}](${repo.url}) | ${g.grade} (${g.score}) | ${repo.stars}★ | ${repo.forks} fork | ${repo.open_issues} open | ${repo.license} | last push ${daysAgo(repo.pushed_at)}d ago |`;
}

async function main() {
  const args = process.argv.slice(2);
  let owner;
  let repos = [];
  for (const a of args) {
    if (a.startsWith('--kit=')) {
      owner = a.slice('--kit='.length);
    } else if (!a.startsWith('--')) {
      repos.push(a);
    }
  }
  if (!owner) {
    console.error('Usage: kit-health-check <owner> <repo1> [repo2 ...]');
    console.error('   or: kit-health-check --kit=<owner>');
    process.exit(1);
  }
  if (repos.length === 0) {
    // default: check the 4 kezhu-ai tools
    repos = ['ctxguard', 'mcp-sentry', 'recall-ai', 'pinpoint'];
  }

  const checked = await Promise.all(repos.map((r) => checkRepo(owner, r)));

  const now = new Date().toISOString().slice(0, 10);
  let md = `# Kit health report — ${owner}\n\n`;
  md += `Generated: ${now}\n\n`;
  md += `## Summary\n\n`;
  md += `| Repo | Grade | Stars | Forks | Open issues | License | Last push |\n`;
  md += `|------|-------|------|-------|-------------|---------|-----------|\n`;
  for (const r of checked) md += renderRow(r) + '\n';
  md += '\n## Per-repo detail\n\n';
  for (const r of checked) {
    md += `### ${r.name}\n\n`;
    if (r.error) { md += `> ⚠️ ${r.error}\n\n`; continue; }
    md += `- URL: ${r.url}\n`;
    md += `- Description: ${r.description || '_none_'}\n`;
    md += `- Stars: ${r.stars}\n`;
    md += `- Forks: ${r.forks}\n`;
    md += `- Open issues: ${r.open_issues}\n`;
    md += `- License: ${r.license}\n`;
    md += `- Last push: ${r.pushed_at} (${daysAgo(r.pushed_at)} days ago)\n`;
    md += `- Default branch: ${r.default_branch}\n`;
    md += `- Topics: ${(r.topics || []).join(', ') || '_none_'}\n`;
    md += `- Archived: ${r.archived}\n\n`;
  }
  console.log(md);
}

main().catch((e) => { console.error(e); process.exit(2); });
