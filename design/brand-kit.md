# The Growing Disciples — Brand Kit

Direction A, "Sunrise Storybook". Evolves the *Little Disciples* book cover (sunburst gold and orange, deep royal purple, rainbow letters) into a tidy screen system. **The brand and product name is "The Growing Disciples".** "Little Disciples" is the title of the curriculum series shown on the book cover (`apps/web/public/cover.jpg`) and is used only when referring to that series.

All assets live in `apps/web/public/brand/` and are served at `/brand/...`. Tokens are in `apps/web/src/app/globals.css` (`--ld-*`), `apps/web/tailwind.config.ts` (`ld` palette, `font-display`, `font-body`) and `apps/web/src/lib/theme.ts`.

## Palette

| Token | Hex | Role | Usage |
|---|---|---|---|
| `--ld-primary` / `ld-primary` | `#5B2C9F` | Primary, royal purple | Buttons, links, headings on light, nav active state, logo |
| `--ld-primary-dark` / `ld-primary-dark` | `#3E1B72` | Primary dark | Button bottom shadow (`--ld-btn-shadow`), hover/pressed, dark bands |
| `--ld-primary-soft` / `ld-primary-soft` | `#EFE7F8` | Primary tint | Selected nav pill, progress track, subtle purple backgrounds |
| `--ld-secondary` / `ld-secondary` | `#F58A1F` | Secondary, sunrise orange | Progress fill, warm highlights, hero gradient mid stop |
| `--ld-accent` / `ld-accent` | `#FFD23F` | Accent, sun gold | Sun in the mark, "New" badges, accent buttons (text `--ld-text`) |
| `--ld-bg` / `ld-bg` | `#FFF8EA` | Page background, warm cream | App canvas behind cards |
| `--ld-surface` / `ld-surface` | `#FFFFFF` | Surface | Cards, panels, inputs |
| `--ld-text` / `ld-text` | `#2A1A4A` | Text, ink purple | Body and heading text; also the mascot line colour |
| `--ld-hero` / `bg-ld-hero` | gradient | Hero | `linear-gradient(135deg, #FFD23F 0%, #F58A1F 55%, #F06A2B 100%)`, text on it is `--ld-text` |

### Age tints

| Group | Mascot | Tint | Soft | Tokens |
|---|---|---|---|---|
| Ages 0–4 | Pip | `#F97316` | `#FFEBDD` | `--ld-age-0-4`, `--ld-age-0-4-soft`, `ld-age-0-4`, `ld-age-0-4-soft` |
| Ages 5–9 | Zuri | `#4CAF50` | `#E3F4E4` | `--ld-age-5-9`, `--ld-age-5-9-soft`, `ld-age-5-9`, `ld-age-5-9-soft` |
| Ages 10–12 | Theo | `#2F80ED` | `#E1ECFC` | `--ld-age-10-12`, `--ld-age-10-12-soft`, `ld-age-10-12`, `ld-age-10-12-soft` |
| Ages 13–19 | Nia | `#E84393` | `#FBE1EE` | `--ld-age-13-19`, `--ld-age-13-19-soft`, `ld-age-13-19`, `ld-age-13-19-soft` |

Rules:

- The tints keep the orange / green / blue / pink teachers already know. Do not reassign them.
- Use a tint as an **accent**, not a fill: card top border (6px), badge text on its soft tint, progress bar, avatar ring. Solid tint fills are reserved for the age badge (`AgeBadge`, white text) and the mascot's clothing.
- Badges: `bg-ld-age-X-soft text-ld-age-X`. Rings and borders: `ring-ld-age-X/40`, `border-ld-age-X/40` (already mapped in `theme.ts` `ageColors`).
- Never use a tint for body text on white; only the badge text (short, bold, 12px+) sits directly on the soft tint.
- Purple stays the primary in every age group; the tint identifies, the purple acts.

### Shape and depth

| Token | Value | Usage |
|---|---|---|
| `--ld-radius` / `rounded-ld` | `18px` | Cards, modals, hero panels |
| `--ld-radius-sm` / `rounded-ld-sm` | `12px` | Buttons, inputs, small tiles |
| `--ld-shadow` / `shadow-ld` | `0 10px 28px rgba(91,44,159,.14)` | Cards on the cream background |
| `--ld-btn-shadow` / `shadow-ld-btn` | `0 4px 0 #3E1B72` | Primary buttons ("storybook" hard shadow) |

## Type

Fredoka (display) + Nunito (body). Loaded in `apps/web/src/app/layout.tsx` via `next/font/google` and exposed as `--font-fredoka` / `--font-nunito`; Tailwind classes `font-display`, `font-body`. `font-sans` now resolves to Nunito.

| Style | Font | Weight | Size / line | Use |
|---|---|---|---|---|
| Display XL | Fredoka | 700 | 40 / 1.1 (clamp 28–40) | Marketing hero, lesson hero title |
| H1 | Fredoka | 700 | 28 / 1.15 | Page titles |
| H2 | Fredoka | 600 | 22 / 1.2 | Section titles, card titles |
| H3 | Fredoka | 600 | 19 / 1.2 | Lesson card title |
| Button | Fredoka | 700 | 15 / 1, letter-spacing .01em | All buttons |
| Body | Nunito | 400 | 16 / 1.5 | Teacher guide text, forms |
| Body strong | Nunito | 700 | 16 / 1.5 | Labels, emphasis |
| Small | Nunito | 600 | 13 / 1.4 | Meta, verse references, helper text |
| Badge / eyebrow | Nunito | 800 | 12 / 1, uppercase for eyebrows (.12em) | Badges, section eyebrows |

Fredoka weights loaded: 500, 600, 700. Nunito: 400, 600, 700, 800. Do not use Fredoka below 15px or for paragraphs.

## Logo

Concept: crown, sun and open book. The gold sun rises behind a purple crown, over an open book. The wordmark is Fredoka 700 on two lines, "The Growing" over "Disciples".

| File | Use |
|---|---|
| `logo-mark.svg` | Square mark (64 viewBox). Avatars, nav at 32px+, loading screens |
| `logo-lockup.svg` | Full colour lockup, rainbow "Disciples". Default on light backgrounds at 160px wide or more |
| `logo-lockup-mono.svg` | Single purple `#5B2C9F`. Print, small sizes, one-colour contexts |
| `logo-lockup-white.svg` | All white. On purple, dark or photographic backgrounds |
| `favicon.svg` | Purple tile with simplified mark (thicker crown, no page lines). Browser tab |
| `app-icon.svg` | 512×512 rounded purple tile (rx 112) with the mark. PWA / store icon source |
| `png/` | Rasters: lockup at 1200px (colour, mono, white on purple), mark 512px, app icon 512px and 180px |

Rules:

- **Clear space:** keep a margin equal to the height of the sun (20 viewBox units, about a third of the lockup height) on all sides. Nothing else inside it.
- **Minimum sizes:** lockup 120px wide (mono or white variants below 160px, since the rainbow letters muddy at small sizes); mark 24px; favicon 16px.
- **Rainbow letters** on "Disciples" only in the full-colour lockup at 160px+ (the letters follow the age tints: orange, green, blue, pink, then secondary orange and purple). Below that, or in mono, "Disciples" is solid purple.
- **On purple backgrounds** use `logo-lockup-white.svg`. The full-colour lockup loses "The Growing" and the "p" on purple, so do not use it there. The full-colour *mark* alone is fine on purple.
- Do not recolour, rotate, outline, add drop shadows, or set the wordmark in another font. Do not rebuild the wordmark as HTML text next to the mark unless it is Fredoka 700 in `--ld-primary`.
- Wordmark spacing is fixed: mark at x 9–55, text starts at x 72, baselines at 27 and 55 in the 64-unit box.
- The "growing" sprout was considered for the mark; it does not fit between the crown and the book without crowding the 16px favicon, so it is left out. The sun rising over the book carries the "growing" idea.

### Font dependency in the SVG lockups

The wordmark in the three lockup SVGs is live `<text>` with `font-family="Fredoka, Nunito, sans-serif"`, not outlined paths. It renders correctly wherever Fredoka is available: in the app (loaded by `layout.tsx`), in any browser page that loads Fredoka, and in the PNGs under `png/` (rendered with Fredoka). If the SVG is opened in a tool without Fredoka installed (some email clients, Slack previews, Figma without the font, image processors), it will fall back to Nunito or the system sans and the wordmark will look wrong. For those contexts use the PNGs, or install Fredoka (Google Fonts, OFL) before exporting. Fredoka 700 metrics used for the viewBox: "The Growing" is 149.2 units wide at 26px, "Disciples" 103.1.

## Mascots

Four flat cartoon characters, one per age group, same style: round head, dot eyes (r 4), 3px `#2A1A4A` line for the smile, blush at 50% `#F58A8A`, clothing in the age tint on a circle of the soft tint. Each SVG has a `data-age` attribute and a `<title>`.

| File | Name | Group | Look |
|---|---|---|---|
| `pip.svg` | Pip | 0–4 | Onesie in orange, one curl, gold star badge |
| `zuri.svg` | Zuri | 5–9 | Afro puffs, gold headband, green top, holds an open book |
| `theo.svg` | Theo | 10–12 | Round glasses, swoop hair, blue hoodie |
| `nia.svg` | Nia | 13–19 | Purple headphones, pink hoodie, taller face, brows |

Use: lesson hero (160–200px), empty states, child home screen, age pickers. Do not stretch, recolour, or mix a mascot with a different group's tint. `theme.ts` exports `ageMascots` mapping group to name and file.

## File index

```
apps/web/public/brand/
  logo-mark.svg            square mark
  logo-lockup.svg          full colour lockup (rainbow "Disciples")
  logo-lockup-mono.svg     single purple
  logo-lockup-white.svg    white, for purple/dark
  favicon.svg              tile + simplified mark
  app-icon.svg             512x512 tile + mark
  pip.svg zuri.svg theo.svg nia.svg   mascots (data-age)
  png/
    logo-lockup-1200.png         colour, transparent
    logo-lockup-mono-1200.png    purple, transparent
    logo-lockup-white-1200.png   white on #5B2C9F
    logo-mark-512.png            transparent
    app-icon-512.png             purple tile
    app-icon-180.png             apple-touch-icon (referenced from layout.tsx)
apps/web/src/app/globals.css     --ld-* CSS variables
apps/web/tailwind.config.ts      ld colours, font-display / font-body, rounded-ld, shadow-ld, bg-ld-hero
apps/web/src/lib/theme.ts        ageColors, ageHex, ageMascots, AGE_GROUPS, brand
apps/web/src/app/layout.tsx      Fredoka + Nunito via next/font, favicon and apple icon
design/brand-options.html        original option boards (A, B, C)
```
