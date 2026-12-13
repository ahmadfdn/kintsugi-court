// 15-floor, 3-Act branching expedition DAG generator leading to The Unfired Sovereign.

export const TOTAL_FLOORS = 15;

export const ACT_BANDS = [
  { act: 1, name: 'Act I · Outer Kiln', from: 1, to: 5 },
  { act: 2, name: 'Act II · Cobalt Gallery', from: 6, to: 10 },
  { act: 3, name: 'Act III · Imperial Hearth', from: 11, to: 15 },
];

export const ROOM_META = {
  combat: { id: 'combat', label: 'Skirmish', icon: '⚔', color: '#3b6bc4' },
  elite: { id: 'elite', label: 'Elite Warden', icon: '☠', color: '#d94832' },
  rest: { id: 'rest', label: 'Rest Kiln', icon: '🔥', color: '#2fa37e' },
  market: { id: 'market', label: 'Artisan Market', icon: '⚖', color: '#e5b84b' },
  curio: { id: 'curio', label: 'Curio Shrine', icon: '✦', color: '#8363c9' },
  boss: { id: 'boss', label: 'Sovereign Throne', icon: '👑', color: '#c8422b' },
};

function pickRoomType(floor, rng) {
  if (floor === 1) return 'combat';
  if (floor === 5 || floor === 10) return 'rest';
  if (floor === 6 || floor === 12) return 'elite';
  if (floor === 14) return 'rest';
  if (floor === TOTAL_FLOORS) return 'boss';
  if (floor === 4 || floor === 9 || floor === 13) return rng() < 0.6 ? 'market' : 'curio';
  const roll = rng();
  if (roll < 0.45) return 'combat';
  if (roll < 0.64) return 'curio';
  if (roll < 0.80) return 'rest';
  if (roll < 0.91) return 'market';
  return 'elite';
}

export function generateExpeditionMap(rng) {
  const floors = [];
  const laneCounts = [2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 1];

  for (let f = 1; f <= TOTAL_FLOORS; f += 1) {
    const count = laneCounts[f - 1];
    const nodes = [];
    for (let i = 0; i < count; i += 1) {
      const yFrac = count === 1 ? 0.5 : (i + 0.5) / count;
      const jitter = count === 1 ? 0 : (rng() - 0.5) * 0.08;
      let type = pickRoomType(f, rng);
      if (f === 6 && i === 1) type = 'elite';
      if (f === 7 && i === 0) type = 'market';
      if (f === 8 && i === 1) type = 'combat';
      nodes.push({
        id: `f${f}-n${i}`,
        floor: f,
        lane: i,
        xFrac: (f - 0.5) / TOTAL_FLOORS,
        yFrac: Math.max(0.16, Math.min(0.84, yFrac + jitter)),
        type,
        next: [],
        visited: false,
      });
    }
    floors.push(nodes);
  }

  for (let f = 0; f < TOTAL_FLOORS - 1; f += 1) {
    const curr = floors[f];
    const next = floors[f + 1];
    for (let i = 0; i < curr.length; i += 1) {
      const targetIdx = Math.min(next.length - 1, Math.round((i / Math.max(1, curr.length - 1)) * Math.max(0, next.length - 1)));
      curr[i].next.push(next[targetIdx].id);
      if (next.length > 1 && rng() < 0.52) {
        const neighbor = Math.max(0, Math.min(next.length - 1, targetIdx + (rng() < 0.5 ? -1 : 1)));
        if (!curr[i].next.includes(next[neighbor].id)) curr[i].next.push(next[neighbor].id);
      }
    }
    for (let j = 0; j < next.length; j += 1) {
      if (!curr.some((node) => node.next.includes(next[j].id))) {
        const parentIdx = Math.min(curr.length - 1, Math.round((j / Math.max(1, next.length - 1)) * Math.max(0, curr.length - 1)));
        curr[parentIdx].next.push(next[j].id);
      }
    }
    for (const node of curr) node.next.sort();
  }

  const allNodes = {};
  for (const row of floors) {
    for (const node of row) allNodes[node.id] = node;
  }

  return { floors, nodes: allNodes, currentNodeId: null, visitedIds: [], currentFloor: 0 };
}

export function getReachableNodeIds(map) {
  if (!map.currentNodeId) return map.floors[0].map((n) => n.id);
  const current = map.nodes[map.currentNodeId];
  return current ? [...current.next] : [];
}

export function advanceToNode(map, nodeId) {
  const node = map.nodes[nodeId];
  if (!node) throw new Error(`Unknown map node: ${nodeId}`);
  node.visited = true;
  map.currentNodeId = nodeId;
  map.currentFloor = node.floor;
  if (!map.visitedIds.includes(nodeId)) map.visitedIds.push(nodeId);
  return node;
}

export function pickEncounterForRoom(roomType, floor) {
  if (roomType === 'boss') return 'boss';
  if (roomType === 'elite') return 'elite';
  if (floor <= 5) return 'act1';
  if (floor <= 10) return 'act2';
  return 'act3';
}
