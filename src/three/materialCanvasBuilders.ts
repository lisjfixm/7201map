// DOM-only procedural canvas texture builders (three-free).
// Pure Canvas 2D: no three.js import and no three type references here so this
// module can be code-split independently of the three material library.
import { drawMaterialCardCanvas, createCanvas, addNoise, resolveCanvasSize } from './materialCardCanvas';
import { makeRng } from './seedRng';

export function makeDormWainscotCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  ctx.drawImage(drawMaterialCardCanvas('M01', safeSize), 0, 0);
  const splitY = Math.floor(safeSize * 0.58);
  ctx.fillStyle = '#2d453b';
  ctx.fillRect(0, splitY, safeSize, safeSize - splitY);
  ctx.fillStyle = '#a38d3c';
  ctx.fillRect(0, splitY - 14, safeSize, 16);
  const g = ctx.createLinearGradient(0, safeSize * 0.85, 0, safeSize);
  g.addColorStop(0, 'rgba(18,20,18,0)');
  g.addColorStop(1, 'rgba(14,16,15,0.68)');
  ctx.fillStyle = g;
  ctx.fillRect(0, safeSize * 0.85, safeSize, safeSize * 0.15);
  addNoise(ctx, safeSize, 18, 2101);
  return c;
}

export function makeTileHalfWallCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  ctx.drawImage(drawMaterialCardCanvas('M01', safeSize), 0, 0);
  const splitY = Math.floor(safeSize * 0.58);
  const tileCanvas = drawMaterialCardCanvas('M02', safeSize);
  ctx.drawImage(tileCanvas, 0, splitY, safeSize, safeSize - splitY, 0, splitY, safeSize, safeSize - splitY);
  ctx.fillStyle = '#2a2d2b';
  ctx.fillRect(0, splitY - 3, safeSize, 6);
  return c;
}

/** Desaturated rough concrete upper + lower 1.1m olive-grey kick-paint band (Z30/Z31 7201map lock) */
export function makeOliveKickWallCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  const rng = makeRng(7201);
  // Upper rough concrete (top ~59% of 2.7m wall)
  ctx.drawImage(drawMaterialCardCanvas('M01', safeSize), 0, 0);
  // Lower 1.1m / 2.7m = 40.7% desaturated olive-grey kick-paint band
  const splitY = Math.floor(safeSize * 0.59);
  ctx.fillStyle = '#474c45';
  ctx.fillRect(0, splitY, safeSize, safeSize - splitY);
  // Matte painted top border seam (no bright yellow stripe)
  ctx.fillStyle = '#323630';
  ctx.fillRect(0, splitY - 2, safeSize, 5);
  // Subtle paint roller streaks & vertical damp marks
  for (let i = 0; i < 28; i++) {
    const sx = rng() * safeSize;
    const sw = 6 + rng() * 18;
    const sh = 24 + rng() * (safeSize - splitY - 16);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(30,33,29,0.24)' : 'rgba(92,96,86,0.14)';
    ctx.fillRect(sx, splitY + 4, sw, sh);
  }
  // Baseboard shoe scuffs & floor-edge grime
  const baseGrad = ctx.createLinearGradient(0, safeSize * 0.84, 0, safeSize);
  baseGrad.addColorStop(0, 'rgba(20,22,20,0)');
  baseGrad.addColorStop(1, 'rgba(18,20,18,0.58)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, safeSize * 0.84, safeSize, safeSize * 0.16);
  addNoise(ctx, safeSize, 18, 7202);
  return c;
}

/** Lower 1.6m desaturated white ceramic tile (dark grout, yellowed edges, mold decals) + upper concrete (Z32) */
export function makeBathroomTileWallCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  const rng = makeRng(7232);
  // Upper rough concrete (top 1.1m of 2.7m wall -> ~40.7%)
  ctx.drawImage(drawMaterialCardCanvas('M01', safeSize), 0, 0);
  const splitY = Math.floor(safeSize * 0.41);
  // Base dark grout bed
  ctx.fillStyle = '#3f433e';
  ctx.fillRect(0, splitY, safeSize, safeSize - splitY);
  // 15cm-style square desaturated off-white ceramic tiles with crisp thin dark grout
  const cols = 14;
  const tileW = safeSize / cols;
  const rows = Math.ceil((safeSize - splitY) / tileW);
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const tx = col * tileW;
      const ty = splitY + r * tileW;
      const shade = (rng() - 0.5) * 12;
      const yellowTint = r >= rows - 3 ? (r - (rows - 3)) * 5 : 0;
      const rr = Math.min(255, Math.max(0, 182 + shade + yellowTint * 0.5));
      const gg = Math.min(255, Math.max(0, 182 + shade + yellowTint * 0.25));
      const bb = Math.min(255, Math.max(0, 173 + shade - yellowTint * 0.65));
      ctx.fillStyle = `rgb(${rr | 0},${gg | 0},${bb | 0})`;
      ctx.fillRect(tx + 0.9, ty + 0.9, tileW - 1.8, tileW - 1.8);
      // Subtle chipped corner on occasional tiles
      if (rng() < 0.06) {
        ctx.fillStyle = '#50534d';
        ctx.fillRect(tx + 0.9, ty + 0.9, 4, 4);
      }
    }
  }
  // Thin cement trim ledge at 1.6m transition
  ctx.fillStyle = '#5a5e58';
  ctx.fillRect(0, splitY - 3, safeSize, 5);
  // Yellowed water scale & mineral drips below tile cap and along lower baseboard
  const topScale = ctx.createLinearGradient(0, splitY, 0, splitY + 46);
  topScale.addColorStop(0, 'rgba(98,88,52,0.42)');
  topScale.addColorStop(1, 'rgba(98,88,52,0)');
  ctx.fillStyle = topScale;
  ctx.fillRect(0, splitY, safeSize, 46);
  const botScale = ctx.createLinearGradient(0, safeSize * 0.78, 0, safeSize);
  botScale.addColorStop(0, 'rgba(84,74,46,0)');
  botScale.addColorStop(0.65, 'rgba(72,64,42,0.38)');
  botScale.addColorStop(1, 'rgba(34,34,26,0.68)');
  ctx.fillStyle = botScale;
  ctx.fillRect(0, safeSize * 0.78, safeSize, safeSize * 0.22);
  // Damp olive-brown mold decal patches along grout seams & damp corners
  for (let i = 0; i < 14; i++) {
    const mx = rng() * safeSize;
    const my = splitY + 12 + rng() * (safeSize - splitY - 20);
    const mr = 14 + rng() * 34;
    const g = ctx.createRadialGradient(mx, my, 2, mx, my, mr);
    g.addColorStop(0, 'rgba(42,48,36,0.52)');
    g.addColorStop(0.55, 'rgba(56,58,42,0.24)');
    g.addColorStop(1, 'rgba(42,48,36,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }
  addNoise(ctx, safeSize, 16, 7233);
  return c;
}

export function makeWhiteLabTileCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  ctx.fillStyle = '#c4c7c4';
  ctx.fillRect(0, 0, safeSize, safeSize);
  const step = safeSize / 6;
  ctx.strokeStyle = '#6c706e';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, safeSize);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(safeSize, i * step);
    ctx.stroke();
  }
  ctx.fillStyle = '#386b59';
  ctx.fillRect(0, safeSize * 0.56, safeSize, 24);
  addNoise(ctx, safeSize, 14, 4101);
  return c;
}

export function makeAcousticFoamCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  ctx.fillStyle = '#292c30';
  ctx.fillRect(0, 0, safeSize, safeSize);
  const step = 32;
  for (let y = 0; y < safeSize; y += step) {
    for (let x = 0; x < safeSize; x += step) {
      const g = ctx.createRadialGradient(x + 12, y + 12, 2, x + 16, y + 16, 18);
      g.addColorStop(0, '#464a50');
      g.addColorStop(1, '#181a1d');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, step - 1, step - 1);
    }
  }
  addNoise(ctx, safeSize, 14, 9001);
  return c;
}

export function makeCarvedPlasterCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  const rng = makeRng(2020);
  ctx.fillStyle = '#8b8b86';
  ctx.fillRect(0, 0, safeSize, safeSize);
  ctx.fillStyle = '#b9b7ae';
  ctx.fillRect(0, 0, safeSize, safeSize * 0.72);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = '#6c6d6a';
    ctx.beginPath();
    const x = rng() * safeSize;
    const y = rng() * safeSize;
    ctx.ellipse(x, y, 24 + rng() * 55, 16 + rng() * 40, rng(), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(34,34,36,0.68)';
  for (let i = 0; i < 240; i++) {
    const x = 16 + rng() * (safeSize - 32);
    const y = 32 + rng() * (safeSize - 64);
    ctx.lineWidth = 1 + rng() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 26, y + (rng() - 0.5) * 18);
    ctx.stroke();
  }
  const rg = ctx.createRadialGradient(safeSize * 0.52, safeSize * 0.56, 2, safeSize * 0.52, safeSize * 0.56, 28);
  rg.addColorStop(0, 'rgba(115,32,28,0.65)');
  rg.addColorStop(1, 'rgba(115,32,28,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(safeSize * 0.44, safeSize * 0.48, 80, 80);
  addNoise(ctx, safeSize, 18, 2021);
  return c;
}

export function makeStickyWallCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  const rng = makeRng(1313);
  ctx.fillStyle = '#31363c';
  ctx.fillRect(0, 0, safeSize, safeSize);
  const colors = ['#c7b56a', '#8aa3a8', '#b88276', '#9ea882', '#d2c8a2'];
  for (let i = 0; i < 95; i++) {
    ctx.save();
    const x = 30 + rng() * (safeSize - 60);
    const y = 30 + rng() * (safeSize - 60);
    ctx.translate(x, y);
    ctx.rotate((rng() - 0.5) * 0.25);
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    ctx.fillRect(-14, -14, 28, 28);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(-14, 12, 28, 3);
    ctx.restore();
  }
  addNoise(ctx, safeSize, 14, 1314);
  return c;
}

export function makeTerrazzoCanvas(tint: 'grey' | 'green', size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  const rng = makeRng(tint === 'green' ? 5501 : 5502);
  ctx.fillStyle = tint === 'green' ? '#2c3d35' : '#616462';
  ctx.fillRect(0, 0, safeSize, safeSize);
  for (let i = 0; i < 1400; i++) {
    const pick = rng();
    ctx.fillStyle =
      pick > 0.65
        ? 'rgba(186,185,175,0.42)'
        : pick > 0.3
          ? 'rgba(42,44,44,0.48)'
          : 'rgba(125,112,92,0.38)';
    ctx.fillRect(rng() * safeSize, rng() * safeSize, 2 + rng() * 5, 2 + rng() * 5);
  }
  // Grime patches for damp aged depth
  for (let i = 0; i < 10; i++) {
    const gx = rng() * safeSize;
    const gy = rng() * safeSize;
    const gr = 36 + rng() * 72;
    const grad = ctx.createRadialGradient(gx, gy, 4, gx, gy, gr);
    grad.addColorStop(0, 'rgba(20,22,21,0.32)');
    grad.addColorStop(1, 'rgba(20,22,21,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
  }
  ctx.strokeStyle = 'rgba(28,30,30,0.52)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo((i * safeSize) / 4, 0);
    ctx.lineTo((i * safeSize) / 4, safeSize);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, (i * safeSize) / 4);
    ctx.lineTo(safeSize, (i * safeSize) / 4);
    ctx.stroke();
  }
  addNoise(ctx, safeSize, 16, 5503);
  return c;
}

export function makeEpoxyCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  const rng = makeRng(6601);
  ctx.fillStyle = '#383e43';
  ctx.fillRect(0, 0, safeSize, safeSize);
  for (let i = 0; i < 16; i++) {
    const x = rng() * safeSize;
    const y = rng() * safeSize;
    const r = 24 + rng() * 68;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(92,102,108,0.22)' : 'rgba(18,20,22,0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.strokeStyle = 'rgba(20,24,27,0.48)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 36; i++) {
    const x = rng() * safeSize;
    const y = rng() * safeSize;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 90, y + (rng() - 0.5) * 90);
    ctx.stroke();
  }
  addNoise(ctx, safeSize, 16, 6602);
  return c;
}

export function makeGratingCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  ctx.fillStyle = '#090a0c';
  ctx.fillRect(0, 0, safeSize, safeSize);
  ctx.strokeStyle = '#5c554c';
  ctx.lineWidth = 6;
  const step = 32;
  for (let i = 0; i <= safeSize; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, safeSize);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(safeSize, i);
    ctx.stroke();
  }
  addNoise(ctx, safeSize, 22, 6603);
  return c;
}

export function makeBlackMarbleCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  const rng = makeRng(2121);
  ctx.fillStyle = '#121316';
  ctx.fillRect(0, 0, safeSize, safeSize);
  ctx.strokeStyle = 'rgba(195,198,205,0.24)';
  for (let i = 0; i < 20; i++) {
    let x = rng() * safeSize;
    let y = rng() * safeSize;
    ctx.lineWidth = 0.8 + rng() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 10; s++) {
      x += (rng() - 0.35) * 65;
      y += (rng() - 0.35) * 65;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  addNoise(ctx, safeSize, 10, 2122);
  return c;
}

export function makeFrostStainlessCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  const rng = makeRng(1717);
  ctx.fillStyle = '#6c7982';
  ctx.fillRect(0, 0, safeSize, safeSize);
  for (let i = 0; i < 40; i++) {
    const x = rng() * safeSize;
    const y = rng() * safeSize;
    const r = 20 + rng() * 65;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(215,235,248,0.62)');
    g.addColorStop(0.6, 'rgba(165,205,228,0.28)');
    g.addColorStop(1, 'rgba(165,205,228,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  addNoise(ctx, safeSize, 16, 1718);
  return c;
}

export function makeCrtCanvas(mode: 'static' | 'corridor', size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  const rng = makeRng(mode === 'static' ? 1301 : 1302);
  if (mode === 'static') {
    ctx.fillStyle = '#384652';
    ctx.fillRect(0, 0, safeSize, safeSize);
    for (let y = 0; y < safeSize; y += 3) {
      for (let x = 0; x < safeSize; x += 6) {
        const v = Math.floor(70 + rng() * 145);
        ctx.fillStyle = `rgb(${v * 0.85}, ${v * 0.95}, ${v})`;
        ctx.fillRect(x, y, 6, 2);
      }
    }
  } else {
    ctx.fillStyle = '#18222a';
    ctx.fillRect(0, 0, safeSize, safeSize);
    ctx.strokeStyle = '#6d8da3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(safeSize * 0.38, safeSize * 0.38);
    ctx.lineTo(safeSize * 0.62, safeSize * 0.38);
    ctx.lineTo(safeSize, 0);
    ctx.moveTo(0, safeSize);
    ctx.lineTo(safeSize * 0.38, safeSize * 0.62);
    ctx.lineTo(safeSize * 0.62, safeSize * 0.62);
    ctx.lineTo(safeSize, safeSize);
    ctx.stroke();
    const cg = ctx.createRadialGradient(safeSize * 0.5, safeSize * 0.5, 4, safeSize * 0.5, safeSize * 0.5, 76);
    cg.addColorStop(0, 'rgba(170,210,235,0.65)');
    cg.addColorStop(1, 'rgba(170,210,235,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, safeSize, safeSize);
    for (let y = 0; y < safeSize; y += 4) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(0, y, safeSize, 2);
    }
  }
  return c;
}

/** Procedural Fire-Safety Inspection Signage (graphic pictograms & stripes only, zero legible text, zero emoji) */
export function makeFirePlacardCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  ctx.fillStyle = '#c8c3b4';
  ctx.fillRect(0, 0, safeSize, safeSize);
  // Top crimson safety header band
  ctx.fillStyle = '#8f2622';
  ctx.fillRect(10, 10, safeSize - 20, 44);
  // Unreadable bold graphic bars inside header
  ctx.fillStyle = '#e5dfd2';
  ctx.fillRect(28, 25, 86, 12);
  ctx.fillRect(126, 25, 94, 12);
  // Diagonal hazard border frame
  ctx.strokeStyle = '#8f2622';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, safeSize - 20, safeSize - 20);
  // Left graphic pictogram: extinguisher silhouette
  ctx.fillStyle = '#8f2622';
  ctx.fillRect(36, 98, 44, 78);
  ctx.beginPath();
  ctx.arc(58, 98, 22, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#1e2022';
  ctx.fillRect(52, 68, 12, 14);
  ctx.fillRect(62, 72, 26, 8);
  ctx.fillRect(82, 76, 8, 52);
  // Right graphic: inspection checklist rows (bars + check ticks)
  ctx.strokeStyle = '#2d3136';
  ctx.lineWidth = 2;
  ctx.strokeRect(108, 72, 118, 108);
  for (let i = 0; i < 4; i++) {
    const ry = 88 + i * 24;
    ctx.fillStyle = '#3a3f45';
    ctx.fillRect(118, ry, 62, 6);
    ctx.strokeStyle = i < 3 ? '#2c6b4f' : '#8f2622';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(192, ry + 3);
    ctx.lineTo(198, ry + 8);
    ctx.lineTo(212, ry - 4);
    ctx.stroke();
  }
  // Bottom yellow-black hazard strip
  ctx.save();
  ctx.beginPath();
  ctx.rect(14, safeSize - 44, safeSize - 28, 24);
  ctx.clip();
  ctx.fillStyle = '#a88d36';
  ctx.fillRect(14, safeSize - 44, safeSize - 28, 24);
  ctx.fillStyle = '#1c1d1f';
  for (let x = -40; x < safeSize + 40; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, safeSize - 44);
    ctx.lineTo(x + 14, safeSize - 44);
    ctx.lineTo(x - 4, safeSize - 20);
    ctx.lineTo(x - 18, safeSize - 20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Aged grime & corner rust
  const grime = ctx.createLinearGradient(0, 0, 0, safeSize);
  grime.addColorStop(0, 'rgba(32,26,20,0.22)');
  grime.addColorStop(0.5, 'rgba(32,26,20,0.04)');
  grime.addColorStop(1, 'rgba(32,26,20,0.34)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 0, safeSize, safeSize);
  addNoise(ctx, safeSize, 18, 8801);
  return c;
}

/** Procedural Electrical Breaker Panel Face */
export function makeElectricalBoxCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  ctx.fillStyle = '#4e5459';
  ctx.fillRect(0, 0, safeSize, safeSize);
  ctx.strokeStyle = '#24282c';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, safeSize - 16, safeSize - 16);
  // Recessed inner breaker plate
  ctx.fillStyle = '#25292e';
  ctx.fillRect(28, 72, safeSize - 56, 126);
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 2; col++) {
      const bx = 42 + col * 92;
      const by = 84 + r * 28;
      ctx.fillStyle = '#121518';
      ctx.fillRect(bx, by, 72, 20);
      ctx.fillStyle = r === 0 && col === 0 ? '#a8342d' : '#58626b';
      ctx.fillRect(bx + 18 + (r % 2) * 20, by + 3, 18, 14);
    }
  }
  // Yellow high-voltage warning triangle (graphic lightning bolt, zero text)
  ctx.fillStyle = '#b59936';
  ctx.beginPath();
  ctx.moveTo(safeSize * 0.5, 22);
  ctx.lineTo(safeSize * 0.62, 58);
  ctx.lineTo(safeSize * 0.38, 58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#191b1e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#191b1e';
  ctx.beginPath();
  ctx.moveTo(safeSize * 0.51, 31);
  ctx.lineTo(safeSize * 0.46, 44);
  ctx.lineTo(safeSize * 0.51, 44);
  ctx.lineTo(safeSize * 0.49, 54);
  ctx.lineTo(safeSize * 0.55, 41);
  ctx.lineTo(safeSize * 0.5, 41);
  ctx.closePath();
  ctx.fill();
  // Bottom meter dial
  ctx.fillStyle = '#c8c4b4';
  ctx.beginPath();
  ctx.arc(safeSize * 0.3, 224, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8f2622';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(safeSize * 0.3, 224);
  ctx.lineTo(safeSize * 0.3 + 10, 215);
  ctx.stroke();
  addNoise(ctx, safeSize, 22, 8802);
  return c;
}

/** Procedural 19-inch Lab Instrument / Server Cabinet Front Face + Emissive LED Mask */
export function makeServerRackCanvases(size = 256): { albedo: HTMLCanvasElement; emissive: HTMLCanvasElement } {
  const [albedo, ctx] = createCanvas(size);
  const [emissive, ectx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  ctx.fillStyle = '#202429';
  ctx.fillRect(0, 0, safeSize, safeSize);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, safeSize, safeSize);

  // 6 rackmount equipment modules
  for (let u = 0; u < 6; u++) {
    const y = 10 + u * 40;
    ctx.fillStyle = u % 2 === 0 ? '#2e333a' : '#262b31';
    ctx.fillRect(14, y, safeSize - 28, 34);
    ctx.strokeStyle = '#14171b';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, y, safeSize - 28, 34);

    // Ventilation louver slits on left half
    ctx.fillStyle = '#101215';
    for (let sx = 24; sx < 130; sx += 8) {
      ctx.fillRect(sx, y + 8, 4, 18);
    }

    // Small oscilloscope screen on unit 1
    if (u === 1) {
      ctx.fillStyle = '#162b24';
      ctx.fillRect(24, y + 5, 96, 24);
      ectx.fillStyle = '#1d4d3e';
      ectx.fillRect(24, y + 5, 96, 24);
      ectx.strokeStyle = '#62e0b4';
      ectx.lineWidth = 2;
      ectx.beginPath();
      ectx.moveTo(26, y + 17);
      for (let ox = 26; ox < 118; ox += 6) {
        ectx.lineTo(ox, y + 17 + Math.sin(ox * 0.28) * 7);
      }
      ectx.stroke();
    }

    // Indicator LEDs on right side
    for (let l = 0; l < 5; l++) {
      const lx = 152 + l * 16;
      const ly = y + 14;
      const color = l === 4 && u % 3 === 0 ? '#d9483b' : l < 3 ? '#4bc498' : '#d6a447';
      ctx.fillStyle = color;
      ctx.fillRect(lx, ly, 7, 6);
      if (l < 3 || (l === 4 && u % 3 === 0)) {
        ectx.fillStyle = color;
        ectx.fillRect(lx, ly, 7, 6);
      }
    }
  }
  addNoise(ctx, safeSize, 12, 8803);
  return { albedo, emissive };
}

/** Procedural Louvered Ventilation Grille */
export function makeVentGrilleCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  ctx.fillStyle = '#43484d';
  ctx.fillRect(0, 0, safeSize, safeSize);
  ctx.fillStyle = '#111316';
  ctx.fillRect(16, 16, safeSize - 32, safeSize - 32);
  for (let y = 24; y < safeSize - 24; y += 18) {
    const g = ctx.createLinearGradient(0, y, 0, y + 12);
    g.addColorStop(0, '#6a7076');
    g.addColorStop(0.45, '#464b50');
    g.addColorStop(1, '#181a1d');
    ctx.fillStyle = g;
    ctx.fillRect(20, y, safeSize - 40, 12);
  }
  // Dust streak bleeding downwards
  const dust = ctx.createLinearGradient(0, safeSize * 0.6, 0, safeSize);
  dust.addColorStop(0, 'rgba(18,18,20,0)');
  dust.addColorStop(1, 'rgba(14,14,16,0.58)');
  ctx.fillStyle = dust;
  ctx.fillRect(0, safeSize * 0.6, safeSize, safeSize * 0.4);
  addNoise(ctx, safeSize, 16, 8804);
  return c;
}

export function makeWoodGrainCanvas(baseHex: string, darkHex: string, seed: number, size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  const rng = makeRng(seed);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, safeSize, safeSize);
  for (let y = 0; y < safeSize; y += 2) {
    const wave = Math.sin(y * 0.09) * 0.5 + 0.5;
    ctx.fillStyle = rng() > 0.45 ? `rgba(26,18,12,${0.08 + wave * 0.14})` : `rgba(145,112,78,${0.06 + wave * 0.08})`;
    ctx.fillRect(0, y, safeSize, 1 + (rng() > 0.7 ? 1 : 0));
  }
  // Subtle plank join lines
  ctx.strokeStyle = darkHex;
  ctx.lineWidth = 2;
  for (let y = safeSize / 4; y < safeSize; y += safeSize / 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(safeSize, y);
    ctx.stroke();
  }
  addNoise(ctx, safeSize, 14, seed + 7);
  return c;
}

export function makeAntiSlipSteelCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  ctx.fillStyle = '#31363b';
  ctx.fillRect(0, 0, safeSize, safeSize);
  ctx.strokeStyle = '#5a6168';
  ctx.lineWidth = 3;
  const step = 24;
  for (let y = 8; y < safeSize; y += step) {
    for (let x = 8; x < safeSize; x += step) {
      const diag = ((x + y) / step) % 2 === 0;
      ctx.beginPath();
      if (diag) {
        ctx.moveTo(x - 6, y - 6);
        ctx.lineTo(x + 6, y + 6);
      } else {
        ctx.moveTo(x + 6, y - 6);
        ctx.lineTo(x - 6, y + 6);
      }
      ctx.stroke();
    }
  }
  // Oil stain patches
  const rng = makeRng(2291);
  for (let i = 0; i < 8; i++) {
    const ox = rng() * safeSize;
    const oy = rng() * safeSize;
    const or = 16 + rng() * 34;
    const g = ctx.createRadialGradient(ox, oy, 2, ox, oy, or);
    g.addColorStop(0, 'rgba(14,16,18,0.52)');
    g.addColorStop(1, 'rgba(14,16,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(ox - or, oy - or, or * 2, or * 2);
  }
  addNoise(ctx, safeSize, 16, 2292);
  return c;
}

export function makeCorkBoardCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  const rng = makeRng(2801);
  ctx.fillStyle = '#6c5339';
  ctx.fillRect(0, 0, safeSize, safeSize);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(42,30,18,0.34)' : 'rgba(150,118,82,0.28)';
    ctx.fillRect(rng() * safeSize, rng() * safeSize, 2 + rng() * 3, 2 + rng() * 3);
  }
  // Three faded unreadable silhouette photographs pinned left to right
  const centers = [safeSize * 0.2, safeSize * 0.5, safeSize * 0.8];
  const tints = ['#8d6f5c', '#6a7c82', '#8a825e'];
  centers.forEach((cx, idx) => {
    ctx.fillStyle = '#cfc7b4';
    ctx.fillRect(cx - 26, safeSize * 0.2, 52, 68);
    ctx.fillStyle = tints[idx];
    ctx.fillRect(cx - 21, safeSize * 0.23, 42, 46);
    // Abstract faceless silhouette
    ctx.fillStyle = 'rgba(28,28,30,0.68)';
    ctx.beginPath();
    ctx.arc(cx, safeSize * 0.31, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 11, safeSize * 0.36, 22, 16);
    // Graphic shape badge color strip beneath photo
    ctx.fillStyle = idx === 0 ? '#9e3b34' : idx === 1 ? '#3b6482' : '#a88c38';
    ctx.fillRect(cx - 18, safeSize * 0.43, 36, 5);
  });
  addNoise(ctx, safeSize, 14, 2802);
  return c;
}

export function makePipeDiagramCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  ctx.fillStyle = '#bfb69a';
  ctx.fillRect(0, 0, safeSize, safeSize);
  ctx.strokeStyle = '#383b40';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, safeSize - 20, safeSize - 20);
  // Three color-coded valve schematic lines: Red -> Yellow -> Green (zero legible text)
  const bands = [
    { color: '#9c2d27', y: 68, len: 185 },
    { color: '#b59230', y: 128, len: 160 },
    { color: '#3a7a5c', y: 188, len: 195 },
  ];
  bands.forEach((b, i) => {
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(28, b.y);
    ctx.lineTo(28 + b.len, b.y);
    ctx.stroke();
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(54 + i * 52, b.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1f2226';
    ctx.lineWidth = 3;
    ctx.stroke();
  });
  addNoise(ctx, safeSize, 22, 2204);
  return c;
}

export function makeRubberMattingCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  ctx.fillStyle = '#1e2024';
  ctx.fillRect(0, 0, safeSize, safeSize);
  for (let y = 0; y < safeSize; y += 8) {
    ctx.fillStyle = '#2b2e33';
    ctx.fillRect(0, y, safeSize, 3);
  }
  addNoise(ctx, safeSize, 14, 2304);
  return c;
}

export function makeWireCageCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  ctx.clearRect(0, 0, safeSize, safeSize);
  ctx.fillStyle = 'rgba(20,22,24,0.18)';
  ctx.fillRect(0, 0, safeSize, safeSize);
  ctx.strokeStyle = '#5a4a3f';
  ctx.lineWidth = 5;
  for (let x = 0; x <= safeSize; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, safeSize);
    ctx.stroke();
  }
  for (let y = 0; y <= safeSize; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(safeSize, y);
    ctx.stroke();
  }
  return c;
}
