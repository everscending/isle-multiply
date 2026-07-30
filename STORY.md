# STORY.md — Isle Multiply story bible

The single source of truth for **narrative canon**: premise, characters, arc, beats, and voice.

Player-facing strings live in [`src/content/`](src/content/) as typed TypeScript data, not
as literals scattered through components. This document explains *why* a line exists and
what it's allowed to say; `src/content/` holds the line itself. When the two disagree,
this document is the canon and the code is the bug.

Related: [PLANNING.md](PLANNING.md) Step 3 (fiction decision) · [PRD.md](PRD.md) (product framing)

---

## 1. The premise

The archipelago used to trade constantly. Boats everywhere, harbors loud, islands rich.

Then came the Great Storm — which was, honestly, a fairly ordinary storm. It knocked over
some crates.

**The Tallyman** used it as a pretext. He issued the **Verification Decree**: after a
disaster of this magnitude, every shipment in the archipelago must be counted and confirmed
**one item at a time**. For safety.

Trade did not survive contact with the Decree. A shipment of sixty barrels now takes a full
day to clear a harbor. Workshops went dark waiting on materials. Islands stopped hearing
from each other. The archipelago didn't fall asleep — **it is stuck in line.**

You are a new courier captain with a fast boat, an ex-Tallyman parrot, and no patience.

### Why this premise and not the old one

The previous fiction ("the islands went quiet after a storm, wake them up") had no
opposition, no mystery, and no jokes. This version fixes all three at once, and it does
something the old one couldn't: **the antagonist is the misconception.**

Counting by ones instead of grouping is the actual thing that separates a fluent
4th-grader from a struggling one. By making it the villain's ideology, every equal group,
every skip count, and every Split the player uses is *literally* an act of resistance. The
tools aren't trophies. They're weapons, and they work on him.

### Stated in-product

Ticket #20 shipped copy that satisfied its own constraints without ever telling the player
what this game is about — reusing `TALLYMAN.decree` unattributed and a Skip callback line
written for act two. Ticket #30 fixed this: the premise above is now stated as four short
beats (`PREMISE` in `src/content/characters.ts`), a stated goal (`GOAL_LINE`), and a
who's-who entry each for the Tallyman and Skip (`WHOS_WHO`) — all data, per
[ADR-0004](docs/adr/0004-narrator-module-owns-player-facing-copy.md). Rendering is two
follow-up tickets: a persistent Captain's Orders panel on the Chart (#31) and a skippable
Prologue beat on first launch (#32).

**Binding on all three:** they introduce the Decree, the Tallyman, and Skip, and they must
**never** hint that the Tallyman cannot multiply. That reveal stays
[§2's](#2-the-central-mystery--and-the-ending) alone.

---

## 2. The central mystery — and the ending

Seeded across [The Bottle](#7-the-bottle-serialized-return-hook) fragments. **Do not state
it early; the whole retention hook is the slow reveal.**

> **The Tallyman cannot multiply.**

He was a junior clerk once. Asked to price 8 crates of 7, he counted them out loud, one at
a time, in front of the whole harbor, and it took him until dark. People laughed. He never
forgot it.

So he made the entire archipelago count the way he counts — because in a world where
everyone is slow, nobody can tell that *he* is slow.

**The ending is not a defeat.** At the final gate he's alone with an enormous shipment he
can't clear. The player teaches him The Split. He gets it. The Decree is repealed by its
own author, and the last thing he says is that nobody ever showed him.

This is deliberate and it is the thematic spine of the whole product: **in Isle Multiply,
nobody is punished for not knowing yet — not even the villain.** It's the same promise the
mastery engine makes to the kid when it quietly walks them back to an earlier skill. Say
this out loud in the interview.

---

## 3. Characters

### Skip — parrot first mate

Green and coral, permanently over-caffeinated, formerly Junior Verification Clerk #12 for
the Tallyman before he defected.

**The affliction (his defining gag):** Skip *physically cannot count by ones.* It makes him
dizzy. Around "…twenty-four… twenty-five…" his eyes spiral, he sways, and by twenty-six
he's flat on his back. He can only count in jumps — which is exactly why he's useful, and
exactly why the Tallyman hates him personally.

**Voice:** short, loud, dramatic, food-motivated. Never explains a strategy in teacher
language — he *demonstrates* it and gets excited.

- "Five! Ten! Fifteen! HA! Try that one at a time, pal."
- "Don't say the number after twenty-five. Don't. I'll go down."
- "I used to work for him. I filed one form. It took a week."
- "Groups, Captain! Groups! I'm not counting those beaks individually!"

### The Tallyman — antagonist

Tall, grey, immaculate, carries a scroll that never ends. **Never shouts, never threatens,
never insults the player.** His entire menace is patience. He is genuinely convinced he is
the only responsible adult in the archipelago.

**Voice:** clipped bureaucratic courtesy. Numbers spelled out. Passive voice. Communicates
by numbered memo, delivered by gull.

> **NOTICE №447.** Your delivery of twenty-four coconuts has been recounted. It is
> twenty-four coconuts. Please allow six hours for verification. — *The Tallyman*

> **NOTICE №612.** A "shortcut" was observed at Rhythm Reef. Shortcuts are not recognized
> by this office. The count has been restarted. — *The Tallyman*

> **NOTICE №771.** Your parrot has again been sighted skipping numbers. This has been
> noted. It is always noted. — *The Tallyman*

**Hard rule:** he mocks *speed*, never the player's answer. He never gets a memo out after
a wrong answer — only after a fast right one. Being wrong is between the kid and the game;
the Tallyman only shows up when the kid is winning.

### The island crew

Each island's customer joins the boat when the island wakes. They *are* the tool rack
(see [§6](#6-the-crew)).

| Character | Island | Personality | Sample line |
|---|---|---|---|
| **Pip the Otter** | Harbor of Groups | Compulsively tidy, alarmed by loose cargo | "Please don't just pile them. I can hear them being uneven." |
| **Rada the Heron** | Rhythm Reef | Speaks on the beat, cannot stand an off tempo | "Two. Four. Six. You're *rushing*, Captain." |
| **Bruna the Beaver** | Splitwood Mills | Blunt, practical, zero patience for big numbers | "That order's too fat. Saw it in half and hand me the easy bits." |
| **Cassia the Crab** | Fairshare Cove | Painfully fair, will not start until shares are equal | "One short. I *felt* it. Do it again properly." |

---

## 4. The arc

Four acts. Each island is one act, plus a prologue and a finale.

| Beat | Trigger | What happens |
|---|---|---|
| **Prologue** | Cold open, first launch | Mid-sail. Skip hands over a trivially small order. No title, no tutorial, no login. |
| **Act I — Harbor of Groups** | First island | Pip is drowning in un-verified cargo. Groups beat counting for the first time. |
| **First memo** | First fast delivery | The Tallyman notices you exist. NOTICE №447 arrives by gull. |
| **Toll gate I** | Harbor skills mastered | An inspector blocks the harbor. You out-count him. Pip joins the crew. |
| **Act II — Rhythm Reef** | Reef opens | Rada's music stopped: nobody can keep a beat while counting by ones. |
| **Act III — Splitwood Mills** | Mills open | Bruna's backlog is enormous orders. The Split arrives — the keystone. |
| **Act IV — Fairshare Cove** | Cove opens | Cassia can't divide a shipment without a full recount. Division as un-multiplying. |
| **The reveal** | Bottle chapters 5–7 | Why the Decree exists. He can't multiply. |
| **Finale** | Final gate | You teach him The Split. Decree repealed. Route restored. |

---

## 5. Toll gate showdowns *(the mastery payoff)*

Triggered when a kid **masters** an island's skill — so it is always earned, never random.

**Setup.** An inspector blocks the harbor with one enormous shipment and starts counting it
aloud, one item at a time. A counter ticks upward visibly.

**The race.** The player answers using the tool they just earned. Correct answer = instant
resolution while the inspector is still somewhere in the twenties.

**Losing is impossible.** Take too long and he simply finishes counting, looks pleased with
himself, and the gate opens anyway — you just don't get the flourish. Retry freely. This
preserves the Step 8 rule that wrong answers feel safe: **there are no lives, no lost
progress, and no scolding.** The only thing at stake is style.

**Why it's the centerpiece.** It is the product thesis made visible in about eight seconds:
the reward for mastery is that you can now do in one move what brute force does in
fifty-six. It answers the Nerdy prompt's "innovative mechanics that reward mastery" better
than any progress bar could.

---

## 6. The crew

When an island wakes, its customer joins the boat. The tool rack becomes a **crew roster** —
same mastery model, same "tools are never taken away" rule, but with faces, names, and
banter instead of five grey icons.

| Crew member | Tool | What it does |
|---|---|---|
| Pip | **Crate-Grid** | Snaps loose quantities into an array view |
| Rada | **Skip-Drum** | Counts any row in jumps instead of ones |
| Bruna | **The Splitter** | Breaks a hard fact into two anchor facts |
| Cassia | **Back-Spyglass** | Turns a ÷ question into a × question |

A demoted skill shows its crew member **tired**, not gone — dozing at their station until
the player routes a few problems their way. Nobody gets fired for a bad day.

---

## 7. The Bottle *(serialized return hook)*

One message-in-a-bottle washes up per session: a short story fragment plus one special
delivery. Serialized fiction is the most reliable "come back tomorrow" mechanism there is,
and at ~25 words a chapter it costs almost nothing to write.

Chapters unlock **by deliveries completed**, not by calendar day — no streak pressure, no
punishment for missing a day. That's a deliberate rejection of the Prodigy incentive model
per the PRD's competitive stance.

1. "Found this in the water. Handwriting's shaky." — *unsigned*
2. "He wasn't always like this. He used to be a clerk. Junior." — *unsigned*
3. "There was an incident at the harbor. Eight crates of seven." — *unsigned*
4. "He counted them out loud. All of them. It got dark." — *unsigned*
5. "People laughed. He never came back to that harbor." — *unsigned*
6. "The Decree came three weeks later. Signed the same night." — *unsigned*
7. "He isn't slowing you down. He's hiding." — *unsigned*
8. "Nobody ever showed him. That's all it was." — *Skip*

---

## 8. Cargo manifest

Orders are for absurd, specific goods — same numbers, same mechanic, one data table. Kids
read order cards dozens of times a session, so the cards should be worth reading.

grumpy lobsters · pickled eggs · extremely loud clocks · very small hats · confused chickens ·
singing kettles · suspicious barrels · grandmother's teacups · spare anchors · bottled thunder ·
unlabelled jars · squeaky boots · borrowed umbrellas · restless coconuts · secondhand telescopes

**Rules:** always plural, always concrete, never gross, never violent, 1–3 words. The joke
is specificity, not randomness — "confused chickens" works because you can picture it.

---

## 9. Voice rules *(binding on all copy)*

1. **Nothing over ~25 words.** Letters, memos, speech bubbles — all of it.
2. **All text is optional to the mechanics.** A kid who reads nothing can still play.
   Never hide an instruction in a joke.
3. **The Tallyman mocks speed, never correctness.** No memo ever fires after a wrong answer.
4. **Nobody is stupid.** Not the kid, not the crew, not the villain. Slowness is the
   obstacle; ignorance is temporary and fixable — that's the whole premise.
5. **Humor is specific, not zany.** "Extremely loud clocks" over "wacky bananas."
6. **No exclamation-mark spam.** Skip earns his; the Tallyman never gets one.
7. **Grades 4–5 vocabulary.** Long words are fine if context carries them ("Decree",
   "verification") — kids like real words. Convoluted sentences are not fine.
