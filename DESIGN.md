# Designing with Juice UI

A reader should know what changed, how to act and how to recover. Use one visible label for each action. Keep the same name in the accessibility tree and the same intent in the agent action.

## Choose the smallest useful interaction

| Goal | Starting point | Behavior to preserve |
| --- | --- | --- |
| Navigate a website | SiteHeader, Breadcrumbs, SiteFooter | A current destination, landmarks and a way back |
| Read a document | Prose, PageOutline, Callout | Heading levels, a comfortable measure, text zoom and reading position |
| Collect information | TextField, Select, Checkbox, RadioGroup, StepWizard | A real form, clear labels, pending and invalid states, retained input |
| Navigate an app | AppSidebar, Tabs, CommandPalette, Dialog, Sheet | Keyboard order, Escape, visible focus and return to the trigger |
| Work with records | ResourceTable, FilterBar, Pagination | Sorting, empty results, stable IDs, visible selection and undo |
| Save edits | ErrorSummary, SaveBar | Recovery from validation and service errors, pending feedback and retry |
| Confirm a press | Button, ReactionButton, ReactionBar | Keep the target still and distinguish contact from a changed value |
| Reveal actions | QuickActions, SwipeRow | Keep a keyboard path and require a separate activation after a swipe |
| Confirm an intentional action | HoldToConfirm, SlideConfirm | Early release cancels. Offer a keyboard or two-step alternative and recovery |
| Show progress | ProgressButton, Progress, ToastStack | Report actual work, offer cancel where possible and preserve a failed action for retry |
| Manage interruptions | NotificationBell, NotificationBadge, NotificationCenter | Keep counting while muted and restore only the rows affected by undo |
| Enter a duration | WheelPicker, DurationPicker | Snap to valid values, carry minutes into hours and support precise keyboard entry |
| Compare periods | MetricCard, TrendChart | Make the same values available to touch, keyboard and a table |
| Ask an assistant | Composer, StreamingText, GroundedAnswer | Keep unsent input, selections and the reader’s place during incremental updates |
| Check an agent run | AgentRun, RunTimeline, RunCheckpoint | Separate observations, failed attempts and decisions. Preserve edits for each branch |
| Review a write | ChangeReview, ToolApprovalGate | Original and proposed values, scope, approval and rollback |

Use the [interactive guide](https://juice.tokenroll.ai/#/docs/choosing-components) to explore website, app and AI examples.

### Reading

Use native heading elements in order. For a long page with three or more sections, link to the same heading names. Keep a local outline inside the scroll region it controls. Preserve the first visible paragraph when changing text size. These choices follow [USWDS in-page navigation](https://designsystem.digital.gov/components/in-page-navigation/) and the [W3C heading tutorial](https://www.w3.org/WAI/tutorials/page-structure/headings/).

### Data

Use a native table with a button inside each sortable header. Put `aria-sort` on the active header. Reserve a grid for a spreadsheet-like interaction that implements cell navigation. On a narrow screen, keep the first column as the title and label secondary values. See the [W3C table pattern](https://www.w3.org/WAI/ARIA/apg/patterns/table/) and [grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/).

Batch controls appear when rows are selected. Scope actions to IDs in the visible result and announce the number affected. In the content example, clearing a filter never silently reselects hidden rows. Undo restores the previous batch. See [Carbon data table usage](https://carbondesignsystem.com/components/data-table/usage/).

### Editing and approval

Show the same correction next to a field and in a focusable error summary. On submission, link each error to its input. Keep the draft through failed requests. Use an explicit review for a consequential change and a lightweight undo for reversible local edits. See [GOV.UK error summary](https://design-system.service.gov.uk/components/error-summary/) and [check answers](https://design-system.service.gov.uk/patterns/check-answers/).

### Working examples

Place the remedy beside the failed step. Keep the rest of the document readable while the check runs. In the release note example, retrying verifies a single reference. Finishing that check must never focus the approval button. Keep human edits separate from suggested edits and preserve a way back to the original.

Keep the data for a task in a single session when users switch views. Mount only the active renderer. Preserve pending work, undo history and the reading position. Close transient menus and cancel unfinished gestures. During guided playback, reveal offscreen results while keeping keyboard focus on the guide. A direct form submission can still move focus to a validation summary.

## Visual foundations

Start with the [Pen library](design/Juice.lib.pen) and the [token map](design/README.md). The [variable snapshot](design/tokens.json) generates the shared CSS and motion constants for both frameworks. The [surface styles](packages/juice/src/styles.css) resolve secondary text and neutral washes against local colors. Reserve the citrus accent for the next action or an active state. Use the darker signal ink for small text on a light background.

| Token | Light | Dark |
| --- | --- | --- |
| `--juice-bg` | `#fcfcfa` | `#141413` |
| `--juice-canvas` | `#f1f1ee` | `#21211f` |
| `--juice-card` | `#ffffff` | `#1e1e1c` |
| `--juice-ink` | `#1a1a18` | `#f5f4ef` |
| `--juice-signal` | `#ff5817` | `#ff6a2b` |
| `--juice-on-signal` | `#1a1a18` | `#1a1a18` |
| `--juice-signal-ink` | `#ad3908` | `#ff9564` |

Use `--fill-on` and `--fill-slab` for local text and backgrounds. The muted and well colors mix those two surfaces in OKLab. If you customize an accent, set its foreground, text ink, tint and focus ring together. Keep the selected state identifiable by shape, position or a check mark as well as color.

### Type, geometry and scroll

- Use `--juice-font-ui` for interface copy and `--juice-font-mono` for code. Import the optional `fonts.css` for the bundled variable fonts. Preserve system fallbacks for CJK. Use tabular numerals for changing numbers and columns.
- Use `font: var(--juice-type-body)` and `letter-spacing: var(--juice-tracking-body)` together. Choose the corresponding suffix from the table below. Let text grow. Keep long code horizontally scrollable inside its own region.
- A 20px radius enclosing a 6px gap gives a 14px inner corner. The smaller surface, control and compact radii are 12, 10 and 8px. Share these tokens for focus, hover and loading states.
- Use native scrolling. Embedded areas on fine pointers use a quiet track and a rounded thumb where supported. ScrollArea expands the draggable target and retains keyboard scrolling. Keep native indicators for coarse pointers, forced colors and two-axis overflow. See [MDN on scrollbar width](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/scrollbar-width).
- Primary actions start at 36px on the web and 44px on touch layouts. Compact secondary touch actions keep at least 36px. A sticky action must leave the focused element visible. Test both Tab directions, pointer activation after keyboard input and a 320px viewport. See [WCAG focus visibility](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html).

Sizes below assume a 16px root. Use `--fill-on` for the task, `--juice-soft` for reading and `--juice-mute` for secondary details.

| Role | Web | Mobile | H5 | Weight | Purpose |
| --- | ---: | ---: | ---: | ---: | --- |
| page | 44 | 32 | 26 | 700 | Page title |
| value | 28 | 28 | 24 | 600 | Key number |
| title | 24 | 22 | 20 | 600 | Task title |
| heading | 18 | 18 | 18 | 600 | Section |
| body | 16 | 16 | 16 | 400 | Reading |
| item | 15 | 15 | 15 | 600 | Important row |
| label | 14 | 14 | 14 | 500 | Control |
| compact | 14 | 14 | 14 | 400 | Dense list |
| caption | 13 | 13 | 13 | 400 | Time or context |
| micro | 12 | 12 | 12 | 500 | Short supporting mark |
| code | 13 | 13 | 13 | 500 | Code or identifier |

Set `device="h5"` on `JuiceProvider` or `JProvider` for an embedded surface. Only the screen boundary should consume the safe-area insets. Leave a provider's device unset to inherit a parent or follow the viewport and primary pointer.

## Motion

Keep the trigger in place. A disclosure opens in 340ms and closes in 270ms. Use the shared `.j-reveal` and `.j-reveal-arrow` styles so the height, following row and arrow share the same progress, including when interrupted. Mark closed content inert and hidden from assistive technology. Move focus back to the trigger before closing from inside. See [RunTimeline](packages/juice/src/components-agent.tsx).

Update the semantic state immediately. Animate the visible transition without delaying a click, moving focus or replacing a button. Use `--juice-paint` for colors, border, outline and shadow, `--juice-feedback` for additional opacity or filter changes and `--juice-tap` for presses. Name the properties that move. A short tap can end between frames. Keep the visual contact for at least 104ms on a quick release. Cancel it immediately when a gesture is interrupted. Press-in takes 64ms. The paint and travel tokens use 180ms and 260ms respectively. Free movement uses the Bounce return curve on supporting browsers, with a 240ms fallback.

Choose motion by what the person is doing. Keep one owner for each animated property.

| Interaction | Visible behavior |
| --- | --- |
| Press or hover | Reserve the 64ms press curve for local compression. Use a quiet tint for flat rows. Keep the selected border visible throughout contact. |
| Persistent selection | Use `--juice-selection` for the surface and `--juice-state` for individual properties. Both use 260ms with a gentle start and no overshoot. Keep both targets mounted so a reversal starts at the current color or size. |
| Spatial selection | Move one indicator between stable targets in a sidebar, pagination or carousel. Preserve focus and retarget from the visible position on reversal. Independent toggles can change in place. |
| Theme changes | Keep text and its surface readable together. Use a tonal selection or reveal a complete palette as a layer when light and dark swap places. |
| Preview | Keep the current preview across gaps. Revert on group exit, blur or Escape. A commit cancels pending previews. |
| Direct manipulation | Follow the pointer without easing. Use `continuous` on `useScrubDrag` for free dividers, retaining discrete keys and sound. Reserve snapping for actual discrete values. |
| Reported progress | Move linearly toward the latest measurement. Finish and fade the bar on success. Never infer task completion from the fill. |
| Disclosure | Reserve border space across states. Clip the opening track and focus with `preventScroll` so the browser cannot shift the contents during expansion. |

For panels with different amounts of content, let the incoming panel set the height. Measure the inner content with `useContentHeight` and animate its unpadded wrapper. Exclude exiting controls from focus and assistive technology.

Verify quick reversals, keyboard and touch paths, and disabled motion in the [browser checks](apps/bench/scripts/check-interactions.mjs).

Press feedback has three distinct jobs.

1. Acknowledge a pointer, a key or an assistive click. Compress the content inside the original hit area. Keep color and inset contrast when reduced motion is active.
2. Show the result. A saved item gets a drawn check, a different label and a changed count. `aria-pressed` describes a persistent toggle. Loading retains focus, reserves the spinner’s space, and blocks an extra submission.
3. Keep recovery close. Show real progress, expose cancellation, and retain a draft on failure. Closing an action menu restores its trigger. Undo on an archived notification returns focus to the restored row.

| Spring | Stiffness | Damping | Mass | Use |
| --- | ---: | ---: | ---: | --- |
| `bouncy` | 280 | 20 | 0.9 | Bounce, free movement and expressive actions |
| `snappy` | 320 | 27 | 0.9 | Snap, small changes and press release |
| `fluid` | 190 | 25 | 1 | Glide, panels and changes in height |
| `tactile` | 260 | 25 | 0.95 | Selection and switches |
| `sheet` | 220 | 27 | 0.96 | Sheets and overlays |

For custom Motion use `resolveJuiceSpring('bouncy')`. For constrained travel pass `{ bounded: true }`. The [shared indicator](packages/juice/src/track.ts) measures buttons in local coordinates, clamps every frame and remeasures when a rail changes size. The switch thumb only travels along its own inline axis. A newly inserted error cannot push it outside the switch.

Honor system reduced motion and an inherited disabled animation policy. Keep the final state and visible focus. Keep sound opt-in.

## Agent behavior

Use matching visible and accessible names so people and role-based tools find the same action. See [WCAG Label in Name](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html) and [Playwright locators](https://playwright.dev/docs/locators).

Keep state serializable and expose only what the task needs. Validate payloads and return `false` for rejected operations. The shared bridge has two levels of feedback.

- `act(id, action, payload)` reports whether the handler accepted the request.
- `await run(id, { action, payload, matches })` executes once and compares the specified top-level fields to the committed state. Nested values and ordered arrays must match. It returns `verified`, `rejected`, `timeout`, `aborted` or `unmounted`. An exception from application code rejects the promise.

Use `subscribe(id, callback)` to watch state changes and call the returned cleanup function on exit. The default wait is three seconds. A timeout or cancellation only ends verification. Inspect the latest state before retrying a write. Keep real authorization outside the browser and keep approval actions disabled on the bridge for real operations.


## Interaction references

The implementation uses Juice artwork, tokens, components and state models. These public interactions informed the design and the checks for each control.

| Public example | Decision in Juice |
| --- | --- |
| [Rare UI notification bell](https://www.rareui.com/components/notificationbell) and [streaming response](https://www.rareui.com/components/streamingresponse) | A new arrival adds to the current swing. The count stays legible. New text extends the existing text node so a selection survives. |
| [beUI reactions](https://beui.dev/micro-interactions/reaction-picker), [wheel](https://beui.dev/components/motion/wheel-picker) and [Bloom menu](https://beui.dev/components/blocks/bloom-menu) | A reaction is reversible. The wheel previews motion and commits a valid step. The action menu keeps its anchor and follows the visible direction of the keys. |
| [Panelo UI analytics](https://www.paneloui.com/components/trends-chart) and [agent demo](https://www.paneloui.com/agent-demo) | A range changes the totals and the article list together. Each guided action checks the same snapshot the screen renders. |
| [affectUI checkpoints](https://www.affectui.com/components/agent-checkpoints) and [run controls](https://www.affectui.com/components/run-controls) | A retry stays with the failed work. Approving a draft, retrying a source and inspecting a tool result are independently focusable. |

The [weekly briefing](apps/bench/src/patterns/briefing-model.ts) is a local example of these choices. The calendar download follows [iCalendar event and alarm syntax](https://www.rfc-editor.org/rfc/rfc5545#section-3.6.6). The user decides whether to import it.
