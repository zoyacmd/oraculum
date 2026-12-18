# ORACULUM — Design System

## 1. Aesthetic Direction
**Midnight Celestial Fantasy × Storybook Watercolour × Vintage Secret Tavern.**  
Dreamy galaxy-blue, cosmic-navy, powder-blue, muted-lavender, and dusty-pink watercolour washes paired with cold-pressed paper textures, fine stardust specks, antique leather books, brass details, and celestial cats. Gold (`#F0DE8A`) acts as a restrained highlight rather than the dominant colour.

## 2. Core Palette Tokens (Default: Midnight Celestial Tavern)
| Token Name | CSS Variable | Hex | Usage |
| --- | --- | --- | --- |
| Deep Space / Cosmic Navy | `--color-deep-space` | `#0E1326` | Primary canvas, night sky backdrop |
| Midnight Indigo | `--color-midnight-indigo` | `#172240` | Elevated surfaces, sidebar, cards |
| Galaxy / Twilight Blue | `--color-twilight-blue` | `#2B3D63` | Secondary surfaces, borders, inputs |
| Tavern Wood | `--color-tavern-wood` | `#49382F` | Warm tavern surfaces, sign frame, book bindings |
| Soft Cream / Parchment | `--color-parchment` | `#EFE7D6` | Literary cards, journal pages, affirmations |
| Powder Blue | `--color-delicate-blue` | `#B8D4E8` | Secondary UI copy, celestial lines, charts |
| Pale Starlight Yellow | `--color-starlight-yellow` | `#F0DE8A` | Restrained highlights, XP bars, stars, rewards |
| Muted Lavender | `--color-cosmic-lavender` | `#9B86CF` | Quests, mastery paths, savings accents |
| Delicate Silver Mist | `--color-silver-mist` | `#E5E9F2` | Primary readable text on midnight surfaces |
| Dusty Pink / Blush | `--color-soft-blush` | `#D8A7B8` | Gentle accents, rest & over-budget cues |

## 3. Semantic Theme System
All components style against semantic tokens (`--bg-canvas`, `--bg-surface`, `--bg-surface-elevated`, `--bg-tavern`, `--bg-parchment`, `--text-primary`, `--text-secondary`, `--text-muted`, `--text-on-parchment`, `--accent-primary`, `--accent-arcane`, `--accent-blush`, `--border-subtle`, `--border-brass`).

Built-in themes:
1. **Midnight Celestial Tavern** (Default, dark)
2. **Celestial Watercolour** (Dreamy galaxy blue, powder blue, dusty rose & muted lavender, dark)
3. **Moonlit Parchment** (Warm antique cream/sepia study variant, light)
4. **Astral Conservatory** (Deep midnight-teal & silver-lavender, dark)

Users can also create, preview, save, and delete **Custom Themes** in Settings → Appearance.

## 4. Typography
- **Display / Branding (`--font-display`):** `Cinzel`, Georgia, serif — reserved for ORACULUM branding, tavern sign, and major realm titles.
- **Headings (`--font-heading`):** `Cormorant Garamond`, Georgia, serif — section headings, card titles, ritual quotes.
- **Journal Pages (`--font-journal`):** `EB Garamond`, Georgia, serif — long-form literary reading and writing.
- **Interface & Controls (`--font-ui`):** `Plus Jakarta Sans`, system-ui, sans-serif — crisp, accessible labels, tables, forms, and buttons.
- **Scale:** User-configurable `--font-scale` (`0.95` Compact, `1` Default, `1.08` Comfortable).

## 5. Textures & Motion
- Subtle SVG paper/starlight grain at ultra-low opacity (`<= 0.035`) so legibility is never compromised.
- Subtle star twinkle, warm candle glow, and gentle sign sway on the Opening Screen.
- **Reduced Motion:** Automatically respects OS `prefers-reduced-motion: reduce` **and** the explicit in-app `reducedMotion` toggle (`html[data-reduced-motion="true"]`), disabling continuous animations and transitions.
