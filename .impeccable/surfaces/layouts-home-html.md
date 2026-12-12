---
version: 1
slug: "layouts-home-html"
primary_target: "_layouts/home.html"
related_targets: ["_layouts/default.html","assets/css/sandbox.css"]
---

# Sandbox home

- Scope: the index page of https://dorianbayart.github.io/sandbox/ (`_layouts/home.html`, generated from `README.md`), plus the shared shell (`_layouts/default.html`) used by the project Markdown pages. The HTML demos are out of scope.
- Mode: Experience (a showcase of runnable experiments; the work leads).
- Audience and job: see PRODUCT.md. Find one project and open it in one click.
- Proof: the real screenshots in `assets/thumbs/`, the live demos.
- Constraints: README stays the single source and a real README; English; fonts self-hosted; no "free".
- Open decisions: none.

## Direction contract

THESIS: One bench, every experiment on it: a single grid of all 22 projects that a visitor narrows by family with five chips, instead of four separate shelves the visitor has to scroll through.

OWN-WORLD: The 0xdba.dev family. Paper ground and white sheets (graphite and raised graphite at night), ink text, Pixelbasel logotype `0xdba.dev`, Bricolage Grotesque 700 for the page title and card titles, system sans for body. Sandbox pink owns the colour: soft #f5cad6 for family labels and the empty-thumbnail mat with the hexagon motif, deep #652d41 for the selected chip and the hover ring. Screenshots sit unframed at the top of each card, 16:10, cropped from the top.

STORY: The visitor recognises the 0xdba.dev family, reads what Sandbox is in one line, sees screenshots of real projects, narrows by family if they want, and opens a project by clicking anywhere on its card.

FIRST VIEWPORT: Header row: logo left, "Source on GitHub" link right. Intro: 64px Sandbox flask icon beside the 60px "Sandbox" title and the one-line tagline. A hairline, then the chip row (All 22, Games 6, Tools 6, Experiments 6, Boilerplates 4), the selected chip filled deep pink. Below, the first row of four cards (screenshot, title, sentence, family label) starts above the fold at 1440x900.

FORM: Single filtered grid, position 6 of 7 in the ordered list, seed:71c9bf48cb67469f.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
