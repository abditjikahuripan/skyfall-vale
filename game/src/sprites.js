// SKYFALL VALE — every creature and landmark is drawn procedurally with
// canvas vector shapes: the red-cloaked ranger and her storm glider, the
// mountain-sized sky whale, wyverns, villages, the crystal city of Aurelith,
// floating isles with waterfalls, and the Gate of Dawn. No image assets.

function poly(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}
function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}

// The hero, seen from behind-below: storm glider wings, billowing red cloak,
// scarf streaming in the wind. bank = -1..1 roll, flap = wing phase.
export function drawRanger(ctx, x, y, s, bank, flap, t, boost) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(bank * 0.42); ctx.scale(s, s);
  const wing = Math.sin(flap) * 13;
  glow(ctx, 0, 6, 86, boost ? 'rgba(120,220,255,0.30)' : 'rgba(255,170,90,0.20)');
  // glider wings: layered storm-feather sails
  for (const dir of [-1, 1]) {
    poly(ctx, [[0, -6], [dir * 118, -34 - wing], [dir * 132, -12 - wing], [dir * 62, 14], [0, 10]],
      dir < 0 ? '#2e6f8e' : '#3a86a8');
    poly(ctx, [[0, -2], [dir * 96, -26 - wing], [dir * 104, -8 - wing], [dir * 48, 12], [0, 8]],
      dir < 0 ? '#46a3c4' : '#5bb8d4');
    poly(ctx, [[dir * 104, -8 - wing], [dir * 132, -12 - wing], [dir * 118, 6 - wing]], '#ffd166');
    ctx.strokeStyle = 'rgba(10,40,60,0.55)'; ctx.lineWidth = 2.4;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(dir * i * 20, 2 - i);
      ctx.lineTo(dir * (i * 26 + 18), -16 - wing - i * 2);
      ctx.stroke();
    }
    // wing-tip lantern
    glow(ctx, dir * 126, -14 - wing, 17, 'rgba(255,205,110,0.85)');
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(dir * 126, -14 - wing, 4.2, 0, 7); ctx.fill();
  }
  // tail fin
  poly(ctx, [[-7, 22], [7, 22], [16, 52], [0, 44], [-16, 52]], '#2e6f8e');
  poly(ctx, [[-4, 26], [4, 26], [9, 46], [0, 40], [-9, 46]], '#ffd166');
  // billowing red cloak, the hero silhouette
  const billow = Math.sin(t * 7) * 5;
  poly(ctx, [[-15, -14], [15, -14], [24 + billow, 34], [9, 58 + billow], [-3, 46], [-16, 60 - billow], [-25 - billow, 30]], '#c62f3b');
  poly(ctx, [[-15, -14], [2, -16], [4, 44], [-8, 56 - billow], [-20 - billow, 26]], '#e04452');
  poly(ctx, [[-15, -14], [15, -14], [17, 2], [-17, 2]], '#8e1f2a');
  // gold cloak trim + a fallen-star clasp, the ranger's mark
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-24 - billow, 31); ctx.lineTo(-15, 58 - billow); ctx.lineTo(-3, 45);
  ctx.lineTo(9, 57 + billow); ctx.lineTo(23 + billow, 33);
  ctx.stroke();
  glow(ctx, 0, -8, 20, 'rgba(255,209,102,0.8)');
  ctx.fillStyle = '#ffd166';
  ctx.save(); ctx.translate(0, -8); ctx.rotate(t * 1.2);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, r = i % 2 ? 3.4 : 8;
    i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
  // body, hood, head, scarf
  ctx.fillStyle = '#3b2b4f';
  ctx.beginPath(); ctx.ellipse(0, -12, 13, 17, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(0, -30, 10.5, 0, 7); ctx.fill();
  poly(ctx, [[-12, -32], [0, -47], [12, -32], [7, -24], [-7, -24]], '#c62f3b');
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath(); ctx.ellipse(0, -35, 10, 6.5, 0, Math.PI, 7); ctx.fill();
  const scarf = Math.sin(t * 9 + 1) * 6;
  poly(ctx, [[-9, -22], [9, -22], [13 + scarf, -2], [3, -8], [-5 + scarf, 4]], '#ffd166');
  // arms gripping the frame, boots trailing
  ctx.strokeStyle = '#3b2b4f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(-34, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -14); ctx.lineTo(34, -4); ctx.stroke();
  ctx.strokeStyle = '#2a1e38'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-6, 16); ctx.lineTo(-10, 40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, 16); ctx.lineTo(11, 38); ctx.stroke();
  ctx.restore();
}

// The sky whale: a gentle mountain with fins, barnacle lights and a
// Heart Shard shining on its back. dir flips travel direction.
export function drawSkyWhale(ctx, x, y, s, t, dir, withShard) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
  const sway = Math.sin(t * 0.7) * 4;
  glow(ctx, 0, 0, 190, 'rgba(140,170,255,0.16)');
  // far fin
  poly(ctx, [[-30, 26], [26, 34], [6, 78 + sway], [-44, 62]], '#33507e');
  // body
  const body = ctx.createLinearGradient(0, -58, 0, 52);
  body.addColorStop(0, '#7fa8d8'); body.addColorStop(0.55, '#4a74ab'); body.addColorStop(1, '#d9e6f2');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-168, 6);
  ctx.bezierCurveTo(-150, -52, -60, -66, 30, -54);
  ctx.bezierCurveTo(112, -42, 158, -12, 166, 8);
  ctx.bezierCurveTo(150, 40, 70, 54, -20, 50);
  ctx.bezierCurveTo(-96, 46, -156, 34, -168, 6);
  ctx.fill();
  // belly ridges
  ctx.strokeStyle = 'rgba(70,100,140,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(-96 + i * 30, 18, 30 - i * 1.5, 0.25, Math.PI - 0.4);
    ctx.stroke();
  }
  // tail flukes
  const tail = Math.sin(t * 1.6) * 12;
  poly(ctx, [[158, 2], [226, -38 + tail], [212, 4 + tail], [232, 40 + tail], [160, 22]], '#3d6396');
  poly(ctx, [[160, 6], [214, -22 + tail], [204, 6 + tail], [216, 30 + tail], [162, 18]], '#5b86b8');
  // near fin, rowing slowly
  const fin = Math.sin(t * 1.6 + 1) * 14;
  poly(ctx, [[-58, 30], [8, 40], [-16, 104 + fin], [-72, 76 + fin]], '#3d6396');
  poly(ctx, [[-50, 36], [0, 44], [-20, 92 + fin], [-60, 68 + fin]], '#6f9ccb');
  // eye, calm and ancient
  ctx.fillStyle = '#16263f';
  ctx.beginPath(); ctx.arc(-126, -8, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-128, -11, 2.4, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(22,38,63,0.65)'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(-150, 16, 26, 0.15, 1.25); ctx.stroke();
  // glowing barnacle lanterns along the back
  for (let i = 0; i < 9; i++) {
    const bx = -110 + i * 27, by = -48 + Math.sin(i * 1.7) * 7 + (i * i) * 0.24;
    glow(ctx, bx, by, 15, 'rgba(140,240,255,0.55)');
    ctx.fillStyle = '#c9f6ff';
    ctx.beginPath(); ctx.arc(bx, by, 3.4, 0, 7); ctx.fill();
  }
  // tiny trees and a shrine riding its back
  for (const [tx, ts] of [[-64, 1], [-38, 0.7], [66, 0.85], [92, 0.6]]) {
    poly(ctx, [[tx - 9 * ts, -50], [tx, -50 - 30 * ts], [tx + 9 * ts, -50]], '#2c7a5c');
    poly(ctx, [[tx - 6 * ts, -58], [tx, -58 - 24 * ts], [tx + 6 * ts, -58]], '#3da377');
  }
  if (withShard) drawShard(ctx, 18, -86 + Math.sin(t * 2.2) * 5, 1.15, t);
  ctx.restore();
}

export function drawShard(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  glow(ctx, 0, 0, 44, 'rgba(120,235,255,0.65)');
  const bob = Math.sin(t * 3) * 2;
  poly(ctx, [[0, -26 + bob], [13, -4 + bob], [0, 28 + bob], [-13, -4 + bob]], '#7fe7ff');
  poly(ctx, [[0, -26 + bob], [13, -4 + bob], [0, 4 + bob]], '#d8fbff');
  poly(ctx, [[0, -26 + bob], [-13, -4 + bob], [0, 4 + bob]], '#38b6d8');
  ctx.restore();
}

export function drawRing(ctx, x, y, s, t, done) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const col = done ? 'rgba(150,160,170,0.5)' : '#ffd166';
  if (!done) glow(ctx, 0, 0, 74, 'rgba(255,200,90,0.45)');
  ctx.strokeStyle = col; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, 7); ctx.stroke();
  ctx.strokeStyle = done ? 'rgba(200,205,210,0.5)' : '#fff3cf'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, 7); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = t * 1.4 + (i / 8) * Math.PI * 2;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(Math.cos(a) * 46, Math.sin(a) * 46, 4, 0, 7); ctx.fill();
  }
  ctx.restore();
}

// Wyvern: leathery wings, horned head, ember throat. flash = hit feedback.
export function drawWyvern(ctx, x, y, s, t, flash, hpFrac) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const flap = Math.sin(t * 9) * 26;
  if (flash > 0) glow(ctx, 0, 0, 110, 'rgba(255,120,80,0.75)');
  for (const dir of [-1, 1]) {
    poly(ctx, [[0, -4], [dir * 92, -44 - flap], [dir * 108, -16 - flap], [dir * 70, 2 - flap * 0.4],
      [dir * 84, 22], [dir * 40, 14], [0, 12]], flash > 0 ? '#ff9a7a' : '#93386b');
    poly(ctx, [[0, -2], [dir * 76, -34 - flap], [dir * 60, 4], [dir * 30, 10]], flash > 0 ? '#ffc4a8' : '#c65a7d');
    // ember rim light along the wing's leading edge (sunset catch-light)
    ctx.strokeStyle = 'rgba(255,170,90,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(dir * 92, -44 - flap); ctx.stroke();
    ctx.strokeStyle = '#43253c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(dir * 96, -40 - flap); ctx.stroke();
    poly(ctx, [[dir * 92, -44 - flap], [dir * 104, -58 - flap], [dir * 108, -16 - flap]], '#43253c');
  }
  // tail with stinger
  const sway = Math.sin(t * 5) * 9;
  poly(ctx, [[-6, 16], [6, 16], [14 + sway, 62], [2 + sway, 84], [-8 + sway, 58]], '#5b3150');
  poly(ctx, [[-4 + sway, 74], [10 + sway, 74], [2 + sway, 96]], '#ffd166');
  // body + belly
  ctx.fillStyle = flash > 0 ? '#ffb59a' : '#7a4468';
  ctx.beginPath(); ctx.ellipse(0, 4, 17, 26, 0, 0, 7); ctx.fill();
  ctx.fillStyle = flash > 0 ? '#ffe0cc' : '#c99a7a';
  ctx.beginPath(); ctx.ellipse(0, 10, 10, 19, 0, 0, 7); ctx.fill();
  // neck, horned head, ember throat, glowing eyes
  poly(ctx, [[-9, -16], [9, -16], [12, -38], [-12, -38]], flash > 0 ? '#ffb59a' : '#7a4468');
  glow(ctx, 0, -30, 26, 'rgba(255,140,50,0.8)');
  ctx.fillStyle = flash > 0 ? '#ffc9ae' : '#8c4f78';
  ctx.beginPath(); ctx.ellipse(0, -44, 15, 13, 0, 0, 7); ctx.fill();
  poly(ctx, [[-13, -50], [-26, -70], [-6, -58]], '#e8dcc4');
  poly(ctx, [[13, -50], [26, -70], [6, -58]], '#e8dcc4');
  poly(ctx, [[-8, -36], [8, -36], [4, -26], [-4, -26]], '#43253c');
  ctx.fillStyle = '#fff';
  for (const tx of [-5, 0, 5]) poly(ctx, [[tx - 2, -35], [tx + 2, -35], [tx, -29]], '#fff');
  for (const dir of [-1, 1]) {
    glow(ctx, dir * 7, -47, 10, 'rgba(255,90,40,0.9)');
    ctx.fillStyle = '#ffcf5e';
    ctx.beginPath(); ctx.arc(dir * 7, -47, 3, 0, 7); ctx.fill();
  }
  // ember breath: a pulsing cone of fire from the open jaw
  {
    const breath = 0.72 + Math.sin(t * 11) * 0.28;
    const bg = ctx.createLinearGradient(0, -28, 0, 58);
    bg.addColorStop(0, `rgba(255,220,140,${0.85 * breath})`);
    bg.addColorStop(0.45, `rgba(255,130,50,${0.55 * breath})`);
    bg.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-7, -28); ctx.lineTo(7, -28);
    ctx.quadraticCurveTo(20 * breath, 22, 4, 62 * breath);
    ctx.quadraticCurveTo(-16 * breath, 24, -7, -28);
    ctx.fill();
    glow(ctx, 0, -26, 30 * breath, 'rgba(255,160,60,0.65)');
  }
  // claws
  ctx.strokeStyle = '#43253c'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(dir * 12, 18); ctx.lineTo(dir * 24, 36); ctx.stroke();
  }
  ctx.restore();
  if (hpFrac < 1) {
    ctx.fillStyle = 'rgba(20,10,24,0.72)';
    ctx.fillRect(x - 34 * s, y - 92 * s, 68 * s, 8 * s);
    ctx.fillStyle = '#ff5e4d';
    ctx.fillRect(x - 32 * s, y - 90 * s, 64 * s * Math.max(0, hpFrac), 4.4 * s);
  }
}

export function drawPine(ctx, x, y, s, lean) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean); ctx.scale(s, s);
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(-2.4, -12, 4.8, 12);
  poly(ctx, [[-17, -8], [0, -42], [17, -8]], '#1f5c40');
  poly(ctx, [[-13, -26], [0, -56], [13, -26]], '#2c7a52');
  poly(ctx, [[-9, -42], [0, -70], [9, -42]], '#3da377');
  poly(ctx, [[-4, -58], [0, -70], [4, -58]], '#ffd9a0');
  ctx.restore();
}
export function drawOak(ctx, x, y, s, lean) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean); ctx.scale(s, s);
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(-15, -36); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(15, -38); ctx.stroke();
  for (const [cx, cy, r, c] of [[-17, -42, 17, '#d97742'], [15, -46, 18, '#e08a3c'], [0, -58, 21, '#c95f36'], [-4, -38, 15, '#eda94e']]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  }
  ctx.restore();
}
export function drawRock(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  poly(ctx, [[-20, 0], [-12, -26], [4, -38], [20, -18], [22, 0]], '#7d748c');
  poly(ctx, [[-12, -26], [4, -38], [8, -12], [-4, -6]], '#9a92ad');
  poly(ctx, [[4, -38], [12, -30], [8, -12]], '#e8e4f2');
  ctx.restore();
}

const ROOFS = ['#c2503c', '#3a7ca5', '#7a4f9e'];
export function drawHouse(ctx, x, y, s, roof, t, lit) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#f0e2c8'; ctx.fillRect(-24, -30, 48, 30);
  ctx.fillStyle = '#dcc7a2'; ctx.fillRect(6, -30, 18, 30);
  poly(ctx, [[-30, -28], [0, -54], [30, -28]], ROOFS[roof % 3]);
  poly(ctx, [[0, -54], [30, -28], [12, -28]], 'rgba(0,0,0,0.18)');
  ctx.fillStyle = '#8a8f9e'; ctx.fillRect(13, -52, 8, 16);
  // chimney smoke puffs
  ctx.fillStyle = 'rgba(255,244,230,0.55)';
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.35 + i / 3) % 1;
    ctx.beginPath(); ctx.arc(17 + ph * 9, -56 - ph * 26, 4 + ph * 7, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#6b4527'; ctx.fillRect(-6, -20, 12, 20);
  for (const wx of [-18, 10]) {
    if (lit) glow(ctx, wx + 4, -16, 15, 'rgba(255,196,96,0.8)');
    ctx.fillStyle = lit ? '#ffd98a' : '#7fb6c9';
    ctx.fillRect(wx, -22, 9, 11);
    ctx.strokeStyle = '#6b4527'; ctx.lineWidth = 1.6; ctx.strokeRect(wx, -22, 9, 11);
  }
  ctx.restore();
}

export function drawWindmill(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  poly(ctx, [[-17, 0], [-10, -78], [10, -78], [17, 0]], '#e6d7ba');
  poly(ctx, [[-13, -78], [0, -98], [13, -78]], '#c2503c');
  ctx.fillStyle = '#6b4527'; ctx.fillRect(-6, -22, 12, 22);
  glow(ctx, 0, -52, 18, 'rgba(255,196,96,0.75)');
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(-5, -58, 10, 12);
  ctx.save(); ctx.translate(0, -84); ctx.rotate(t * 0.9);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    poly(ctx, [[-3, 0], [10, -52], [20, -50], [5, 0]], '#f4ead2');
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14, -51); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#6b4527'; ctx.beginPath(); ctx.arc(0, -84, 6, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawElderTree(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = '#4a2f1c'; ctx.lineCap = 'round';
  ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-4, -52, 2, -92); ctx.stroke();
  ctx.lineWidth = 9;
  for (const [bx, by] of [[-52, -128], [48, -134], [-24, -150], [26, -156]]) {
    ctx.beginPath(); ctx.moveTo(2, -88); ctx.quadraticCurveTo(bx * 0.5, -112, bx, by); ctx.stroke();
  }
  for (const [cx, cy, r, c] of [[-56, -140, 40, '#2c7a52'], [52, -146, 42, '#35915f'], [0, -176, 50, '#3da377'], [-18, -128, 34, '#eda94e'], [24, -124, 30, '#d97742']]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  }
  // hanging lanterns + fireflies
  for (let i = 0; i < 7; i++) {
    const lx = -58 + i * 19, ly = -118 + Math.sin(t * 1.6 + i * 2) * 4;
    glow(ctx, lx, ly, 15, 'rgba(255,205,110,0.8)');
    ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(lx, ly, 3.6, 0, 7); ctx.fill();
  }
  ctx.restore();
}

// Aurelith: white towers, cyan crystal spires, a beam of light to the sky.
export function drawCrystalCity(ctx, x, y, s, t, gateOpen) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  glow(ctx, 0, -120, 210, 'rgba(110,225,255,0.28)');
  // light beam
  const beam = ctx.createLinearGradient(0, -430, 0, -190);
  beam.addColorStop(0, 'rgba(160,240,255,0)');
  beam.addColorStop(1, gateOpen ? 'rgba(190,250,255,0.85)' : 'rgba(140,230,255,0.45)');
  ctx.fillStyle = beam;
  const bw = gateOpen ? 30 : 15;
  ctx.fillRect(-bw / 2, -430, bw, 240);
  const towers = [[-96, 92, 26], [-58, 138, 30], [-20, 104, 24], [22, 156, 34], [62, 116, 27], [98, 80, 22]];
  for (const [tx, th, tw] of towers) {
    ctx.fillStyle = '#e9e4f4'; ctx.fillRect(tx - tw / 2, -th, tw, th);
    ctx.fillStyle = '#c9c0de'; ctx.fillRect(tx + tw * 0.12, -th, tw * 0.38, th);
    // crystal spire
    poly(ctx, [[tx - tw * 0.42, -th], [tx, -th - 52], [tx + tw * 0.42, -th]], '#54d8f0');
    poly(ctx, [[tx, -th - 52], [tx + tw * 0.42, -th], [tx, -th]], '#a5efff');
    glow(ctx, tx, -th - 40, 26, 'rgba(120,235,255,0.55)');
    // lit windows
    ctx.fillStyle = '#ffd98a';
    for (let wy = -th + 16; wy < -12; wy += 19) {
      if ((Math.floor(wy) + tx) % 3 !== 0) ctx.fillRect(tx - 4, wy, 8, 10);
    }
  }
  // central great crystal
  const pulse = 1 + Math.sin(t * 2.4) * 0.05;
  ctx.save(); ctx.translate(0, -196); ctx.scale(pulse, pulse);
  glow(ctx, 0, 0, 84, 'rgba(140,240,255,0.7)');
  poly(ctx, [[0, -66], [26, -8], [0, 58], [-26, -8]], '#7fe7ff');
  poly(ctx, [[0, -66], [26, -8], [0, 6]], '#e2fbff');
  poly(ctx, [[0, -66], [-26, -8], [0, 6]], '#38b6d8');
  ctx.restore();
  // arched wall + gate glow at the base
  ctx.fillStyle = '#d8d0ea'; ctx.fillRect(-118, -34, 236, 34);
  ctx.fillStyle = gateOpen ? '#bffcff' : '#5a4a7a';
  ctx.beginPath(); ctx.arc(0, 0, 21, Math.PI, 7); ctx.fill();
  ctx.fillRect(-21, -21, 42, 21);
  ctx.restore();
}

export function drawGate(ctx, x, y, s, t, open) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (const dir of [-1, 1]) {
    poly(ctx, [[dir * 34, 0], [dir * 44, -104], [dir * 62, -104], [dir * 58, 0]], '#8d84a8');
    poly(ctx, [[dir * 44, -104], [dir * 62, -104], [dir * 58, 0], [dir * 50, 0]], '#a79dc0');
    ctx.fillStyle = open ? '#8ff4ff' : '#ffd166';
    for (let i = 0; i < 4; i++) ctx.fillRect(dir * 49 - 3, -88 + i * 22, 6, 12);
  }
  poly(ctx, [[-62, -104], [62, -104], [52, -124], [-52, -124]], '#776d94');
  if (open) {
    glow(ctx, 0, -52, 96, 'rgba(160,245,255,0.8)');
    const g = ctx.createLinearGradient(0, -104, 0, 0);
    g.addColorStop(0, 'rgba(210,252,255,0.95)'); g.addColorStop(1, 'rgba(110,200,255,0.55)');
    ctx.fillStyle = g; ctx.fillRect(-34, -104, 68, 104);
  } else {
    ctx.strokeStyle = 'rgba(255,209,102,0.65)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -52, 30 + Math.sin(t * 2) * 3, 0, 7); ctx.stroke();
  }
  ctx.restore();
}

// Floating isle: grassy top, rocky cone, waterfall pouring into cloud.
export function drawIsle(ctx, x, y, s, t, seed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const bob = Math.sin(t * 0.6 + seed) * 3;
  ctx.translate(0, bob);
  poly(ctx, [[-72, 0], [72, 0], [34, 58], [4, 104], [-30, 62]], '#6e5a72');
  poly(ctx, [[-72, 0], [0, 0], [4, 104], [-30, 62]], '#8a728c');
  poly(ctx, [[-34, 56], [30, 52], [4, 104]], '#57455e');
  ctx.fillStyle = '#4fae62';
  ctx.beginPath(); ctx.ellipse(0, -2, 74, 17, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#6cc47c';
  ctx.beginPath(); ctx.ellipse(-12, -6, 52, 12, 0, 0, 7); ctx.fill();
  drawPine(ctx, -40, -8, 0.85, 0.05);
  drawPine(ctx, 34, -6, 0.65, -0.06);
  drawOak(ctx, 2, -10, 0.8, 0);
  // crystal cluster + lantern
  poly(ctx, [[52, -6], [60, -34], [68, -6]], '#7fe7ff');
  poly(ctx, [[60, -34], [68, -6], [60, -6]], '#c9f6ff');
  glow(ctx, 60, -24, 22, 'rgba(140,240,255,0.6)');
  // waterfall
  const wf = ctx.createLinearGradient(0, 0, 0, 150);
  wf.addColorStop(0, 'rgba(190,240,255,0.9)'); wf.addColorStop(1, 'rgba(190,240,255,0)');
  ctx.fillStyle = wf;
  const wob = Math.sin(t * 3 + seed) * 2;
  ctx.fillRect(-52 + wob, 2, 11, 148);
  ctx.fillRect(-38 - wob, 2, 6, 118);
  ctx.fillStyle = 'rgba(255,250,244,0.75)';
  for (const [cx, cy, r] of [[-46, 152, 20], [-22, 160, 15], [-68, 160, 14]]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  }
  ctx.restore();
}

export function drawStar(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2.2); ctx.scale(s, s);
  glow(ctx, 0, 0, 30, 'rgba(255,220,120,0.65)');
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 8 : 19, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
