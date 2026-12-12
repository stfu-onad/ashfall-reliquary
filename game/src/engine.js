// engine.js — run state, the branching map, and combat rules.
// Pure logic: no drawing here. render.js paints whatever this holds,
// input.js (in main.js) calls the actions. Floaters/particles are
// visual events the engine queues for the renderer to animate.
import { makeRng, clamp } from './random.js';
import { CARD_BY_ID, STARTER_DECK, RELICS, ENEMIES, ENCOUNTERS, ELITES } from './cards.js';
import { sfx } from './audio.js';

let uid = 1;
export const newCard = (id, up = false) => ({ uid: uid++, id, up });
export function cardDef(card) {
  const base = CARD_BY_ID[card.id];
  if (!card.up || !base.up) return base;
  return { ...base, ...base.up, fx: { ...base.fx, ...(base.up.fx || {}) } };
}
export function cardCost(G, card) {
  const def = cardDef(card);
  if (G.combat && G.combat.mirrorFree && !G.combat.playedThisCombat) return 0;
  return def.cost;
}

export function newRun(seed) {
  const rng = makeRng(seed);
  const G = {
    seed, rng, screen: 'title', floor: 0, gold: 99,
    hp: 80, maxHp: 80, deck: STARTER_DECK.map((id) => newCard(id)),
    relics: [], map: buildMap(rng), nodeId: null, visited: new Set(),
    combat: null, reward: null, shop: null, event: null, overlay: null,
    floaters: [], particles: [], shake: 0, log: [], kills: 0, cardsPlayed: 0,
    selected: -1, hoverCard: -1, hoverNode: null, hoverEnemy: -1, time: 0,
    message: '', messageT: 0, won: false,
  };
  return G;
}

// 9 floors of branching rooms ending in the boss. Each node links to
// 1-3 nodes on the next floor; types are dealt so every path mixes
// fights with rest/shop/event/treasure rooms.
export function buildMap(rng) {
  const floors = [];
  const kinds = ['battle', 'battle', 'battle', 'elite', 'rest', 'shop', 'event', 'treasure'];
  for (let f = 0; f < 9; f++) {
    const width = f === 8 ? 1 : rng.int(2, 4);
    const row = [];
    for (let i = 0; i < width; i++) {
      let kind = 'battle';
      if (f === 8) kind = 'boss';
      else if (f === 0) kind = 'battle';
      else if (f === 4 && i === 0) kind = 'treasure';
      else if (f === 7) kind = i === 0 ? 'rest' : rng.pick(['elite', 'shop', 'battle']);
      else kind = rng.pick(kinds);
      row.push({ id: f + '-' + i, floor: f, col: i, kind, next: [], x: 0, y: 0 });
    }
    floors.push(row);
  }
  for (let f = 0; f < 8; f++) {
    const cur = floors[f], nxt = floors[f + 1];
    cur.forEach((node, i) => {
      const targets = new Set();
      const mid = Math.round((i / Math.max(1, cur.length - 1)) * (nxt.length - 1)) || 0;
      targets.add(clamp(mid, 0, nxt.length - 1));
      if (rng.chance(0.55)) targets.add(clamp(mid + rng.pick([-1, 1]), 0, nxt.length - 1));
      node.next = [...targets].map((j) => nxt[j].id);
    });
    // every next-floor node must be reachable from somewhere
    nxt.forEach((node, j) => {
      if (!cur.some((n) => n.next.includes(node.id))) {
        const from = cur[clamp(Math.round((j / Math.max(1, nxt.length - 1)) * (cur.length - 1)) || 0, 0, cur.length - 1)];
        from.next.push(node.id);
      }
    });
  }
  const all = floors.flat();
  for (const n of all) {
    const row = floors[n.floor];
    n.x = 150 + n.floor * 122;
    n.y = 400 + (n.col - (row.length - 1) / 2) * 128 + ((n.floor * 37 + n.col * 53) % 29) - 14;
  }
  return { floors, byId: Object.fromEntries(all.map((n) => [n.id, n])) };
}
export function reachableNodes(G) {
  if (!G.nodeId) return G.map.floors[0].map((n) => n.id);
  return G.map.byId[G.nodeId].next;
}

export function hasRelic(G, id) { return G.relics.includes(id); }
export function gainRelic(G, id) { if (!hasRelic(G, id)) G.relics.push(id); }
export function randomRelic(G) {
  const left = RELICS.filter((r) => !hasRelic(G, r.id));
  return left.length ? G.rng.pick(left).id : null;
}
export function draftChoices(G, n = 3) {
  const pool = Object.values(CARD_BY_ID).filter((c) => c.rarity !== 'starter');
  const out = [];
  const used = new Set();
  while (out.length < n) {
    const roll = G.rng.next();
    const rarity = roll < 0.08 ? 'rare' : roll < 0.38 ? 'uncommon' : 'common';
    const cands = pool.filter((c) => c.rarity === rarity && !used.has(c.id));
    if (!cands.length) continue;
    const c = G.rng.pick(cands);
    used.add(c.id); out.push(c.id);
  }
  return out;
}

// ---------------- combat ----------------
export function startCombat(G, kind) {
  const rng = G.rng;
  let kinds;
  if (kind === 'boss') kinds = ['boss'];
  else if (kind === 'elite') kinds = rng.pick(ELITES);
  else kinds = ENCOUNTERS[clamp(G.floor === 0 ? rng.int(0, 1) : G.floor + rng.int(0, 3), 0, ENCOUNTERS.length - 1)];
  const scale = 1 + G.floor * 0.03;
  const enemies = kinds.map((k, i) => {
    const def = ENEMIES[k];
    const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * (k === 'boss' ? 1 : scale));
    return {
      kind: k, name: def.name, shape: def.shape, hue: def.hue, hp, maxHp: hp,
      block: 0, str: 0, weak: 0, vuln: 0, ember: 0, intent: null, idx: i,
      flash: 0, lunge: 0, dead: false, phase: rng.range(0, 6.28),
    };
  });
  G.combat = {
    kind, enemies, turn: 0, energy: 3, maxEnergy: 3, block: 0, ward: 0,
    str: hasRelic(G, 'whetstone') ? 1 : 0, dex: 0, weak: 0, vuln: 0,
    pyre: 0, drawPerTurn: 5, phoenix: false, mirrorFree: hasRelic(G, 'mirror'),
    playedThisCombat: 0, playedThisTurn: 0, busy: false,
    drawPile: rng.shuffle(G.deck.map((c) => ({ ...c }))), hand: [], discard: [], exhaust: [],
    anim: [], // {card, t, from} cards flying to discard
  };
  if (hasRelic(G, 'ironbell')) G.combat.block += 8;
  if (hasRelic(G, 'emberheart')) enemies.forEach((e) => { e.ember += 3; });
  G.screen = 'combat'; G.selected = -1;
  rollIntents(G);
  startTurn(G, true);
  say(G, kind === 'boss' ? 'The Ashfall Saint rises.' : 'Enemies approach!');
}
function rollIntents(G) {
  for (const e of G.combat.enemies) {
    if (e.dead) { e.intent = null; continue; }
    const moves = ENEMIES[e.kind].moves;
    const total = moves.reduce((s, m) => s + m.w, 0);
    let r = G.rng.next() * total;
    e.intent = moves[moves.length - 1];
    for (const m of moves) { r -= m.w; if (r <= 0) { e.intent = m; break; } }
  }
}
export function intentText(e) {
  const m = e.intent; if (!m) return '';
  if (m.kind === 'attack') {
    const d = Math.max(0, m.dmg + e.str);
    const shown = e.weak > 0 ? Math.floor(d * 0.75) : d;
    return 'Attack ' + shown + (m.hits > 1 ? ' x' + m.hits : '');
  }
  if (m.kind === 'defend') return 'Defend ' + m.block;
  if (m.kind === 'buff') return 'Buff +' + m.str + ' Str';
  if (m.kind === 'ember') return 'Ember ' + m.ember;
  return 'Debuff';
}
function startTurn(G, first = false) {
  const C = G.combat;
  C.turn++; C.playedThisTurn = 0;
  C.energy = C.maxEnergy + (first && hasRelic(G, 'anchor') ? 1 : 0);
  if (!first) { C.block = C.ward; }
  if (C.pyre > 0 && !first) {
    for (const e of C.enemies) if (!e.dead) { e.ember += C.pyre; floater(G, enemyX(G, e), 250, '+' + C.pyre + ' Ember', '#ff9a3c'); }
  }
  drawCards(G, C.drawPerTurn + (first && hasRelic(G, 'quill') ? 1 : 0));
  sfx.turn();
}
export function drawCards(G, n) {
  const C = G.combat;
  for (let i = 0; i < n; i++) {
    if (C.hand.length >= 10) return;
    if (!C.drawPile.length) {
      if (!C.discard.length) return;
      C.drawPile = G.rng.shuffle(C.discard); C.discard = [];
      say(G, 'Discard shuffled into deck.');
    }
    const card = C.drawPile.pop();
    card.born = G.time;
    C.hand.push(card);
  }
}
export const enemyX = (G, e) => {
  const alive = G.combat.enemies;
  const n = alive.length;
  const spacing = n === 1 ? 0 : n === 2 ? 250 : 215;
  return 830 + (e.idx - (n - 1) / 2) * spacing;
};
export function floater(G, x, y, text, color = '#ffd98a', big = false) {
  G.floaters.push({ x: x + (Math.random() * 36 - 18), y, text, color, t: 0, big });
}
export function burst(G, x, y, color, n = 14, speed = 160) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, v = speed * (0.3 + Math.random() * 0.9);
    G.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, life: 0.5 + Math.random() * 0.5, color, r: 2 + Math.random() * 3.5 });
  }
}
export function say(G, text) { G.message = text; G.messageT = 2.6; }

function damageEnemy(G, e, raw, opts = {}) {
  if (e.dead) return 0;
  let dmg = raw;
  if (opts.fromAttack) dmg += G.combat.str;
  if (opts.fromAttack && G.combat.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp -= dmg; e.flash = 1;
  const x = enemyX(G, e);
  floater(G, x, 300, blocked && !dmg ? 'Blocked' : '-' + dmg, dmg >= 14 ? '#ff5a3c' : '#ffd98a', dmg >= 14);
  burst(G, x, 360, dmg > 0 ? '#ff8a4c' : '#9fc4e8', dmg > 0 ? 16 : 6);
  if (dmg > 0) G.shake = Math.max(G.shake, Math.min(9, 2 + dmg * 0.35));
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; e.hp = 0; G.kills++;
    floater(G, x, 260, 'SLAIN', '#ffe9a8', true);
    burst(G, x, 380, '#e8dcc4', 34, 230); sfx.die();
  }
  return dmg;
}
export function damagePlayer(G, raw, source = null) {
  const C = G.combat;
  let dmg = Math.max(0, raw);
  if (C && C.vuln > 0) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (C) { blocked = Math.min(C.block, dmg); C.block -= blocked; dmg -= blocked; }
  G.hp -= dmg;
  floater(G, 235, 320, blocked && !dmg ? 'Blocked ' + blocked : '-' + dmg, dmg ? '#ff6a5a' : '#9fc4e8', dmg >= 12);
  if (dmg > 0) { G.shake = Math.max(G.shake, 6); burst(G, 235, 400, '#ff6a5a', 16); sfx.hurt(); }
  else sfx.block();
  if (source && dmg > 0 && hasRelic(G, 'thornmail')) damageEnemy(G, source, 3);
  if (G.hp <= 0) {
    if (C && C.phoenix) {
      C.phoenix = false; G.hp = 20;
      say(G, 'The Phoenix Vow burns — you rise at 20 HP!');
      burst(G, 235, 400, '#ffb03c', 46, 280); sfx.power();
    } else {
      G.hp = 0; G.screen = 'dead'; sfx.die();
    }
  }
  return dmg;
}

// Play hand[index]; targetIdx needed only for target:'enemy' cards.
export function playCard(G, index, targetIdx = -1) {
  const C = G.combat;
  if (!C || C.busy || G.screen !== 'combat') return false;
  const card = C.hand[index]; if (!card) return false;
  const def = cardDef(card), fx = def.fx;
  const cost = cardCost(G, card);
  if (cost > C.energy) { say(G, 'Not enough energy.'); return false; }
  let targets = [];
  if (def.target === 'enemy') {
    const e = C.enemies[targetIdx];
    if (!e || e.dead) { say(G, 'Choose a target.'); return false; }
    targets = [e];
  } else if (def.target === 'all') targets = C.enemies.filter((e) => !e.dead);
  C.energy -= cost;
  C.hand.splice(index, 1);
  C.playedThisCombat++; C.playedThisTurn++; G.cardsPlayed++;
  G.selected = -1;
  C.anim.push({ card, t: 0 });
  sfx.card();
  if (fx.selfDmg) damagePlayer(G, fx.selfDmg);
  if (fx.block) { C.block += fx.block + C.dex; floater(G, 235, 300, '+' + (fx.block + C.dex) + ' Block', '#9fc4e8'); sfx.block(); }
  if (fx.ward) { C.ward += fx.ward; C.block += fx.ward; floater(G, 235, 300, '+' + fx.ward + ' Ward', '#c9a8ff'); }
  if (fx.str) { C.str += fx.str; floater(G, 235, 280, '+' + fx.str + ' Strength', '#ffd98a'); }
  if (fx.dex) { C.dex += fx.dex; floater(G, 235, 280, '+' + fx.dex + ' Dexterity', '#a8e8b0'); }
  if (fx.pyre) { C.pyre += fx.pyre; floater(G, 235, 280, 'Pyre Litany', '#ff9a3c'); sfx.power(); }
  if (fx.maxEnergy) { C.maxEnergy += fx.maxEnergy; C.energy += fx.maxEnergy; }
  if (fx.drawPerTurn) C.drawPerTurn += fx.drawPerTurn;
  if (fx.phoenix) { C.phoenix = true; floater(G, 235, 280, 'Phoenix Vow', '#ffb03c', true); sfx.power(); }
  if (fx.purge) { C.weak = 0; C.vuln = 0; floater(G, 235, 300, 'Purged', '#a8e8e0'); }
  if (fx.heal) { G.hp = clamp(G.hp + fx.heal, 0, G.maxHp); floater(G, 235, 290, '+' + fx.heal + ' HP', '#8ae89a'); sfx.heal(); }
  if (fx.gold) { G.gold += fx.gold; floater(G, 235, 270, '+' + fx.gold + ' gold', '#ffd24c'); sfx.coin(); }
  if (fx.energy) C.energy += fx.energy;
  for (const e of targets) {
    const x = enemyX(G, e);
    if (fx.ignite && e.ember > 0) {
      const boom = e.ember * fx.ignite; e.ember = 0;
      floater(G, x, 240, 'IGNITE ' + boom + '!', '#ff7a2c', true);
      burst(G, x, 360, '#ff7a2c', 40, 300); sfx.ember();
      damageEnemy(G, e, boom);
    } else if (fx.ignite) floater(G, x, 280, 'No Ember!', '#c9b896');
    if (fx.dmg) {
      let base = fx.dmg + (fx.momentum ? fx.momentum * (C.playedThisTurn - 1) : 0);
      if (fx.execute && e.hp <= e.maxHp / 2) base *= fx.execute;
      const hits = fx.hits || 1;
      for (let h = 0; h < hits; h++) damageEnemy(G, e, base, { fromAttack: true });
      sfx.hit(base >= 14);
    }
    if (!e.dead) {
      if (fx.ember) { e.ember += fx.ember; floater(G, x, 255, '+' + fx.ember + ' Ember', '#ff9a3c'); }
      if (fx.weak) { e.weak += fx.weak; floater(G, x, 270, 'Weak ' + e.weak, '#a8e8b0'); }
      if (fx.vuln) { e.vuln += fx.vuln; floater(G, x, 285, 'Vulnerable ' + e.vuln, '#ff9ad5'); }
    }
  }
  if (fx.draw) drawCards(G, fx.draw);
  if (def.type === 'power' || fx.exhaustSelf) C.exhaust.push(card);
  else C.discard.push(card);
  checkCombatEnd(G);
  return true;
}

export function endTurn(G) {
  const C = G.combat;
  if (!C || C.busy || G.screen !== 'combat') return;
  C.busy = true; G.selected = -1;
  // discard hand except Retain cards
  C.hand = C.hand.filter((card) => {
    if (cardDef(card).fx.retain) return true;
    C.discard.push(card); return false;
  });
  // Ember burns at the end of your turn, then ticks down by 1.
  let delay = 350;
  for (const e of C.enemies) {
    if (!e.dead && e.ember > 0) {
      const burn = e.ember;
      setTimeout(() => { if (G.combat === C && !e.dead) { floater(G, enemyX(G, e), 250, 'Ember -' + burn, '#ff9a3c'); damageEnemy(G, e, burn); sfx.ember(); } }, delay);
      e.ember = Math.max(0, e.ember - 1);
      delay += 320;
    }
  }
  setTimeout(() => enemyPhase(G), delay);
}
function enemyPhase(G) {
  const C = G.combat; if (!C) return;
  if (checkCombatEnd(G)) return;
  let delay = 150;
  const actors = C.enemies.filter((e) => !e.dead);
  for (const e of actors) {
    setTimeout(() => {
      if (G.combat !== C || e.dead || G.screen !== 'combat') return;
      e.block = 0;
      const m = e.intent; e.lunge = 1;
      if (!m) return;
      if (m.kind === 'attack') {
        let d = Math.max(0, m.dmg + e.str);
        if (e.weak > 0) d = Math.floor(d * 0.75);
        for (let h = 0; h < (m.hits || 1); h++) damagePlayer(G, d, e);
        sfx.hit(d >= 13);
      } else if (m.kind === 'defend') { e.block += m.block; floater(G, enemyX(G, e), 280, '+' + m.block + ' Block', '#9fc4e8'); sfx.block(); }
      else if (m.kind === 'buff') { e.str += m.str; floater(G, enemyX(G, e), 280, '+' + m.str + ' Strength', '#ffd98a'); sfx.power(); }
      else if (m.kind === 'ember') { damagePlayer(G, m.ember, e); floater(G, 235, 260, 'Burned!', '#ff9a3c'); sfx.ember(); }
      else if (m.kind === 'debuff') {
        if (m.weak) C.weak += m.weak;
        if (m.vuln) C.vuln += m.vuln;
        floater(G, 235, 280, (m.weak ? 'Weak ' : '') + (m.vuln ? 'Vulnerable' : ''), '#ff9ad5');
      }
    }, delay);
    delay += 620;
  }
  setTimeout(() => {
    if (G.combat !== C || G.screen !== 'combat') return;
    for (const e of C.enemies) { e.weak = Math.max(0, e.weak - 1); e.vuln = Math.max(0, e.vuln - 1); }
    C.weak = Math.max(0, C.weak - 1); C.vuln = Math.max(0, C.vuln - 1);
    rollIntents(G);
    C.busy = false;
    startTurn(G);
  }, delay + 250);
}
export function checkCombatEnd(G) {
  const C = G.combat;
  if (!C || !C.enemies.every((e) => e.dead)) return false;
  const kind = C.kind;
  G.combat = null;
  if (hasRelic(G, 'vial')) G.hp = clamp(G.hp + 4, 0, G.maxHp);
  if (kind === 'boss') { G.screen = 'victory'; G.won = true; sfx.win(); return true; }
  let gold = kind === 'elite' ? G.rng.int(45, 65) : G.rng.int(18, 34);
  if (hasRelic(G, 'coinpurse')) gold = Math.round(gold * 1.25);
  G.gold += gold;
  G.reward = {
    gold, choices: draftChoices(G, 3),
    relic: kind === 'elite' ? randomRelic(G) : null, picked: false,
  };
  if (G.reward.relic) gainRelic(G, G.reward.relic);
  G.screen = 'reward'; sfx.coin();
  return true;
}

// ---------------- rooms ----------------
export function enterNode(G, node) {
  G.nodeId = node.id; G.floor = node.floor; G.visited.add(node.id);
  G.selected = -1;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') startCombat(G, node.kind);
  else if (node.kind === 'rest') G.screen = 'rest';
  else if (node.kind === 'treasure') {
    const relic = randomRelic(G);
    if (relic) gainRelic(G, relic);
    G.gold += 40;
    G.reward = { gold: 40, choices: [], relic, picked: true, treasure: true };
    G.screen = 'reward'; sfx.coin();
  } else if (node.kind === 'shop') {
    const disc = hasRelic(G, 'lantern') ? 0.8 : 1;
    G.shop = {
      cards: draftChoices(G, 4).map((id) => ({ id, price: Math.round((CARD_BY_ID[id].rarity === 'rare' ? 150 : CARD_BY_ID[id].rarity === 'uncommon' ? 95 : 55) * disc), sold: false })),
      relic: randomRelic(G), relicPrice: Math.round(160 * disc), relicSold: false,
      healPrice: Math.round(45 * disc), removePrice: Math.round(75 * disc), removed: false,
    };
    G.screen = 'shop';
  } else if (node.kind === 'event') {
    G.event = G.rng.pick(EVENTS);
    G.screen = 'event';
  }
}
export const EVENTS = [
  { title: 'The Weeping Brazier', body: 'A brazier weeps molten gold. It wants a memory in trade — or a taste of your blood.',
    choices: [
      { label: 'Offer blood: lose 8 HP, gain a relic', apply(G) { G.hp = Math.max(1, G.hp - 8); const r = randomRelic(G); if (r) gainRelic(G, r); return r ? 'The brazier sighs out a relic.' : 'The brazier sighs. Nothing more to give.'; } },
      { label: 'Scoop gold: gain 70 gold', apply(G) { G.gold += 70; return 'Warm coins fill your purse.'; } },
      { label: 'Walk away', apply() { return 'The weeping fades behind you.'; } },
    ] },
  { title: 'A Saint of Paper', body: 'A folded saint unfolds itself and offers to rewrite one of your cards in brighter ink.',
    choices: [
      { label: 'Upgrade a random card', apply(G) { const c = G.deck.filter((x) => !x.up); if (c.length) { const p = G.rng.pick(c); p.up = true; return cardDef(p).name + ' gleams, rewritten.'; } return 'Every card already gleams.'; } },
      { label: 'Ask for healing: heal 14 HP', apply(G) { G.hp = clamp(G.hp + 14, 0, G.maxHp); return 'Paper hands, surprisingly warm.'; } },
      { label: 'Take a new card', apply(G) { const id = draftChoices(G, 1)[0]; G.deck.push(newCard(id)); return CARD_BY_ID[id].name + ' joins your deck.'; } },
    ] },
  { title: 'The Gambler\u2019s Furnace', body: 'Feed the furnace a card and it may spit back something rarer. Or feed it gold.',
    choices: [
      { label: 'Burn a random card, gain a rare card', apply(G) { const i = G.rng.int(0, G.deck.length - 1); const gone = G.deck.splice(i, 1)[0]; const rares = Object.values(CARD_BY_ID).filter((c) => c.rarity === 'rare'); const got = G.rng.pick(rares); G.deck.push(newCard(got.id)); return CARD_BY_ID[gone.id].name + ' burns; ' + got.name + ' rises.'; } },
      { label: 'Feed 50 gold: heal to full', apply(G) { if (G.gold < 50) return 'The furnace sniffs your empty purse and sleeps.'; G.gold -= 50; G.hp = G.maxHp; return 'You emerge whole, smelling of cedar.'; } },
      { label: 'Leave it hungry', apply() { return 'It watches you go.'; } },
    ] },
];
