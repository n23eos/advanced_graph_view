## What's new since 0.12.0

This release focuses on hover clarity, targeted navigation, smoother visuals, and better large-vault efficiency - keeping every feature introduced in 0.12.0.

### Directional hover spotlight and labels

- Hovering over a note now highlights outgoing and incoming links with distinct colors and smooth looping animations: outgoing links send luminous accent comets outward with an expanding target ripple, while incoming links show contracting cyan source rings, twin inward droplets, and a soft absorption pulse at the hovered note.
- Hover rings and glows now use anti-aliased radial-gradient sprites instead of heavy stroked circles, keeping dense graphs clean and delicate.
- Hovered and directly connected note titles appear immediately with high contrast while unrelated background labels softly dim.
- Animations respect the system reduced-motion setting and stop cleanly when paused or leaving the note.

### Navigation and camera feel

- Scrolling to zoom while hovering over a note now zooms toward that note in both 3D and 2D, keeping it anchored on screen and stopping safely before the 3D near plane so it never disappears.
- Camera resets, fit-all, node centering, and category zoom animate smoothly with cubic-out easing and cancel immediately on pointer or wheel input.

### Visuals and UI polish

- Added two new curated color schemes: **Aurora** (atmospheric glow) and **Ink** (crisp editorial palette), localized in all 12 supported languages.
- Interactive Legend rows now display right-aligned node counts; hover a category to highlight its nodes or click to zoom directly to them.
- Cluster bubbles use Chaikin-smoothed organic outlines with subtle borders.
- Tooltips now display a compact cluster badge and metric encoding chips.
- Floating panels, toolbar, timeline, menus, tooltips, and legend share unified frosted glassmorphic styling with slim sliders and thin scrollbars.

### Performance

- Replaced per-tick `Map` allocations in the cluster force with reusable typed arrays for dense group IDs.
- Added an extra-large 3D repulsion tier (20,000+ nodes) that accelerates early cooling steps while still tightening to the tuned final accuracy (`theta = 0.6`).
- Batched 7/30/90-day open-count lookups into a single pass during graph rebuilds.
- Skipped unnecessary sprite depth sorting in additive glow mode.

Requires Obsidian Desktop 1.13.0 or later.

[Full comparison with 0.12.0](https://github.com/n23eos/advanced_graph_view/compare/0.12.0...0.13.0)
