// DOM-only procedural material-card canvas helpers.
// Pure Canvas 2D: no three.js import and no three type references here so this
// module can be code-split independently of the three material library.
import type { MaterialId } from '../data/laboratoryData';
// Shared deterministic seeded RNG lives in the three-free seedRng module; this
// module re-exports it so existing importers keep working without a second
// LCG implementation drifting out of sync.
import { makeRng } from './seedRng';

export { makeRng };

export function resolveCanvasSize(size: number): number {
  return Number.isFinite(size) && size > 0
    ? Math.max(64, Math.min(1024, Math.round(size)))
    : 512;
}

export function createCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const safeSize = resolveCanvasSize(size);
  const c = document.createElement('canvas');
  c.width = safeSize;
  c.height = safeSize;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function addNoise(ctx: CanvasRenderingContext2D, size: number, amount: number, seed: number) {
  const safeSize = resolveCanvasSize(size);
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;
  const rng = makeRng(seed);
  const img = ctx.getImageData(0, 0, safeSize, safeSize);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rng() - 0.5) * safeAmount;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

export function drawMaterialCardCanvas(id: MaterialId, size = 512): HTMLCanvasElement {
  const [canvas, ctx] = createCanvas(size);
  const safeSize = resolveCanvasSize(size);
  const rng = makeRng(id.charCodeAt(1) * 131 + id.charCodeAt(2) * 977);

  switch (id) {
    case 'M01': {
      // Rough concrete wall with 60x120 formwork seams, tie holes, rust & calcium streaks
      ctx.fillStyle = '#686b6e';
      ctx.fillRect(0, 0, safeSize, safeSize);
      // Formwork grid
      ctx.strokeStyle = 'rgba(32,34,37,0.65)';
      ctx.lineWidth = 3;
      for (let x = 0; x <= safeSize; x += safeSize / 2) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, safeSize);
        ctx.stroke();
      }
      for (let y = 0; y <= safeSize; y += safeSize / 4) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(safeSize, y);
        ctx.stroke();
      }
      // Tie-rod holes
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          const cx = (col + 0.5) * (safeSize / 4);
          const cy = (row + 0.5) * (safeSize / 4);
          ctx.fillStyle = 'rgba(30,32,34,0.72)';
          ctx.beginPath();
          ctx.arc(cx, cy, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(180,182,178,0.28)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      // Rust/calcium vertical streaks from bottom & top
      for (let i = 0; i < 24; i++) {
        const sx = rng() * safeSize;
        const sw = 4 + rng() * 14;
        const sh = 60 + rng() * 180;
        const grad = ctx.createLinearGradient(0, safeSize - sh, 0, safeSize);
        grad.addColorStop(0, 'rgba(98,80,58,0)');
        grad.addColorStop(0.7, 'rgba(92,70,46,0.34)');
        grad.addColorStop(1, 'rgba(42,36,30,0.58)');
        ctx.fillStyle = grad;
        ctx.fillRect(sx, safeSize - sh, sw, sh);
      }
      // Peeled concrete patch exposing darker aggregate
      ctx.fillStyle = 'rgba(54,56,58,0.6)';
      ctx.beginPath();
      ctx.moveTo(safeSize * 0.62, safeSize * 0.22);
      ctx.lineTo(safeSize * 0.84, safeSize * 0.25);
      ctx.lineTo(safeSize * 0.8, safeSize * 0.44);
      ctx.lineTo(safeSize * 0.58, safeSize * 0.39);
      ctx.closePath();
      ctx.fill();
      addNoise(ctx, safeSize, 28, 101);
      break;
    }

    case 'M02': {
      // 15cm off-white old square tiles with blackened grout & cracked dark green waist stripe
      ctx.fillStyle = '#aba696';
      ctx.fillRect(0, 0, safeSize, safeSize);
      const step = safeSize / 8;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const shade = (rng() - 0.5) * 14;
          ctx.fillStyle = `rgb(${176 + shade}, ${171 + shade}, ${156 + shade})`;
          ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
          if (rng() < 0.14) {
            // Chipped corner
            ctx.fillStyle = '#4c4942';
            ctx.fillRect(c * step + 2, r * step + 2, 7, 7);
          }
        }
      }
      // Grout lines
      ctx.strokeStyle = '#33312c';
      ctx.lineWidth = 3;
      for (let i = 0; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(i * step, 0);
        ctx.lineTo(i * step, safeSize);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * step);
        ctx.lineTo(safeSize, i * step);
        ctx.stroke();
      }
      // Waist dark-green painted band with cracks
      ctx.fillStyle = 'rgba(42, 74, 62, 0.85)';
      ctx.fillRect(0, safeSize * 0.46, safeSize, safeSize * 0.08);
      ctx.strokeStyle = 'rgba(20, 28, 24, 0.7)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 16; i++) {
        const x = rng() * safeSize;
        ctx.beginPath();
        ctx.moveTo(x, safeSize * 0.46);
        ctx.lineTo(x + (rng() - 0.5) * 16, safeSize * 0.54);
        ctx.stroke();
      }
      // Water scale at bottom
      const grad = ctx.createLinearGradient(0, safeSize * 0.72, 0, safeSize);
      grad.addColorStop(0, 'rgba(95,84,54,0)');
      grad.addColorStop(1, 'rgba(65,56,38,0.48)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, safeSize * 0.72, safeSize, safeSize * 0.28);
      addNoise(ctx, safeSize, 18, 202);
      break;
    }

    case 'M03': {
      // Heavy riveted steel blast door plate with worn yellow-black hazard stripe
      ctx.fillStyle = '#464b50';
      ctx.fillRect(0, 0, safeSize, safeSize);
      // Recessed bevel border
      ctx.strokeStyle = '#25282b';
      ctx.lineWidth = 10;
      ctx.strokeRect(18, 18, safeSize - 36, safeSize - 36);
      ctx.strokeStyle = 'rgba(155,165,175,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, safeSize - 48, safeSize - 48);
      // Rivet rows
      for (let i = 36; i < safeSize - 30; i += 34) {
        for (const y of [32, safeSize - 32]) {
          ctx.fillStyle = '#2c3035';
          ctx.beginPath();
          ctx.arc(i, y, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(180,190,200,0.35)';
          ctx.beginPath();
          ctx.arc(i - 1, y - 1, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Rust patches
      for (let i = 0; i < 18; i++) {
        const rx = rng() * safeSize;
        const ry = rng() * safeSize;
        const rr = 14 + rng() * 34;
        const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, rr);
        g.addColorStop(0, 'rgba(104,54,32,0.52)');
        g.addColorStop(1, 'rgba(104,54,32,0)');
        ctx.fillStyle = g;
        ctx.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
      }
      // Middle yellow-black hazard diagonal stripe
      const bandY = safeSize * 0.45;
      const bandH = safeSize * 0.1;
      ctx.save();
      ctx.beginPath();
      ctx.rect(24, bandY, safeSize - 48, bandH);
      ctx.clip();
      ctx.fillStyle = '#9c8332';
      ctx.fillRect(24, bandY, safeSize - 48, bandH);
      ctx.fillStyle = '#1e2022';
      for (let x = -safeSize; x < safeSize * 2; x += 34) {
        ctx.beginPath();
        ctx.moveTo(x, bandY);
        ctx.lineTo(x + 17, bandY);
        ctx.lineTo(x - 10, bandY + bandH);
        ctx.lineTo(x - 27, bandY + bandH);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      addNoise(ctx, safeSize, 24, 303);
      break;
    }

    case 'M04': {
      // Milky frosted glass block array with grey mortar and faint cool center glow
      ctx.fillStyle = '#5a6063';
      ctx.fillRect(0, 0, safeSize, safeSize);
      const step = safeSize / 4;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const x = c * step + 5;
          const y = r * step + 5;
          const w = step - 10;
          const g = ctx.createRadialGradient(x + w / 2, y + w / 2, 6, x + w / 2, y + w / 2, w * 0.68);
          g.addColorStop(0, '#9fa9ac');
          g.addColorStop(0.65, '#727c80');
          g.addColorStop(1, '#4c5458');
          ctx.fillStyle = g;
          ctx.fillRect(x, y, w, w);
          ctx.strokeStyle = 'rgba(220,235,240,0.22)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 6, y + 6, w - 12, w - 12);
        }
      }
      // Subtle smear/wipe arcs
      ctx.strokeStyle = 'rgba(215,225,228,0.12)';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(safeSize * 0.42, safeSize * 0.52, 110, 0.2, 2.3);
      ctx.stroke();
      addNoise(ctx, safeSize, 16, 404);
      break;
    }

    case 'M05': {
      // Yellowed archive paper with unreadable blurred bars & red seal circle
      ctx.fillStyle = '#c4b898';
      ctx.fillRect(0, 0, safeSize, safeSize);
      // Coffee ring
      ctx.strokeStyle = 'rgba(98,68,38,0.28)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(safeSize * 0.72, safeSize * 0.28, 44, 0, Math.PI * 2);
      ctx.stroke();
      // Blurred unreadable typewriter bars
      ctx.fillStyle = 'rgba(42,39,34,0.42)';
      for (let y = 56; y < safeSize - 56; y += 22) {
        if (rng() < 0.16) continue;
        const len = 140 + rng() * 240;
        ctx.fillRect(54, y, len, 4);
        ctx.fillStyle = 'rgba(42,39,34,0.22)';
        ctx.fillRect(54, y + 5, len * 0.85, 2);
        ctx.fillStyle = 'rgba(42,39,34,0.42)';
      }
      // Unreadable red circular stamp
      ctx.strokeStyle = 'rgba(155,48,42,0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(safeSize * 0.74, safeSize * 0.76, 36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(safeSize * 0.74, safeSize * 0.76, 26, 0, Math.PI * 2);
      ctx.stroke();
      addNoise(ctx, safeSize, 22, 505);
      break;
    }

    case 'M06': {
      // Old mirror with silver-decay dark edges & brushed stainless streaks
      const g = ctx.createRadialGradient(safeSize / 2, safeSize / 2, safeSize * 0.15, safeSize / 2, safeSize / 2, safeSize * 0.72);
      g.addColorStop(0, '#7d8489');
      g.addColorStop(0.75, '#596066');
      g.addColorStop(1, '#1e2124');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, safeSize, safeSize);
      // Brushed directional lines
      for (let y = 0; y < safeSize; y += 2) {
        ctx.fillStyle = `rgba(220,230,235,${rng() * 0.06})`;
        ctx.fillRect(0, y, safeSize, 1);
      }
      // Edge silver oxidation spots
      for (let i = 0; i < 45; i++) {
        const edge = i % 4;
        const x = edge === 0 ? rng() * 48 : edge === 1 ? safeSize - rng() * 48 : rng() * safeSize;
        const y = edge === 2 ? rng() * 48 : edge === 3 ? safeSize - rng() * 48 : rng() * safeSize;
        ctx.fillStyle = 'rgba(18,20,22,0.65)';
        ctx.beginPath();
        ctx.arc(x, y, 4 + rng() * 14, 0, Math.PI * 2);
        ctx.fill();
      }
      // Fine diagonal scratches
      ctx.strokeStyle = 'rgba(200,210,215,0.22)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 18; i++) {
        const sx = rng() * safeSize;
        const sy = rng() * safeSize;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (rng() - 0.5) * 90, sy + (rng() - 0.5) * 90);
        ctx.stroke();
      }
      addNoise(ctx, safeSize, 14, 606);
      break;
    }

    case 'M07': {
      // Biological dark red-brown membrane over concrete with branching veins (restrained, no gore splatter)
      ctx.fillStyle = '#472826';
      ctx.fillRect(0, 0, safeSize, safeSize);
      // Exposed dark concrete glimpses
      for (let i = 0; i < 8; i++) {
        const rx = rng() * safeSize;
        const ry = rng() * safeSize;
        const rr = 30 + rng() * 65;
        const grad = ctx.createRadialGradient(rx, ry, 5, rx, ry, rr);
        grad.addColorStop(0, 'rgba(54,54,58,0.52)');
        grad.addColorStop(1, 'rgba(54,54,58,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
      }
      // Raised organic nodules
      for (let i = 0; i < 14; i++) {
        const nx = rng() * safeSize;
        const ny = rng() * safeSize;
        const nr = 18 + rng() * 42;
        const ng = ctx.createRadialGradient(nx - nr * 0.25, ny - nr * 0.25, 3, nx, ny, nr);
        ng.addColorStop(0, 'rgba(128,68,62,0.75)');
        ng.addColorStop(0.7, 'rgba(84,38,35,0.5)');
        ng.addColorStop(1, 'rgba(42,20,20,0)');
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.arc(nx, ny, nr, 0, Math.PI * 2);
        ctx.fill();
      }
      // Root-like veins
      ctx.strokeStyle = 'rgba(135,58,52,0.55)';
      for (let i = 0; i < 24; i++) {
        let vx = rng() * safeSize;
        let vy = rng() * safeSize;
        ctx.lineWidth = 1.5 + rng() * 3;
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        for (let s = 0; s < 8; s++) {
          vx += (rng() - 0.5) * 60;
          vy += (rng() - 0.5) * 60;
          ctx.lineTo(vx, vy);
        }
        ctx.stroke();
      }
      addNoise(ctx, safeSize, 24, 707);
      break;
    }

    case 'M08': {
      // Exposed T8 fixture & cables reference tile
      ctx.fillStyle = '#36393d';
      ctx.fillRect(0, 0, safeSize, safeSize);
      // Cable conduits
      for (let y = 70; y < safeSize; y += 90) {
        ctx.fillStyle = '#222428';
        ctx.fillRect(0, y, safeSize, 16);
        ctx.fillStyle = '#575c63';
        ctx.fillRect(0, y + 3, safeSize, 4);
      }
      // T8 lamp housing
      ctx.fillStyle = '#5e6268';
      ctx.fillRect(40, safeSize * 0.42, safeSize - 80, 44);
      ctx.fillStyle = '#cfd6d9';
      ctx.fillRect(58, safeSize * 0.45, safeSize - 116, 16);
      // Blackened burn end on tube
      const burn = ctx.createLinearGradient(58, 0, 128, 0);
      burn.addColorStop(0, 'rgba(20,20,22,0.85)');
      burn.addColorStop(1, 'rgba(20,20,22,0)');
      ctx.fillStyle = burn;
      ctx.fillRect(58, safeSize * 0.45, 70, 16);
      // Hanging cable arc
      ctx.strokeStyle = '#181a1c';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, safeSize * 0.72);
      ctx.quadraticCurveTo(safeSize * 0.5, safeSize * 0.92, safeSize, safeSize * 0.68);
      ctx.stroke();
      addNoise(ctx, safeSize, 20, 808);
      break;
    }

    case 'M09': {
      // Signage system: blurred stencilled up-arrow, red/blue/yellow horizontal bands, graphic prohibition circle
      ctx.fillStyle = '#626568';
      ctx.fillRect(0, 0, safeSize, safeSize);
      // Three color zone bands
      ctx.fillStyle = '#8b3e38';
      ctx.fillRect(0, 52, safeSize, 22);
      ctx.fillStyle = '#3d5a73';
      ctx.fillRect(0, 80, safeSize, 22);
      ctx.fillStyle = '#9c843c';
      ctx.fillRect(0, 108, safeSize, 22);
      // Stencilled up arrow (no text)
      ctx.fillStyle = 'rgba(28,30,32,0.78)';
      ctx.beginPath();
      ctx.moveTo(safeSize * 0.28, safeSize * 0.36);
      ctx.lineTo(safeSize * 0.42, safeSize * 0.54);
      ctx.lineTo(safeSize * 0.34, safeSize * 0.54);
      ctx.lineTo(safeSize * 0.34, safeSize * 0.8);
      ctx.lineTo(safeSize * 0.22, safeSize * 0.8);
      ctx.lineTo(safeSize * 0.22, safeSize * 0.54);
      ctx.lineTo(safeSize * 0.14, safeSize * 0.54);
      ctx.closePath();
      ctx.fill();
      // Graphic prohibition icon (circle + slash, zero text)
      ctx.strokeStyle = 'rgba(155,48,42,0.82)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(safeSize * 0.72, safeSize * 0.56, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(safeSize * 0.72 - 38, safeSize * 0.56 - 38);
      ctx.lineTo(safeSize * 0.72 + 38, safeSize * 0.56 + 38);
      ctx.stroke();
      // Blank white acrylic plaque
      ctx.fillStyle = '#c8c6bc';
      ctx.fillRect(safeSize * 0.58, safeSize * 0.78, 128, 48);
      addNoise(ctx, safeSize, 26, 909);
      break;
    }

    case 'M10': {
      // Stain decals set: drag marks, shoe prints, tape residue, faint chalk outline
      ctx.fillStyle = '#4e5052';
      ctx.fillRect(0, 0, safeSize, safeSize);
      // Long dark drag streak
      const dg = ctx.createLinearGradient(0, safeSize * 0.2, safeSize, safeSize * 0.32);
      dg.addColorStop(0, 'rgba(30,24,20,0.05)');
      dg.addColorStop(0.5, 'rgba(32,26,22,0.58)');
      dg.addColorStop(1, 'rgba(30,24,20,0.12)');
      ctx.fillStyle = dg;
      ctx.fillRect(24, safeSize * 0.18, safeSize - 48, 56);
      // Tape residue strips
      ctx.fillStyle = 'rgba(130,115,82,0.34)';
      ctx.fillRect(64, safeSize * 0.44, 130, 22);
      // Faint chalk silhouette contour
      ctx.strokeStyle = 'rgba(195,195,188,0.34)';
      ctx.lineWidth = 5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(safeSize * 0.68, safeSize * 0.48, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(safeSize * 0.62, safeSize * 0.54);
      ctx.lineTo(safeSize * 0.55, safeSize * 0.82);
      ctx.lineTo(safeSize * 0.81, safeSize * 0.82);
      ctx.lineTo(safeSize * 0.74, safeSize * 0.54);
      ctx.stroke();
      ctx.setLineDash([]);
      // Subtle footprints
      ctx.fillStyle = 'rgba(26,24,22,0.42)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(90 + i * 44, safeSize * 0.75 + (i % 2) * 24, 14, 7, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      addNoise(ctx, safeSize, 24, 1010);
      break;
    }

    case 'M11': {
      // Ceiling & insulated pipes with red valve & grille
      ctx.fillStyle = '#2b2d30';
      ctx.fillRect(0, 0, safeSize, safeSize);
      // Yellowed insulated pipe horizontal
      const pg = ctx.createLinearGradient(0, 110, 0, 210);
      pg.addColorStop(0, '#6e6854');
      pg.addColorStop(0.4, '#928a70');
      pg.addColorStop(1, '#3d392e');
      ctx.fillStyle = pg;
      ctx.fillRect(0, 110, safeSize, 96);
      // Wire mesh bands
      ctx.strokeStyle = 'rgba(35,35,38,0.55)';
      ctx.lineWidth = 2;
      for (let x = 0; x < safeSize; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 110);
        ctx.lineTo(x + 28, 206);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 28, 110);
        ctx.lineTo(x, 206);
        ctx.stroke();
      }
      // Red valve wheel
      ctx.strokeStyle = '#992e28';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(safeSize * 0.5, safeSize * 0.64, 52, 0, Math.PI * 2);
      ctx.stroke();
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(safeSize * 0.5 - Math.cos(ang) * 52, safeSize * 0.64 - Math.sin(ang) * 52);
        ctx.lineTo(safeSize * 0.5 + Math.cos(ang) * 52, safeSize * 0.64 + Math.sin(ang) * 52);
        ctx.stroke();
      }
      addNoise(ctx, safeSize, 22, 1111);
      break;
    }

    case 'M12': {
      // Three floor styles side-by-side: Terrazzo, Dark Epoxy with yellow X, Steel Grating
      const third = safeSize / 3;
      // 1) Terrazzo
      ctx.fillStyle = '#6f7270';
      ctx.fillRect(0, 0, third, safeSize);
      for (let i = 0; i < 600; i++) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(195,194,185,0.45)' : 'rgba(42,44,44,0.55)';
        ctx.fillRect(rng() * third, rng() * safeSize, 3 + rng() * 4, 3 + rng() * 4);
      }
      ctx.fillStyle = '#9c863a';
      ctx.fillRect(third * 0.42, 0, 14, safeSize);

      // 2) Dark Epoxy
      ctx.fillStyle = '#383e42';
      ctx.fillRect(third, 0, third, safeSize);
      ctx.strokeStyle = '#9e8836';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(third + 16, 40);
      ctx.lineTo(third * 2 - 16, safeSize - 40);
      ctx.moveTo(third * 2 - 16, 40);
      ctx.lineTo(third + 16, safeSize - 40);
      ctx.stroke();

      // 3) Steel grating
      ctx.fillStyle = '#0d0e10';
      ctx.fillRect(third * 2, 0, third, safeSize);
      ctx.strokeStyle = '#5a5650';
      ctx.lineWidth = 5;
      for (let x = third * 2; x <= safeSize; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, safeSize);
        ctx.stroke();
      }
      for (let y = 0; y <= safeSize; y += 20) {
        ctx.beginPath();
        ctx.moveTo(third * 2, y);
        ctx.lineTo(safeSize, y);
        ctx.stroke();
      }
      addNoise(ctx, safeSize, 18, 1212);
      break;
    }
  }
  return canvas;
}

const previewCache = new Map<MaterialId, string>();

export function getMaterialCardPreviewUrl(id: MaterialId): string {
  const cached = previewCache.get(id);
  if (cached) return cached;
  const url = drawMaterialCardCanvas(id, 384).toDataURL('image/png');
  previewCache.set(id, url);
  return url;
}
