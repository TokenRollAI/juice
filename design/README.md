# Juice UI design tokens

Open [Juice.lib.pen](Juice.lib.pen) in Pen.dev to edit the library or use it as a linked library. The example on the first board is also [interactive in the guide](https://juice.tokenroll.ai/#/docs/theming-tokens). With the repository running, use [the local guide](http://localhost:4320/#/docs/theming-tokens).

## Start with the feedback example

In **Read feedback**, open the detail and immediately press again. The arrow, detail and next row should reverse together. The pressed row should stay under the pointer. Keep the step open while switching between Web, Mobile and H5. The information, selection and reading order should stay intact.

The canvas shows the states and timing. The running example demonstrates interruption, keyboard activation and reduced motion.

| Board | Inspect |
| --- | --- |
| 01 · Design tokens | A complete feedback review with one decision left to make |
| 02 · Color | Primary text, body copy, metadata and action ink on light and dark surfaces |
| 03 · Typography | Inter, system CJK fallbacks, JetBrains Mono and eleven type roles |
| 04 · Space & shape | Spacing, inset corners and elevation |
| 05 · Interaction states | Press, pending, saved, invalid and selected states |
| 06 · Motion | Arrow and content progress at the same instants |
| 07 · One task, three widths | The same evidence and next action in three layouts |
| 08 · Feedback | Recovery, text and status colors together |
| 09 · Focus & touch | Focus rings, touch areas, a software keyboard and safe edges |
| 10 · Token map | Component aliases and independent theme choices |

## Choose a layout

The axes are independent. Combine `mode` (light or dark), `device` (web, mobile or h5) and `motion` (full or reduced). The web default switches to touch sizing for coarse pointers or viewports up to 600 px wide.

| Size in CSS pixels | Web | Mobile | H5 |
| --- | ---: | ---: | ---: |
| Page gutter | 32 | 20 | 16 |
| Content card padding | 24 | 18 | 14 |
| Row minimum | 48 | 52 | 52 |
| Primary action | 36 | 44 | 44 |
| Input text at a 16 px root | 15 | 16 | 16 |

H5 is for a web view inside an app. Set `device="h5"` on React's `JuiceProvider` or Vue's `JProvider`. A CSS-only wrapper can set `data-juice-device="h5"`. Use the page gutter and safe insets once at the screen boundary. When the native host already reserves an edge, set its corresponding `--juice-safe-top`, `--juice-safe-right`, `--juice-safe-bottom` or `--juice-safe-left` to `0px`.

## Edit and verify

1. Edit the native variables in Pen.dev. Use palette values for base colors, semantic roles for surfaces and text, and component aliases to connect a particular state. Save the library.
2. With the Pen CLI installed, run `pnpm tokens:import` from the repository root. This reads the saved document into [tokens.json](tokens.json) and generates the CSS and motion constants. The command uses a temporary output file and leaves the original design intact.
3. Run `pnpm tokens:check --pen` to compare the library and snapshot. Builds and CI run `pnpm tokens:check` against the snapshot without a Pen installation. To regenerate from just the snapshot, use `pnpm tokens:build`.
4. Run `pnpm build`, `pnpm typecheck`, `pnpm test` and `pnpm check:examples`. Inspect both frameworks in the guide and component previews.

The snapshot has `themes` and `variables`. For each variable, choose the row matching the current axes, or use the scalar value. Follow references beginning with `$` under the same axes. The [generator](../scripts/design-tokens.mjs) validates all twelve combinations, text contrast and the inset relationship. It converts typographic sizes to rem and neutral swatches to positions on the local ink-to-card ramp. This keeps custom surfaces responsive to host colors.

Both packages ship `tokens.json` for tools and `tokens.css` for token-only styles. The standard stylesheet already includes the CSS variables. See the [usage guide](../DESIGN.md) for the semantic names, timing and component behavior.
