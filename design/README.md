# Juice UI design tokens

Open [Juice.lib.pen](Juice.lib.pen) in Pen.dev to edit the library or use it as a linked library. The example on the first board is also [interactive in the guide](https://juice.tokenroll.ai/#/docs/theming-tokens). With the repository running, use [the local guide](http://localhost:4320/#/docs/theming-tokens).

## Color blocks and shape

Open **Customize** in the [visual examples](https://juice.tokenroll.ai/#/docs/visual-language). Check the same decision in grayscale, then compare the two themes. The [design guide](../DESIGN.md#adapt-the-visual-language) shows how to use the generated CSS and the React and Vue helpers.

| Native variable | CSS | Use |
| --- | --- | --- |
| `component/feature/face`, `component/feature/label` | `--juice-feature`, `--juice-on-feature` | Local feature overrides. The default follows the signal and its foreground. |
| `color/block/contrast`, `color/block/on-contrast` | `--juice-contrast`, `--juice-on-contrast` | A number and a comparison chart |
| `color/block/positive`, `color/block/on-positive` | `--juice-positive`, `--juice-on-positive` | A positive change with its direction and size |
| `color/block/notice`, `layer-1`, `layer-2` | `--juice-notice`, `--juice-layer-1`, `--juice-layer-2` | Three solid surfaces in a notification stack |
| `color/material/well`, `color/material/channel` | `--juice-well`, `--juice-channel` | Field and tab backgrounds, then the empty channel under a measured value |
| `shape/slant` | `--juice-slant` | Upright at 0°. Try 14° on a local group of grips, progress blocks or decorative bars. |

The default grip has two vertical marks. The 27 blocks in a full progress rail divide a continuous measurement. The number is independent of the block count. Adjust `--juice-progress-count`, `--juice-progress-height` and `--juice-progress-gap` locally. Set the gap to 0px for a continuous face.

## Content roles

Choose a [role by the reader’s question](../DESIGN.md#choose-how-to-present-information). A role groups presentation choices that should move together. Existing type styles still define size, weight, line height and tracking. The surface and theme supply ink. An action uses the foreground paired with its current button surface.

| Pen prefix | Type style | Default ink | Example |
| --- | --- | --- | --- |
| `content/subject` | item | primary | Memory |
| `content/value` | value | primary | 2304 |
| `content/unit` | label | body | MB |
| `content/reference` | caption | secondary | 512 MB and 8192 MB |
| `content/hint` | caption | secondary | 256 MB per step |
| `content/identifier` | code | primary | Recipient address |
| `content/body` | body | body | Findings in the open step |
| `content/metadata` | caption | secondary | 12 replies |
| `content/status` | micro | body for neutral, state ink for outcomes | Sending |
| `content/action` | label | paired foreground | Confirm $320.00 |

Each `content/<role>/type` string names an existing `type/<style>` family. Each ink is a color alias. The generator produces live CSS references so switching the layout changes the size of a value and switching the surface changes the ink. A focused or dragged value can use `--juice-content-value-active-ink`. A graphical reference uses `--juice-content-reference-marker-ink` to stand out from the text at the limits.

```css
.reading {
  font: var(--juice-content-value-font);
  letter-spacing: var(--juice-content-value-tracking);
  color: var(--juice-content-value-ink);
  font-variant-numeric: tabular-nums;
}
```

Set an override on the relevant surface or component. For example, `--juice-content-hint-ink: var(--juice-soft)` on a slider strengthens its step instruction and leaves the endpoints alone. Keep the activation, cancellation and display rules in component code. Only introduce a new role when an existing role would give the wrong reading order or change unrelated information.

## Start with the feedback example

Choose **Timeline** in the guide. In **Read feedback**, open the detail and immediately press again. The arrow, detail and next row should reverse together. The pressed row should stay under the pointer. Keep the step open while switching between Web, Mobile and H5. The information, selection and reading order should stay intact.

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
| 11 · Color & controls | A transfer, a measured fill and the two marks on a slider thumb |
| 12 · Light & dark | The same transfer, reading and notification stack in both themes |
| 13 · Brand color | One task on a citrus card, a blue card and a neutral card with a colored action |

The 13 boards share 230 variables and 55 reusable components. Edit the source amount or recipient to update its linked instances. The brand examples use local overrides. The browser draws marks from the live angle and value. Pen stores these particular paths as geometry, so edit the paths too when changing the slant or sample data.

The [homepage art direction](homepage/README.md) is separate from the component library.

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
