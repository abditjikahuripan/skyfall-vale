// SKYFALL VALE — the five-quest chain that routes the player across the
// whole vale: Awaken (rings) → Shard Hunt → Wyvern Trouble → The Sky Whale
// → Gate of Dawn. Each stage names its objective, marker and reward, and
// free exploration (stars, villages, isles) runs alongside it.

import { PLACES } from './world.js';

const place = (id) => PLACES.find((p) => p.id === id);

export function makeQuestState() {
  return {
    stage: 0,
    rings: [
      { x: 128, y: 330, h: 66, done: false },
      { x: 150, y: 306, h: 78, done: false },
      { x: 178, y: 314, h: 92, done: false },
      { x: 204, y: 296, h: 84, done: false },
      { x: 228, y: 306, h: 74, done: false },
    ],
    shards: [
      { x: 205, y: 392, h: 88, got: false, where: 'Old Windmill' },
      { x: 96, y: 210, h: 138, got: false, where: 'Mistfall Isles' },
      { x: 320, y: 220, h: 96, got: false, where: 'The Elder Tree' },
      { x: 262, y: 300, h: 80, got: false, where: 'Willowmere' },
      { x: 150, y: 150, h: 92, got: false, where: 'Stonehollow' },
      { x: 330, y: 150, h: 146, got: false, where: 'the high isle' },
      { x: 452, y: 240, h: 132, got: false, where: 'the east isle' },
      { x: 240, y: 96, h: 160, got: false, where: 'the north isle' },
    ],
    heartShard: false,
    wyvernsDown: 0,
    gateOpen: false,
    finished: false,
  };
}

export function questView(q) {
  switch (q.stage) {
    case 0: {
      const done = q.rings.filter((r) => r.done).length;
      const next = q.rings.find((r) => !r.done);
      return {
        title: 'Awaken', objective: `Fly through the dawn rings  ${done}/5`,
        marker: next ? { x: next.x, y: next.y, h: next.h } : null,
      };
    }
    case 1: {
      const got = q.shards.filter((s) => s.got).length;
      const next = q.shards.find((s) => !s.got);
      return {
        title: 'Shard Hunt', objective: `Gather Sky Shards  ${got}/8${next ? ` · next: ${next.where}` : ''}`,
        marker: next ? { x: next.x, y: next.y, h: next.h } : null,
      };
    }
    case 2:
      return {
        title: 'Wyvern Trouble', objective: `Drive off the wyverns over Willowmere  ${q.wyvernsDown}/3`,
        marker: { x: place('willowmere').x, y: place('willowmere').y, h: 92 },
      };
    case 3:
      return {
        title: 'The Sky Whale', objective: 'Fly beside the sky whale, take the Heart Shard',
        marker: null, // main.js points this at the moving whale
      };
    case 4:
      return {
        title: 'Gate of Dawn', objective: 'Carry the shards to Aurelith and open the gate',
        marker: { x: place('gate').x, y: place('gate').y, h: 96 },
      };
    default:
      return {
        title: 'Vale at Peace', objective: 'Free flight — find the 30 hidden stars',
        marker: null,
      };
  }
}

export const VILLAGER_LINES = [
  '“Wyverns nested over Willowmere again, ranger. Mind the ember throats!”',
  '“The sky whale sings at dusk. Follow the lantern barnacles.”',
  '“Aurelith’s beam has dimmed. The shards will wake it, they say.”',
  '“Mistfall Isles pour waterfalls into cloud. Best view in the vale.”',
  '“Old Windmill still turns. A shard glitters on its roof, I swear.”',
  '“Stars fell all over the vale last winter. Thirty, my gran counted.”',
];
