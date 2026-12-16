# Designing with Juice UI

A reader should know what changed, how to act and how to recover. Use one visible label for each action. Keep the same name in the accessibility tree and the same intent in the agent action.

## Visual language

The [live examples](https://juice.tokenroll.ai/#/docs/visual-language) share a simple hierarchy. One decision gets a large field of color. A number you need to compare can sit on a contrasting field. Everyday inputs, captions and secondary actions use quieter surfaces.

### Give each field a job

| Role | What the reader sees | How to adapt it |
| --- | --- | --- |
| Main decision | The full transfer amount and recipient on one brand-colored surface. The action stays at the bottom. | Pair `--juice-signal` and `--juice-on-signal`. Set `--juice-feature` and `--juice-on-feature` locally to give the panel its own colors. |
| Comparison | A large reading and a short trend on a dark field. An arrow and a number convey direction and size. | Use `--juice-contrast` with `--juice-on-contrast`. A positive change uses `--juice-positive` with `--juice-on-positive`. |
| Adjustment | The grip on the track identifies the current position. The scale keeps its endpoints. | Keep the measured edge and the reading aligned. Preserve the role of the marker after a color change. |
| Feedback | Each notice has one opaque face. The two rear layers reveal the stack without drawing a second edge across the front. | Use `--juice-notice`, `--juice-layer-1` and `--juice-layer-2`. Check the edge halfway through a swipe. |

Keep the two grip marks, progress blocks and small trend bars **vertical by default**. Set `--juice-slant: 14deg` on a local scope to give these marks a shared angle. Text, hit targets and the axes on measured charts stay upright. Use `--juice-progress-gap: 0px` for a continuous fill.

### Adapt the visual language

Open **Customize** in the live examples. Change the accent, reduce it to the main action, then try a different radius and angle. **Copy CSS** exports the selected settings for a `<section class="brand" data-juice-scope>` inside the theme provider. **Reset design** restores the appearance while keeping the task in progress. **Reset examples** starts the tasks over.

For runtime theming, pass the current mode with the brand color. In React, put the returned variables on a scoped element inside `JuiceProvider`. A Vue app can import the same helper from `@tokenroll/juice-vue` and bind it with `:style`.

```tsx
import { createJuiceAccent, StateButton } from '@tokenroll/juice';

export function Transfer({ mode }: { mode: 'light' | 'dark' }) {
  return (
    <section data-juice-scope="" style={createJuiceAccent('#1857c2', mode)}>
      <StateButton amount={1280} recipient="studio@kestrel.app" />
    </section>
  );
}
```

The helper accepts opaque `#RGB` or `#RRGGBB` colors. `--juice-signal` keeps the original color. Its foreground and the inverse action use `--juice-on-signal` and `--juice-on-action`. The control pair, text ink, tint and measured fill are calculated for the chosen mode. A very light brand can stay light on the full card while a darker shade marks a value on a pale track. If you change the background tokens, recheck the resulting pairs on your surfaces.

To reserve color for the action, use a neutral card. The button keeps its native hit area, focus and confirmation sequence.

```css
.checkout[data-juice-scope] {
  --juice-feature: var(--juice-card);
  --juice-on-feature: var(--juice-ink);
  --juice-feature-action: var(--juice-control-active);
  --juice-feature-action-ink: var(--juice-on-control-active);
  --juice-r-outer: 16px;
}
```

### Extend a control

Scope each `[data-part]` selector to the component you own. Style its visible parts without changing the element that receives input.

| Control | Parts or values |
| --- | --- |
| State Button | `title`, `amount`, `recipient`, `action`, `label`, `cancel` during review |
| Rolling Number | `prefix`, `decimal`, `fraction`, `suffix` where present in a standard reading |
| Button, Switch, Segmented Control | Button `content`, switch `thumb`, segmented `indicator`, `option` and `label` |
| Progress | `track` and `fill`. The track supplies `--juice-position` as a percentage for a known value. For unknown progress use the indeterminate state. |
| Slider / JSlider | `track`, `rail`, `fill`, `thumb`, `grip`, `ticks`, `value`, `unit` and `limits`. Use the track's `--juice-position` in CSS to follow the moving thumb between steps. Read the selected step from `aria-valuenow`. |
| NumberField / JNumberField | `label`, `stepper`, `decrease`, `value` and `increase`. Keep the visible label and the two native buttons. |
| ToastStack / JToastStack | The toolbar and notices share a 25rem width, capped by the container. Rows start at 76px and grow with the message. Set `--juice-toast-width` and `--juice-toast-min-height` independently. At 19rem and below, the action moves under the text. |

For custom drawing, subscribe to the button that receives the press. Call the returned function on cleanup. The [soft silicone experiment](apps/bench/experiments/soft/README.md) demonstrates a separate renderer. Its canvas and styles load only in that experiment.

```ts
import { observeJuiceContact } from '@tokenroll/juice/core';

const stop = observeJuiceContact(button, ({ phase, x, y, pressure }) => {
  if (phase === 'end' || phase === 'cancel') release();
  else draw(x, y, pressure);
});
// When the view unmounts
stop();
```

An accepted contact emits `start`, optional `move` samples and one `end` or `cancel`. Coordinates are physical fractions from the top left. Keyboard and virtual activation start in the center. A release follows the same minimum display time as the pressed style. A canceled contact can end sooner. The observer leaves focus, pointer capture, clicks and submission to the control. Commit work through the actual action callback. Respect reduced motion and forced colors when adding a renderer.

### Homepage art direction

Reserve [screen printing](design/homepage/README.md) for the Juice UI homepage. The halftone orange follows the selected spring. A coastal illustration frames Juice Mail. Both stay outside the controls and share their motion settings. Keep shared components, documentation samples and installable themes free of those assets. People adopting Juice should be able to apply their own brand with color, type and shape alone.

### Build the site with Juice

Use `AppShell scrollMode="document"` and `AppHeader` for the catalog. Use a quiet `Link` for navigation, a conventional inline `Link` in text, and `Button` for an action. Use `Sheet` for the search and source panels. Close a panel in place to return focus to its trigger. After a route change, focus the destination. Keep document structure, headings, graphics, and form semantics in HTML.

The [site control test](apps/bench/test/site-controls.test.ts) checks React markup and Vue templates for raw controls. Put a missing reusable behavior in the package before using it on the website. Keep illustration and page-specific layout in the website.

### Keep the reading intact

Give a monetary amount the full row below its title. Fit the currency sign and all decimal places before increasing the type size. The feature adds emphasis to the device's value role. Use `--juice-feature-value-size: 1em` to return to the standard size. Reserve room for the confirmation icon and the longest status. Keep a unit on the baseline when the number of digits changes.

The State Button keeps its action in place through review. A mouse double click or a burst of taps within the 200 ms label change stays in review. An independent activation confirms. Keyboard and assistive activation do not wait for a timer. Escape also cancels a held Space before release. During slide confirmation, leaving the rail vertically, scrolling it out of position, moving focus or resizing the window disarms the gesture.

Test both themes, an alternative accent, long identifiers, 200% text and an interrupted gesture. Switch palettes while pressing a key. Its label must stay legible through the change. React and Vue providers commit new paint colors together. After changing a custom palette at runtime, call `syncJuicePalette(element)` on that subtree so its ink and face change together. Import the helper from `@tokenroll/juice/core` or `@tokenroll/juice-vue`.

## The Juice interaction contract

**Respond at the point of action. Keep the object in place. Make the next step clear.**

Try [State Button with a delayed reply](https://juice.tokenroll.ai/#/docs/provider-optional). Choose **Wait**, press the button twice and turn off motion. You should still know who will receive the transfer, how much it is for, whether you can press again and what has been confirmed. Choose **Failure**. You get the same details back for review. Nothing in that sequence depends on seeing an animation.

### Specify a component before choosing its spring

For a new component or a review, fill in the last column for one real task. Start with a static rendering of each reachable state.

| Decision | What to specify | State Button |
| --- | --- | --- |
| Intent | Object, verb, consequence and how to back out | Review a transfer. Confirm the displayed amount or cancel. |
| Anchor | What stays visible, mounted and under the pointer | Amount, recipient, primary hit area and focus ring stay put. Cancel occupies the status corner. |
| Contact | What moves on down, release, interruption and key repeat | Compress the contents. Dragging out cancels contact. Holding Enter cannot authorize a second step. |
| Commitment | Which event changes the value and who owns the answer | First activation asks for review. The second requests pending. A controlled caller reports the outcome. |
| Evidence | One current label, a non-color cue, accessible state and optional sound | The amount is in the confirmation label. Pending keeps focus and blocks presses. A check appears only on settlement. |
| Recovery | Cancel before commitment, handle known failure and uncertainty separately | Escape returns to the trigger. A rejection permits review. An unknown result stays pending until reconciled. |
| Continuity | What survives fast reversal, lost focus, reduced motion, long copy and a narrow viewport | No duplicate label during a swap. Keep the task clock running even when springs stop. |

### Choose how to present information

Start with the decision the reader needs to make. In the [token guide](https://juice.tokenroll.ai/#/docs/theming-tokens), set Memory to 2048 MB and drag to 2304 MB. The same number, 2048, has changed jobs. It was the value to read. Now it is the starting position to compare against. Give the new value the large digits and leave a quiet diamond at the old position. A second large number would make the reader decide which one is current.

Choose a `content/` role for each piece of information. The role supplies type and ink. The component controls placement, persistence and behavior.

| Role | Reader’s question | Presentation and lifetime |
| --- | --- | --- |
| `subject` | What am I changing? | Name the setting or step. Keep it visible as its value changes. Preserve the document heading hierarchy. |
| `value` | What is the answer now? | Give the decision one leading value. Align changing digits. Keep the amount visible through a confirmation. |
| `unit` | How do I interpret the value? | Keep the unit on the same baseline, smaller and steady. Include it in the accessible value. |
| `reference` | Compared to what? | Align limits and previous values to the scale they explain. Keep bounds, retire the drag origin on release. |
| `hint` | How can I adjust it? | Put a short rule beside its control before input. Associate it with the field. Keep essential instructions available on touch. |
| `identifier` | Which exact address or record? | Preserve spelling, punctuation and significant digits. Let long addresses wrap. Keep the full identifier available before commitment. |
| `body` | What does this mean? | Use readable sentences that reflow. Keep the conclusion visible and disclose longer evidence in place. |
| `metadata` | When, from whom or how many? | Keep context beside its subject. Move it to the next line before squeezing the subject or hiding an action. |
| `status` | What has happened? | State the current outcome in words. Keep progress local. Announce meaningful changes once, never each frame of a drag. |
| `action` | What can I do next? | Use a verb and its consequence. Keep the target still when the label changes. Match its foreground to its surface. |

**When information competes.** Preserve the subject, any fact needed to make a safe choice and the next action. A blocking error takes priority over a routine hint. Keep the entered value, explain the fix next to the problem and retain a path to retry. Time and counts can wrap or move into details. A count becomes the leading value if the task changes from reading a thread to checking its reply total.

**When information is missing.** A measured zero displays as zero. An empty collection explains what can be added. An unknown value needs an explicit unavailable state. Reserve the space for a pending answer. If an earlier answer remains visible, identify it as the last known value. Only a confirmed result can claim success.

**Separate role from state.** The unit stays a unit when the slider gains focus. Only the current value takes the active ink. During a transfer, the amount and recipient stay readable. “Sending” describes status, “Confirm $320.00” asks for a decision, and “Review transfer” offers recovery. Keep their meanings clear with motion off and without relying on color.

See the [content token bindings](design/README.md#content-roles) for CSS, Pen and custom surfaces.

### Keep nested corners continuous

Use the same curve for a control, its clipping layer and its moving selection. The segmented control keeps a 3px gap around a 10px face, so its outer design radius is 13px. On browsers with continuous corners, Juice uses `--juice-corner-shape: superellipse(1.4)` and multiplies both radii by `--juice-corner-scale` (1.34). The longer curve eases into the straight edge. Padding, focus offsets and hit targets stay unchanged.

For a custom rectangular surface, pair `corner-shape: var(--juice-corner-shape)` with `border-radius: calc(var(--juice-r-inner-card) * var(--juice-corner-scale))`. To keep circular arcs, set the two properties to `round` and `1` on the Juice root. These are also the fallback values. Preserve circles and full capsules on avatars, switch handles, progress bars and status dots.

### Give each movement a job

Use the smallest feedback that makes a change legible. Reserve the strongest contrast for the next decision. A quiet row can acknowledge a press with an inset tint. A compact button can yield under the finger. A number can roll when its value changes. A paragraph should stay still while someone reads it.

| When | What moves | What stays true |
| --- | --- | --- |
| Touch or activate | A label compresses to 96.5% over 64ms. Very short taps remain visible for 104ms. | The browser owns activation. A tap never delays a click or extends a hold. |
| Release | Unconstrained content springs home. The default return takes 396ms with a small overshoot. | The hit box stays fixed. A new press can interrupt the return. |
| Choose | One indicator travels between related choices. Independent toggles change locally. | Selection is immediately readable. A rail bounds every frame, even on reversal. |
| Replace or reveal | A new label arrives over 200ms. A disclosure moves its arrow, panel and following rows together. | Only the current action is operable and named. Preserve the reading position. |
| Drag or wait | A handle follows the pointer. A known fill follows measurements. Unknown work has no numeric value. | Crossing a threshold signals readiness. Release commits. Even a full bar can still be pending. |
| Finish | Show the resulting value, check or correction where the work started. | Keep a way to recover. Sound is optional. A transient toast alone cannot explain a failed write. |

### Reference interaction — stepping through values

Try the [memory slider](https://juice.tokenroll.ai/#/components/range-number-kit) in [React](packages/juice/src/slider.tsx) and [Vue](packages/vue/src/slider.ts) at 2048 MB. Drag slowly to 2304 MB, reverse before settling, then cross the whole scale quickly.

- **Set the hierarchy.** Pair the step size with the label and align the unit to the reading. Keep the thumb visible at the minimum, where no fill remains. Reserve the strongest color for the active length. Test this with the secondary controls turned on in both themes.
- **Follow the hand.** The thumb, fill and nearby marks share a continuous position. Re-grabbing during travel starts at the visible handle. Clicking empty track goes to the nearest stop. Tapping the ruler can select even the first mark beside the thumb.
- **Keep the reading steady.** While dragging, allow a margin of 10% of one step on either side of its midpoint, capped at 1.25 px per side. Tiny reversals inside that margin keep the last reading. The label, accessibility value and callback agree on the current step. Escape restores the starting value.
- **Show real stops.** On a dense scale, draw fewer marks and place each on a selectable value. Include both endpoints. With a step of 0.3 from zero to one, a single decrement from 1 returns to 0.9.
- **Separate preview and save.** Change the preview as steps are crossed. Save once on release if the value changed, or once per effective keyboard step. A canceled drag restores the starting value without saving.
- **Keep the number readable.** In either renderer, `motion="step"` shows the complete new reading at full contrast on the first frame. A deliberate step settles by less than one pixel on one baseline. Changes within 110 ms of each other update in place. Keep the unit still. Check 9 → 10, crossing zero and quick reversals. Preserve the precision of the scale, including fractional steps and a shorter final interval.
- **Keep one handle on the rail.** As the handle moves away, mark the starting tick with a small neutral diamond. Its shape distinguishes it from the regular long ticks. Scale the marker back into the ruler as the handle returns. Reserve the accent color for the current position.
- **Let go quietly.** Settle onto the displayed mark. Fade the starting tick back into the ruler on release or at either endpoint. Check a quick second drag while the first mark is still fading.

### Review the implementation

- **Keep** an existing behavior when it already communicates the decision. Button separates contact from a saved value. SegmentedControl keeps one indicator. HoldToConfirm separates readiness from release. Use these as references.
- **Refactor** shared decisions when renderers disagree. [Feedback](packages/juice/src/feedback.ts) owns transfer transitions and progress interpretation. [Press](packages/juice/src/press.ts) handles physical and virtual contact. [Track](packages/juice/src/track.ts) measures movement. Adapters render the state, own focus and clean up on unmount.
- **Replace** a transition when it misrepresents the task. State Button keeps one native button and swaps its contents. SlideConfirm exposes readiness and disarms on Escape. An indeterminate ProgressButton retains a striped track when animation stops.

For a controlled State Button, set `stage` to `pending` when handling that request from `onStageChange` or `update:stage`. Report `success` or `error` from the operation. The uncontrolled example alone simulates a successful reply after 650ms. Changing the ID, amount or recipient clears its previous review and simulated reply. Keep a distinct operation ID for each real write, authorize it on the server and keep simulation controls out of production.

**Acceptance test.** Try a short tap, a held key, a release outside, a quick reversal and a second activation during a wait. Fail the task, correct it and retry. Check the visible label, accessibility tree, focus and agent snapshot at the transition, then at rest. Repeat with motion off and sound muted, on a narrow touch screen and in both themes. Run `pnpm build`, `pnpm test` and `pnpm check:interactions` for the shared checks.

## Basic elements

Choose each element by the decision it owns. In the [basic elements guide](https://juice.tokenroll.ai/#/docs/elements), start a simulated photo export, pause at a known count and try a failure. Check the same count after switching tabs. The example owns the job, each primitive only presents its part.

| Intent | React / Vue | Behavior to preserve |
| --- | --- | --- |
| Request work | Button / JButton | Keep the target, name and focus in place. Pass a loading boolean from the first render. Replace a leading or trailing icon in its own slot and block repeat requests. |
| Toggle a compact action | IconButton / JIconButton | Supply a stable accessible name. Use a pressed state for a saved choice and change the icon as well as its color. |
| Report work | Progress / JProgress | Pass `null` for unknown work and zero for measured zero. Ease single jumps. Keep repeated small updates moving evenly. For unknown work, keep the stripes still and move a soft highlight only when motion is enabled. Pause or fail at the last measurement. At 100%, pass `status="active"` through verification and clear the status after confirmation. |
| Show a changing quantity | RollingNumber / JRollingNumber | Use `motion="roll"` for occasional changes and `motion="step"` for frequent readings. For unsigned values, `reserveDigits={4}` leaves room for 1,000 including its separator. Keep the unit steady. Roll a carry, sign or separator change as a complete reading. Verify 1,000 → 999 never shows 000. |
| Adjust a quantity | Slider and NumberField / JSlider and JNumberField | Pair a visible unit with the reading. Use `onChange` or `v-model` for preview and `onValueCommit` or `@commit` to save the slider. Keep the stepper's targets fixed when a digit changes. |
| Describe an outcome | Badge / JBadge | Use words for state and a separate verb for the next action. Announce milestones once through a status region. |
| Make an immediate choice | Switch / JSwitch | Reflect the setting immediately. The interrupt switch in the example turns off after firing once. |
| Include an option | Checkbox / JCheckbox | Keep the label clickable. Distinguish an unsubmitted choice from the applied result. |
| Edit a value | TextField / JTextField | Keep the label, describe the fix near the field and return focus to invalid input. Preserve other fields. Keep suffixes aligned when the clear action hides and reserve a line for a short correction when space allows. |
| Select a mode or view | SegmentedControl and Tabs / JSegmentedControl and JTabs | A mode changes how the same item behaves. Tabs switch panels. Retain relevant state across both. |

A progress bar measures a task with an end. A meter describes a quantity within a range, such as storage in use. A slider lets the reader change a value. Similar geometry should preserve those differences in interaction and accessibility.

### Give a composed control a recognizable shape

Let the main interaction decide where to add character. Keep the rest of the surface quiet enough to read. Resting artwork should have a useful second state and the control should still work with motion disabled.

- In [File Upload](https://juice.tokenroll.ai/#/components/file-dropzone), the folder opens over a fixed drop area. Each file keeps its own progress and removal action. The example simulates transfers locally.
- In [Rating](https://juice.tokenroll.ai/#/components/rating-card), hover changes the expression and caption. Committing a score adds one local review. A correction moves that vote between rows. Clearing it restores the original distribution.
- In [Build monitor](https://juice.tokenroll.ai/#/components/meter-progress-kit), the dial reports CPU load and a straight bar reports work. Each has its own accessible role. A high CPU reading and a nearly complete build have different meanings.
- In [Workspace setup](https://juice.tokenroll.ai/#/components/step-wizard), the same three milestones remain visible while the fields change. Keep names and addresses intact through validation, review and editing.

Use citrus for an active decision, a current point or a small illustration tied to the task. Keep status colors paired with words or symbols. When a metric becomes interactive, give its selected state a shape cue as well as a change in color.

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
| `--juice-bg` | `#fbfaf6` | `#151514` |
| `--juice-canvas` | `#f0efe9` | `#10100f` |
| `--juice-card` | `#fffefa` | `#222220` |
| `--juice-raised` | `#ffffff` | `#444440` |
| `--juice-ink` | `#191915` | `#faf9f1` |
| `--juice-signal` | `#ff792e` | `#ff873d` |
| `--juice-on-signal` | `#191812` | `#191812` |
| `--juice-signal-ink` | `#a73600` | `#ffa465` |
| `--juice-well` | `#f0f0ea` | `#343431` |
| `--juice-channel` | `#dedfd8` | `#464640` |

Use `--fill-on` and `--fill-slab` for local text and backgrounds. Secondary text and subtle fills mix those surfaces in OKLab. Pair the optional `--juice-measure` with the channel for marked progress and sliders. Keep the selected state identifiable by shape, position or a check mark as well as color.

Pair `--juice-control-active` with `--juice-on-control-active` on compact solid selections. A segmented control uses a neutral face, the exterior `--juice-shadow-selected` and a short accent mark. On a long row or card, use a tinted background with an accent border or check mark to keep the content easy to read.

### Type, geometry and scroll

- Use `--juice-font-ui` for interface copy and `--juice-font-mono` for code. Import the optional `fonts.css` for the bundled variable fonts. Preserve system fallbacks for CJK. Use tabular numerals for changing numbers and columns.
- Use `font: var(--juice-type-body)` and `letter-spacing: var(--juice-tracking-body)` together. Choose the corresponding suffix from the table below. Let text grow. Keep long code horizontally scrollable inside its own region.
- A 20px radius enclosing a 6px gap gives a 14px inner corner. The smaller surface, control and compact radii are 12, 11 and 9px. Share these tokens for focus, hover and loading states.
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
