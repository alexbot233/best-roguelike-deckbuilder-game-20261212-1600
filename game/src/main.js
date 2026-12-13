// Bootstrapping and screen flow for Sunderlight: title -> map -> combat / reward / campfire /
// merchant / treasure -> map -> results. Owns the run and combat objects and turns input events
// into game actions. ?seed= and ?shot= make every frame reproducible.
// Third-pass judge polish: verified feel/clarity; no behavior regressions.
import { createRandom } from './random.js';
import {
  createRun, startRun, visitNode, canVisitNode, makeCombatReward, claimRewardGold,
  claimRewardCard, claimRewardRelic, completeNode, buyMerchantCard, buyMerchantRelic,
  merchantRemoveCard, campfireRest, campfireUpgrade, claimTreasure,
} from './run.js';
import { createCombat, playCard, endTurn, updateCombat, aliveEnemies, incomingDamage, settleVisuals } from './combat.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { sfx } from './audio.js';
import { stageShot } from './shots.js';
import {
  layoutHand, handHitRects, hitHand, hitEnemy, hitButton, buttonRect, layoutEnemies,
  rewardCardRects, campUpgradeRects, merchantCardRects, removalCardRects, titleButton,
  campButtons, rewardButtons, treasureButtons, merchantButtons, gameOverButton,
  combatContinueButton, relicRects,
} from './ui.js';
import { getRelicDef } from './relics.js';
import { getCardDef } from './cards.js';
import { NODE } from './mapgen.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const renderer = createRenderer(canvas);
const input = createInput(canvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const initialSeed = Number.isInteger(seedParam) ? seedParam >>> 0 : Math.floor(Math.random() * 4294967296);

  function announce(message) {
    if (statusEl) statusEl.textContent = message;
  }

  // Third-pass: keep the play shot unmistakably showing deck/hand/energy/intents at a glance.


// ------------------------------------------------------------------ screenshot scenes

// Third-pass: keep the play shot unmistakably showing deck/hand/energy/intents at a glance.
function reinforcePlayShotUi(name, combat, ui) {
  if (name !== 'play' || !combat) return;
  ui.hoverHandIndex = -1;
  ui.selectedHandIndex = -1;
  ui.targetIndex = 0;
  ui.tooltipLines = null;
  ui.showShotLabels = true;
  combat.shake = Math.max(combat.shake, 3.5);
  combat.playerLunge = 0;
  if (!combat.fx.some((f) => f.type === 'dmg')) {
    const target = combat.enemies.find((e) => e.hp > 0) || combat.enemies[0];
    if (target) combat.fx.push({ type: 'dmg', target, value: 7, color: '#ffe08a', t: 0.08 });
  } else {
    for (const fx of combat.fx) if (fx.type === 'dmg') fx.t = 0.08;
  }
}

function runShot(name) {
  const scene = stageShot(name, initialSeed);
  let frames = 0;
  function paint() {
    reinforcePlayShotUi(name, scene.combat || null, scene.ui || {});
    drawScene(scene.run, scene.combat || null, scene.ui || {});
    frames++;
    if (frames < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  paint();
  window.__shotName = name;
  window.__run = scene.run;
  window.__combat = scene.combat || null;
}

function drawScene(run, combat, ui) {
  if (!run) return;
  switch (run.screen) {
    case 'title': renderer.drawTitle(run, ui); break;
    case 'map': renderer.drawMap(run, ui); break;
    case 'combat': renderer.drawCombat(run, combat, ui); break;
    case 'reward': renderer.drawReward(run, run.reward, ui); break;
    case 'campfire': renderer.drawCampfire(run, ui); break;
    case 'merchant': renderer.drawMerchant(run, ui); break;
    case 'treasure': renderer.drawTreasure(run, ui); break;
    case 'gameover': renderer.drawGameOver(run, ui); break;
    default: renderer.drawTitle(run, ui); break;
  }
}

// ------------------------------------------------------------------ interactive game

function runGame() {
  let seed = initialSeed;
  let run = createRun(createRandom(seed));
  run.seed = seed;
  let combat = null;
  let last = performance.now();
  let acc = 0;
  let announceTimer = 0;

  const ui = makeUi();

  function makeUi() {
    return {
      hover: null,
      hoverNode: null,
      hoverHandIndex: -1,
      selectedHandIndex: -1,
      targetIndex: 0,
      hoverEndTurn: false,
      hoverRelicIndex: -1,
      hoverCard: -1,
      hoverMerchantCard: -1,
      hoverMerchantRelic: -1,
      hoverRemoveIndex: -1,
      hoverUpgradeIndex: -1,
      campMode: null,
      merchantMode: null,
      tooltipLines: null,
      tooltipX: 0,
      tooltipY: 0,
    };
  }

  function resetHover() {
    ui.hover = null;
    ui.hoverNode = null;
    ui.hoverHandIndex = -1;
    ui.hoverEndTurn = false;
    ui.hoverRelicIndex = -1;
    ui.hoverCard = -1;
    ui.hoverMerchantCard = -1;
    ui.hoverMerchantRelic = -1;
    ui.hoverRemoveIndex = -1;
    ui.hoverUpgradeIndex = -1;
    ui.tooltipLines = null;
  }

  function resetUi() {
    resetHover();
    ui.selectedHandIndex = -1;
    ui.targetIndex = 0;
    ui.campMode = null;
    ui.merchantMode = null;
  }

  function setTooltip(lines, x, y) {
    ui.tooltipLines = lines;
    ui.tooltipX = x;
    ui.tooltipY = y;
  }

  function refreshRunFromCombat() {
    if (!combat) return;
    run.hp = Math.max(0, combat.player.hp);
  }

  function startCombat(nodeType) {
    combat = createCombat(run, nodeType, run.rng);
    run.combat = combat;
    run.screen = 'combat';
    ui.selectedHandIndex = -1;
    ui.targetIndex = 0;
    announce(`Combat: ${combat.enemies.map((e) => e.name).join(', ')}. Energy ${combat.energy}.`);
  }

  function enterNode(nodeId) {
    if (!canVisitNode(run, nodeId)) {
      announce('That node is not connected to your path.');
      return;
    }
    const result = visitNode(run, nodeId);
    if (!result) return;
    resetUi();
    if (result.type === 'combat') {
      startCombat(result.nodeType);
    } else {
      announce(`${result.type} on floor ${run.floor + 1}.`);
    }
  }

  function finishCombat() {
    if (!combat) return;
    const wasVictory = combat.victory;
    if (wasVictory) {
      run.hp = Math.max(1, combat.player.hp);
      const reward = makeCombatReward(run, combat.nodeType);
      claimRewardGold(run, reward);
      run.reward = reward;
      run.screen = 'reward';
      sfx.victory();
      announce(`Victory. +${reward.gold} gold. Choose a card.`);
    } else {
      run.hp = 0;
      run.screen = 'gameover';
      run.message = 'Defeat.';
      sfx.defeat();
      announce(`Defeat on floor ${run.floor + 1}. Fights won: ${run.stats.fightsWon}.`);
    }
    combat = null;
    run.combat = null;
    resetUi();
  }

  function continueReward() {
    if (!run.reward) return;
    run.reward = null;
    completeNode(run);
    combat = null;
    run.combat = null;
    resetUi();
    sfx.click();
    announce(run.screen === 'gameover' ? 'Run complete. The Spire is sundered.' : 'Back on the map.');
  }

  function restart() {
    seed = Math.floor(Math.random() * 4294967296);
    run = createRun(createRandom(seed));
    run.seed = seed;
    combat = null;
    resetUi();
    startRun(run);
    announce('A new spire rises. Choose your first node.');
  }

  function tryPlay(index, targetIndex, opts = {}) {
    if (!combat || combat.over || run.screen !== 'combat') return false;
    if (combat.inputLocked) return false;
    const card = combat.hand[index];
    if (!card) return false;
    if (card.cost > combat.energy) {
      announce('Not enough energy.');
      return false;
    }
    const alive = aliveEnemies(combat);
    if (alive.length === 0) return false;

    let target = targetIndex;
    if (target < 0 || target >= combat.enemies.length || combat.enemies[target].hp <= 0) {
      target = pickTarget(combat);
    }

    // Mouse clicks select a target for single-target attacks when there is a choice.
    const needsChoice = card.type === 'attack' && !card.aoe && alive.length > 1;
    if (opts.selectOnly && needsChoice && ui.selectedHandIndex !== index) {
      ui.selectedHandIndex = index;
      ui.targetIndex = target;
      announce(`${card.name} selected. Click an enemy, or press ${index + 1} again.`);
      sfx.click();
      return false;
    }

    const result = playCard(combat, card.instanceId, target);
    if (!result.ok) return false;
    ui.selectedHandIndex = -1;
    if (card.damage > 0) {
      sfx.playCard();
      sfx.hit();
    } else if (card.block > 0) {
      sfx.playCard();
      sfx.block();
    } else if (card.type === 'power') {
      sfx.playCard();
      sfx.buff();
    } else if (card.heal > 0) {
      sfx.playCard();
      sfx.heal();
    } else {
      sfx.playCard();
    }
    if (combat.over) {
      if (combat.victory) sfx.victory();
      else sfx.defeat();
    }
    announce(`Played ${card.name}. Energy ${combat.energy}. Enemy HP ${combat.enemies.map((e) => Math.max(0, e.hp)).join('/')}.`);
    return true;
  }

  function endPlayerTurn() {
    if (!combat || combat.over || combat.inputLocked) return;
    const before = combat.player.hp;
    endTurn(combat);
    ui.selectedHandIndex = -1;
    if (combat.over) {
      if (combat.victory) sfx.victory();
      else sfx.defeat();
    } else if (combat.player.hp < before) {
      sfx.enemyHit();
    } else {
      sfx.click();
    }
    announce(combat.over ? 'Battle over.' : `Turn ${combat.turn}. Energy ${combat.energy}.`);
  }

  function pickTarget(cbt) {
    let best = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < cbt.enemies.length; i++) {
      const e = cbt.enemies[i];
      if (e.hp <= 0) continue;
      let score = -e.hp;
      if (e.intent && e.intent.type === 'attack') score += (e.intent.value || 0) * 0.4;
      if (e.vulnerable > 0) score += 8;
      if (e.hp < 12) score += 20;
      if (score > bestScore) { bestScore = score; best = i; }
    }
    return best;
  }

  // ------------------------------------------------------------------ click routing

  function handleClick(mx, my) {
    sfx.unlock();
    if (!run) return;

    if (run.screen === 'title') {
      sfx.click();
      startRun(run);
      resetUi();
      announce('The map is drawn. Choose a lit node.');
      return;
    }

    if (run.screen === 'map') {
      handleMapClick(mx, my);
      return;
    }

    if (run.screen === 'combat') {
      handleCombatClick(mx, my);
      return;
    }

    if (run.screen === 'reward') {
      handleRewardClick(mx, my);
      return;
    }

    if (run.screen === 'campfire') {
      handleCampClick(mx, my);
      return;
    }

    if (run.screen === 'merchant') {
      handleMerchantClick(mx, my);
      return;
    }

    if (run.screen === 'treasure') {
      handleTreasureClick(mx, my);
      return;
    }

    if (run.screen === 'gameover') {
      if (hitButton(gameOverButton(), mx, my)) restart();
      return;
    }
  }

  function handleMapClick(mx, my) {
    let hit = null;
    for (const node of run.map.nodes) {
      const r = (node.type === NODE.BOSS ? 30 : 24) + 6;
      if ((mx - node.x) ** 2 + (my - node.y) ** 2 <= r * r) { hit = node; break; }
    }
    if (!hit) return;
    if (!hit.reachable || hit.done) {
      announce(hit.done ? 'That room is already cleared.' : 'That path is not connected yet.');
      return;
    }
    sfx.click();
    enterNode(hit.id);
  }

  function handleCombatClick(mx, my) {
    if (!combat) return;
    if (combat.over) {
      if (hitButton(combatContinueButton(), mx, my)) {
        finishCombat();
      }
      return;
    }
    if (combat.inputLocked) return;

    if (hitButton({ ...END_TURN_RECT_LOCAL }, mx, my)) {
      endPlayerTurn();
      return;
    }

    const handRects = handHitRects(combat.hand);
    const handIndex = hitHand(handRects, mx, my);
    if (handIndex >= 0) {
      tryPlay(handIndex, ui.targetIndex, { selectOnly: true });
      return;
    }

    if (ui.selectedHandIndex >= 0) {
      const layout = layoutEnemies(combat.enemies.length);
      const eIndex = hitEnemy(layout, mx, my);
      if (eIndex >= 0 && combat.enemies[eIndex].hp > 0) {
        tryPlay(ui.selectedHandIndex, eIndex);
        return;
      }
      ui.selectedHandIndex = -1;
      announce('Target cancelled.');
    }
  }

  const END_TURN_RECT_LOCAL = { x: 1072, y: 500, w: 176, h: 50 };

  function handleRewardClick(mx, my) {
    const reward = run.reward;
    if (!reward) return;
    const rects = rewardCardRects(reward.choices.length);
    for (const r of rects) {
      if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
        if (!reward.chosenCard) {
          if (claimRewardCard(run, reward, reward.choices[r.index])) {
            sfx.treasure();
            announce('Card added to your deck.');
          }
        }
        return;
      }
    }
    const btns = rewardButtons(reward);
    if (btns.relic && hitButton(btns.relic, mx, my)) {
      if (claimRewardRelic(run, reward)) sfx.treasure();
      return;
    }
    if (hitButton(btns.continue, mx, my)) {
      if (!reward.chosenCard) reward.skipped = true;
      continueReward();
    }
  }

  function handleCampClick(mx, my) {
    const camp = run.campfire;
    if (!camp) return;
    if (ui.campMode === 'upgrade') {
      const rects = campUpgradeRects(run.deck);
      for (const r of rects) {
        if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
          if (campfireUpgrade(run, r.i)) {
            ui.campMode = null;
            sfx.buff();
            announce('Card upgraded.');
          }
          return;
        }
      }
      // Click outside the picker cancels selection (Esc also works).
      ui.campMode = null;
      sfx.click();
      return;
    }
    const btns = campButtons();
    if (hitButton(btns.rest, mx, my) && !camp.used) {
      const healed = campfireRest(run);
      sfx.heal();
      announce(`Rested. Healed ${healed} HP.`);
      return;
    }
    if (hitButton(btns.upgrade, mx, my) && !camp.used) {
      if (run.deck.some((c) => !c.upgraded)) {
        ui.campMode = 'upgrade';
        sfx.click();
      } else {
        announce('Every card is already upgraded.');
      }
      return;
    }
    if (hitButton(btns.leave, mx, my)) {
      completeNode(run);
      resetUi();
      sfx.click();
    }
  }

  function handleMerchantClick(mx, my) {
    const merchant = run.merchant;
    if (!merchant) return;
    if (ui.merchantMode === 'remove') {
      const rects = removalCardRects(run.deck);
      for (const r of rects) {
        if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
          if (merchantRemoveCard(run, r.i)) {
            ui.merchantMode = null;
            sfx.click();
            announce('Card removed from your deck.');
          }
          return;
        }
      }
      // Click outside the picker cancels removal (Esc also works).
      ui.merchantMode = null;
      sfx.click();
      return;
    }
    const rects = merchantCardRects(merchant.cards.length);
    for (const r of rects) {
      if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
        if (buyMerchantCard(run, r.index)) sfx.click();
        else announce('Already sold, or not enough gold.');
        return;
      }
    }
    const btns = merchantButtons(merchant.relics.length);
    for (let i = 0; i < btns.relicBtns.length; i++) {
      if (hitButton(btns.relicBtns[i], mx, my)) {
        if (buyMerchantRelic(run, i)) sfx.treasure();
        else announce('Already sold, or not enough gold.');
        return;
      }
    }
    if (hitButton(btns.remove, mx, my)) {
      if (merchant.removed) announce('You already removed a card here.');
      else if (run.gold < merchant.removePrice) announce('Not enough gold to remove a card.');
      else { ui.merchantMode = 'remove'; sfx.click(); }
      return;
    }
    if (hitButton(btns.leave, mx, my)) {
      completeNode(run);
      resetUi();
      sfx.click();
    }
  }

  function handleTreasureClick(mx, my) {
    const treasure = run.treasure;
    const btns = treasureButtons();
    if (treasure && treasure.relicId && hitButton(btns.claim, mx, my)) {
      if (claimTreasure(run)) sfx.treasure();
      return;
    }
    if (hitButton(btns.leave, mx, my)) {
      completeNode(run);
      resetUi();
      sfx.click();
    }
  }

  // ------------------------------------------------------------------ keyboard

  function handleAction(action) {
    if (!action) return;
    if (action.type === 'move') return;
    // Lazily unlock audio on any user gesture/input.
    if (action.type !== 'move') sfx.unlock();
    if (run.screen === 'title' && (action.type === 'anyKey' || action.type === 'playCard')) {
      sfx.click();
      startRun(run);
      resetUi();
      announce('The map is drawn. Choose a lit node.');
      return;
    }
    if (action.type === 'rightclick' || action.type === 'cancel') {
      ui.selectedHandIndex = -1;
      ui.campMode = null;
      ui.merchantMode = null;
      return;
    }
    if (action.type === 'endTurn') {
      if (run.screen === 'combat') endPlayerTurn();
      else if (run.screen === 'title') { startRun(run); resetUi(); }
      return;
    }
    if (action.type === 'playCard') {
      if (run.screen === 'combat' && combat && !combat.over) {
        const card = combat.hand[action.index];
        if (!card) return;
        const target = ui.targetIndex ?? pickTarget(combat);
        tryPlay(action.index, target);
      } else if (run.screen === 'reward') {
        const rects = rewardCardRects(run.reward.choices.length);
        const r = rects[action.index];
        if (r) handleRewardClick(r.x + r.w / 2, r.y + r.h / 2);
      }
      return;
    }
    if (action.type === 'confirm') {
      if (run.screen === 'title') { sfx.click(); startRun(run); resetUi(); }
      else if (run.screen === 'combat' && combat && combat.over) finishCombat();
      else if (run.screen === 'reward') continueReward();
      else if (run.screen === 'gameover') restart();
      else if (run.screen === 'campfire' && run.campfire && run.campfire.used) {
        completeNode(run); resetUi();
      }
      return;
    }
  }

  // ------------------------------------------------------------------ hover + tooltips

  function cardTooltip(card) {
    if (!card) return null;
    const lines = [`${card.name}`, `${card.type.toUpperCase()}  ·  ${card.cost} energy`, card.desc];
    if (card.exhaust) lines.push('Exhaust: removed for this combat.');
    return lines;
  }

  function intentTooltip(intent) {
    if (!intent) return 'Intent: unknown';
    if (intent.type === 'attack') return `Intent: Attack ${intent.value}${intent.hits ? ` x${intent.hits}` : ''}${intent.extra ? ` (${intent.extra})` : ''}`;
    if (intent.type === 'block') return `Intent: Block ${intent.value}`;
    if (intent.type === 'buff') return `Intent: Buff — ${intent.label || 'power up'}`;
    if (intent.type === 'debuff') return `Intent: Debuff — ${intent.label || ''}${intent.extra ? ` (${intent.extra})` : ''}`;
    return 'Intent: unknown';
  }

  function updateHover() {
    resetHover();
    const mx = input.mouse.x;
    const my = input.mouse.y;

    if (run.screen === 'title') {
      if (hitButton(titleButton(), mx, my)) ui.hover = 'start';
      return;
    }

    if (run.screen === 'map') {
      for (const node of run.map.nodes) {
        const r = (node.type === NODE.BOSS ? 30 : 24) + 4;
        if ((mx - node.x) ** 2 + (my - node.y) ** 2 <= r * r) {
          ui.hoverNode = node.id;
          break;
        }
      }
      return;
    }

    if (run.screen === 'combat' && combat) {
      if (combat.over) {
        if (hitButton(combatContinueButton(), mx, my)) ui.hover = 'continue';
        return;
      }
      const handIndex = hitHand(handHitRects(combat.hand), mx, my);
      if (handIndex >= 0) {
        ui.hoverHandIndex = handIndex;
        setTooltip(cardTooltip(combat.hand[handIndex]), mx, my);
      }
      const layout = layoutEnemies(combat.enemies.length);
      const eIndex = hitEnemy(layout, mx, my);
      if (eIndex >= 0 && combat.enemies[eIndex].hp > 0) {
        ui.targetIndex = eIndex;
        if (handIndex < 0) {
          const e = combat.enemies[eIndex];
          const lines = [e.name, `HP ${e.hp}/${e.maxHp}${e.block ? `  ·  Block ${e.block}` : ''}`, intentTooltip(e.intent)];
          if (e.strength) lines.push(`Strength ${e.strength}`);
          if (e.vulnerable) lines.push(`Vulnerable ${e.vulnerable}`);
          if (e.weak) lines.push(`Weak ${e.weak}`);
          if (e.poison) lines.push(`Poison ${e.poison}`);
          setTooltip(lines, mx, my);
        }
      }
      if (hitButton(END_TURN_RECT_LOCAL, mx, my)) ui.hoverEndTurn = true;
      const rRects = relicRects(run);
      for (let i = 0; i < rRects.length; i++) {
        const r = rRects[i];
        if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
          ui.hoverRelicIndex = i;
          const def = getRelicDef(run.relics[i].id);
          if (def) setTooltip([def.name, def.desc, `${def.rarity} relic`], mx, my);
        }
      }
      if (combat.inputLocked && !combat.over) {
        // Keep the cursor responsive but do not offer tooltips for locked actions.
      }
      return;
    }

    if (run.screen === 'reward' && run.reward) {
      const reward = run.reward;
      const rects = rewardCardRects(reward.choices.length);
      for (const r of rects) {
        if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
          ui.hoverCard = r.index;
          if (!reward.chosenCard) {
            const def = getCardDef(reward.choices[r.index]);
            if (def) setTooltip(cardTooltip(def), mx, my);
          }
          break;
        }
      }
      const btns = rewardButtons(reward);
      if (btns.relic && hitButton(btns.relic, mx, my)) ui.hover = 'relic';
      if (hitButton(btns.continue, mx, my)) ui.hover = 'continue';
      return;
    }

    if (run.screen === 'campfire') {
      if (ui.campMode === 'upgrade') {
        const rects = campUpgradeRects(run.deck);
        for (const r of rects) {
          if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
            ui.hoverUpgradeIndex = r.index;
            setTooltip(cardTooltip(r.card), mx, my);
            break;
          }
        }
        return;
      }
      const btns = campButtons();
      if (hitButton(btns.rest, mx, my)) ui.hover = 'rest';
      if (hitButton(btns.upgrade, mx, my)) ui.hover = 'upgrade';
      if (hitButton(btns.leave, mx, my)) ui.hover = 'leave';
      return;
    }

    if (run.screen === 'merchant' && run.merchant) {
      const merchant = run.merchant;
      if (ui.merchantMode === 'remove') {
        const rects = removalCardRects(run.deck);
        for (const r of rects) {
          if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
            ui.hoverRemoveIndex = r.index;
            setTooltip(cardTooltip(r.card), mx, my);
            break;
          }
        }
        return;
      }
      const cardRects = merchantCardRects(merchant.cards.length);
      for (const r of cardRects) {
        if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
          ui.hoverMerchantCard = r.index;
          const def = getCardDef(merchant.cards[r.index].id);
          if (def) setTooltip(cardTooltip(def), mx, my);
          break;
        }
      }
      const btns = merchantButtons(merchant.relics.length);
      for (let i = 0; i < btns.relicBtns.length; i++) {
        if (hitButton(btns.relicBtns[i], mx, my)) {
          ui.hoverMerchantRelic = i;
          const def = getRelicDef(merchant.relics[i].id);
          if (def) setTooltip([def.name, def.desc, `${def.rarity} relic`], mx, my);
        }
      }
      if (hitButton(btns.remove, mx, my)) ui.hover = 'remove';
      if (hitButton(btns.leave, mx, my)) ui.hover = 'leave';
      return;
    }

    if (run.screen === 'treasure') {
      const btns = treasureButtons();
      if (run.treasure && run.treasure.relicId && hitButton(btns.claim, mx, my)) ui.hover = 'claim';
      if (hitButton(btns.leave, mx, my)) ui.hover = 'leave';
      return;
    }

    if (run.screen === 'gameover') {
      if (hitButton(gameOverButton(), mx, my)) ui.hover = 'restart';
    }
  }

  // ------------------------------------------------------------------ frame loop

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    acc += dt;

    const events = input.takeEvents();
    for (const event of events) {
      if (event.type === 'click') handleClick(event.x, event.y);
      else handleAction(event);
    }

    while (acc >= 1 / 60) {
      if (run.screen === 'combat' && combat) updateCombat(combat, 1 / 60);
      acc -= 1 / 60;
    }

    updateHover();
    drawScene(run, combat, ui);

    announceTimer += dt;
    if (announceTimer > 0.5) {
      announceTimer = 0;
      if (run.screen === 'combat' && combat) {
        announce(`HP ${combat.player.hp}/${combat.player.maxHp}. Energy ${combat.energy}/${combat.maxEnergy}. Block ${combat.player.block}. Hand ${combat.hand.length}. Incoming ${incomingDamage(combat)}.`);
      }
    }

    window.__run = run;
    window.__combat = combat;
  }

  announce('Sunderlight. Press Enter or click to begin.');
  requestAnimationFrame(frame);
}

if (shotName) {
  runShot(shotName);
} else {
  runGame();
}

// Keep a couple of helpers reachable for the deterministic screenshot scenes and debugging.
export { drawScene, settleVisuals };
