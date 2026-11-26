# Poster Style Copier — Development Guide

> How we build this project. Applies the rules in [CLAUDE.md](CLAUDE.md) to this generator.
> Product spec: [Poster-Style-Copier-Plan.md](Poster-Style-Copier-Plan.md). Read the section you need, not the whole file.

---

## 1. Project snapshot

| | |
|---|---|
| What | Browser-only, **versatile** poster maker: copies any reference poster's **style** (not its brand or artwork) onto your own raw product photo. Not limited to the soda design |
| Flow | Reference first → your product → explore 3–4 variations → edit → export |
| Status | Phase 3 (Building). S1–S5 done; re-planned Nov 26 to a flexible design engine (plan §10) |
| Hosting | Vercel Hobby, static site, no server |
| Users | You, plus friends you send the link to. Personal, non-commercial |
| AI rendering | Not now. Every pixel is drawn by code |
| Build order | Plan §10: v1 versatile poster maker (S1–S11) → v2 photo editing (S12–S15) → v3 AI photo tools (S16–S19) → v4 extras (S20+) |

### Project files

| File | Purpose | Read when |
|---|---|---|
| `Poster-Style-Copier-Plan.md` | Spec: features, libraries, roadmap, style recipe | Planning a feature (read only its section) |
| `Poster-Style-Copier-Plan.pdf` | PDF copy of the plan | Never; the MD is the source |
| `poster-copier.html` | Working prototype (vanilla JS + canvas) | Porting drawing code |
| `Sprite Poster.jpg` | Style reference | Checking the look |
| `fizzo-lemonlime copy.png` | Finished prototype output (Fizzo lemon-lime poster) | Comparing the new engine's output to the prototype |
| `tasks/todo.md` | Current plan and progress | Every session |
| `tasks/lessons.md` | Mistakes and the rules that prevent them | Session start |
| `graphify-out/` | Knowledge graph of this folder | Before reading raw files |

---

## 2. Session start (do this every time)

1. Read `tasks/lessons.md`.
2. Read `tasks/todo.md` and find the next open item.
3. For project questions, run `graphify query "<question>"` first. Read raw files only for lines the graph points to.
4. Check the plan before asking the user anything. Ask only about gaps the docs don't cover.

---

## 3. How we work (the 5 phases, applied)

| Phase | For this project |
|---|---|
| 1 Discovery | Done. Decisions are in plan §1 |
| 2 Planning | Done. v1 = versatile poster maker (plan §10) |
| 3 Building | Now. One stage at a time, each one viewable in the browser. Check in after each stage |
| 4 Polish | Matches the reference look, works on phones, clear errors (model download failed, no WebGPU, file too big) |
| 5 Handoff | Vercel deploy, a short README on how to use it and add a new category |

### Workflow rules
- **Plan first.** Any task with 3+ steps or an architecture choice goes into `tasks/todo.md` as checkable items. Check in before building.
- **Stop and re-plan** when something goes sideways. Don't push on.
- **Offer options.** When you hit a problem, give the user the choices and a recommendation. Don't pick quietly.
- **Do only what was asked.** Mention extras in one line and wait.
- **Explain in plain words.** The user is the product owner and wants to learn as you go.
- **Subagents** only when the task truly needs fan-out (graphify semantic extraction, broad research). Never for a lookup that one grep answers.

### Definition of done
A task is done only when it has been shown to work:
- [ ] Opens and runs in the browser with no console errors
- [ ] Output checked visually: the soda design still matches `Sprite Poster.jpg`, and at least one other reference (e.g. a food or fashion poster) gives a clearly different, fitting design
- [ ] All three sizes (4:5, 1:1, 9:16) export correctly
- [ ] Works without an API key (Color Thief fallback)
- [ ] Tested at phone width
- [ ] "Would a staff engineer approve this?" Yes
- [ ] `tasks/todo.md` updated with a short review note

---

## 4. Architecture rules

- **No server.** Everything runs in the browser. If a feature needs a server (co-editing, comments, AI rendering), it goes on the "later" list. Don't build it.
- **The recipe JSON (plan §8) is the contract.** Templates read a recipe; "Extract style" and Color Thief write one. Don't hard-code a style inside a template.
- **One engine, many layouts.** Every poster is built from general layer types (background, text block, product, decoration, image). A new look is a new layout or decoration in the library, never a hard-coded template. The soda poster is just one design.
- **Same settings, same poster.** Random elements (droplets, garnish) use a fixed seed.
- **Lazy-load every AI model.** RMBG, SlimSAM, LaMa and Depth Anything load only when their tool opens, are cached after the first download, and show a progress bar.
- **WebGPU first, WASM fallback.** Detect support and tell the user when a tool will be slow.
- **Port, don't rewrite.** Move the prototype's canvas drawing onto Konva layers so it keeps the same look.
- **Storage:** IndexedDB for designs and templates, `localStorage` only for small preferences. Wrap every read and write in try/catch (private mode can block them).
- **Simplicity first.** Smallest change that works. No new library unless the plan lists it or the user approves it.

---

## 5. Security and licenses (this project's version of the playbook)

The full playbook is in CLAUDE.md. Without a server, these are the rules that apply now:

| # | Rule here |
|---|---|
| Keys (03) | Each user's Anthropic key stays in **their** browser only. Never commit, log or hard-code it, never put it in a URL, never send it anywhere except `api.anthropic.com`. Give the user a "Forget key" button |
| Cost cap (14) | "Extract style": downscale the image before sending, set a low `max_tokens`, one call per click, disable the button while it runs |
| Uploads (17) | Check file type by signature (magic bytes), not extension. Cap size and pixel count before decoding |
| Packages (05–07) | Check every package before installing it. Use current versions. Run `npm audit fix` after every dependency change |
| Logs (10) | Remove `console.log` before deploy |
| Inputs (08) | Treat recipe JSON from Claude or an imported file as untrusted. Validate it against the schema and clamp values |
| Content | Add a Content-Security-Policy in `vercel.json` that allows only the model CDNs and `api.anthropic.com` |
| Errors | **Wrap every function and API call in try/catch with a clear error message.** No unprotected code |

**Not needed yet (no server):** auth, RLS, rate limiting, CORS, webhooks, backups. They become required the day a server is added.

**Licenses**
- img.ly background removal is AGPL-3.0, so the repo must stay public if it ships.
- inpaint-web is GPL-3.0, with the same rule.
- BRIA RMBG-1.4 is non-commercial. That's fine for personal use; switch models before any paid use.
- Use removal tools only on photos you own (show a note in the UI).

---

## 6. Token discipline (non-negotiable)

- **Graph first:** `graphify query`, then `graphify explain`/`path`, then Grep/Glob, and read raw files last.
- Read only the section you need (offset/limit). Never read the PDF; the MD has the same content.
- Don't re-read a file that's already in context, or to verify an edit.
- Use targeted edits, not full-file rewrites. Fix only what's broken.
- `poster-copier.html` is ~29 KB. Grep for the function you need first.
- Don't send images to the model unless the task is visual.
- Answer directly: no preamble, no recap sweeps, stop when done.

---

## 7. Knowledge: graphify + Obsidian

| Tool | Where | Use |
|---|---|---|
| graphify | `graphify-out/` (graph.json, GRAPH_REPORT.md, graph.html) | Ask the project questions cheaply |
| Obsidian hub | `C:\Projects\_Brain\Projects\Poster Style Copier\` | Decisions, roadmap, notes, the user's second brain |
| Obsidian code map | `...\Poster Style Copier\graph\` | Graph exported as notes (auto-generated, don't edit) |

**Keep them current**
- After code changes: `graphify update .` (AST only, free).
- After plan or doc changes: `/graphify . --update` (re-extracts only the changed docs).
- Then refresh the vault map: `graphify export obsidian --dir "C:\Projects\_Brain\Projects\Poster Style Copier\graph"`
- Record every decision in the vault's `Decisions.md`: one line saying what was decided and why, newest first.
- Update the hub note's **Status** line at the end of each work session.

---

## 8. Windows and encoding

- Never edit files with PowerShell `Get-Content`/`Set-Content`, because it corrupts `₱`, `×`, `−` and emoji. Use the Edit tool, or Node with `"utf8"`.
- After any scripted edit, grep for `â|ð|Ã` to catch mojibake.

---

## 9. Self-improvement loop

After any correction from the user, add an entry to `tasks/lessons.md` right away: **Mistake → Rule**. Lessons that apply to every project also go in the vault's `Learnings/`.

> Build it real, keep it simple, prove it works.
