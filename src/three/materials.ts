import * as THREE from 'three';
import type { MaterialId } from '../data/laboratoryData';

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function addNoise(ctx: CanvasRenderingContext2D, size: number, amount: number, seed: number) {
  const rng = makeRng(seed);
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rng() - 0.5) * amount;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

export function drawMaterialCardCanvas(id: MaterialId, size = 512): HTMLCanvasElement {
  const [canvas, ctx] = createCanvas(size);
  const rng = makeRng(id.charCodeAt(1) * 131 + id.charCodeAt(2) * 977);

  switch (id) {
    case 'M01': {
      // Rough concrete wall with 60x120 formwork seams, tie holes, rust & calcium streaks
      ctx.fillStyle = '#686b6e';
      ctx.fillRect(0, 0, size, size);
      // Formwork grid
      ctx.strokeStyle = 'rgba(32,34,37,0.65)';
      ctx.lineWidth = 3;
      for (let x = 0; x <= size; x += size / 2) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, size);
        ctx.stroke();
      }
      for (let y = 0; y <= size; y += size / 4) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
      // Tie-rod holes
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          const cx = (col + 0.5) * (size / 4);
          const cy = (row + 0.5) * (size / 4);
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
        const sx = rng() * size;
        const sw = 4 + rng() * 14;
        const sh = 60 + rng() * 180;
        const grad = ctx.createLinearGradient(0, size - sh, 0, size);
        grad.addColorStop(0, 'rgba(98,80,58,0)');
        grad.addColorStop(0.7, 'rgba(92,70,46,0.34)');
        grad.addColorStop(1, 'rgba(42,36,30,0.58)');
        ctx.fillStyle = grad;
        ctx.fillRect(sx, size - sh, sw, sh);
      }
      // Peeled concrete patch exposing darker aggregate
      ctx.fillStyle = 'rgba(54,56,58,0.6)';
      ctx.beginPath();
      ctx.moveTo(size * 0.62, size * 0.22);
      ctx.lineTo(size * 0.84, size * 0.25);
      ctx.lineTo(size * 0.8, size * 0.44);
      ctx.lineTo(size * 0.58, size * 0.39);
      ctx.closePath();
      ctx.fill();
      addNoise(ctx, size, 28, 101);
      break;
    }

    case 'M02': {
      // 15cm off-white old square tiles with blackened grout & cracked dark green waist stripe
      ctx.fillStyle = '#aba696';
      ctx.fillRect(0, 0, size, size);
      const step = size / 8;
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
        ctx.lineTo(i * step, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * step);
        ctx.lineTo(size, i * step);
        ctx.stroke();
      }
      // Waist dark-green painted band with cracks
      ctx.fillStyle = 'rgba(42, 74, 62, 0.85)';
      ctx.fillRect(0, size * 0.46, size, size * 0.08);
      ctx.strokeStyle = 'rgba(20, 28, 24, 0.7)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 16; i++) {
        const x = rng() * size;
        ctx.beginPath();
        ctx.moveTo(x, size * 0.46);
        ctx.lineTo(x + (rng() - 0.5) * 16, size * 0.54);
        ctx.stroke();
      }
      // Water scale at bottom
      const grad = ctx.createLinearGradient(0, size * 0.72, 0, size);
      grad.addColorStop(0, 'rgba(95,84,54,0)');
      grad.addColorStop(1, 'rgba(65,56,38,0.48)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, size * 0.72, size, size * 0.28);
      addNoise(ctx, size, 18, 202);
      break;
    }

    case 'M03': {
      // Heavy riveted steel blast door plate with worn yellow-black hazard stripe
      ctx.fillStyle = '#464b50';
      ctx.fillRect(0, 0, size, size);
      // Recessed bevel border
      ctx.strokeStyle = '#25282b';
      ctx.lineWidth = 10;
      ctx.strokeRect(18, 18, size - 36, size - 36);
      ctx.strokeStyle = 'rgba(155,165,175,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, size - 48, size - 48);
      // Rivet rows
      for (let i = 36; i < size - 30; i += 34) {
        for (const y of [32, size - 32]) {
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
        const rx = rng() * size;
        const ry = rng() * size;
        const rr = 14 + rng() * 34;
        const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, rr);
        g.addColorStop(0, 'rgba(104,54,32,0.52)');
        g.addColorStop(1, 'rgba(104,54,32,0)');
        ctx.fillStyle = g;
        ctx.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
      }
      // Middle yellow-black hazard diagonal stripe
      const bandY = size * 0.45;
      const bandH = size * 0.1;
      ctx.save();
      ctx.beginPath();
      ctx.rect(24, bandY, size - 48, bandH);
      ctx.clip();
      ctx.fillStyle = '#9c8332';
      ctx.fillRect(24, bandY, size - 48, bandH);
      ctx.fillStyle = '#1e2022';
      for (let x = -size; x < size * 2; x += 34) {
        ctx.beginPath();
        ctx.moveTo(x, bandY);
        ctx.lineTo(x + 17, bandY);
        ctx.lineTo(x - 10, bandY + bandH);
        ctx.lineTo(x - 27, bandY + bandH);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      addNoise(ctx, size, 24, 303);
      break;
    }

    case 'M04': {
      // Milky frosted glass block array with grey mortar and faint cool center glow
      ctx.fillStyle = '#5a6063';
      ctx.fillRect(0, 0, size, size);
      const step = size / 4;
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
      ctx.arc(size * 0.42, size * 0.52, 110, 0.2, 2.3);
      ctx.stroke();
      addNoise(ctx, size, 16, 404);
      break;
    }

    case 'M05': {
      // Yellowed archive paper with unreadable blurred bars & red seal circle
      ctx.fillStyle = '#c4b898';
      ctx.fillRect(0, 0, size, size);
      // Coffee ring
      ctx.strokeStyle = 'rgba(98,68,38,0.28)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(size * 0.72, size * 0.28, 44, 0, Math.PI * 2);
      ctx.stroke();
      // Blurred unreadable typewriter bars
      ctx.fillStyle = 'rgba(42,39,34,0.42)';
      for (let y = 56; y < size - 56; y += 22) {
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
      ctx.arc(size * 0.74, size * 0.76, 36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(size * 0.74, size * 0.76, 26, 0, Math.PI * 2);
      ctx.stroke();
      addNoise(ctx, size, 22, 505);
      break;
    }

    case 'M06': {
      // Old mirror with silver-decay dark edges & brushed stainless streaks
      const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.15, size / 2, size / 2, size * 0.72);
      g.addColorStop(0, '#7d8489');
      g.addColorStop(0.75, '#596066');
      g.addColorStop(1, '#1e2124');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      // Brushed directional lines
      for (let y = 0; y < size; y += 2) {
        ctx.fillStyle = `rgba(220,230,235,${rng() * 0.06})`;
        ctx.fillRect(0, y, size, 1);
      }
      // Edge silver oxidation spots
      for (let i = 0; i < 45; i++) {
        const edge = i % 4;
        const x = edge === 0 ? rng() * 48 : edge === 1 ? size - rng() * 48 : rng() * size;
        const y = edge === 2 ? rng() * 48 : edge === 3 ? size - rng() * 48 : rng() * size;
        ctx.fillStyle = 'rgba(18,20,22,0.65)';
        ctx.beginPath();
        ctx.arc(x, y, 4 + rng() * 14, 0, Math.PI * 2);
        ctx.fill();
      }
      // Fine diagonal scratches
      ctx.strokeStyle = 'rgba(200,210,215,0.22)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 18; i++) {
        const sx = rng() * size;
        const sy = rng() * size;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (rng() - 0.5) * 90, sy + (rng() - 0.5) * 90);
        ctx.stroke();
      }
      addNoise(ctx, size, 14, 606);
      break;
    }

    case 'M07': {
      // Biological dark red-brown membrane over concrete with branching veins (restrained, no gore splatter)
      ctx.fillStyle = '#472826';
      ctx.fillRect(0, 0, size, size);
      // Exposed dark concrete glimpses
      for (let i = 0; i < 8; i++) {
        const rx = rng() * size;
        const ry = rng() * size;
        const rr = 30 + rng() * 65;
        const grad = ctx.createRadialGradient(rx, ry, 5, rx, ry, rr);
        grad.addColorStop(0, 'rgba(54,54,58,0.52)');
        grad.addColorStop(1, 'rgba(54,54,58,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
      }
      // Raised organic nodules
      for (let i = 0; i < 14; i++) {
        const nx = rng() * size;
        const ny = rng() * size;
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
        let vx = rng() * size;
        let vy = rng() * size;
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
      addNoise(ctx, size, 24, 707);
      break;
    }

    case 'M08': {
      // Exposed T8 fixture & cables reference tile
      ctx.fillStyle = '#36393d';
      ctx.fillRect(0, 0, size, size);
      // Cable conduits
      for (let y = 70; y < size; y += 90) {
        ctx.fillStyle = '#222428';
        ctx.fillRect(0, y, size, 16);
        ctx.fillStyle = '#575c63';
        ctx.fillRect(0, y + 3, size, 4);
      }
      // T8 lamp housing
      ctx.fillStyle = '#5e6268';
      ctx.fillRect(40, size * 0.42, size - 80, 44);
      ctx.fillStyle = '#cfd6d9';
      ctx.fillRect(58, size * 0.45, size - 116, 16);
      // Blackened burn end on tube
      const burn = ctx.createLinearGradient(58, 0, 128, 0);
      burn.addColorStop(0, 'rgba(20,20,22,0.85)');
      burn.addColorStop(1, 'rgba(20,20,22,0)');
      ctx.fillStyle = burn;
      ctx.fillRect(58, size * 0.45, 70, 16);
      // Hanging cable arc
      ctx.strokeStyle = '#181a1c';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, size * 0.72);
      ctx.quadraticCurveTo(size * 0.5, size * 0.92, size, size * 0.68);
      ctx.stroke();
      addNoise(ctx, size, 20, 808);
      break;
    }

    case 'M09': {
      // Signage system: blurred stencilled up-arrow, red/blue/yellow horizontal bands, graphic prohibition circle
      ctx.fillStyle = '#626568';
      ctx.fillRect(0, 0, size, size);
      // Three color zone bands
      ctx.fillStyle = '#8b3e38';
      ctx.fillRect(0, 52, size, 22);
      ctx.fillStyle = '#3d5a73';
      ctx.fillRect(0, 80, size, 22);
      ctx.fillStyle = '#9c843c';
      ctx.fillRect(0, 108, size, 22);
      // Stencilled up arrow (no text)
      ctx.fillStyle = 'rgba(28,30,32,0.78)';
      ctx.beginPath();
      ctx.moveTo(size * 0.28, size * 0.36);
      ctx.lineTo(size * 0.42, size * 0.54);
      ctx.lineTo(size * 0.34, size * 0.54);
      ctx.lineTo(size * 0.34, size * 0.8);
      ctx.lineTo(size * 0.22, size * 0.8);
      ctx.lineTo(size * 0.22, size * 0.54);
      ctx.lineTo(size * 0.14, size * 0.54);
      ctx.closePath();
      ctx.fill();
      // Graphic prohibition icon (circle + slash, zero text)
      ctx.strokeStyle = 'rgba(155,48,42,0.82)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(size * 0.72, size * 0.56, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(size * 0.72 - 38, size * 0.56 - 38);
      ctx.lineTo(size * 0.72 + 38, size * 0.56 + 38);
      ctx.stroke();
      // Blank white acrylic plaque
      ctx.fillStyle = '#c8c6bc';
      ctx.fillRect(size * 0.58, size * 0.78, 128, 48);
      addNoise(ctx, size, 26, 909);
      break;
    }

    case 'M10': {
      // Stain decals set: drag marks, shoe prints, tape residue, faint chalk outline
      ctx.fillStyle = '#4e5052';
      ctx.fillRect(0, 0, size, size);
      // Long dark drag streak
      const dg = ctx.createLinearGradient(0, size * 0.2, size, size * 0.32);
      dg.addColorStop(0, 'rgba(30,24,20,0.05)');
      dg.addColorStop(0.5, 'rgba(32,26,22,0.58)');
      dg.addColorStop(1, 'rgba(30,24,20,0.12)');
      ctx.fillStyle = dg;
      ctx.fillRect(24, size * 0.18, size - 48, 56);
      // Tape residue strips
      ctx.fillStyle = 'rgba(130,115,82,0.34)';
      ctx.fillRect(64, size * 0.44, 130, 22);
      // Faint chalk silhouette contour
      ctx.strokeStyle = 'rgba(195,195,188,0.34)';
      ctx.lineWidth = 5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(size * 0.68, size * 0.48, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(size * 0.62, size * 0.54);
      ctx.lineTo(size * 0.55, size * 0.82);
      ctx.lineTo(size * 0.81, size * 0.82);
      ctx.lineTo(size * 0.74, size * 0.54);
      ctx.stroke();
      ctx.setLineDash([]);
      // Subtle footprints
      ctx.fillStyle = 'rgba(26,24,22,0.42)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(90 + i * 44, size * 0.75 + (i % 2) * 24, 14, 7, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      addNoise(ctx, size, 24, 1010);
      break;
    }

    case 'M11': {
      // Ceiling & insulated pipes with red valve & grille
      ctx.fillStyle = '#2b2d30';
      ctx.fillRect(0, 0, size, size);
      // Yellowed insulated pipe horizontal
      const pg = ctx.createLinearGradient(0, 110, 0, 210);
      pg.addColorStop(0, '#6e6854');
      pg.addColorStop(0.4, '#928a70');
      pg.addColorStop(1, '#3d392e');
      ctx.fillStyle = pg;
      ctx.fillRect(0, 110, size, 96);
      // Wire mesh bands
      ctx.strokeStyle = 'rgba(35,35,38,0.55)';
      ctx.lineWidth = 2;
      for (let x = 0; x < size; x += 28) {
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
      ctx.arc(size * 0.5, size * 0.64, 52, 0, Math.PI * 2);
      ctx.stroke();
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(size * 0.5 - Math.cos(ang) * 52, size * 0.64 - Math.sin(ang) * 52);
        ctx.lineTo(size * 0.5 + Math.cos(ang) * 52, size * 0.64 + Math.sin(ang) * 52);
        ctx.stroke();
      }
      addNoise(ctx, size, 22, 1111);
      break;
    }

    case 'M12': {
      // Three floor styles side-by-side: Terrazzo, Dark Epoxy with yellow X, Steel Grating
      const third = size / 3;
      // 1) Terrazzo
      ctx.fillStyle = '#6f7270';
      ctx.fillRect(0, 0, third, size);
      for (let i = 0; i < 600; i++) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(195,194,185,0.45)' : 'rgba(42,44,44,0.55)';
        ctx.fillRect(rng() * third, rng() * size, 3 + rng() * 4, 3 + rng() * 4);
      }
      ctx.fillStyle = '#9c863a';
      ctx.fillRect(third * 0.42, 0, 14, size);

      // 2) Dark Epoxy
      ctx.fillStyle = '#383e42';
      ctx.fillRect(third, 0, third, size);
      ctx.strokeStyle = '#9e8836';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(third + 16, 40);
      ctx.lineTo(third * 2 - 16, size - 40);
      ctx.moveTo(third * 2 - 16, 40);
      ctx.lineTo(third + 16, size - 40);
      ctx.stroke();

      // 3) Steel grating
      ctx.fillStyle = '#0d0e10';
      ctx.fillRect(third * 2, 0, third, size);
      ctx.strokeStyle = '#5a5650';
      ctx.lineWidth = 5;
      for (let x = third * 2; x <= size; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, size);
        ctx.stroke();
      }
      for (let y = 0; y <= size; y += 20) {
        ctx.beginPath();
        ctx.moveTo(third * 2, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
      addNoise(ctx, size, 18, 1212);
      break;
    }
  }
  return canvas;
}

export interface LabMaterialLibrary {
  concrete: THREE.MeshStandardMaterial;
  concreteBlue: THREE.MeshStandardMaterial;
  tileOffWhite: THREE.MeshStandardMaterial;
  tileHalfWall: THREE.MeshStandardMaterial;
  dormWainscot: THREE.MeshStandardMaterial;
  whiteLabTile: THREE.MeshStandardMaterial;
  steelBlast: THREE.MeshStandardMaterial;
  oliveDoor: THREE.MeshStandardMaterial;
  glassBlock: THREE.MeshStandardMaterial;
  paper: THREE.MeshStandardMaterial;
  oldMirror: THREE.MeshStandardMaterial;
  frostStainless: THREE.MeshStandardMaterial;
  bioMembrane: THREE.MeshStandardMaterial;
  acousticFoam: THREE.MeshStandardMaterial;
  carvedPlaster: THREE.MeshStandardMaterial;
  stickyWall: THREE.MeshStandardMaterial;
  terrazzoFloor: THREE.MeshStandardMaterial;
  terrazzoGreenFloor: THREE.MeshStandardMaterial;
  epoxyFloor: THREE.MeshStandardMaterial;
  steelGrating: THREE.MeshStandardMaterial;
  blackMarble: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  rustedMetal: THREE.MeshStandardMaterial;
  brassMetal: THREE.MeshStandardMaterial;
  woodWorn: THREE.MeshStandardMaterial;
  insulationPipe: THREE.MeshStandardMaterial;
  redValve: THREE.MeshStandardMaterial;
  hazardYellow: THREE.MeshStandardMaterial;
  fabricPale: THREE.MeshStandardMaterial;
  leatherOld: THREE.MeshStandardMaterial;
  amberPlastic: THREE.MeshStandardMaterial;
  glassJar: THREE.MeshStandardMaterial;
  crtStatic: THREE.MeshStandardMaterial;
  crtCorridor: THREE.MeshStandardMaterial;
  contactShadowTex: THREE.CanvasTexture;
  mistPuffTex: THREE.CanvasTexture;
  dustMoteTex: THREE.CanvasTexture;
  textures: THREE.Texture[];
  materials: THREE.Material[];
  dispose: () => void;
}

function makeTiledTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeDormWainscotCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  // Top concrete
  ctx.drawImage(drawMaterialCardCanvas('M01', size), 0, 0);
  // Lower 42% dark green wainscot
  const splitY = Math.floor(size * 0.58);
  ctx.fillStyle = '#2d453b';
  ctx.fillRect(0, splitY, size, size - splitY);
  // Worn yellow safety stripe
  ctx.fillStyle = '#a38d3c';
  ctx.fillRect(0, splitY - 14, size, 16);
  // Scuffs and grime along bottom
  const g = ctx.createLinearGradient(0, size * 0.85, 0, size);
  g.addColorStop(0, 'rgba(18,20,18,0)');
  g.addColorStop(1, 'rgba(14,16,15,0.68)');
  ctx.fillStyle = g;
  ctx.fillRect(0, size * 0.85, size, size * 0.15);
  addNoise(ctx, size, 18, 2101);
  return c;
}

function makeTileHalfWallCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  ctx.drawImage(drawMaterialCardCanvas('M01', size), 0, 0);
  const splitY = Math.floor(size * 0.58);
  const tileCanvas = drawMaterialCardCanvas('M02', size);
  ctx.drawImage(tileCanvas, 0, splitY, size, size - splitY, 0, splitY, size, size - splitY);
  ctx.fillStyle = '#2a2d2b';
  ctx.fillRect(0, splitY - 3, size, 6);
  return c;
}

function makeWhiteLabTileCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  ctx.fillStyle = '#c4c7c4';
  ctx.fillRect(0, 0, size, size);
  const step = size / 6;
  ctx.strokeStyle = '#6c706e';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(size, i * step);
    ctx.stroke();
  }
  // Green chemical waist band
  ctx.fillStyle = '#386b59';
  ctx.fillRect(0, size * 0.56, size, 24);
  addNoise(ctx, size, 14, 4101);
  return c;
}

function makeAcousticFoamCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  ctx.fillStyle = '#292c30';
  ctx.fillRect(0, 0, size, size);
  const step = 32;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const g = ctx.createRadialGradient(x + 12, y + 12, 2, x + 16, y + 16, 18);
      g.addColorStop(0, '#464a50');
      g.addColorStop(1, '#181a1d');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, step - 1, step - 1);
    }
  }
  addNoise(ctx, size, 14, 9001);
  return c;
}

function makeCarvedPlasterCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const rng = makeRng(2020);
  ctx.fillStyle = '#8b8b86';
  ctx.fillRect(0, 0, size, size);
  // Peeling sheets revealing grey plaster underneath
  ctx.fillStyle = '#b9b7ae';
  ctx.fillRect(0, 0, size, size * 0.72);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = '#6c6d6a';
    ctx.beginPath();
    const x = rng() * size;
    const y = rng() * size;
    ctx.ellipse(x, y, 24 + rng() * 55, 16 + rng() * 40, rng(), 0, Math.PI * 2);
    ctx.fill();
  }
  // Dense illegible carved grooves
  ctx.strokeStyle = 'rgba(34,34,36,0.68)';
  for (let i = 0; i < 240; i++) {
    const x = 16 + rng() * (size - 32);
    const y = 32 + rng() * (size - 64);
    ctx.lineWidth = 1 + rng() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 26, y + (rng() - 0.5) * 18);
    ctx.stroke();
  }
  // One faint dark-red tip at end of a groove cluster
  const rg = ctx.createRadialGradient(size * 0.52, size * 0.56, 2, size * 0.52, size * 0.56, 28);
  rg.addColorStop(0, 'rgba(115,32,28,0.65)');
  rg.addColorStop(1, 'rgba(115,32,28,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(size * 0.44, size * 0.48, 80, 80);
  addNoise(ctx, size, 18, 2021);
  return c;
}

function makeStickyWallCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const rng = makeRng(1313);
  ctx.fillStyle = '#31363c';
  ctx.fillRect(0, 0, size, size);
  const colors = ['#c7b56a', '#8aa3a8', '#b88276', '#9ea882', '#d2c8a2'];
  for (let i = 0; i < 95; i++) {
    ctx.save();
    const x = 30 + rng() * (size - 60);
    const y = 30 + rng() * (size - 60);
    ctx.translate(x, y);
    ctx.rotate((rng() - 0.5) * 0.25);
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    ctx.fillRect(-14, -14, 28, 28);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(-14, 12, 28, 3);
    ctx.restore();
  }
  addNoise(ctx, size, 14, 1314);
  return c;
}

function makeTerrazzoCanvas(tint: 'grey' | 'green', size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const rng = makeRng(tint === 'green' ? 5501 : 5502);
  ctx.fillStyle = tint === 'green' ? '#2c3d35' : '#616462';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1400; i++) {
    const pick = rng();
    ctx.fillStyle =
      pick > 0.65
        ? 'rgba(186,185,175,0.42)'
        : pick > 0.3
          ? 'rgba(42,44,44,0.48)'
          : 'rgba(125,112,92,0.38)';
    ctx.fillRect(rng() * size, rng() * size, 2 + rng() * 5, 2 + rng() * 5);
  }
  // Subtle slab joints
  ctx.strokeStyle = 'rgba(28,30,30,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo((i * size) / 4, 0);
    ctx.lineTo((i * size) / 4, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, (i * size) / 4);
    ctx.lineTo(size, (i * size) / 4);
    ctx.stroke();
  }
  addNoise(ctx, size, 14, 5503);
  return c;
}

function makeEpoxyCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const rng = makeRng(6601);
  ctx.fillStyle = '#383e43';
  ctx.fillRect(0, 0, size, size);
  // Subtle micro-cracks & wear
  ctx.strokeStyle = 'rgba(20,24,27,0.45)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 30; i++) {
    const x = rng() * size;
    const y = rng() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 80, y + (rng() - 0.5) * 80);
    ctx.stroke();
  }
  addNoise(ctx, size, 16, 6602);
  return c;
}

function makeGratingCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  ctx.fillStyle = '#090a0c';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#5c554c';
  ctx.lineWidth = 6;
  const step = 32;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  addNoise(ctx, size, 22, 6603);
  return c;
}

function makeBlackMarbleCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const rng = makeRng(2121);
  ctx.fillStyle = '#121316';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(195,198,205,0.22)';
  for (let i = 0; i < 20; i++) {
    let x = rng() * size;
    let y = rng() * size;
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
  addNoise(ctx, size, 10, 2122);
  return c;
}

function makeFrostStainlessCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const rng = makeRng(1717);
  ctx.fillStyle = '#6c7982';
  ctx.fillRect(0, 0, size, size);
  // Frost blooms
  for (let i = 0; i < 40; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 20 + rng() * 65;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(215,235,248,0.62)');
    g.addColorStop(0.6, 'rgba(165,205,228,0.28)');
    g.addColorStop(1, 'rgba(165,205,228,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  addNoise(ctx, size, 16, 1718);
  return c;
}

function makeCrtCanvas(mode: 'static' | 'corridor', size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const rng = makeRng(mode === 'static' ? 1301 : 1302);
  if (mode === 'static') {
    ctx.fillStyle = '#384652';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 3) {
      for (let x = 0; x < size; x += 6) {
        const v = Math.floor(70 + rng() * 145);
        ctx.fillStyle = `rgb(${v * 0.85}, ${v * 0.95}, ${v})`;
        ctx.fillRect(x, y, 6, 2);
      }
    }
  } else {
    // Low-contrast monochrome corridor camera feed
    ctx.fillStyle = '#18222a';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#6d8da3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size * 0.38, size * 0.38);
    ctx.lineTo(size * 0.62, size * 0.38);
    ctx.lineTo(size, 0);
    ctx.moveTo(0, size);
    ctx.lineTo(size * 0.38, size * 0.62);
    ctx.lineTo(size * 0.62, size * 0.62);
    ctx.lineTo(size, size);
    ctx.stroke();
    // Light cones on feed
    const cg = ctx.createRadialGradient(size * 0.5, size * 0.5, 4, size * 0.5, size * 0.5, 76);
    cg.addColorStop(0, 'rgba(170,210,235,0.65)');
    cg.addColorStop(1, 'rgba(170,210,235,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 4) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(0, y, size, 2);
    }
  }
  return c;
}

function makeRadialSprite(innerColor: string, outerColor: string, size = 128): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.55, outerColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLabMaterialLibrary(maxAnisotropy: number): LabMaterialLibrary {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const tM01 = trackTex(makeTiledTexture(drawMaterialCardCanvas('M01'), 2, 1, maxAnisotropy));
  const tM02 = trackTex(makeTiledTexture(drawMaterialCardCanvas('M02'), 2, 1, maxAnisotropy));
  const tM03 = trackTex(makeTiledTexture(drawMaterialCardCanvas('M03'), 1, 1, maxAnisotropy));
  const tM04 = trackTex(makeTiledTexture(drawMaterialCardCanvas('M04'), 2, 1, maxAnisotropy));
  const tM05 = trackTex(makeTiledTexture(drawMaterialCardCanvas('M05'), 1, 1, maxAnisotropy));
  const tM06 = trackTex(makeTiledTexture(drawMaterialCardCanvas('M06'), 1, 1, maxAnisotropy));
  const tM07 = trackTex(makeTiledTexture(drawMaterialCardCanvas('M07'), 2, 1, maxAnisotropy));
  const tDorm = trackTex(makeTiledTexture(makeDormWainscotCanvas(), 3, 1, maxAnisotropy));
  const tHalfTile = trackTex(makeTiledTexture(makeTileHalfWallCanvas(), 2, 1, maxAnisotropy));
  const tWhiteLab = trackTex(makeTiledTexture(makeWhiteLabTileCanvas(), 3, 1, maxAnisotropy));
  const tFoam = trackTex(makeTiledTexture(makeAcousticFoamCanvas(), 2, 2, maxAnisotropy));
  const tCarved = trackTex(makeTiledTexture(makeCarvedPlasterCanvas(), 1, 1, maxAnisotropy));
  const tSticky = trackTex(makeTiledTexture(makeStickyWallCanvas(), 1, 1, maxAnisotropy));
  const tFrost = trackTex(makeTiledTexture(makeFrostStainlessCanvas(), 2, 1, maxAnisotropy));
  const tTerrazzo = trackTex(makeTiledTexture(makeTerrazzoCanvas('grey'), 4, 4, maxAnisotropy));
  const tTerrazzoGreen = trackTex(makeTiledTexture(makeTerrazzoCanvas('green'), 6, 2, maxAnisotropy));
  const tEpoxy = trackTex(makeTiledTexture(makeEpoxyCanvas(), 4, 4, maxAnisotropy));
  const tGrating = trackTex(makeTiledTexture(makeGratingCanvas(), 3, 6, maxAnisotropy));
  const tMarble = trackTex(makeTiledTexture(makeBlackMarbleCanvas(), 2, 6, maxAnisotropy));
  const tCrtStatic = trackTex(makeTiledTexture(makeCrtCanvas('static'), 1, 1, maxAnisotropy));
  const tCrtCorridor = trackTex(makeTiledTexture(makeCrtCanvas('corridor'), 1, 1, maxAnisotropy));

  const contactShadowTex = trackTex(makeRadialSprite('rgba(0,0,0,0.72)', 'rgba(0,0,0,0.22)'));
  const mistPuffTex = trackTex(makeRadialSprite('rgba(218,228,225,0.45)', 'rgba(180,196,192,0.16)'));
  const dustMoteTex = trackTex(makeRadialSprite('rgba(245,238,220,0.85)', 'rgba(210,205,190,0.15)', 64));

  const lib: LabMaterialLibrary = {
    concrete: trackMat(new THREE.MeshStandardMaterial({ map: tM01, roughness: 0.92, metalness: 0.04 })),
    concreteBlue: trackMat(new THREE.MeshStandardMaterial({ map: tM01, color: 0x8ea2b8, roughness: 0.88, metalness: 0.06 })),
    tileOffWhite: trackMat(new THREE.MeshStandardMaterial({ map: tM02, roughness: 0.74, metalness: 0.05 })),
    tileHalfWall: trackMat(new THREE.MeshStandardMaterial({ map: tHalfTile, roughness: 0.84, metalness: 0.04 })),
    dormWainscot: trackMat(new THREE.MeshStandardMaterial({ map: tDorm, roughness: 0.86, metalness: 0.05 })),
    whiteLabTile: trackMat(new THREE.MeshStandardMaterial({ map: tWhiteLab, roughness: 0.58, metalness: 0.08 })),
    steelBlast: trackMat(new THREE.MeshStandardMaterial({ map: tM03, roughness: 0.52, metalness: 0.68 })),
    oliveDoor: trackMat(new THREE.MeshStandardMaterial({ color: 0x45523b, roughness: 0.68, metalness: 0.35 })),
    glassBlock: trackMat(new THREE.MeshStandardMaterial({ map: tM04, roughness: 0.28, metalness: 0.14, emissive: 0x161d21, emissiveIntensity: 0.4 })),
    paper: trackMat(new THREE.MeshStandardMaterial({ map: tM05, roughness: 0.94, metalness: 0.0 })),
    oldMirror: trackMat(new THREE.MeshStandardMaterial({ map: tM06, roughness: 0.18, metalness: 0.92 })),
    frostStainless: trackMat(new THREE.MeshStandardMaterial({ map: tFrost, roughness: 0.32, metalness: 0.72 })),
    bioMembrane: trackMat(new THREE.MeshStandardMaterial({ map: tM07, roughness: 0.44, metalness: 0.08 })),
    acousticFoam: trackMat(new THREE.MeshStandardMaterial({ map: tFoam, roughness: 0.96, metalness: 0.0 })),
    carvedPlaster: trackMat(new THREE.MeshStandardMaterial({ map: tCarved, roughness: 0.92, metalness: 0.02 })),
    stickyWall: trackMat(new THREE.MeshStandardMaterial({ map: tSticky, roughness: 0.88, metalness: 0.02 })),
    terrazzoFloor: trackMat(new THREE.MeshStandardMaterial({ map: tTerrazzo, roughness: 0.72, metalness: 0.08 })),
    terrazzoGreenFloor: trackMat(new THREE.MeshStandardMaterial({ map: tTerrazzoGreen, roughness: 0.42, metalness: 0.16 })),
    epoxyFloor: trackMat(new THREE.MeshStandardMaterial({ map: tEpoxy, roughness: 0.46, metalness: 0.14 })),
    steelGrating: trackMat(new THREE.MeshStandardMaterial({ map: tGrating, roughness: 0.62, metalness: 0.74 })),
    blackMarble: trackMat(new THREE.MeshStandardMaterial({ map: tMarble, roughness: 0.16, metalness: 0.42 })),
    darkMetal: trackMat(new THREE.MeshStandardMaterial({ color: 0x2b2f34, roughness: 0.52, metalness: 0.74 })),
    rustedMetal: trackMat(new THREE.MeshStandardMaterial({ color: 0x563d31, roughness: 0.78, metalness: 0.48 })),
    brassMetal: trackMat(new THREE.MeshStandardMaterial({ color: 0x9b8248, roughness: 0.34, metalness: 0.84 })),
    woodWorn: trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4734, roughness: 0.84, metalness: 0.04 })),
    insulationPipe: trackMat(new THREE.MeshStandardMaterial({ color: 0x827a64, roughness: 0.92, metalness: 0.06 })),
    redValve: trackMat(new THREE.MeshStandardMaterial({ color: 0x8f2d27, roughness: 0.46, metalness: 0.42 })),
    hazardYellow: trackMat(new THREE.MeshStandardMaterial({ color: 0xa68d38, roughness: 0.78, metalness: 0.06 })),
    fabricPale: trackMat(new THREE.MeshStandardMaterial({ color: 0xaba79c, roughness: 0.94, metalness: 0.0 })),
    leatherOld: trackMat(new THREE.MeshStandardMaterial({ color: 0x453123, roughness: 0.76, metalness: 0.06 })),
    amberPlastic: trackMat(new THREE.MeshStandardMaterial({ color: 0x8c5624, roughness: 0.42, metalness: 0.08 })),
    glassJar: trackMat(new THREE.MeshStandardMaterial({ color: 0x9bb3a7, roughness: 0.2, metalness: 0.15, transparent: true, opacity: 0.56 })),
    crtStatic: trackMat(new THREE.MeshStandardMaterial({ map: tCrtStatic, emissive: 0x7ba4bf, emissiveMap: tCrtStatic, emissiveIntensity: 0.95, roughness: 0.25 })),
    crtCorridor: trackMat(new THREE.MeshStandardMaterial({ map: tCrtCorridor, emissive: 0x7eb2d1, emissiveMap: tCrtCorridor, emissiveIntensity: 1.05, roughness: 0.25 })),
    contactShadowTex,
    mistPuffTex,
    dustMoteTex,
    textures,
    materials,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };

  return lib;
}

const previewCache = new Map<MaterialId, string>();

export function getMaterialCardPreviewUrl(id: MaterialId): string {
  const cached = previewCache.get(id);
  if (cached) return cached;
  const url = drawMaterialCardCanvas(id, 384).toDataURL('image/png');
  previewCache.set(id, url);
  return url;
}
