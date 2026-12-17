# GAME_LOG — Totoro's Bone Dash

Living technical reference for `/home/antigravity/totoro-runner`. Keep concise and update whenever features, stages, mechanics, UI, or constraints change.

---

## 1. Project Overview

- **Game**: **Totoro's Bone Dash** (`totoro-runner`) — slapstick Looney Tunes-style 3D endless runner built with procedural geometry, procedural canvas textures, and synthesized Web Audio SFX.
- **Tech Stack**: TypeScript (`~7.0.2`), Vite (`^8.4.3`), Three.js (`^0.187.0`, `@types/three ^0.187.0`), Web Audio API.
- **Entry Point**: `index.html` (`#game-canvas`, `#hud-root`) → `src/main.ts` → `new GameEngine(canvas, hudRoot)`.
- **Commands (`package.json` & `vite.config.ts`)**:
  - Dev: `npm run dev` (or `npm run dev -- --host 0.0.0.0 --port 5173`; `vite.config.ts` sets `base: './'`, `host: '0.0.0.0'`, `port: 5173`, `strictPort: true`, `allowedHosts: true`, `cors: true`).
  - Build: `npm run build` (`tsc && vite build`).
  - Preview: `npm run preview`.
  - Deploy: `.github/workflows/deploy-pages.yml` builds and deploys `dist/` to GitHub Pages (`https://jrserafin11.github.io/totoro-bone-dash/`) on push to `main` or `workflow_dispatch` (public repo `jrserafin11/totoro-bone-dash`).
- **Viewport & Controls**:
  - **Renderer**: Full-viewport WebGL (`devicePixelRatio` capped at `2.5`, `PCFSoftShadowMap` `2048×2048`, `58°` base FOV up to `+14°` portrait boost + portrait camera pullback, `Fog(82, 172)`, `camera.far = 250`, `skyDome` radius `205`).
  - **Desktop**: Click 3D bone or `Space`/`Enter` (start from Ready when no modal is open); `A`/`D` or `←`/`→` (lane switch, or 90° turn near junction); `Q`/`E` (early 90° turn buffer); `W`/`↑`/`Space` (jump); `S`/`↓` (slide / midair fast-drop); `F`/`Shift` (activate full Superpower); `1`/`2` (select Magnet / Zoomies); `P` (pause); `Esc` (close Ready modal or pause); `M` (mute); `Space`/`Enter`/`R` (restart on Game Over).
  - **Mobile / Touch**: Tap 3D bone or `"TAP THE BONE! ▼"`; swipe (`SWIPE_THRESHOLD = 28px`) left/right/up/down; corner `TURN LEFT`/`TURN RIGHT` buttons; tap `#power-dock` controls to switch/activate Superpower.

---

## 2. File Map

| Path | Responsibility |
| :--- | :--- |
| `index.html` | App shell with `#game-canvas`, `#hud-root`, mobile viewport meta, inline SVG bone favicon, and `/src/main.ts`. |
| `package.json` | Project metadata, Three.js/Vite/TypeScript dependencies, and `dev`/`build`/`preview` scripts. |
| `tsconfig.json` | Strict TypeScript config (`ES2023`, `strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noUnusedLocals`, `noUnusedParameters`, `noEmit`). |
| `vite.config.ts` | Vite config (`base: './'` for Pages subpath + dev server `0.0.0.0:5173`, `strictPort`, `allowedHosts`, `cors`). |
| `.github/workflows/deploy-pages.yml` | GitHub Actions workflow (`npm ci`, `npm run build`, GitHub Pages artifact upload & deploy). |
| `.gitignore` | Excludes `node_modules/`, `dist/`, logs, local env files, and editor artifacts from Git. |
| `GAME_LOG.md` | Living technical reference tracking architecture, stages, tuning, HUD, constraints, and changes. |
| `AGENTS.md` | Permanent build rules: core identity, surgical edits, protected couplings, locked features, and end-of-task workflow. |
| `src/main.ts` | Imports `src/styles/main.css` and instantiates `GameEngine` on `#game-canvas` and `#hud-root`. |
| `src/styles/main.css` | Cartoon-inked responsive HUD, Ready side rails/bottom hint, picker & status modals, `#power-dock`, comic popups, and mobile (`<=720px`) breakpoints. |
| `src/game/GameEngine.ts` | Main RAF loop, state machine (`READY`/`INTRO`/`PLAYING`/`PAUSED`/`CAPTURED`/`GAMEOVER`), Three.js lighting/camera/extended fog, physics, seamless straight handoff, Zoomies auto-turn, swept collisions, power-ups, capture showcase, and `localStorage` sync. |
| `src/game/config.ts` | Physics/tuning constants, `PACE_PRESETS`, `STRAIGHT_STRETCH_BANDS`, `QUICK_TURN_*` pacing constants, `ONCOMING_*` sightlines & `getOncomingHazardSpeed`, `testSweptRelativeS`, `POWER_UPS`, `ACCESSORIES`, `STAGES`, `BIOME_LABELS`, `STAMP_CARD_SLOTS`, `STORAGE_KEYS`, and vector/math helpers. |
| `src/game/types.ts` | Shared TypeScript types for game state, stages, `'straight'` & 90° junctions, obstacles (`OncomingObstacleKind`, oncoming/sprinkler tracking fields), collectibles, missions, stamps, power-ups, track segments, and `HudSnapshot`. |
| `src/game/Progression.ts` | Stage-filtered daily/run missions (`MISSION_TEMPLATES`), stage unlock state, and stage stamp/mastery persistence (`localStorage`). |
| `src/world/TrackManager.ts` | Run-section director (`planChildSegment`), depth-3 straight lookahead & progressive quick-turn combos, `commitTurn`/`commitStraight` + branch-chain retirement, owned cloned-texture + splash-ring disposal, scenery, far-end oncoming spawning/clearance, and hazard lifecycle. |
| `src/entities/Totoro.ts` | Procedural black-and-tan dachshund mesh, squash-and-stretch rigging, 4 facial expressions, aura ring, 6 accessories, and ready/intro/run/pinned poses. |
| `src/entities/Dogcatcher.ts` | Procedural pursuer mesh with creeping chase poses, translucent catcher net (`netAssembly` & `floorNetGroup`), and floor-slam capture/gloat animation. |
| `src/entities/Obstacles.ts` | Procedural builders for all 15 `ObstacleKind`s (including embedded red-and-brass sprinkler with spinning parabolic water-jet arcs & dual-circle reticle, plus distance-scaled `rccar`/`tennisball`/`icecream_rush`) and animated sidewalk `createRcKidControllerProp`. |
| `src/entities/Collectibles.ts` | Procedural meshes for `bone` (plus raycastable `createReadyBone`), `chicken`, and `salmon`. |
| `src/rendering/ToonMaterials.ts` | Shared 3-band toon gradient map, cached `MeshToonMaterial` + ink outline helpers, and procedural `CanvasTexture` generators (including 3-lane mowed `createGrassLawnDeckTexture` and high-contrast `createSprinklerTargetTexture`). |
| `src/vfx/ParticleSystem.ts` | Pooled (`116`) 3D sphere particles (dust puffs, water spray, treat bursts, crash stars, golden sparkles, anvil impact). |
| `src/input/InputManager.ts` | Keyboard listeners (including `Esc` modal close & Ready `Space`/`Enter` modal guard), Ready 3D bone pointer raycasting, and `28px`-threshold touch swipe handling. |
| `src/ui/HUD.ts` | Builds and updates Ready side rails/modals, Playing/Pause/Game Over layers, `#power-dock`, junction triggers, and 10 pooled 3D-projected popups. |
| `src/audio/SoundManager.ts` | Procedural Web Audio synthesizer for all cartoon SFX with persisted mute state (`localStorage`, zero external audio files). |
| `public/favicon.svg`, `public/icons.svg`, `src/assets/*` | Unused Vite starter assets (`hero.png`, `typescript.svg`, `vite.svg`, `favicon.svg`, `icons.svg`) unreferenced by `index.html` or `src/`. |

---

## 3. Stages / Levels

Stages are defined in `STAGES`, `BIOME_LABELS`, and `STAMP_CARD_SLOTS` (`src/game/config.ts`), typed in `src/game/types.ts` (`StageId`, `StageCatalogId`), persisted via `Progression.ts` (`totoro_bone_dash_stages_v1`), and generated in `TrackManager.ts`. Runs remain in the selected stage with milestones every `ZONE_LENGTH = 200m`.

| ID | Display Name | Unlock & Status | Scenery, Mechanics & Hazards |
| :--- | :--- | :--- | :--- |
| `park` | **Sunny Park** | **Playable** (unlocked by default) | Cycles `sidewalk` → `meadow` (playable 3-lane two-tone mowed grass lawn deck with warm stone garden borders & tufts/flowers) → `fitness` segments (`parkZoneForOrder`) across `50m–600m` chained straight stretches (`54–108` units; `64–74` at `400m+`, depth-3 lookahead) and progressive `30–50` unit quick-turn combos (`>= 36` U-turns). Hazards: `hydrant`, `hurdle`, `bench`, `cones`, `branch`, `clothesline`, `gate`, `cart`, `doghouse`, `crates`, far-end oncoming `rccar` & `tennisball` on `>= 54` non-quick-turn segments (preserving a clear sprinkler corridor on grass), and **grass-only** `sprinkler` hazards (excluded from `sidewalk`, `fitness`, and `isQuickTurn`, with early 1-lane sprinklers starting on `meadow` runs before `400m`). At `400m+` (`pathDist >= 385`), non-quick-turn `>= 54` chunks trigger surface-matched set-pieces: **Spinning Lawn Sprinkler Gauntlet** strictly on grass lawn (`meadow`) and staggered **Ice Cream Cart Rush** (`icecream_rush`, static-clear `>= 60` sidewalk chunks) strictly on `sidewalk`. Stage mission: `jump_rccars`. |
| `canyon` | **Red Rock Canyon** | **Playable** (starts locked; `30 🦴` unlock or `⚡ UNLOCK NOW (TEST)` in `#stages-modal`) | Desert road, mesa cliffs, painted tunnel cliff walls, rolling tumbleweeds across `50m–600m` chained straights (depth-3 lookahead) and `30–50` unit quick-turn combos (`>= 36` U-turns with cliff/mesa clearance). Hazards: falling ACME `anvil` (warning ring + whistle + slam), `hydrant`, `hurdle`, `clothesline`, `gate`, `doghouse`, `crates`, and far-end oncoming `tennisball` (`>= 54` non-quick-turn segments only). Stage missions: `dodge_anvils`, `canyon_distance`. |
| `alley` | **Moonlit Alley** | **Coming Soon** (`available: false`) | Listed in `STAGES` and `STAMP_CARD_SLOTS` only ("Rooftop moonlit chase"). |
| `alps` | **Snowy Alps** | **Coming Soon** (`available: false`) | Listed in `STAGES` and `STAMP_CARD_SLOTS` only ("Slippery alpine slalom"). |

---

## 4. Core Mechanics & Tuning

- **State Machine (`GameEngine.ts`)**: `READY` → `INTRO` (`2.05s` bone grab + double-take + camera orbit) → `PLAYING` ⇄ `PAUSED`; capture transitions to `CAPTURED` (`2.35s` showcase) → `GAMEOVER` → `READY` (replays opening animation from the bone).
- **Track & Movement (`src/game/config.ts`, `TrackManager.ts`, `GameEngine.ts`)**: `TRACK_WIDTH = 7.2`, `LANE_WIDTH = 2.1`, `LANE_OFFSETS = [-2.1, 0, 2.1]`, `READY_BONE_S = 5.8`, `LANE_SWITCH_SPEED = 14.5`, `GRAVITY = -46`, `JUMP_VELOCITY = 16.2`, `JUMP_BUFFER_WINDOW = 0.14`, `FAST_DROP_VELOCITY = -34`, `SLIDE_DURATION = 0.68`. Runs alternate varied `50m–600m` straight stretches (`STRAIGHT_STRETCH_BANDS`: short `50–105m`, medium `106–260m`, long `261–450m`, marathon `451–600m`, chained cleanly in `54–108`-unit chunks with `STRAIGHT_LOOKAHEAD_DEPTH = 3`) with progressive single turns or 2/3/4-turn combos (`L→R`, `L→R→L`, `L→L→R→R`, `R→R→L→R`; alternating `30–50` units, U-turns `36–50` units, reaction-scaled `QUICK_TURN_REACTION_SEC`). Straight transitions advance via `executeStraightAdvance()` / `commitStraight()` without turn prompts, Zoomies auto-turn, or missed-turn capture; real turns commit at `segment.length + 2.4` and capture at `segment.length + TRACK_WIDTH - 0.85` (with speed-scaled `getTurnZoneApproach()` / `getEarlyBufferDist()` windows on quick turns).
- **Run Pace Presets (`PACE_PRESETS`)**:
  - `chill`: speed `9.2 → 18.5`, accel `0.13/s`, 1st turn `165m`, balls `>=420m`, obstacle spacing `20–27`, oncoming scale `0.90×`.
  - `classic` (default): speed `12.0 → 24.0`, accel `0.18/s`, 1st turn `155m`, balls `>=340m`, spacing `17–24`, oncoming scale `1.00×`.
  - `turbo`: speed `17.5 → 33.0`, accel `0.34/s`, 1st turn `125m`, balls `>=165m`, spacing `13.5–19`, oncoming scale `1.12×`.
- **Obstacles & Collision (`Obstacles.ts`, `GameEngine.ts`)**:
  - `stumble`: `hydrant`, `hurdle`, `bench`, `cones`, `clothesline`, `gate`, `branch`, `rccar` (base `8.4` ramping with distance), `sprinkler` (embedded soil collar + red/brass body, circular reticle(s), spraying hitbox `halfDepth = 0.72`, `maxY = 0.82` matching parabolic water-jet arc height).
  - `hard`: `doghouse`, `crates`, `cart`, `tennisball` (base `9.2` ramping with distance), `anvil`, `icecream_rush` (base `7.6` ramping with distance). Hard hits while switching lanes or edge-grazing (excluding `tennisball`/`anvil`) downgrade to a stumble + lane push.
  - **Oncoming Speed Curve & Swept Collision**: `getOncomingHazardSpeed()` ramps smoothly (ease-out quadratic) from `1.0×` at `<=140m` up to `1.9×` at `1600m+` (`×` pace scale). `GameEngine.checkObstacleCollisions()` uses `testSweptRelativeS()` across `[prevS, currS]` with interpolated `lateralX` / `posY` so fast late-run hazards never tunnel on 30fps frames.
- **Danger & Capture Showcase**: `dangerLevel` (`0 → 1 → 2`) rises on stumbles and decays by `1` per `DANGER_DECAY_DURATION = 8.0s`. Dogcatcher stays off-screen at `chaseDist + 6.5` when `0`, creeps in at `1`/`2`, and captures on a 3rd stumble, direct `hard` crash, or missed turn (`0–0.34s` net hoist, `0.34–0.54s` floor slam, `0.54–0.95s` pinned hop/squirm, held until `2.35s` before `GAMEOVER`).
- **Collectibles & Scoring**:
  - Distance: `ds * 1.8 * mult`.
  - `bone`: `+10×mult`, `+1` power charge, `+bankMult` banked.
  - `chicken`: `+50×mult`, triggers `MAGNET_DURATION = 6.0s` (pulls all treats within `distSq < 110`).
  - `salmon`: `+100×mult`, triggers `SALMON_MULT_DURATION = 7.0s` (`+1×` score multiplier), clears `dangerLevel`.
  - Bonuses: `+25×mult` turn, `+25×mult` swept RC car `NICE HOP!`, `+30×mult` spraying sprinkler `DRY HOP!` (triggers at `posY >= obs.maxY` to prevent same-frame stumble), `+40×mult` Zoomies `SMASH!`, `+150×mult` per `200m` milestone (`+500` on Stage Master unlock).
- **Bone-Charged Power-Ups (`POWER_CHARGE_BONES = 12`)**:
  - `magnet` (**Super Magnet**, `7.5s`): pulls nearby bones, chickens, and salmon toward Totoro.
  - `zoomies` (**Invincible Zoomies**, `6.0s`): `1.32×` speed, clears `dangerLevel`, smashes hit obstacles without penalty (`+40×mult`), auto-buffers/commits valid 90° turns via `resolveZoomiesJunctionTurn` + `commitTurn()` (respecting manual 2-way turns and junction-zone expiry grace), and pauses bone charging while active.
- **Progression & Storage (`STORAGE_KEYS`)**: 8 `localStorage` keys (`bestScore`, `muted`, `pace`, `bank`, `stages`, `missions`, `stamps`, `powerUp`). Includes 6 Closet accessories (`none`, `bandana` `20🦴`, `goggles` `50🦴`, `bowtie` `3🍗`, `propeller` `100🦴+2🐟`, `crown` `200🦴+5🐟`), 3 active stage-filtered missions (`11` templates), and `200m` Stage Stamps unlocking **Stage Master** (`grandSweepUnlocked`: permanent `+1×` base score mult, `2×` banked bones, golden sparkle trail).

---

## 5. HUD & UI Screens

Built in `src/ui/HUD.ts`, styled in `src/styles/main.css`, and mounted inside `#hud-root` (`index.html`):

- **Top-Right Persistent Controls**: `#ready-bones-pill` (`🦴 N` in Ready), Mute (`🔊`/`🔇`), and Pause (`⏸`, shown in `PLAYING`/`PAUSED`).
- **Ready Screen (`.ready-layer`)**: Compact top-left stage badge + title, open center stage for Totoro & 3D-tracked `"TAP THE BONE! ▼"`, compact edge side rails (`.ready-rail-left`: `#btn-goals`, `#btn-closet`, `#btn-stamps`; `.ready-rail-right`: `#btn-stages`, `#btn-power`, `#btn-pace`) with `pointer-events: none` wrappers so empty space never blocks 3D bone raycasting, and subtle `.ready-bottom-hint`.
- **Ready Modals**: `#goals-modal` (3 active missions + `#btn-roll-missions`), `#closet-modal` (wardrobe unlock/equip), `#stamps-modal` (Stage Stamp Card & Stage Master progress), `#stages-modal` (stage select, `30 🦴` Canyon unlock, and test unlock), `#power-modal` (Magnet/Zoomies picker), and `#pace-modal` (Chill/Classic/Turbo pace picker).
- **Playing HUD (`.playing-layer`)**: Compact top-left `#playing-hud-strip` (`#hud-score`, `#hud-dist`, `🦴` `#hud-bones`), slim `.status-stack` (`#zone-banner`, single-row `#mission-toast`, `.danger-banner`, `.zoomies-pill`, `.salmon-pill`, `.magnet-pill`), bottom-center `#power-dock` (`🧲`/`⚡` mini switchers + clickable `#btn-power-activate` meter with coarse-pointer-hidden `/ [F]` `.power-key-hint`), corner `.turn-trigger-btn` triggers lifted above `#power-dock` on `<=720px`, and `.popup-layer` (10 pooled 3D-projected comic popups).
- **Pause Modal (`#pause-modal`)**: `#pause-stats-card` (Score, Best, Distance, `🦴`/`🍗`/`🐟` run totals, `200m` stage progress bar + remaining distance, and `STAGE STREAK` pills), active goals list (`#pause-missions-list`), `#btn-resume`, `#btn-pause-restart`, and `#btn-pause-title`.
- **Game Over Modal (`.iris-backdrop` / `.gameover-card`)**: Capture reason headline, score & `#go-new-best`, run stats grid, `#go-milestones`, `#go-stage-unlock`, `#go-next-unlock`, and `#btn-run-again`.

---

## 6. Known Issues, Edge Cases & Constraints

- **Strict TypeScript Settings (`tsconfig.json`)**: `strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noUnusedLocals`, and `noUnusedParameters` forbid non-`type` type imports, enums, parameter properties, and unused bindings.
- **Incoming Hazard Sightline & Turn Containment Coupling**: `rccar`, `tennisball`, and `icecream_rush` (`icecream_rush` requires `length >= 60`) skip short quick-turn segments (`< INCOMING_HAZARD_MIN_SEG_LEN = 54`), always spawn visible (`mesh.visible = true`) near the far end (`s = len - 4..11`), reserve an obstacle-free arrival corridor (`ONCOMING_CLEARANCE_PAD = 14`), stay stationary on unentered 90° branches until `commitTurn()`, engage across chained straight lookahead segments up to `ONCOMING_ENGAGE_DIST = 115` using conservative non-Zoomies `baseRunnerSpeed` prediction (clamped `>= 2.5` until `commitStraight()`), warn audibly at `ONCOMING_WARN_DIST = 66`, despawn strictly once behind Totoro (`obs.s < totoroS - 4.0`) or via `retireIncomingHazards()` / `retireBranchChain()`, and collide via `testSweptRelativeS()` in `GameEngine.checkObstacleCollisions()`.
- **Capture Showcase Timing Coupling**: `Dogcatcher.updateFloorSlam()` (`0.34s` hoist, `0.54s` slam), `Totoro.setPosePinnedOnFloor()` (`0.54–0.95s` hop), and `GameEngine.updateCaptured()` (`2.35s` → `GAMEOVER`) all share `capturedTimer` in seconds.
- **Debug & Unused Leftovers**: `#stages-modal` intentionally includes `⚡ UNLOCK NOW (TEST)` for Canyon testing; `STUMBLE_DANGER_DURATION` (`src/game/config.ts`), `createBoardwalkTexture()` (`src/rendering/ToonMaterials.ts`), `public/*.svg`, and `src/assets/*` are unused.
- **Verification Coverage Note**: Far oncoming sightlines, zero hidden->visible pop-in, lookahead activation, unentered turn isolation, distance-scaled speeds up to `1.9×`, swept collision at `65 m/s` closing speeds, and GPU disposal pass `tsc`, `vite build`, deterministic 111-segment Park / 35-segment Canyon simulation, and live browser preview (`159m` Sunny Park); full `12/12` power-up activation (`F` / `SMASH!`) was not reached in this browser preview pass.
- **Bundle Size Warning**: `vite build` outputs a single ~`767 kB` JS chunk (Three.js + game), producing Vite's non-fatal `>500 kB` chunk warning.

---

## 7. Recent Changes

- **2026-12-17 (Far-Sightline Oncoming Hazards & Swept Collisions)**: Eliminated mid-straight oncoming pop-in by keeping `rccar`, `tennisball`, and `icecream_rush` visible upon segment creation across depth-3 straight chains (`STRAIGHT_LOOKAHEAD_DEPTH = 3`) and placing them near far segment ends (`length - 4..11`, requiring `length >= 60` for `Ice Cream Rush`) with static-obstacle clearance corridors (`ONCOMING_CLEARANCE_PAD = 14`); extended fog (`82–172`), camera far (`250`), and skyDome (`205`); kept unentered 90° branches visibly staged/stationary (`retireBranchChain` on turn); added conservative straight-chain lookahead activation (`ONCOMING_ENGAGE_DIST = 115`, `ONCOMING_WARN_DIST = 66`), strict behind-player despawn (`obs.s < totoroS - 4.0`), distance-scaled `ONCOMING_SPEED_CURVE` up to `1.9×` (`getOncomingHazardSpeed`), and frame-swept relative-S collisions (`testSweptRelativeS`) in `GameEngine.ts`.
- **2026-12-17 (Sunny Park Grass Lawn & Grass-Only Sprinklers)**: Upgraded Sunny Park `'meadow'` segments to a playable two-tone 3-lane mowed grass-lawn deck (`createGrassLawnDeckTexture` in `src/rendering/ToonMaterials.ts` with aligned lane seams, garden edging stripes, tufts/flowers, and 3D stone border edging in `addGrassBorderRun`); overhauled `createSprinklerObstacle()` (`src/entities/Obstacles.ts`) with an embedded soil collar, high-contrast red cast-iron housing, aligned dual-circle warning reticles, spinning parabolic cyan/white water-jet arcs, brighter independently X/Z-scaled splash rings, and ongoing spray bursts (`src/world/TrackManager.ts`); enforced strict grass-only non-quick-turn sprinkler spawning (starting early on `'meadow'` segments, plus surface-matched `400m+` Sprinkler Gauntlets on grass and `icecream_rush` on `sidewalk`); tracked per-sprinkler splash-ring material disposal alongside cloned deck textures; renamed the sub-zone banner to `'🌿 GRASS LAWN!'`; and aligned `DRY HOP!` clearance (`this.posY >= obs.maxY`) in `src/game/GameEngine.ts`.
- **2026-12-16 (Track Pacing Overhaul)**: Added a run-section director (`planChildSegment` in `src/world/TrackManager.ts`) alternating varied `50m–600m` chained `'straight'` stretches (`54–108` unit chunks) with progressive 2/3/4-turn quick-turn combos (`30–50` units; `>= 36` on U-turns, skipping incoming moving hazards `< 54` units); wired seamless straight handoffs (`commitStraight` / `executeStraightAdvance`) without turn prompts, missed-turn capture, or `'⚡ AUTO-TURN!'`; added speed-scaled quick-turn windows and `'straight'` guards to `resolveZoomiesJunctionTurn`; and explicitly disposed per-segment cloned textures and dedicated materials in `disposeSegment()` and `clearAll()`.
- **2026-12-16 (v0.2 Tag & Invincible Zoomies Auto-Turn)**: Tagged and pushed milestone `v0.2-mobile-ui` on `7d983cb`, locked the side-rail Ready screen and slim mobile Playing HUD + Pause run summary into `AGENTS.md`, and implemented Invincible Zoomies Auto-Turn (`resolveZoomiesJunctionTurn` in `src/game/GameEngine.ts`) to automatically buffer and commit valid 90° turns through `commitTurn()` while respecting manual 2-way inputs, junction-zone expiry grace, obstacle smashing (`+40×mult`), `1.32×` speed, and paused bone charging.
- **2026-12-16 (Slim Playing HUD & Pause Run Summary)**: Replaced `.score-panel` during live gameplay with the compact top-left `#playing-hud-strip` (bold `#hud-score`, `#hud-dist`, and `🦴` `#hud-bones`) clear of `.hud-top-right`, moved full run stats (`#pause-stats-card`: Score, Best, Dist, `🦴`/`🍗`/`🐟`, `200m` stage progress bar, and `STAGE STREAK` pills) into `#pause-modal`, slimmed `#zone-banner` / `#mission-toast` pills into the upper center sky on `<=720px`, lifted mobile `.turn-trigger-btn` buttons cleanly above `#power-dock`, and hid `.power-key-hint` (`/ [F]`) on `@media (pointer: coarse)` touch screens.
- **2026-12-16 (Ready Screen Side-Rail Redesign)**: Replaced the center-covering Ready missions card and bottom dock with an uncluttered Temple Run 2 / Subway Surfers style layout featuring `#ready-bones-pill`, left/right edge icon rails (`Goals`/`Closet`/`Stamps`, `Stages`/`Power`/`Pace`), lower-corner mobile rails (`<=720px`) respecting `env(safe-area-inset-bottom)`, `#goals-modal`/`#power-modal`/`#pace-modal`, modal keyboard guardrails (`Space`/`Enter` block while modals are open, `Esc` to close), `pointer-events: none` canvas raycast passthrough, and immediate HUD sync on `M` mute toggle.
- **2026-12-15 (Agent Build Rules)**: Added `AGENTS.md` in the repository root codifying core visual/audio/mobile identity, surgical-edit constraints, protected `localStorage`/coupling invariants, locked features, and the end-of-task workflow; updated `GAME_LOG.md`.
- **2026-12-15 (Public GitHub Pages Deploy)**: Switched `jrserafin11/totoro-bone-dash` visibility to `PUBLIC` and configured GitHub Pages workflow deployment to publish `https://jrserafin11.github.io/totoro-bone-dash/` for mobile testing.
- **2026-12-15 (GitHub Pages & Repo Setup)**: Added `base: './'` to `vite.config.ts` (preserving existing dev server settings), added `.github/workflows/deploy-pages.yml` (`npm ci`, `npm run build`, GitHub Pages deploy on `main` / `workflow_dispatch`), verified `npm run build`, and initialized/pushed repository `jrserafin11/totoro-bone-dash` (`main`).
- **2026-12-15 (Baseline)**: Inspected codebase and established `GAME_LOG.md` documenting the current playable baseline: Park (`sidewalk`/`meadow`/`fitness` segments + `400m+` Sprinkler Gauntlet and Ice Cream Rush set-pieces), standalone unlockable Canyon (`30 🦴` / test unlock + Falling ACME Anvils), Bone-Charged Power-Up Bar (`Super Magnet` & `Invincible Zoomies`), active-segment incoming hazard turn containment, `2.35s` translucent net-capture showcase, missions, stage stamps, and wardrobe accessories.
