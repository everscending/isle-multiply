# PRD: K-5 Math Game (Nerdy Prompt 1)

**Deadline:** Working, deployed version by **Wednesday evening** (Nerdy on-site Thursday). True submission Sunday — Wednesday is your interview-ready build, not your final polish.
**Platform decision:** Web stack (fast deploy, zero toolchain risk, iPad-friendly), per dabbled-level RN experience + preference for game mechanics and playful UI. Sources: original Nerdy PRD + 7/27 kickoff transcript.

**Companion docs:** [PLANNING.md](PLANNING.md) (decision log) · [STORY.md](STORY.md) (narrative canon — premise, characters, arc, voice rules) · [ARCHITECTURE.md](ARCHITECTURE.md) (how it's built, and the scaling story) · [CUSTOM_DESIGN_SYSTEM.md](CUSTOM_DESIGN_SYSTEM.md) (art direction process).

---

## Source prompt (Nerdy, verbatim)

> Develop an interactive, gamified math experience tailored for elementary students that makes foundational arithmetic concepts both intuitive and engaging. We are looking for innovative mechanics that encourage steady progression and reward mastery of core numeracy skills.

Every requirement in this PRD traces back to a phrase in that prompt:

| Prompt phrase | How this PRD delivers it |
|---|---|
| Interactive, gamified experience | Core loop: short session → problem → immediate feedback → visible progress → earned unlocks; one committed game metaphor (map/creature/garden) |
| Tailored for elementary students | iPad-first responsive web, touch-first big targets, minimal text, audio cues, 60-second no-login first run |
| Foundational arithmetic, intuitive and engaging | ONE arithmetic domain done deeply (e.g., add/sub fluency K-2 or multiplication grades 3-4); feedback explains *why*, not just right/wrong |
| Innovative mechanics | The product stance: rewards tied to demonstrated mastery, not speed/streaks/grind — no guessing-friendly mechanics |
| Steady progression | Adaptive problem selection ramps difficulty per skill; progress screen makes growth visible to the child |
| Reward mastery of core numeracy skills | Per-skill mastery model (simplified BKT or mastery ladder with spaced review) gates level-ups and unlocks |

## What they're actually judging

From the PRD: an interactive, gamified math experience for elementary students; innovative mechanics; steady progression; **reward mastery** of core numeracy skills.

From the transcript (binding additions the PRD doesn't state):

1. Pick ONE prompt and take it to 110% — done.
2. **Mastery, not just fun** — "not just to have a fun game, but to play the game and learn the subject."
3. **Custom design system** — do NOT let AI generate your UI. Reference competing products (Prodigy, Khan Academy Kids, DragonBox, Monkey Math), then build your own tokens/components that don't look "vibe-coded." → *How-to: see [CUSTOM_DESIGN_SYSTEM.md](CUSTOM_DESIGN_SYSTEM.md)*
4. **Scalability story** — Abbe (VP Eng) will ask: "How would you scale this to 1M interactions per minute?" You don't build for that; you must be able to defend a path to it.
5. **An opinion** — they want a spiky product stance, "different than the crowd."
6. **Deployed live link** (required for web), GitLab repo, demo video → submitted via the portal.
7. It's portfolio-safe — no proprietary Nerdy data, so build it as a portfolio piece.

## Goals and non-goals

**Goals:** a child can learn and demonstrably master a foundational arithmetic skill through play; progression feels earned and visible; the experience looks and feels custom-designed; the architecture has a defensible path to 1M interactions/minute.

**Non-goals (v1):** multiple arithmetic domains, accounts/auth, multiplayer, parent/teacher dashboards, native mobile builds, real backend infrastructure. These are talking points, not deliverables.

## Product definition (decide Monday, don't drift)

- **User:** one child, K-5 band, likely on an iPad → touch-first, big targets, minimal text, audio cues, responsive web.
- **Scope discipline:** ONE arithmetic domain done deeply beats four done shallowly (e.g., addition/subtraction fluency K-2, or multiplication mastery grades 3-4). Procedural problem generation = zero content risk.
- **Your opinion (example stances — pick/adapt one):** "Math games reward speed and streaks, which teaches guessing; mine rewards *demonstrated mastery* — you level up only when the model believes you know it." Back it with a lightweight mastery model (per-skill state: e.g., simplified Bayesian Knowledge Tracing or a 3-strikes-to-mastery ladder with spaced review).
- **Core loop:** short session → adaptive problem selection → immediate feedback with *why* → visible mastery progress (map/creature/garden — pick one metaphor and commit) → earned unlocks tied to mastery, not grind. → *Decided: the trade-route map, with mastered strategies as usable tools. Full fiction, characters, and beats in [STORY.md](STORY.md).*

## Competitive stance: what we keep and reject from Prodigy (market leader)

**Keep the delivery system:**

- **Prerequisite drop-back** — on repeated misses, walk down the skill dependency graph, repair the broken foundation, climb back up. Requires modeling the domain as a graph, not a list.
- **Spiral review** — mastered skills stay in rotation; each session sprinkles in 2-3 oldest-seen mastered skills and demotes any that slipped. Mastery is a living state, not a checkbox.
- **Invisible assessment** — no quiz screens or checkpoints; placement and evaluation happen silently inside play.
- **Questions at the moment of peak motivation** — the problem appears when the kid wants something (grow the creature, unlock the door), never as a gate between fun moments.
- **Always a visible next goal** — the kid should never wonder what to do next.
- **Feedback that teaches** — on a miss, show *why* with a visual model of the arithmetic, not just the correct answer.
- **A committed world** — total aesthetic coherence (see CUSTOM_DESIGN_SYSTEM.md). Not their wizard theme.
- **Skill taxonomy mapped to standards** — map the skill graph to Common Core grade-band standards for credibility.

**Reject the incentive system:** rewards decoupled from mastery (earned by time-on-task, not understanding), pay-to-win economy drift (their own reviews' top complaint), math-as-interruption to the "real" game, and MMORPG scope (multiplayer/chat/trading).

**One-sentence framing for the interview:** we keep Prodigy's delivery system and reject its incentive system — rewards here are earned only by demonstrated mastery, because the game state *is* the mastery model, not a wrapper around it.

## Build plan

### Monday (rest of today) — design + skeleton
1. Write the one-paragraph product stance + pick the arithmetic domain and grade band.
2. Sketch the core loop and 3 screens max: play screen, progress/map screen, session-end screen.
3. Design system first: pick 2 fonts, 5-6 color tokens, button/card/feedback components, one mascot/metaphor. Look at 2-3 competitor screenshots for reference — then deliberately diverge. Full process in [CUSTOM_DESIGN_SYSTEM.md](CUSTOM_DESIGN_SYSTEM.md).
4. Scaffold repo (GitLab, not GitHub — portal asks for GitLab), deploy "hello world" to your host (Vercel/Netlify/DO) tonight so deployment is a solved problem on day one.
5. Stack (locked 7/27): **TypeScript/Node.js end-to-end** — React + TypeScript + Vite SPA on the Node toolchain, state in memory + localStorage for the kid's progress; no backend required for v1. Any future backend (the event-ingest path in the scaling story) is Node.js/TypeScript, aligning with Nerdy's own TS/JS codebase.

### Tuesday — the whole game
1. AM: problem generator (parameterized by skill + difficulty) and mastery model; wire the adaptive loop.
2. PM: game feel — animations, sound, streak-free reward logic, progress screen. This is where "custom design system" pays off; spend real hours here.
3. End of day: playable end-to-end on desktop + iPad Safari; deployed.

### Wednesday — polish, scale story, package
1. AM: bug pass, empty states, a 60-second first-run experience (no login — a name picker is enough).
2. Write the **scaling answer** into the README (and rehearse it): client does the math locally; interactions become an event stream → CDN-served static app, events batched to an ingest endpoint → queue (SQS/Kafka) → workers → aggregate store; per-skill mastery state shards cleanly by user; 1M interactions/min ≈ ~17K events/sec = a queue + horizontal consumers, not a bigger server. Include load-test numbers if time allows (k6 against the ingest stub).
3. Record demo video (2-3 min: the opinion, the loop, the mastery model, the scale path).
4. Submit via portal: project name, GitLab repo, deployed link, demo video. Hard-refresh if the partners page errors (known issue from the meeting).

## Interview prep notes (Thursday)
- Nerdy is the parent company (publicly traded, ~40K members); **Varsity Tutors is its flagship product** — the transcript misspoke, don't repeat it backwards.
- They hire "AI product engineers" — product sense + technical depth. Lead with your opinion, then the mastery model, then the scale path.
- Codebase recently rewritten in TypeScript/JavaScript; 3-4 Gauntlet grads + a director of engineering there. Any modern stack is fine — they don't want you mimicking their stack.
- Expected first question from Abbe: the 1M interactions/minute scaling question. Have the answer cold.

## Definition of done (Wednesday evening)
- [ ] **D1** — Deployed live link, loads fast, works on iPad Safari
- [ ] **D2** — One arithmetic domain, adaptive, with a real mastery model
- [ ] **D3** — Custom design system — would not be mistaken for AI-generated UI
- [ ] **D4** — Progress visible to the kid; rewards tied to mastery
- [ ] **D5** — README: product stance, mastery model explanation, scaling architecture
- [ ] **D6** — GitLab repo clean, demo video recorded, portal submission complete

## Requirement IDs

Traceability anchors. **These add no requirements** — every ID labels text that already
appears above, so a ticket can name what it satisfies and a reviewer can check it against
the exact sentence. `D1`–`D6` are the Definition-of-done boxes. `S1`–`S7` are the
"keep the delivery system" bullets from the competitive stance.

| ID | Requirement text (verbatim from this PRD) |
|---|---|
| **S1** | Prerequisite drop-back — on repeated misses, walk down the skill dependency graph, repair the broken foundation, climb back up |
| **S2** | Spiral review — mastered skills stay in rotation; demote any that slipped. Mastery is a living state, not a checkbox |
| **S3** | Invisible assessment — no quiz screens or checkpoints; placement and evaluation happen silently inside play |
| **S4** | Questions at the moment of peak motivation — the problem appears when the kid wants something, never as a gate between fun moments |
| **S5** | Always a visible next goal — the kid should never wonder what to do next |
| **S6** | Feedback that teaches — on a miss, show *why* with a visual model of the arithmetic, not just the correct answer |
| **S7** | A committed world — total aesthetic coherence |

The one-sentence framing these serve: *rewards are earned only by demonstrated mastery,
because the game state **is** the mastery model, not a wrapper around it.*
