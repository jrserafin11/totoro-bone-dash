# AGENTS.md — Totoro's Bone Dash Build Rules

Permanent engineering guardrails for `/home/antigravity/totoro-runner`. Consult [GAME_LOG.md](./GAME_LOG.md) for current architecture, file responsibilities, constants, and constraints before making changes.

---

## 1. Core Identity (Preserve Always)

- **Visual Style**: Keep Totoro's Bone Dash's vintage Looney Tunes cartoon-inked procedural 3D aesthetic (`src/rendering/ToonMaterials.ts` 3-band toon shading, inverted-hull ink outlines, procedural geometry, and canvas textures). Avoid adding external 3D models, heavy texture packs, or realistic PBR shaders unless requested.
- **Audio**: Keep procedural synthesized Web Audio SFX (`src/audio/SoundManager.ts`) working offline with zero external audio file dependencies.
- **Mobile-First Usability**: Preserve crisp portrait responsiveness (`390×844` layout, `SWIPE_THRESHOLD = 28px`, portrait FOV boost + camera pullback, corner turn buttons, and non-overlapping HUD controls) alongside desktop keyboard/mouse controls.
- **Existing Content**: Preserve all existing stages, obstacles, collectibles, audio cues, and mechanics unless explicitly asked to change or remove them.

---

## 2. Surgical Edits Only

- Modify **only** the files, functions, and behaviors directly required by the current user request.
- Do **not** redesign, remove, or refactor unrelated HUD screens, controls, runner physics, camera rigs, or progression systems during scoped feature or bug-fix tasks.
- Preserve existing comments and docstrings unrelated to your edits.

---

## 3. Protected Data & Couplings

- **Persistent Storage (`STORAGE_KEYS` in `src/game/config.ts`)**: Never wipe or break existing `localStorage` schemas (`bestScore`, `muted`, `pace`, `bank`, `stages`, `missions`, `stamps`, `powerUp`). Any future schema additions must include backward-compatible parsing/migration.
- **Centralized Tuning**: Keep gameplay, physics, pace preset, power-up, stage, mission, and economy constants centralized in `src/game/config.ts` (never hardcode duplicate magic numbers across UI/entities).
- **Strict TypeScript (`tsconfig.json`)**: Respect `strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noUnusedLocals`, `noUnusedParameters`, and `noFallthroughCasesInSwitch` (always use `import type` for type-only imports, no TS `enum`s or constructor parameter properties, and zero unused bindings).
- **Incoming-Hazard Turn Containment (`src/world/TrackManager.ts` & `src/game/GameEngine.ts`)**: Keep `rccar`, `tennisball`, and `icecream_rush` clamped to `[34, segment.length - 14]`, hidden when `!isFirst`, active only on `seg === activeSegment` (`totoroS >= 1.5 && 10 <= distAhead <= 50`), skipped when `!obs.activated` in `checkObstacleCollisions()`, despawned cleanly at `obs.s <= 1.2 || obs.s < totoroS - 4.0`, and retired in `commitTurn()`. Keep branch lengths (`54–67`, or `64–75` for `400m+` Park) compatible with `[34, length - 14]`.
- **Capture Showcase Timing (`capturedTimer` = `2.35s`)**: Keep synchronized floor-capture timings across `Dogcatcher.updateFloorSlam()` (`0.34s` hoist, `0.54s` floor slam), `Totoro.setPosePinnedOnFloor()` (`0.54–0.95s` pinned hop/squirm), and `GameEngine.updateCaptured()` (`2.35s` → `GAMEOVER`) unless explicitly asked to revise capture pacing.

---

## 4. Locked Features (Do Not Regress)

- **Standalone Stages**: **Sunny Park** (`park`, unlocked by default; cycles `sidewalk`/`meadow`/`fitness` scenery with `400m+` Spinning Lawn Sprinkler Gauntlet & Ice Cream Cart Rush set-pieces) and **Red Rock Canyon** (`canyon`, unlockable via `30 🦴` or test unlock; mesa cliffs, rolling tumbleweeds, falling ACME anvils with ground warning & whistle).
- **Full Intro Sequence**: Ready screen with Totoro facing the 3D bone → click/tap bone triggers opening dash, chomp, pursuer reveal, and camera orbit into chase view — replayed cleanly on `"RUN AGAIN!"`.
- **3-Lane Desktop & Mobile Controls**: Lane switches (`A`/`D` or `←`/`→`), jumps (`W`/`↑`/`Space`), slides/fast-drop (`S`/`↓`), early 90° turns (`Q`/`E` or lane keys near junctions + mobile corner triggers), touch swipes, power-up controls (`F`/`Shift`/`1`/`2` & `#power-dock`), pause (`P`/`Esc`), and mute (`M`).
- **Bone-Charged Power-Up Bar (`POWER_CHARGE_BONES = 12`)**: Selectable **Super Magnet** (`magnet`, pulls nearby treats) and **Invincible Zoomies** (`zoomies`, `1.32×` speed, obstacle smashing without harm, and auto-turn at 90° junctions with expiry grace).
- **Persistent Progression (`src/game/Progression.ts`)**: Treat Bank (`bones`/`chickens`/`salmon`), Wardrobe Closet accessories, Stage Stamp Card & **Stage Master** perk (`+1×` mult, `2×` bank bones, golden trail), and 3 stage-filtered Active Goals (`#goals-modal` / `#pause-modal`).
- **Escalating Dogcatcher Chase & Readable Net Capture**: `dangerLevel` (`0 → 1 → 2` with `8.0s` clean-run decay) and the `2.35s` translucent floor net-capture showcase visibly displaying Totoro's shocked face before the Game Over card appears.
- **Uncluttered Side-Rail Ready Screen**: `.ready-layer`, `.ready-rail`, 6 picker modals, clear center bone + `"TAP THE BONE! ▼"`.
- **Slim Mobile Playing HUD**: `#playing-hud-strip` clear of Mute/Pause, lifted `.turn-trigger-btn` above `#power-dock`, and `#pause-stats-card` inside `#pause-modal`.
- **Far-Sightline Oncoming Hazards**: Distance-scaled oncoming speeds (`rccar`, `tennisball`, `icecream_rush`), visible from far down chained straightaways with zero mid-straight pop-in and strict 90° turn staging.
- **Uniform 24-Bone Superpower Core & 2-Slot Loadout**: Uniform `24`-bone charge cost across superpowers, unlockable 2-Slot Loadout (`SLOT_2_UNLOCK_COST = 60`), One-Hand Standby Swap button (`#btn-power-swap`), and `160×160` WebP illustrated cartoon medallions (`src/ui/PowerIcons.ts`).
- **Continuous 54u Sonic "WOOF!" vs. Invincible Zoomies**: Continuous every-frame `54`-unit Sonic "WOOF!" (`bark`) obstacle-piñata stream (`6.5s`, `+2 🦴` & `+80→+180×mult` combo) cleanly differentiated from Invincible Zoomies (`6.0s` survival/distance sprint + auto-turn + `+15×mult` smash).
- **Superpower #4 Bubble Guard (`bubble`)**: `14.0s` 2-hit crash shield with `0.65s` i-frames, `+1×` score multiplier, cyan→amber 3D bubble shield, and flex-scrolling `#power-picker-list`.
- **WebGL GPU Stability & Recovery**: Shared geometry/material/texture pooling + `disposeObject3DResources()` cleanup, adaptive mobile DPR (`<=1.75`) / shadow map (`1024×1024`) cap, and `webglcontextlost`/`webglcontextrestored`/`visibilitychange` auto-pause.
- **Randomized Openings & Treat Scheduling**: Randomized `0–150m` opening lanes/bones/obstacles past safe post-intro runway and per-branch anti-clump/anti-drought `TreatScheduleState` (`chicken`/`salmon` spacing windows).
- **2-Phase Hybrid Progressive Speed Curve**: Chill (`12→23→27`), Classic (`15→27.5→35`), and Turbo (`19→34→40`), `46 u/s` Zoomies cap, scaled turn windows, and `!segment.isQuickTurn` oncoming hazard hard guard.
- **Superpower #5 Slow-Mo Sniff (`slowmo`)**: `7.5s`, `0.52×` `worldDt` `timeScale`, `+2×` score mult.
- **Superpower #6 Floppy-Ear Glide (`glide`)**: `9.0s` high-altitude Sky Cruise at `y=3.65` clearing all 14 road obstacles, restored single-height overheads, Air<->Ground toggle & 1-swipe dive-to-slide, smooth camera elevation, `0.85s` expiry grace.
- **Superpower #7 Dachshund Burrow (`burrow`)**: `7.5s` Looney Tunes dirt-mound tunnel under all 15 `ObstacleKind`s incl. anvils, `+45×`/`+1` buried bone, `0.85s` Pop-Up Eruption grace.
- **Rare 601–750m Mega-Straight Band & Prestige #7 Floppy-Ear Glide Ordering**: Rare `'mega'` straight band (`601–750m`) in `STRAIGHT_STRETCH_BANDS`, with `burrow` at #6 (`100 🦴`) and `glide` at #7 prestige capstone (`150 🦴`).
- **Layer 2 Jumpable Rooftop Platforms**: Frequent 1–2 lane jumpable Rooftop Platforms (`y = 2.0`, Park Campers/Food Trailers/Wooden Decks & Canyon Boxcars/Sandstone Shelves, optional `5.5m` yellow-chevron front ramps, `>= 1` open ground lane always visible, forgiving side-graze stumble/bounce vs dead-center front crash).
- **Layer 3 Rare 140–260m High Skyways**: Elevated `y = 5.6` multi-segment High Skyways (`140–260m`, `>= 22m` turn clearance, `55%` ACME Super Trampoline / `45%` Glide-Only Secret Skyway with sky-blue rails & wing crests, shared-material auto-translucent `0.12 ⇄ 1.0` overhead fade, ~2× denser bones + dedicated Sky Salmon/Chicken independent of `TreatScheduleState`, and `+250×mult` / `+10 🦴` Golden Finish Arch jackpot).
- **Fullscreen Installable Mobile PWA**: `public/manifest.webmanifest` (relative GitHub Pages scope/start_url), network-first `public/sw.js` (registered in prod only), custom Totoro app icon PNG set (`public/icons/`), and mobile touch-lock/safe-area styling.
- **Off-Road Sunken S-Curve Secret Detours & MinigameHost**: Non-glowing, unlabelled off-road Park Garden Hedge Tunnel & Canyon ACME Gold Mine Cave (`3.8s` scenic S-curve dash dipping to `-2.2m`, split cooldown `450–650m` first / `450–600m` skipped / `850–1050m` played, `48m` exit runway) wired into pluggable `MinigameHost`.
- **Minigame #1: Long-Dog Snake (`src/minigames/LongDogSnake.ts`)**: `30s` / `12` target bones on an `11×11` DPR-scaled Canvas (`0.245 → 0.175s` step intervals, 2-step turn queue, strictly 2 front shoulder paws + 2 back rump paws with a smooth paw-free stretched middle torso).
- **Looney Tunes Continue, Game Over, Pause, Countdowns & Rat Tail**: `"SAVE TOTORO?!"` Continue flow (`2.5s` ACME mock commercial + escalating `[25, 50, 100, 200]` bone continue), `"THAT'S ALL, FOLKS!"` Game Over card, Looney Tunes `#pause-modal` (`"TIME OUT!"` preserving all `#pause-stats-card` IDs), unified frozen `3-2-1 GO!` resume countdowns (broadside wet-dog shake, 3/4 ear-scratch, `0.45s` fade-from-black on minigame exit), and pronounced tapered dachshund rat tail (main + burrow mound) with strict `0` yaw resets.
- **Minigame #2: Bone Bazooka Blast! (`src/minigames/BoneBazookaBlast.ts`)**: `50s` / `4,500` target score / `-4s` TNT bomb time penalty / expressive animated leaning foreground Totoro / non-repeating random rotation with Long-Dog Snake.
- **Procedural Multi-Mood Soundtrack (`src/audio/MusicManager.ts`)**: `114 BPM` menu lobby, `158`/`164 BPM` intense chase, `caught → continue` comedic loop + delayed 4-note muted-trombone sting, `144 BPM` ACME ad jingle, warm mid-register mix, and independent Music & SFX volume sliders in `#pause-modal`.
- **PWA `sw.js` Navigation Cache-Bypass & Pause Build Stamp**: Keep `public/sw.js` navigation cache-bypass (`no-cache`) and `#pause-modal` build stamp intact when present.
- **Stage 3 Moonlit Alley (`alley`) Complete**: Open 90° corners (`>= 11.5m` brownstone setback, low brick-and-iron junction parapets, `|x| = 9.2` closed dead-side courtyards), Layer 3 City Rooftops, Secret Brick Cellar Detour, Alley minigame themes, and `160 BPM` Midnight Noir Jazz soundtrack.
- **Full 35-Obstacle Zero-Overlap 3-Stage Identity**: Strictly disjoint obstacle rosters across Sunny Park (13), Red Rock Canyon (11), and Moonlit Alley (11) with zero cross-stage recycling.
- **Stage 4 Snowy Alps (`alps`) Complete**: Bright fresh packed-snow road + cream-ivory bones + 30-decal pooled snow paw prints, uphill→ridge→downhill alpine slopes with pitch-aligned capture/revive, 11 unique Alpine hazards (incl. belly-sliding penguins & falling icicles), Frozen Glacier Layer 3 Skyway + goofy ice-skating pose, unlabelled Secret Glacier Ice Cave Detour, Winter Minigame themes, and `162 BPM` Alpine Polka soundtrack.
- **Full 46-Obstacle Zero-Overlap Identity & Stage-Matched Painted Tunnel Turn Walls**: Strictly disjoint obstacle rosters across Sunny Park (13), Red Rock Canyon (11), Moonlit Alley (11), and Snowy Alps (11) with stage-matched painted tunnel walls across all 4 stages.
- **Fair Post-Turn Runways & Progressive Quick-Turn Combos**: 22–36m speed-scaled safe breathing runway after every 90° turn and minimal-obstacle progressive quick-turn combos (`isQuickTurn`).
- **Secret Detour "?" Mystery Cues**: Cached golden-yellow `?` road-arrow decals and chunky wooden `?` signposts at off-road detour forks across all 4 biomes (zero neon glow / zero "BONUS" text).
- **7-Superpower Lv 1→5 Upgrades & Distance-Tiered Charge**: Permanent Lv 1→5 upgrade curves in `#power-modal`, distance-tiered charge scaling (`35→40→45→50` at `2.5km / 5km / 7.5km`), Buried Treasure Burrow, and Sonic WOOF! `+1` bone combo identity.
- **2-Mode Relentless Pace & Solvable Endgame Escalation**: Streamlined 2-mode pace (`Classic 14.5→46` & `Turbo 18.5→52` with `+15%` score, legacy `chill→classic` migration) plus `computeEndgameIntensity` / `isObstacleRowSolvable` fair late-run obstacle escalation.
- **Tabbed `POWERS | BOOST PACKS` Shop**: Inside `#power-modal` with `1x/5x/10x` consumable packs, bulk discounts, and `{1,1,1}` starter gift.
- **Live Consumable Boosts**: `⚡ Instant Power Battery` (`#btn-use-battery`), `🍪 Golden Biscuit Continue` (`#btn-continue-biscuit`), and `🚀 500m Rocket Headstart` (`#btn-use-headstart`, ACME Rocket backpack, auto-turns, `42m` safe landing).
- **Polish Pillar 1 (Motion & Feel)**: Spring lane banking, exponential joint pose blending, damped squash-and-stretch springs, dynamic chase camera FOV & micro-shake.
- **Polish Pillar 2 (Visual Fidelity & Lighting)**: Living eye blinking & breathing across all 5 breeds, 3-point 4-biome cartoon rim lighting, height-responsive contact shadows, Showcase Pedestal, and unified 180-vertex biome motes.
- **Polish Pillar 3 (Cohesive UI Motion & Looney Tunes Dog Medallions)**: Cohesive springy tactile UI motion, rolling score/bone counters, and authentic classic Looney Tunes pop-out concentric-bullseye WebP Dog Portrait Medallions.
- **Regular-Bone Floating Popup Removal (`dff791a`)**: Regular-bone floating number popups removed while preserving original bone pickup sparkles & instant bone disappearance on main road and Secret Detours.
- **11-Accessory Per-Breed 3D Fit & Ear Modes (`3b1fab2`)**: All 11 wardrobe accessories per-breed 3D fit + breed-specific ear modes (`normal` / `tucked` / `cutout` grommets) with strictly shared GPU resources (`disposedShared = 0`).
- **8 Universal Skins Per-Breed Sculpt & Fit (`d4457e1`)**: All 8 Universal Skins sculpted per-breed fit (Night's Watch shaggy fur mantle & brooding brows, snug Hot Dog bun w/ mustard & ketchup, wide Super-Pup cape, Sweater, Tuxedo, Dappled, 24K Golden) with right-handed upward cape/cloak lift and split twin rear hem drapes.

---

## 5. End-of-Task Workflow

At the end of every feature, tweak, or bug fix:
1. Run `npm run build` (`tsc && vite build`) and verify zero TypeScript or Vite build errors.
2. Update `GAME_LOG.md` (File Map, affected sections, and Recent Changes), revising or removing any details that are no longer accurate.
3. Stage and create one clean, descriptive git commit (and push to `main` when requested).
