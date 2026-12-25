// SKYFALL VALE — HUD: health/stamina/XP bars, compass strip with quest and
// landmark markers, circular minimap rendered from the real heightmap,
// quest tracker, shard counter, toasts, big map and help overlays.

import { MAP, WATER, PLACES } from './world.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function makeMinimap(world) {
  const c = document.createElement('canvas');
  c.width = MAP; c.height = MAP;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(MAP, MAP);
  for (let i = 0; i < MAP * MAP; i++) {
    img.data[i * 4] = world.color[i * 3];
    img.data[i * 4 + 1] = world.color[i * 3 + 1];
    img.data[i * 4 + 2] = world.color[i * 3 + 2];
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = 'rgba(24,16,44,0.62)';
  ctx.strokeStyle = 'rgba(255,217,138,0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}
function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(10,6,24,0.75)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 2) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x + 2, y + 2, fw, h - 4, (h - 4) / 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.roundRect(x + 2, y + 2, fw, (h - 4) / 2, (h - 4) / 2); ctx.fill();
  }
  ctx.fillStyle = '#fff7e6';
  ctx.font = `700 ${h + 1}px ${FONT}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w + 9, y + h / 2 + 1);
}

export function drawHUD(ctx, W, H, st, minimap, t) {
  const u = Math.min(W, H) / 720; // ui unit
  ctx.save();
  // --- top-left: portrait + bars
  panel(ctx, 16 * u, 14 * u, 308 * u, 96 * u, 14 * u);
  // portrait medallion: hood + cloak
  ctx.save();
  ctx.beginPath(); ctx.arc(58 * u, 62 * u, 34 * u, 0, 7); ctx.clip();
  const pg = ctx.createLinearGradient(0, 28 * u, 0, 96 * u);
  pg.addColorStop(0, '#f2995c'); pg.addColorStop(1, '#7a3f7d');
  ctx.fillStyle = pg; ctx.fillRect(24 * u, 28 * u, 68 * u, 68 * u);
  ctx.fillStyle = '#c62f3b';
  ctx.beginPath(); ctx.moveTo(34 * u, 96 * u); ctx.quadraticCurveTo(58 * u, 52 * u, 82 * u, 96 * u); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(58 * u, 58 * u, 15 * u, 0, 7); ctx.fill();
  ctx.fillStyle = '#c62f3b';
  ctx.beginPath(); ctx.arc(58 * u, 52 * u, 17 * u, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(42 * u, 70 * u, 32 * u, 7 * u);
  ctx.restore();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.6 * u;
  ctx.beginPath(); ctx.arc(58 * u, 62 * u, 34 * u, 0, 7); ctx.stroke();
  ctx.fillStyle = '#2e6f8e';
  ctx.beginPath(); ctx.arc(88 * u, 92 * u, 13 * u, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2 * u; ctx.stroke();
  ctx.fillStyle = '#fff7e6'; ctx.font = `800 ${15 * u}px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(st.level), 88 * u, 93 * u);
  bar(ctx, 104 * u, 30 * u, 168 * u, 15 * u, st.hp / st.hpMax, '#e04452', 'HP');
  bar(ctx, 104 * u, 54 * u, 168 * u, 13 * u, st.stamina / 100, '#57c46a', 'ST');
  bar(ctx, 104 * u, 76 * u, 168 * u, 11 * u, st.xp / st.xpNext, '#ffb84d', 'XP');

  // --- top-center: compass strip
  const cw = 430 * u, cx = W / 2 - cw / 2, cy = 14 * u;
  panel(ctx, cx, cy, cw, 40 * u, 20 * u);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx + 6 * u, cy + 4 * u, cw - 12 * u, 32 * u, 16 * u); ctx.clip();
  const dirs = [[0, 'E'], [Math.PI / 2, 'S'], [Math.PI, 'W'], [-Math.PI / 2, 'N']];
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let k = -8; k <= 8; k++) {
    const a = k * Math.PI / 8;
    let rel = a - st.angle;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.15) continue;
    const px = W / 2 + rel * 190 * u;
    ctx.fillStyle = 'rgba(255,247,230,0.75)';
    ctx.fillRect(px - 1, cy + (k % 2 ? 22 : 17) * u, 2, (k % 2 ? 8 : 13) * u);
  }
  for (const [a, label] of dirs) {
    let rel = a - st.angle;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.1) continue;
    ctx.fillStyle = label === 'N' ? '#ff8a7a' : '#fff7e6';
    ctx.font = `800 ${19 * u}px ${FONT}`;
    ctx.fillText(label, W / 2 + rel * 190 * u, cy + 15 * u);
  }
  // quest marker on compass
  if (st.marker) {
    let rel = Math.atan2(st.marker.y - st.y, st.marker.x - st.x) - st.angle;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const px = W / 2 + Math.max(-1.08, Math.min(1.08, rel)) * 190 * u;
    ctx.fillStyle = '#ffd166';
    ctx.save(); ctx.translate(px, cy + 20 * u); ctx.rotate(Math.PI / 4);
    const ms = (7 + Math.sin(t * 5) * 1.6) * u;
    ctx.fillRect(-ms / 2, -ms / 2, ms, ms); ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 7 * u, cy + 2 * u); ctx.lineTo(W / 2 + 7 * u, cy + 2 * u); ctx.lineTo(W / 2, cy + 12 * u);
  ctx.fill();

  // --- top-right: circular minimap
  const mr = 86 * u, mx = W - mr - 18 * u, my = mr + 16 * u;
  ctx.save();
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.clip();
  const view = 190; // world units across the minimap
  ctx.drawImage(minimap,
    st.x - view / 2, st.y - view / 2, view, view,
    mx - mr, my - mr, mr * 2, mr * 2);
  ctx.fillStyle = 'rgba(30,18,60,0.18)';
  ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  const toMap = (wx, wy) => [mx + (wx - st.x) / view * mr * 2, my + (wy - st.y) / view * mr * 2];
  for (const p of PLACES) {
    const [px, py] = toMap(p.x, p.y);
    if (Math.hypot(px - mx, py - my) > mr - 8 * u) continue;
    ctx.fillStyle = p.kind === 'city' ? '#7fe7ff' : '#ffe9b0';
    ctx.beginPath(); ctx.arc(px, py, (p.kind === 'city' ? 5 : 3.6) * u, 0, 7); ctx.fill();
  }
  if (st.marker) {
    const [px, py] = toMap(st.marker.x, st.marker.y);
    const d = Math.hypot(px - mx, py - my), max = mr - 13 * u;
    const qx = d > max ? mx + (px - mx) / d * max : px;
    const qy = d > max ? my + (py - my) / d * max : py;
    ctx.fillStyle = '#ffd166';
    ctx.save(); ctx.translate(qx, qy); ctx.rotate(Math.PI / 4);
    const ms = (10 + Math.sin(t * 5) * 2) * u;
    ctx.fillRect(-ms / 2, -ms / 2, ms, ms); ctx.restore();
  }
  // route line to the marker: the route across the world, always visible
  if (st.marker) {
    const [px, py] = toMap(st.marker.x, st.marker.y);
    ctx.strokeStyle = 'rgba(255,209,102,0.85)';
    ctx.lineWidth = 2.6 * u; ctx.setLineDash([7 * u, 6 * u]);
    ctx.lineDashOffset = -t * 26 * u;
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(px, py); ctx.stroke();
    ctx.setLineDash([]);
  }
  // player arrow
  ctx.save(); ctx.translate(mx, my); ctx.rotate(st.angle + Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#c62f3b'; ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.moveTo(0, -11 * u); ctx.lineTo(7 * u, 8 * u); ctx.lineTo(0, 3.4 * u); ctx.lineTo(-7 * u, 8 * u);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3 * u;
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(24,16,44,0.8)'; ctx.lineWidth = 1.6 * u;
  ctx.beginPath(); ctx.arc(mx, my, mr + 3.4 * u, 0, 7); ctx.stroke();
  ctx.fillStyle = '#fff7e6'; ctx.font = `700 ${14 * u}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(st.placeName || 'Skyfall Vale', mx, my + mr + 20 * u);

  // --- left: quest tracker
  if (st.quest) {
    const qy = 128 * u;
    panel(ctx, 16 * u, qy, 348 * u, 84 * u, 12 * u);
    ctx.fillStyle = '#ffd166'; ctx.font = `800 ${13 * u}px ${FONT}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('◆ QUEST', 32 * u, qy + 24 * u);
    ctx.fillStyle = '#fff7e6'; ctx.font = `800 ${20 * u}px ${FONT}`;
    ctx.fillText(st.quest.title, 32 * u, qy + 50 * u);
    ctx.fillStyle = 'rgba(255,247,230,0.88)'; ctx.font = `600 ${15 * u}px ${FONT}`;
    ctx.fillText(st.quest.objective, 32 * u, qy + 73 * u);
  }

  // --- bottom-right: counters
  panel(ctx, W - 252 * u, H - 64 * u, 236 * u, 48 * u, 12 * u);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = '#7fe7ff'; ctx.font = `800 ${21 * u}px ${FONT}`;
  ctx.fillText(`◆ ${st.shards}/9`, W - 232 * u, H - 39 * u);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`★ ${st.stars}/30`, W - 138 * u, H - 39 * u);

  // --- bottom-left: controls hint
  ctx.fillStyle = 'rgba(255,247,230,0.85)';
  ctx.font = `600 ${14.5 * u}px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText('WASD fly · SHIFT boost · R barrel roll · F bolt · E talk · M map · H help', 18 * u, H - 22 * u);

  // --- boss bar: the nearest ember wyvern, named and metered
  if (st.boss) {
    const bw = 400 * u, bx = W / 2 - bw / 2, by = 68 * u;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb84d'; ctx.font = `900 ${16 * u}px ${FONT}`;
    ctx.shadowColor = 'rgba(20,8,40,0.9)'; ctx.shadowBlur = 8 * u;
    ctx.fillText(`◆ ${st.boss.name} ◆`, W / 2, by - 8 * u);
    ctx.shadowBlur = 0;
    panel(ctx, bx, by, bw, 17 * u, 8 * u);
    const fw = Math.max(0, Math.min(1, st.boss.frac)) * (bw - 6 * u);
    if (fw > 3) {
      const bg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      bg.addColorStop(0, '#ff8a5e'); bg.addColorStop(1, '#e04452');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.roundRect(bx + 3 * u, by + 3 * u, fw, 11 * u, 5 * u); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.roundRect(bx + 3 * u, by + 3 * u, fw, 5 * u, 3 * u); ctx.fill();
    }
  }

  // --- center prompt + toast + banner
  if (st.prompt) {
    ctx.font = `800 ${19 * u}px ${FONT}`;
    const tw = ctx.measureText(st.prompt).width;
    panel(ctx, W / 2 - tw / 2 - 18 * u, H - 118 * u, tw + 36 * u, 40 * u, 20 * u);
    ctx.fillStyle = '#fff7e6'; ctx.textAlign = 'center';
    ctx.fillText(st.prompt, W / 2, H - 97 * u);
  }
  if (st.toast && t < st.toast.until) {
    ctx.font = `700 ${18 * u}px ${FONT}`;
    const tw = Math.min(W * 0.8, ctx.measureText(st.toast.text).width);
    panel(ctx, W / 2 - tw / 2 - 20 * u, H - 176 * u, tw + 40 * u, 42 * u, 12 * u);
    ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'center';
    ctx.fillText(st.toast.text, W / 2, H - 154 * u);
  }
  if (st.banner && t < st.banner.until) {
    // poster banner: outlined display type that survives a 160px thumbnail
    const a = Math.min(1, (st.banner.until - t) / 0.8);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166'; ctx.font = `800 ${18 * u}px ${FONT}`;
    ctx.shadowColor = 'rgba(20,8,40,0.9)'; ctx.shadowBlur = 10 * u;
    ctx.fillText(st.banner.kicker, W / 2, H * 0.155);
    ctx.font = `900 ${62 * u}px ${FONT}`;
    ctx.lineWidth = 9 * u; ctx.strokeStyle = 'rgba(38,16,72,0.92)';
    ctx.lineJoin = 'round';
    ctx.strokeText(st.banner.title, W / 2, H * 0.155 + 62 * u);
    const tg = ctx.createLinearGradient(0, H * 0.155, 0, H * 0.155 + 66 * u);
    tg.addColorStop(0, '#fffdf4'); tg.addColorStop(0.62, '#ffe9b0'); tg.addColorStop(1, '#ffb84d');
    ctx.fillStyle = tg;
    ctx.shadowColor = 'rgba(20,8,40,0.8)'; ctx.shadowBlur = 16 * u;
    ctx.fillText(st.banner.title, W / 2, H * 0.155 + 62 * u);
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
  // damage vignette
  if (st.hurt > 0) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.78);
    g.addColorStop(0, 'rgba(200,30,40,0)');
    g.addColorStop(1, `rgba(200,30,40,${Math.min(0.55, st.hurt)})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

export function drawBigMap(ctx, W, H, st, minimap, t) {
  ctx.fillStyle = 'rgba(14,9,32,0.78)'; ctx.fillRect(0, 0, W, H);
  const size = Math.min(W, H) * 0.86;
  const x = (W - size) / 2, y = (H - size) / 2;
  const u = Math.min(W, H) / 720;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, size, size, 18 * u); ctx.clip();
  ctx.drawImage(minimap, x, y, size, size);
  ctx.fillStyle = 'rgba(255,170,90,0.12)'; ctx.fillRect(x, y, size, size);
  const toMap = (wx, wy) => [x + wx / MAP * size, y + wy / MAP * size];
  if (st.marker) {
    const [px, py] = toMap(st.marker.x, st.marker.y);
    const [ax, ay] = toMap(st.x, st.y);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3 * u; ctx.setLineDash([9 * u, 7 * u]);
    ctx.lineDashOffset = -t * 30 * u;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(px, py); ctx.stroke();
    ctx.setLineDash([]);
    ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(-8 * u, -8 * u, 16 * u, 16 * u); ctx.restore();
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const p of PLACES) {
    const [px, py] = toMap(p.x, p.y);
    ctx.fillStyle = p.kind === 'city' ? '#7fe7ff' : '#ffe9b0';
    ctx.beginPath(); ctx.arc(px, py, 5.5 * u, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,12,40,0.85)'; ctx.lineWidth = 1.8 * u; ctx.stroke();
    ctx.fillStyle = '#fff7e6'; ctx.font = `800 ${16 * u}px ${FONT}`;
    ctx.shadowColor = 'rgba(10,5,26,0.9)'; ctx.shadowBlur = 6 * u;
    ctx.fillText(p.name, px, py - 17 * u);
    ctx.shadowBlur = 0;
  }
  const [ax, ay] = toMap(st.x, st.y);
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(st.angle + Math.PI / 2);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c62f3b'; ctx.lineWidth = 2.4 * u;
  ctx.beginPath();
  ctx.moveTo(0, -15 * u); ctx.lineTo(10 * u, 11 * u); ctx.lineTo(0, 5 * u); ctx.lineTo(-10 * u, 11 * u);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3 * u;
  ctx.beginPath(); ctx.roundRect(x, y, size, size, 18 * u); ctx.stroke();
  ctx.fillStyle = '#fff7e6'; ctx.font = `900 ${30 * u}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('SKYFALL VALE — THE ATLAS', W / 2, y - 16 * u);
  ctx.font = `600 ${15 * u}px ${FONT}`; ctx.fillStyle = 'rgba(255,247,230,0.85)';
  ctx.fillText('512×512 voxel vale · 8 named landmarks · 3 villages · 5 quests · 30 fallen stars — M or ESC to close', W / 2, y + size + 26 * u);
}

export function drawHelp(ctx, W, H) {
  const u = Math.min(W, H) / 720;
  ctx.fillStyle = 'rgba(14,9,32,0.72)'; ctx.fillRect(0, 0, W, H);
  const w = 560 * u, h = 430 * u, x = (W - w) / 2, y = (H - h) / 2;
  panel(ctx, x, y, w, h, 18 * u);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = `900 ${34 * u}px ${FONT}`;
  ctx.fillText('SKYFALL VALE', W / 2, y + 56 * u);
  ctx.fillStyle = '#fff7e6'; ctx.font = `600 ${17 * u}px ${FONT}`;
  const lines = [
    'You are the red-cloaked ranger of Emberfall.',
    'Ride the storm glider, follow the gold route,',
    'gather the Sky Shards and open the Gate of Dawn.',
    '',
    'W / S or ↑ ↓ — climb and dive      A / D or ← → — bank and turn',
    'SHIFT — boost (stamina)            SPACE — flap for lift',
    'F or CLICK — light bolt            R — barrel roll (invulnerable)',
    'E — talk / collect in villages',
    'Drag mouse — steer                 M — map    H — help    P — pause',
    '',
    'Quest chain: Awaken → Shard Hunt → Wyvern Trouble',
    '→ The Sky Whale → Gate of Dawn. 30 stars hide in the vale.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, y + (100 + i * 29) * u));
}

export function drawTitle(ctx, W, H, t) {
  const u = Math.min(W, H) / 720;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,217,138,0.95)';
  ctx.font = `800 ${19 * u}px ${FONT}`;
  ctx.fillText('✦  8 LANDMARKS · 5 QUESTS · 30 FALLEN STARS  ✦', W / 2, H * 0.14);
  ctx.fillStyle = '#fff7e6';
  ctx.font = `900 ${84 * u}px ${FONT}`;
  ctx.shadowColor = 'rgba(30,10,60,0.85)'; ctx.shadowBlur = 22 * u;
  ctx.fillText('SKYFALL VALE', W / 2, H * 0.14 + 78 * u);
  ctx.shadowBlur = 0;
  ctx.font = `700 ${21 * u}px ${FONT}`;
  ctx.fillStyle = 'rgba(255,240,214,0.95)';
  ctx.fillText('Cross the vale on storm wings — villages, wyverns, a sky whale, and the Gate of Dawn', W / 2, H * 0.14 + 118 * u);
  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd166'; ctx.font = `900 ${26 * u}px ${FONT}`;
  ctx.fillText('PRESS ANY KEY OR CLICK TO FLY', W / 2, H * 0.86);
  ctx.restore();
}
