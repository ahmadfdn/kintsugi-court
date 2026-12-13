// DOM UI rendering for Top HUD, Glaze Phials, Ornate Cards, Enemy Intents, 3-Act Map, and Summary.

import { computeAttackDamage } from '../combat/resolver.js';
import { getCardSpec } from '../data/cards.js';
import { POTION_CATALOG } from '../data/potions.js';
import { RELIC_CATALOG } from '../data/relics.js';
import { computeRunScore } from '../engine/state.js';
import { ACT_BANDS, getReachableNodeIds, ROOM_META } from '../map/generator.js';
import { getEnemyAnchors, getHeroAnchor, STAGE_HEIGHT, STAGE_WIDTH } from '../render/stage.js';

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

function potionSvg(color) {
  return `<svg viewBox="0 0 24 24" style="color:${color}"><path d="M9 3h6v2l-1 2v2l4 5a4 4 0 0 1-3 6H9a4 4 0 0 1-3-6l4-5V7L9 5V3z" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.8"/></svg>`;
}

function formatCardKeywords(text) {
  return text
    .replace(/\b(\d+)\b(?![^<]*>)/g, '<strong>$1</strong>')
    .replace(/\b(Crack)\b/g, '<span class="kw-crack">$1</span>')
    .replace(/\b(Shatter[s]?)\b/g, '<span class="kw-shatter">$1</span>')
    .replace(/\b(Gild)\b/g, '<span class="kw-gild">$1</span>')
    .replace(/\b(Block)\b/g, '<span class="kw-block">$1</span>');
}

export function createCardElement(card, { combat = null, handIndex = -1, totalHand = 1, selected = false, playable = true, showKey = false } = {}) {
  const spec = getCardSpec(card);
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `game-card card-${spec.type}${card.upgraded ? ' is-upgraded' : ''}${selected ? ' is-selected' : ''}${!playable ? ' is-unplayable' : ''}`;

  if (handIndex >= 0 && totalHand > 1) {
    const mid = (totalHand - 1) / 2;
    const offset = handIndex - mid;
    el.style.setProperty('--fan-rot', `${(offset * 1.6).toFixed(2)}deg`);
    el.style.setProperty('--fan-y', `${Math.round(Math.abs(offset) * 3.2)}px`);
  }

  let dmgText = String(spec.damage || 0);
  if (combat && (spec.type === 'attack' || spec.damageFromArmor)) {
    const target = combat.enemies[combat.selectedTargetIndex] || combat.enemies[0];
    dmgText = `<strong>${computeAttackDamage(spec, combat, target)}</strong>`;
  } else if (spec.damage) {
    dmgText = `<strong>${spec.damage}</strong>`;
  }

  const bodyHtml = formatCardKeywords(spec.describe(spec, dmgText));

  el.innerHTML = `
    <span class="card-cost-gem">${spec.cost}</span>
    ${showKey ? `<span class="card-key-num">${handIndex + 1}</span>` : ''}
    <div class="card-header"><div class="card-title">${spec.displayName}</div></div>
    <div class="card-art-frame"><img src="./assets/${spec.art}.webp" alt="" /></div>
    <div class="card-type-line">${spec.rarity === 'starter' ? spec.type : `${spec.rarity} ${spec.type}`}</div>
    <div class="card-body"><div>${bodyHtml}</div></div>
  `;
  return el;
}

export function formatIntentBadge(intent) {
  if (!intent) return { text: '...', cls: 'intent-buff' };
  if (intent.kind === 'attack') return { text: `⚔ ${intent.effectiveDamage}`, cls: 'intent-attack' };
  if (intent.kind === 'multi_attack') return { text: `⚔ ${intent.effectiveDamage} × ${intent.hits}`, cls: 'intent-attack' };
  if (intent.kind === 'attack_defend') return { text: `⚔ ${intent.effectiveDamage} · 🛡 ${intent.block}`, cls: 'intent-attack' };
  if (intent.kind === 'attack_buff') return { text: `⚔ ${intent.effectiveDamage} · ✦ +${intent.temper}`, cls: 'intent-attack' };
  if (intent.kind === 'attack_debuff') return { text: `⚔ ${intent.effectiveDamage} · ☁ Weak`, cls: 'intent-attack' };
  if (intent.kind === 'defend' || intent.kind === 'defend_ally') return { text: `🛡 ${intent.block}`, cls: 'intent-defend' };
  return { text: `🛡 ${intent.block || 0} · ✦ Buff`, cls: 'intent-buff' };
}

export function renderTopHud(runState, refs, handlers) {
  const showHud = runState.screen !== 'title';
  refs.topHud.classList.toggle('hidden', !showHud);
  if (!showHud) return;

  refs.hpText.textContent = `${runState.hp} / ${runState.maxHp}`;
  refs.goldText.textContent = `${runState.gold}`;
  refs.floorText.textContent = `Floor ${Math.max(1, runState.floor)} / ${runState.totalFloors}`;
  refs.deckCount.textContent = `${runState.deck.length}`;

  refs.potionsRow.innerHTML = '';
  for (let i = 0; i < runState.potions.length; i += 1) {
    const pid = runState.potions[i];
    const p = pid ? POTION_CATALOG[pid] : null;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `potion-btn${p ? '' : ' is-empty'}`;
    btn.title = p ? `${p.name}: ${p.desc} (Click in combat to drink)` : 'Empty Glaze Phial Slot';
    btn.disabled = !p || runState.screen !== 'combat';
    btn.innerHTML = p ? potionSvg(p.color) : potionSvg('#51648c');
    if (p && runState.screen === 'combat') {
      btn.addEventListener('click', () => handlers.onUsePotion(i));
    }
    refs.potionsRow.appendChild(btn);
  }

  refs.relicsRow.innerHTML = '';
  for (const relicId of runState.relics) {
    const relic = RELIC_CATALOG[relicId];
    if (!relic) continue;
    const pill = document.createElement('div');
    pill.className = 'relic-pill';
    pill.title = `${relic.name}: ${relic.desc}`;
    pill.innerHTML = relicSvg(relic.glyph, relic.color);
    refs.relicsRow.appendChild(pill);
  }

  refs.btnMap.disabled = runState.screen === 'map' || runState.screen === 'victory' || runState.screen === 'defeat';
  refs.btnMute.textContent = handlers.isMuted() ? 'Sound Off' : 'Sound On';
}

export function renderCombatHud(runState, refs, uiState, handlers) {
  const combat = runState.combat;
  if (!combat) return;

  refs.energyText.textContent = `${combat.energy}/${combat.maxEnergy}`;
  refs.drawCount.textContent = `${combat.drawPile.length}`;
  refs.discardCount.textContent = `${combat.discardPile.length}`;
  refs.exhaustCount.textContent = `${combat.exhaustPile.length}`;
  refs.flowBadge.textContent = `FLOW ${combat.cardsPlayedThisTurn} / 3`;

  refs.actorsLayer.innerHTML = '';
  const heroPos = getHeroAnchor();
  const heroHud = document.createElement('div');
  heroHud.className = 'actor-hud hero-hud';
  heroHud.style.left = `${(heroPos.x / STAGE_WIDTH) * 100}%`;
  heroHud.style.top = `${((heroPos.y + 4) / STAGE_HEIGHT) * 100}%`;
  const heroHpPct = Math.max(0, Math.min(100, (runState.hp / runState.maxHp) * 100));
  heroHud.innerHTML = `
    <div class="actor-plate">
      <div class="actor-name-row"><span>Master Mender</span><span>Turn ${combat.turn}</span></div>
      <div class="hp-track">
        <div class="hp-fill hero-fill" style="width:${heroHpPct}%"></div>
        <div class="hp-label">${runState.hp} / ${runState.maxHp}</div>
      </div>
      <div class="status-row">
        ${combat.playerBlock > 0 ? `<span class="status-chip chip-block">🛡 ${combat.playerBlock}</span>` : ''}
        ${combat.playerGild > 0 ? `<span class="status-chip chip-gild">✦ Gild ${combat.playerGild}</span>` : ''}
        ${combat.playerTemper > 0 ? `<span class="status-chip chip-temper">🔥 Temper +${combat.playerTemper}</span>` : ''}
      </div>
    </div>
  `;
  refs.actorsLayer.appendChild(heroHud);

  const anchors = getEnemyAnchors(combat.enemies.length);
  const spriteBase = combat.enemies.length >= 3 ? 156 : 168;
  for (let i = 0; i < combat.enemies.length; i += 1) {
    const enemy = combat.enemies[i];
    if (enemy.hp <= 0) continue;
    const pos = anchors[i];
    const spritePx = Math.round(spriteBase * enemy.scale);
    const topPx = Math.max(60, pos.y - spritePx - 36);
    const badge = formatIntentBadge(enemy.intent);
    const hpPct = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));
    const isTargeted = i === combat.selectedTargetIndex;

    const wrap = document.createElement('div');
    wrap.className = `actor-hud enemy-hud${isTargeted ? ' is-targeted' : ''}`;
    wrap.style.left = `${(pos.x / STAGE_WIDTH) * 100}%`;
    wrap.style.top = `${(topPx / STAGE_HEIGHT) * 100}%`;
    wrap.title = enemy.intent ? `${enemy.intent.label}` : enemy.name;

    const barTopOffset = Math.max(120, Math.round(pos.y - topPx - (isTargeted ? 52 : 30)));
    wrap.innerHTML = `
      <div class="intent-badge ${badge.cls}">${badge.text}</div>
      ${isTargeted ? '<div class="target-ring-tag">TARGET</div>' : ''}
      <div class="actor-plate" style="margin-top:${barTopOffset}px">
        <div class="actor-name-row">
          <span>${enemy.name}</span>
          ${enemy.isBoss && enemy.phase === 2 ? '<span style="color:#ffe285">Phase II</span>' : ''}
        </div>
        <div class="hp-track">
          <div class="hp-fill" style="width:${hpPct}%"></div>
          <div class="hp-label">${enemy.hp} / ${enemy.maxHp}</div>
        </div>
        <div class="status-row">
          ${enemy.block > 0 ? `<span class="status-chip chip-block">🛡 ${enemy.block}</span>` : ''}
          ${enemy.crack > 0 ? `<span class="status-chip chip-crack">⚡ Crack ${enemy.crack}/5</span>` : ''}
          ${enemy.temper !== 0 ? `<span class="status-chip chip-temper">Temper ${enemy.temper > 0 ? `+${enemy.temper}` : enemy.temper}</span>` : ''}
        </div>
      </div>
    `;
    wrap.addEventListener('click', () => handlers.onSelectTarget(i));
    refs.actorsLayer.appendChild(wrap);
  }

  refs.handFan.innerHTML = '';
  for (let i = 0; i < combat.hand.length; i += 1) {
    const card = combat.hand[i];
    const spec = getCardSpec(card);
    const playable = combat.energy >= spec.cost && !combat.outcome;
    const cardEl = createCardElement(card, {
      combat, handIndex: i, totalHand: combat.hand.length,
      selected: uiState.selectedCardIndex === i, playable, showKey: true,
    });
    cardEl.addEventListener('mouseenter', () => handlers.onHoverCard(i));
    cardEl.addEventListener('click', () => handlers.onClickCard(i));
    refs.handFan.appendChild(cardEl);
  }
}

export function renderMapScreen(runState, refs, handlers) {
  const map = runState.map;
  const reachable = new Set(getReachableNodeIds(map));
  const visited = new Set(map.visitedIds);

  refs.mapSubtitle.textContent =
    map.currentFloor === 0
      ? 'Select an opening Chamber on Floor 1 to begin your 3-Act ascent.'
      : `Floor ${map.currentFloor} cleared. Choose your next Chamber toward The Unfired Sovereign.`;

  refs.mapActsBar.innerHTML = ACT_BANDS.map((b) => `<div class="act-band">${b.name} (F${b.from}–F${b.to})</div>`).join('');

  const W = 1160;
  const H = 400;
  const svgLines = [];
  for (const row of map.floors) {
    for (const node of row) {
      const x1 = node.xFrac * W;
      const y1 = node.yFrac * H;
      for (const nextId of node.next) {
        const dest = map.nodes[nextId];
        if (!dest) continue;
        const x2 = dest.xFrac * W;
        const y2 = dest.yFrac * H;
        const isLit = visited.has(node.id) && (visited.has(dest.id) || reachable.has(dest.id));
        const cx = (x1 + x2) * 0.5;
        svgLines.push(
          `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx.toFixed(1)} ${y1.toFixed(1)}, ${cx.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${
            isLit ? '#c8422b' : '#41557c'
          }" stroke-width="${isLit ? 4 : 2.2}" stroke-dasharray="${isLit ? 'none' : '6 6'}" opacity="${isLit ? 0.94 : 0.48}"/>`
        );
      }
    }
  }
  refs.mapLines.innerHTML = svgLines.join('');

  refs.mapNodes.innerHTML = '';
  for (const row of map.floors) {
    for (const node of row) {
      const meta = ROOM_META[node.type] || ROOM_META.combat;
      const btn = document.createElement('button');
      btn.type = 'button';
      const isReachable = reachable.has(node.id);
      const isVisited = visited.has(node.id);
      const isCurrent = map.currentNodeId === node.id;
      btn.className = `map-node${isVisited ? ' is-visited' : ''}${isCurrent ? ' is-current' : ''}${
        isReachable ? ' is-reachable' : ''
      }${node.type === 'boss' ? ' is-boss' : ''}`;
      btn.style.left = `${node.xFrac * 100}%`;
      btn.style.top = `${node.yFrac * 100}%`;
      btn.style.borderColor = isReachable ? '#c8422b' : meta.color;
      btn.disabled = !isReachable;
      btn.title = `Floor ${node.floor}: ${meta.label}`;
      btn.innerHTML = node.type === 'boss'
        ? `<img src="./assets/boss-sovereign.webp" alt="Boss" /><span class="map-floor-num">F${node.floor}</span>`
        : `<span>${meta.icon}</span><span class="map-floor-num">F${node.floor}</span>`;
      if (isReachable) btn.addEventListener('click', () => handlers.onPickRoom(node.id));
      refs.mapNodes.appendChild(btn);
    }
  }
}

export function renderRewardScreen(runState, refs, handlers) {
  const reward = runState.reward;
  if (!reward) return;

  refs.rewardSummary.innerHTML = `
    <div class="reward-pill">◈ +${reward.gold} Gold Claimed</div>
    ${reward.relicId ? `<div class="reward-pill">${relicSvg(RELIC_CATALOG[reward.relicId].glyph, RELIC_CATALOG[reward.relicId].color)} Relic: ${RELIC_CATALOG[reward.relicId].name}</div>` : ''}
    ${reward.potionId ? `<div class="reward-pill">${potionSvg(POTION_CATALOG[reward.potionId].color)} Phial: ${POTION_CATALOG[reward.potionId].name}</div>` : ''}
  `;

  refs.draftCardsRow.innerHTML = '';
  for (let i = 0; i < reward.cards.length; i += 1) {
    const card = reward.cards[i];
    const wrap = document.createElement('div');
    wrap.className = 'draft-card-wrap';
    const cardEl = createCardElement(card, { playable: !reward.picked });
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-primary';
    btn.style.fontSize = '15px';
    btn.style.padding = '8px 18px';
    btn.textContent = reward.picked ? 'Claimed' : 'Draft Card';
    btn.disabled = reward.picked;
    const pick = () => handlers.onDraftCard(i);
    cardEl.addEventListener('click', pick);
    btn.addEventListener('click', pick);
    wrap.appendChild(cardEl);
    wrap.appendChild(btn);
    refs.draftCardsRow.appendChild(wrap);
  }
}

export function renderRestScreen(runState, refs, handlers) {
  const healAmt = Math.max(12, Math.round(runState.maxHp * 0.3));
  const upgradable = runState.deck.filter((c) => !c.upgraded);

  refs.restChoices.innerHTML = '';
  const mendBtn = document.createElement('button');
  mendBtn.type = 'button';
  mendBtn.className = 'choice-tile';
  mendBtn.innerHTML = `<strong>Mend Porcelain (+${healAmt} HP)</strong><span>Restore ${healAmt} HP (${runState.hp}/${runState.maxHp}) and return to the Map.</span>`;
  mendBtn.addEventListener('click', handlers.onRestHeal);

  const forgeBtn = document.createElement('button');
  forgeBtn.type = 'button';
  forgeBtn.className = 'choice-tile';
  forgeBtn.disabled = upgradable.length === 0;
  forgeBtn.innerHTML = `<strong>Gild-Forge a Card (+)</strong><span>Refire 1 card in molten gold (${upgradable.length} available).</span>`;
  forgeBtn.addEventListener('click', () => refs.upgradePicker.classList.remove('hidden'));

  refs.restChoices.appendChild(mendBtn);
  refs.restChoices.appendChild(forgeBtn);
  refs.upgradePicker.classList.add('hidden');
  refs.upgradeGrid.innerHTML = '';
  for (const card of upgradable) {
    const wrap = document.createElement('div');
    wrap.className = 'market-item';
    const el = createCardElement(card, { playable: true });
    el.addEventListener('click', () => handlers.onUpgradeCard(card.uid));
    wrap.appendChild(el);
    refs.upgradeGrid.appendChild(wrap);
  }
}

export function renderMarketScreen(runState, refs, handlers) {
  const market = runState.market;
  if (!market) return;
  refs.marketGoldPill.textContent = `◈ ${runState.gold} Gold`;
  refs.marketShelves.innerHTML = '';

  for (let i = 0; i < market.cards.length; i += 1) {
    const offer = market.cards[i];
    if (offer.sold) continue;
    const item = document.createElement('div');
    item.className = 'market-item';
    const el = createCardElement(offer.card, { playable: runState.gold >= offer.price });
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'price-btn';
    btn.disabled = runState.gold < offer.price;
    btn.textContent = `Buy · ${offer.price} Gold`;
    btn.addEventListener('click', () => handlers.onBuyMarketCard(i));
    item.appendChild(el);
    item.appendChild(btn);
    refs.marketShelves.appendChild(item);
  }

  for (let i = 0; i < market.relics.length; i += 1) {
    const offer = market.relics[i];
    if (offer.sold) continue;
    const relic = RELIC_CATALOG[offer.relicId];
    const tile = document.createElement('div');
    tile.className = 'choice-tile';
    tile.style.width = '220px';
    tile.innerHTML = `<strong>${relic.name}</strong><span>${relic.desc}</span>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'price-btn';
    btn.style.marginTop = '10px';
    btn.disabled = runState.gold < offer.price;
    btn.textContent = `Claim Relic · ${offer.price} Gold`;
    btn.addEventListener('click', () => handlers.onBuyMarketRelic(i));
    tile.appendChild(btn);
    refs.marketShelves.appendChild(tile);
  }

  const purgeTile = document.createElement('div');
  purgeTile.className = 'choice-tile';
  purgeTile.style.width = '220px';
  purgeTile.innerHTML = `<strong>Purge Starter Card</strong><span>Remove 1 Brush Strike or Lacquer Ward from your deck.</span>`;
  const purgeBtn = document.createElement('button');
  purgeBtn.type = 'button';
  purgeBtn.className = 'price-btn';
  purgeBtn.style.marginTop = '10px';
  purgeBtn.disabled = market.purged || runState.gold < 45;
  purgeBtn.textContent = market.purged ? 'Purged' : 'Purge · 45 Gold';
  purgeBtn.addEventListener('click', handlers.onPurgeStarter);
  purgeTile.appendChild(purgeBtn);
  refs.marketShelves.appendChild(purgeTile);
}

export function renderEventScreen(runState, refs, handlers) {
  const evt = runState.activeEvent;
  if (!evt) return;
  refs.eventTitle.textContent = evt.title;
  refs.eventBody.textContent = evt.body;
  refs.eventChoices.innerHTML = '';

  for (let i = 0; i < evt.choices.length; i += 1) {
    const c = evt.choices[i];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-tile';
    btn.disabled = Boolean(c.requiresGold && runState.gold < c.requiresGold);
    btn.innerHTML = `<strong>${c.label}</strong><span>${c.detail}</span>`;
    btn.addEventListener('click', () => handlers.onChooseEvent(i));
    refs.eventChoices.appendChild(btn);
  }
}

export function renderEndScreen(runState, refs, handlers) {
  const victory = runState.stats.victorious;
  const score = computeRunScore(runState);
  const upgradedCount = runState.deck.filter((c) => c.upgraded).length;

  refs.endPanel.innerHTML = `
    <div class="end-crest">${victory ? 'CROWN MENDED · RUN COMPLETE' : 'PORCELAIN SHATTERED · RUN ENDED'}</div>
    <h2 class="end-title">${victory ? 'The Unfired Sovereign Vanquished' : 'Fallen in the Kiln Chambers'}</h2>
    <p class="panel-sub">${
      victory
        ? 'Your molten-gold craft held firm through all 15 chambers across 3 Acts.'
        : `Reached Floor ${runState.floor} of ${runState.totalFloors} on Expedition Seed #${runState.seed}.`
    }</p>
    <div class="end-stats-grid">
      <div class="end-stat-box"><div class="end-stat-val">${score}</div><div class="end-stat-label">Expedition Score</div></div>
      <div class="end-stat-box"><div class="end-stat-val">${runState.floor} / ${runState.totalFloors}</div><div class="end-stat-label">Floors Cleared</div></div>
      <div class="end-stat-box"><div class="end-stat-val">${runState.stats.enemiesDefeated}</div><div class="end-stat-label">Foes Vanquished</div></div>
      <div class="end-stat-box"><div class="end-stat-val">${runState.stats.shattersTriggered}</div><div class="end-stat-label">Shatters Triggered</div></div>
      <div class="end-stat-box"><div class="end-stat-val">${runState.hp} / ${runState.maxHp}</div><div class="end-stat-label">Remaining HP</div></div>
      <div class="end-stat-box"><div class="end-stat-val">${runState.deck.length} (${upgradedCount}+)</div><div class="end-stat-label">Final Deck</div></div>
      <div class="end-stat-box"><div class="end-stat-val">${runState.gold}</div><div class="end-stat-label">Gold Held</div></div>
      <div class="end-stat-box"><div class="end-stat-val">${runState.stats.totalDamageDealt}</div><div class="end-stat-label">Damage Dealt</div></div>
    </div>
    <div class="end-mvp-wrap">
      <div class="end-mvp-title">Signature Deck Artifacts</div>
      <div class="end-cards-row" id="end-cards-row"></div>
    </div>
    <div class="end-relics-strip">
      ${runState.relics.map((id) => `<span class="end-relic-chip">${RELIC_CATALOG[id]?.name || id}</span>`).join('')}
    </div>
    <button id="btn-new-run" class="btn-primary" type="button">Begin New Expedition</button>
  `;

  const mvpRow = refs.endPanel.querySelector('#end-cards-row');
  if (mvpRow) {
    const rankOrder = { rare: 3, uncommon: 2, common: 1, starter: 0 };
    const sorted = [...runState.deck].sort(
      (a, b) => (rankOrder[getCardSpec(b).rarity] + (b.upgraded ? 0.5 : 0)) - (rankOrder[getCardSpec(a).rarity] + (a.upgraded ? 0.5 : 0))
    );
    const picked = [];
    const usedArts = new Set();
    for (const c of sorted) {
      const art = getCardSpec(c).art;
      if (!usedArts.has(art)) {
        usedArts.add(art);
        picked.push(c);
      }
      if (picked.length === 3) break;
    }
    for (const c of picked) mvpRow.appendChild(createCardElement(c, { playable: true }));
  }

  const btn = refs.endPanel.querySelector('#btn-new-run');
  if (btn) btn.addEventListener('click', handlers.onNewRun);
}
