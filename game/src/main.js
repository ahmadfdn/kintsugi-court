// Application entry point: engine state, Canvas stage, DOM HUD, Gold-Seam combat, storage, and input.

import { CourtAudio } from './audio/synth.js';
import {
  canPlayCard, endPlayerTurn, getLivingEnemyIndices, normalizeTargetIndex,
  playCard, startCombat, triggerKilnSurge, usePotion,
} from './combat/resolver.js';
import { createCardInstance, getCardSpec, getRewardPoolIds } from './data/cards.js';
import { CURIO_EVENTS } from './data/events.js';
import { getObtainableRelicIds } from './data/relics.js';
import { pickOne } from './engine/rng.js';
import {
  addCardToDeck, computeRunScore, createRunState, gainGold, grantRelic,
  healPlayer, hydrateRunState, inlayCardInDeck, removeCardFromDeck, upgradeCardInDeck,
} from './engine/state.js';
import { loadRunFromStorage, recordRunFinish, saveRunToStorage } from './engine/storage.js';
import { advanceToNode, pickEncounterForRoom } from './map/generator.js';
import { StageRenderer } from './render/stage.js';
import { buildRewardOffer, stageShotScene } from './shots.js';
import {
  createCardElement, renderCombatHud, renderEndScreen, renderEventScreen, renderMapScreen,
  renderMarketScreen, renderRestScreen, renderRewardScreen, renderTitleControls, renderTopHud,
} from './ui/hud.js';

const ASSET_KEYS = ['arena-kiln', 'arena-boss', 'map-scroll', 'hero-mender', 'enemy-sentinel', 'enemy-hound', 'enemy-censer', 'boss-sovereign', 'card-strike', 'card-ward', 'card-crack', 'card-glaze', 'card-kiln', 'card-sovereign'];
const ASSET_PATHS = Object.fromEntries(ASSET_KEYS.map((k) => [k, `./assets/${k}.webp`]));
const $ = (id) => document.getElementById(id);
const on = (el, fn) => el.addEventListener('click', fn);

const refs = {
  canvas: $('stage-canvas'), topHud: $('top-hud'), heroTag: $('hud-hero-tag'),
  hpText: $('hud-hp-text'), goldText: $('hud-gold-text'), floorText: $('hud-floor-text'),
  deckCount: $('hud-deck-count'), potionsRow: $('hud-potions'), relicsRow: $('hud-relics'),
  btnDeck: $('btn-deck'), btnMap: $('btn-map'), btnMute: $('btn-mute'), btnHelp: $('btn-help'),
  screenTitle: $('screen-title'), screenCombat: $('screen-combat'), screenMap: $('screen-map'),
  screenReward: $('screen-reward'), screenRest: $('screen-rest'), screenMarket: $('screen-market'),
  screenEvent: $('screen-event'), screenEnd: $('screen-end'), titleSeedTag: $('title-seed-tag'),
  heroSelector: $('hero-selector'), btnAscDec: $('btn-asc-dec'), ascLabel: $('asc-label'),
  btnAscInc: $('btn-asc-inc'), btnStartRun: $('btn-start-run'), btnResumeRun: $('btn-resume-run'),
  actorsLayer: $('combat-actors-layer'), combatTicker: $('combat-ticker'), btnKilnSurge: $('btn-kiln-surge'),
  energyText: $('energy-text'), drawCount: $('draw-count'), discardCount: $('discard-count'),
  exhaustCount: $('exhaust-count'), handFan: $('hand-fan'), btnDrawPile: $('btn-draw-pile'),
  btnDiscardPile: $('btn-discard-pile'), btnExhaustPile: $('btn-exhaust-pile'), btnEndTurn: $('btn-end-turn'),
  mapSubtitle: $('map-subtitle'), mapActsBar: $('map-acts-bar'), mapLines: $('map-lines'), mapNodes: $('map-nodes'),
  rewardSummary: $('reward-summary'), draftCardsRow: $('draft-cards-row'), btnSkipReward: $('btn-skip-reward'),
  restChoices: $('rest-choices'), upgradePicker: $('upgrade-picker'), upgradeGrid: $('upgrade-grid'),
  marketGoldPill: $('market-gold-pill'), marketShelves: $('market-shelves'), btnLeaveMarket: $('btn-leave-market'),
  eventTitle: $('event-title'), eventBody: $('event-body'), eventChoices: $('event-choices'), endPanel: $('end-panel'),
  overlayModal: $('overlay-modal'), overlayTitle: $('overlay-title'), overlayBody: $('overlay-body'),
  btnCloseOverlay: $('btn-close-overlay'),
};

const stage = new StageRenderer(refs.canvas);
const audio = new CourtAudio();
let selectedHeroId = 'mender', selectedAscension = 0;
let runState = createRunState(42, selectedHeroId, selectedAscension);
const uiState = { selectedCardIndex: -1, turnBusy: false, isShotMode: false, finishedRecorded: false };

function syncScreens() {
  const s = runState.screen;
  refs.screenTitle.classList.toggle('hidden', s !== 'title');
  refs.screenCombat.classList.toggle('hidden', s !== 'combat');
  refs.screenMap.classList.toggle('hidden', s !== 'map');
  refs.screenReward.classList.toggle('hidden', s !== 'reward');
  refs.screenRest.classList.toggle('hidden', s !== 'rest');
  refs.screenMarket.classList.toggle('hidden', s !== 'market');
  refs.screenEvent.classList.toggle('hidden', s !== 'event');
  refs.screenEnd.classList.toggle('hidden', s !== 'victory' && s !== 'defeat');
  renderTopHud(runState, refs, handlers);

  if (s === 'title') {
    refs.titleSeedTag.textContent = `Expedition Seed #${runState.seed}`;
    renderTitleControls(selectedHeroId, selectedAscension, Boolean(loadRunFromStorage()), refs, handlers);
  } else if (s === 'combat') renderCombatHud(runState, refs, uiState, handlers);
  else if (s === 'map') renderMapScreen(runState, refs, handlers);
  else if (s === 'reward') renderRewardScreen(runState, refs, handlers);
  else if (s === 'rest') renderRestScreen(runState, refs, handlers);
  else if (s === 'market') renderMarketScreen(runState, refs, handlers);
  else if (s === 'event') renderEventScreen(runState, refs, handlers);
  else if (s === 'victory' || s === 'defeat') renderEndScreen(runState, refs, handlers);

  if (!uiState.isShotMode) {
    if ((s === 'victory' || s === 'defeat') && !uiState.finishedRecorded) {
      uiState.finishedRecorded = true; recordRunFinish(runState, computeRunScore(runState));
    } else if (s !== 'title' && s !== 'victory' && s !== 'defeat') {
      uiState.finishedRecorded = false; saveRunToStorage(runState);
    }
  }
}

function buildMarketInventory() {
  const rng = runState.rng;
  const mkCard = (rarity, price) => ({ card: createCardInstance(pickOne(rng, getRewardPoolIds(rarity)), runState.nextUid(), false), price, sold: false });
  const relicsAvail = getObtainableRelicIds(runState.relics);
  return { cards: [mkCard('common', 45), mkCard('uncommon', 65), mkCard('rare', 95)], relics: relicsAvail.length ? [{ relicId: pickOne(rng, relicsAvail), price: 110, sold: false }] : [], purged: false };
}

function openPileModal(title, cards) {
  refs.overlayTitle.textContent = `${title} (${cards.length})`;
  refs.overlayBody.innerHTML = '';
  const grid = document.createElement('div');
  grid.className = 'overlay-cards-grid';
  for (const card of cards) grid.appendChild(createCardElement(card, { playable: true }));
  refs.overlayBody.appendChild(grid);
  refs.overlayModal.classList.remove('hidden');
}

function openMapPreviewModal() {
  refs.overlayTitle.textContent = `Expedition Progress — Floor ${Math.max(1, runState.floor)} / ${runState.totalFloors}`;
  const visited = new Set(runState.map.visitedIds);
  const rows = runState.map.floors.map((fn) => `<div class="help-item"><strong>Floor ${fn[0].floor}</strong><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${fn.map((n) => `<span class="end-relic-chip" style="opacity:${visited.has(n.id) ? 1 : 0.55};border-color:${runState.map.currentNodeId === n.id ? '#ffe285' : 'rgba(229,184,75,0.4)'}">${runState.map.currentNodeId === n.id ? '▶ ' : ''}${n.type.toUpperCase()}</span>`).join(' ')}</div></div>`).join('');
  refs.overlayBody.innerHTML = `<div class="help-list">${rows}</div>`;
  refs.overlayModal.classList.remove('hidden');
}

function openHelpModal() {
  refs.overlayTitle.textContent = 'How to Play — Kintsugi Court';
  refs.overlayBody.innerHTML = '<div class="help-list">'
    + '<div class="help-item"><strong>1. Gold-Seam Slots &amp; Chains</strong><br/>Playing cards promotes Hand Slots <strong>Raw → Cracked → Gilded</strong> (+4 dmg, +3 Block, +2 Gild, +1 Crack, Powers -1 E). Adjacent Gilded slots form a <strong>Seam Chain</strong> (+2 dmg/+2 Block, +15% Surge)!</div>'
    + '<div class="help-item"><strong>2. Shatter Intent-Break &amp; Surge</strong><br/>Stack <strong>5 Crack</strong> to trigger <strong>Shatter</strong>: bursts damage, <strong>severs enemy attack intents</strong> in half, and gilds a Cracked slot! Hit <strong>100% Surge [S]</strong> for +1 E, +6 Block, +2 Crack ALL.</div>'
    + '<div class="help-item"><strong>3. Artisan Gold Seals &amp; Heroes</strong><br/>Inlay cards at Rest Kilns with <strong>Sun-Gold ☀</strong>, <strong>Fracture ⚡</strong>, or <strong>Flow ❖</strong> seals. Choose 3 Heroes &amp; Ascension 0–5.</div>'
    + '<div class="help-item"><strong>4. Controls &amp; 3-Act Ascent</strong><br/><strong>1–9</strong> cards, <strong>← / →</strong> target, <strong>S</strong> Surge, <strong>E</strong> End Turn, <strong>D</strong> Deck. Conquer Bosses on F5, F10, and F15.</div>'
    + '</div>';
  refs.overlayModal.classList.remove('hidden');
}

function resolveVictoryIfWon() {
  const combat = runState.combat;
  if (!combat || combat.outcome !== 'victory') return;
  audio.playVictory();
  setTimeout(() => {
    if (combat.isFinalBoss) runState.screen = 'victory';
    else { runState.reward = buildRewardOffer(runState, combat.isElite || combat.isBoss); runState.screen = 'reward'; }
    syncScreens();
  }, 520);
}

function handleCombatFx(fxEvents, playType = '') {
  stage.triggerFx(fxEvents, runState.combat.enemies.length);
  if (fxEvents.some((e) => e.kind === 'shatter')) audio.playShatter();
  else if (playType === 'attack') audio.playAttack();
  else audio.playBlock();
  resolveVictoryIfWon();
  syncScreens();
}

const handlers = {
  isMuted: () => audio.muted,
  onSelectHero(id) { selectedHeroId = id; runState = createRunState(runState.seed, selectedHeroId, selectedAscension); syncScreens(); },
  onUsePotion(slotIdx) {
    if (!runState.combat || runState.combat.outcome) return;
    const res = usePotion(runState.combat, runState, slotIdx);
    if (res.used) handleCombatFx(res.fxEvents);
  },
  onSelectTarget(idx) {
    if (!runState.combat || runState.combat.outcome) return;
    runState.combat.selectedTargetIndex = idx;
    if (uiState.selectedCardIndex >= 0 && canPlayCard(runState.combat, uiState.selectedCardIndex)) {
      const res = playCard(runState.combat, runState, uiState.selectedCardIndex, idx);
      if (res.played) { uiState.selectedCardIndex = -1; handleCombatFx(res.fxEvents, res.spec.type); return; }
    }
    syncScreens();
  },
  onHoverCard() { audio.playCardHover(); },
  onClickCard(handIndex) {
    const combat = runState.combat;
    if (!combat || uiState.turnBusy || !canPlayCard(combat, handIndex)) return;
    const spec = getCardSpec(combat.hand[handIndex]);
    if (spec.target === 'single' && getLivingEnemyIndices(combat).length > 1 && uiState.selectedCardIndex !== handIndex) {
      uiState.selectedCardIndex = handIndex; syncScreens(); return;
    }
    const res = playCard(combat, runState, handIndex, combat.selectedTargetIndex);
    if (res.played) { uiState.selectedCardIndex = -1; handleCombatFx(res.fxEvents, res.spec.type); }
  },
  onPickRoom(nodeId) {
    const node = advanceToNode(runState.map, nodeId);
    runState.floor = node.floor; runState.lastNodeType = node.type;
    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      startCombat(runState, pickEncounterForRoom(node.type, node.floor), node.type, runState.rng);
      uiState.selectedCardIndex = -1; runState.screen = 'combat';
    } else if (node.type === 'rest') runState.screen = 'rest';
    else if (node.type === 'market') { runState.market = buildMarketInventory(); runState.screen = 'market'; }
    else if (node.type === 'curio') { runState.activeEvent = pickOne(runState.rng, CURIO_EVENTS); runState.screen = 'event'; }
    syncScreens();
  },
  onDraftCard(idx) {
    const reward = runState.reward;
    if (!reward || reward.picked) return;
    addCardToDeck(runState, reward.cards[idx].id, reward.cards[idx].upgraded);
    reward.picked = true; runState.screen = 'map'; syncScreens();
  },
  onRestHeal() { healPlayer(runState, Math.max(12, Math.round(runState.maxHp * 0.3))); runState.screen = 'map'; syncScreens(); },
  onUpgradeCard(uid) { upgradeCardInDeck(runState, uid); runState.screen = 'map'; syncScreens(); },
  onInlayCard(uid) {
    const seals = ['sun', 'fracture', 'flow'];
    inlayCardInDeck(runState, uid, seals[runState.deck.filter((c) => c.seal).length % seals.length]);
    runState.screen = 'map'; syncScreens();
  },
  onBuyMarketCard(idx) {
    const o = runState.market?.cards[idx];
    if (!o || o.sold || runState.gold < o.price) return;
    runState.gold -= o.price; o.sold = true; addCardToDeck(runState, o.card.id, o.card.upgraded); syncScreens();
  },
  onBuyMarketRelic(idx) {
    const o = runState.market?.relics[idx];
    if (!o || o.sold || runState.gold < o.price) return;
    runState.gold -= o.price; o.sold = true; grantRelic(runState, o.relicId); syncScreens();
  },
  onPurgeStarter() {
    if (!runState.market || runState.market.purged || runState.gold < 45) return;
    const starter = runState.deck.find((c) => c.id === 'brush-strike' || c.id === 'lacquer-ward');
    if (!starter) return;
    runState.gold -= 45; removeCardFromDeck(runState, starter.uid); runState.market.purged = true; syncScreens();
  },
  onChooseEvent(idx) {
    const eff = runState.activeEvent?.choices[idx]?.effect;
    if (!eff || (eff.goldCost && runState.gold < eff.goldCost)) return;
    if (eff.goldCost) runState.gold -= eff.goldCost;
    if (eff.gold) gainGold(runState, eff.gold);
    if (eff.heal) healPlayer(runState, eff.heal);
    if (eff.maxHp) { runState.maxHp += eff.maxHp; runState.hp = Math.min(runState.maxHp, runState.hp + eff.maxHp); }
    if (eff.hpCost) runState.hp = Math.max(1, runState.hp - eff.hpCost);
    if (eff.upgradeRandom) { const c = runState.deck.find((d) => !d.upgraded); if (c) upgradeCardInDeck(runState, c.uid); }
    if (eff.grantRelic) { const av = getObtainableRelicIds(runState.relics); if (av.length) grantRelic(runState, pickOne(runState.rng, av)); }
    if (eff.addRareCard) addCardToDeck(runState, pickOne(runState.rng, getRewardPoolIds('rare')), false);
    if (eff.purgeStarter) { const st = runState.deck.find((c) => c.id === 'brush-strike' || c.id === 'lacquer-ward'); if (st) removeCardFromDeck(runState, st.uid); }
    runState.screen = 'map'; syncScreens();
  },
  onNewRun() {
    const nextSeed = ((runState.seed * 1664525 + 1013904223) >>> 0) % 9999 || 101;
    uiState.finishedRecorded = false; runState = createRunState(nextSeed, selectedHeroId, selectedAscension);
    runState.screen = 'map'; uiState.selectedCardIndex = -1; syncScreens();
  },
};

on(refs.btnAscDec, () => { selectedAscension = Math.max(0, selectedAscension - 1); runState = createRunState(runState.seed, selectedHeroId, selectedAscension); syncScreens(); });
on(refs.btnAscInc, () => { selectedAscension = Math.min(5, selectedAscension + 1); runState = createRunState(runState.seed, selectedHeroId, selectedAscension); syncScreens(); });
on(refs.btnStartRun, () => { audio.unlock(); uiState.finishedRecorded = false; runState = createRunState(runState.seed, selectedHeroId, selectedAscension); runState.screen = 'map'; syncScreens(); });
on(refs.btnResumeRun, () => {
  const snap = loadRunFromStorage(); if (!snap) return;
  audio.unlock(); uiState.finishedRecorded = false; runState = hydrateRunState(snap);
  selectedHeroId = runState.heroId; selectedAscension = runState.ascension; syncScreens();
});
on(refs.btnKilnSurge, () => {
  if (!runState.combat || runState.combat.outcome || uiState.turnBusy) return;
  const res = triggerKilnSurge(runState.combat, runState);
  if (res.triggered) handleCombatFx(res.fxEvents);
});
on(refs.btnEndTurn, () => {
  if (!runState.combat || runState.combat.outcome || uiState.turnBusy) return;
  audio.playTurnEnd(); uiState.selectedCardIndex = -1;
  stage.triggerFx(endPlayerTurn(runState.combat, runState), runState.combat.enemies.length);
  if (runState.combat.outcome === 'defeat') runState.screen = 'defeat';
  syncScreens();
});
on(refs.btnSkipReward, () => { runState.screen = 'map'; syncScreens(); });
on(refs.btnLeaveMarket, () => { runState.screen = 'map'; syncScreens(); });
on(refs.btnDeck, () => openPileModal('Expedition Deck', runState.deck));
on(refs.btnDrawPile, () => { if (runState.combat) openPileModal('Draw Pile', runState.combat.drawPile); });
on(refs.btnDiscardPile, () => { if (runState.combat) openPileModal('Discard Pile', runState.combat.discardPile); });
on(refs.btnExhaustPile, () => { if (runState.combat) openPileModal('Exhausted Cards', runState.combat.exhaustPile); });
on(refs.btnMap, () => { if (!['title', 'victory', 'defeat'].includes(runState.screen)) openMapPreviewModal(); });
on(refs.btnHelp, openHelpModal);
on(refs.btnMute, () => { audio.toggleMute(); renderTopHud(runState, refs, handlers); });
on(refs.btnCloseOverlay, () => refs.overlayModal.classList.add('hidden'));

window.addEventListener('keydown', (evt) => {
  if (!refs.overlayModal.classList.contains('hidden')) { if (evt.key === 'Escape') refs.overlayModal.classList.add('hidden'); return; }
  if (runState.screen === 'title' && (evt.key === 'Enter' || evt.key === ' ')) { refs.btnStartRun.click(); return; }
  if (evt.key === 'd' || evt.key === 'D') { if (runState.screen !== 'title') openPileModal('Expedition Deck', runState.deck); return; }
  if (evt.key === '?') { openHelpModal(); return; }
  if (runState.screen !== 'combat' || !runState.combat || runState.combat.outcome) return;

  if (evt.key === 'e' || evt.key === 'E') refs.btnEndTurn.click();
  else if (evt.key === 's' || evt.key === 'S') refs.btnKilnSurge.click();
  else if (evt.key === 'Escape') { uiState.selectedCardIndex = -1; syncScreens(); }
  else if (evt.key === 'ArrowRight' || evt.key === 'ArrowLeft' || evt.key === 'Tab') {
    evt.preventDefault();
    const living = getLivingEnemyIndices(runState.combat);
    if (living.length > 0) {
      const curPos = Math.max(0, living.indexOf(normalizeTargetIndex(runState.combat)));
      runState.combat.selectedTargetIndex = living[(curPos + (evt.key === 'ArrowLeft' ? -1 : 1) + living.length) % living.length];
      syncScreens();
    }
  } else if (/^[1-9]$/.test(evt.key)) {
    const idx = Number(evt.key) - 1;
    if (idx < runState.combat.hand.length) handlers.onClickCard(idx);
  }
});

async function bootstrap() {
  await stage.preloadAssets(ASSET_PATHS);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot'), seedParam = Number(params.get('seed')) || 42;
  if (shot) {
    uiState.isShotMode = true;
    const staged = stageShotScene(shot, seedParam, stage);
    runState = staged.runState; uiState.selectedCardIndex = staged.selectedCardIndex; syncScreens();
    if (runState.screen === 'combat') stage.renderCombat(runState.combat, { showTargetArc: uiState.selectedCardIndex >= 0 });
    else stage.renderTitleBackdrop(runState.screen === 'victory');
    window.__KINTSUGI_READY = true;
    return;
  }
  runState = createRunState(seedParam, selectedHeroId, selectedAscension);
  syncScreens();
  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts; stage.step(dt);
    if (runState.screen === 'combat' && runState.combat) {
      const selectedCard = uiState.selectedCardIndex >= 0 ? runState.combat.hand[uiState.selectedCardIndex] : null;
      stage.renderCombat(runState.combat, { showTargetArc: Boolean(selectedCard && getCardSpec(selectedCard).target === 'single') });
    } else stage.renderTitleBackdrop(runState.screen === 'victory');
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

bootstrap();
