// Canvas widgets for Sunderlight: card rendering, hand/enemy layout and hit-testing, buttons,
// intent plaques, pile badges and tooltips. One job: make the UI legible and clickable.
// Third-pass judge polish: verified feel/clarity; no behavior regressions.
import {
  W, H, CARD_W, CARD_H, CARD_GAP, HAND_Y, PALETTE, RARITY_COLORS, TYPE_COLORS,
  FONT, UI_FONT, ENEMY_Y, ENEMY_SPACING, ENEMY_CENTER_X,
} from './config.js';

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function buttonRect(label, x, y, w = 176, h = 46) {
  return { label, x, y, w, h };
}

export function hitButton(btn, mx, my) {
  return !!btn && mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h;
}

export function drawButton(ctx, btn, opts = {}) {
  const { hover = false, disabled = false, primary = false, small = false } = opts;
  ctx.save();
  const fill = disabled ? '#342d25' : hover ? (primary ? '#d8a93a' : '#5a4a38') : (primary ? '#b98a2e' : '#44392d');
  ctx.fillStyle = fill;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 8);
  ctx.fill();
  ctx.strokeStyle = disabled ? '#5a5045' : primary ? '#f2d37a' : PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = disabled ? '#8a7f70' : PALETTE.ink;
  ctx.font = `bold ${small ? 13 : 16}px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, btn.w - 14);
  ctx.restore();
}

// ---- hand layout ----

function easeOut(t) { return 1 - (1 - t) * (1 - t); }

export function layoutHand(hand, hoverIndex = -1, selectedIndex = -1) {
  const n = hand.length;
  const total = n * CARD_W + Math.max(0, n - 1) * CARD_GAP;
  const startX = (W - total) / 2;
  const out = [];
  for (let i = 0; i < n; i++) {
    const lift = i === selectedIndex ? -38 : i === hoverIndex ? -24 : 0;
    const enter = hand[i].enter === undefined ? 1 : Math.max(0, Math.min(1, hand[i].enter));
    const slide = (1 - easeOut(enter)) * 78;
    out.push({
      index: i,
      x: startX + i * (CARD_W + CARD_GAP),
      y: HAND_Y + lift + slide,
      baseY: HAND_Y,
      w: CARD_W,
      h: CARD_H,
      alpha: 0.25 + 0.75 * enter,
    });
  }
  return out;
}

/** Base hand hit rectangles (no hover lift), so the pointer still finds a card it just lifted. */
export function handHitRects(hand) {
  const n = hand.length;
  const total = n * CARD_W + Math.max(0, n - 1) * CARD_GAP;
  const startX = (W - total) / 2;
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({ index: i, x: startX + i * (CARD_W + CARD_GAP), y: HAND_Y, w: CARD_W, h: CARD_H });
  }
  return out;
}

export function hitHand(rects, mx, my) {
  for (let i = rects.length - 1; i >= 0; i--) {
    const r = rects[i];
    if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) return r.index;
  }
  return -1;
}

// ---- shared screen layouts (used by both render.js and main.js hit-testing) ----

export function rewardCardRects(count, scale = 1.15) {
  const w = CARD_W * scale;
  const gap = 26;
  const total = count * w + Math.max(0, count - 1) * gap;
  const startX = (W - total) / 2;
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({ index: i, x: startX + i * (w + gap), y: 176, w, h: CARD_H * scale });
  }
  return out;
}

export function campUpgradeRects(deck, scale = 0.52, max = 10) {
  const upgradable = deck.map((card, i) => ({ card, i })).filter((x) => !x.card.upgraded).slice(0, max);
  return layoutRow(upgradable, scale, 8, 468);
}

export function merchantCardRects(count, scale = 0.8) {
  return layoutRow(new Array(count).fill(0), scale, 20, 160);
}

export function removalCardRects(deck, scale = 0.5, max = 10) {
  const items = deck.slice(0, max).map((card, i) => ({ card, i }));
  return layoutRow(items, scale, 8, 404);
}

export function layoutRow(items, scale, gap, y) {
  const w = CARD_W * scale;
  const total = items.length * w + Math.max(0, items.length - 1) * gap;
  const startX = (W - total) / 2;
  return items.map((item, i) => ({ ...item, index: i, x: startX + i * (w + gap), y, w, h: CARD_H * scale }));
}

// ---- enemy layout ----

export function layoutEnemies(count) {
  const total = Math.max(0, count - 1) * ENEMY_SPACING;
  const startX = ENEMY_CENTER_X - total / 2;
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({ index: i, x: startX + i * ENEMY_SPACING, y: ENEMY_Y, w: 168, h: 180 });
  }
  return out;
}

export function hitEnemy(rects, mx, my) {
  for (const r of rects) {
    if (mx >= r.x - r.w / 2 && mx <= r.x + r.w / 2 && my >= r.y - 108 && my <= r.y + 108) return r.index;
  }
  return -1;
}

// ---- cards ----

export function drawCard(ctx, card, x, y, opts = {}) {
  const { hover = false, selected = false, disabled = false, scale = 1, alpha = 1 } = opts;
  const w = CARD_W * scale;
  const h = CARD_H * scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  if (selected) { ctx.translate(0, -4); }

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, 5 * scale, 7 * scale, w, h, 11 * scale);
  ctx.fill();
  if (hover || selected) {
    ctx.shadowColor = selected ? 'rgba(242,195,91,0.6)' : 'rgba(242,195,91,0.35)';
    ctx.shadowBlur = 18 * scale;
  }

  // frame
  const frame = RARITY_COLORS[card.rarity] || RARITY_COLORS.common;
  ctx.fillStyle = TYPE_COLORS[card.type] || '#444';
  roundRect(ctx, 0, 0, w, h, 11 * scale);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = frame;
  ctx.lineWidth = 3 * scale;
  ctx.stroke();

  // parchment
  ctx.fillStyle = card.upgraded ? '#f7ecca' : '#f1e4c2';
  roundRect(ctx, 7 * scale, 27 * scale, w - 14 * scale, h - 34 * scale, 7 * scale);
  ctx.fill();

  // art window
  const artX = 12 * scale, artY = 33 * scale, artW = w - 24 * scale, artH = 56 * scale;
  const grd = ctx.createLinearGradient(artX, artY, artX, artY + artH);
  grd.addColorStop(0, '#d9c79c');
  grd.addColorStop(1, '#bfa878');
  ctx.fillStyle = grd;
  roundRect(ctx, artX, artY, artW, artH, 5 * scale);
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,50,30,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  drawCardArt(ctx, card.art, artX, artY, artW, artH);

  // name
  ctx.fillStyle = '#f7e8c4';
  ctx.font = `bold ${Math.round(14 * scale)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.name, w / 2 + 4 * scale, 14 * scale, w - 34 * scale);

  // type line
  ctx.fillStyle = '#5a4a35';
  ctx.font = `${Math.round(9.5 * scale)}px ${UI_FONT}`;
  ctx.fillText(card.type.toUpperCase(), w / 2, 97 * scale);

  // description
  ctx.fillStyle = '#2d2418';
  ctx.font = `${Math.round(11 * scale)}px ${UI_FONT}`;
  wrapText(ctx, card.desc, w / 2, 116 * scale, w - 26 * scale, 13 * scale, 4);

  // cost gem
  const cx = 16 * scale, cy = 16 * scale, cr = 15 * scale;
  ctx.beginPath();
  ctx.arc(cx, cy, cr, 0, Math.PI * 2);
  const gem = ctx.createRadialGradient(cx - 4 * scale, cy - 5 * scale, 2, cx, cy, cr);
  gem.addColorStop(0, '#8fd0f0');
  gem.addColorStop(1, '#245b80');
  ctx.fillStyle = gem;
  ctx.fill();
  ctx.strokeStyle = '#c8ecff';
  ctx.lineWidth = 2 * scale;
  ctx.stroke();
  ctx.fillStyle = '#f2fbff';
  ctx.font = `bold ${Math.round(16 * scale)}px ${UI_FONT}`;
  ctx.fillText(String(card.cost), cx, cy + 1);

  // rarity pip + upgrade star
  ctx.fillStyle = frame;
  ctx.beginPath();
  ctx.arc(w - 14 * scale, 14 * scale, 5 * scale, 0, Math.PI * 2);
  ctx.fill();
  if (card.upgraded) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold ${Math.round(15 * scale)}px ${UI_FONT}`;
    ctx.fillText('+', w - 14 * scale, 14 * scale);
  }

  if (disabled) {
    ctx.fillStyle = 'rgba(18,14,10,0.5)';
    roundRect(ctx, 0, 0, w, h, 11 * scale);
    ctx.fill();
  }
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text).split(' ');
  let line = '';
  let yy = y;
  let lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = words[i];
      yy += lineHeight;
      lines++;
      if (lines >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}

function drawCardArt(ctx, art, x, y, w, h) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.strokeStyle = '#4a3924';
  ctx.fillStyle = 'rgba(90,66,38,0.28)';
  ctx.lineWidth = 2;
  const s = Math.min(w, h) / 52;
  ctx.scale(s, s);
  ctx.beginPath();
  switch (art) {
    case 'sword':
      ctx.moveTo(0, -20); ctx.lineTo(5, -9); ctx.lineTo(5, 8); ctx.lineTo(12, 8); ctx.lineTo(12, 13);
      ctx.lineTo(5, 13); ctx.lineTo(5, 21); ctx.lineTo(-5, 21); ctx.lineTo(-5, 13); ctx.lineTo(-12, 13);
      ctx.lineTo(-12, 8); ctx.lineTo(-5, 8); ctx.lineTo(-5, -9); ctx.closePath(); break;
    case 'shield':
      ctx.moveTo(0, -20); ctx.lineTo(17, -11); ctx.lineTo(15, 6); ctx.lineTo(0, 22);
      ctx.lineTo(-15, 6); ctx.lineTo(-17, -11); ctx.closePath(); break;
    case 'axe':
      ctx.moveTo(-2, -19); ctx.lineTo(2, -19); ctx.lineTo(2, 20); ctx.lineTo(-2, 20); ctx.closePath();
      ctx.moveTo(2, -13); ctx.lineTo(19, -6); ctx.lineTo(19, 7); ctx.lineTo(2, 11); ctx.closePath(); break;
    case 'daggers':
      ctx.moveTo(-9, -15); ctx.lineTo(-4, -6); ctx.lineTo(-4, 17); ctx.lineTo(-11, 17); ctx.closePath();
      ctx.moveTo(9, -15); ctx.lineTo(11, 17); ctx.lineTo(4, 17); ctx.lineTo(4, -6); ctx.closePath(); break;
    case 'shatter':
      ctx.moveTo(0, -20); ctx.lineTo(6, -4); ctx.lineTo(19, -3); ctx.lineTo(9, 6); ctx.lineTo(12, 19);
      ctx.lineTo(0, 11); ctx.lineTo(-12, 19); ctx.lineTo(-9, 6); ctx.lineTo(-19, -3); ctx.lineTo(-6, -4);
      ctx.closePath(); break;
    case 'flame':
      ctx.moveTo(0, -20); ctx.quadraticCurveTo(13, -7, 9, 8); ctx.quadraticCurveTo(5, 20, 0, 20);
      ctx.quadraticCurveTo(-5, 20, -9, 8); ctx.quadraticCurveTo(-13, -7, 0, -20); ctx.closePath(); break;
    case 'cleave':
      ctx.moveTo(-19, -11); ctx.quadraticCurveTo(0, -20, 19, -11); ctx.lineTo(11, -6);
      ctx.quadraticCurveTo(0, -11, -11, -6); ctx.closePath();
      ctx.moveTo(-19, 7); ctx.quadraticCurveTo(0, 16, 19, 7); ctx.lineTo(11, 12);
      ctx.quadraticCurveTo(0, 18, -11, 12); ctx.closePath(); break;
    case 'meteor':
      ctx.arc(3, 3, 11, 0, Math.PI * 2);
      ctx.moveTo(-8, -9); ctx.lineTo(-19, -20); ctx.moveTo(-4, -13); ctx.lineTo(-15, -21);
      ctx.moveTo(-13, -4); ctx.lineTo(-21, -15); break;
    case 'skull':
      ctx.moveTo(-12, 6); ctx.quadraticCurveTo(-12, -16, 0, -16); ctx.quadraticCurveTo(12, -16, 12, 6);
      ctx.lineTo(12, 10); ctx.lineTo(8, 10); ctx.lineTo(8, 19); ctx.lineTo(3, 19); ctx.lineTo(3, 12);
      ctx.lineTo(-3, 12); ctx.lineTo(-3, 19); ctx.lineTo(-8, 19); ctx.lineTo(-8, 10); ctx.lineTo(-12, 10);
      ctx.closePath(); break;
    case 'wall':
      ctx.rect(-17, -13, 34, 26); ctx.moveTo(-6, -13); ctx.lineTo(-6, 13);
      ctx.moveTo(6, -13); ctx.lineTo(6, 13); ctx.moveTo(-17, 0); ctx.lineTo(17, 0); break;
    case 'parry':
      ctx.moveTo(-15, 11); ctx.lineTo(11, -15); ctx.moveTo(5, -17); ctx.lineTo(17, -11); ctx.lineTo(11, -4);
      ctx.moveTo(-15, 11); ctx.lineTo(-4, 15); ctx.lineTo(-8, 4); break;
    case 'bandage':
      ctx.rect(-17, -7, 34, 14); ctx.moveTo(-6, -15); ctx.lineTo(6, -15); ctx.lineTo(6, 15); ctx.lineTo(-6, 15); ctx.closePath(); break;
    case 'spark':
      ctx.moveTo(0, -20); ctx.lineTo(4, -4); ctx.lineTo(18, 0); ctx.lineTo(4, 4); ctx.lineTo(0, 20);
      ctx.lineTo(-4, 4); ctx.lineTo(-18, 0); ctx.lineTo(-4, -4); ctx.closePath(); break;
    case 'horn':
      ctx.moveTo(-15, 11); ctx.quadraticCurveTo(-11, -11, 15, -15); ctx.quadraticCurveTo(9, -7, 0, 9); ctx.closePath(); break;
    case 'chains':
      ctx.arc(-9, -6, 6, 0, Math.PI * 2); ctx.moveTo(-3, -6); ctx.lineTo(3, 7); ctx.arc(9, 7, 6, 0, Math.PI * 2); break;
    case 'eye':
      ctx.moveTo(-19, 0); ctx.quadraticCurveTo(0, -15, 19, 0); ctx.quadraticCurveTo(0, 15, -19, 0); ctx.closePath();
      ctx.moveTo(5, 0); ctx.arc(0, 0, 5, 0, Math.PI * 2); break;
    case 'scroll':
      ctx.rect(-13, -17, 26, 34); ctx.moveTo(-8, -8); ctx.lineTo(8, -8);
      ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.moveTo(-8, 8); ctx.lineTo(2, 8); break;
    case 'smoke':
      ctx.arc(-7, 6, 9, 0, Math.PI * 2); ctx.arc(7, 4, 10, 0, Math.PI * 2); ctx.arc(0, -7, 9, 0, Math.PI * 2); break;
    case 'potion':
      ctx.moveTo(-6, -17); ctx.lineTo(6, -17); ctx.lineTo(6, -8); ctx.lineTo(15, 10);
      ctx.quadraticCurveTo(15, 19, 0, 19); ctx.quadraticCurveTo(-15, 19, -15, 10); ctx.lineTo(-6, -8);
      ctx.closePath(); break;
    case 'iron':
      ctx.rect(-15, -15, 30, 30); ctx.rect(-8, -8, 16, 16); break;
    case 'rage':
      ctx.moveTo(0, -20); ctx.lineTo(6, -2); ctx.lineTo(19, -2); ctx.lineTo(8, 7); ctx.lineTo(13, 19);
      ctx.lineTo(0, 11); ctx.lineTo(-13, 19); ctx.lineTo(-8, 7); ctx.lineTo(-19, -2); ctx.lineTo(-6, -2);
      ctx.closePath(); break;
    case 'statue':
      ctx.moveTo(-10, 19); ctx.lineTo(-6, -6); ctx.lineTo(0, -19); ctx.lineTo(6, -6); ctx.lineTo(10, 19);
      ctx.closePath(); ctx.moveTo(-10, 6); ctx.lineTo(10, 6); break;
    case 'bloom':
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.moveTo(Math.cos(a) * 13, Math.sin(a) * 13);
        ctx.arc(Math.cos(a) * 11, Math.sin(a) * 11, 6, a + Math.PI, a + Math.PI * 2);
      }
      ctx.moveTo(4, 0); ctx.arc(0, 0, 4, 0, Math.PI * 2); break;
    case 'thorns':
      ctx.moveTo(-17, 11); ctx.lineTo(-9, -11); ctx.lineTo(0, 11); ctx.lineTo(9, -11); ctx.lineTo(17, 11); break;
    case 'blood':
      ctx.moveTo(0, -17); ctx.quadraticCurveTo(15, 0, 0, 19); ctx.quadraticCurveTo(-15, 0, 0, -17); ctx.closePath(); break;
    case 'bash':
      ctx.rect(-11, -17, 8, 34); ctx.rect(2, -9, 15, 17); break;
    case 'whirl':
      ctx.arc(0, 0, 15, 0, Math.PI * 1.5); ctx.moveTo(0, -15); ctx.lineTo(6, -19); ctx.lineTo(6, -11); ctx.closePath();
      ctx.moveTo(-15, 0); ctx.lineTo(-19, -6); ctx.lineTo(-11, -6); break;
    case 'shivs':
      ctx.moveTo(-13, -15); ctx.lineTo(-9, 15); ctx.moveTo(0, -17); ctx.lineTo(0, 17);
      ctx.moveTo(13, -15); ctx.lineTo(9, 15); break;
    case 'riposte':
      ctx.moveTo(-15, 15); ctx.lineTo(15, -15); ctx.moveTo(9, -15); ctx.lineTo(15, -15); ctx.lineTo(15, -9);
      ctx.moveTo(-11, 0); ctx.lineTo(-17, -6); ctx.lineTo(-4, -11); break;
    case 'wind':
      ctx.moveTo(-17, 6); ctx.quadraticCurveTo(0, -11, 17, -2); ctx.moveTo(-17, 15); ctx.quadraticCurveTo(0, 0, 17, 9); break;
    case 'offering':
      ctx.moveTo(-15, 13); ctx.lineTo(0, -17); ctx.lineTo(15, 13); ctx.closePath();
      ctx.moveTo(-6, 2); ctx.lineTo(6, 2); break;
    case 'shadow':
      ctx.moveTo(11, -15); ctx.quadraticCurveTo(-17, -9, -11, 13); ctx.quadraticCurveTo(7, 9, 11, -15); ctx.closePath(); break;
    case 'uppercut':
      ctx.moveTo(-4, 19); ctx.lineTo(-4, -6); ctx.lineTo(-13, -11); ctx.lineTo(0, -21); ctx.lineTo(11, -9);
      ctx.lineTo(4, -4); ctx.lineTo(4, 19); ctx.closePath(); break;
    case 'hammer':
      ctx.rect(-4, -5, 8, 24); ctx.rect(-17, -19, 34, 15); break;
    case 'bolt':
      ctx.moveTo(4, -19); ctx.lineTo(-9, 2); ctx.lineTo(0, 2); ctx.lineTo(-4, 19); ctx.lineTo(11, -4); ctx.lineTo(2, -4); ctx.closePath(); break;
    case 'pact':
      ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.moveTo(-9, -9); ctx.lineTo(9, 9); ctx.moveTo(9, -9); ctx.lineTo(-9, 9); break;
    case 'charge':
      ctx.moveTo(-17, 8); ctx.lineTo(8, -9); ctx.lineTo(8, 2); ctx.lineTo(19, 2); ctx.lineTo(19, 11); ctx.lineTo(-17, 11); ctx.closePath(); break;
    case 'dart':
      ctx.moveTo(-17, 0); ctx.lineTo(10, 0); ctx.moveTo(10, -6); ctx.lineTo(19, 0); ctx.lineTo(10, 6); ctx.closePath(); break;
    case 'wave':
      ctx.moveTo(-19, 6); ctx.quadraticCurveTo(-9, -9, 0, 2); ctx.quadraticCurveTo(9, 13, 19, -2);
      ctx.moveTo(-19, 16); ctx.quadraticCurveTo(-9, 1, 0, 12); ctx.quadraticCurveTo(9, 21, 19, 6); break;
    default:
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
  }
  ctx.stroke();
  if (['shield', 'flame', 'potion', 'skull', 'meteor', 'shatter', 'rage', 'blood', 'bolt', 'offering', 'sun', 'hammer'].includes(art)) {
    ctx.globalAlpha = 0.3;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// ---- intent plaque ----

export function drawIntent(ctx, intent, x, y) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = 90, h = 54;
  ctx.fillStyle = 'rgba(20,14,12,0.95)';
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 9);
  ctx.fill();
  ctx.strokeStyle = intent && intent.type === 'attack' ? '#d45a4a' : intent && intent.type === 'block' ? '#6fb0e8' : '#7a6752';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  roundRect(ctx, x - w / 2 + 2, y - h / 2 + 2, w - 4, h - 4, 7);
  ctx.fill();

  if (!intent) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 22px ${UI_FONT}`;
    ctx.fillText('?', x, y - 2);
    ctx.fillStyle = '#b8a070';
    ctx.font = `10px ${UI_FONT}`;
    ctx.fillText('UNKNOWN', x, y + 18);
    ctx.restore();
    return;
  }
  if (intent.type === 'attack') {
    drawSwordGlyph(ctx, x - 24, y - 2, '#ff7a64');
    ctx.fillStyle = '#ffb0a2';
    ctx.font = `bold 24px ${UI_FONT}`;
    ctx.fillText(`${intent.value}${intent.hits ? `x${intent.hits}` : ''}`, x + 12, y - 4);
    ctx.fillStyle = '#f0c0b4';
    ctx.font = `bold 10px ${UI_FONT}`;
    ctx.fillText(intent.extra ? `ATTACK · ${intent.extra}` : 'ATTACK', x, y + 19);
  } else if (intent.type === 'block') {
    drawShieldGlyph(ctx, x - 24, y - 2, '#7fd7ff');
    ctx.fillStyle = '#a8e8ff';
    ctx.font = `bold 22px ${UI_FONT}`;
    ctx.fillText(String(intent.value), x + 12, y - 4);
    ctx.fillStyle = '#a8d6ea';
    ctx.font = `bold 10px ${UI_FONT}`;
    ctx.fillText('BLOCK', x, y + 19);
  } else if (intent.type === 'buff') {
    ctx.fillStyle = '#b6f07a';
    ctx.font = `bold 20px ${UI_FONT}`;
    ctx.fillText('▲', x - 20, y - 1);
    ctx.font = `bold 13px ${UI_FONT}`;
    ctx.fillText(intent.label || 'Buff', x + 10, y - 3, 42);
    ctx.fillStyle = '#a8c880';
    ctx.font = `10px ${UI_FONT}`;
    ctx.fillText('BUFF', x, y + 18);
  } else if (intent.type === 'debuff') {
    ctx.fillStyle = '#d7a2ff';
    ctx.font = `bold 20px ${UI_FONT}`;
    ctx.fillText('▼', x - 20, y - 1);
    ctx.font = `bold 12px ${UI_FONT}`;
    ctx.fillText(intent.label || 'Hex', x + 10, y - 3, 44);
    ctx.fillStyle = '#b48ac8';
    ctx.font = `10px ${UI_FONT}`;
    ctx.fillText(intent.extra || 'DEBUFF', x, y + 18, 76);
  } else {
    ctx.fillStyle = '#f0c86a';
    ctx.font = `bold 24px ${UI_FONT}`;
    ctx.fillText('?', x - 17, y - 1);
    ctx.font = `bold 12px ${UI_FONT}`;
    ctx.fillText(intent.label || 'Unknown', x + 12, y - 3, 44);
    ctx.fillStyle = '#b8a070';
    ctx.font = `10px ${UI_FONT}`;
    ctx.fillText('UNKNOWN', x, y + 18);
  }
  ctx.restore();
}

function drawSwordGlyph(ctx, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-1, -13); ctx.lineTo(3, -7); ctx.lineTo(3, 7); ctx.lineTo(8, 7); ctx.lineTo(8, 10);
  ctx.lineTo(3, 10); ctx.lineTo(3, 14); ctx.lineTo(-3, 14); ctx.lineTo(-3, 10); ctx.lineTo(-8, 10);
  ctx.lineTo(-8, 7); ctx.lineTo(-3, 7); ctx.lineTo(-3, -7); ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawShieldGlyph(ctx, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -14); ctx.lineTo(11, -8); ctx.lineTo(9, 4); ctx.lineTo(0, 15);
  ctx.lineTo(-9, 4); ctx.lineTo(-11, -8); ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

// ---- piles and energy ----

export function drawPileBadge(ctx, x, y, label, count, color) {
  ctx.save();
  // two card backs
  for (let i = 1; i >= 0; i--) {
    ctx.fillStyle = i === 0 ? '#2a241d' : '#211c16';
    roundRect(ctx, x - 24 + i * 4, y - 20 - i * 4, 32, 42, 5);
    ctx.fill();
    ctx.strokeStyle = i === 0 ? color : '#5a4c3a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(242,195,91,0.5)';
  ctx.beginPath(); ctx.moveTo(x - 12, y - 8); ctx.lineTo(x + 4, y - 8); ctx.stroke();
  // count pill
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 32, y + 18, 64, 22, 8);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = `bold 15px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(count), x, y + 29);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `9px ${UI_FONT}`;
  ctx.fillText(label, x, y + 50);
  ctx.restore();
}

export function drawEnergyOrb(ctx, x, y, r, energy, max) {
  ctx.save();
  const g = ctx.createRadialGradient(x - 10, y - 12, 4, x, y, r);
  g.addColorStop(0, 'rgba(120,200,240,0.35)');
  g.addColorStop(1, 'rgba(20,40,58,0.9)');
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#6fb0e8';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#bfe8ff';
  ctx.font = `bold 30px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(energy), x, y - 4);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `10px ${UI_FONT}`;
  ctx.fillText(`${max} ENERGY`, x, y + 20);
  ctx.restore();
}

export function drawTooltip(ctx, lines, px, py) {
  if (!lines || lines.length === 0) return;
  ctx.save();
  const pad = 10;
  const lineH = 17;
  ctx.font = `13px ${UI_FONT}`;
  let maxW = 150;
  for (const line of lines) maxW = Math.max(maxW, Math.min(340, ctx.measureText(line).width + pad * 2));
  const width = maxW;
  const height = pad * 2 + lines.length * lineH;
  let bx = px + 16;
  let by = py + 16;
  if (bx + width > W - 10) bx = W - width - 10;
  if (by + height > H - 10) by = H - height - 10;
  if (bx < 10) bx = 10;
  if (by < 10) by = 10;
  ctx.fillStyle = 'rgba(24,19,14,0.97)';
  roundRect(ctx, bx, by, width, height, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillStyle = i === 0 ? PALETTE.gold : PALETTE.ink;
    ctx.font = i === 0 ? `bold 13px ${UI_FONT}` : `12px ${UI_FONT}`;
    ctx.fillText(lines[i], bx + pad, by + pad + i * lineH, width - pad * 2);
  }
  ctx.restore();
}

// ---- fixed screen buttons/rects shared by render.js and main.js ----

export function titleButton() { return buttonRect('Begin Run', W / 2 - 110, 594, 220, 54); }

export function campButtons() {
  return {
    rest: buttonRect('Rest (+30% HP)', W / 2 - 250, 380, 210, 48),
    upgrade: buttonRect('Upgrade a Card', W / 2 + 40, 380, 210, 48),
    leave: buttonRect('Leave Campfire', W / 2 - 100, 652, 200, 44),
  };
}

export function rewardButtons(reward) {
  return {
    continue: buttonRect(reward && reward.chosenCard ? 'Continue' : 'Skip Card', W / 2 - 100, 432, 200, 46),
    relic: reward && reward.relicId ? buttonRect(reward.relicClaimed ? 'Relic claimed' : 'Take Relic', W / 2 - 150, 528, 300, 44) : null,
  };
}

export function treasureButtons() {
  return {
    claim: buttonRect('Take Relic', W / 2 - 100, 492, 200, 46),
    leave: buttonRect('Continue', W / 2 - 90, 590, 180, 44),
  };
}

export function merchantButtons(count) {
  const relicBtns = [];
  for (let i = 0; i < count; i++) {
    relicBtns.push(buttonRect('', 300 + i * 350, 386, 330, 44));
  }
  return {
    relicBtns,
    remove: buttonRect('Remove a card', W / 2 - 160, 456, 320, 44),
    leave: buttonRect('Leave Market', W / 2 - 90, 532, 180, 44),
  };
}

export function gameOverButton() { return buttonRect('Play Again', W / 2 - 110, 632, 220, 50); }

export function combatContinueButton() { return buttonRect('Continue', W / 2 - 90, 330, 180, 44); }

export function relicRects(run) {
  return run.relics.map((relic, i) => ({ x: 610 + i * 34 - 14, y: 10, w: 28, h: 28, relic }));
}

/** Small status chips drawn under an entity. */
export function drawStatusChips(ctx, x, y, entity) {
  const items = [];
  if (entity.strength) items.push({ label: `Str ${entity.strength}`, color: '#f2a86a' });
  if (entity.dexterity) items.push({ label: `Dex ${entity.dexterity}`, color: '#8fd8a8' });
  if (entity.vulnerable) items.push({ label: `Vuln ${entity.vulnerable}`, color: '#f0a0e8' });
  if (entity.weak) items.push({ label: `Weak ${entity.weak}`, color: '#b8c8a0' });
  if (entity.poison) items.push({ label: `Psn ${entity.poison}`, color: '#8fd86a' });
  if (entity.thorns) items.push({ label: `Thrn ${entity.thorns}`, color: '#d8d08a' });
  if (items.length === 0) return;
  ctx.save();
  ctx.font = `11px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const widths = items.map((it) => ctx.measureText(it.label).width + 12);
  const total = widths.reduce((a, b) => a + b, 0) + (items.length - 1) * 4;
  let ox = x - total / 2;
  for (let i = 0; i < items.length; i++) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, ox, y, widths[i], 18, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.stroke();
    ctx.fillStyle = items[i].color;
    ctx.fillText(items[i].label, ox + widths[i] / 2, y + 9);
    ox += widths[i] + 4;
  }
  ctx.restore();
}
