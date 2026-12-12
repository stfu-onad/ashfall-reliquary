// render.js — paints every screen on the 1280x800 canvas and records
// clickable hit-regions in G.hits for main.js input. All art is vector
// shapes drawn here: the reliquary, the keeper, enemies, cards, map.
import { clamp, lerp } from './random.js';
import { RARITY_COLOR, RELIC_BY_ID } from './cards.js';
import { cardDef, cardCost, intentText, enemyX, reachableNodes } from './engine.js';

export const W = 1280, H = 800;
const INK = '#e8dcc4', DIM = '#b39d78', GOLD = '#ffd24c', RED = '#ff6a5a';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size = 16, color = INK, align = 'center', bold = false, font = 'Georgia, serif') {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = (bold ? 'bold ' : '') + size + 'px ' + font;
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, lh, size, color) {
  ctx.font = size + 'px Georgia, serif'; ctx.fillStyle = color;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh; line = w; }
    else line = t;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}
function hit(G, x, y, w, h, action, data) { G.hits.push({ x, y, w, h, action, data }); }
function button(G, ctx, x, y, w, h, label, action, data, opts = {}) {
  const hov = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  ctx.save();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = opts.disabled ? '#3a3128' : hov ? '#7a4a22' : '#54351c';
  ctx.fill(); ctx.strokeStyle = opts.disabled ? '#5a4a38' : GOLD; ctx.lineWidth = hov ? 2.5 : 1.5; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.disabled ? '#8a7a5f' : '#ffe9b8', 'center', true);
  ctx.restore();
  if (!opts.disabled) hit(G, x, y, w, h, action, data);
  return hov;
}

// ---------- backdrop ----------
function backdrop(ctx, G, mood = 'hall') {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (mood === 'boss') { g.addColorStop(0, '#2a0f14'); g.addColorStop(0.6, '#3d1620'); g.addColorStop(1, '#180a0e'); }
  else if (mood === 'map') { g.addColorStop(0, '#1a1d2e'); g.addColorStop(1, '#12100e'); }
  else { g.addColorStop(0, '#241a30'); g.addColorStop(0.55, '#33241c'); g.addColorStop(1, '#1a120c'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // arched windows with ember light
  for (let i = 0; i < 5; i++) {
    const x = 110 + i * 265;
    const wg = ctx.createLinearGradient(0, 60, 0, 430);
    wg.addColorStop(0, 'rgba(255,166,88,0.30)'); wg.addColorStop(1, 'rgba(255,110,60,0.04)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(x - 62, 430); ctx.lineTo(x - 62, 170);
    ctx.quadraticCurveTo(x, 55, x + 62, 170); ctx.lineTo(x + 62, 430); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(232,220,196,0.20)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, 92); ctx.lineTo(x, 430); ctx.stroke();
  }
  // floor
  const fg = ctx.createLinearGradient(0, 540, 0, H);
  fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = fg; ctx.fillRect(0, 540, W, H - 540);
  ctx.strokeStyle = 'rgba(255,190,120,0.10)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 165 - 60, 800); ctx.lineTo(640 + (i - 4) * 90, 545); ctx.stroke(); }
  // drifting embers
  for (let i = 0; i < 42; i++) {
    const x = ((i * 173 + G.time * (12 + (i % 5) * 5)) % (W + 40)) - 20;
    const y = 760 - ((i * 97 + G.time * (18 + (i % 7) * 6)) % 720);
    ctx.fillStyle = 'rgba(255,' + (140 + (i % 4) * 25) + ',70,' + (0.25 + 0.35 * Math.abs(Math.sin(G.time * 2 + i))) + ')';
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, 6.283); ctx.fill();
  }
}
function topBar(G, ctx) {
  ctx.fillStyle = 'rgba(10,8,6,0.72)'; ctx.fillRect(0, 0, W, 46);
  ctx.strokeStyle = 'rgba(255,210,76,0.35)'; ctx.beginPath(); ctx.moveTo(0, 46); ctx.lineTo(W, 46); ctx.stroke();
  text(ctx, 'ASHFALL RELIQUARY', 18, 24, 17, GOLD, 'left', true);
  // hp
  rr(ctx, 300, 13, 190, 20, 6); ctx.fillStyle = '#3d1a16'; ctx.fill();
  rr(ctx, 300, 13, 190 * clamp(G.hp / G.maxHp, 0, 1), 20, 6); ctx.fillStyle = '#c93b2e'; ctx.fill();
  text(ctx, 'HP ' + G.hp + ' / ' + G.maxHp, 395, 24, 14, '#ffe9d8', 'center', true);
  text(ctx, 'Gold ' + G.gold, 560, 24, 16, GOLD, 'center', true);
  text(ctx, 'Floor ' + (G.floor + 1) + ' / 9', 680, 24, 16, INK, 'center', true);
  text(ctx, 'Deck ' + G.deck.length, 800, 24, 16, INK, 'center', true);
  hit(G, 745, 4, 110, 38, 'overlay', 'deck');
  text(ctx, 'Map (M)', 905, 24, 15, DIM, 'center');
  hit(G, 855, 4, 100, 38, 'overlay', 'map');
  text(ctx, 'Help (H)', 1005, 24, 15, DIM, 'center');
  hit(G, 955, 4, 100, 38, 'overlay', 'help');
  // relics
  G.relics.forEach((id, i) => {
    const x = 1080 + i * 38;
    ctx.beginPath(); ctx.arc(x, 23, 15, 0, 6.283);
    ctx.fillStyle = '#4a3418'; ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.stroke();
    drawIcon(ctx, RELIC_BY_ID[id].icon, x, 23, 15, GOLD);
    if (Math.abs(G.mouse.x - x) < 17 && Math.abs(G.mouse.y - 23) < 17) {
      rr(ctx, x - 235, 50, 250, 54, 8); ctx.fillStyle = 'rgba(12,9,7,0.95)'; ctx.fill();
      ctx.strokeStyle = GOLD; ctx.stroke();
      text(ctx, RELIC_BY_ID[id].name, x - 110, 66, 14, GOLD, 'center', true);
      wrap(ctx, RELIC_BY_ID[id].text, x - 110, 88, 235, 15, 12, INK);
    }
  });
}

// ---------- icons & figures ----------
export function drawIcon(ctx, icon, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.6, s * 0.13); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const u = s / 2;
  ctx.beginPath();
  switch (icon) {
    case 'sword': ctx.moveTo(-u * 0.7, u * 0.7); ctx.lineTo(u * 0.75, -u * 0.75); ctx.moveTo(u * 0.25, -u * 0.75); ctx.lineTo(u * 0.75, -u * 0.25); ctx.moveTo(-u * 0.45, u * 0.15); ctx.lineTo(-u * 0.15, u * 0.45); break;
    case 'shield': ctx.moveTo(0, -u); ctx.lineTo(u * 0.8, -u * 0.6); ctx.lineTo(u * 0.8, u * 0.15); ctx.quadraticCurveTo(u * 0.8, u * 0.75, 0, u); ctx.quadraticCurveTo(-u * 0.8, u * 0.75, -u * 0.8, u * 0.15); ctx.lineTo(-u * 0.8, -u * 0.6); ctx.closePath(); break;
    case 'flame': case 'pyre': ctx.moveTo(0, -u); ctx.quadraticCurveTo(u * 0.85, -u * 0.1, u * 0.55, u * 0.55); ctx.quadraticCurveTo(u * 0.3, u, 0, u); ctx.quadraticCurveTo(-u * 0.75, u * 0.8, -u * 0.6, u * 0.1); ctx.quadraticCurveTo(-u * 0.5, -u * 0.45, 0, -u); break;
    case 'heart': ctx.moveTo(0, u * 0.85); ctx.quadraticCurveTo(-u * 1.05, u * 0.05, -u * 0.55, -u * 0.65); ctx.quadraticCurveTo(-u * 0.2, -u, 0, -u * 0.45); ctx.quadraticCurveTo(u * 0.2, -u, u * 0.55, -u * 0.65); ctx.quadraticCurveTo(u * 1.05, u * 0.05, 0, u * 0.85); break;
    case 'coin': ctx.arc(0, 0, u * 0.85, 0, 6.283); ctx.moveTo(u * 0.45, 0); ctx.arc(0, 0, u * 0.45, 0, 6.283); break;
    case 'eye': ctx.moveTo(-u, 0); ctx.quadraticCurveTo(0, -u * 0.95, u, 0); ctx.quadraticCurveTo(0, u * 0.95, -u, 0); ctx.moveTo(u * 0.32, 0); ctx.arc(0, 0, u * 0.32, 0, 6.283); break;
    case 'cards': ctx.rect(-u * 0.75, -u * 0.85, u * 1.05, u * 1.55); ctx.moveTo(-u * 0.25, -u * 0.55); ctx.lineTo(u * 0.85, -u * 0.55); ctx.lineTo(u * 0.85, u * 0.85); break;
    case 'burst': for (let i = 0; i < 8; i++) { const a = i * 0.785; ctx.moveTo(Math.cos(a) * u * 0.3, Math.sin(a) * u * 0.3); ctx.lineTo(Math.cos(a) * u, Math.sin(a) * u); } break;
    case 'spark': ctx.moveTo(u * 0.25, -u); ctx.lineTo(-u * 0.45, u * 0.15); ctx.lineTo(u * 0.05, u * 0.15); ctx.lineTo(-u * 0.25, u); ctx.lineTo(u * 0.55, -u * 0.1); ctx.lineTo(u * 0.05, -u * 0.1); ctx.closePath(); break;
    case 'rune': ctx.moveTo(0, -u); ctx.lineTo(u * 0.75, 0); ctx.lineTo(0, u); ctx.lineTo(-u * 0.75, 0); ctx.closePath(); ctx.moveTo(0, -u * 0.45); ctx.lineTo(0, u * 0.45); break;
    case 'wave': ctx.moveTo(-u, u * 0.4); ctx.quadraticCurveTo(-u * 0.4, -u * 0.8, u * 0.25, -u * 0.1); ctx.quadraticCurveTo(u * 0.7, u * 0.35, u, -u * 0.5); break;
    case 'wind': ctx.moveTo(-u, -u * 0.35); ctx.lineTo(u * 0.55, -u * 0.35); ctx.quadraticCurveTo(u, -u * 0.35, u * 0.8, u * 0.05); ctx.moveTo(-u, u * 0.35); ctx.lineTo(u * 0.3, u * 0.35); break;
    case 'drop': ctx.moveTo(0, -u); ctx.quadraticCurveTo(u * 0.8, u * 0.25, u * 0.55, u * 0.65); ctx.quadraticCurveTo(u * 0.3, u, 0, u); ctx.quadraticCurveTo(-u * 0.8, u * 0.7, -u * 0.55, u * 0.3); ctx.quadraticCurveTo(-u * 0.3, -u * 0.2, 0, -u); break;
    case 'axe': ctx.moveTo(-u * 0.6, u); ctx.lineTo(u * 0.45, -u * 0.7); ctx.moveTo(u * 0.1, -u); ctx.quadraticCurveTo(u * 1.05, -u * 0.5, u * 0.75, u * 0.25); ctx.quadraticCurveTo(u * 0.3, -u * 0.15, -u * 0.15, -u * 0.55); break;
    case 'skull': ctx.arc(0, -u * 0.15, u * 0.8, 3.4, 6.0); ctx.lineTo(u * 0.45, u * 0.75); ctx.lineTo(-u * 0.45, u * 0.75); ctx.closePath(); break;
    case 'bell': ctx.moveTo(0, -u); ctx.quadraticCurveTo(u * 0.75, -u * 0.5, u * 0.75, u * 0.45); ctx.lineTo(u, u * 0.75); ctx.lineTo(-u, u * 0.75); ctx.lineTo(-u * 0.75, u * 0.45); ctx.quadraticCurveTo(-u * 0.75, -u * 0.5, 0, -u); break;
    case 'anchor': ctx.moveTo(0, -u); ctx.lineTo(0, u * 0.8); ctx.moveTo(-u * 0.7, u * 0.15); ctx.quadraticCurveTo(-u * 0.7, u, 0, u); ctx.quadraticCurveTo(u * 0.7, u, u * 0.7, u * 0.15); ctx.moveTo(-u * 0.45, -u * 0.55); ctx.lineTo(u * 0.45, -u * 0.55); break;
    case 'lantern': ctx.rect(-u * 0.55, -u * 0.7, u * 1.1, u * 1.55); ctx.moveTo(-u * 0.3, -u * 0.7); ctx.quadraticCurveTo(0, -u * 1.25, u * 0.3, -u * 0.7); break;
    case 'mirror': ctx.arc(0, -u * 0.25, u * 0.7, 0, 6.283); ctx.moveTo(0, u * 0.45); ctx.lineTo(0, u); break;
    case 'thorn': ctx.moveTo(0, u); ctx.quadraticCurveTo(-u * 0.2, 0, 0, -u); ctx.moveTo(0, -u * 0.2); ctx.lineTo(u * 0.7, -u * 0.65); ctx.moveTo(-u * 0.05, u * 0.35); ctx.lineTo(-u * 0.7, u * 0.05); break;
    case 'quill': ctx.moveTo(u * 0.8, -u); ctx.quadraticCurveTo(-u * 0.7, -u * 0.4, -u * 0.55, u * 0.85); ctx.quadraticCurveTo(u * 0.35, u * 0.35, u * 0.8, -u); ctx.moveTo(-u * 0.55, u * 0.85); ctx.lineTo(-u * 0.85, u); break;
    case 'boot': ctx.moveTo(-u * 0.45, -u); ctx.lineTo(u * 0.25, -u); ctx.lineTo(u * 0.25, u * 0.35); ctx.lineTo(u * 0.9, u * 0.6); ctx.lineTo(u * 0.9, u); ctx.lineTo(-u * 0.45, u); ctx.closePath(); break;
    case 'wall': ctx.rect(-u, -u * 0.7, u * 2, u * 1.5); ctx.moveTo(-u, -u * 0.15); ctx.lineTo(u, -u * 0.15); ctx.moveTo(-u * 0.35, -u * 0.7); ctx.lineTo(-u * 0.35, -u * 0.15); ctx.moveTo(u * 0.35, -u * 0.15); ctx.lineTo(u * 0.35, u * 0.8); break;
    case 'banner': ctx.moveTo(-u * 0.6, -u); ctx.lineTo(-u * 0.6, u); ctx.moveTo(-u * 0.6, -u * 0.85); ctx.lineTo(u * 0.85, -u * 0.55); ctx.lineTo(-u * 0.6, -u * 0.15); break;
    case 'hand': ctx.arc(0, u * 0.25, u * 0.62, 0, 6.283); for (let i = -1; i <= 1; i++) { ctx.moveTo(i * u * 0.42, -u * 0.2); ctx.lineTo(i * u * 0.5, -u * 0.95); } break;
    case 'fangs': ctx.moveTo(-u * 0.7, -u * 0.8); ctx.lineTo(-u * 0.25, u * 0.85); ctx.lineTo(-u * 0.05, -u * 0.8); ctx.moveTo(u * 0.15, -u * 0.8); ctx.lineTo(u * 0.55, u * 0.85); ctx.lineTo(u * 0.8, -u * 0.8); break;
    case 'arc': ctx.arc(0, u * 0.75, u * 1.05, 3.5, 5.95); ctx.moveTo(u * 0.55, -u * 0.75); ctx.lineTo(u * 0.95, -u * 0.15); ctx.lineTo(u * 0.3, -u * 0.3); break;
    case 'coals': ctx.arc(-u * 0.45, u * 0.3, u * 0.42, 0, 6.283); ctx.moveTo(u * 0.85, u * 0.3); ctx.arc(u * 0.45, u * 0.3, u * 0.42, 0, 6.283); ctx.moveTo(u * 0.4, -u * 0.35); ctx.arc(0, -u * 0.35, u * 0.42, 0, 6.283); break;
    case 'anvil': ctx.moveTo(-u, -u * 0.45); ctx.lineTo(u, -u * 0.45); ctx.quadraticCurveTo(u * 0.4, u * 0.05, u * 0.25, u * 0.1); ctx.lineTo(u * 0.25, u * 0.65); ctx.lineTo(u * 0.7, u * 0.65); ctx.lineTo(u * 0.7, u); ctx.lineTo(-u * 0.7, u); ctx.lineTo(-u * 0.7, u * 0.65); ctx.lineTo(-u * 0.25, u * 0.65); ctx.lineTo(-u * 0.25, u * 0.1); ctx.quadraticCurveTo(-u * 0.6, 0, -u, -u * 0.45); break;
    case 'phoenix': ctx.moveTo(0, u); ctx.quadraticCurveTo(-u, u * 0.2, -u * 0.85, -u * 0.75); ctx.quadraticCurveTo(-u * 0.35, -u * 0.25, 0, -u * 0.55); ctx.quadraticCurveTo(u * 0.35, -u * 0.25, u * 0.85, -u * 0.75); ctx.quadraticCurveTo(u, u * 0.2, 0, u); break;
    default: ctx.arc(0, 0, u * 0.7, 0, 6.283);
  }
  ctx.stroke();
  ctx.restore();
}

function drawKeeper(ctx, G, x, y, scale = 1) {
  const bob = Math.sin(G.time * 2.1) * 4;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 128, 74, 15, 0, 0, 6.283); ctx.fill();
  // cloak
  const cg = ctx.createLinearGradient(0, -120, 0, 130);
  cg.addColorStop(0, '#5a3a6e'); cg.addColorStop(1, '#2c1c3d');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(0, -118); ctx.quadraticCurveTo(58, -95, 52, -10);
  ctx.quadraticCurveTo(70, 80, 58, 128); ctx.lineTo(-58, 128);
  ctx.quadraticCurveTo(-70, 70, -52, -10); ctx.quadraticCurveTo(-58, -95, 0, -118);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,76,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
  // hood + face shadow + eyes
  ctx.fillStyle = '#3d2852';
  ctx.beginPath(); ctx.arc(0, -88, 40, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#17101f';
  ctx.beginPath(); ctx.ellipse(0, -82, 27, 31, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#ffc95e';
  ctx.beginPath(); ctx.arc(-10, -86, 3.6, 0, 6.283); ctx.arc(10, -86, 3.6, 0, 6.283); ctx.fill();
  // sash + reliquary lantern in hand
  ctx.strokeStyle = '#c93b2e'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-40, -28); ctx.lineTo(42, 38); ctx.stroke();
  ctx.strokeStyle = '#e8dcc4'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(46, -18); ctx.quadraticCurveTo(84, 6, 88, 42); ctx.stroke();
  const flick = 0.75 + 0.25 * Math.sin(G.time * 9);
  const lg = ctx.createRadialGradient(88, 66, 2, 88, 66, 52);
  lg.addColorStop(0, 'rgba(255,200,90,' + 0.85 * flick + ')'); lg.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(88, 66, 52, 0, 6.283); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  rr(ctx, 72, 44, 32, 44, 5); ctx.stroke();
  drawIcon(ctx, 'flame', 88, 66, 26, '#ffb03c');
  // deck of cards in other hand
  ctx.save(); ctx.translate(-78, 30); ctx.rotate(-0.25);
  rr(ctx, -17, -26, 34, 50, 4); ctx.fillStyle = '#e8dcc4'; ctx.fill();
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; ctx.stroke();
  drawIcon(ctx, 'flame', 0, 0, 24, '#c95a2e');
  ctx.restore();
  ctx.restore();
}

function drawEnemy(ctx, G, e, x, y) {
  const bob = Math.sin(G.time * 1.8 + e.phase) * 5;
  const lungeX = e.lunge > 0 ? -Math.sin(e.lunge * Math.PI) * 46 : 0;
  const boss = e.kind === 'boss';
  const s = boss ? 1.55 : 1;
  ctx.save(); ctx.translate(x + lungeX, y + bob); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(0, 112, 66, 14, 0, 0, 6.283); ctx.fill();
  const body = 'hsl(' + e.hue + ',42%,' + (e.flash > 0.4 ? 62 : 30) + '%)';
  const dark = 'hsl(' + e.hue + ',45%,18%)';
  ctx.fillStyle = body; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 3;
  const shape = e.shape;
  ctx.beginPath();
  if (shape === 'hound') {
    ctx.ellipse(0, 30, 72, 42, 0, 0, 6.283);
    ctx.moveTo(-58, 8); ctx.quadraticCurveTo(-102, -16, -96, 26); ctx.quadraticCurveTo(-78, 44, -52, 36);
  } else if (shape === 'moth') {
    ctx.ellipse(-58, -28, 52, 30, -0.6, 0, 6.283);
    ctx.moveTo(58, -58); ctx.ellipse(58, -28, 52, 30, 0.6, 0, 6.283);
    ctx.moveTo(20, 30); ctx.ellipse(0, 25, 24, 58, 0, 0, 6.283);
  } else if (shape === 'wraith') {
    ctx.moveTo(0, -105); ctx.quadraticCurveTo(52, -80, 46, 10);
    for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(38 - i * 19, 92 + (i % 2) * 26, 24 - i * 19, 62);
    ctx.quadraticCurveTo(-50, 0, -46, -55); ctx.quadraticCurveTo(-40, -95, 0, -105);
  } else if (shape === 'saint') {
    ctx.moveTo(0, -118); ctx.quadraticCurveTo(66, -90, 58, 0);
    ctx.quadraticCurveTo(78, 80, 62, 118); ctx.lineTo(-62, 118);
    ctx.quadraticCurveTo(-78, 70, -58, 0); ctx.quadraticCurveTo(-66, -90, 0, -118);
  } else if (shape === 'brute' || shape === 'warden' || shape === 'knight') {
    ctx.moveTo(-58, 112); ctx.lineTo(-64, -30); ctx.quadraticCurveTo(-60, -88, 0, -92);
    ctx.quadraticCurveTo(60, -88, 64, -30); ctx.lineTo(58, 112); ctx.closePath();
  } else { // husk / cultist
    ctx.moveTo(0, -100); ctx.quadraticCurveTo(50, -78, 44, -5);
    ctx.quadraticCurveTo(58, 72, 46, 112); ctx.lineTo(-46, 112);
    ctx.quadraticCurveTo(-58, 62, -44, -5); ctx.quadraticCurveTo(-50, -78, 0, -100);
  }
  ctx.fill(); ctx.stroke();
  // details per shape
  ctx.fillStyle = dark;
  if (shape === 'knight' || shape === 'warden') {
    rr(ctx, -30, -92, 60, 54, 14); ctx.fill();
    ctx.fillStyle = '#ffd24c'; ctx.fillRect(-22, -66, 44, 6);
    ctx.strokeStyle = 'hsl(' + e.hue + ',30%,55%)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(58, 60); ctx.lineTo(96, -58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-66, -10); ctx.lineTo(-92, 74); ctx.lineTo(-48, 88); ctx.lineTo(-44, 0); ctx.closePath();
    ctx.fillStyle = 'hsl(' + e.hue + ',35%,38%)'; ctx.fill();
  } else if (shape === 'saint') {
    ctx.strokeStyle = GOLD; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -88, 52, 0, 6.283); ctx.stroke();
    ctx.fillStyle = '#17101f'; ctx.beginPath(); ctx.ellipse(0, -78, 30, 36, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath(); ctx.arc(-11, -84, 4, 0, 6.283); ctx.arc(11, -84, 4, 0, 6.283); ctx.fill();
    drawIcon(ctx, 'flame', 0, 18, 54, '#ffb03c');
    ctx.strokeStyle = 'rgba(255,210,76,0.8)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-56, -30); ctx.quadraticCurveTo(-104, 6, -96, 58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(56, -30); ctx.quadraticCurveTo(104, 6, 96, 58); ctx.stroke();
  } else if (shape === 'hound') {
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath(); ctx.arc(-82, 4, 4.5, 0, 6.283); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (const lx of [-42, -14, 28, 52]) { ctx.beginPath(); ctx.moveTo(lx, 58); ctx.lineTo(lx - 4, 108); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(66, 6); ctx.quadraticCurveTo(102, -28, 94, -58); ctx.stroke();
    drawIcon(ctx, 'flame', 8, 22, 34, '#ffb03c');
  } else if (shape === 'moth') {
    ctx.fillStyle = '#17101f'; ctx.beginPath(); ctx.arc(0, -42, 22, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath(); ctx.arc(-8, -46, 4, 0, 6.283); ctx.arc(8, -46, 4, 0, 6.283); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-8, -60); ctx.quadraticCurveTo(-34, -92, -52, -88); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -60); ctx.quadraticCurveTo(34, -92, 52, -88); ctx.stroke();
  } else {
    ctx.fillStyle = '#17101f';
    ctx.beginPath(); ctx.ellipse(0, -64, 27, 32, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = shape === 'wraith' ? '#c9a8ff' : '#ffb03c';
    ctx.beginPath(); ctx.arc(-10, -68, 4, 0, 6.283); ctx.arc(10, -68, 4, 0, 6.283); ctx.fill();
    if (shape === 'cultist') drawIcon(ctx, 'flame', 0, 16, 40, '#ff8a3c');
    if (shape === 'brute') { ctx.strokeStyle = dark; ctx.lineWidth = 16; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-58, -20); ctx.lineTo(-88, 62); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(58, -20); ctx.lineTo(88, 62); ctx.stroke(); }
  }
  if (e.flash > 0) { ctx.fillStyle = 'rgba(255,240,220,' + e.flash * 0.45 + ')'; ctx.beginPath(); ctx.arc(0, 0, 86, 0, 6.283); ctx.fill(); }
  ctx.restore();
}

// ---------- cards ----------
export function drawCard(G, ctx, card, x, y, w, opts = {}) {
  const def = cardDef(card);
  const h = w * 1.42;
  ctx.save(); ctx.translate(x, y); ctx.rotate(opts.rot || 0);
  if (opts.shadow !== false) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, -w / 2 + 4, -h / 2 + 7, w, h, 12); ctx.fill(); }
  const bg = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  bg.addColorStop(0, 'hsl(' + def.hue + ',38%,30%)'); bg.addColorStop(1, 'hsl(' + def.hue + ',42%,17%)');
  rr(ctx, -w / 2, -h / 2, w, h, 12); ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = opts.selected ? '#ffe9a8' : RARITY_COLOR[def.rarity];
  ctx.lineWidth = opts.selected ? 4 : 2.5; ctx.stroke();
  rr(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 9);
  ctx.strokeStyle = 'rgba(232,220,196,0.28)'; ctx.lineWidth = 1.2; ctx.stroke();
  // name banner (shrinks to fit beside the cost orb)
  const label = def.name + (card.up ? '+' : '');
  let nameSize = w * 0.105;
  ctx.font = 'bold ' + nameSize + 'px Georgia, serif';
  while (ctx.measureText(label).width > w - 52 && nameSize > 9) {
    nameSize -= 1; ctx.font = 'bold ' + nameSize + 'px Georgia, serif';
  }
  text(ctx, label, 8, -h / 2 + w * 0.115, nameSize, card.up ? '#a8e8b0' : '#ffeecf', 'center', true);
  // art window
  const ay = -h / 2 + w * 0.20, ah = w * 0.52;
  const ag = ctx.createRadialGradient(0, ay + ah / 2, 4, 0, ay + ah / 2, w * 0.55);
  ag.addColorStop(0, 'hsla(' + def.hue + ',85%,62%,0.85)'); ag.addColorStop(1, 'hsla(' + def.hue + ',70%,24%,0.9)');
  rr(ctx, -w / 2 + 11, ay, w - 22, ah, 8); ctx.fillStyle = ag; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.stroke();
  drawIcon(ctx, def.icon, 0, ay + ah / 2, w * 0.42, 'rgba(255,244,220,0.95)');
  // type line
  text(ctx, def.type.toUpperCase() + ' · ' + def.rarity, 0, ay + ah + w * 0.085, w * 0.082, RARITY_COLOR[def.rarity], 'center', true);
  // rules text
  wrap(ctx, def.text, 0, ay + ah + w * 0.20, w - 24, w * 0.115, w * 0.098, INK);
  // cost orb
  const cost = opts.cost !== undefined ? opts.cost : def.cost;
  ctx.beginPath(); ctx.arc(-w / 2 + 4, -h / 2 + 4, w * 0.135, 0, 6.283);
  ctx.fillStyle = opts.unaffordable ? '#5a2e28' : '#2e6ea8'; ctx.fill();
  ctx.strokeStyle = '#cfe8ff'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(cost), -w / 2 + 4, -h / 2 + 5, w * 0.15, '#ffffff', 'center', true);
  ctx.restore();
  return h;
}
export function handLayout(G) {
  const C = G.combat; if (!C) return [];
  const n = C.hand.length;
  const w = n <= 5 ? 158 : n <= 7 ? 140 : 122;
  const spread = Math.min(760, n * (w * 0.82));
  return C.hand.map((card, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const hover = G.hoverCard === i || G.selected === i;
    return {
      card, i, w,
      x: 640 + (t - 0.5) * spread,
      y: 698 + Math.abs(t - 0.5) * 42 - (hover ? 64 : 0),
      rot: (t - 0.5) * 0.16 * (hover ? 0.25 : 1),
    };
  });
}

// ---------- screens ----------
function drawTitle(G, ctx) {
  backdrop(ctx, G);
  drawKeeper(ctx, G, 640, 400, 1.25);
  text(ctx, 'ASHFALL', 640, 128, 84, '#ffe9b8', 'center', true);
  text(ctx, 'R E L I Q U A R Y', 640, 192, 40, GOLD, 'center', true);
  wrap(ctx, 'A roguelike deckbuilder. Climb nine floors of the burning reliquary, draft cards, hoard relics, read enemy intents — and face the Ashfall Saint.', 640, 246, 760, 26, 19, INK);
  button(G, ctx, 520, 560, 240, 58, 'Begin the Climb', 'start', null, { size: 22 });
  text(ctx, 'Click cards to play them · E ends your turn · every run is seeded and different', 640, 656, 16, DIM);
  // fan of sample cards
  const sample = ['ignite', 'momentum', 'cataclysm'].map((id) => ({ id, up: false }));
  sample.forEach((c, i) => drawCard(G, ctx, c, 250 + i * 130, 668, 118, { rot: (i - 1) * 0.12 }));
  const sample2 = ['heart', 'ward', 'execution'].map((id) => ({ id, up: true }));
  sample2.forEach((c, i) => drawCard(G, ctx, c, 790 + i * 130, 668, 118, { rot: (i - 1) * 0.12 }));
}

function statusPips(ctx, items, x, y) {
  let cx = x;
  for (const [label, color] of items) {
    ctx.font = 'bold 13px Georgia, serif';
    const w = ctx.measureText(label).width + 16;
    rr(ctx, cx - w / 2, y - 11, w, 22, 11);
    ctx.fillStyle = 'rgba(10,8,6,0.78)'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, label, cx, y + 1, 13, color, 'center', true);
    cx += w + 7;
  }
}
function hpBar(ctx, x, y, w, hp, maxHp, block) {
  rr(ctx, x - w / 2, y, w, 20, 6); ctx.fillStyle = 'rgba(10,8,6,0.8)'; ctx.fill();
  rr(ctx, x - w / 2 + 2, y + 2, (w - 4) * clamp(hp / maxHp, 0, 1), 16, 5);
  ctx.fillStyle = hp / maxHp < 0.3 ? '#e04a3a' : '#b83a30'; ctx.fill();
  text(ctx, hp + ' / ' + maxHp, x, y + 11, 13.5, '#ffe9d8', 'center', true);
  if (block > 0) {
    ctx.beginPath(); ctx.arc(x - w / 2 - 4, y + 10, 15, 0, 6.283);
    ctx.fillStyle = '#2e5a8a'; ctx.fill(); ctx.strokeStyle = '#9fc4e8'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, String(block), x - w / 2 - 4, y + 11, 14, '#ffffff', 'center', true);
  }
}

function drawCombat(G, ctx) {
  const C = G.combat;
  backdrop(ctx, G, C.kind === 'boss' ? 'boss' : 'hall');
  topBar(G, ctx);
  text(ctx, C.kind === 'boss' ? 'THE FINAL FLOOR' : C.kind === 'elite' ? 'ELITE ENCOUNTER' : 'Floor ' + (G.floor + 1) + ' — Turn ' + C.turn,
    640, 70, 17, C.kind === 'elite' || C.kind === 'boss' ? '#ffb03c' : DIM, 'center', true);
  // player
  drawKeeper(ctx, G, 235, 405, 1.05);
  text(ctx, 'The Keeper', 235, 252, 19, INK, 'center', true);
  hpBar(ctx, 235, 540, 190, G.hp, G.maxHp, C.block);
  const pips = [];
  if (C.str) pips.push(['Strength ' + C.str, GOLD]);
  if (C.dex) pips.push(['Dexterity ' + C.dex, '#a8e8b0']);
  if (C.ward) pips.push(['Ward ' + C.ward, '#c9a8ff']);
  if (C.pyre) pips.push(['Pyre ' + C.pyre, '#ff9a3c']);
  if (C.phoenix) pips.push(['Phoenix Vow', '#ffb03c']);
  if (C.weak) pips.push(['Weak ' + C.weak, '#a8e8b0']);
  if (C.vuln) pips.push(['Vulnerable ' + C.vuln, '#ff9ad5']);
  if (pips.length) statusPips(ctx, pips, 235 - (pips.length - 1) * 52, 566);
  // enemies + intents
  for (const e of C.enemies) {
    const x = enemyX(G, e);
    if (e.dead) continue;
    const targeted = G.selected >= 0 && cardDef(C.hand[G.selected]).target === 'enemy';
    if (targeted || G.hoverEnemy === e.idx) {
      ctx.strokeStyle = targeted ? '#ffe9a8' : 'rgba(255,233,168,0.5)';
      ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
      ctx.beginPath(); ctx.ellipse(x, 405, 105, 150, 0, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    }
    drawEnemy(ctx, G, e, x, 405);
    // intent badge — readable before the hit
    const label = intentText(e);
    const danger = e.intent && e.intent.kind === 'attack';
    ctx.font = 'bold 17px Georgia, serif';
    const tw = ctx.measureText(label).width + 52;
    rr(ctx, x - tw / 2, 196, tw, 34, 17);
    ctx.fillStyle = danger ? 'rgba(120,26,18,0.92)' : 'rgba(24,34,52,0.92)'; ctx.fill();
    ctx.strokeStyle = danger ? '#ff8a6a' : '#9fc4e8'; ctx.lineWidth = 2; ctx.stroke();
    drawIcon(ctx, danger ? 'sword' : e.intent && e.intent.kind === 'defend' ? 'shield' : e.intent && e.intent.kind === 'ember' ? 'flame' : 'eye',
      x - tw / 2 + 20, 213, 22, danger ? '#ffb03c' : '#cfe8ff');
    text(ctx, label, x + 13, 214, 17, '#ffffff', 'center', true);
    text(ctx, e.name, x, e.kind === 'boss' ? 172 : 248, 17, INK, 'center', true);
    hpBar(ctx, x, 540, 190, e.hp, e.maxHp, e.block);
    const ep = [];
    if (e.ember) ep.push(['Ember ' + e.ember, '#ff9a3c']);
    if (e.str) ep.push(['Strength ' + e.str, GOLD]);
    if (e.weak) ep.push(['Weak ' + e.weak, '#a8e8b0']);
    if (e.vuln) ep.push(['Vulnerable ' + e.vuln, '#ff9ad5']);
    if (ep.length) statusPips(ctx, ep, x - (ep.length - 1) * 55, 566);
    hit(G, x - 128, 230, 256, 330, 'enemy', e.idx);
  }
  if (G.selected >= 0 && C.hand[G.selected] && cardDef(C.hand[G.selected]).target === 'enemy')
    text(ctx, 'Choose a target for ' + cardDef(C.hand[G.selected]).name, 640, 104, 19, '#ffe9a8', 'center', true);
  // energy orb
  const ex = 108, ey = 688;
  const eg = ctx.createRadialGradient(ex - 12, ey - 14, 4, ex, ey, 52);
  eg.addColorStop(0, '#bfe4ff'); eg.addColorStop(0.45, '#3a8ad4'); eg.addColorStop(1, '#173f66');
  ctx.beginPath(); ctx.arc(ex, ey, 48, 0, 6.283); ctx.fillStyle = eg; ctx.fill();
  ctx.strokeStyle = '#cfe8ff'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, C.energy + '/' + C.maxEnergy, ex, ey - 6, 30, '#ffffff', 'center', true);
  text(ctx, 'ENERGY', ex, ey + 22, 12, '#cfe8ff', 'center', true);
  // piles
  pile(ctx, G, 196, 688, C.drawPile.length, 'Draw pile', '#5a3a6e');
  pile(ctx, G, 1084, 688, C.discard.length, 'Discard', '#4a4038');
  pile(ctx, G, 1172, 688, C.exhaust.length, 'Exhaust', '#33302e');
  // end turn
  button(G, ctx, 1032, 556, 196, 56, C.busy ? 'Enemy turn…' : 'End Turn (E)', 'endTurn', null, { disabled: C.busy, size: 20 });
  text(ctx, 'Cards played this turn: ' + C.playedThisTurn, 1130, 632, 14, DIM);
  // hand
  const layout = handLayout(G);
  for (const L of layout) {
    const cost = cardCost(G, L.card);
    const born = clamp((G.time - (L.card.born || 0)) * 3.2, 0, 1);
    const y = lerp(880, L.y, born);
    drawCard(G, ctx, L.card, L.x, y, L.w, { rot: L.rot, cost, selected: G.selected === L.i, unaffordable: cost > C.energy });
    text(ctx, String(L.i + 1), L.x, y + L.w * 0.78, 13, DIM, 'center', true);
    hit(G, L.x - L.w / 2, y - L.w * 0.71, L.w, L.w * 1.42, 'card', L.i);
  }
  // played-card flyers
  for (const a of C.anim) {
    const t = clamp(a.t * 2.4, 0, 1);
    drawCard(G, ctx, a.card, lerp(640, 1084, t), lerp(430, 688, t * t), lerp(150, 70, t), { rot: t * 0.7 });
  }
}
function pile(ctx, G, x, y, n, label, color) {
  ctx.save(); ctx.translate(x, y);
  rr(ctx, -34, -48, 68, 96, 7); ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = 'rgba(232,220,196,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  drawIcon(ctx, 'flame', 0, -8, 34, 'rgba(255,210,140,0.9)');
  text(ctx, String(n), 0, 30, 20, '#ffffff', 'center', true);
  ctx.restore();
  text(ctx, label, x, y + 62, 13, DIM);
}

const NODE_STYLE = {
  battle: ['sword', '#c96a4c', 'Battle'], elite: ['skull', '#e04a3a', 'Elite'],
  rest: ['flame', '#8ae89a', 'Rest'], shop: ['coin', GOLD, 'Shop'],
  event: ['eye', '#c9a8ff', 'Event'], treasure: ['heart', '#ffb03c', 'Treasure'],
  boss: ['phoenix', '#ff5a3c', 'BOSS'],
};
function drawMap(G, ctx, overlay = false) {
  backdrop(ctx, G, 'map');
  if (!overlay) topBar(G, ctx);
  text(ctx, 'THE CLIMB — choose your next room', 640, 82, 26, '#ffe9b8', 'center', true);
  text(ctx, 'Nine floors. Every path ends at the Ashfall Saint.', 640, 112, 16, DIM);
  const reach = new Set(reachableNodes(G));
  // paths
  for (const n of G.map.floors.flat()) {
    for (const nid of n.next) {
      const m = G.map.byId[nid];
      const active = G.visited.has(n.id) && G.visited.has(nid);
      const open = reach.has(nid) && (!G.nodeId || n.id === G.nodeId);
      ctx.strokeStyle = active ? GOLD : open ? 'rgba(255,233,168,0.75)' : 'rgba(232,220,196,0.22)';
      ctx.lineWidth = active || open ? 3.5 : 2;
      ctx.setLineDash(open ? [7, 6] : []);
      ctx.beginPath(); ctx.moveTo(n.x, n.y);
      ctx.quadraticCurveTo((n.x + m.x) / 2, (n.y + m.y) / 2 - 18, m.x, m.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const n of G.map.floors.flat()) {
    const [icon, color, label] = NODE_STYLE[n.kind];
    const isReach = reach.has(n.id) && !overlay;
    const isHere = G.nodeId === n.id;
    const hov = G.hoverNode === n.id;
    const r = n.kind === 'boss' ? 40 : 30;
    if (isReach) {
      const pulse = 1 + Math.sin(G.time * 4) * 0.08;
      ctx.beginPath(); ctx.arc(n.x, n.y, r * 1.35 * pulse, 0, 6.283);
      ctx.fillStyle = 'rgba(255,210,76,0.16)'; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 6.283);
    ctx.fillStyle = G.visited.has(n.id) ? '#4a3a22' : '#241c16'; ctx.fill();
    ctx.strokeStyle = isHere ? '#ffffff' : isReach ? GOLD : color;
    ctx.lineWidth = isHere || hov ? 4 : 2.5; ctx.stroke();
    drawIcon(ctx, icon, n.x, n.y, r * 1.05, G.visited.has(n.id) && !isHere ? DIM : color);
    text(ctx, label, n.x, n.y + r + 15, 13.5, isReach ? '#ffe9b8' : DIM, 'center', isReach);
    if (isReach) hit(G, n.x - r - 6, n.y - r - 6, (r + 6) * 2, (r + 6) * 2 + 18, 'node', n.id);
  }
  text(ctx, 'Floor', 86, 400, 14, DIM);
  for (let f = 0; f < 9; f++) text(ctx, String(f + 1), 150 + f * 122, 700, 15, DIM, 'center', true);
  if (overlay) button(G, ctx, 540, 716, 200, 48, 'Close (M)', 'closeOverlay', null);
}

function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 16); ctx.fillStyle = 'rgba(16,12,9,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,76,0.5)'; ctx.lineWidth = 2; ctx.stroke();
}
function drawReward(G, ctx) {
  backdrop(ctx, G); topBar(G, ctx);
  const R = G.reward;
  text(ctx, R.treasure ? 'TREASURE ROOM' : 'VICTORY!', 640, 108, 44, '#ffe9b8', 'center', true);
  text(ctx, '+' + R.gold + ' gold', 640, 152, 22, GOLD, 'center', true);
  if (R.relic) {
    panel(ctx, 440, 178, 400, 84);
    drawIcon(ctx, RELIC_BY_ID[R.relic].icon, 492, 220, 44, GOLD);
    text(ctx, 'Relic: ' + RELIC_BY_ID[R.relic].name, 680, 202, 20, GOLD, 'center', true);
    wrap(ctx, RELIC_BY_ID[R.relic].text, 680, 234, 300, 18, 14.5, INK);
  }
  if (R.choices.length && !R.picked) {
    text(ctx, 'Draft one card into your deck — or skip to keep it lean', 640, 308, 20, INK, 'center', true);
    R.choices.forEach((id, i) => {
      const x = 640 + (i - 1) * 252, y = 520;
      const hov = Math.abs(G.mouse.x - x) < 105 && Math.abs(G.mouse.y - y) < 150;
      drawCard(G, ctx, { id, up: false }, x, y - (hov ? 16 : 0), hov ? 212 : 200, { selected: hov });
      hit(G, x - 106, y - 155, 212, 310, 'draft', id);
    });
    button(G, ctx, 560, 706, 160, 48, 'Skip card', 'skipDraft', null);
  } else {
    if (R.picked && !R.treasure) text(ctx, 'Card added to your deck.', 640, 330, 20, '#a8e8b0');
    button(G, ctx, 500, 470, 280, 60, 'Back to the Map', 'toMap', null, { size: 22 });
  }
}
function drawRest(G, ctx) {
  backdrop(ctx, G); topBar(G, ctx);
  text(ctx, 'REST SITE', 640, 110, 42, '#ffe9b8', 'center', true);
  drawKeeper(ctx, G, 640, 330, 0.95);
  const flick = 0.8 + 0.2 * Math.sin(G.time * 8);
  const fg = ctx.createRadialGradient(640, 500, 4, 640, 500, 130);
  fg.addColorStop(0, 'rgba(255,180,80,' + 0.8 * flick + ')'); fg.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(640, 500, 130, 0, 6.283); ctx.fill();
  drawIcon(ctx, 'flame', 640, 495, 74, '#ffb03c');
  const heal = Math.round(G.maxHp * 0.3);
  button(G, ctx, 300, 600, 300, 62, 'Rest — heal ' + heal + ' HP', 'restHeal', null, { size: 20 });
  button(G, ctx, 680, 600, 300, 62, 'Smith — upgrade a card', 'restSmith', null, { size: 20 });
  text(ctx, 'Choose one. The climb continues either way.', 640, 700, 16, DIM);
}
function drawSmith(G, ctx) {
  backdrop(ctx, G, 'map'); topBar(G, ctx);
  text(ctx, 'SMITH — choose a card to upgrade', 640, 92, 30, '#ffe9b8', 'center', true);
  const cards = G.deck.filter((c) => !c.up);
  cards.slice(0, 14).forEach((card, i) => {
    const x = 150 + (i % 7) * 165, y = 280 + Math.floor(i / 7) * 300;
    drawCard(G, ctx, { ...card, up: true }, x, y, 148);
    hit(G, x - 74, y - 106, 148, 212, 'smithPick', card.uid);
  });
  if (!cards.length) text(ctx, 'Every card is already upgraded.', 640, 380, 20, INK);
  button(G, ctx, 540, 706, 200, 48, 'Back', 'toRest', null);
}
function drawShop(G, ctx) {
  backdrop(ctx, G); topBar(G, ctx);
  const S = G.shop;
  text(ctx, 'THE ASH MERCHANT', 640, 96, 38, '#ffe9b8', 'center', true);
  text(ctx, '“Everything burns, friend. Spend before it does.”  ·  You have ' + G.gold + ' gold', 640, 136, 17, DIM);
  S.cards.forEach((item, i) => {
    const x = 215 + i * 230, y = 395;
    if (item.sold) { panel(ctx, x - 92, y - 132, 184, 264); text(ctx, 'SOLD', x, y, 24, DIM, 'center', true); return; }
    drawCard(G, ctx, { id: item.id, up: false }, x, y, 186);
    button(G, ctx, x - 70, y + 148, 140, 44, item.price + ' gold', 'buyCard', i, { disabled: G.gold < item.price, size: 17 });
  });
  // services row
  panel(ctx, 150, 622, 980, 118);
  if (S.relic && !S.relicSold) {
    drawIcon(ctx, RELIC_BY_ID[S.relic].icon, 215, 681, 46, GOLD);
    text(ctx, RELIC_BY_ID[S.relic].name, 380, 656, 18, GOLD, 'left', true);
    wrap(ctx, RELIC_BY_ID[S.relic].text, 380, 686, 300, 17, 13.5, INK);
    button(G, ctx, 545, 658, 130, 46, S.relicPrice + ' gold', 'buyRelic', null, { disabled: G.gold < S.relicPrice, size: 16 });
  } else text(ctx, 'Relic sold', 380, 681, 17, DIM);
  button(G, ctx, 705, 640, 190, 46, 'Heal 25 — ' + S.healPrice + 'g', 'buyHeal', null, { disabled: G.gold < S.healPrice || G.hp >= G.maxHp, size: 16 });
  button(G, ctx, 705, 692, 190, 40, S.removed ? 'Card removed' : 'Remove a card — ' + S.removePrice + 'g', 'buyRemove', null,
    { disabled: S.removed || G.gold < S.removePrice, size: 15 });
  button(G, ctx, 925, 652, 170, 56, 'Leave Shop', 'toMap', null, { size: 18 });
}
function drawRemove(G, ctx) {
  backdrop(ctx, G, 'map'); topBar(G, ctx);
  text(ctx, 'REMOVE — choose a card to burn from your deck', 640, 92, 28, '#ffe9b8', 'center', true);
  G.deck.slice(0, 21).forEach((card, i) => {
    const x = 120 + (i % 7) * 175, y = 270 + Math.floor(i / 7) * 235;
    drawCard(G, ctx, card, x, y, 132);
    hit(G, x - 66, y - 94, 132, 188, 'removePick', card.uid);
  });
  button(G, ctx, 540, 720, 200, 46, 'Back', 'backShop', null);
}
function drawEvent(G, ctx) {
  backdrop(ctx, G); topBar(G, ctx);
  const E = G.event;
  panel(ctx, 290, 120, 700, 560);
  drawIcon(ctx, 'eye', 640, 205, 66, '#c9a8ff');
  text(ctx, E.title, 640, 278, 34, '#ffe9b8', 'center', true);
  wrap(ctx, E.body, 640, 335, 600, 26, 19, INK);
  if (G.eventResult) {
    wrap(ctx, G.eventResult, 640, 445, 600, 26, 20, '#a8e8b0');
    button(G, ctx, 500, 540, 280, 56, 'Back to the Map', 'toMap', null, { size: 20 });
  } else {
    E.choices.forEach((c, i) => button(G, ctx, 390, 425 + i * 78, 500, 60, c.label, 'eventChoice', i, { size: 18 }));
  }
}
function drawEnd(G, ctx, won) {
  backdrop(ctx, G, won ? 'hall' : 'boss');
  if (won) drawKeeper(ctx, G, 640, 420, 1.3);
  text(ctx, won ? 'THE SAINT IS ASH' : 'YOU ARE ASH', 640, 150, 58, won ? '#ffe9b8' : '#ff8a6a', 'center', true);
  wrap(ctx, won
    ? 'The reliquary cools. Your deck — drafted, upgraded, and scarred — rests in the lantern light. The climb is yours.'
    : 'The reliquary keeps what it burns. Draft leaner, block the big intents, and ignite your Ember before it fades.',
    640, 225, 820, 28, 20, INK);
  panel(ctx, 440, 560, 400, 118);
  text(ctx, 'Floor reached: ' + (G.floor + 1) + ' / 9', 640, 592, 19, INK, 'center', true);
  text(ctx, 'Enemies slain: ' + G.kills + '   ·   Cards played: ' + G.cardsPlayed, 640, 626, 17, DIM);
  text(ctx, 'Deck: ' + G.deck.length + ' cards   ·   Relics: ' + G.relics.length + '   ·   Seed ' + G.seed, 640, 654, 17, DIM);
  button(G, ctx, 500, 700, 280, 56, 'New Run', 'restart', null, { size: 21 });
}
function drawDeckOverlay(G, ctx) {
  ctx.fillStyle = 'rgba(8,6,5,0.9)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'YOUR DECK — ' + G.deck.length + ' cards', 640, 62, 30, '#ffe9b8', 'center', true);
  const sorted = G.deck.slice().sort((a, b) => cardDef(a).name.localeCompare(cardDef(b).name));
  sorted.slice(0, 24).forEach((card, i) => {
    const x = 105 + (i % 8) * 153, y = 215 + Math.floor(i / 8) * 215;
    drawCard(G, ctx, card, x, y, 132);
  });
  if (sorted.length > 24) text(ctx, '…and ' + (sorted.length - 24) + ' more', 640, 742, 16, DIM);
  button(G, ctx, 1090, 716, 150, 48, 'Close (D)', 'closeOverlay', null);
}
function drawHelp(G, ctx) {
  ctx.fillStyle = 'rgba(8,6,5,0.92)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 240, 90, 800, 600);
  text(ctx, 'HOW TO CLIMB', 640, 140, 34, '#ffe9b8', 'center', true);
  const lines = [
    'Each turn: 3 Energy, draw 5. Click a card to play it;',
    'attack cards then ask for a target. Keys 1-9 play, E ends turn.',
    '',
    'INTENTS above enemies show exactly what they will do next.',
    'Block absorbs damage but resets each turn (Ward does not).',
    'EMBER burns its holder at end of your turn, then fades by 1 —',
    'stack it, then Ignite it for double. Weak cuts attacks by 25%;',
    'Vulnerable makes a target take 50% more. Strength adds damage.',
    '',
    'After each battle draft 1 of 3 cards, or skip. Elites drop relics.',
    'Rest to heal or upgrade. Shops sell cards, relics, healing, removal.',
    'Nine floors, branching paths, one Ashfall Saint. Good luck, Keeper.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 195 + i * 34, 18.5, INK));
  button(G, ctx, 540, 716, 200, 48, 'Close (H)', 'closeOverlay', null);
}

export function render(G, ctx) {
  G.hits = [];
  ctx.save();
  if (G.shake > 0.2) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  switch (G.screen) {
    case 'title': drawTitle(G, ctx); break;
    case 'map': drawMap(G, ctx); break;
    case 'combat': drawCombat(G, ctx); break;
    case 'reward': drawReward(G, ctx); break;
    case 'rest': drawRest(G, ctx); break;
    case 'smith': drawSmith(G, ctx); break;
    case 'shop': drawShop(G, ctx); break;
    case 'remove': drawRemove(G, ctx); break;
    case 'event': drawEvent(G, ctx); break;
    case 'victory': drawEnd(G, ctx, true); break;
    case 'dead': drawEnd(G, ctx, false); break;
    default: drawMap(G, ctx);
  }
  // particles + floaters above everything
  for (const p of G.particles) {
    ctx.fillStyle = p.color; ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of G.floaters) {
    const a = clamp(1.4 - f.t, 0, 1);
    ctx.globalAlpha = a;
    text(ctx, f.text, f.x, f.y - f.t * 62, f.big ? 34 : 21, f.color, 'center', true);
  }
  ctx.globalAlpha = 1;
  if (G.messageT > 0 && G.message) {
    ctx.font = 'bold 19px Georgia, serif';
    const w = ctx.measureText(G.message).width + 44;
    rr(ctx, 640 - w / 2, 52, w, 38, 19);
    ctx.fillStyle = 'rgba(12,9,7,0.88)'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, G.message, 640, 72, 19, '#ffe9b8', 'center', true);
  }
  if (G.overlay === 'deck') drawDeckOverlay(G, ctx);
  else if (G.overlay === 'help') drawHelp(G, ctx);
  else if (G.overlay === 'map') drawMap(G, ctx, true);
  ctx.restore();
}
