// SKYFALL VALE — a 512×512 voxel vale, 8 named landmarks, 3 villages,
// 5 quests, 9 sky shards, 30 fallen stars. Main loop: flight physics with
// banking, storm boost and barrel roll, wyvern combat with light bolts
// and ember breath, particles, the quest chain,
// day-cycle dusk, screenshot staging (?shot=cover|quest|whale|city) and the
// render pipeline (sky → voxel terrain → billboards far-to-near →
// foreground depth framing → hero with boost trail → HUD).

import { MAP, PLACES, ISLES, buildWorld, groundAt, scatterProps, mulberry, SEED } from './world.js';
import { drawSky, drawTerrain, makeTerrainBuffer, project } from './render.js';
import * as S from './sprites.js';
import { drawHUD, drawBigMap, drawHelp, drawTitle, makeMinimap } from './hud.js';
import { makeQuestState, questView, VILLAGER_LINES } from './quests.js';
import { ValeAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
let W = 1280, H = 720;
let terrainBuf = makeTerrainBuffer(640, 360);

function resize() {
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  W = Math.floor(window.innerWidth * dpr);
  H = Math.floor(window.innerHeight * dpr);
  canvas.width = W; canvas.height = H;
  terrainBuf = makeTerrainBuffer(Math.min(1080, Math.ceil(W * 0.84)), Math.min(608, Math.ceil(H * 0.84)));
}
window.addEventListener('resize', resize);
resize();

const world = buildWorld();
const props = scatterProps(world);
const minimap = makeMinimap(world);
const audio = new ValeAudio();
const quest = makeQuestState();

// hidden stars, seeded across the vale
const starRng = mulberry(SEED ^ 0x57a2);
const stars = [];
while (stars.length < 30) {
  const x = 30 + starRng() * (MAP - 60), y = 30 + starRng() * (MAP - 60);
  const g = groundAt(world, x, y);
  if (g < 16) continue;
  stars.push({ x, y, h: g + 16 + starRng() * 26, got: false });
}

const st = {
  x: 104, y: 372, h: 74, angle: -0.62, pitch: 0, bank: 0,
  speed: 27, hp: 100, hpMax: 100, stamina: 100, xp: 0, xpNext: 100, level: 1,
  shards: 0, stars: 0, hurt: 0, flap: 0, boost: false, roll: 0, rollCd: 0,
  started: false, paused: false, showMap: false, showHelp: false,
  prompt: null, toast: null, banner: null, marker: null, quest: null,
  placeName: 'Emberfall Village', talkIdx: 0, startTime: 0, finishedAt: 0,
};
let dayT = 0.12;           // golden sunset; deepens slowly toward dusk
let whalePhase = 2.1;      // sky whale position along its great ellipse
const particles = [];
const bolts = [];
const wyverns = [0, 1, 2].map((i) => ({
  x: 262 + Math.cos(i * 2.1) * 34, y: 300 + Math.sin(i * 2.1) * 34,
  h: 96 + i * 7, hp: 3, flash: 0, phase: i * 2.1, alive: true, biteCd: 0,
}));
let boltCd = 0, hurtCd = 0;
let now = 0;

function whalePos() {
  return {
    x: 256 + Math.cos(whalePhase) * 168,
    y: 205 + Math.sin(whalePhase) * 92,
    h: 128 + Math.sin(whalePhase * 2.3) * 9,
    dir: Math.sin(whalePhase) > 0 ? -1 : 1,
  };
}
function toast(text, secs = 4.2) { st.toast = { text, until: now + secs }; }
function banner(kicker, title, secs = 3.6) { st.banner = { kicker, title, until: now + secs }; }
function burst(x, y, h, n, color, speed = 16, life = 0.9, size = 3) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random());
    particles.push({
      x, y, h, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      vh: (Math.random() - 0.3) * speed * 0.8,
      life: life * (0.5 + Math.random()), maxLife: life, color, size: size * (0.6 + Math.random()),
    });
  }
}
function gainXp(n) {
  st.xp += n;
  while (st.xp >= st.xpNext) {
    st.xp -= st.xpNext; st.level++; st.xpNext = Math.floor(st.xpNext * 1.45);
    st.hp = st.hpMax;
    banner('LEVEL UP', `Ranger Level ${st.level}`);
    burst(st.x, st.y, st.h, 42, '#ffd166', 20, 1.2, 3.4);
    audio.fanfare();
  }
}
function advanceStage(kicker, title) {
  quest.stage++;
  banner(kicker, title);
  audio.fanfare();
  gainXp(60);
}

// --- input -------------------------------------------------------------------
const keys = new Set();
let mouseSteer = 0, dragging = false, lastMouseX = 0;
window.addEventListener('keydown', (e) => {
  audio.ensure();
  if (!st.started) { st.started = true; st.startTime = now; banner('QUEST', 'Awaken — fly the dawn rings'); }
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'm') st.showMap = !st.showMap;
  if (k === 'h') st.showHelp = !st.showHelp;
  if (k === 'p') st.paused = !st.paused;
  if (k === 'escape') { st.showMap = false; st.showHelp = false; }
  if (k === 'e') interact();
  if (k === 'f') fireBolt();
  if (k === 'r' && st.rollCd <= 0 && st.started) {
    // barrel roll: brief invulnerability, a corkscrew of storm light
    st.roll = 1; st.rollCd = 2.4; hurtCd = Math.max(hurtCd, 0.85);
    burst(st.x, st.y, st.h, 26, '#8fe8ff', 15, 0.9, 3.4);
    audio.zap();
  }
  keys.add(k);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', (e) => {
  audio.ensure();
  if (!st.started) { st.started = true; st.startTime = now; banner('QUEST', 'Awaken — fly the dawn rings'); return; }
  dragging = true; lastMouseX = e.clientX;
});
window.addEventListener('pointerup', (e) => {
  if (dragging && Math.abs(e.clientX - lastMouseX) < 4) fireBolt();
  dragging = false; mouseSteer = 0;
});
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  mouseSteer = Math.max(-1, Math.min(1, (e.clientX - lastMouseX) / 90));
});

function fireBolt() {
  if (!st.started || boltCd > 0 || st.paused) return;
  boltCd = 0.32;
  bolts.push({
    x: st.x + Math.cos(st.angle) * 4, y: st.y + Math.sin(st.angle) * 4, h: st.h,
    vx: Math.cos(st.angle) * 130, vy: Math.sin(st.angle) * 130, vh: -st.pitch * 60,
    life: 1.15,
  });
  audio.zap();
}

function interact() {
  if (!st.started) return;
  const near = PLACES.find((p) => p.kind === 'village' && Math.hypot(p.x - st.x, p.y - st.y) < 30);
  if (near) {
    toast(VILLAGER_LINES[st.talkIdx++ % VILLAGER_LINES.length], 5);
    st.hp = Math.min(st.hpMax, st.hp + 18);
    burst(st.x, st.y, st.h, 16, '#8ff4a8', 10, 0.9, 3);
    audio.chime();
  }
}

// --- screenshot staging: deterministic, real gameplay states ----------------
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  st.started = true; st.startTime = 0;
  if (shot === 'cover') {
    // Peak action, composed for the first glance: the ranger dives through
    // a dawn ring toward Aurelith, the sky whale crosses whole and high,
    // an ember wyvern closes big from the right, title poster overhead.
    st.x = 210; st.y = 270; st.h = 104; st.angle = -0.65; st.pitch = -0.03; st.bank = 0.85; st.flap = 1.2;
    st.boost = true; st.shards = 2; st.stars = 4; st.level = 3; st.xp = 46;
    quest.rings[0].done = true; quest.rings[1].done = true;
    quest.rings[2] = { x: 252, y: 240, h: 106, done: false };
    quest.rings[3] = { x: 288, y: 214, h: 96, done: false };
    quest.rings[4] = { x: 324, y: 190, h: 102, done: false };
    whalePhase = 4.92;
    wyverns[0] = { x: 250, y: 246, h: 110, hp: 3, flash: 0, phase: 1, alive: true, biteCd: 0 };
    wyverns[1] = { x: 300, y: 200, h: 118, hp: 3, flash: 0, phase: 3, alive: true, biteCd: 0 };
    wyverns[2].alive = false;
    bolts.push({ x: 238, y: 258, h: 108, vx: 90, vy: -62, vh: 0, life: 0.8 });
    burst(252, 248, 111, 30, '#ffb84d', 18, 1.2, 3.8);
    // ember breath cone streaming from the wyvern toward the ranger
    for (let i = 0; i < 46; i++) {
      const f = i / 46;
      particles.push({
        x: 258 + (222 - 258) * f + (Math.random() - 0.5) * 7 * f,
        y: 252 + (262 - 252) * f + (Math.random() - 0.5) * 7 * f,
        h: 112 + (106 - 112) * f + (Math.random() - 0.5) * 5 * f,
        vx: -26, vy: 7, vh: -2, life: 0.9, maxLife: 0.9,
        color: i % 3 ? '#ff8a5e' : '#ffd166', size: 3 + f * 4.5,
      });
    }
    // v4: no poster banner over the action — round 3 showed the cluttered
    // title/rings centre read worse than v1's clean dive. The scene itself
    // is the cover: hero, whale, wyvern fire, crystal city, dawn rings.
    dayT = 0.16;
  } else if (shot === 'quest') {
    quest.stage = 2; quest.wyvernsDown = 1; st.shards = 8; st.stars = 9; st.level = 5;
    st.x = 222; st.y = 336; st.h = 84; st.angle = -0.72; st.bank = -0.4; st.pitch = -0.02;
    wyverns[0] = { x: 262, y: 302, h: 94, hp: 2, flash: 0.4, phase: 2, alive: true, biteCd: 0 };
    wyverns[1] = { x: 292, y: 282, h: 104, hp: 3, flash: 0, phase: 4, alive: true, biteCd: 0 };
    wyverns[2].alive = false;
    bolts.push({ x: 244, y: 318, h: 93, vx: 90, vy: -70, vh: 0, life: 0.8 });
    burst(258, 306, 94, 26, '#ffb84d', 18, 1.1, 3.6);
    toast('“Wyverns over Willowmere — drive them off, ranger!”');
    dayT = 0.3;
  } else if (shot === 'whale') {
    quest.stage = 3; st.shards = 8; st.stars = 14; st.level = 6;
    whalePhase = 4.35;
    const wp = whalePos();
    st.x = wp.x - 52; st.y = wp.y + 34; st.h = wp.h + 2; st.angle = -0.5; st.bank = 0.35; st.pitch = -0.02;
    dayT = 0.55;
  } else if (shot === 'atlas') {
    // The atlas: the whole 512×512 vale at once, every landmark named,
    // the gold route drawn across it — scale you can read in one glance.
    quest.stage = 1; st.shards = 3; st.stars = 11; st.level = 4;
    st.x = 150; st.y = 340; st.h = 92; st.angle = -0.62;
    st.showMap = true;
    dayT = 0.3;
  } else if (shot === 'city') {
    quest.stage = 4; st.shards = 9; st.stars = 21; st.level = 7;
    quest.gateOpen = true;
    for (const w of wyverns) w.alive = false;
    st.x = 296; st.y = 198; st.h = 96; st.angle = -0.68; st.bank = 0.3; st.boost = true; st.pitch = -0.02;
    banner('QUEST COMPLETE', 'Gate of Dawn Open');
    dayT = 0.22;
  }
}

// --- update --------------------------------------------------------------------
function update(dt) {
  now += dt;
  whalePhase += dt * 0.045;
  if (!st.paused && st.started) dayT = Math.min(0.85, dayT + dt * 0.0016);
  boltCd = Math.max(0, boltCd - dt);
  hurtCd = Math.max(0, hurtCd - dt);
  st.rollCd = Math.max(0, st.rollCd - dt);
  st.roll = Math.max(0, st.roll - dt * 1.5);
  st.hurt = Math.max(0, st.hurt - dt * 1.4);

  const turnIn = (keys.has('a') || keys.has('arrowleft') ? -1 : 0)
    + (keys.has('d') || keys.has('arrowright') ? 1 : 0) + mouseSteer;
  const climbIn = (keys.has('w') || keys.has('arrowup') ? 1 : 0)
    - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
  const wantBoost = (keys.has('shift') || shot === 'cover' || shot === 'city') && st.stamina > 1;
  st.boost = wantBoost && st.started;
  if (st.boost) st.stamina = Math.max(0, st.stamina - dt * 26);
  else st.stamina = Math.min(100, st.stamina + dt * 15);

  if (!st.paused) {
    const attract = !st.started;
    st.angle += (attract ? Math.sin(now * 0.14) * 0.05 : turnIn * 1.18) * dt;
    st.bank += ((attract ? Math.sin(now * 0.14) * 0.3 : Math.max(-1, Math.min(1, turnIn))) - st.bank) * Math.min(1, dt * 5);
    const targetSpeed = st.boost ? 47 : 27;
    st.speed += (targetSpeed - st.speed) * Math.min(1, dt * 2.2);
    const flapLift = keys.has(' ') ? 15 : 0;
    if (keys.has(' ')) st.flap += dt * 16; else st.flap += dt * (2.2 + st.speed * 0.05);
    st.pitch += ((-climbIn * 0.16) - st.pitch) * Math.min(1, dt * 4);
    if (!shot) { // screenshot staging holds the composed position
      st.x += Math.cos(st.angle) * st.speed * dt;
      st.y += Math.sin(st.angle) * st.speed * dt;
      st.h += (climbIn * 21 + flapLift - (st.boost ? 1.5 : 3.2)) * dt;
    }
    // soft world bounds: turn the wind back toward the vale
    const dc = Math.hypot(st.x - 256, st.y - 256);
    if (dc > 238) {
      const back = Math.atan2(256 - st.y, 256 - st.x);
      let rel = back - st.angle;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      st.angle += rel * dt * 1.6;
      if (!shot) toast('The storm winds turn you back toward the vale.', 2.6);
    }
    st.x = Math.max(8, Math.min(MAP - 8, st.x));
    st.y = Math.max(8, Math.min(MAP - 8, st.y));
    const ground = groundAt(world, st.x, st.y);
    st.h = Math.max(ground + 7, Math.min(196, st.h));
    audio.setWind((st.speed - 20) / 32);

    // wind + boost trail particles
    if (Math.random() < (st.boost ? 0.95 : 0.4)) {
      particles.push({
        x: st.x - Math.cos(st.angle) * 3 + (Math.random() - 0.5) * 7,
        y: st.y - Math.sin(st.angle) * 3 + (Math.random() - 0.5) * 7,
        h: st.h + (Math.random() - 0.5) * 5,
        vx: -Math.cos(st.angle) * 9, vy: -Math.sin(st.angle) * 9, vh: -1,
        life: 0.7, maxLife: 0.7, color: st.boost ? '#8fe8ff' : '#ffe9c9', size: st.boost ? 3.6 : 2.4,
      });
    }
  }

  // particles + bolts
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.h += p.vh * dt; p.vh -= dt * 4;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i];
    b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.h += b.vh * dt;
    burst(b.x, b.y, b.h, 1, '#bffcff', 2, 0.32, 3);
    for (const w of wyverns) {
      if (!w.alive) continue;
      if (Math.hypot(w.x - b.x, w.y - b.y) < 8 && Math.abs(w.h - b.h) < 9) {
        w.hp--; w.flash = 0.35; b.life = 0;
        burst(w.x, w.y, w.h, 22, '#ffb84d', 18, 0.9, 3.6);
        audio.hit(); gainXp(14);
        if (w.hp <= 0) {
          w.alive = false;
          burst(w.x, w.y, w.h, 60, '#ff8a5e', 26, 1.5, 4.4);
          burst(w.x, w.y, w.h, 30, '#ffd166', 15, 1.8, 3.4);
          if (quest.stage === 2) {
            quest.wyvernsDown++;
            toast(`Wyvern driven off!  ${quest.wyvernsDown}/3`);
            if (quest.wyvernsDown >= 3) {
              advanceStage('QUEST COMPLETE', 'Wyvern Trouble — the sky whale awaits');
              audio.whaleSong();
            }
          } else toast('Wyvern driven off!');
          gainXp(45);
        }
      }
    }
    if (b.life <= 0) bolts.splice(i, 1);
  }

  // wyvern AI: circle Willowmere, dive at the ranger when she is near
  for (const w of wyverns) {
    if (!w.alive) continue;
    w.flash = Math.max(0, w.flash - dt);
    w.biteCd = Math.max(0, w.biteCd - dt);
    const distP = Math.hypot(st.x - w.x, st.y - w.y);
    if (!shot && st.started && distP < 95) {
      // ember breath: a cone of fire when the ranger closes in
      if (distP < 46 && Math.abs(st.h - w.h) < 16 && Math.random() < 0.75) {
        const ba = Math.atan2(st.y - w.y, st.x - w.x);
        particles.push({
          x: w.x + Math.cos(ba) * 5, y: w.y + Math.sin(ba) * 5, h: w.h,
          vx: Math.cos(ba) * 42 + (Math.random() - 0.5) * 9,
          vy: Math.sin(ba) * 42 + (Math.random() - 0.5) * 9,
          vh: (st.h - w.h) * 1.2 + (Math.random() - 0.5) * 6,
          life: 0.65, maxLife: 0.65,
          color: Math.random() < 0.4 ? '#ffd166' : '#ff8a5e', size: 4.2,
        });
        if (distP < 24 && hurtCd <= 0 && st.roll <= 0) {
          hurtCd = 0.9; st.hp -= 6; st.hurt = 0.6; audio.hurt();
          toast('Ember breath! Barrel-roll (R) through the fire.');
          if (st.hp <= 0) {
            st.hp = st.hpMax; st.x = 112; st.y = 366; st.h = 80; st.angle = -0.6;
            banner('THE VALE CATCHES YOU', 'You wake above Emberfall');
          }
        }
      }
      const a = Math.atan2(st.y - w.y, st.x - w.x);
      const sp = distP > 17 ? 23 : 11;
      w.x += Math.cos(a) * sp * dt; w.y += Math.sin(a) * sp * dt;
      w.h += Math.max(-14, Math.min(14, (st.h - w.h) * 1.4)) * dt;
      if (distP < 11 && Math.abs(st.h - w.h) < 9 && w.biteCd <= 0 && hurtCd <= 0) {
        w.biteCd = 1.6; hurtCd = 0.8;
        st.hp -= 11; st.hurt = 0.75;
        burst(st.x, st.y, st.h, 20, '#ff6a5e', 14, 0.8, 3.4);
        audio.hurt();
        toast('Wyvern bite! Bolt it with F or click.');
        if (st.hp <= 0) {
          st.hp = st.hpMax; st.x = 112; st.y = 366; st.h = 80; st.angle = -0.6;
          banner('THE VALE CATCHES YOU', 'You wake above Emberfall');
        }
      }
    } else if (!shot) {
      w.phase += dt * 0.32;
      w.x = 262 + Math.cos(w.phase) * 36;
      w.y = 300 + Math.sin(w.phase) * 36;
      w.h = 96 + Math.sin(now * 0.9 + w.phase * 3) * 6;
    }
  }

  if (!st.started || st.paused) return;

  // --- quest logic
  const dist3 = (o) => Math.hypot(o.x - st.x, o.y - st.y) + Math.abs(o.h - st.h) * 0.8;
  if (quest.stage === 0) {
    for (const r of quest.rings) {
      if (!r.done && dist3(r) < 13) {
        r.done = true;
        burst(r.x, r.y, r.h, 34, '#ffd166', 17, 1.1, 3.6);
        audio.ring(); gainXp(18);
        const done = quest.rings.filter((q) => q.done).length;
        toast(`Dawn ring ${done}/5 — the vale wakes!`);
        if (done >= 5) advanceStage('QUEST COMPLETE', 'Awaken — now hunt the Sky Shards');
      }
    }
  } else if (quest.stage === 1) {
    for (const s of quest.shards) {
      if (!s.got && dist3(s) < 12) {
        s.got = true; st.shards++;
        burst(s.x, s.y, s.h, 44, '#7fe7ff', 19, 1.3, 3.8);
        audio.chime(); gainXp(30);
        toast(`Sky Shard gathered at ${s.where}!  ${st.shards}/8`);
        if (st.shards >= 8) advanceStage('QUEST COMPLETE', 'Shard Hunt — wyverns over Willowmere!');
      }
    }
  } else if (quest.stage === 3) {
    const wp = whalePos();
    if (Math.hypot(wp.x - st.x, wp.y - st.y) < 34 && Math.abs(wp.h + 14 - st.h) < 26) {
      quest.heartShard = true; st.shards = 9;
      burst(wp.x, wp.y, wp.h + 16, 70, '#a5efff', 22, 1.7, 4);
      audio.whaleSong(); audio.chime();
      advanceStage('HEART SHARD', 'The sky whale trusts you — to Aurelith!');
    }
  } else if (quest.stage === 4) {
    const gate = PLACES.find((p) => p.id === 'gate');
    if (Math.hypot(gate.x - st.x, gate.y - st.y) < 30) {
      quest.gateOpen = true; quest.finished = true;
      st.finishedAt = now;
      burst(gate.x, gate.y, 110, 130, '#bffcff', 30, 2.4, 4.6);
      burst(gate.x, gate.y, 110, 80, '#ffd166', 22, 2.8, 3.8);
      advanceStage('THE GATE OF DAWN IS OPEN', 'Skyfall Vale is saved, ranger');
      const mins = Math.floor((now - st.startTime) / 60);
      const secs = Math.floor((now - st.startTime) % 60);
      toast(`Finished in ${mins}:${String(secs).padStart(2, '0')} · ★ ${st.stars}/30 · Level ${st.level}. Free flight continues!`, 9);
    }
  }
  for (const s of stars) {
    if (!s.got && dist3(s) < 10) {
      s.got = true; st.stars++;
      burst(s.x, s.y, s.h, 26, '#ffd166', 14, 1, 3.4);
      audio.chime(); gainXp(12);
      toast(`Fallen star found!  ★ ${st.stars}/30`);
    }
  }

  // prompt + place name + marker
  const village = PLACES.find((p) => p.kind === 'village' && Math.hypot(p.x - st.x, p.y - st.y) < 30);
  st.prompt = village ? `E — Talk in ${village.name} (heals)` : null;
  let nearest = null, nd = 1e9;
  for (const p of PLACES) {
    const d = Math.hypot(p.x - st.x, p.y - st.y);
    if (d < nd) { nd = d; nearest = p; }
  }
  st.placeName = nd < 64 ? nearest.name : 'Skyfall Vale';
  // boss bar tracks the nearest living wyvern in striking range
  let bossW = null, bossD = 115;
  for (const w of wyverns) {
    if (!w.alive) continue;
    const d = Math.hypot(w.x - st.x, w.y - st.y);
    if (d < bossD) { bossD = d; bossW = w; }
  }
  st.boss = bossW ? { name: 'EMBER WYVERN', frac: Math.max(0, bossW.hp / 3) } : null;
  const view = questView(quest);
  st.quest = view;
  st.marker = view.marker;
  if (quest.stage === 3) {
    const wp = whalePos();
    st.marker = { x: wp.x, y: wp.y, h: wp.h + 16 };
  }
  statusEl.textContent = `${view.title}: ${view.objective}`;
}

// --- draw ----------------------------------------------------------------------
function draw() {
  const cam = { x: st.x, y: st.y, h: st.h, angle: st.angle, pitch: st.pitch };
  drawSky(ctx, W, H, cam, dayT, now);
  drawTerrain(terrainBuf, world, cam, now, dayT);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(terrainBuf.canvas, 0, 0, W, H);
  ctx.imageSmoothingEnabled = true;

  // gather billboards, draw far → near
  const items = [];
  const add = (wx, wy, wh, draw) => {
    const p = project(cam, wx, wy, wh, W, H);
    if (p && p.x > -W * 0.45 && p.x < W * 1.45 && p.depth < 360 && p.depth > 11) items.push({ p, draw });
  };
  for (const pr of props) {
    if (Math.hypot(pr.x - st.x, pr.y - st.y) > 215) continue;
    add(pr.x, pr.y, pr.h, (p) => {
      if (pr.kind === 'pine') S.drawPine(ctx, p.x, p.y, p.scale * 0.143 * pr.s, pr.lean);
      else if (pr.kind === 'oak') S.drawOak(ctx, p.x, p.y, p.scale * 0.145 * pr.s, pr.lean);
      else if (pr.kind === 'rock') S.drawRock(ctx, p.x, p.y, p.scale * 0.158 * pr.s);
      else S.drawHouse(ctx, p.x, p.y, p.scale * 0.204 * pr.s, pr.roof, now, dayT > 0.3);
    });
  }
  for (const isle of ISLES) {
    add(isle.x, isle.y, isle.h, (p) => S.drawIsle(ctx, p.x, p.y, p.scale * (isle.r * 2 / 148), now, isle.x));
  }
  const byId = Object.fromEntries(PLACES.map((p) => [p.id, p]));
  add(byId.windmill.x, byId.windmill.y, groundAt(world, byId.windmill.x, byId.windmill.y),
    (p) => S.drawWindmill(ctx, p.x, p.y, p.scale * 0.245, now));
  add(byId.eldertree.x, byId.eldertree.y, groundAt(world, byId.eldertree.x, byId.eldertree.y),
    (p) => S.drawElderTree(ctx, p.x, p.y, p.scale * 0.15, now));
  add(byId.crystal.x, byId.crystal.y, groundAt(world, byId.crystal.x, byId.crystal.y),
    (p) => S.drawCrystalCity(ctx, p.x, p.y, p.scale * 0.31, now, quest.gateOpen));
  add(byId.gate.x, byId.gate.y, groundAt(world, byId.gate.x, byId.gate.y),
    (p) => S.drawGate(ctx, p.x, p.y, p.scale * 0.30, now, quest.gateOpen));
  if (quest.stage === 0) {
    for (const r of quest.rings) if (!r.done) add(r.x, r.y, r.h, (p) => S.drawRing(ctx, p.x, p.y, p.scale * 0.13, now, false));
  }
  if (quest.stage >= 1) {
    for (const s of quest.shards) {
      if (!s.got) add(s.x, s.y, s.h, (p) => S.drawShard(ctx, p.x, p.y, p.scale * 0.115, now));
    }
  }
  for (const s of stars) {
    if (!s.got && Math.hypot(s.x - st.x, s.y - st.y) < 170) {
      add(s.x, s.y, s.h, (p) => S.drawStar(ctx, p.x, p.y, p.scale * 0.105, now));
    }
  }
  const wp = whalePos();
  add(wp.x, wp.y, wp.h, (p) => S.drawSkyWhale(ctx, p.x, p.y, p.scale * 0.21, now, wp.dir, quest.stage === 3));
  for (const w of wyverns) {
    if (w.alive) add(w.x, w.y, w.h, (p) => S.drawWyvern(ctx, p.x, p.y, p.scale * 0.105, now + w.phase, w.flash, w.hp / 3));
  }
  // quest marker beacon in the world: a pillar of gold light
  if (st.marker && st.started) {
    add(st.marker.x, st.marker.y, st.marker.h || 80, (p) => {
      const g = ctx.createLinearGradient(0, p.y - H * 0.5, 0, p.y);
      g.addColorStop(0, 'rgba(255,209,102,0)');
      g.addColorStop(1, 'rgba(255,209,102,0.5)');
      ctx.fillStyle = g;
      const bw = Math.max(3, p.scale * 0.55);
      ctx.fillRect(p.x - bw / 2, p.y - H * 0.5, bw, H * 0.5);
      ctx.save(); ctx.translate(p.x, p.y - 26 - Math.sin(now * 4) * 5); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffd166';
      const ms = Math.max(9, p.scale * 1.5);
      ctx.fillRect(-ms / 2, -ms / 2, ms, ms); ctx.restore();
    });
  }
  items.sort((a, b) => b.p.depth - a.p.depth);
  for (const it of items) it.draw(it.p);

  // particles + bolts
  for (const p of particles) {
    const pr = project(cam, p.x, p.y, p.h, W, H);
    if (!pr) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, Math.max(1.2, p.size * pr.scale * 0.16), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const b of bolts) {
    const pr = project(cam, b.x, b.y, b.h, W, H);
    if (!pr) continue;
    const g = ctx.createRadialGradient(pr.x, pr.y, 0, pr.x, pr.y, 26);
    g.addColorStop(0, 'rgba(220,255,255,0.95)'); g.addColorStop(1, 'rgba(110,220,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, 26, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(pr.x, pr.y, 5, 0, 7); ctx.fill();
  }

  // speed lines while boosting
  if (st.boost && st.started) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + Math.sin(now * 3 + i) * 0.1;
      const r0 = H * (0.3 + ((i * 37 + Math.floor(now * 26)) % 10) / 26);
      const r1 = r0 + H * 0.09;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(a) * r0 * 1.5, H * 0.54 + Math.sin(a) * r0);
      ctx.lineTo(W / 2 + Math.cos(a) * r1 * 1.5, H * 0.54 + Math.sin(a) * r1);
      ctx.stroke();
    }
  }

  // foreground depth framing: near pine silhouettes and drifting rock
  // shards sweep past the frame edges, so the vale reads as a place you
  // fly THROUGH, not a backdrop. Deterministic from heading + time.
  {
    const u = H / 720;
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const span = W + 520;
      const fx = (((i * 389 - cam.angle * 640 - now * (46 + i * 9)) % span) + span) % span - 260;
      const side = i % 2 ? 1 : -1;
      const fy = H * (0.9 + (i % 3) * 0.05);
      ctx.globalAlpha = 0.5 + (i % 3) * 0.16;
      S.drawPine(ctx, side > 0 ? fx : W - fx, fy, (2.6 + (i % 3) * 0.9) * u, side * 0.06);
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 6; i++) {
      const span = W + 420;
      const fx = (((i * 457 - cam.angle * 520 - now * (30 + i * 7)) % span) + span) % span - 210;
      const fy = H * (0.16 + (i % 4) * 0.13) + Math.sin(now * 0.9 + i * 2.2) * 9 * u;
      const fs = (15 + (i % 3) * 10) * u;
      ctx.fillStyle = 'rgba(52,36,84,0.45)';
      ctx.beginPath();
      ctx.moveTo(fx - fs, fy); ctx.lineTo(fx - fs * 0.2, fy - fs * 0.55);
      ctx.lineTo(fx + fs * 0.8, fy - fs * 0.2); ctx.lineTo(fx + fs * 0.25, fy + fs * 0.9);
      ctx.lineTo(fx - fs * 0.35, fy + fs * 0.45); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,180,110,0.5)';
      ctx.beginPath();
      ctx.moveTo(fx - fs, fy); ctx.lineTo(fx - fs * 0.2, fy - fs * 0.55);
      ctx.lineTo(fx + fs * 0.8, fy - fs * 0.2); ctx.lineTo(fx, fy); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // boost trail: twin ribbons of storm light streaming off the glider
  if (st.boost && st.started) {
    const u = H / 720;
    ctx.save();
    ctx.lineCap = 'round';
    for (const [off, color, width] of [[-118, 'rgba(110,225,255,0.75)', 9], [118, 'rgba(255,190,90,0.75)', 9], [-64, 'rgba(255,255,255,0.85)', 4], [64, 'rgba(255,255,255,0.85)', 4]]) {
      ctx.strokeStyle = color; ctx.lineWidth = width * u;
      ctx.beginPath();
      ctx.moveTo(W / 2 + off * u, H * 0.79);
      ctx.quadraticCurveTo(
        W / 2 + off * 1.7 * u, H * 0.9,
        W / 2 + off * 2.5 * u + Math.sin(now * 9 + off) * 16 * u, H * 1.04);
      ctx.stroke();
    }
    ctx.restore();
  }

  // the hero, large in the lower third; a barrel roll spins the whole rig
  const heroScale = (H / 720) * 1.95;
  const bobY = Math.sin(now * 2.1) * 5 * (H / 720);
  ctx.save();
  ctx.translate(W / 2, H * 0.76 + bobY);
  if (st.roll > 0) ctx.rotate((1 - st.roll) * Math.PI * 2);
  S.drawRanger(ctx, 0, 0, heroScale, st.bank, st.flap, now, st.boost);
  ctx.restore();
  // soft shadow blob far below on the ground
  const ground = groundAt(world, st.x, st.y);
  const sh = project(cam, st.x + Math.cos(st.angle) * 9, st.y + Math.sin(st.angle) * 9, ground, W, H);
  if (sh && st.h - ground < 90) {
    ctx.fillStyle = `rgba(24,16,44,${Math.max(0, 0.34 - (st.h - ground) * 0.003)})`;
    ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 46 * (H / 720), 13 * (H / 720), 0, 0, 7); ctx.fill();
  }

  // cinematic grade: warm center, deep violet edges
  {
    const g = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.34, W / 2, H * 0.52, H * 0.92);
    g.addColorStop(0, 'rgba(255,190,110,0.05)');
    g.addColorStop(0.72, 'rgba(30,14,60,0)');
    g.addColorStop(1, 'rgba(22,10,48,0.34)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  if (st.started) drawHUD(ctx, W, H, st, minimap, now);
  else drawTitle(ctx, W, H, now);
  if (st.showMap) drawBigMap(ctx, W, H, st, minimap, now);
  if (st.showHelp) drawHelp(ctx, W, H);
  if (st.paused) {
    ctx.fillStyle = 'rgba(14,9,32,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff7e6'; ctx.textAlign = 'center';
    ctx.font = `900 ${46 * (H / 720)}px "Trebuchet MS", sans-serif`;
    ctx.fillText('PAUSED — P to fly on', W / 2, H / 2);
  }
}

let last = performance.now();
function frame(tms) {
  const dt = Math.min(0.05, (tms - last) / 1000);
  last = tms;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
