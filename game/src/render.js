// SKYFALL VALE — renderer: a Comanche-style voxel-column perspective engine
// over the heightmap (real 3D feel, no WebGL, no dependencies), a layered
// sunset sky with parallax clouds and birds, distance fog, and billboard
// projection for every landmark and creature.

import { MAP, WATER } from './world.js';

export const FOV_SCALE = 1.15;

// Project a world point to screen space for billboards.
// cam: {x, y, h (altitude), angle, pitch} — returns null when behind.
export function project(cam, wx, wy, wh, W, H) {
  const dx = wx - cam.x, dy = wy - cam.y;
  const sin = Math.sin(cam.angle), cos = Math.cos(cam.angle);
  const fwd = dx * cos + dy * sin;
  if (fwd < 2.2) return null;
  const right = -dx * sin + dy * cos;
  const focal = (W * 0.5) * FOV_SCALE;
  const horizon = H * (0.40 + cam.pitch);
  return {
    x: W / 2 + (right / fwd) * focal,
    y: horizon + ((cam.h - wh) / fwd) * H * 0.94,
    depth: fwd,
    scale: (H * 0.94) / fwd, // screen px per world unit
  };
}

// dayT: 0 = golden sunset, 1 = deep dusk. The cover lives near 0.12.
export function drawSky(ctx, W, H, cam, dayT, t) {
  const horizon = H * (0.40 + cam.pitch);
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(1, horizon + H * 0.24));
  sky.addColorStop(0, dayT > 0.6 ? '#141038' : '#3b2a6e');
  sky.addColorStop(0.42, dayT > 0.6 ? '#3a2a6e' : '#7a3f7d');
  sky.addColorStop(0.72, '#c65a6e');
  sky.addColorStop(0.92, '#f2995c');
  sky.addColorStop(1, '#ffd98a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // stars fade in overhead as dusk deepens
  if (dayT > 0.25) {
    ctx.fillStyle = `rgba(255,250,235,${(dayT - 0.25) * 0.9})`;
    for (let i = 0; i < 90; i++) {
      const sx = ((i * 733 + Math.floor(cam.angle * 220)) % W + W) % W;
      const sy = (i * 389) % Math.floor(H * 0.34);
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }
  // aurora ribbon
  ctx.save();
  ctx.globalAlpha = 0.16 + dayT * 0.22;
  ctx.strokeStyle = '#6ff2c8'; ctx.lineWidth = H * 0.055; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = -40; x <= W + 40; x += 40) {
    const y = H * 0.1 + Math.sin(x * 0.004 + t * 0.35) * H * 0.035;
    x === -40 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke(); ctx.restore();

  // the great low sun, west: its screen place follows the heading
  let sunA = Math.atan2(-0.35, -0.72) - cam.angle;
  while (sunA > Math.PI) sunA -= Math.PI * 2;
  while (sunA < -Math.PI) sunA += Math.PI * 2;
  if (Math.abs(sunA) < 1.25) {
    const sx = W / 2 + Math.tan(sunA) * W * 0.58;
    const sy = horizon - H * 0.055;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * 0.52);
    g.addColorStop(0, 'rgba(255,236,180,0.95)');
    g.addColorStop(0.16, 'rgba(255,190,110,0.75)');
    g.addColorStop(0.5, 'rgba(255,140,90,0.25)');
    g.addColorStop(1, 'rgba(255,140,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - H * 0.52, sy - H * 0.52, H * 1.04, H * 1.04);
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(sx, sy, H * 0.062, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(sx, sy, H * 0.05, 0, 7); ctx.fill();
  }

  // god rays fanning from the low sun across the vale
  {
    const gx = W * 0.72, gy = horizon - H * 0.04;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const a = -2.75 + i * 0.34 + Math.sin(t * 0.22 + i) * 0.03;
      const len = H * 1.15, spread = 0.055 + (i % 3) * 0.03;
      const g = ctx.createLinearGradient(gx, gy, gx + Math.cos(a) * len, gy + Math.sin(a) * len);
      g.addColorStop(0, 'rgba(255,214,150,0.20)');
      g.addColorStop(1, 'rgba(255,214,150,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + Math.cos(a - spread) * len, gy + Math.sin(a - spread) * len);
      ctx.lineTo(gx + Math.cos(a + spread) * len, gy + Math.sin(a + spread) * len);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // parallax cloud banks, two layers, warm-lit undersides; kept sheer so
  // the sky whale and wyverns read through them, never behind a wall
  for (const [layer, alpha, speed, base] of [[0, 0.22, 9, 0.07], [1, 0.34, 20, 0.15]]) {
    for (let i = 0; i < 7; i++) {
      const span = W + 560;
      let cx = ((i * 431 + layer * 197 - cam.angle * speed * 22 - t * (2 + layer * 2)) % span + span) % span - 280;
      const cy = H * (base + (i % 3) * 0.055) + Math.sin(i * 2.4 + layer) * 12;
      const cw = 110 + (i % 4) * 34 + layer * 44;
      ctx.fillStyle = layer ? 'rgba(255,214,190,0.92)' : 'rgba(214,170,205,0.8)';
      ctx.globalAlpha = alpha;
      for (const [ox, oy, r] of [[-0.42, 0.1, 0.34], [-0.16, -0.08, 0.46], [0.14, -0.14, 0.52], [0.42, 0.06, 0.36], [0, 0.14, 0.55]]) {
        ctx.beginPath();
        ctx.ellipse(cx + ox * cw, cy + oy * cw * 0.4, r * cw * 0.62, r * cw * 0.3, 0, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,150,110,0.55)';
      ctx.beginPath(); ctx.ellipse(cx, cy + cw * 0.13, cw * 0.5, cw * 0.09, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // distant birds
  ctx.strokeStyle = 'rgba(40,26,58,0.8)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const bx = ((i * 317 + t * (14 + i * 2)) % (W + 160)) - 80;
    const by = H * 0.16 + Math.sin(i * 3.1 + t * 0.8) * 22 + (i % 3) * 26;
    const flap = Math.sin(t * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx, by + 3, bx, by);
    ctx.quadraticCurveTo(bx, by + 3, bx + 11, by - flap);
    ctx.stroke();
  }
}

// Voxel-column terrain into an offscreen buffer at reduced resolution,
// then upscaled: chunky, fast, and readable at thumbnail size.
export function makeTerrainBuffer(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { canvas: c, ctx: c.getContext('2d'), w, h, ybuf: new Int16Array(w) };
}

export function drawTerrain(buf, world, cam, t, dayT) {
  const { ctx, w, h, ybuf } = buf;
  ctx.clearRect(0, 0, w, h);
  ybuf.fill(h);
  const horizon = h * (0.40 + cam.pitch);
  const scale = h * 3.36; // matches billboard projection: 0.94*H per unit
  const sin = Math.sin(cam.angle), cos = Math.cos(cam.angle);
  const halfFov = 0.86; // tan of half view angle
  const maxDist = 340;
  const fogR = 238, fogG = 150, fogB = 118;
  // front to back, growing steps: near detail, far speed
  let z = 3, dz = 0.55;
  while (z < maxDist) {
    const fog = Math.min(0.82, Math.pow(z / maxDist, 1.6) * 0.95);
    const inv = 1 / z;
    for (let sx = 0; sx < w; sx++) {
      if (ybuf[sx] <= 0) continue;
      const u = (sx / w - 0.5) * 2 * halfFov;
      // ray in world space: forward + right*u
      const wx = cam.x + (cos - sin * u) * z;
      const wy = cam.y + (sin + cos * u) * z;
      const ix = Math.floor(wx), iy = Math.floor(wy);
      if (ix < 0 || iy < 0 || ix >= MAP || iy >= MAP) continue;
      const i = iy * MAP + ix;
      const th = world.height[i];
      const projY = Math.floor(horizon + (cam.h - th) * scale * inv * 0.28);
      if (projY >= ybuf[sx]) continue;
      let r = world.color[i * 3], g = world.color[i * 3 + 1], b = world.color[i * 3 + 2];
      if (th <= WATER + 0.4) {
        // animated sunset shimmer on the river
        const shim = Math.sin(wx * 0.55 + wy * 0.8 + t * 2.6) * 0.5 + 0.5;
        r = 58 + shim * 96; g = 132 + shim * 54; b = 182 + shim * 28;
      }
      const dusk = 1 - dayT * 0.34;
      r = (r * (1 - fog) + fogR * fog) * dusk;
      g = (g * (1 - fog) + fogG * fog) * dusk;
      b = (b * (1 - fog) + fogB * fog) * (1 - dayT * 0.12);
      ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
      ctx.fillRect(sx, Math.max(0, projY), 1, ybuf[sx] - Math.max(0, projY));
      ybuf[sx] = Math.max(0, projY);
    }
    z += dz;
    dz *= 1.045;
  }
}
