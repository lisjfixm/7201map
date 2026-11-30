import * as THREE from 'three';
import type { MaterialId } from '../data/laboratoryData';
import type { QualityProfile } from './qualityConfig';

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
  concrete: THREE.MeshPhysicalMaterial;
  concreteBlue: THREE.MeshPhysicalMaterial;
  tileOffWhite: THREE.MeshPhysicalMaterial;
  tileHalfWall: THREE.MeshPhysicalMaterial;
  dormWainscot: THREE.MeshPhysicalMaterial;
  oliveKickWall: THREE.MeshPhysicalMaterial;
  bathroomTileWall: THREE.MeshPhysicalMaterial;
  whiteLabTile: THREE.MeshPhysicalMaterial;
  steelBlast: THREE.MeshPhysicalMaterial;
  oliveDoor: THREE.MeshPhysicalMaterial;
  glassBlock: THREE.MeshPhysicalMaterial;
  paper: THREE.MeshStandardMaterial;
  oldMirror: THREE.MeshPhysicalMaterial;
  frostStainless: THREE.MeshPhysicalMaterial;
  bioMembrane: THREE.MeshPhysicalMaterial;
  acousticFoam: THREE.MeshStandardMaterial;
  carvedPlaster: THREE.MeshStandardMaterial;
  stickyWall: THREE.MeshStandardMaterial;
  terrazzoFloor: THREE.MeshPhysicalMaterial;
  terrazzoGreenFloor: THREE.MeshPhysicalMaterial;
  epoxyFloor: THREE.MeshPhysicalMaterial;
  steelGrating: THREE.MeshPhysicalMaterial;
  blackMarble: THREE.MeshPhysicalMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  rustedMetal: THREE.MeshStandardMaterial;
  brassMetal: THREE.MeshPhysicalMaterial;
  woodWorn: THREE.MeshStandardMaterial;
  insulationPipe: THREE.MeshStandardMaterial;
  redValve: THREE.MeshPhysicalMaterial;
  hazardYellow: THREE.MeshStandardMaterial;
  fabricPale: THREE.MeshPhysicalMaterial;
  leatherOld: THREE.MeshPhysicalMaterial;
  amberPlastic: THREE.MeshPhysicalMaterial;
  glassJar: THREE.MeshPhysicalMaterial;
  crtStatic: THREE.MeshStandardMaterial;
  crtCorridor: THREE.MeshStandardMaterial;
  // Enhanced PBR detail & narrative dressing materials
  puddleWater: THREE.MeshPhysicalMaterial;
  puddleWetRim: THREE.MeshStandardMaterial;
  puddleRippleNormal: THREE.DataTexture;
  firePlacardMat: THREE.MeshStandardMaterial;
  electricalBoxMat: THREE.MeshStandardMaterial;
  serverRackMat: THREE.MeshStandardMaterial;
  ventGrilleMat: THREE.MeshStandardMaterial;
  baseboardMat: THREE.MeshStandardMaterial;
  cableRubberMat: THREE.MeshStandardMaterial;
  copperWireMat: THREE.MeshStandardMaterial;
  cardboardMat: THREE.MeshStandardMaterial;
  worktopEpoxyMat: THREE.MeshPhysicalMaterial;
  stainlessCartMat: THREE.MeshPhysicalMaterial;
  reagentLiquidCyan: THREE.MeshPhysicalMaterial;
  reagentLiquidAmber: THREE.MeshPhysicalMaterial;
  reagentLiquidCrimson: THREE.MeshPhysicalMaterial;
  bulkheadGlowWarm: THREE.MeshStandardMaterial;
  bulkheadGlowRed: THREE.MeshStandardMaterial;
  bulkheadGlowCold: THREE.MeshStandardMaterial;
  // Z22–Z29 puzzle room specialized PBR materials
  yellowValve: THREE.MeshPhysicalMaterial;
  greenValve: THREE.MeshPhysicalMaterial;
  antiSlipSteel: THREE.MeshPhysicalMaterial;
  rubberMatting: THREE.MeshStandardMaterial;
  corkBoardMat: THREE.MeshStandardMaterial;
  pipeDiagramMat: THREE.MeshStandardMaterial;
  woodFloorOld: THREE.MeshStandardMaterial;
  stoneWeathered: THREE.MeshPhysicalMaterial;
  wireCageMat: THREE.MeshStandardMaterial;
  puddleSheenTex: THREE.CanvasTexture;
  contactShadowTex: THREE.CanvasTexture;
  mistPuffTex: THREE.CanvasTexture;
  dustMoteTex: THREE.CanvasTexture;
  /** Shared fixed-opacity floor scuff/stain decal material (F-18). */
  scuffDecalMat: THREE.MeshBasicMaterial;
  /** Bucketed shared soft contact-shadow material for the given opacity. */
  getContactShadowMat: (opacity: number) => THREE.MeshBasicMaterial;
  textures: THREE.Texture[];
  materials: THREE.Material[];
  applyQualityProfile: (profile: QualityProfile) => void;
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

/**
 * Generates paired tangent-space NormalMap and calibrated linear RoughnessMap directly
 * from a procedural albedo canvas using Sobel elevation gradients. Runs at 256px for instant startup.
 */
function derivePbrMaps(
  sourceCanvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  options: {
    normalStrength: number;
    roughnessMin: number;
    roughnessMax: number;
    invertRoughness?: boolean;
  },
): { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture; aoMap: THREE.DataTexture } {
  const size = 256;
  const tmp = document.createElement('canvas');
  tmp.width = size;
  tmp.height = size;
  const ctx = tmp.getContext('2d')!;
  ctx.drawImage(sourceCanvas, 0, 0, size, size);
  const src = ctx.getImageData(0, 0, size, size).data;

  const height = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const r = src[i * 4];
    const g = src[i * 4 + 1];
    const b = src[i * 4 + 2];
    height[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  const normalData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const aoData = new Uint8Array(size * size * 4);
  const s = options.normalStrength;
  const rMin = options.roughnessMin;
  const rSpan = options.roughnessMax - options.roughnessMin;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) & (size - 1);
    const yp = (y + 1) & (size - 1);
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) & (size - 1);
      const xp = (x + 1) & (size - 1);

      const tl = height[ym * size + xm];
      const tc = height[ym * size + x];
      const tr = height[ym * size + xp];
      const ml = height[y * size + xm];
      const mc = height[y * size + x];
      const mr = height[y * size + xp];
      const bl = height[yp * size + xm];
      const bc = height[yp * size + x];
      const br = height[yp * size + xp];

      const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * s;
      const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * s;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      normalData[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 3] = 255;

      // Darker crevices/grout/rust become rougher; brighter glazed faces become smoother
      const t = options.invertRoughness ? mc : 1 - mc;
      const rv = Math.max(0, Math.min(255, Math.round((rMin + t * rSpan) * 255)));
      roughData[idx] = rv;
      roughData[idx + 1] = rv;
      roughData[idx + 2] = rv;
      roughData[idx + 3] = 255;

      // Local crevice ambient occlusion: recessed pores, tile grout, and formwork seams darken gently
      const neighborAvg = (tl + tc + tr + ml + mr + bl + bc + br) * 0.125;
      const cavity = Math.max(0, neighborAvg - mc) * 2.2;
      const aoVal = Math.max(0.36, Math.min(1.0, 0.72 + mc * 0.34 - cavity));
      const av = Math.round(aoVal * 255);
      aoData[idx] = av;
      aoData[idx + 1] = av;
      aoData[idx + 2] = av;
      aoData[idx + 3] = 255;
    }
  }

  const normalMap = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat);
  normalMap.flipY = true;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeatX, repeatY);
  normalMap.anisotropy = maxAnisotropy;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.flipY = true;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  const aoMap = new THREE.DataTexture(aoData, size, size, THREE.RGBAFormat);
  aoMap.flipY = true;
  aoMap.wrapS = THREE.RepeatWrapping;
  aoMap.wrapT = THREE.RepeatWrapping;
  aoMap.repeat.set(repeatX, repeatY);
  aoMap.anisotropy = maxAnisotropy;
  aoMap.needsUpdate = true;

  return { normalMap, roughnessMap, aoMap };
}

/** Procedural soft water ripple normal map for reflective floor puddles */
function createWaterRippleNormalMap(size = 128): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const dx = (Math.cos(u * 3 + Math.sin(v * 2)) * 0.14 + Math.cos(u * 5 - v * 3) * 0.08);
      const dy = (Math.sin(v * 3 + Math.cos(u * 2)) * 0.14 + Math.sin(v * 5 + u * 2) * 0.08);
      const dz = 1.0;
      const inv = 1 / Math.hypot(dx, dy, dz);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((dx * inv * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

function makeDormWainscotCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  ctx.drawImage(drawMaterialCardCanvas('M01', size), 0, 0);
  const splitY = Math.floor(size * 0.58);
  ctx.fillStyle = '#2d453b';
  ctx.fillRect(0, splitY, size, size - splitY);
  ctx.fillStyle = '#a38d3c';
  ctx.fillRect(0, splitY - 14, size, 16);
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

/** Desaturated rough concrete upper + lower 1.1m olive-grey kick-paint band (Z30/Z31 7201map lock) */
function makeOliveKickWallCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const rng = makeRng(7201);
  // Upper rough concrete (top ~59% of 2.7m wall)
  ctx.drawImage(drawMaterialCardCanvas('M01', size), 0, 0);
  // Lower 1.1m / 2.7m = 40.7% desaturated olive-grey kick-paint band
  const splitY = Math.floor(size * 0.59);
  ctx.fillStyle = '#474c45';
  ctx.fillRect(0, splitY, size, size - splitY);
  // Matte painted top border seam (no bright yellow stripe)
  ctx.fillStyle = '#323630';
  ctx.fillRect(0, splitY - 2, size, 5);
  // Subtle paint roller streaks & vertical damp marks
  for (let i = 0; i < 28; i++) {
    const sx = rng() * size;
    const sw = 6 + rng() * 18;
    const sh = 24 + rng() * (size - splitY - 16);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(30,33,29,0.24)' : 'rgba(92,96,86,0.14)';
    ctx.fillRect(sx, splitY + 4, sw, sh);
  }
  // Baseboard shoe scuffs & floor-edge grime
  const baseGrad = ctx.createLinearGradient(0, size * 0.84, 0, size);
  baseGrad.addColorStop(0, 'rgba(20,22,20,0)');
  baseGrad.addColorStop(1, 'rgba(18,20,18,0.58)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, size * 0.84, size, size * 0.16);
  addNoise(ctx, size, 18, 7202);
  return c;
}

/** Lower 1.6m desaturated white ceramic tile (dark grout, yellowed edges, mold decals) + upper concrete (Z32) */
function makeBathroomTileWallCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const rng = makeRng(7232);
  // Upper rough concrete (top 1.1m of 2.7m wall -> ~40.7%)
  ctx.drawImage(drawMaterialCardCanvas('M01', size), 0, 0);
  const splitY = Math.floor(size * 0.41);
  // Base dark grout bed
  ctx.fillStyle = '#3f433e';
  ctx.fillRect(0, splitY, size, size - splitY);
  // 15cm-style square desaturated off-white ceramic tiles with crisp thin dark grout
  const cols = 14;
  const tileW = size / cols;
  const rows = Math.ceil((size - splitY) / tileW);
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
  ctx.fillRect(0, splitY - 3, size, 5);
  // Yellowed water scale & mineral drips below tile cap and along lower baseboard
  const topScale = ctx.createLinearGradient(0, splitY, 0, splitY + 46);
  topScale.addColorStop(0, 'rgba(98,88,52,0.42)');
  topScale.addColorStop(1, 'rgba(98,88,52,0)');
  ctx.fillStyle = topScale;
  ctx.fillRect(0, splitY, size, 46);
  const botScale = ctx.createLinearGradient(0, size * 0.78, 0, size);
  botScale.addColorStop(0, 'rgba(84,74,46,0)');
  botScale.addColorStop(0.65, 'rgba(72,64,42,0.38)');
  botScale.addColorStop(1, 'rgba(34,34,26,0.68)');
  ctx.fillStyle = botScale;
  ctx.fillRect(0, size * 0.78, size, size * 0.22);
  // Damp olive-brown mold decal patches along grout seams & damp corners
  for (let i = 0; i < 14; i++) {
    const mx = rng() * size;
    const my = splitY + 12 + rng() * (size - splitY - 20);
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
  addNoise(ctx, size, 16, 7233);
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
  // Grime patches for damp aged depth
  for (let i = 0; i < 10; i++) {
    const gx = rng() * size;
    const gy = rng() * size;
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
    ctx.moveTo((i * size) / 4, 0);
    ctx.lineTo((i * size) / 4, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, (i * size) / 4);
    ctx.lineTo(size, (i * size) / 4);
    ctx.stroke();
  }
  addNoise(ctx, size, 16, 5503);
  return c;
}

function makeEpoxyCanvas(size = 512): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const rng = makeRng(6601);
  ctx.fillStyle = '#383e43';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 16; i++) {
    const x = rng() * size;
    const y = rng() * size;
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
    const x = rng() * size;
    const y = rng() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 90, y + (rng() - 0.5) * 90);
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
  ctx.strokeStyle = 'rgba(195,198,205,0.24)';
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

/** Procedural Fire-Safety Inspection Signage (graphic pictograms & stripes only, zero legible text, zero emoji) */
function makeFirePlacardCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  ctx.fillStyle = '#c8c3b4';
  ctx.fillRect(0, 0, size, size);
  // Top crimson safety header band
  ctx.fillStyle = '#8f2622';
  ctx.fillRect(10, 10, size - 20, 44);
  // Unreadable bold graphic bars inside header
  ctx.fillStyle = '#e5dfd2';
  ctx.fillRect(28, 25, 86, 12);
  ctx.fillRect(126, 25, 94, 12);
  // Diagonal hazard border frame
  ctx.strokeStyle = '#8f2622';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, size - 20, size - 20);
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
  ctx.rect(14, size - 44, size - 28, 24);
  ctx.clip();
  ctx.fillStyle = '#a88d36';
  ctx.fillRect(14, size - 44, size - 28, 24);
  ctx.fillStyle = '#1c1d1f';
  for (let x = -40; x < size + 40; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, size - 44);
    ctx.lineTo(x + 14, size - 44);
    ctx.lineTo(x - 4, size - 20);
    ctx.lineTo(x - 18, size - 20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Aged grime & corner rust
  const grime = ctx.createLinearGradient(0, 0, 0, size);
  grime.addColorStop(0, 'rgba(32,26,20,0.22)');
  grime.addColorStop(0.5, 'rgba(32,26,20,0.04)');
  grime.addColorStop(1, 'rgba(32,26,20,0.34)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 0, size, size);
  addNoise(ctx, size, 18, 8801);
  return c;
}

/** Procedural Electrical Breaker Panel Face */
function makeElectricalBoxCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  ctx.fillStyle = '#4e5459';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#24282c';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, size - 16, size - 16);
  // Recessed inner breaker plate
  ctx.fillStyle = '#25292e';
  ctx.fillRect(28, 72, size - 56, 126);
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
  ctx.moveTo(size * 0.5, 22);
  ctx.lineTo(size * 0.62, 58);
  ctx.lineTo(size * 0.38, 58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#191b1e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#191b1e';
  ctx.beginPath();
  ctx.moveTo(size * 0.51, 31);
  ctx.lineTo(size * 0.46, 44);
  ctx.lineTo(size * 0.51, 44);
  ctx.lineTo(size * 0.49, 54);
  ctx.lineTo(size * 0.55, 41);
  ctx.lineTo(size * 0.5, 41);
  ctx.closePath();
  ctx.fill();
  // Bottom meter dial
  ctx.fillStyle = '#c8c4b4';
  ctx.beginPath();
  ctx.arc(size * 0.3, 224, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8f2622';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(size * 0.3, 224);
  ctx.lineTo(size * 0.3 + 10, 215);
  ctx.stroke();
  addNoise(ctx, size, 22, 8802);
  return c;
}

/** Procedural 19-inch Lab Instrument / Server Cabinet Front Face + Emissive LED Mask */
function makeServerRackCanvases(size = 256): { albedo: HTMLCanvasElement; emissive: HTMLCanvasElement } {
  const [albedo, ctx] = createCanvas(size);
  const [emissive, ectx] = createCanvas(size);
  ctx.fillStyle = '#202429';
  ctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  // 6 rackmount equipment modules
  for (let u = 0; u < 6; u++) {
    const y = 10 + u * 40;
    ctx.fillStyle = u % 2 === 0 ? '#2e333a' : '#262b31';
    ctx.fillRect(14, y, size - 28, 34);
    ctx.strokeStyle = '#14171b';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, y, size - 28, 34);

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
  addNoise(ctx, size, 12, 8803);
  return { albedo, emissive };
}

/** Procedural Louvered Ventilation Grille */
function makeVentGrilleCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  ctx.fillStyle = '#43484d';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#111316';
  ctx.fillRect(16, 16, size - 32, size - 32);
  for (let y = 24; y < size - 24; y += 18) {
    const g = ctx.createLinearGradient(0, y, 0, y + 12);
    g.addColorStop(0, '#6a7076');
    g.addColorStop(0.45, '#464b50');
    g.addColorStop(1, '#181a1d');
    ctx.fillStyle = g;
    ctx.fillRect(20, y, size - 40, 12);
  }
  // Dust streak bleeding downwards
  const dust = ctx.createLinearGradient(0, size * 0.6, 0, size);
  dust.addColorStop(0, 'rgba(18,18,20,0)');
  dust.addColorStop(1, 'rgba(14,14,16,0.58)');
  ctx.fillStyle = dust;
  ctx.fillRect(0, size * 0.6, size, size * 0.4);
  addNoise(ctx, size, 16, 8804);
  return c;
}

function makeWoodGrainCanvas(baseHex: string, darkHex: string, seed: number, size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const rng = makeRng(seed);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.09) * 0.5 + 0.5;
    ctx.fillStyle = rng() > 0.45 ? `rgba(26,18,12,${0.08 + wave * 0.14})` : `rgba(145,112,78,${0.06 + wave * 0.08})`;
    ctx.fillRect(0, y, size, 1 + (rng() > 0.7 ? 1 : 0));
  }
  // Subtle plank join lines
  ctx.strokeStyle = darkHex;
  ctx.lineWidth = 2;
  for (let y = size / 4; y < size; y += size / 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  addNoise(ctx, size, 14, seed + 7);
  return c;
}

function makeAntiSlipSteelCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  ctx.fillStyle = '#31363b';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#5a6168';
  ctx.lineWidth = 3;
  const step = 24;
  for (let y = 8; y < size; y += step) {
    for (let x = 8; x < size; x += step) {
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
    const ox = rng() * size;
    const oy = rng() * size;
    const or = 16 + rng() * 34;
    const g = ctx.createRadialGradient(ox, oy, 2, ox, oy, or);
    g.addColorStop(0, 'rgba(14,16,18,0.52)');
    g.addColorStop(1, 'rgba(14,16,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(ox - or, oy - or, or * 2, or * 2);
  }
  addNoise(ctx, size, 16, 2292);
  return c;
}

function makeCorkBoardCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  const rng = makeRng(2801);
  ctx.fillStyle = '#6c5339';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(42,30,18,0.34)' : 'rgba(150,118,82,0.28)';
    ctx.fillRect(rng() * size, rng() * size, 2 + rng() * 3, 2 + rng() * 3);
  }
  // Three faded unreadable silhouette photographs pinned left to right
  const centers = [size * 0.2, size * 0.5, size * 0.8];
  const tints = ['#8d6f5c', '#6a7c82', '#8a825e'];
  centers.forEach((cx, idx) => {
    ctx.fillStyle = '#cfc7b4';
    ctx.fillRect(cx - 26, size * 0.2, 52, 68);
    ctx.fillStyle = tints[idx];
    ctx.fillRect(cx - 21, size * 0.23, 42, 46);
    // Abstract faceless silhouette
    ctx.fillStyle = 'rgba(28,28,30,0.68)';
    ctx.beginPath();
    ctx.arc(cx, size * 0.31, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 11, size * 0.36, 22, 16);
    // Graphic shape badge color strip beneath photo
    ctx.fillStyle = idx === 0 ? '#9e3b34' : idx === 1 ? '#3b6482' : '#a88c38';
    ctx.fillRect(cx - 18, size * 0.43, 36, 5);
  });
  addNoise(ctx, size, 14, 2802);
  return c;
}

function makePipeDiagramCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  ctx.fillStyle = '#bfb69a';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#383b40';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, size - 20, size - 20);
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
  addNoise(ctx, size, 22, 2204);
  return c;
}

function makeRubberMattingCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  ctx.fillStyle = '#1e2024';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 8) {
    ctx.fillStyle = '#2b2e33';
    ctx.fillRect(0, y, size, 3);
  }
  addNoise(ctx, size, 14, 2304);
  return c;
}

function makeWireCageCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = createCanvas(size);
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(20,22,24,0.18)';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#5a4a3f';
  ctx.lineWidth = 5;
  for (let x = 0; x <= size; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  for (let y = 0; y <= size; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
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

export function createLabMaterialLibrary(
  maxAnisotropy: number,
  isSoftwareGl = false,
): LabMaterialLibrary {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  interface PbrRecord {
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
    baseNormal: number;
    baseEnv: number;
    baseClearcoat: number;
  }
  const pbrRecords: PbrRecord[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(
    m: T,
    pbrMeta?: { baseNormal?: number; baseEnv?: number; baseClearcoat?: number },
  ): T => {
    materials.push(m);
    if (m instanceof THREE.MeshStandardMaterial) {
      pbrRecords.push({
        mat: m,
        baseNormal: pbrMeta?.baseNormal ?? (m.normalMap ? m.normalScale.x : 0),
        baseEnv: pbrMeta?.baseEnv ?? m.envMapIntensity,
        baseClearcoat: pbrMeta?.baseClearcoat ?? (m instanceof THREE.MeshPhysicalMaterial ? m.clearcoat : 0),
      });
    }
    return m;
  };

  const makePbrSet = (
    canvas: HTMLCanvasElement,
    rx: number,
    ry: number,
    pbr: { normalStrength: number; roughnessMin: number; roughnessMax: number; invertRoughness?: boolean },
  ) => {
    const map = trackTex(makeTiledTexture(canvas, rx, ry, maxAnisotropy, true));
    const { normalMap, roughnessMap, aoMap } = derivePbrMaps(canvas, rx, ry, maxAnisotropy, pbr);
    trackTex(normalMap);
    trackTex(roughnessMap);
    trackTex(aoMap);
    return { map, normalMap, roughnessMap, aoMap };
  };

  const cM01 = drawMaterialCardCanvas('M01');
  const cM02 = drawMaterialCardCanvas('M02');
  const cM03 = drawMaterialCardCanvas('M03');
  const cM04 = drawMaterialCardCanvas('M04');
  const cM05 = drawMaterialCardCanvas('M05');
  const cM06 = drawMaterialCardCanvas('M06');
  const cM07 = drawMaterialCardCanvas('M07');
  const cDorm = makeDormWainscotCanvas();
  const cOliveKick = makeOliveKickWallCanvas();
  const cBathTile = makeBathroomTileWallCanvas();
  const cHalfTile = makeTileHalfWallCanvas();
  const cWhiteLab = makeWhiteLabTileCanvas();
  const cFoam = makeAcousticFoamCanvas();
  const cCarved = makeCarvedPlasterCanvas();
  const cSticky = makeStickyWallCanvas();
  const cFrost = makeFrostStainlessCanvas();
  const cTerrazzo = makeTerrazzoCanvas('grey');
  const cTerrazzoGreen = makeTerrazzoCanvas('green');
  const cEpoxy = makeEpoxyCanvas();
  const cGrating = makeGratingCanvas();
  const cMarble = makeBlackMarbleCanvas();

  const pM01 = makePbrSet(cM01, 2, 1, { normalStrength: 2.2, roughnessMin: 0.72, roughnessMax: 0.98 });
  const pM02 = makePbrSet(cM02, 2, 1, { normalStrength: 2.4, roughnessMin: 0.34, roughnessMax: 0.88 });
  const pM03 = makePbrSet(cM03, 1, 1, { normalStrength: 2.6, roughnessMin: 0.28, roughnessMax: 0.84 });
  const pM04 = makePbrSet(cM04, 2, 1, { normalStrength: 2.2, roughnessMin: 0.14, roughnessMax: 0.65 });
  const tM05 = trackTex(makeTiledTexture(cM05, 1, 1, maxAnisotropy));
  const pM06 = makePbrSet(cM06, 1, 1, { normalStrength: 1.4, roughnessMin: 0.08, roughnessMax: 0.62 });
  const pM07 = makePbrSet(cM07, 2, 1, { normalStrength: 2.8, roughnessMin: 0.22, roughnessMax: 0.78 });
  const pDorm = makePbrSet(cDorm, 3, 1, { normalStrength: 1.9, roughnessMin: 0.54, roughnessMax: 0.96 });
  const pOliveKick = makePbrSet(cOliveKick, 2, 1, { normalStrength: 1.9, roughnessMin: 0.64, roughnessMax: 0.96 });
  const pBathTile = makePbrSet(cBathTile, 2, 1, { normalStrength: 1.35, roughnessMin: 0.34, roughnessMax: 0.90 });
  const pHalfTile = makePbrSet(cHalfTile, 2, 1, { normalStrength: 2.2, roughnessMin: 0.42, roughnessMax: 0.94 });
  const pWhiteLab = makePbrSet(cWhiteLab, 3, 1, { normalStrength: 2.0, roughnessMin: 0.24, roughnessMax: 0.78 });
  const pFoam = makePbrSet(cFoam, 2, 2, { normalStrength: 2.8, roughnessMin: 0.86, roughnessMax: 1.0 });
  const pCarved = makePbrSet(cCarved, 1, 1, { normalStrength: 2.6, roughnessMin: 0.76, roughnessMax: 0.98 });
  const tSticky = trackTex(makeTiledTexture(cSticky, 1, 1, maxAnisotropy));
  const pFrost = makePbrSet(cFrost, 2, 1, { normalStrength: 1.8, roughnessMin: 0.2, roughnessMax: 0.72 });
  const pTerrazzo = makePbrSet(cTerrazzo, 4, 4, { normalStrength: 1.6, roughnessMin: 0.36, roughnessMax: 0.86 });
  const pTerrazzoGreen = makePbrSet(cTerrazzoGreen, 6, 2, { normalStrength: 1.5, roughnessMin: 0.22, roughnessMax: 0.66 });
  const pEpoxy = makePbrSet(cEpoxy, 4, 4, { normalStrength: 1.5, roughnessMin: 0.24, roughnessMax: 0.72 });
  const pGrating = makePbrSet(cGrating, 3, 6, { normalStrength: 3.0, roughnessMin: 0.36, roughnessMax: 0.88 });
  const pMarble = makePbrSet(cMarble, 2, 6, { normalStrength: 1.2, roughnessMin: 0.08, roughnessMax: 0.38 });

  const tCrtStatic = trackTex(makeTiledTexture(makeCrtCanvas('static'), 1, 1, maxAnisotropy));
  const tCrtCorridor = trackTex(makeTiledTexture(makeCrtCanvas('corridor'), 1, 1, maxAnisotropy));

  // New narrative/MEP/fire & Z22–Z29 textures
  const pFirePlacard = makePbrSet(makeFirePlacardCanvas(), 1, 1, { normalStrength: 1.2, roughnessMin: 0.38, roughnessMax: 0.82 });
  const pElecBox = makePbrSet(makeElectricalBoxCanvas(), 1, 1, { normalStrength: 2.2, roughnessMin: 0.34, roughnessMax: 0.84 });
  const serverCanvases = makeServerRackCanvases();
  const pServer = makePbrSet(serverCanvases.albedo, 1, 1, { normalStrength: 2.4, roughnessMin: 0.32, roughnessMax: 0.78 });
  const tServerEmissive = trackTex(makeTiledTexture(serverCanvases.emissive, 1, 1, maxAnisotropy, true));
  const pVent = makePbrSet(makeVentGrilleCanvas(), 1, 1, { normalStrength: 3.2, roughnessMin: 0.42, roughnessMax: 0.92 });
  const pWood = makePbrSet(makeWoodGrainCanvas('#634b35', '#2a1f15', 7711), 2, 2, { normalStrength: 1.6, roughnessMin: 0.62, roughnessMax: 0.92 });
  const pWoodFloor = makePbrSet(makeWoodGrainCanvas('#4c3928', '#1e1610', 7722), 3, 3, { normalStrength: 1.8, roughnessMin: 0.56, roughnessMax: 0.88 });
  const pAntiSlip = makePbrSet(makeAntiSlipSteelCanvas(), 4, 3, { normalStrength: 2.4, roughnessMin: 0.34, roughnessMax: 0.82 });
  const pRubber = makePbrSet(makeRubberMattingCanvas(), 4, 4, { normalStrength: 1.8, roughnessMin: 0.72, roughnessMax: 0.96 });
  const pCork = makePbrSet(makeCorkBoardCanvas(), 1, 1, { normalStrength: 1.4, roughnessMin: 0.76, roughnessMax: 0.96 });
  const pPipeDiag = makePbrSet(makePipeDiagramCanvas(), 1, 1, { normalStrength: 0.9, roughnessMin: 0.58, roughnessMax: 0.88 });
  const tWireCage = trackTex(makeTiledTexture(makeWireCageCanvas(), 3, 2, maxAnisotropy, true));
  const puddleRippleNormal = trackTex(createWaterRippleNormalMap(128));

  const puddleSheenTex = trackTex(makeRadialSprite('rgba(218,238,248,0.85)', 'rgba(155,195,215,0.22)', 128));
  const contactShadowTex = trackTex(makeRadialSprite('rgba(0,0,0,0.78)', 'rgba(0,0,0,0.24)'));
  const mistPuffTex = trackTex(makeRadialSprite('rgba(218,228,225,0.45)', 'rgba(180,196,192,0.16)'));
  const dustMoteTex = trackTex(makeRadialSprite('rgba(245,238,220,0.85)', 'rgba(210,205,190,0.15)', 64));

  // Contact-shadow materials are bucketed by rounded opacity (0.36–0.6 range) so repeated
  // soft shadows share one tracked MeshBasicMaterial instead of allocating one per prop.
  const shadowMatBucket = new Map<number, THREE.MeshBasicMaterial>();
  const getContactShadowMat = (opacity: number): THREE.MeshBasicMaterial => {
    const clamped = Math.max(0.1, Math.min(0.8, Number.isFinite(opacity) ? opacity : 0.48));
    const key = Math.round(clamped / 0.05);
    let mat = shadowMatBucket.get(key);
    if (!mat) {
      mat = trackMat(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          opacity: key * 0.05,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        }),
      );
      shadowMatBucket.set(key, mat);
    }
    return mat;
  };

  const lib: LabMaterialLibrary = {
    concrete: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pM01.map,
        normalMap: pM01.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: pM01.roughnessMap,
        aoMap: pM01.aoMap,
        aoMapIntensity: 0.72,
        roughness: 1.0,
        metalness: 0.04,
        envMapIntensity: 0.85,
      }),
      { baseNormal: 0.95, baseEnv: 0.85 },
    ),
    concreteBlue: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pM01.map,
        normalMap: pM01.normalMap,
        normalScale: new THREE.Vector2(0.92, 0.92),
        roughnessMap: pM01.roughnessMap,
        aoMap: pM01.aoMap,
        aoMapIntensity: 0.7,
        color: 0x90a4ba,
        roughness: 0.95,
        metalness: 0.06,
        envMapIntensity: 0.9,
      }),
      { baseNormal: 0.85, baseEnv: 0.9 },
    ),
    tileOffWhite: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pM02.map,
        normalMap: pM02.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: pM02.roughnessMap,
        roughness: 0.92,
        metalness: 0.05,
        clearcoat: 0.34,
        clearcoatRoughness: 0.34,
        envMapIntensity: 1.05,
      }),
      { baseNormal: 0.95, baseEnv: 1.05, baseClearcoat: 0.34 },
    ),
    tileHalfWall: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pHalfTile.map,
        normalMap: pHalfTile.normalMap,
        normalScale: new THREE.Vector2(0.9, 0.9),
        roughnessMap: pHalfTile.roughnessMap,
        roughness: 0.96,
        metalness: 0.04,
        clearcoat: 0.22,
        clearcoatRoughness: 0.42,
        envMapIntensity: 0.95,
      }),
      { baseNormal: 0.9, baseEnv: 0.95, baseClearcoat: 0.22 },
    ),
    dormWainscot: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pDorm.map,
        normalMap: pDorm.normalMap,
        normalScale: new THREE.Vector2(0.82, 0.82),
        roughnessMap: pDorm.roughnessMap,
        roughness: 0.94,
        metalness: 0.05,
        clearcoat: 0.16,
        clearcoatRoughness: 0.48,
        envMapIntensity: 0.9,
      }),
      { baseNormal: 0.82, baseEnv: 0.9, baseClearcoat: 0.16 },
    ),
    oliveKickWall: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pOliveKick.map,
        normalMap: pOliveKick.normalMap,
        normalScale: new THREE.Vector2(0.88, 0.88),
        roughnessMap: pOliveKick.roughnessMap,
        roughness: 0.94,
        metalness: 0.04,
        clearcoat: 0.1,
        clearcoatRoughness: 0.58,
        envMapIntensity: 0.85,
      }),
      { baseNormal: 0.88, baseEnv: 0.85, baseClearcoat: 0.1 },
    ),
    bathroomTileWall: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pBathTile.map,
        normalMap: pBathTile.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: pBathTile.roughnessMap,
        roughness: 0.82,
        metalness: 0.06,
        clearcoat: 0.42,
        clearcoatRoughness: 0.28,
        envMapIntensity: 1.1,
      }),
      { baseNormal: 0.95, baseEnv: 1.1, baseClearcoat: 0.42 },
    ),
    whiteLabTile: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pWhiteLab.map,
        normalMap: pWhiteLab.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: pWhiteLab.roughnessMap,
        roughness: 0.84,
        metalness: 0.08,
        clearcoat: 0.52,
        clearcoatRoughness: 0.22,
        envMapIntensity: 1.15,
      }),
      { baseNormal: 0.85, baseEnv: 1.15, baseClearcoat: 0.52 },
    ),
    steelBlast: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pM03.map,
        normalMap: pM03.normalMap,
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughnessMap: pM03.roughnessMap,
        roughness: 0.88,
        metalness: 0.72,
        clearcoat: 0.14,
        clearcoatRoughness: 0.44,
        envMapIntensity: 1.25,
      }),
      { baseNormal: 1.05, baseEnv: 1.25, baseClearcoat: 0.14 },
    ),
    oliveDoor: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x45523b,
        normalMap: pM03.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.62,
        metalness: 0.38,
        clearcoat: 0.22,
        clearcoatRoughness: 0.46,
        envMapIntensity: 1.0,
      }),
      { baseNormal: 0.35, baseEnv: 1.0, baseClearcoat: 0.22 },
    ),
    glassBlock: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pM04.map,
        normalMap: pM04.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: pM04.roughnessMap,
        roughness: 0.45,
        metalness: 0.12,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
        ior: 1.5,
        emissive: 0x161d21,
        emissiveIntensity: 0.42,
        envMapIntensity: 1.3,
      }),
      { baseNormal: 0.95, baseEnv: 1.3, baseClearcoat: 0.85 },
    ),
    paper: trackMat(new THREE.MeshStandardMaterial({ map: tM05, roughness: 0.94, metalness: 0.0 })),
    oldMirror: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pM06.map,
        normalMap: pM06.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: pM06.roughnessMap,
        roughness: 0.42,
        metalness: 0.92,
        clearcoat: 0.78,
        clearcoatRoughness: 0.1,
        envMapIntensity: 1.6,
      }),
      { baseNormal: 0.45, baseEnv: 1.6, baseClearcoat: 0.78 },
    ),
    frostStainless: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pFrost.map,
        normalMap: pFrost.normalMap,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughnessMap: pFrost.roughnessMap,
        roughness: 0.65,
        metalness: 0.74,
        clearcoat: 0.48,
        clearcoatRoughness: 0.24,
        envMapIntensity: 1.35,
      }),
      { baseNormal: 0.7, baseEnv: 1.35, baseClearcoat: 0.48 },
    ),
    bioMembrane: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pM07.map,
        normalMap: pM07.normalMap,
        normalScale: new THREE.Vector2(1.2, 1.2),
        roughnessMap: pM07.roughnessMap,
        roughness: 0.62,
        metalness: 0.06,
        clearcoat: 0.72,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.25,
      }),
      { baseNormal: 1.2, baseEnv: 1.25, baseClearcoat: 0.72 },
    ),
    acousticFoam: trackMat(
      new THREE.MeshStandardMaterial({
        map: pFoam.map,
        normalMap: pFoam.normalMap,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: pFoam.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
      }),
      { baseNormal: 1.15, baseEnv: 0.4 },
    ),
    carvedPlaster: trackMat(
      new THREE.MeshStandardMaterial({
        map: pCarved.map,
        normalMap: pCarved.normalMap,
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughnessMap: pCarved.roughnessMap,
        roughness: 0.96,
        metalness: 0.02,
      }),
      { baseNormal: 1.05, baseEnv: 0.65 },
    ),
    stickyWall: trackMat(new THREE.MeshStandardMaterial({ map: tSticky, roughness: 0.88, metalness: 0.02 })),
    terrazzoFloor: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pTerrazzo.map,
        normalMap: pTerrazzo.normalMap,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: pTerrazzo.roughnessMap,
        roughness: 0.82,
        metalness: 0.08,
        clearcoat: 0.32,
        clearcoatRoughness: 0.3,
        envMapIntensity: 1.1,
      }),
      { baseNormal: 0.65, baseEnv: 1.1, baseClearcoat: 0.32 },
    ),
    terrazzoGreenFloor: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pTerrazzoGreen.map,
        normalMap: pTerrazzoGreen.normalMap,
        normalScale: new THREE.Vector2(0.6, 0.6),
        roughnessMap: pTerrazzoGreen.roughnessMap,
        roughness: 0.68,
        metalness: 0.14,
        clearcoat: 0.56,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.3,
      }),
      { baseNormal: 0.6, baseEnv: 1.3, baseClearcoat: 0.56 },
    ),
    epoxyFloor: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pEpoxy.map,
        normalMap: pEpoxy.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: pEpoxy.roughnessMap,
        roughness: 0.68,
        metalness: 0.14,
        clearcoat: 0.52,
        clearcoatRoughness: 0.22,
        envMapIntensity: 1.25,
      }),
      { baseNormal: 0.55, baseEnv: 1.25, baseClearcoat: 0.52 },
    ),
    steelGrating: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pGrating.map,
        normalMap: pGrating.normalMap,
        normalScale: new THREE.Vector2(1.25, 1.25),
        roughnessMap: pGrating.roughnessMap,
        roughness: 0.78,
        metalness: 0.76,
        envMapIntensity: 1.2,
      }),
      { baseNormal: 1.25, baseEnv: 1.2 },
    ),
    blackMarble: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pMarble.map,
        normalMap: pMarble.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: pMarble.roughnessMap,
        roughness: 0.42,
        metalness: 0.34,
        clearcoat: 0.88,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.6,
      }),
      { baseNormal: 0.45, baseEnv: 1.6, baseClearcoat: 0.88 },
    ),
    darkMetal: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2b2f34,
        normalMap: pM03.normalMap,
        normalScale: new THREE.Vector2(0.32, 0.32),
        roughness: 0.46,
        metalness: 0.78,
        envMapIntensity: 1.2,
      }),
      { baseNormal: 0.32, baseEnv: 1.2 },
    ),
    rustedMetal: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c3f31,
        normalMap: pM03.normalMap,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughnessMap: pM03.roughnessMap,
        roughness: 0.92,
        metalness: 0.52,
        envMapIntensity: 0.9,
      }),
      { baseNormal: 0.7, baseEnv: 0.9 },
    ),
    brassMetal: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xa2884b,
        roughness: 0.24,
        metalness: 0.92,
        anisotropy: 0.72,
        anisotropyRotation: 0.35,
        clearcoat: 0.32,
        clearcoatRoughness: 0.2,
        envMapIntensity: 1.55,
      }),
      { baseEnv: 1.55, baseClearcoat: 0.32 },
    ),
    woodWorn: trackMat(
      new THREE.MeshStandardMaterial({
        map: pWood.map,
        normalMap: pWood.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: pWood.roughnessMap,
        roughness: 0.84,
        metalness: 0.04,
      }),
      { baseNormal: 0.55, baseEnv: 0.75 },
    ),
    insulationPipe: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x857c66,
        normalMap: pM01.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.9,
        metalness: 0.06,
      }),
      { baseNormal: 0.55, baseEnv: 0.7 },
    ),
    redValve: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x992e28,
        roughness: 0.38,
        metalness: 0.45,
        clearcoat: 0.45,
        clearcoatRoughness: 0.26,
        envMapIntensity: 1.2,
      }),
      { baseEnv: 1.2, baseClearcoat: 0.45 },
    ),
    hazardYellow: trackMat(new THREE.MeshStandardMaterial({ color: 0xa88f38, roughness: 0.72, metalness: 0.08 })),
    fabricPale: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xaba79c,
        roughness: 0.94,
        metalness: 0.0,
        sheen: 0.55,
        sheenRoughness: 0.85,
        sheenColor: new THREE.Color(0xd5d0c4),
      }),
      { baseEnv: 0.6 },
    ),
    leatherOld: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x473224,
        roughness: 0.7,
        metalness: 0.06,
        sheen: 0.35,
        sheenRoughness: 0.72,
        sheenColor: new THREE.Color(0x6e513e),
      }),
      { baseEnv: 0.8 },
    ),
    amberPlastic: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x965a24,
        roughness: 0.26,
        metalness: 0.06,
        clearcoat: 0.76,
        clearcoatRoughness: 0.14,
        ior: 1.48,
        envMapIntensity: 1.3,
      }),
      { baseEnv: 1.3, baseClearcoat: 0.76 },
    ),
    glassJar: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xb0d1c5,
        roughness: 0.06,
        metalness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        ior: 1.52,
        reflectivity: 0.98,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
        envMapIntensity: 2.05,
      }),
      { baseEnv: 2.05, baseClearcoat: 1.0 },
    ),
    crtStatic: trackMat(
      new THREE.MeshStandardMaterial({
        map: tCrtStatic,
        emissive: 0x7ba4bf,
        emissiveMap: tCrtStatic,
        emissiveIntensity: 1.05,
        roughness: 0.2,
      }),
    ),
    crtCorridor: trackMat(
      new THREE.MeshStandardMaterial({
        map: tCrtCorridor,
        emissive: 0x7eb2d1,
        emissiveMap: tCrtCorridor,
        emissiveIntensity: 1.15,
        roughness: 0.2,
      }),
    ),

    // --- Physically Realistic Water Puddles, Cables, & Instrument Materials ---
    puddleWater: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0b1318,
        normalMap: puddleRippleNormal,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughness: 0.035,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        reflectivity: 0.96,
        ior: 1.333,
        iridescence: 0.26,
        iridescenceIOR: 1.33,
        transparent: true,
        opacity: 0.88,
        envMapIntensity: 1.55,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
      }),
      { baseNormal: 0.28, baseEnv: 1.55, baseClearcoat: 1.0 },
    ),
    puddleWetRim: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x080b0e,
        roughness: 0.16,
        metalness: 0.08,
        transparent: true,
        opacity: 0.54,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    ),
    puddleRippleNormal,
    firePlacardMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: pFirePlacard.map,
        normalMap: pFirePlacard.normalMap,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughnessMap: pFirePlacard.roughnessMap,
        roughness: 0.62,
        metalness: 0.12,
        envMapIntensity: 0.95,
      }),
      { baseNormal: 0.5, baseEnv: 0.95 },
    ),
    electricalBoxMat: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pElecBox.map,
        normalMap: pElecBox.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: pElecBox.roughnessMap,
        aoMap: pElecBox.aoMap,
        aoMapIntensity: 0.55,
        roughness: 0.6,
        metalness: 0.68,
        clearcoat: 0.24,
        clearcoatRoughness: 0.34,
        envMapIntensity: 1.25,
      }),
      { baseNormal: 0.95, baseEnv: 1.25, baseClearcoat: 0.24 },
    ),
    serverRackMat: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pServer.map,
        normalMap: pServer.normalMap,
        normalScale: new THREE.Vector2(0.9, 0.9),
        roughnessMap: pServer.roughnessMap,
        emissive: 0xffffff,
        emissiveMap: tServerEmissive,
        emissiveIntensity: 1.35,
        roughness: 0.52,
        metalness: 0.72,
        anisotropy: 0.45,
        clearcoat: 0.3,
        clearcoatRoughness: 0.26,
        envMapIntensity: 1.3,
      }),
      { baseNormal: 0.9, baseEnv: 1.3, baseClearcoat: 0.3 },
    ),
    ventGrilleMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: pVent.map,
        normalMap: pVent.normalMap,
        normalScale: new THREE.Vector2(1.25, 1.25),
        roughnessMap: pVent.roughnessMap,
        roughness: 0.68,
        metalness: 0.68,
        envMapIntensity: 1.1,
      }),
      { baseNormal: 1.25, baseEnv: 1.1 },
    ),
    baseboardMat: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x202327,
        normalMap: pM01.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.72,
        metalness: 0.24,
        envMapIntensity: 0.85,
      }),
      { baseNormal: 0.35, baseEnv: 0.85 },
    ),
    cableRubberMat: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x171a1f,
        normalMap: pRubber.normalMap,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: pRubber.roughnessMap,
        roughness: 0.44,
        metalness: 0.1,
        clearcoat: 0.34,
        clearcoatRoughness: 0.36,
        sheen: 0.26,
        sheenRoughness: 0.62,
        sheenColor: new THREE.Color(0x465260),
        envMapIntensity: 1.25,
      }),
      { baseNormal: 0.65, baseEnv: 1.25, baseClearcoat: 0.34 },
    ),
    copperWireMat: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xc2763e,
        roughness: 0.22,
        metalness: 0.96,
        anisotropy: 0.72,
        clearcoat: 0.2,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.65,
      }),
      { baseEnv: 1.65, baseClearcoat: 0.2 },
    ),
    cardboardMat: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7c674d,
        normalMap: pM01.normalMap,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughness: 0.95,
        metalness: 0.0,
      }),
      { baseNormal: 0.4, baseEnv: 0.5 },
    ),
    worktopEpoxyMat: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x22272b,
        normalMap: pEpoxy.normalMap,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughnessMap: pEpoxy.roughnessMap,
        roughness: 0.52,
        metalness: 0.18,
        clearcoat: 0.55,
        clearcoatRoughness: 0.22,
        envMapIntensity: 1.25,
      }),
      { baseNormal: 0.4, baseEnv: 1.25, baseClearcoat: 0.55 },
    ),
    stainlessCartMat: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x8b949a,
        normalMap: pM06.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.22,
        metalness: 0.92,
        anisotropy: 0.78,
        anisotropyRotation: 0.35,
        clearcoat: 0.38,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.6,
      }),
      { baseNormal: 0.35, baseEnv: 1.6, baseClearcoat: 0.38 },
    ),
    reagentLiquidCyan: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b9c8e,
        emissive: 0x1a4f48,
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.04,
        clearcoat: 0.85,
        transparent: true,
        opacity: 0.78,
      }),
    ),
    reagentLiquidAmber: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xc27b26,
        emissive: 0x52310b,
        emissiveIntensity: 0.38,
        roughness: 0.14,
        metalness: 0.04,
        clearcoat: 0.85,
        transparent: true,
        opacity: 0.82,
      }),
    ),
    reagentLiquidCrimson: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x8e2724,
        emissive: 0x3d0d0b,
        emissiveIntensity: 0.36,
        roughness: 0.14,
        metalness: 0.04,
        clearcoat: 0.85,
        transparent: true,
        opacity: 0.84,
      }),
    ),
    bulkheadGlowWarm: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe2b3,
        emissive: 0xffb85c,
        emissiveIntensity: 2.1,
        roughness: 0.25,
      }),
    ),
    bulkheadGlowRed: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff8a80,
        emissive: 0xe6352b,
        emissiveIntensity: 2.3,
        roughness: 0.25,
      }),
    ),
    bulkheadGlowCold: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdff2ff,
        emissive: 0x9fd2f5,
        emissiveIntensity: 2.0,
        roughness: 0.25,
      }),
    ),
    yellowValve: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xb8932d,
        roughness: 0.36,
        metalness: 0.48,
        clearcoat: 0.45,
        clearcoatRoughness: 0.25,
        envMapIntensity: 1.2,
      }),
      { baseEnv: 1.2, baseClearcoat: 0.45 },
    ),
    greenValve: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x2f7d58,
        roughness: 0.36,
        metalness: 0.48,
        clearcoat: 0.45,
        clearcoatRoughness: 0.25,
        envMapIntensity: 1.2,
      }),
      { baseEnv: 1.2, baseClearcoat: 0.45 },
    ),
    antiSlipSteel: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pAntiSlip.map,
        normalMap: pAntiSlip.normalMap,
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughnessMap: pAntiSlip.roughnessMap,
        roughness: 0.62,
        metalness: 0.74,
        clearcoat: 0.22,
        clearcoatRoughness: 0.32,
        envMapIntensity: 1.3,
      }),
      { baseNormal: 1.05, baseEnv: 1.3, baseClearcoat: 0.22 },
    ),
    rubberMatting: trackMat(
      new THREE.MeshStandardMaterial({
        map: pRubber.map,
        normalMap: pRubber.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: pRubber.roughnessMap,
        roughness: 0.9,
        metalness: 0.05,
      }),
      { baseNormal: 0.85, baseEnv: 0.6 },
    ),
    corkBoardMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: pCork.map,
        normalMap: pCork.normalMap,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: pCork.roughnessMap,
        roughness: 0.92,
        metalness: 0.02,
      }),
      { baseNormal: 0.65, baseEnv: 0.6 },
    ),
    pipeDiagramMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: pPipeDiag.map,
        normalMap: pPipeDiag.normalMap,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughness: 0.84,
        metalness: 0.02,
      }),
      { baseNormal: 0.4, baseEnv: 0.7 },
    ),
    woodFloorOld: trackMat(
      new THREE.MeshStandardMaterial({
        map: pWoodFloor.map,
        normalMap: pWoodFloor.normalMap,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: pWoodFloor.roughnessMap,
        roughness: 0.78,
        metalness: 0.04,
      }),
      { baseNormal: 0.75, baseEnv: 0.8 },
    ),
    stoneWeathered: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x5c5e61,
        normalMap: pM01.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: pM01.roughnessMap,
        roughness: 0.88,
        metalness: 0.08,
        clearcoat: 0.14,
        clearcoatRoughness: 0.52,
        envMapIntensity: 0.95,
      }),
      { baseNormal: 0.95, baseEnv: 0.95, baseClearcoat: 0.14 },
    ),
    wireCageMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: tWireCage,
        transparent: true,
        alphaTest: 0.25,
        side: THREE.DoubleSide,
        roughness: 0.78,
        metalness: 0.65,
      }),
    ),

    puddleSheenTex,
    contactShadowTex,
    mistPuffTex,
    dustMoteTex,
    scuffDecalMat: trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    ),
    getContactShadowMat,
    textures,
    materials,
    applyQualityProfile: (profile: QualityProfile) => {
      for (const rec of pbrRecords) {
        if (rec.baseNormal > 0 && rec.mat.normalMap) {
          const ns = rec.baseNormal * profile.normalScaleMultiplier;
          rec.mat.normalScale.set(ns, ns);
        }
        rec.mat.envMapIntensity = rec.baseEnv * profile.envMapIntensityMultiplier;
        if (rec.mat instanceof THREE.MeshPhysicalMaterial && rec.baseClearcoat > 0) {
          rec.mat.clearcoat = Math.min(1.0, rec.baseClearcoat * profile.clearcoatMultiplier);
        }
      }
    },
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };

  // Tag surface acoustics directly on shared PBR materials for Play Mode footstep detection
  lib.puddleWater.userData.surfaceType = 'water';
  lib.puddleWetRim.userData.surfaceType = 'water';
  lib.steelGrating.userData.surfaceType = 'metal';
  lib.antiSlipSteel.userData.surfaceType = 'metal';
  lib.frostStainless.userData.surfaceType = 'metal';
  lib.steelBlast.userData.surfaceType = 'metal';
  lib.darkMetal.userData.surfaceType = 'metal';
  lib.rustedMetal.userData.surfaceType = 'metal';
  lib.woodFloorOld.userData.surfaceType = 'wood';
  lib.woodWorn.userData.surfaceType = 'wood';
  lib.rubberMatting.userData.surfaceType = 'rubber';
  lib.bioMembrane.userData.surfaceType = 'rubber';
  lib.terrazzoFloor.userData.surfaceType = 'tile';
  lib.terrazzoGreenFloor.userData.surfaceType = 'tile';
  lib.tileOffWhite.userData.surfaceType = 'tile';
  lib.whiteLabTile.userData.surfaceType = 'tile';
  lib.blackMarble.userData.surfaceType = 'tile';
  lib.epoxyFloor.userData.surfaceType = 'concrete';
  lib.concrete.userData.surfaceType = 'concrete';
  lib.concreteBlue.userData.surfaceType = 'concrete';
  lib.stoneWeathered.userData.surfaceType = 'concrete';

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

