// DOM UI rendering: Gold-Seam Hand Slots, Severed Intents, Artisan Seals, Incoming Forecast, Surge, Map & Summary.

import { computeAttackDamage, computeCardCost, computeIncomingForecast, getMaxSeamChain, getSlotBonus } from '../combat/resolver.js';
import { describeCardSpec, getCardSpec, SEAL_CATALOG } from '../data/cards.js';
import { getHeroById, HERO_CATALOG, HERO_ORDER } from '../data/heroes.js';
import { POTION_CATALOG } from '../data/potions.js';
import { getRelicCounter, RELIC_CATALOG } from '../data/relics.js';
import { computeRunScore } from '../engine/state.js';
import { ACT_BANDS, getReachableNodeIds, ROOM_META } from '../map/generator.js';
import { getEnemyAnchors, getHeroAnchor, STAGE_HEIGHT, STAGE_WIDTH } from '../render/stage.js';

const mk = (tag, cls = '', html = '') => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (html) el.innerHTML = html;
  if (tag === 'button') el.type = 'button';
  return el;
};
const on = (el, fn) => el && el.addEventListener('click', fn);

function relicSvg(glyph, color) {
  const paths = {
    seal: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 12h8M12 8v8" stroke="currentColor" stroke-width="2"/>',
    brush: '<path d="M4 20l5-5m2-2l7-7 2 2-7 7" stroke="currentColor" stroke-width="2" fill="none"/>',
    mask: '<path d="M5 7c2-2 12-2 14 0v6c0 4-3 7-7 7s-7-3-7-7V7z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 11h1M14 11h1M10 15l2 2 2-2" stroke="currentColor" stroke-width="2"/>',
    bell: '<path d="M6 16h12l-2-7a4 4 0 0 0-8 0l-2 7zM10 19h4" fill="none" stroke="currentColor" stroke-width="2"/>',
    cup: '<path d="M5 9h11v5a5 5 0 0 1-11 0V9zm11 1h2a2 2 0 0 1 0 4h-2" fill="none" stroke="currentColor" stroke-width="2"/>',
    stamp: '<rect x="6" y="13" width="12" height="5" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 13V7a2 2 0 0 1 4 0v6" fill="none" stroke="currentColor" stroke-width="2"/>',
    loupe: '<circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="2"/>',
    cushion: '<rect x="5" y="7" width="14" height="10" rx="4" fill="none" stroke="currentColor" stroke-width="2"/>',
    compass: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><polygon points="12,7 15,12 12,17 9,12" fill="currentColor"/>',
    tongs: '<path d="M7 5l5 14M17 5l-5 14" stroke="currentColor" stroke-width="2"/>',
    abacus: '<rect x="4" y="6" width="16" height="12" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 12h16M8 9v6M15 9v6" stroke="currentColor" stroke-width="2"/>',
    crown: '<path d="M4 17l2-9 6 4 6-4 2 9H4z" fill="none" stroke="currentColor" stroke-width="2"/>',
  };
  return `<svg viewBox="0 0 24 24" style="color:${color}">${paths[glyph] || paths.seal}</svg>`;
}
const potionSvg = (c) => `<svg viewBox="0 0 24 24" style="color:${c}"><path d="M9 3h6v2l-1 2v2l4 5a4 4 0 0 1-3 6H9a4 4 0 0 1-3-6l4-5V7L9 5V3z" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.8"/></svg>`;
const formatCardKeywords = (t) => t.replace(/\b(\d+)\b(?![^<]*>)/g, '<strong>$1</strong>').replace(/\b(Crack)\b/g, '<span class="kw-crack">$1</span>').replace(/\b(Shatter[s]?)\b/g, '<span class="kw-shatter">$1</span>').replace(/\b(Gild)\b/g, '<span class="kw-gild">$1</span>').replace(/\b(Block)\b/g, '<span class="kw-block">$1</span>');

export function createCardElement(card, { combat = null, handIndex = -1, totalHand = 1, selected = false, playable = true, showKey = false } = {}) {
  const spec = getCardSpec(card), slot = handIndex >= 0 && combat ? getSlotBonus(combat, handIndex) : null;
  const cost = combat ? computeCardCost(spec, combat, handIndex) : spec.cost, seal = spec.seal ? SEAL_CATALOG[spec.seal] : null;
  const el = mk('button', `game-card card-${spec.type}${card.upgraded ? ' is-upgraded' : ''}${slot?.isGilded ? ' on-gilded-slot' : ''}${selected ? ' is-selected' : ''}${!playable ? ' is-unplayable' : ''}`);
  if (handIndex >= 0 && totalHand > 1) {
    const offset = handIndex - (totalHand - 1) / 2;
    el.style.setProperty('--fan-rot', `${(offset * 1.35).toFixed(2)}deg`);
    el.style.setProperty('--fan-y', `${Math.round(Math.abs(offset) * 2.5)}px`);
  }
  let dmgText = String(spec.damage || 0);
  if (combat && (spec.type === 'attack' || spec.damageFromArmor)) {
    dmgText = `<strong>${computeAttackDamage(spec, combat, combat.enemies[combat.selectedTargetIndex] || combat.enemies[0], handIndex)}</strong>`;
  } else if (spec.damage) dmgText = `<strong>${spec.damage}</strong>`;

  const sealHtml = seal ? `<span class="card-seal-tag seal-${seal.id}" title="${seal.name}: ${seal.desc}">${seal.icon} ${seal.name}</span>` : '';
  el.innerHTML = `<span class="card-cost-gem${cost < spec.cost ? ' is-discounted' : ''}">${cost}</span>`
    + (showKey ? `<span class="card-key-num">${handIndex + 1}</span>` : '')
    + `<div class="card-header"><div class="card-title">${spec.displayName}</div></div>`
    + `<div class="card-art-frame"><img src="./assets/${spec.art}.webp" alt="" />${sealHtml}</div>`
    + `<div class="card-type-line">${spec.rarity === 'starter' ? spec.type : `${spec.rarity} ${spec.type}`}</div>`
    + `<div class="card-body"><div>${formatCardKeywords(describeCardSpec(spec, dmgText))}</div></div>`;
  return el;
}

export function formatIntentBadge(intent) {
  if (!intent) return { text: '...', cls: 'intent-buff' };
  if (intent.severed) {
    const orig = intent.origHits > 1 ? `${intent.origDamage}×${intent.origHits}` : `${intent.origDamage}`;
    const cur = (intent.hits || 1) > 1 ? `${intent.effectiveDamage} × ${intent.hits}` : `${intent.effectiveDamage}`;
    return { text: intent.origDamage > 0 ? `⚔ <s>${orig}</s> ${cur} · ⚡ SEVERED` : '🛡 <s>Buff</s> · ⚡ SEVERED', cls: 'intent-severed' };
  }
  if (intent.kind === 'attack') return { text: `⚔ ${intent.effectiveDamage}`, cls: 'intent-attack' };
  if (intent.kind === 'multi_attack') return { text: `⚔ ${intent.effectiveDamage} × ${intent.hits}`, cls: 'intent-attack' };
  if (intent.kind === 'attack_defend') return { text: `⚔ ${intent.effectiveDamage} · 🛡 ${intent.block}`, cls: 'intent-attack' };
  if (intent.kind === 'attack_buff') return { text: `⚔ ${intent.effectiveDamage} · ✦ +${intent.temper}`, cls: 'intent-attack' };
  if (intent.kind === 'attack_debuff') return { text: `⚔ ${intent.effectiveDamage} · ☁ Weak`, cls: 'intent-attack' };
  if (intent.kind === 'defend' || intent.kind === 'defend_ally') return { text: `🛡 ${intent.block}`, cls: 'intent-defend' };
  return { text: `🛡 ${intent.block || 0} · ✦ Buff`, cls: 'intent-buff' };
}

export function renderTitleControls(selectedHeroId, ascension, hasSavedRun, refs, handlers) {
  refs.heroSelector.innerHTML = '';
  for (const id of HERO_ORDER) {
    const h = HERO_CATALOG[id], btn = mk('button', `hero-card${id === selectedHeroId ? ' is-active' : ''}`, `<strong>${h.name} · ${h.maxHp} HP</strong><small>${h.passiveLabel}</small>`);
    on(btn, () => handlers.onSelectHero(id));
    refs.heroSelector.appendChild(btn);
  }
  refs.ascLabel.textContent = `Ascension ${ascension}`;
  refs.btnResumeRun.classList.toggle('hidden', !hasSavedRun);
}

export function renderTopHud(runState, refs, handlers) {
  const showHud = runState.screen !== 'title';
  refs.topHud.classList.toggle('hidden', !showHud);
  if (!showHud) return;
  const hero = getHeroById(runState.heroId);
  refs.heroTag.textContent = `${hero.shortName} · Asc ${runState.ascension}`;
  refs.hpText.textContent = `${runState.hp} / ${runState.maxHp}`;
  refs.goldText.textContent = `${runState.gold}`;
  refs.floorText.textContent = `F${Math.max(1, runState.floor)} / ${runState.totalFloors}`;
  refs.deckCount.textContent = `${runState.deck.length}`;

  refs.potionsRow.innerHTML = '';
  for (let i = 0; i < runState.potions.length; i += 1) {
    const p = runState.potions[i] ? POTION_CATALOG[runState.potions[i]] : null;
    const btn = mk('button', `potion-btn${p ? '' : ' is-empty'}`, potionSvg(p ? p.color : '#51648c'));
    btn.title = p ? `${p.name}: ${p.desc}` : 'Empty Glaze Phial Slot';
    btn.disabled = !p || runState.screen !== 'combat';
    if (p && runState.screen === 'combat') on(btn, () => handlers.onUsePotion(i));
    refs.potionsRow.appendChild(btn);
  }

  refs.relicsRow.innerHTML = '';
  for (const relicId of runState.relics) {
    const relic = RELIC_CATALOG[relicId];
    if (!relic) continue;
    const counter = runState.screen === 'combat' ? getRelicCounter(relicId, runState.combat) : null;
    const pill = mk('div', 'relic-pill', `${relicSvg(relic.glyph, relic.color)}${counter ? `<span class="relic-count-tag">${counter}</span>` : ''}`);
    pill.title = `${relic.name}: ${relic.desc}`;
    refs.relicsRow.appendChild(pill);
  }
  refs.btnMap.disabled = ['map', 'victory', 'defeat'].includes(runState.screen);
  refs.btnMute.textContent = handlers.isMuted() ? 'Sound Off' : 'Sound On';
}

export function renderCombatHud(runState, refs, uiState, handlers) {
  const combat = runState.combat;
  if (!combat) return;
  const hero = getHeroById(runState.heroId), chain = getMaxSeamChain(combat);
  refs.energyText.textContent = `${combat.energy}/${combat.maxEnergy}`;
  refs.drawCount.textContent = `${combat.drawPile.length}`;
  refs.discardCount.textContent = `${combat.discardPile.length}`;
  refs.exhaustCount.textContent = `${combat.exhaustPile.length}`;
  refs.combatTicker.textContent = `Turn ${combat.turn} · Flow ${combat.cardsPlayedThisTurn}/3 · Surge ${combat.surge}%${chain >= 2 ? ` · Seam Chain ×${chain}` : ''}`;

  const surgeReady = combat.surge >= 100 && !combat.outcome;
  refs.btnKilnSurge.textContent = surgeReady ? '✦ SURGE READY!' : `SURGE ${combat.surge}%`;
  refs.btnKilnSurge.classList.toggle('is-ready', surgeReady);
  refs.btnKilnSurge.disabled = !surgeReady;

  refs.actorsLayer.innerHTML = '';
  const heroPos = getHeroAnchor(), fc = computeIncomingForecast(combat);
  const fcText = fc.totalIncoming === 0 ? '✦ No Attack Incoming' : fc.netHpLoss === 0 ? `🛡 Guarded (${fc.totalIncoming} blocked)` : `⚠ In ${fc.totalIncoming} · Guard ${fc.blocked} · -${fc.netHpLoss} HP`;
  const heroHud = mk('div', 'actor-hud hero-hud');
  heroHud.style.left = `${(heroPos.x / STAGE_WIDTH) * 100}%`; heroHud.style.top = `${((heroPos.y - 16) / STAGE_HEIGHT) * 100}%`;
  heroHud.innerHTML = `<div class="forecast-pill${fc.netHpLoss === 0 ? ' is-safe' : ''}">${fcText}</div>`
    + `<div class="actor-plate"><div class="actor-name-row"><span>${hero.name}</span><span>Turn ${combat.turn}</span></div>`
    + `<div class="hp-track"><div class="hp-fill hero-fill" style="width:${Math.max(0, Math.min(100, (runState.hp / runState.maxHp) * 100))}%"></div><div class="hp-label">${runState.hp} / ${runState.maxHp}</div></div>`
    + `<div class="status-row">${combat.playerBlock > 0 ? `<span class="status-chip chip-block">🛡 ${combat.playerBlock}</span>` : ''}${combat.playerGild > 0 ? `<span class="status-chip chip-gild">✦ Gild ${combat.playerGild}</span>` : ''}${combat.playerTemper > 0 ? `<span class="status-chip chip-temper">🔥 Temper +${combat.playerTemper}</span>` : ''}</div></div>`;
  refs.actorsLayer.appendChild(heroHud);

  const anchors = getEnemyAnchors(combat.enemies.length), spriteBase = combat.enemies.length >= 3 ? 156 : 168;
  for (let i = 0; i < combat.enemies.length; i += 1) {
    const enemy = combat.enemies[i];
    if (enemy.hp <= 0) continue;
    const pos = anchors[i], spritePx = Math.round(spriteBase * enemy.scale), topPx = Math.max(60, pos.y - spritePx - 34);
    const badge = formatIntentBadge(enemy.intent), isTargeted = i === combat.selectedTargetIndex;
    const barTopOffset = Math.max(118, Math.round(pos.y - topPx - (isTargeted ? 50 : 28)));
    const wrap = mk('div', `actor-hud enemy-hud${isTargeted ? ' is-targeted' : ''}`);
    wrap.style.left = `${(pos.x / STAGE_WIDTH) * 100}%`; wrap.style.top = `${(topPx / STAGE_HEIGHT) * 100}%`;
    wrap.title = enemy.intent ? enemy.intent.label : enemy.name;
    wrap.innerHTML = `<div class="intent-badge ${badge.cls}">${badge.text}</div>${isTargeted ? '<div class="target-ring-tag">TARGET</div>' : ''}`
      + `<div class="actor-plate" style="margin-top:${barTopOffset}px"><div class="actor-name-row"><span>${enemy.name}</span>${enemy.isBoss && enemy.phase === 2 ? '<span style="color:#ffe285">Phase II</span>' : ''}</div>`
      + `<div class="hp-track"><div class="hp-fill" style="width:${Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100))}%"></div><div class="hp-label">${enemy.hp} / ${enemy.maxHp}</div></div>`
      + `<div class="status-row">${enemy.block > 0 ? `<span class="status-chip chip-block">🛡 ${enemy.block}</span>` : ''}${enemy.crack > 0 ? `<span class="status-chip chip-crack">⚡ Crack ${enemy.crack}/5</span>` : ''}${enemy.temper !== 0 ? `<span class="status-chip chip-temper">Temper ${enemy.temper > 0 ? `+${enemy.temper}` : enemy.temper}</span>` : ''}</div></div>`;
    on(wrap, () => handlers.onSelectTarget(i));
    refs.actorsLayer.appendChild(wrap);
  }

  refs.handFan.innerHTML = '';
  for (let i = 0; i < combat.hand.length; i += 1) {
    const card = combat.hand[i], spec = getCardSpec(card), slot = getSlotBonus(combat, i);
    const playable = combat.energy >= computeCardCost(spec, combat, i) && !combat.outcome;
    const slotWrap = mk('div', `hand-slot-wrap slot-${slot.state}${slot.inChain ? ' in-chain' : ''}`);
    const cardEl = createCardElement(card, { combat, handIndex: i, totalHand: combat.hand.length, selected: uiState.selectedCardIndex === i, playable, showKey: true });
    cardEl.addEventListener('mouseenter', () => handlers.onHoverCard(i));
    on(cardEl, () => handlers.onClickCard(i));
    const pedLabel = i <= 4 ? (slot.inChain ? `✦ CHAIN ×${slot.chainLen}` : slot.isGilded ? '✦ GILDED' : slot.state === 'cracked' ? '⚡ CRACKED' : `SLOT ${i + 1}`) : `SLOT ${i + 1}`;
    const ped = mk('div', 'slot-pedestal', pedLabel);
    ped.title = slot.isGilded ? 'Gilded Seam: +4 dmg / +3 Block / +2 Gild / +1 Crack / Powers -1 E' : slot.state === 'cracked' ? 'Cracked Seam: play 1 more card or Shatter to Gild' : 'Raw Porcelain Slot';
    slotWrap.append(cardEl, ped); refs.handFan.appendChild(slotWrap);
  }
}

export function renderMapScreen(runState, refs, handlers) {
  const map = runState.map, reachable = new Set(getReachableNodeIds(map)), visited = new Set(map.visitedIds);
  const hero = getHeroById(runState.heroId), statsTag = `${hero.shortName} Asc ${runState.ascension} · ${runState.relics.length} Relics · ${runState.deck.filter((c) => c.seal).length} Seals`;
  refs.mapSubtitle.textContent = map.currentFloor === 0 ? `${statsTag} — Select an opening Chamber on Floor 1.` : `${statsTag} — Floor ${map.currentFloor} cleared. Choose next Chamber.`;
  refs.mapActsBar.innerHTML = ACT_BANDS.map((b) => `<div class="act-band">${b.name} (F${b.from}–F${b.to})</div>`).join('');

  const W = 1160, H = 400, svgLines = [];
  for (const row of map.floors) {
    for (const node of row) {
      const x1 = node.xFrac * W, y1 = node.yFrac * H;
      for (const nextId of node.next) {
        const dest = map.nodes[nextId];
        if (!dest) continue;
        const x2 = dest.xFrac * W, y2 = dest.yFrac * H, cx = (x1 + x2) * 0.5, isLit = visited.has(node.id) && (visited.has(dest.id) || reachable.has(dest.id));
        svgLines.push(`<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx.toFixed(1)} ${y1.toFixed(1)}, ${cx.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${isLit ? '#c8422b' : '#41557c'}" stroke-width="${isLit ? 4 : 2.2}" stroke-dasharray="${isLit ? 'none' : '6 6'}" opacity="${isLit ? 0.94 : 0.48}"/>`);
      }
    }
  }
  refs.mapLines.innerHTML = svgLines.join('');
  refs.mapNodes.innerHTML = '';
  for (const row of map.floors) {
    for (const node of row) {
      const meta = ROOM_META[node.type] || ROOM_META.combat, isReachable = reachable.has(node.id);
      const btn = mk('button', `map-node${visited.has(node.id) ? ' is-visited' : ''}${map.currentNodeId === node.id ? ' is-current' : ''}${isReachable ? ' is-reachable' : ''}${node.type === 'boss' ? ' is-boss' : ''}`);
      btn.style.left = `${node.xFrac * 100}%`; btn.style.top = `${node.yFrac * 100}%`;
      btn.style.borderColor = isReachable ? '#c8422b' : meta.color; btn.disabled = !isReachable;
      btn.title = `Floor ${node.floor}: ${meta.label}`;
      btn.innerHTML = node.floor === 15 ? '<img src="./assets/boss-sovereign.webp" alt="Final Boss" /><span class="map-floor-num">F15</span>' : `<span>${meta.icon}</span><span class="map-floor-num">F${node.floor}</span>`;
      if (isReachable) on(btn, () => handlers.onPickRoom(node.id));
      refs.mapNodes.appendChild(btn);
    }
  }
}

export function renderRewardScreen(runState, refs, handlers) {
  const reward = runState.reward;
  if (!reward) return;
  refs.rewardSummary.innerHTML = `<div class="reward-pill">◈ +${reward.gold} Gold Claimed</div>`
    + (reward.relicId ? `<div class="reward-pill">${relicSvg(RELIC_CATALOG[reward.relicId].glyph, RELIC_CATALOG[reward.relicId].color)} Relic: ${RELIC_CATALOG[reward.relicId].name}</div>` : '')
    + (reward.potionId ? `<div class="reward-pill">${potionSvg(POTION_CATALOG[reward.potionId].color)} Phial: ${POTION_CATALOG[reward.potionId].name}</div>` : '');
  refs.draftCardsRow.innerHTML = '';
  for (let i = 0; i < reward.cards.length; i += 1) {
    const wrap = mk('div', 'draft-card-wrap'), cardEl = createCardElement(reward.cards[i], { playable: !reward.picked }), btn = mk('button', 'btn-primary');
    btn.style.fontSize = '15px'; btn.style.padding = '8px 18px';
    btn.textContent = reward.picked ? 'Claimed' : 'Draft Card'; btn.disabled = reward.picked;
    const pick = () => handlers.onDraftCard(i);
    on(cardEl, pick); on(btn, pick);
    wrap.append(cardEl, btn); refs.draftCardsRow.appendChild(wrap);
  }
}

export function renderRestScreen(runState, refs, handlers) {
  const healAmt = Math.max(12, Math.round(runState.maxHp * 0.3)), upgradable = runState.deck.filter((c) => !c.upgraded), sealable = runState.deck.filter((c) => !c.seal);
  const showPicker = (title, list, onPick) => {
    const sub = refs.upgradePicker.querySelector('.sub-title');
    if (sub) sub.textContent = title;
    refs.upgradeGrid.innerHTML = '';
    for (const card of list) {
      const wrap = mk('div', 'market-item'), el = createCardElement(card, { playable: true });
      on(el, () => onPick(card.uid));
      wrap.appendChild(el); refs.upgradeGrid.appendChild(wrap);
    }
    refs.upgradePicker.classList.remove('hidden');
  };
  refs.restChoices.innerHTML = '';
  const mendBtn = mk('button', 'choice-tile', `<strong>Mend Porcelain (+${healAmt} HP)</strong><span>Restore ${healAmt} HP (${runState.hp}/${runState.maxHp}).</span>`);
  const forgeBtn = mk('button', 'choice-tile', `<strong>Gild-Forge a Card (+)</strong><span>Upgrade 1 card (${upgradable.length} open).</span>`);
  const inlayBtn = mk('button', 'choice-tile', `<strong>Inlay Gold Seal (✦)</strong><span>Stamp 1 card with Sun-Gold, Fracture, or Flow (${sealable.length} open).</span>`);
  forgeBtn.disabled = upgradable.length === 0; inlayBtn.disabled = sealable.length === 0;
  on(mendBtn, handlers.onRestHeal);
  on(forgeBtn, () => showPicker('Select a Card to Gild-Forge (+)', upgradable, handlers.onUpgradeCard));
  on(inlayBtn, () => showPicker('Select a Card to Inlay with a Gold Seal', sealable, handlers.onInlayCard));
  refs.restChoices.append(mendBtn, forgeBtn, inlayBtn);
  refs.upgradePicker.classList.add('hidden');
}

export function renderMarketScreen(runState, refs, handlers) {
  const market = runState.market;
  if (!market) return;
  refs.marketGoldPill.textContent = `◈ ${runState.gold} Gold`;
  refs.marketShelves.innerHTML = '';
  for (let i = 0; i < market.cards.length; i += 1) {
    const o = market.cards[i];
    if (o.sold) continue;
    const item = mk('div', 'market-item'), btn = mk('button', 'price-btn');
    btn.disabled = runState.gold < o.price; btn.textContent = `Buy · ${o.price} Gold`;
    on(btn, () => handlers.onBuyMarketCard(i));
    item.append(createCardElement(o.card, { playable: runState.gold >= o.price }), btn);
    refs.marketShelves.appendChild(item);
  }
  for (let i = 0; i < market.relics.length; i += 1) {
    const o = market.relics[i];
    if (o.sold) continue;
    const relic = RELIC_CATALOG[o.relicId], tile = mk('div', 'choice-tile', `<strong>${relic.name}</strong><span>${relic.desc}</span>`), btn = mk('button', 'price-btn');
    tile.style.width = '220px'; btn.style.marginTop = '10px'; btn.disabled = runState.gold < o.price; btn.textContent = `Claim Relic · ${o.price} Gold`;
    on(btn, () => handlers.onBuyMarketRelic(i));
    tile.appendChild(btn); refs.marketShelves.appendChild(tile);
  }
  const purgeTile = mk('div', 'choice-tile', '<strong>Purge Starter Card</strong><span>Remove 1 Brush Strike or Lacquer Ward from your deck.</span>'), purgeBtn = mk('button', 'price-btn');
  purgeTile.style.width = '220px'; purgeBtn.style.marginTop = '10px'; purgeBtn.disabled = market.purged || runState.gold < 45;
  purgeBtn.textContent = market.purged ? 'Purged' : 'Purge · 45 Gold';
  on(purgeBtn, handlers.onPurgeStarter);
  purgeTile.appendChild(purgeBtn); refs.marketShelves.appendChild(purgeTile);
}

export function renderEventScreen(runState, refs, handlers) {
  const evt = runState.activeEvent;
  if (!evt) return;
  refs.eventTitle.textContent = evt.title; refs.eventBody.textContent = evt.body; refs.eventChoices.innerHTML = '';
  for (let i = 0; i < evt.choices.length; i += 1) {
    const c = evt.choices[i], btn = mk('button', 'choice-tile', `<strong>${c.label}</strong><span>${c.detail}</span>`);
    btn.disabled = Boolean(c.requiresGold && runState.gold < c.requiresGold);
    on(btn, () => handlers.onChooseEvent(i));
    refs.eventChoices.appendChild(btn);
  }
}

export function renderEndScreen(runState, refs, handlers) {
  const s = runState.stats, victory = s.victorious, hero = getHeroById(runState.heroId);
  const score = computeRunScore(runState), upgraded = runState.deck.filter((c) => c.upgraded).length, inlaid = runState.deck.filter((c) => c.seal).length;
  const stats = [
    [score, 'Expedition Score'], [`${runState.floor} / ${runState.totalFloors}`, 'Floors Cleared'],
    [s.enemiesDefeated, 'Foes Vanquished'], [`${s.shattersTriggered} / ${s.intentsSevered || 0}`, 'Shatters / Severed'],
    [`${runState.hp} / ${runState.maxHp}`, 'Remaining HP'], [`${runState.deck.length} (${upgraded}+ · ${inlaid}✦)`, 'Final Deck'],
    [runState.gold, 'Gold Held'], [s.totalDamageDealt, 'Damage Dealt'],
  ];
  refs.endPanel.innerHTML = `<div class="end-crest">${victory ? `ASCENSION ${runState.ascension} CLEARED · ${hero.name.toUpperCase()}` : 'PORCELAIN SHATTERED · RUN ENDED'}</div>`
    + `<h2 class="end-title">${victory ? 'The Unfired Sovereign Vanquished' : 'Fallen in the Kiln Chambers'}</h2>`
    + `<p class="panel-sub">${victory ? 'Your molten-gold craft held firm through all 15 chambers across 3 Acts.' : `Reached Floor ${runState.floor} of ${runState.totalFloors} on Seed #${runState.seed}.`}</p>`
    + `<div class="end-stats-grid">${stats.map(([v, l]) => `<div class="end-stat-box"><div class="end-stat-val">${v}</div><div class="end-stat-label">${l}</div></div>`).join('')}</div>`
    + '<div class="end-mvp-wrap"><div class="end-mvp-title">Signature Deck Artifacts</div><div class="end-cards-row" id="end-cards-row"></div></div>'
    + `<div class="end-relics-strip">${runState.relics.map((id) => `<span class="end-relic-chip">${RELIC_CATALOG[id]?.name || id}</span>`).join('')}</div>`
    + '<button id="btn-new-run" class="btn-primary" type="button">Begin New Expedition</button>';

  const mvpRow = refs.endPanel.querySelector('#end-cards-row');
  if (mvpRow) {
    const rankOrder = { rare: 3, uncommon: 2, common: 1, starter: 0 };
    const sorted = [...runState.deck].sort((a, b) => (rankOrder[getCardSpec(b).rarity] + (b.upgraded ? 0.5 : 0) + (b.seal ? 1.2 : 0)) - (rankOrder[getCardSpec(a).rarity] + (a.upgraded ? 0.5 : 0) + (a.seal ? 1.2 : 0)));
    const usedArts = new Set();
    let count = 0;
    for (const c of sorted) {
      const art = getCardSpec(c).art;
      if (!usedArts.has(art)) { usedArts.add(art); mvpRow.appendChild(createCardElement(c, { playable: true })); count += 1; }
      if (count === 3) break;
    }
  }
  on(refs.endPanel.querySelector('#btn-new-run'), handlers.onNewRun);
}
