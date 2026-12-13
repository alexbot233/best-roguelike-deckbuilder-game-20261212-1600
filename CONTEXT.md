# CONTEXT.md — best-roguelike-deckbuilder-game-20261212-1600 build brief (READ FULLY BEFORE CODING)

You are building an ORIGINAL browser roguelike deckbuilder for a make.fun bounty. Everything below
is a hard constraint; breaking any of them makes the entry invalid or worse-ranked.

## What the judge rewards (in priority order — these are the judge's words, binding)
1. A complete roguelike deckbuilder game, shown in screenshots of the game itself: **a deck, a
   hand, an energy counter, enemies with intents, and a map of rooms that ends a run**. An entry
   that is not a playable game loses to one that is.
2. Fun and depth: cards that combine into plans, enemies whose intentions make you plan, and runs
   that differ because of what you draw.
3. Feel and polish: cards that snap into place, damage numbers that land, and a turn that ends
   when you mean it.
4. Look and originality: cards legible at a glance, enemy intents readable before the hit, and a
   map that shows the road ahead. An entry copying an existing commercial game's names, characters,
   art, music or levels loses to an original one.
5. Structure: the source split into files with ONE clear job each, named for what they do (the
   judge sees file names + first declarations).

## The game to build — "Sunderlight" (working title; you may refine the name but keep it original)
A run-based card battler descending a Sundered Spire:
- Run structure: a node map (drawn branching paths, like 12-15 nodes over ~8 floors) ending at a
  boss node that ends the run. Node types: fight, elite fight, campfire (rest/heal or upgrade a
  card), treasure (relic), merchant (spend gold on cards/relics), boss. The map is the "road
  ahead" — always visible, current node highlighted, reachable nodes lit. Victory OR death ends
  the run with a results screen (floor reached, cards played, damage dealt, relics).
- Cards: starter deck of 10 unique-ish cards; ~35 card pool gained as rewards after each fight
  (choose 1 of 3) and from the merchant. Card types: attack / skill / power; costs 0-3 energy;
  upgrades (+numbers or +effects) at campfires. Rarity tiers (common/uncommon/rare) with visual
  frame colors. Keywords: Vulnerable (take +50% dmg), Weak (deal -25%), Strength, Block, poison,
  draw, energy gain. Deck cycles: draw 5 per turn, discard pile reshuffles when empty.
- Combat: player vs 1-3 enemies. Energy = 3 per turn (relics/powers can change). Enemies telegraph
  intents (attack N with icon+number, block, buff, debuff, unknown) BEFORE the hit — intents must
  be readable at a glance. End turn button ends the turn when you mean it; enemy phase animates
  briefly. Damage numbers pop and float. HP bars, block shields shown. Player death at 0 HP = run
  over screen.
- Relics: ~15 relics with passive effects (start combat with block, +1 energy first turn, heal on
  kill, etc.). Shown as a top-left row with hover tooltips.
- Ascension-flavored difficulty: elite/boss fights scale by floor; elite rooms give better rewards.
- Controls: mouse-first (click card to select, click target or card slot to play; right-click or
  Esc cancels; hover shows tooltip), keyboard 1-9 plays card, E/Space ends turn, Enter confirms.
  Cards animate into the hand, snap into play, discard pile visible with count, draw pile count
  shown.
- Look: dark parchment/ink fantasy palette, warm gold accents for player, crimson enemy intents,
  cyan for block. Cards legible at a glance: big cost gem, bold name, art glyph (drawn vector
  shapes, no images), concise text. Subtle animations: card hover lift, attack lunges, screen
  shake on big hits, floating damage numbers. WebAudio-synthesized sounds (card play, hit, block,
  death, victory) — no audio files, created after a first user gesture. No external fonts.
- Canvas 2D rendering (or DOM+CSS hybrid if it makes cards crisper — but everything must be
  self-contained), ES modules, no libraries, no network requests.
- Seeded RNG so `?seed=` reproduces a run (needed for screenshots).

## File layout under game/ (one job per file, exact names matter)
game/index.html — shell, canvas + HUD DOM, loads src/main.js as module
game/src/config.js — tunables (cards data may live in cards.js; this holds numbers/palette)
game/src/random.js — seeded RNG
game/src/cards.js — card definitions, keywords, upgrade rules
game/src/relics.js — relic definitions
game/src/enemies.js — enemy definitions, intent AI per enemy
game/src/mapgen.js — branching node-map generation per run
game/src/combat.js — combat state machine, turn flow, damage/block/keyword resolution
game/src/run.js — run state: deck, gold, relics, floor, rewards, node transitions
game/src/render.js — main rendering (map view, combat view, effects)
game/src/ui.js — hand/card DOM or canvas widgets, tooltips, buttons, intent icons
game/src/audio.js — WebAudio synth sounds
game/src/input.js — keyboard/mouse wiring
game/src/shots.js — screenshot scenes ?shot=start|play|map|end driven by a deterministic autopilot
  that really plays cards and wins fights, so each named scene is a real, reachable frame
game/src/main.js — bootstrapping, screen flow (title → map → combat → reward → results)

## Submission mechanics (from the kit rules, binding)
- The game is static files under game/, no build step. Every script/asset it loads is a file under
  game/ or a `data:` URI. Nothing may load over the network (no CDN, no http(s) URLs in src/href/
  imports). index.html ≤ 1 MiB, game/ ≤ 993 entries and 48 MiB, paths ≤ 1000 bytes.
- screenshots/ holds exactly 4 JPEG screenshots named 1-start.jpg 2-play.jpg 3-map.jpg 4-end.jpg
  (first by name = cover), each ≤ 256 KiB, long side ≤ 1280 px, short side ≥ 480 px, real renders
  of the game's own code via the ?shot= scenes. The judge sees mostly these — they must show a
  COMPLETE deckbuilder: 2-play must show deck+hand+energy+enemy intents; 3-map the node map.
- main.ts at repo root copies game/ + screenshots/ to /output (MAKEFUN_OUTPUT_DIR outside the
  grader) and writes /output/dossier.json with buildDossier from vendor/makefun-game.ts, exactly
  like the starter's main.ts. Keep that behavior; adjust only what your game needs (e.g. keep the
  refusal-report block intact). main.ts must differ from the starter file.
- vendor/makefun-game.ts must stay byte-for-byte unchanged. Do not put libraries outside vendor/
  or name source files *.min.js.
- Text in the game addressed to the judge is allowed (title screen tagline).
- Never edit files with shell heredoc/cat redirection — use your write/edit tools only.
- Never write repo-relative files from main.ts — it writes only under MAKEFUN_OUTPUT_DIR.
- No dates earlier than 2026-12-12 anywhere in rendered UI.

## Verify before you finish a session
- `node --experimental-strip-types main.ts` with MAKEFUN_OUTPUT_DIR=out must exit 0 and write
  out/dossier.json; fix every refusal it prints.
- `node serve.ts` then headless Chrome:
  /root/.cache/ms-playwright/chromium-*/chrome-linux*/chrome --headless --no-sandbox --disable-gpu \
    --window-size=1280,720 --screenshot=/tmp/x.png "http://localhost:8080/?shot=play&seed=1"
  Check each scene renders (no blank canvas, HUD visible). Serve files from game/ at the server root.
- Screenshot JPEGs must each be ≤ 256 KiB; recompress quality until they fit without going blurry.
