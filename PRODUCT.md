# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Curious visitors arriving from 0xdba.dev (the "Sandbox" tile), from GitHub, or from a shared link to one demo. They browse to find one experiment that catches their eye, open it, and play with it. Developers also come for the boilerplates and the source.

## Product Purpose

Sandbox is Dorian Bayart's public playground: small games, browser tools, experiments and boilerplates, each one a static page that runs on its own. The home page is the index of these projects. Success: a visitor sees at a glance what kinds of things live here, spots one that interests them, and opens it in one click.

## Positioning

A working bench rather than a portfolio: every card opens a live demo that runs in the browser, with its source in the same repository. Projects are honest experiments; some are work in progress.

## Operating Context

- Hosted on GitHub Pages (legacy Jekyll build from `main`, path `/`), at https://dorianbayart.github.io/sandbox/. No custom domain.
- The home page is generated from `README.md` by `_layouts/home.html`: each `## Section` becomes a section, each `### Project` below it becomes a card (thumbnail link, then one sentence ending with the link). The README must stay a real, readable README on GitHub.
- Other Markdown pages (project READMEs, roadmaps, known bugs) use `_layouts/default.html`.
- The HTML demos in the sub-folders have their own pages and styles; they are not part of this surface.
- Sister sites: 0xdba.dev (home, `/opt/docker-compose/homepage/` on the OVH server) owns the visual family this site follows.

## Capabilities and Constraints

- Four families in the README: Games, Tools, Experiments, Boilerplates.
- Thumbnails are real screenshots of each project (`assets/thumbs/*.webp`); some projects have none (Idle Empires).
- English only.
- No third-party requests for fonts or assets: fonts are self-hosted in the repository.
- Never describe the projects as "free".

## Brand Commitments

- Part of the 0xdba.dev family: same logo (`0xdba.dev`, Pixelbasel), same paper/ink palette, Bricolage Grotesque headings, Sandbox colour pink (soft `#f5cad6`, deep `#652d41`), automatic light and dark themes.
- The author's real name, Dorian Bayart, may be shown.

## Evidence on Hand

- 21 project screenshots in `assets/thumbs/`.
- The projects themselves, all live on GitHub Pages.

## Product Principles

1. The demos are the content: the page shows them and gets out of the way.
2. One click from the index to a running project.
3. The README stays the single source; the layout adapts to it, never the reverse.
4. Feels like a room of 0xdba.dev, not a separate site.

## Accessibility & Inclusion

WCAG AA contrast in both themes, keyboard focus visible on every card, reduced-motion respected.
