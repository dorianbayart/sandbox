---
name: Sandbox
description: Dorian Bayart's public playground of games, tools, experiments and boilerplates, a room of the 0xdba.dev family
colors:
  paper: "#f6f7f9"
  sheet: "#ffffff"
  ink: "#16181d"
  pencil: "#545b67"
  hairline: "#e1e4e9"
  fern: "#136840"
  graphite: "#111316"
  graphite-raised: "#181b1f"
  frost: "#eceef1"
  pewter: "#a3a9b3"
  hairline-night: "#2a2e34"
  fern-night: "#6dbb92"
  sandbox-soft: "#f5cad6"
  sandbox-deep: "#652d41"
typography:
  logotype:
    fontFamily: "Pixelbasel, ui-monospace, monospace"
    fontSize: "2.5rem"
    fontWeight: 400
    lineHeight: 1
  headline:
    fontFamily: "Bricolage Grotesque, Bricolage Fallback, Bricolage Fallback DV, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 1.5rem + 2.8vw, 3.75rem)"
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: "-0.02em"
  prose-title:
    fontFamily: "Bricolage Grotesque, Bricolage Fallback, Bricolage Fallback DV, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1.5rem + 2vw, 3rem)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  prose-heading:
    fontFamily: "Bricolage Grotesque, Bricolage Fallback, Bricolage Fallback DV, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  card-name:
    fontFamily: "Bricolage Grotesque, Bricolage Fallback, Bricolage Fallback DV, system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 700
    lineHeight: 1.15
  lead:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 400
    lineHeight: 1.5
  prose-subheading:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  prose-body:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  chip:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.5
  small:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  tag:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.5
  code:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.875em"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  tick: "4px"
  image: "8px"
  focus: "12px"
  panel: "12px"
  row: "14px"
  card: "16px"
  pill: "999px"
spacing:
  3xs: "0.25rem"
  2xs: "0.375rem"
  xs: "0.5rem"
  sm: "0.75rem"
  row: "0.875rem"
  md: "1rem"
  intro: "1.25rem"
  lg: "1.5rem"
  top: "1.75rem"
  section: "2.5rem"
  2xl: "2.75rem"
  3xl: "3rem"
components:
  chip:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.chip}"
    rounded: "{rounded.pill}"
    padding: "0.5rem 1rem"
    height: "40px"
  chip-selected:
    backgroundColor: "{colors.sandbox-deep}"
    textColor: "#ffffff"
  chip-compact:
    padding: "0.5rem 0.875rem"
  project-card:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "0.875rem 1rem 1rem"
  project-card-hover:
    textColor: "{colors.sandbox-deep}"
  project-card-phone:
    rounded: "{rounded.row}"
    padding: "0.75rem 0.875rem 0.875rem"
  empty-thumbnail:
    backgroundColor: "{colors.sandbox-soft}"
  family-label:
    backgroundColor: "{colors.sandbox-soft}"
    textColor: "{colors.sandbox-deep}"
    typography: "{typography.tag}"
    rounded: "{rounded.pill}"
    padding: "0.125rem 0.5rem"
  logotype:
    textColor: "{colors.ink}"
    typography: "{typography.logotype}"
    padding: "0.25rem 0"
  quiet-link:
    textColor: "{colors.pencil}"
    typography: "{typography.small}"
    padding: "0.5rem 0"
  quiet-link-hover:
    textColor: "{colors.ink}"
  task-checkbox:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.tick}"
    width: "1rem"
    height: "1rem"
  task-checkbox-checked:
    backgroundColor: "{colors.sandbox-deep}"
    textColor: "#ffffff"
  code-block:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    rounded: "{rounded.panel}"
    padding: "0.875rem 1rem"
  prose-callout:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.pencil}"
    rounded: "{rounded.panel}"
    padding: "0.75rem 1rem"
---

# Design System: Sandbox

## Overview

**Creative North Star: "The Working Bench"**

Sandbox is a room of 0xdba.dev, and it follows that family's system (`/opt/docker-compose/homepage/DESIGN.md`) rather than inventing its own. Same paper and ink, same graphite at night, same fern for focus and inline links, the same Pixelbasel logotype with its glitch, Bricolage Grotesque 700 for titles and names, system sans for everything else. The light or dark scheme follows the device, with no toggle. What is Sandbox's own is its colour pair, the pink of its tile on 0xdba.dev, and the hexagons of its icon.

The home page is one bench with every experiment on it: a single grid of project cards that the visitor narrows by family with a row of chips, instead of separate shelves. The real screenshots are the content; they sit unframed at the top of each card, cropped from the top, and the page around them stays quiet. Markdown pages (project READMEs, roadmaps) use the same shell and a readable prose column.

Sandbox, like the family, refuses the dark developer-portfolio grid with a neon accent, the SaaS hero, and retro kitsch. Pixels enter only through the logotype and its one-pixel glitch.

**Key Characteristics:**
- Paper or graphite following the device, white or raised-graphite sheets, ink text, hairline borders.
- Fern for keyboard focus, text selection and links inside text; Sandbox pink for selection state and hover.
- One grid of cards, one row of family chips, filtering by CSS alone, the choice kept in the address.
- Screenshots unframed at 16:10 on wide screens, a 112px column on phones.
- Pixelbasel only for the logotype; Bricolage Grotesque 700 for the page title, card names and prose headings.

## Colors

The family's neutral paper and ink with its one interface green, plus one pink pair that belongs to Sandbox.

### Primary
- **Fern** (fern, #136840) / **Night Fern** (fern-night, #6dbb92): the "dba" of the logotype, every keyboard focus outline, text selection (at 30%), and links inside text (a second link in a card sentence, links in prose). 6.8:1 on the sheet, 7.6:1 on raised graphite.

### Secondary
Sandbox pink, the pair of its 0xdba.dev tile, exposed as `--soft` and `--deep` and identical in light and dark.
- **Powder Rose** (sandbox-soft, #f5cad6): the family label on each card, the mat behind a card that has no screenshot, the count inside the selected chip, and, at night, the hover ring, the hovered card name and the checked task box.
- **Wine Lees** (sandbox-deep, #652d41): the selected chip, the hover ring and hovered card name in light mode, the text of the family label, the hexagon motif, and the checked task box in light mode. White on deep 10.5:1; deep on soft 7.1:1; deep on paper 9.8:1; soft on raised graphite 11.8:1.

The flask icon beside the title (and the favicon) keeps its own product colour, #b8406f, drawn inside the SVG. It is an image, never a token, and colours no text.

### Neutral
- **Paper** (paper, #f6f7f9) / **Graphite** (graphite, #111316): page ground, also set on `html`.
- **Sheet** (sheet, #ffffff) / **Raised Graphite** (graphite-raised, #181b1f): cards, chips, code, callouts, table headers, unchecked task boxes.
- **Ink** (ink, #16181d) / **Frost** (frost, #eceef1): text and titles; chip border on hover.
- **Pencil** (pencil, #545b67) / **Pewter** (pewter, #a3a9b3): secondary text (tagline, card sentences, header and back links, footer, chip counts, callouts). 6.8:1 on the sheet, 7.3:1 on raised graphite.
- **Hairline** (hairline, #e1e4e9) / **Night Hairline** (hairline-night, #2a2e34): 1px borders of cards, chips, code, tables, the rule above the chips, the screenshot's edge.

### Named Rules
**The Two Pinks Rule.** Soft is a surface, deep is a state. Soft fills small passive areas (family label, empty-thumbnail mat); deep marks what is chosen or pointed at (selected chip, hover ring, checked task) in light mode, and soft takes that role at night, where deep would sink into graphite. Text on soft is deep; text on deep is white or soft.

**The Green Still Leads Rule.** Fern stays the family's interface colour: focus outlines, selection and in-text links are always fern, never pink. The pink never replaces focus.

## Typography

**Display Font:** Pixelbasel (OFL 1.1 with Reserved Font Name, shipped as is in `assets/fonts/`, self-hosted, preloaded, `font-display: block`), falling back to `ui-monospace, monospace`. Logotype only.
**Headline Font:** Bricolage Grotesque 700 only (OFL 1.1, latin subset `BricolageGrotesque-700-latin.woff2`, `font-display: swap`), with the family's size-adjusted local fallbacks: Arial Bold at 96% ("Bricolage Fallback"), then DejaVu Sans Bold at 85% ("Bricolage Fallback DV"), then system-ui.
**Body Font:** the system stack (`system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif`), no file to load.
**Mono Font:** the system monospace stack, for inline code and code blocks.

### Hierarchy
- **Logotype** (Pixelbasel 400, 2.5rem, 2rem on phones, line-height 1): "0xdba.dev" top left on every page, a link to 0xdba.dev.
- **Headline** (Bricolage 700, clamp 2.25rem to 3.75rem, 1.04, -0.02em): "Sandbox" on the home page.
- **Prose title** (Bricolage 700, clamp 2rem to 3rem, 1.1, -0.02em, balanced): the h1 of a Markdown page.
- **Prose heading** (Bricolage 700, 1.5rem, 1.1, -0.01em, balanced): prose h2.
- **Card name** (Bricolage 700, 1.1875rem, 1.15; 1.0625rem on phones): project names.
- **Lead** (400, 1.1875rem; 1.0625rem on phones): the tagline under the title, in pencil.
- **Prose subheading** (system 700, 1.125rem, 1.25): prose h3; h4 at 1rem.
- **Body** (400, 1rem, 1.5); **Prose body** (400, 1rem, 1.6, at most 72ch).
- **Chip** (600, 0.9375rem): chip labels, with the count in 400 tabular figures.
- **Small** (400, 0.9375rem; 0.875rem on phones): card sentences, "Source on GitHub", the back link, prose tables.
- **Caption** (400, 0.875rem): footer.
- **Tag** (600, 0.75rem): the family label on a card.
- **Code** (mono, 0.875em).

**The One Pixel Word Rule.** As in the family, the pixel font writes only the logotype.

## Layout

- One centred column of at most 1120px with 1.5rem side padding (1rem on phones); the page fills at least `100dvh` and the footer is pushed down.
- **Header:** logotype left, "Source on GitHub" right, 1.75rem from the top.
- **Intro:** 64px flask icon (48px on phones) 1.25rem from the headline and tagline; 2.75rem above, 2rem below (2rem and 1.5rem on phones).
- **Chips:** a hairline above, 1rem below it, chips 0.5rem apart (0.375rem on phones), 1.5rem above the grid (1rem on phones).
- **Grid:** `repeat(auto-fill, minmax(232px, 1fr))`, 1rem gap. Four columns at 1440px wide.
- **Phones (599px and below):** one column, 0.625rem gap, each card becomes a row (see Components).
- **Markdown pages:** back link 2.5rem below the header, then the prose column of 72ch.
- **Footer:** 3rem above, 2rem below.
- **Breakpoint:** a single one, 599px.

## Elevation & Depth

Flat, like the family: sheets separated from paper by a 1px hairline, with tone rather than shadow. Screenshots are dimmed to 88% brightness at night and return to full on hover.

**Shadow Vocabulary**
- `0 0 0 1px var(--ring)`: the hover ring that doubles the card's 1px border into a 2px pink edge. This is a ring, not a shadow.

## Shapes

- **Cards:** 16px corners (14px as phone rows), 1px hairline, `overflow: hidden` so the screenshot takes the top corners.
- **Chips and family labels:** pills (999px).
- **Code blocks and callouts:** 12px; inline code 4px; prose images 8px.
- **Task checkboxes:** 1rem squares with 4px corners and a 1.5px border.
- **Focus:** a 2px fern outline, 3px offset on links (12px corners) and cards (following the card), 2px offset on chips (following the pill).
- **Icons:** the flask is the family's app-icon form (512 grid, radius 112, white 30-unit stroke); header and back glyphs are 18px SVGs in `currentColor`.

**The Hexagon Mat.** A card without a screenshot shows soft pink with the hexagons of the Sandbox icon: a 60px tile of two outlined hexagons with centre dots, deep at 16% opacity, the same in both schemes. It is tone on tone, never a second colour.

## Components

### Family chips
A row of radio buttons styled as pills, one per README family plus "All", each with its count.
- **Shape:** at least 40px tall, 0.5rem × 1rem padding (0.875rem sideways on phones), hairline border, sheet ground, chip type.
- **States:** hover, border turns ink; selected, deep ground and border, white label, count in soft; focus, fern outline 2px offset 2px.
- **Behaviour:** the radio fills the chip invisibly; a generated `:has()` rule per family hides other cards; the choice is mirrored in the hash (`#games`) so a filtered view can be shared. Colour changes take 0.2s.

### Project card
A sheet with the screenshot on top, then the name, one sentence and the family label; the whole card is one link.
- **Shape:** column, 16px corners, hairline border; body 0.875rem × 1rem × 1rem with 0.375rem between items; family label pushed to the bottom.
- **Screenshot:** 16:10, `object-fit: cover` from the top, a hairline under it, unframed.
- **Link:** the name's link stretches over the card (`::after`, `inset: 0`); a second link in the sentence (fern, underlined) sits above it and stays clickable. A trailing ": [Name](url)" that repeats the card's link is dropped from the sentence.
- **Hover:** border and 1px ring in the ring colour (deep, soft at night), name in the ring colour, screenshot scales to 1.03 over 0.5s; border and name change in 0.25s.
- **Focus:** the same ring plus a fern outline, 2px offset 3px.
- **Family label:** soft pill, deep tag text, 0.125rem × 0.5rem.

### Phone row
Below 600px the card becomes a compact row: screenshot as a 112px column on the left (full card height, hairline on its right), body 0.75rem × 0.875rem, 14px corners, card name at 1.0625rem and sentence at 0.875rem.

### Logotype
The family logo and its glitch. Each letter is a `span.l` (inline-block), every other one `.up`, "dba" grouped in `.acc` in fern. On hover or keyboard focus, once, in 0.4s with `steps(1, end)`: letters shift by one font pixel (1/16em), alternately up and down, then the reverse at a quarter, back at half; "0x.dev" turns fern and "dba" ink until three quarters. Whole pixels only, no easing, blur or glow.

### Header and back links
"Source on GitHub" (with an 18px GitHub mark) and "← Sandbox" on Markdown pages: small, pencil, no underline, ink on hover.

### Prose
The Markdown body of project pages, 72ch, line-height 1.6.
- Headings as in Typography; paragraphs and lists 1rem apart, list items 0.25rem apart.
- Links fern, underline offset 0.2em. Rules 1px hairline with 2.5rem around.
- **Callouts** (blockquote): sheet, hairline, 12px corners, 0.75rem × 1rem, pencil text.
- **Code:** inline on sheet with hairline and 4px corners; blocks on sheet, hairline, 12px corners, 0.875rem × 1rem, scrolling.
- **Tables:** scroll sideways when wide, hairline cells 0.4rem × 0.75rem, sheet header.

### Task-list checkboxes
Roadmap `- [x]` items: the checkbox takes the bullet's place (item `list-style: none`, box pulled 1.5rem left). The native box is replaced by a drawn one (`appearance: none`): 1rem, 4px corners, 1.5px pencil border on the sheet. Checked, it fills deep with a white tick drawn in SVG (stroke 1.8, round caps); at night it fills soft with a deep tick.

## Motion

No entrance animation. Chips change colour in 0.2s, cards change border and name colour in 0.25s, screenshots scale in 0.5s and their night dimming lifts in 0.25s, all on `cubic-bezier(.22, 1, .36, 1)`. The logotype glitch is the only keyframed motion.

**Reduced motion:** the glitch rules sit inside `prefers-reduced-motion: no-preference`, so under `reduce` the logo neither moves nor swaps colours. Under `reduce`, chip, card and screenshot transitions are removed and the screenshot no longer scales; hover still changes the ring and colours, instantly.

## Do's and Don'ts

### Do:
- **Do** follow the 0xdba.dev family system for every shared token: paper #f6f7f9, sheet #ffffff, ink #16181d, pencil #545b67, hairline #e1e4e9, fern #136840, and their night values.
- **Do** keep fern for focus outlines (2px), selection and in-text links (The Green Still Leads Rule).
- **Do** use soft #f5cad6 for passive pink surfaces and deep #652d41 for selected and hovered states, switching the ring to soft at night (The Two Pinks Rule).
- **Do** show real screenshots unframed at 16:10, cropped from the top, and give a card without one the hexagon mat.
- **Do** keep the README the single source: a new `## Family` gets a chip, a new `### Project` gets a card, without layout changes.
- **Do** self-host every font file.
- **Do** keep every move inside `prefers-reduced-motion: no-preference`.

### Don't:
- **Don't** use the pixel font for anything but the logotype.
- **Don't** put pink on a focus outline or an in-text link.
- **Don't** add a drop shadow under a hovered card or any other element; the family is flat and the 2px pink ring is the whole hover.
- **Don't** add a small uppercase kicker above a title.
- **Don't** turn the page into a dark portfolio grid with a neon accent, a SaaS hero, or retro kitsch (scanlines, neon, CRT effects).
- **Don't** split the index back into separate shelves per family; one grid, filtered by chips.
