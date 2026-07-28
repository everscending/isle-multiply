# CLAUDE.md — K-5 Math Game (Gauntlet Week 4, Nerdy Hiring Partner Project)

## What this project is

A take-home project for hiring partner **Nerdy** (parent company of Varsity Tutors — note: Nerdy is the parent, not the other way around). Building **Prompt 1: K-5 Math Game** — an interactive, gamified math experience for elementary students rewarding mastery of core numeracy skills. Chosen over the language-app and reading-game prompts; pick exactly ONE prompt (per kickoff meeting rules).

## Deadlines (hard context)

- **Wednesday evening:** working, deployed, interview-ready version (Nerdy on-site Thursday/Friday)
- **Sunday:** true final submission via the Gauntlet portal (GitLab repo + deployed link + demo video)
- Today reference: project started Monday 7/27

## Key documents (read in this order)

1. **PLANNING.md** — the 8-step design process tracker with checkboxes and Decision blocks. THIS IS THE SOURCE OF TRUTH for where we are. A step isn't done until its Decision line is filled in.
2. **PRD - K5 Math Game.md** — full PRD: verbatim Nerdy prompt + traceability table, goals/non-goals, judging criteria, competitive stance vs. Prodigy (keep delivery system / reject incentive system), day-by-day build plan, scaling story, definition of done.
3. **CUSTOM_DESIGN_SYSTEM.md** — process for building a design system that doesn't look AI-generated ("vibe-coded"). Hard requirement from the client.
4. **CUSTOM_DESIGN_SYSTEM_OPTION1.md** — "Paperlight": parked art-direction candidate (storybook cutout base + one painterly glow reserved exclusively for mastery moments). NOT yet adopted — pending Step 6.
5. **Transcript 1 - Nerdy Project.md** — kickoff meeting transcript (Nerdy portion).
6. **competitor-screenshots/** — top-5 competitor galleries (Prodigy, Khan Kids, SplashLearn, Kahoot Numbers/DragonBox, Monkey Math) with study notes. Run `bash competitor-screenshots/download-all.sh` to pull actual PNGs.

## Current state (as of Cowork session handoff)

**Blocking decisions, in order (see PLANNING.md decision queue):**
1. Domain + grade band (Step 1) — e.g., addition fluency K-2 vs. multiplication 3-4
2. Interaction verb (Step 2) — tap answer chips vs. drag-quantities-as-math
3. World fiction (Step 3) — "when a kid masters a skill, what does the world do?"

Steps 1-2 are half-decided (see PRD); steps 3-8 not started. Do not adopt Paperlight (Step 6) until the fiction (Step 3) is chosen.

## Non-negotiable product decisions (already made)

- **Stance:** rewards tied to demonstrated mastery, not time/streaks/grind. "The game state IS the mastery model, not a wrapper around it."
- **Mastery engine:** per-skill state over a prerequisite skill graph; prerequisite drop-back on struggle; spiral review (mastered skills stay in rotation, can demote). ~100 lines of TS; see PRD competitive-stance section.
- **Invisible assessment** — no quiz screens; **questions at moments of peak motivation**; **always a visible next goal**; **feedback that teaches (show why)**.
- **ONE arithmetic domain done deeply**; procedural problem generation (no content pipeline).
- **Stack:** React + TypeScript + Vite web app, iPad-first responsive, no backend for v1, localStorage progress, no login (name picker only). GitLab repo (not GitHub). Deploy early (Vercel/Netlify/DO).
- **Custom design system, never AI-default UI.** Banned tells: Inter display font, Tailwind default palette/purple gradients, rounded-2xl+soft shadow everywhere, emoji as icons, stock lucide, glassmorphism. Kid targets ≥64px.
- **Scalability story** (README + rehearsed): static app + event stream → queue → workers; 1M interactions/min ≈ ~17K events/sec. Expected interview question from Abbe (VP Eng).

## Working conventions

- Update PLANNING.md checkboxes/Decision blocks as steps complete.
- Keep documents in this folder as the single source of truth; a parallel Cowork session may also edit them.
- Non-goals for v1 (do not build): accounts/auth, multiplayer, parent dashboards, native mobile, real backend, open world.
