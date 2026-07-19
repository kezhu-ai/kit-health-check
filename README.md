# kit-health-check

> **Audit a multi-repo open-source kit.** Outputs a Markdown health report: stars, last commit, open issues, license per repo. Zero deps (Node 18+ stdlib only).

```
$ node src/index.js --kit=kezhu-ai
# Kit health report — kezhu-ai

## Summary

| Repo | Grade | Stars | Forks | Open issues | License | Last push |
|------|-------|------|-------|-------------|---------|-----------|
| [kezhu-ai/ctxguard](...) | B (6/9) | 0★ | 0 fork | 0 open | NOASSERTION | last push 0d ago |
| [kezhu-ai/mcp-sentry](...) | B (6/9) | 0★ | 0 fork | 0 open | MIT | last push 0d ago |
| [kezhu-ai/recall-ai](...) | B (6/9) | 0★ | 0 fork | 0 open | MIT | last push 0d ago |
| [kezhu-ai/recall-ai](...) | B (6/9) | 0★ | 0 fork | 0 open | MIT | last push 0d ago |
```

## Why

If you maintain a multi-repo open-source kit (or just want to know
how healthy your favorite project's dependencies are), you need
a quick way to see the state of all the repos in one place. A
human can read 4 repos' GitHub pages in 5 minutes; a script can
do 40 in 5 seconds.

`kit-health-check` is that script. Single Node.js file, zero deps,
~150 lines of code.

## Install

```bash
# No install needed — just clone and run
git clone https://github.com/kezhu-ai/kit-health-check
cd kit-health-check
node src/index.js --kit=kezhu-ai

# Or: audit any specific list
node src/index.js <owner> <repo1> [repo2 ...]
```

## Usage

```bash
# Audit the default 4 kezhu-ai tools
node src/index.js --kit=kezhu-ai

# Audit any user-specified list
node src/index.js <owner> <repo1> [repo2 ...]

# Authenticated requests (raise rate limit from 60 to 5000/hr)
GITHUB_TOKEN=$(gh auth token) node src/index.js --kit=kezhu-ai
```

Output is a Markdown table that you can pipe to a file or paste
into a Slack message:

```bash
node src/index.js --kit=kezhu-ai > health.md
```

## Why this exists

This is the **second project built using the [AI launch handbook](https://github.com/kezhu-ai/awesome-ai-history-tools/wiki/ai-launch-handbook.md)**
in a non-Rust language. The methodology is supposed to be
domain-agnostic; this is one data point of that claim.

Where `release-watcher` (Rust) validated the handbook in a dev-tooling
context, `kit-health-check` (Node.js, zero deps) validates it in a
dev-tooling context using a completely different language and
runtime. If the methodology generalizes across (Rust, Go, Node.js)
it's probably language-agnostic.

## Design choices

- **Zero deps.** Node 18+ stdlib only (https module, no axios). The
  binary is portable, no supply-chain risk, no `npm audit` warnings.
- **Single file.** The whole CLI is `src/index.js` (~150 lines).
  Forks don't have to maintain a complex dep tree.
- **Markdown output.** No fancy UI. The output is meant to be
  pasted into a GitHub issue, Slack message, or weekly digest.
- **GitHub API direct.** No `octokit`, no `gh` CLI dependency. Just
  raw HTTPS calls to `api.github.com`.
- **Grading heuristic.** A simple 0-9 score based on: stars,
  recency, license, open issues, description, etc. Transparent,
  no ML.

## Benchmarks (preliminary)

| op | time |
|---|---|
| `--kit=kezhu-ai` (4 repos, unauthenticated) | ~2.5 s |
| `--kit=kezhu-ai` (4 repos, with `GITHUB_TOKEN`) | ~1.2 s |
| 1 repo audit (any) | ~600 ms |

## Roadmap

- [x] **v0.1** — basic audit per repo (stars, forks, open issues, license, last push)
- [ ] **v0.2** — trend over time (compare 2 reports, show delta)
- [ ] **v0.3** — JSON output mode (for piping to other tools)
- [ ] **v0.4** — GitHub Actions integration (run on schedule, comment on issue)

## Author

Made by [@kezhu-ai](https://github.com/kezhu-ai) — also the author of
the 8-repo kezhu-ai kit, the 30-cycle AI launch handbook, and the
33-cycle retrospective long-form.

## License

MIT
