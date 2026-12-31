# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.13.0] - 2026-12-31

### Added

- Directional hover choreography with distinct looping animations: outgoing links emit luminous accent comets with expanding target ripples, while incoming links show contracting cyan source rings, twin inward droplets, and a soft center absorption pulse.
- Hovered-note-targeted zooming in both 3D (`Camera3D.flyToward`) and 2D (`Viewport`), keeping the hovered note pinned at its screen position and stopping safely before the near plane in 3D.
- Smooth cubic-out camera transitions for `resetCamera`, `fitAll`, `centerOnNode`, and `zoomToNodes` (respecting reduced motion and cancelling immediately on user input).
- Interactive Legend category rows with right-aligned `tabular-nums` counts: hover a category to softly highlight matching nodes, or click to zoom to them.
- Two new curated color schemes, `aurora` (glow palette) and `ink` (editorial palette), translated across all 12 supported locales.
- Compact cluster badge and metric encoding chips in node hover tooltips.

### Changed

- Refined hover node highlights with anti-aliased radial-gradient sprites instead of heavy stroked rings, paired with gossamer thin directional hover edges and delicate arrowheads.
- Prioritized hovered and direct neighbor labels immediately during hover (bypassing deferred creation budgets) with crisp contrast while softly dimming unrelated background labels.
- Smoothed cluster bubble hulls using Chaikin corner-cutting with subtle borders.
- Unified floating UI panels, legend, timeline, toolbar, tooltips, and menus with frosted glassmorphic styling, slim custom range sliders, and thin scrollbars.
- Replaced per-tick `Map` allocations in `createClusterForce()` with reusable typed arrays for dense group IDs.
- Added an extra-large 3D repulsion tier (20,000+ nodes) that relaxes early Barnes-Hut accuracy while still settling to the tuned `SETTLED_THETA = 0.6`.
- Batched note usage counting into a single pass (`countRecentOpensBatch`) during graph rebuilds.
- Disabled `nodeLayer.sortableChildren` in additive `glow` mode since additive blending is order-independent.

## [0.12.0] - 2026-11-21

First stable update since 0.10.1. Highlights include neighborhood highlighting, curved links, sharper labels, a fullscreen graph tour, frontmatter filters and colors, optional attachment and unresolved nodes, and restored per-tab cameras and queries. Large 3D graphs use cheaper early layout steps and share vertices when drawing links. The release also includes the persistence, export, multi-window and idle-rendering fixes listed below.

[Read the full release notes](https://github.com/n23eos/advanced_graph_view/releases/tag/0.12.0).

## [0.12.0-beta.4] - 2026-11-21

- Hover over a note to see a ring around it, smaller markers on its direct neighbors, and brighter lines connecting them. The rest of the graph fades back until the pointer moves away.
- Galaxy nodes keep a round glow at every size. This removes the cross-shaped rays visible on dense graphs.
- Start the fullscreen screensaver from the mode controls to follow the camera between notes and watch their connections light up.
- Curved links have clearer contrast across zoom levels. The settings panel is more compact, and a spatial graph icon opens the view from the ribbon.

## [0.12.0-beta.3] - 2026-11-20

### Added

- New graph styling with thinner curved links, distinct node materials and glow for color schemes, and optional folder colors and labels.
- Brief pulses travel along the active node's links on hover or drag. The animation respects the system's reduced-motion setting.

### Changed

- New graph tabs use the updated styling. Existing tabs restore their saved appearance, and presets keep their settings.
- Directly linked nodes follow short drags sooner using the graph's existing physics. This replaces the separate trailing motion introduced in beta.2.
- The settings panel shows controls relevant to the active 2D or 3D mode. Layout rules are next to Color scheme in Expert mode.

### Fixed

- Labels stay sharp on high-DPI screens at Standard render quality and remain included in PNG exports.
- In 3D, the label visibility threshold uses projected node size. In 2D, it uses zoom.

## [0.12.0-beta.2] - 2026-11-15

### Changed

- Dragging a node now carries its neighbourhood with it as if through water: linked notes up to three links out drift after it, each ring trailing the one before, with no snapping and no bounce. The motion follows the clock rather than the physics tick, so it is the same in every preset and at any vault size.
- A dropped node stays put and its neighbours keep drifting for a few seconds until they have gathered around it. The layout then stops there: nothing is reeled back afterwards.
- On vaults where a physics tick is slower than a display frame, a drag and the drift after it animate at display rate on the tow alone; the full simulation resumes once the neighbourhood has come to rest.
- The hovered node swells and shrinks smoothly instead of snapping between sizes.

### Added

- The hovered (or dragged) node's links light up in the accent color, fading in and out. Skipped for nodes with more than 600 links and when links are hidden.

### Fixed

- The bottom-right widget is lifted clear of Obsidian's floating status bar instead of hiding its last row underneath it.

## [0.12.0-beta.1] - 2026-11-14

- Publish the hardening and optional graph features below as a beta for testing. Native acceptance remains incomplete.

## 0.12.0 development candidate - 2026-11-14

### Added

- Optional all-attachment and missing-link-target nodes, disabled by default.
- Shared graph scope across main graph, local graph and Insights, with scope-aware Changes history.
- Safe missing-target navigation and full-path attachment exports, without creating files automatically.

### Fixed

- Preserve the legacy default graph while using actual attachment timestamps and folder facts.
- Keep synthetic node identities out of vault operations and exported paths.

## [0.11.2] - 2026-11-14

### Added

- Filter nodes by frontmatter with prop:key=value, including lists, negation and quoted values.
- Color nodes by scalar frontmatter properties in simple and expert panels.
- Refresh property values and choices without restarting graph layout.

## [0.11.1] - 2026-11-14

### Added

- Request Obsidian note previews with Cmd/Ctrl over graph nodes, preserving the existing tooltip.
- Resolve stationary hover targets after graph movement and clean previews on hide, gestures and close.

## [0.11.0] - 2026-11-14

### Added

- Restore each graph tab's camera and committed query through Obsidian workspace state.
- Preserve restored framing across layout startup, internal reopening and hidden-pane resize.

## [0.11.0-beta.1] - 2026-11-14

### Changed

- Move graph export, menus, note navigation, presets, Changes, tooltip and Explore actions into dedicated controllers with live dependencies.
- Preserve existing behavior, settings, command IDs and data formats throughout the extraction.

## [0.10.4] - 2026-11-14

### Changed

- Seed new notes near already positioned neighbors while preserving the first-start layout.
- Respect reduced motion for camera flights, trail replay and interface transitions.
- Add the existing Ko-fi support link to the plugin manifest.
- Remove all lint warnings from source and test helpers.

### Fixed

- Bind rendering, interaction, timers and theme colors to each graph pane's owning window.
- Recreate main and local graphs safely when panes move between windows.
- Cancel queued reopening after a pane closes and finish cleanup even when persistence fails.
- Ignore obsolete preview and animation callbacks after reopening.

## [0.10.3] - 2026-11-14

### Changed

- Debounce panel settings writes while keeping in-memory changes immediate; flush pending writes on graph close and app quit.
- Recompute encoding, overlays, bubbles and timeline state only when their panel inputs change.
- Pause drawing in hidden graph panes and render settled scenes on demand with a 500 ms safety frame.
- Load snapshot history only when it is needed, preserving existing history before capture.
- Add optional high-resolution rendering, capped at 2x. Standard 1x remains the default.

### Fixed

- Release per-opening listeners when reloading main and local graphs.
- Reload all loaded graph views sequentially after settings replacement.
- Drain pending writes after an active write fails.
- Preserve visible nodes when exporting PNG from a hidden graph tab.

## [0.10.2] - 2026-11-14

### Fixed

- Apply legacy physics defaults only once, preserving later user adjustments and imported profile versions.
- Ignore deferred graph tabs until their views are loaded, and hide graph export commands when no loaded view is available.
- Queue vault changes received during graph rebuilding instead of dropping them.
- Refresh tags, timestamps, sizes and usage facts when graph topology stays unchanged, preserving calculated metrics.
- Preserve coordinates and pins across note renames, including chained renames and shutdown before rebuilding.
- Flush usage and valid layout positions on application quit, wait for pending writes and prevent older writes from overwriting newer state.
- Avoid saving zero-filled renderer buffers before the first layout update.
- Strip Windows-style frontmatter from note previews.

## [0.10.1] - 2026-10-20

### Changed

- Floating panels reserve space for wrapped search filters, navigation and the timeline.
- Search and playback use consistent theme-aware icons; idle search no longer reserves an empty status row.
- The settings panel can be collapsed from the keyboard and exposes its expanded state.

### Fixed

- Keep the timeline's selected month and active filter synchronized when dates change or playback restarts.
- Stop timeline playback when its data changes, and disable playback for empty or single-month ranges.
- Skip malformed or overflowing saved coordinates while preserving valid positions and compatible legacy data.
- Recover from worker creation and message failures with cleanup and the existing restart action.
- Ignore outdated Changes results after switching periods, rebuilding or closing the graph.
- Release the graph rebuild lock after a failure and ignore pending position loads after closure.
- Show a recoverable startup error when WebGL is unavailable instead of falling back to an incompatible renderer.
- Handle empty-vault metrics without running PageRank on an empty graph.
- Make the empty search result's reset button clickable and keep its message above floating controls.
- Avoid a false graphics-context warning when closing or rebuilding the graph.
- Keep shared Pixi text resources alive when closing one of multiple graph views.
- Preserve the shared edge texture and release each edge mesh's own GPU buffers exactly once.
- Bound PNG export to the visible viewport instead of allocating an image for distant offscreen nodes.

## [0.10.0] - 2026-10-02

### Added

- Choose an Explore note by searching its name or path in a native picker, or by clicking a visible graph node.
- Keep Explore navigation and the note picker available after letting go of the current center.

### Changed

- Skip collision-tree work when collision spacing is off, preserving force order and positive-radius behavior.
- Keep layout benchmark samples active at a fixed temperature and verify that each sample emits a tick.
- Restore the standalone browser benchmark's Obsidian DOM helpers.

### Fixed

- Keep Explore history aligned with the camera when filters hide previous destinations.
- Rebuild the graph when links or weights change even if node and edge counts stay the same.
- Refresh committed content filters after vault changes and clear indexing status when obsolete scans finish.
- Ignore obsolete metric results when a newer graph is waiting for computation.
- Keep disabled physics frozen when grouping or reheat commands arrive.

## [0.9.0] — 2026-09-09

Stable release of the filtering, readability and performance improvements
introduced in 0.9.0-beta.1, with two additional filter-menu fixes.

### Added

- Visible, individually removable graph constraints and a Show all action for empty filtered views.
- Searchable tag/folder menus with keyboard navigation and focus restoration.
- Independent Flat, Glow and Ring node styles, preserving legacy appearances.
- Size and color metric explanations in hover details.

### Changed

- Ordinary labels avoid overlap while selected, hovered and route labels retain priority.
- Node motion is smoothed between layout updates.
- Search updates are coalesced per frame; Focus adjacency and distances are cached.
- Reset clears temporary timeline and Changes state while preserving appearance and explicit pins.

### Fixed

- Hidden filter rows now stay visually hidden despite their flex layout.
- Pending filter updates no longer steal focus from checkboxes; rebuilding menus cancels stale updates.
- Highlight counts exclude hidden nodes, shortcuts respect the active graph, and stale content scans are discarded.

## [0.9.0-beta.1] — 2026-09-07

Pre-release focused on clearer filtering, graph readability and smoother
interaction in large vaults.

### Added

- Active tag, folder, timeline, cluster and hidden-node constraints now appear
  beside search results. Each can be removed independently, and an empty
  filtered graph offers a single **Show all** recovery action.
- Tag and folder menus have instant search, preserve selected values while
  filtering, restore focus on Escape and expose their state to assistive
  technology.
- Expert appearance settings now offer independent Flat, Glow and Ring node
  styles. Existing settings and bundled presets retain their previous look.
- Hover details explain the active size and color metrics.

### Changed

- Ordinary graph labels avoid overlapping in screen space while selected,
  hovered and route labels keep priority.
- Rapid search input is coalesced to one visual update per frame. Focus
  adjacency and distance calculations are cached until the graph changes.
- Temporary-view reset now also clears timeline and Changes constraints while
  preserving appearance, saved presets and explicit pins.

### Fixed

- Highlight counts exclude nodes hidden by other active constraints.
- Graph keyboard shortcuts only run in the active Advanced Graph View.
- Stale content-search scans can no longer update a rebuilt or closed view.

## [0.8.0-beta.3] — 2026-08-17

Pre-release: a readability fix for the breadcrumb trail.

### Fixed

- **Breadcrumb names read from their start.** Buttons center their text, so
  a clipped long note name used to show its middle. Crumbs are now
  left-aligned with a trailing ellipsis, and every crumb carries its full
  note name as the hover tooltip.

## [0.8.0-beta.2] — 2026-08-17

Pre-release: stage C of the UI polish spec — the vault's change history —
plus layout fixes from beta.1 feedback.

### Added

- **"What changed?" panel** (overflow menu or the command palette): pick
  7 or 30 days and browse six categories — new notes, edited notes, added
  links, removed links, growing hubs, cooling clusters. A note row opens
  the note, a link row focuses both ends and lights the edge up, a cluster
  zooms to its members; the selected category highlights on the graph and
  survives closing the panel until an explicit reset.
- **Topology history behind it**: a snapshot of paths, links, PageRank and
  clusters is captured after a successful metrics run, at most once per
  day. Retention keeps roughly two months of weekly plus half a year of
  monthly snapshots under a 64 MB cap; a corrupt history file is set
  aside, never deleted, and the panel degrades gracefully while history
  accumulates. Graphs over 10 000 notes diff in a worker. "Reset all
  plugin data" clears the history; "reset settings" keeps it.
- **Tasks… in the simple panel** — the same canned use cases as the
  search-bar control, now also where a newcomer looks first.

### Fixed

- **Top controls no longer overlap.** Search and filters own the full top
  row (the focus/explore bar wraps under it), and the cursor toolbar
  docked bottom-left, mirroring the camera widget — no more collisions at
  any pane width.

## [0.8.0-beta.1] — 2026-08-17

Pre-release: the UX polish milestone (stages A and B of the UI polish spec).
Settings from older versions migrate automatically on the first load.

### Added

- **Tasks… menu** next to the search bar: six canned jobs — explore a topic,
  find forgotten important notes, clean up orphans, find broken links, see
  recent activity, understand the vault structure. Each is also a command,
  so any of them can get a hotkey. Diagnostic tasks clear the active hard
  filter and offer Undo in the notice.
- **Visible search states.** Typing highlights matches and shows
  "Highlighted: N"; Enter turns the query into a hard filter with
  "Shown: N of M" and a removable chip. A hint explains Enter until the
  first use, `content:` searches say "Indexing…" instead of a premature
  zero, and a broken query reports the offending operator instead of
  silently becoming the filter. Escape first closes suggestions, then clears.
- **Tool status line** under the toolbar: what a click will do right now,
  including which of the two Path picks is expected, plus Follow / Side pane
  badges. Screen-reader friendly (`aria-live`).
- **Breadcrumb history in Focus and Explore.** Backspace, the Back button
  and breadcrumb clicks walk one shared trail (up to 50 steps); narrow panes
  collapse the middle into an ellipsis; deleted notes show up disabled and
  can be removed from the trail.
- **Topic map export.** Turn the current Focus neighborhood, Explore
  surroundings, lasso selection or a single visible cluster into a Markdown
  note: overview, central notes, BFS levels with link directions, links
  inside the map. Name conflicts offer Overwrite / Create a copy / Cancel.
- **Saved filters grew up**: explicit names instead of the first 24
  characters, plus a manager with Apply / Edit / Duplicate / Delete and a
  recently-used-first list. Invalid queries cannot be saved.
- **"Restore recommended values"** in the Physics section: shows what will
  change, applies atomically, and offers Undo until the next physics tweak.
- **A three-step intro tour** (pick a note, try a filter, launch Explore)
  with Next / Back / Skip / Don't show again — reopenable from Settings and
  the command palette.
- **Responsive floating UI.** The controls adapt to the pane's own width:
  full (≥900 px), compact (600–899 px) and minimal (<600 px) with an
  overflow menu for everything the width hides.

### Changed

- **Double-click now enters Focus mode and never opens the note** — under
  every cursor tool. Single clicks wait one double-click window (350 ms), so
  Hide/Pin/Path no longer fire on the first half of a double-click.
- **The layout rule (Links/Tags/Folders/…) is remembered** — it survives
  reloads, mode switches, and rides along in view presets.
- **The camera widget lost its X/Y sliders**; panning stays on mouse
  gestures. Fit whole graph and the new Reset camera are separate buttons —
  Reset returns to a deterministic home view.
- The Physics section's collapsed state persists between sessions.

## [0.7.2] — 2026-08-10

### Fixed

- **The 3D graph came back stuck in a corner** after switching to a note and
  back. A hidden tab reports a zero-sized pane, which was treated as a real
  resize and parked the world origin on the top-left pixel. A pane with no
  size is now left alone, so the framing survives the trip.
- **The local pane aimed at the previous note's cloud** for the first second
  after switching notes, and stayed there for good if the graph was touched
  meanwhile. The camera now tracks the neighborhood while it spreads out,
  until it settles or you take the camera yourself.

## [0.7.1] — 2026-08-09

### Fixed

- **Local pane nodes were all one size.** The 0.7.0 ring coloring also replaced
  their radius with a fixed value, so a hub next to your note looked like any
  other link. Size comes from the link count again, with the root scaled up as
  the anchor of the view.

## [0.7.0] — 2026-08-09

### Added

- **The local graph pane can go flat.** A 3D toggle sits next to the depth
  slider, and both are remembered between sessions instead of resetting every
  time the pane opens.
- **Toolbar button for the local graph**, so it no longer lives only in the
  command palette.
- **Hover a node in the local pane** to see its name and which ring it is on.

### Changed

- **The local pane follows your color scheme.** Nodes were flat grey; they now
  take the active scheme's gradient, sampled by distance from the root, so the
  rings read as rings and glowing schemes glow here too.
- **Switching notes and moving the depth slider are fast now.** The pane
  rebuilt the whole vault graph on every note you opened; it now keeps that
  model and re-cuts the neighborhood from it, rebuilding only when the vault
  actually changes.

### Fixed

- **Clicking a node in the local pane could replace the pane itself** with the
  note. It now always opens in the main editor area.

## [0.6.1] — 2026-08-09

### Fixed

- **3D graph opened dark and distant.** The 0.6.0 auto-fit flew the camera far
  enough out to frame the whole vault, which pushed every node into the depth
  fog and the minimum-size floor — the galaxy read as unlit dust. Auto-fit now
  runs only in 2D; the 3D view starts inside the galaxy again, the way its
  look is tuned. The local graph pane keeps its 3D auto-fit: its neighborhood
  cloud is small, so the camera stays close and bright.

## [0.6.0] — 2026-08-09

### Added

- **Local 3D graph pane** — a right-sidebar view showing the neighborhood of
  the active note: a depth slider (1–4 hops), the root note highlighted, rings
  fading with distance, and the camera framing the cloud on its own once the
  layout settles. Click a node to open the note. Opens from the command
  palette: *Open local 3D graph*.
- **Local graph export to Markdown** — a button in the pane (and a command)
  writes the neighborhood as a note beside the root: one section per depth
  ring, direction arrows on the first ring (→ outgoing, ← incoming, ↔ mutual),
  and each deeper note names the note it was reached through.

### Changed

- **Free layout is now on in every bundled preset.** Existing installs pick
  this up automatically when their bundled presets re-seed.
- **Auto-fit** — the camera frames the whole graph after the first layout
  settles and after switching a view preset. Panning or zooming by hand
  cancels the pending fit; your framing always wins.
- **Nodes stay visible at any zoom** — in 2D a node never renders smaller than
  2.5 px on screen, so zooming far out no longer turns the vault into dust or
  hides small notes entirely.
- **Layout spread adapts to vault size** — repulsion and link distance scale
  with the number of notes, so a large vault no longer flies apart and a tiny
  one no longer clumps into a dot. The physics sliders keep showing your own
  values; the adjustment happens on the way to the simulation.

## [0.5.0] — 2026-08-03

### Added

- **Side-pane mode** — a toolbar toggle (also a command, so it can take a
  hotkey). With it on, clicking a note opens it in a pane beside the graph
  instead of on top of it, and every following note replaces the one in that
  same pane rather than spawning another split. Close the pane and the next
  click makes a new one. Middle click and "Open in new tab" are unaffected.
- **Four diagnostic view presets.** *Orphans*, *Broken links* and *Dead ends*
  each turn on their overlay, drop the scheme to mono and switch labels on, so
  the matches are the only thing lit and can be read and acted on one by one.
  *Attention map* sizes nodes by PageRank and colors them by opens in the last
  90 days — big and cold is a hub you have stopped reading.
- **Settings profile.** Export your view presets, filters and preferences to a
  file and import them in another vault. Usage history and node positions stay
  behind; they describe one vault, not a way of working.
- **Reset settings to defaults**, separate from the existing reset of plugin
  data. Both now ask for confirmation before they run.
- **Empty-vault placeholder** instead of a blank canvas when there are no
  markdown notes to graph.

### Changed

- **Light themes are supported properly.** Scheme colors that ran to near-white
  are dimmed just enough to stay visible on a light background, keeping their
  hue; the glowing "galaxy" schemes, which bring their own dark backdrop, are
  left as they were. Switching theme now repaints the graph immediately instead
  of waiting for a restart.
- **`prefers-reduced-motion` is respected**: explore-mode camera flights and the
  session-trail replay cut straight to their end state.
- **The layout settles about twice as fast.** Repulsion is the entire cost of a
  simulation tick, and its price is set by how accurately it is approximated.
  That accuracy only matters once the graph is coming to rest — while nodes are
  still flying, nobody can see the difference — so it now starts cheap and
  tightens as the layout cools. On a 3000-note vault a 3D layout reaches rest in
  about 5 seconds instead of 9, and a 2D one in 1.8 instead of 2.9, with the
  same final shape.
- **The layout worker stays responsive on large vaults.** Ticks are now paced by
  what the previous one actually cost, with a guaranteed gap between them, so
  dragging a node or changing a setting is handled promptly instead of queueing
  behind physics.

### Fixed

- **Cluster colors no longer change between sessions.** Community detection is a
  randomised algorithm and was left unseeded, so recomputing the same vault
  could hand out different cluster ids and silently recolor the graph.

- A crashed layout or metrics worker no longer leaves the view silently frozen —
  it says what stopped, what still works, and offers a restart. A crashed
  metrics worker previously also blocked every later computation.
- A lost WebGL context is reported with a rebuild button instead of leaving a
  blank canvas behind.
- A `usage.json` with a valid-JSON but wrong shape is now repaired entry by
  entry rather than taken at face value; a file that is not a usage log at all
  is moved aside as `usage.json.corrupt` instead of being overwritten.

## [0.4.0] — 2026-07-29

### Added

- **Explore mode** — travel the graph one link at a time. The camera sits on a
  note, you point the mouse down one of its links, it lights up and names the
  note it leads to, and a click flies you there. Backspace retraces, Space lets
  go so you can pick the next note anywhere in the vault, Esc leaves. Aiming is
  by direction rather than by pixel, so a hub with fifty links stays navigable.
- **Localisation into 12 languages** — the whole UI follows the Obsidian app
  language: English, German, Spanish, French, Italian, Japanese, Korean,
  Polish, Portuguese (Brazil), Russian, Ukrainian, Chinese.
- **Pins survive a restart.** Pinned notes are marked with a ring, kept through
  graph rebuilds, and stored in `positions.json`. A lasso selection can be
  pinned or released in one go.
- **Follow active note** — a toolbar toggle that moves the camera to whichever
  note you open elsewhere in the vault and marks it as selected. It stands
  aside when explore mode is driving the camera, when the note is filtered out,
  and when the graph itself opened the note; in focus mode it rebuilds the
  neighborhood around the new note instead of panning.
- Every panel toggle now has a command: dead ends, broken links, timeline,
  cluster bubbles, physics, 3D, and an explicit exit from focus mode. No
  default hotkeys — assign your own in Obsidian's settings.
- Context menu: **Open to the right** and **Reveal in file explorer**.

### Fixed

- The search bar's suggestion box no longer leaves a pending timer behind when
  the graph view is closed.

### Changed

- English UI strings moved to sentence case, matching the Obsidian style guide.
- `positions.json` gained an envelope around the coordinate map so it can carry
  pins. Files written by earlier versions are read as before; a file written by
  0.4.0 and read by an older version loses its saved positions.

## [0.3.0] — 2026-07-27

### Added

- Physics-off toggle, so a settled layout can be frozen in place.
- Clustering rules for the layout: group by links, tags, or folders.
- CI workflow, desktop-only manifest, install docs, npm metadata.

### Fixed

- Node dragging tracks the pointer 1:1 without stutter, and a dragged note tows
  its linked neighbours instead of contracting the whole graph.
- Hovering a node no longer dims the entire scene; 3D orbit rotates around the
  scene centre.

## [0.2.1] — 2026-07-21

### Fixed

- Addressed the Obsidian plugin review warnings.

## [0.2.0] — 2026-07-21

### Removed

- **Breaking:** semantic edges, along with the `transformers` and `onnxruntime`
  dependencies. The plugin bundle is now a fraction of its former size and the
  graph is built purely from real vault links.

### Added

- Demo video and GIF in the README.

## [0.1.6] — 2026-07-21

### Changed

- Display name is now "Advanced Graph View".

## [0.1.5] — 2026-07-20

### Fixed

- Labels vanishing in 3D above zoom 1.0; added a master label toggle.

## [0.1.4] — 2026-07-20

### Added

- Colour schemes with glow rendering, view reset, thinner links.

## [0.1.3] — 2026-07-20

### Changed

- English UI throughout, declarative settings API.

## [0.1.2] — 2026-07-20

### Fixed

- Addressed the Obsidian plugin review findings.

## [0.1.1] — 2026-07-20

### Added

- View presets, overlay highlighting, tag and folder filters, cursor tools.

## [0.1.0] — 2026-07-20

Initial release: an interactive 3D graph view for large vaults, with clusters,
PageRank, metric-driven node encoding and usage tracking.

[Unreleased]: https://github.com/n23eos/advanced_graph_view/compare/0.12.0...HEAD
[0.12.0]: https://github.com/n23eos/advanced_graph_view/compare/0.10.1...0.12.0
[0.12.0-beta.4]: https://github.com/n23eos/advanced_graph_view/compare/0.12.0-beta.3...0.12.0-beta.4
[0.10.0]: https://github.com/n23eos/advanced_graph_view/compare/0.9.0...0.10.0
[0.4.0]: https://github.com/n23eos/advanced_graph_view/compare/0.3.0...0.4.0
[0.3.0]: https://github.com/n23eos/advanced_graph_view/compare/0.2.1...0.3.0
[0.2.1]: https://github.com/n23eos/advanced_graph_view/compare/0.2.0...0.2.1
[0.2.0]: https://github.com/n23eos/advanced_graph_view/compare/0.1.6...0.2.0
[0.1.6]: https://github.com/n23eos/advanced_graph_view/compare/0.1.5...0.1.6
[0.1.5]: https://github.com/n23eos/advanced_graph_view/compare/0.1.4...0.1.5
[0.1.4]: https://github.com/n23eos/advanced_graph_view/compare/0.1.3...0.1.4
[0.1.3]: https://github.com/n23eos/advanced_graph_view/compare/0.1.2...0.1.3
[0.1.2]: https://github.com/n23eos/advanced_graph_view/compare/0.1.1...0.1.2
[0.1.1]: https://github.com/n23eos/advanced_graph_view/compare/0.1.0...0.1.1
[0.1.0]: https://github.com/n23eos/advanced_graph_view/releases/tag/0.1.0
