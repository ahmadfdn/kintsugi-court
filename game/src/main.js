// Application entry point: coordinates engine state, Canvas stage, DOM HUD, Glaze Phials, audio, and input.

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
  healPlayer, hydrateRunState, removeCardFromDeck, upgradeCardInDeck,
} from './engine/state.js';
import { loadRunFromStorage, recordRunFinish, saveRunToStorage } from './engine/storage.js';
import { advanceToNode, pickEncounterForRoom } from './map/generator.js';
import { StageRenderer } from './render/stage.js';
import { buildRewardOffer, stageShotScene } from './shots.js';
import {
  createCardElement, renderCombatHud, renderEndScreen, renderEventScreen, renderMapScreen,
  renderMarketScreen, renderRestScreen, renderRewardScreen, renderTitleControls, renderTopHud,
} from './ui/hud.js';

const ASSET_PATHS = {
  'arena-kiln': './assets/arena-kiln.webp',
  'arena-boss': './assets/arena-boss.webp',
  'map-scroll': './assets/map-scroll.webp',
  'hero-mender': './assets/hero-mender.webp',
  'enemy-sentinel': './assets/enemy-sentinel.webp',
  'enemy-hound': './assets/enemy-hound.webp',
  'enemy-censer': './assets/enemy-censer.webp',
  'boss-sovereign': './assets/boss-sovereign.webp',
  'card-strike': './assets/card-strike.webp',
  'card-ward': './assets/card-ward.webp',
  'card-crack': './assets/card-crack.webp',
  'card-glaze': './assets/card-glaze.webp',
  'card-kiln': './assets/card-kiln.webp',
  'card-sovereign': './assets/card-sovereign.webp',
};

const $ = (id) => document.getElementById(id);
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
let selectedHeroId = 'mender';
let selectedAscension = 0;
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
      uiState.finishedRecorded = true;
      recordRunFinish(runState, computeRunScore(runState));
    } else if (s !== 'title' && s !== 'victory' && s !== 'defeat') {
      uiState.finishedRecorded = false;
      saveRunToStorage(runState);
    }
  }
}

function buildMarketInventory() {
  const rng = runState.rng;
  const cards = [
    { card: createCardInstance(pickOne(rng, getRewardPoolIds('common')), runState.nextUid(), false), price: 45, sold: false },
    { card: createCardInstance(pickOne(rng, getRewardPoolIds('uncommon')), runState.nextUid(), false), price: 65, sold: false },
    { card: createCardInstance(pickOne(rng, getRewardPoolIds('rare')), runState.nextUid(), false), price: 95, sold: false },
  ];
  const relicsAvail = getObtainableRelicIds(runState.relics);
  const relics = relicsAvail.length > 0 ? [{ relicId: pickOne(rng, relicsAvail), price: 110, sold: false }] : [];
  return { cards, relics, purged: false };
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
  const visitedSet = new Set(runState.map.visitedIds);
  const rows = runState.map.floors
    .map((floorNodes) => {
      const pills = floorNodes
        .map((n) => {
          const isVisited = visitedSet.has(n.id);
          const isCurr = runState.map.currentNodeId === n.id;
          return `<span class="end-relic-chip" style="opacity:${isVisited ? 1 : 0.55};border-color:${isCurr ? '#ffe285' : 'rgba(229,184,75,0.4)'}">${isCurr ? '▶ ' : ''}${n.type.toUpperCase()}</span>`;
        })
        .join(' ');
      return `<div class="help-item"><strong>Floor ${floorNodes[0].floor}</strong><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${pills}</div></div>`;
    })
    .join('');
  refs.overlayBody.innerHTML = `<div class="help-list">${rows}</div>`;
  refs.overlayModal.classList.remove('hidden');
}

function openHelpModal() {
  refs.overlayTitle.textContent = 'How to Play — Kintsugi Court';
  refs.overlayBody.innerHTML = '<div class="help-list">'
    + '<div class="help-item"><strong>1. Crack, Shatter &amp; Kiln Surge</strong><br/>Attacks stack <em>Crack</em>; <strong>5 Crack</strong> triggers a <strong>Shatter</strong> burst. Build <strong>100% Kiln Surge</strong> and press <strong>[S]</strong> for +1 Energy, +6 Block, and +2 Crack ALL!</div>'
    + '<div class="help-item"><strong>2. Heroes, Ascension &amp; Phials</strong><br/>Choose <strong>3 Heroes</strong> &amp; <strong>Ascension 0–5</strong> on the Title plaque. Click <strong>Glaze Phials</strong> in the top bar during combat.</div>'
    + '<div class="help-item"><strong>3. Controls</strong><br/>Click or press <strong>1–9</strong> for cards, <strong>← / →</strong> to switch target, <strong>S</strong> for Surge, <strong>E</strong> to End Turn, <strong>D</strong> for Deck, <strong>Esc</strong> to cancel.</div>'
    + '<div class="help-item"><strong>4. Conquer 3 Acts (15 Floors)</strong><br/>Defeat Act Bosses on <strong>F5</strong>, <strong>F10</strong>, and <strong>The Unfired Sovereign</strong> on <strong>F15</strong>. Active runs auto-save locally.</div>'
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

function handleAfterCardPlayed(res) {
  if (!res.played) return;
  stage.triggerFx(res.fxEvents, runState.combat.enemies.length);
  if (res.fxEvents.some((e) => e.kind === 'shatter')) audio.playShatter();
  else if (res.spec.type === 'attack') audio.playAttack();
  else audio.playBlock();
  uiState.selectedCardIndex = -1;
  resolveVictoryIfWon();
  syncScreens();
}

const handlers = {
  isMuted: () => audio.muted,
  onSelectHero(id) {
    selectedHeroId = id;
    runState = createRunState(runState.seed, selectedHeroId, selectedAscension);
    syncScreens();
  },
  onUsePotion(slotIdx) {
    if (!runState.combat || runState.combat.outcome) return;
    const res = usePotion(runState.combat, runState, slotIdx);
    if (!res.used) return;
    stage.triggerFx(res.fxEvents, runState.combat.enemies.length);
    if (res.fxEvents.some((e) => e.kind === 'shatter')) audio.playShatter();
    else audio.playBlock();
    resolveVictoryIfWon();
    syncScreens();
  },
  onSelectTarget(idx) {
    if (!runState.combat || runState.combat.outcome) return;
    runState.combat.selectedTargetIndex = idx;
    if (uiState.selectedCardIndex >= 0 && canPlayCard(runState.combat, uiState.selectedCardIndex)) {
      handleAfterCardPlayed(playCard(runState.combat, runState, uiState.selectedCardIndex, idx));
      return;
    }
    syncScreens();
  },
  onHoverCard() { audio.playCardHover(); },
  onClickCard(handIndex) {
    const combat = runState.combat;
    if (!combat || uiState.turnBusy || !canPlayCard(combat, handIndex)) return;
    const spec = getCardSpec(combat.hand[handIndex]);
    const living = getLivingEnemyIndices(combat);
    if (spec.target === 'single' && living.length > 1 && uiState.selectedCardIndex !== handIndex) {
      uiState.selectedCardIndex = handIndex;
      syncScreens();
      return;
    }
    handleAfterCardPlayed(playCard(combat, runState, handIndex, combat.selectedTargetIndex));
  },
  onPickRoom(nodeId) {
    const node = advanceToNode(runState.map, nodeId);
    runState.floor = node.floor;
    runState.lastNodeType = node.type;
    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      startCombat(runState, pickEncounterForRoom(node.type, node.floor), node.type, runState.rng);
      uiState.selectedCardIndex = -1;
      runState.screen = 'combat';
    } else if (node.type === 'rest') runState.screen = 'rest';
    else if (node.type === 'market') { runState.market = buildMarketInventory(); runState.screen = 'market'; }
    else if (node.type === 'curio') { runState.activeEvent = pickOne(runState.rng, CURIO_EVENTS); runState.screen = 'event'; }
    syncScreens();
  },
  onDraftCard(idx) {
    const reward = runState.reward;
    if (!reward || reward.picked) return;
    const picked = reward.cards[idx];
    addCardToDeck(runState, picked.id, picked.upgraded);
    reward.picked = true;
    runState.screen = 'map';
    syncScreens();
  },
  onRestHeal() { healPlayer(runState, Math.max(12, Math.round(runState.maxHp * 0.3))); runState.screen = 'map'; syncScreens(); },
  onUpgradeCard(uid) { upgradeCardInDeck(runState, uid); runState.screen = 'map'; syncScreens(); },
  onBuyMarketCard(idx) {
    const offer = runState.market?.cards[idx];
    if (!offer || offer.sold || runState.gold < offer.price) return;
    runState.gold -= offer.price;
    offer.sold = true;
    addCardToDeck(runState, offer.card.id, offer.card.upgraded);
    syncScreens();
  },
  onBuyMarketRelic(idx) {
    const offer = runState.market?.relics[idx];
    if (!offer || offer.sold || runState.gold < offer.price) return;
    runState.gold -= offer.price;
    offer.sold = true;
    grantRelic(runState, offer.relicId);
    syncScreens();
  },
  onPurgeStarter() {
    if (!runState.market || runState.market.purged || runState.gold < 45) return;
    const starter = runState.deck.find((c) => c.id === 'brush-strike' || c.id === 'lacquer-ward');
    if (!starter) return;
    runState.gold -= 45;
    removeCardFromDeck(runState, starter.uid);
    runState.market.purged = true;
    syncScreens();
  },
  onChooseEvent(idx) {
    const evt = runState.activeEvent;
    if (!evt) return;
    const eff = evt.choices[idx].effect;
    if (eff.goldCost && runState.gold < eff.goldCost) return;
    if (eff.goldCost) runState.gold -= eff.goldCost;
    if (eff.gold) gainGold(runState, eff.gold);
    if (eff.heal) healPlayer(runState, eff.heal);
    if (eff.maxHp) { runState.maxHp += eff.maxHp; runState.hp = Math.min(runState.maxHp, runState.hp + eff.maxHp); }
    if (eff.hpCost) runState.hp = Math.max(1, runState.hp - eff.hpCost);
    if (eff.upgradeRandom) {
      const c = runState.deck.find((d) => !d.upgraded);
      if (c) upgradeCardInDeck(runState, c.uid);
    }
    if (eff.grantRelic) {
      const avail = getObtainableRelicIds(runState.relics);
      if (avail.length > 0) grantRelic(runState, pickOne(runState.rng, avail));
    }
    if (eff.addRareCard) addCardToDeck(runState, pickOne(runState.rng, getRewardPoolIds('rare')), false);
    if (eff.purgeStarter) {
      const starter = runState.deck.find((c) => c.id === 'brush-strike' || c.id === 'lacquer-ward');
      if (starter) removeCardFromDeck(runState, starter.uid);
    }
    runState.screen = 'map';
    syncScreens();
  },
  onNewRun() {
    const nextSeed = ((runState.seed * 1664525 + 1013904223) >>> 0) % 9999 || 101;
    uiState.finishedRecorded = false;
    runState = createRunState(nextSeed, selectedHeroId, selectedAscension);
    runState.screen = 'map';
    uiState.selectedCardIndex = -1;
    syncScreens();
  },
};

refs.btnAscDec.addEventListener('click', () => {
  selectedAscension = Math.max(0, selectedAscension - 1);
  runState = createRunState(runState.seed, selectedHeroId, selectedAscension);
  syncScreens();
});
refs.btnAscInc.addEventListener('click', () => {
  selectedAscension = Math.min(5, selectedAscension + 1);
  runState = createRunState(runState.seed, selectedHeroId, selectedAscension);
  syncScreens();
});
refs.btnStartRun.addEventListener('click', () => {
  audio.unlock();
  uiState.finishedRecorded = false;
  runState = createRunState(runState.seed, selectedHeroId, selectedAscension);
  runState.screen = 'map';
  syncScreens();
});
refs.btnResumeRun.addEventListener('click', () => {
  const snap = loadRunFromStorage();
  if (!snap) return;
  audio.unlock();
  uiState.finishedRecorded = false;
  runState = hydrateRunState(snap);
  selectedHeroId = runState.heroId;
  selectedAscension = runState.ascension;
  syncScreens();
});
refs.btnKilnSurge.addEventListener('click', () => {
  if (!runState.combat || runState.combat.outcome || uiState.turnBusy) return;
  const res = triggerKilnSurge(runState.combat, runState);
  if (!res.triggered) return;
  stage.triggerFx(res.fxEvents, runState.combat.enemies.length);
  if (res.fxEvents.some((e) => e.kind === 'shatter')) audio.playShatter();
  else audio.playBlock();
  resolveVictoryIfWon();
  syncScreens();
});
refs.btnEndTurn.addEventListener('click', () => {
  if (!runState.combat || runState.combat.outcome || uiState.turnBusy) return;
  audio.playTurnEnd();
  uiState.selectedCardIndex = -1;
  const fx = endPlayerTurn(runState.combat, runState);
  stage.triggerFx(fx, runState.combat.enemies.length);
  if (runState.combat.outcome === 'defeat') runState.screen = 'defeat';
  syncScreens();
});
refs.btnSkipReward.addEventListener('click', () => { runState.screen = 'map'; syncScreens(); });
refs.btnLeaveMarket.addEventListener('click', () => { runState.screen = 'map'; syncScreens(); });
refs.btnDeck.addEventListener('click', () => openPileModal('Expedition Deck', runState.deck));
refs.btnDrawPile.addEventListener('click', () => { if (runState.combat) openPileModal('Draw Pile', runState.combat.drawPile); });
refs.btnDiscardPile.addEventListener('click', () => { if (runState.combat) openPileModal('Discard Pile', runState.combat.discardPile); });
refs.btnExhaustPile.addEventListener('click', () => { if (runState.combat) openPileModal('Exhausted Cards', runState.combat.exhaustPile); });
refs.btnMap.addEventListener('click', () => { if (runState.screen !== 'title' && runState.screen !== 'victory' && runState.screen !== 'defeat') openMapPreviewModal(); });
refs.btnHelp.addEventListener('click', openHelpModal);
refs.btnMute.addEventListener('click', () => { audio.toggleMute(); renderTopHud(runState, refs, handlers); });
refs.btnCloseOverlay.addEventListener('click', () => refs.overlayModal.classList.add('hidden'));

window.addEventListener('keydown', (evt) => {
  if (!refs.overlayModal.classList.contains('hidden')) {
    if (evt.key === 'Escape') refs.overlayModal.classList.add('hidden');
    return;
  }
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
      const dir = evt.key === 'ArrowLeft' ? -1 : 1;
      runState.combat.selectedTargetIndex = living[(curPos + dir + living.length) % living.length];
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
  const shot = params.get('shot');
  const seedParam = Number(params.get('seed')) || 42;

  if (shot) {
    uiState.isShotMode = true;
    const staged = stageShotScene(shot, seedParam, stage);
    runState = staged.runState;
    uiState.selectedCardIndex = staged.selectedCardIndex;
    syncScreens();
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
    lastTs = ts;
    stage.step(dt);
    if (runState.screen === 'combat' && runState.combat) {
      const selectedCard = uiState.selectedCardIndex >= 0 ? runState.combat.hand[uiState.selectedCardIndex] : null;
      stage.renderCombat(runState.combat, { showTargetArc: Boolean(selectedCard && getCardSpec(selectedCard).target === 'single') });
    } else {
      stage.renderTitleBackdrop(runState.screen === 'victory');
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

bootstrap();
