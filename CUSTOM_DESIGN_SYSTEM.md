# Custom Design System — How to Not Look Vibe-Coded

## Context

This addresses a requirement from [PRD - K5 Math Game.md](PRD%20-%20K5%20Math%20Game.md), originating from the 7/27 kickoff meeting. Ash was explicit that Nerdy judges heavily on UI/product cohesion, and that AI-generated UI is a recognizable failure mode:

> **Custom design system** — do NOT let AI generate your UI. Reference competing products (Prodigy, Khan Academy Kids, DragonBox, Monkey Math), then build your own tokens/components that don't look "vibe-coded."

The approach: make the design decisions yourself, in a specific order, and only use AI to implement decisions you've already made. "Vibe-coded" UI is recognizable because the model made every visual choice from its defaults — so the fix is removing those defaults.

## The process

**1. Steal principles from competitors, not pixels.** Spend 30-45 minutes screenshotting Prodigy, Khan Academy Kids, DragonBox, and Monkey Math. Write down what they share: chunky rounded shapes, 2-3 saturated colors against neutral backgrounds, oversized touch targets, one mascot carrying all emotional feedback, almost no text. Those are the genre conventions you keep. Then note what makes each distinct — that's the layer you'll invent for yourself.

**2. Commit to one visual world.** Pick your metaphor (garden, space creatures, whatever) and let it dictate everything: palette comes from the metaphor, progress visuals are the metaphor growing, the mascot lives in it. A single coherent art direction is the thing AI output never has — it produces generically pleasant screens with no world behind them.

**3. Write the tokens before any screens.** A theme file with 5-6 named colors, two fonts, a spacing scale, one corner-radius language, one shadow style, one easing curve. Then ban raw hex values and ad-hoc styles everywhere else in the codebase. This is also a great interview artifact — it *is* your design system.

**4. Ban the tells.** The specific things that scream vibe-coded: Inter or system fonts as display type, Tailwind's default palette (especially purple/indigo gradients), `rounded-2xl` cards with soft shadows on everything, emoji as icons, stock lucide icons, glassmorphism, and centered-column layouts for every screen. Use a kid-appropriate display font instead (Fredoka, Baloo, Nunito), your own palette, and at least one signature component — e.g., chunky buttons with a pressed-down 3D offset and a squash animation.

**5. Hand-tune the feel.** Motion and sound are where handcrafted shows most: one consistent easing family, squash-and-stretch on correct answers, the mascot reacting with different expressions. Even simple custom SVG (a blob mascot with four expressions) reads more intentional than any generated illustration.

**6. Use AI as hands, not eyes.** It's fine to have AI write the CSS/components — but you give it your exact tokens, reference screenshots, and component specs. Never accept its first visual guess at anything.

## Candidate directions

- **Option 1: "Paperlight"** — storybook cutout base with a single painterly glow reserved for mastery moments. Parked in [CUSTOM_DESIGN_SYSTEM_OPTION1.md](CUSTOM_DESIGN_SYSTEM_OPTION1.md), pending adoption.

## The squint test

Screenshot your play screen next to a shadcn template. If a stranger can't instantly tell which one had a designer's opinion behind it, iterate on steps 2 and 4.
