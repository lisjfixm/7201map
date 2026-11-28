import { INITIAL_Z00_IMAGE, STYLE_CANDIDATES } from '../data/globals';
import { ZONES } from '../data/zones';
import type { WorkbenchState, ZoneProgressRecord } from '../types';

const STORAGE_KEY = 'surface-7201-workbench-v2';

export function createInitialState(): WorkbenchState {
  const zones: Record<string, ZoneProgressRecord> = {};

  for (const zone of ZONES) {
    const starterCandidate = STYLE_CANDIDATES.find((c) => c.zoneId === zone.id);
    const shotImages: ZoneProgressRecord['shotImages'] = {};

    if (zone.id === 'Z00') {
      shotImages.establishing = INITIAL_Z00_IMAGE;
    } else if (starterCandidate) {
      shotImages.establishing = starterCandidate.imageUrl;
    }

    zones[zone.id] = {
      status: zone.id === 'Z00' ? 'passed' : starterCandidate ? 'in_progress' : 'pending',
      checklist:
        zone.id === 'Z00'
          ? { c1: true, c2: true, c3: true, c4: true, c5: true, c6: true, c7: true, c8: true }
          : {},
      scaleChecklist: {},
      regenCount: 0,
      referenceSeed: zone.id === 'Z00' ? 'Z00-v2-base' : starterCandidate ? `style-mother-${zone.id}` : '',
      addedDetails:
        zone.id === 'Z02'
          ? '已透過母圖候選確立墨綠牆裙、黃安全條與 0.7 m 鋼筋缺口質感口徑。'
          : zone.id === 'Z07'
            ? '已透過母圖候選確立 4×3 鋼櫃、三亮三暗密碼門與北門墨綠補光。'
            : '',
      pendingFixes:
        zone.id === 'Z01'
          ? '左牆出現可讀英文警示貼紙，需依 C 清單第 5 項重出或修除文字後再定稿。'
          : '',
      selectedMaterials: [...zone.recommendedMaterials],
      shotImages,
    };
  }

  return {
    lockedMotherId: 'cand-z02',
    z00ImageUrl: INITIAL_Z00_IMAGE,
    activeScale: 'F0',
    zones,
    materialImages: {},
    anchorChecks: {
      interfaceAligned: false,
      lightingAligned: false,
      wearAligned: false,
    },
  };
}

export function loadWorkbenchState(): WorkbenchState {
  const fallback = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<WorkbenchState>;
    const mergedZones: Record<string, ZoneProgressRecord> = { ...fallback.zones };

    if (parsed.zones) {
      for (const zone of ZONES) {
        if (parsed.zones[zone.id]) {
          mergedZones[zone.id] = {
            ...fallback.zones[zone.id],
            ...parsed.zones[zone.id],
            shotImages: {
              ...fallback.zones[zone.id].shotImages,
              ...(parsed.zones[zone.id].shotImages ?? {}),
            },
          };
        }
      }
    }

    return {
      lockedMotherId: parsed.lockedMotherId ?? fallback.lockedMotherId,
      z00ImageUrl: parsed.z00ImageUrl ?? fallback.z00ImageUrl,
      activeScale: parsed.activeScale ?? fallback.activeScale,
      zones: mergedZones,
      materialImages: parsed.materialImages ?? {},
      anchorChecks: {
        ...fallback.anchorChecks,
        ...(parsed.anchorChecks ?? {}),
      },
    };
  } catch {
    return fallback;
  }
}

export function saveWorkbenchState(state: WorkbenchState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors for very large uploaded base64 strings
  }
}

export function readFileAsCompressedDataUrl(file: File, maxDim = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('讀取圖片失敗'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('無效的圖片格式'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
