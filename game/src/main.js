// main.js — boot, input (mouse + keyboard), the frame loop, and the
// ?shot= screenshot presets that stage real game states for the dossier.
import { clamp } from './random.js';
import {
  newRun, newCard, enterNode, playCard, endTurn, cardDef, cardCost,
  gainRelic, startCombat, say,
} from './engine.js';
import { render, handLayout, W, H } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '', 10) || Math.floor(Math.random() * 900000 + 100000);
let G = newRun(seed);
G.mouse = { x: -99, y: -99 };

function freshRun() {
  G = newRun(Math.floor(Math.random() * 900000 + 100000));
  G.mouse = { x: -99, y: -99 };
  G.screen = 'map';
  say(G, 'Choose your first room.');
}

function stageShot(name) {
  G = newRun(20261213);
  G.mouse = { x: -99, y: -99 };
  G.deck = ['strike', 'guard', 'kindle', 'momentum', 'ignite', 'ward', 'flurry', 'riposte', 'expose', 'cataclysm', 'heart', 'twinfang']
    .map((id, i) => newCard(id, i % 4 === 0));
  G.relics = ['emberheart', 'ironbell', 'whetstone'];
  G.gold = 187;
  if (name === 'map') {
    G.floor = 3; G.hp = 54;
    const path = [G.map.floors[0][0]];
    for (let f = 1; f <= 3; f++) path.push(G.map.byId[path[f - 1].next[0]]);
    path.forEach((n) => G.visited.add(n.id));
    path[1].kind = 'battle'; path[2].kind = 'elite'; path[3].kind = 'rest';
    G.nodeId = path[3].id; G.floor = 3;
    G.screen = 'map';
  } else if (name === 'reward') {
    G.floor = 4; G.hp = 49;
    gainRelic(G, 'lantern');
    G.reward = { gold: 58, choices: ['cataclysm', 'momentum', 'heart'], relic: 'lantern', picked: false };
    G.screen = 'reward';
  } else if (name === 'boss') {
    G.floor = 8; G.hp = 41; G.gold = 96;
    G.relics = ['emberheart', 'ironbell', 'whetstone', 'mirror', 'vial'];
    startCombat(G, 'boss');
    const C = G.combat, boss = C.enemies[0];
    boss.hp = 92; boss.ember = 7; boss.vuln = 2; boss.str = 2;
    boss.intent = { kind: 'attack', dmg: 8, hits: 3, w: 1 };
    C.block = 14; C.str = 3; C.ward = 3; C.pyre = 2; C.energy = 4; C.maxEnergy = 4; C.turn = 6; C.playedThisTurn = 2; C.playedThisCombat = 14;
    C.hand = [newCard('ignite', true), newCard('momentum'), newCard('riposte', true), newCard('secondwind'), newCard('execution')];
    C.hand.forEach((c) => { c.born = -10; });
    G.messageT = 0;
  } else { // combat — the cover shot
    G.floor = 5; G.hp = 57;
    startCombat(G, 'elite');
    const C = G.combat;
    C.enemies.forEach((e, i) => {
      e.ember = i === 0 ? 6 : 3; e.vuln = i === 0 ? 2 : 0; e.weak = i === 1 ? 1 : 0;
      e.hp = Math.round(e.maxHp * (i === 0 ? 0.62 : 0.8));
    });
    C.enemies[0].intent = { kind: 'attack', dmg: 13, w: 1 };
    if (C.enemies[1]) C.enemies[1].intent = { kind: 'attack', dmg: 6, hits: 2, w: 1 };
    C.block = 11; C.str = 2; C.energy = 3; C.turn = 4; C.playedThisTurn = 1; C.playedThisCombat = 9;
    C.hand = [newCard('momentum'), newCard('ignite'), newCard('flurry'), newCard('ward', true), newCard('twinfang')];
    C.hand.forEach((c) => { c.born = -10; });
    G.selected = 1; // Ignite selected, targets ringed
    G.messageT = 0;
  }
  G.time = 3.2;
}
const shot = params.get('shot');
if (shot) stageShot(shot);

// ---------- input ----------
function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('mousemove', (ev) => {
  G.mouse = toGame(ev);
  G.hoverCard = -1; G.hoverNode = null; G.hoverEnemy = -1;
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const h = G.hits[i];
    if (G.mouse.x >= h.x && G.mouse.x <= h.x + h.w && G.mouse.y >= h.y && G.mouse.y <= h.y + h.h) {
      if (h.action === 'card') G.hoverCard = h.data;
      if (h.action === 'node') G.hoverNode = h.data;
      if (h.action === 'enemy') G.hoverEnemy = h.data;
      break;
    }
  }
});
canvas.addEventListener('click', (ev) => {
  G.mouse = toGame(ev);
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const h = G.hits[i];
    if (G.mouse.x >= h.x && G.mouse.x <= h.x + h.w && G.mouse.y >= h.y && G.mouse.y <= h.y + h.h) {
      act(h.action, h.data);
      return;
    }
  }
  if (G.screen === 'combat') G.selected = -1;
});
function tryPlay(index) {
  const C = G.combat; if (!C || !C.hand[index]) return;
  const def = cardDef(C.hand[index]);
  if (cardCost(G, C.hand[index]) > C.energy) { say(G, 'Not enough energy for ' + def.name + '.'); return; }
  if (def.target === 'enemy') {
    if (G.selected === index) { G.selected = -1; return; }
    G.selected = index; sfx.click();
    say(G, 'Choose a target for ' + def.name + '.');
  } else playCard(G, index);
}
function act(action, data) {
  if (G.overlay && action !== 'closeOverlay' && action !== 'overlay') return;
  switch (action) {
    case 'start': freshRun(); sfx.power(); break;
    case 'restart': freshRun(); break;
    case 'node': { const n = G.map.byId[data]; G.eventResult = null; enterNode(G, n); sfx.click(); break; }
    case 'card': tryPlay(data); break;
    case 'enemy':
      if (G.selected >= 0) playCard(G, G.selected, data);
      break;
    case 'endTurn': endTurn(G); break;
    case 'draft':
      G.deck.push(newCard(data)); G.reward.picked = true; sfx.power();
      say(G, cardDef({ id: data }).name + ' added to your deck.');
      break;
    case 'skipDraft': G.reward.picked = true; G.reward.choices = []; break;
    case 'toMap': G.screen = 'map'; G.eventResult = null; break;
    case 'restHeal': {
      const heal = Math.round(G.maxHp * 0.3);
      G.hp = clamp(G.hp + heal, 0, G.maxHp); sfx.heal();
      G.screen = 'map'; say(G, 'You rest by the flame. +' + heal + ' HP.');
      break;
    }
    case 'restSmith': G.screen = 'smith'; break;
    case 'toRest': G.screen = 'rest'; break;
    case 'smithPick': {
      const card = G.deck.find((c) => c.uid === data);
      if (card) { card.up = true; sfx.power(); say(G, cardDef(card).name + ' upgraded!'); }
      G.screen = 'map';
      break;
    }
    case 'buyCard': {
      const item = G.shop.cards[data];
      if (item && !item.sold && G.gold >= item.price) {
        G.gold -= item.price; item.sold = true;
        G.deck.push(newCard(item.id)); sfx.coin();
        say(G, cardDef({ id: item.id }).name + ' added to your deck.');
      }
      break;
    }
    case 'buyRelic':
      if (G.shop.relic && !G.shop.relicSold && G.gold >= G.shop.relicPrice) {
        G.gold -= G.shop.relicPrice; G.shop.relicSold = true;
        gainRelic(G, G.shop.relic); sfx.power();
      }
      break;
    case 'buyHeal':
      if (G.gold >= G.shop.healPrice && G.hp < G.maxHp) {
        G.gold -= G.shop.healPrice;
        G.hp = clamp(G.hp + 25, 0, G.maxHp); sfx.heal();
      }
      break;
    case 'buyRemove': G.screen = 'remove'; break;
    case 'backShop': G.screen = 'shop'; break;
    case 'removePick': {
      const i = G.deck.findIndex((c) => c.uid === data);
      if (i >= 0 && G.gold >= G.shop.removePrice) {
        G.gold -= G.shop.removePrice; G.shop.removed = true;
        const gone = G.deck.splice(i, 1)[0];
        say(G, cardDef(gone).name + ' burned from your deck.'); sfx.ember();
      }
      G.screen = 'shop';
      break;
    }
    case 'eventChoice': {
      const choice = G.event.choices[data];
      G.eventResult = choice.apply(G); sfx.power();
      break;
    }
    case 'overlay': G.overlay = G.overlay === data ? null : data; break;
    case 'closeOverlay': G.overlay = null; break;
  }
}
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'd') { G.overlay = G.overlay === 'deck' ? null : 'deck'; return; }
  if (k === 'm') { G.overlay = G.overlay === 'map' ? null : 'map'; return; }
  if (k === 'h') { G.overlay = G.overlay === 'help' ? null : 'help'; return; }
  if (k === 'escape') { G.overlay = null; G.selected = -1; return; }
  if (G.overlay) return;
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) { freshRun(); return; }
  if ((G.screen === 'victory' || G.screen === 'dead') && k === 'r') { freshRun(); return; }
  if (G.screen === 'combat') {
    if (k === 'e' || k === ' ') { ev.preventDefault(); endTurn(G); }
    const n = parseInt(k, 10);
    if (n >= 1 && n <= 9) tryPlay(n - 1);
  }
});

// ---------- frame loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.time += dt;
  G.shake = Math.max(0, G.shake - dt * 26);
  if (G.messageT > 0) G.messageT -= dt;
  G.floaters = G.floaters.filter((f) => (f.t += dt) < 1.5);
  G.particles = G.particles.filter((p) => {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt;
    return p.t < p.life;
  });
  if (G.combat) {
    G.combat.anim = G.combat.anim.filter((a) => (a.t += dt) < 0.45);
    for (const e of G.combat.enemies) {
      e.flash = Math.max(0, e.flash - dt * 3);
      e.lunge = Math.max(0, e.lunge - dt * 2.2);
    }
  }
  render(G, ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// expose for local play-testing in devtools
window.__ashfall = () => G;
export { handLayout };
