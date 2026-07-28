# Drop-back serves the prerequisite skill in place, not by sailing back

**Status:** accepted (2026-07-28)

The PRD names prerequisite drop-back as the one thing worth keeping from Prodigy: when a
child misses repeatedly, walk *down* the skill graph, repair the foundation, climb back.
`recordResult` already implements the detection half — at tier 0 with two consecutive
misses it emits `{ type: 'drop-back', skill, to }` naming the weakest unmastered
prerequisite. Nothing consumed that event. `nextSkill(progress, islandSkills)` only ever
selected from the *current island's* skills, so the child kept receiving the same problem
that was already too hard. The promise was in the pitch and absent from the build.

**Decision:** a `drop-back` event pins the next skill selection globally. `nextSkill` will
honour a pinned skill from anywhere in the graph, ignoring island membership for that one
problem, then clear the pin.

This works without any navigation change because of an existing property recorded in
ARCHITECTURE §7.3: **mechanics route by `skill`, not by `island`.** A `skip-counting`
problem served while the child is standing at Splitwood Mills automatically stages as the
Rhythm Reef hop sequence. The pedagogy arrives without a screen transition and without any
message that reads as "you failed, go back."

## Considered options

- **Sail-back nudge** (rejected for v1): the Chart surfaces "the Harbor needs a delivery
  first" and routes the child to the prerequisite island. Truer to the fiction, and a
  better story beat. Rejected on two grounds. First cost: ~2h against a Wednesday deadline
  versus ~0.5h. Second, and more decisive — mocking the flow exposed that the "Stay here"
  branch still has to serve *something*, and the only sensible something is the
  prerequisite served in place. **Sail-back does not replace this decision; it wraps a
  screen flow around it.** It is therefore a strict superset and a clean v2, not a fork.
- **Leave advisory** (rejected): document the gap and stop claiming drop-back works. Cheap
  and honest, but it surrenders the single strongest pedagogical claim in the product for
  half an hour of work.

## Consequences

- `nextSkill`'s contract changes: it may now return a skill outside `islandSkills`. Callers
  must not assume the returned skill belongs to the current island. `useGame.serveProblem`
  already looks the returned skill's tier up from `progress.skills[skill]`, so it is
  unaffected — but any future caller that indexes by island would break.
- The pin is transient run state, not persisted mastery state. It does **not** enter
  `Progress`, so the save schema is untouched and `Progress` remains a pure function of
  answered problems.
- Spiral review (~25% of selections) and the pin can both want the next slot. The pin wins:
  repairing a broken foundation outranks reviewing a mastered skill.
