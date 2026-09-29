---
version: alpha
name: Veta
description: Design system for the MMO free MOOC platform (Movimiento de Mujeres de El Oro, Ecuador) — a Coursera/Udemy-style course platform for admins, instructors, and students, with mandatory-visible Quick Exit for at-risk users and zero monetization surface.

colors:
  primary: "#55307E"
  secondary: "#80498F"
  tertiary: "#ED932C"
  neutral: "#F4F0F7"
  surface: "#FFFFFF"
  on-surface: "#250935"
  subtle: "#D5B8DC"
  muted: "#6E6875"
  border: "#E4DEEA"
  success: "#2F6B4A"
  error: "#B3261E"

typography:
  display:
    fontFamily: "Source Serif 4"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: "Source Serif 4"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.01em
  headline-md:
    fontFamily: "Source Serif 4"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.25
  headline-sm:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
  title:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.35
  body-lg:
    fontFamily: Inter
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.6
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
  label-caps:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0.1em
  data-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.4
    fontFeature: "'tnum' 1"
  caption:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.5

rounded:
  none: 0px
  sm: 4px
  md: 6px
  lg: 8px
  xl: 12px
  full: 9999px

spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  gutter: 16px
  margin: 24px

components:
  page:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
  divider:
    backgroundColor: "{colors.border}"
    height: 1px
  header-public:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    height: 64px
  header-app:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.surface}"
    typography: "{typography.body-md}"
    height: 64px
  sidebar-rail:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.surface}"
    width: 240px
  sidebar-item-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "{spacing.sm}"
  quick-exit:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "{spacing.sm}"
  search-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.full}"
    padding: "{spacing.sm}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  button-primary-hover:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.surface}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.surface}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  button-ghost:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.body-sm}"
    padding: "{spacing.sm}"
  cta-accent:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-surface}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  card-course:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  card-course-meta:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.caption}"
  stat-tile:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
  badge-draft:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.muted}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
    padding: "{spacing.xs}"
  badge-review:
    backgroundColor: "{colors.subtle}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
    padding: "{spacing.xs}"
  badge-published:
    backgroundColor: "{colors.success}"
    textColor: "{colors.surface}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
    padding: "{spacing.xs}"
  badge-inactive:
    backgroundColor: "{colors.error}"
    textColor: "{colors.surface}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
    padding: "{spacing.xs}"
  chip-category:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    padding: "{spacing.xs}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: "{spacing.sm}"
  input-error:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.error}"
    typography: "{typography.body-sm}"
  label:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-sm}"
  quiz-option:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  quiz-option-correct:
    backgroundColor: "{colors.success}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  quiz-option-incorrect:
    backgroundColor: "{colors.error}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  accordion-header:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
    typography: "{typography.title}"
    padding: "{spacing.md}"
  tooltip:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.surface}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "{spacing.sm}"
---

# Veta

## Overview

Veta is the design system for the MMO's free course platform — built by Movimiento de Mujeres de El Oro (Machala, Ecuador) to train women on rights, safety, and economic leadership. Three roles use it: **Administrador** (moderates and publishes), **Instructor** (builds courses), **Estudiante** (learns, mostly on a phone, on limited data — RNF-06/RNF-08).

The direction is **Coursera's structural trust crossed with Udemy's working density, stripped of every commercial signal, with MMO's own violet-and-gold identity**. From Coursera: the light, breadcrumbed, card-based learner dashboard and the prominent full-text search. From Udemy: the dense catalog grid, the dark instructor rail, the section-by-section curriculum accordion. Neither is copied verbatim — this is not a blue SaaS product and not a purple marketplace. It is those two platforms' *structural grammar*, rebuilt in the palette the MMO already committed to in code (`index.css`): a deep violet (`#55307E`) paired with a marigold accent (`#ED932C`) named for El Oro itself — "the gold" — the province this platform serves.

What this direction gives up, deliberately: **all commerce chrome**. No prices, no "Premium" badges, no coupon fields, no countdown discounts, no upsell-to-paid-certificate banners, no star-rating-as-conversion-tool. Every course here is free by constitution (RNF-01) — a platform that visually echoes a marketplace's urgency tactics would misrepresent that, and would waste screen space the mobile-first audience doesn't have.

It also gives up **any visual signal that this is a domestic-violence resource**. Nothing in the nav, the tab title, or a notification toast may name the sensitive topics a course covers. The system reads, to a glance over someone's shoulder, as a plain adult-education site — "Cursos MMO." That neutrality is not incidental; it is why **Quick Exit** (RF-18, §5.4 of the technical doc) is specified below as its own load-bearing component rather than an afterthought button.

## Colors

The palette already exists in `mmo-cursos-frontend/src/index.css` — this section codifies it, and corrects two spots where the shipped tokens drifted into stock defaults instead of the MMO's own hue family.

- **Primary (#55307E):** *Institutional violet.* The MMO's core color — dignity and authority without corporate cool-blue. Carries primary actions, active nav state, and links.
- **Secondary (#80498F):** *Softened violet.* One step lighter and greyer than primary. Used for the second-priority action on a screen (e.g. "Guardar borrador" next to a primary "Enviar a revisión") and for header surfaces in the authenticated shell.
- **Tertiary (#ED932C):** *El Oro marigold* — named for the gold this province mined and for the province's own name, "the gold." This is the system's one accent, capped at under 5% of any screen: the single primary CTA on a page ("Nuevo curso," "Inscribirme"), and nothing else. It is light, so it never carries white text — see Do's and Don'ts.
- **Neutral (#F4F0F7):** *Unfired lilac paper.* A near-white with a whisper of the primary hue — replaces the shipped `#f5f5f5`, which was flat Tailwind grey with no relationship to the brand. Used for card fills, tags, and the tonal step that separates a card from the page beneath it.
- **Surface (#FFFFFF):** True white. Both reference platforms use it for content areas because it reads as institutionally credible and performs well on the low-end Android screens this audience mostly carries (RNF-06); Veta keeps it for the same reason, and confines any warmth to Neutral instead so the interface isn't uniformly cold.
- **On-surface (#250935):** *Brand-dark.* The near-black plum already used for the dark instructor/student app shell and for all body text on white. It's dark enough that no separate "text" token is needed.
- **Subtle (#D5B8DC):** *Soft lilac.* A light tint of Primary, reserved for the "En revisión" status badge and category chips — a quieter cousin of Neutral with just enough hue to read as "waiting," not "wrong."
- **Muted (#6E6875):** *Violet-grey.* Replaces the shipped `#6F6F6F`, which was pure R=G=B grey with zero relationship to the palette — the clearest tell that it was picked from a framework default, not chosen. Muted carries metadata only: durations, instructor names, timestamps.
- **Border (#E4DEEA):** A hairline tint of Primary, replacing the shipped `#e5e7eb` (Tailwind's stock `gray-200`). Used only for the 1px `divider` — dividing, never enclosing.
- **Success (#2F6B4A):** A muted forest green pulled toward the system's cool-violet register rather than the shipped `#16a34a`/`#22c55e` (both literal Tailwind stock greens, and inconsistent with each other — pick one, and let it be this one). Marks "Publicado" and a passed evaluation.
- **Error (#B3261E):** A brick-red, replacing the shipped `#dc2626` (Tailwind `red-600`, chosen presumably for being "the red one" rather than for sitting near this palette). Marks "Inactivo/Rechazado," failed quiz attempts, and form validation.

All colors above 4.5:1 against their paired surface in the components below are verified by the linter; see the contrast note in Components.

## Typography

Two families, split by role, both free and self-hostable — no font CDN dependency, which matters on the limited-data connections RNF-08 anticipates.

**Source Serif 4** carries the institutional voice: display, headline-lg, headline-md. It gives the platform the same "this is a credentialing body, not a storefront" register that Coursera borrows from university branding — appropriate for an NGO publishing formal content on a sensitive subject — without the decorative flourish of a display serif built for magazines. Fallback: `"Source Serif 4", Georgia, "Times New Roman", serif`. SIL Open Font License.

**Inter** carries everything else: headline-sm down through caption, and every UI control. It was already the shipped choice, and it stays for a real reason beyond inertia — Inter is a variable font tuned for small-size legibility on exactly the cheap, high-DPI-but-small Android screens this platform's users carry (RNF-06), and its Latin diacritic coverage for Spanish is complete. The single-family-for-everything version of this system would be a slop tell; splitting the headline register into Source Serif 4 is what keeps Inter from reading as a default rather than a decision. Fallback: `Inter, "Helvetica Neue", Arial, sans-serif`. SIL Open Font License.

The scale runs 12→40px on roughly a 1.2 ratio for body/UI sizes, hand-widened at the top so `display` reads as a real headline rather than a scaled-up paragraph. Tracking: −0.02em at display, neutral through body, +0.1em on `label-caps` (status badges, nav labels — these are frequently just 6–10 Spanish characters like "BORRADOR" and need the air). `data-sm` enables tabular figures for quiz scores, video durations, and progress percentages so they align in lists. Two weights only, 400 and 600 — never a third; hierarchy comes from family switch and size, not a weight ladder.

## Layout

Mobile-first, per RNF-06: single column below 768px is the primary design target, not a fallback. Desktop widens to a 12-column grid, 16px gutters, 24px outer margin — deliberately tighter than a typical marketing-site grid, because this is a working tool for people who may be limited to short sessions on a shared or borrowed device.

Two shell patterns, chosen by role and modeled directly on the two references:

- **Coursera pattern** (public catalog, student dashboard, search): light `header-public`, full-width search bar, card-grid content. Breadcrumbs (`Inicio > Categoría > Curso`) on drill-down pages, matching Coursera's career-page pattern.
- **Udemy pattern** (instructor authoring, admin moderation): dark `sidebar-rail` (240px, collapses to a bottom tab bar under 768px — a fixed side rail is unusable on a phone), light content pane. The curriculum builder is a vertical `accordion-header` list per section, mirroring Udemy's course-content editor exactly, because instructors here have the same job Udemy instructors do: order sections, attach one resource per item.

Course catalog and "Mis cursos" grids run 4-across desktop, 2-across tablet, 1-across mobile — the same breakpoints both references use, because they've already been tuned for course-thumbnail aspect ratios.

Every primary tap target (nav items, buttons, quiz options, Quick Exit) keeps a minimum 44×44px hit area regardless of its visible size — most of this audience is on a phone, per RNF-06, often one hand, sometimes in a hurry.

Body measure caps at 72 characters for course descriptions and quiz text; this is training content read carefully, not marketing copy skimmed.

## Elevation & Depth

Flat, like both references' content areas. No drop shadow is used for ordinary hierarchy — a `card-course` is separated from the page by the Surface→Neutral tonal step and a 1px Border rule, not by a shadow.

The one exception: on **hover**, a course card lifts with a soft shadow tinted from On-surface at low opacity (`rgba(37,9,53,0.08)`, 0 4px 12px) — never neutral black. This is the single elevation effect in the system, reserved for the one interaction (hovering a course you might click) where "this is liftable" is worth signaling. Dropdowns and the mobile nav overlay get the same treatment. Modals sit on Surface with a full-strength Border rule and no backdrop blur, keeping the system consistent with its no-shadow-by-default stance everywhere else.

## Shapes

Radius is hierarchical, carried over unchanged from the shipped scale (`--radius-sm/md/lg/xl`): 4px on inputs and small controls, 6px on standard buttons, 8px on cards, 12px on large containers (modals, hero panels), and `full` reserved for pills — status badges, category chips, the search bar.

**Quick Exit is the one deliberate exception.** It uses `rounded.sm` (4px) — visibly squarer than the pill-shaped, friendly controls around it. That's intentional: everything else in Veta is shaped to invite interaction; Quick Exit is shaped to look like plain utility chrome, not a feature being sold to you. It should never adopt the `full` pill radius other buttons use.

Borders are 1px solid `border` at rest, 1px solid `primary` on focus, with a 2px offset focus ring in `primary` (clears 3:1 against both Surface and Neutral). Specified here, not as a component sub-token, because `borderColor` isn't a valid DESIGN.md field — these values are normative regardless.

## Components

**Header, public (`header-public`).** Coursera's exact structure: logo left, "Explorar categorías" + search center, login/avatar right. Search is a full pill (`rounded.full`) with a magnifier icon, matching Coursera's search bar, not Udemy's boxier one.

**Header/rail, authenticated (`header-app` / `sidebar-rail`).** On-surface background, Surface text — Udemy's dark-shell pattern, used for the instructor's course-authoring area and the admin moderation panel. Nav items use `sidebar-item-active` (Primary fill) for the current section; inactive items are Surface text at reduced opacity, described in implementation, not tokenized.

**Quick Exit (`quick-exit`).** Fixed top-right on every layout — public, student, instructor, admin, logged-in or not — never scrolled out of view. Neutral fill, On-surface text, deliberately the least visually loud interactive element on the page: no icon, a short label ("Salir"), `rounded.sm`. Its visible box may stay small, but its tap target must not: pad the hit area to at least 44×44px, because this is the one control a frightened user has to hit accurately on the first try. On click or the ESC-triple-tap shortcut it must fire `window.location.replace()` synchronously, client-side only, with zero network dependency and zero analytics call — per RF-18/§5.4 of the technical doc, this is the one component in the system that a slow backend must never be able to delay. **This deliberately breaks the general rule that navigation should preserve browser history** (`location.replace` over `pushState`) — normally a UX defect, here the entire point: no back-button trail to the site is allowed to exist.

**Buttons.** `button-primary` (Primary fill) is the default action. `cta-accent` (Tertiary fill, On-surface text — never Surface text, see Do's and Don'ts) is reserved for exactly one call-to-action per screen: "Inscribirme," "Nuevo curso," "Enviar a revisión." `button-secondary` is the paired second action. `button-outline` and `button-ghost` are for tertiary/low-emphasis actions (cancel, "ver más"). No fourth tier — if a screen needs a fifth level of button emphasis, the screen has too many actions.

**Status badges.** One per `EstadoCurso` value: `badge-draft` (Neutral/Muted — inert), `badge-review` (Subtle/On-surface — pending, awaiting the MMO), `badge-published` (Success/Surface — live), `badge-inactive` (Error/Surface — covers both `INACTIVO` and any future `RECHAZADO`; see the technical doc's R-08 finding that these two states may need to split). Always `rounded.full`, always `label-caps`, always paired with the plain-language word, never color alone.

**Course cards (`card-course`).** Udemy's density, Coursera's card chrome: thumbnail, category `chip-category`, title (`title` type), instructor + duration in `card-course-meta` (Muted, small). No price row, no star-rating-as-CTA — a small `data-sm` completion percentage or "Nuevo" chip replaces it where Udemy would put a price.

**Curriculum accordion (`accordion-header`).** One row per `seccion`, expandable, showing item count and total minutes — Udemy's course-editor pattern, reused for both the instructor's builder and the student's course-player sidebar.

**Quiz options.** Default `quiz-option`, correct/incorrect resolve to `quiz-option-correct` / `quiz-option-incorrect` only after submission, matching the model's "5 random of 20, unlimited attempts" rule — never a lock icon before the student has answered.

**Stat tiles (`stat-tile`).** Coursera's "Los objetivos de hoy" pattern, repurposed for the admin's `RF-17` reports and the student's own progress — Neutral fill so it reads as a passive readout, not a card that invites a click.

## Do's and Don'ts

- **Do** keep Tertiary (`#ED932C`) under 5% of any screen and always paired with On-surface text. It is light enough that Surface (white) text on it fails contrast outright — this is why the shipped `Button.tsx` already pairs `accent` with `text-brand-dark`, not white; keep that pairing everywhere the accent is used, not just in that one component.
- **Don't** let Quick Exit inherit the pill radius or the color liveliness of the rest of the system. It is deliberately the plainest control on the page; making it prettier makes it slower to find under stress and more conspicuous to anyone glancing at the screen.
- **Do** route every course-state indicator through the four `badge-*` components. Don't invent a fifth ad hoc color for "curso archivado" or similar — extend the enum and pick from this palette's existing ramp first.
- **Don't** add a price, a "Premium" tag, a discount countdown, or a coupon field anywhere. RNF-01 makes the whole catalog free by constitution; any pricing-shaped UI element is a bug, not a style choice.
- **Do** write all navigation labels, page titles, and notification copy as neutral adult-education language ("Cursos," "Mi aprendizaje," "Capacitación"). Don't let a course category, topic name, or toast message describe the sensitive subject matter (violence, abuse) anywhere it could be read by someone looking over the user's shoulder — RNF-07 and the Quick Exit rationale both depend on this.
- **Do** use `data-sm`'s tabular figures for every duration, score, and percentage. Don't set numeric UI in `body-md` — misaligned digits in a quiz score list read as broken, not stylistic.
- **Don't** add a shadow to anything except the hover state on `card-course` and open overlays, and even then only the violet-tinted one specified in Elevation & Depth — never a plain neutral-black shadow.
- **Do** treat Muted (`#6E6875`) as the only color for secondary/metadata text. Don't reach for a lighter opacity of On-surface instead — that produces a slightly different grey per component and is exactly the kind of drift already found once in this codebase (§Colors).
- **Don't** use more than two font weights anywhere. If something needs more emphasis, move it to Source Serif 4 or increase size — not to a 500 or 700 weight.
- **Do** cap body/description text at 72 characters. This is instructional content read under real attention, not marketing copy.
