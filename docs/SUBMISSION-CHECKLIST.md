# Submission checklist (dated)

Internal freeze: **2027-01-12**. Deadline: **2027-01-15 23:59 UTC**. Judging ends 2027-01-22.
Owner: **U** = user, **A** = agent.

| Date | Item | Owner | State |
|---|---|---|---|
| Dec 20 | Judge address sourced from `config/97.json`; `0x29Cfd06d` purged | A | ✅ |
| Dec 20 | Proof Passport `/passport` (copy, PNG, print) | A | ✅ |
| Dec 20 | 33 contract tests + 21 data tests green | A | ✅ (now 49 data tests) |
| Dec 20 | Sourcify status check (read-only) | A | ✅ v1+Judge verified; v2/v3/E2E not |
| Dec 20 | Short-window auction plan prepared (not deployed) | A | ✅ plan only |
| TBD | Approve short-window deployment (if wanted) | U | ⬜ |
| TBD | 5–7 optional testers recruited (recommended target, not a requirement) | U | ⬜ |
| TBD | Final 2:55 film recorded with own voice (or synthetic approved) | U + A | ⬜ |
| TBD | X launch thread posted from @envel_xyz | U | ⬜ |
| TBD | HackQuest project fields completed (links, deployment, images) | U | ⬜ |
| TBD | Judge Auction settles (Jan 19) and keeper runs | A | ⬜ |
| Jan 10 | Signed-out + mobile QA of all routes | A | ⬜ |
| Jan 11 | All four submission links verified logged-out | U + A | ⬜ |
| **Jan 12** | **Submit on HackQuest** (Zama track) | U | ⬜ |
| Jan 13–14 | Buffer: fix broken links only, no new features | A | ⬜ |
| Jan 15 | Hard stop 23:59 UTC | - | - |

## The four required links
1. Codebase: `https://github.com/rahaman786mys/envel`
2. App website: `https://rahaman786mys.github.io/envel/`
3. X post: (post `docs/X-THREAD.md`, then paste URL)
4. Video pitch: (upload the final film, paste URL)

## Final QA gates
- [x] `pnpm build` static export passes with basePath `/envel` (local release candidate, 2026-12-20)
- [x] `forge test` 33 passed, 1 fork-only test skipped
- [x] `pnpm vitest run` 49/49
- [x] 141-check browser interaction regression under `/envel/`
- [x] 108/108 responsive route/viewport combinations, zero page overflow
- [x] named contrast targets pass WCAG AA
- [x] link crawl: 0 broken internal links or anchors
- [ ] public deployment check after pushing (owner)
- [x] no `console.*` / `localStorage` / analytics in app source
- [x] no private values in URLs, metadata or screenshots
- [x] all claims match `docs/DEMO-EVIDENCE.md`
