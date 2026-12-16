# Soft silicone

An opt-in experiment on the live React `VisualBoard`. Only this standalone entry imports the material and its styles. Neither the regular site nor the Juice packages load the renderer.

From the repository root, run `pnpm --filter @tokenroll/juice-site dev` and open `/experiments/soft/index.html` on the local Vite server. Append `?dark` for a dark start.

Hold the transfer button and slide across it. Move outside to cancel, or release inside to enter review. Try the dimpled area beside the amount, the memory slider and the switch. Change the accent or switch to **Color blocks** without losing the current values. **Reset examples** restores the samples and accent.

## How it works

- `main.tsx` keeps one board mounted across theme and material changes.
- `silicone.ts` subscribes to accepted button contacts through `observeJuiceContact` from `@tokenroll/juice/core`. It observes slider state and handles only plain card surfaces directly. Disposing the adapter removes subscriptions, observers and canvases.
- `surface.ts` shades the mould and simulates local compression. Tune the pigments, grain and edge sizes in `style.css`.

The CPU renderer caps backing resolution at 2× and roughly 200,000 pixels per surface. It caches the resting image, redraws only the contact region and stops scheduling frames at rest. Large grids and frequent resizing cost more memory and CPU. Reduced motion, forced colors and unavailable canvas access use color blocks.
