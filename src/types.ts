export type FloorId = 'B0' | 'B1' | 'B2' | 'B3' | 'B4' | 'B5' | 'Z21';

export type ScalePresetId = 'F0' | 'A' | 'B' | 'C';

export type ShotTypeId = 'establishing' | 'connection' | 'closeup';

export type ZoneStatus = 'pending' | 'in_progress' | 'passed' | 'needs_fix';

export interface ZoneShotSpec {
  id: ShotTypeId;
  label: string;
  descZh: string;
  framingEn: string;
}

export interface ZoneWallSpec {
  side: string;
  detail: string;
}

export interface SubAreaBSpec {
  code: string;
  label: string;
  desc: string;
}

export interface SubAreaCSpec {
  cols: number;
  rows: number;
  spineDesc: string;
  cells: {
    code: string;
    label: string;
    anchor?: string;
  }[];
}

export interface ZoneSpec {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  floor: FloorId;
  order: number;
  role: string;
  dimensions: {
    width: number;
    depth: number;
    height: number;
    isCorridor: boolean;
    note?: string;
  };
  connectionsSummary: string;
  walls: ZoneWallSpec[];
  ceiling: string;
  floorSurface: string;
  propsSummary: string;
  lighting: string;
  fogDensity: string;
  anomalies: string;
  gameplayHook: string;
  shots: ZoneShotSpec[];
  recommendedMaterials: string[];
  promptEn: string;
  promptZh: string;
  subAreasB: [SubAreaBSpec, SubAreaBSpec];
  subAreasC: SubAreaCSpec;
  topologyRect: { x: number; y: number; w: number; h: number };
}

export interface MaterialCardSpec {
  id: string;
  code: string;
  name: string;
  overall: string;
  wear: string;
  closeup: string;
  promptEn: string;
  promptZh: string;
  usedInZones: string[];
}

export interface ConnectionSpec {
  id: string;
  from: string;
  fromZoneId: string;
  to: string;
  toZoneId: string;
  interfaceName: string;
  doorDetails: string;
  visibleBeyondLight: string;
}

export interface ChecklistItemSpec {
  id: string;
  label: string;
  category: 'base' | 'scale';
}

export interface StyleCandidate {
  id: string;
  label: string;
  zoneId: string;
  imageUrl: string;
  notes: string;
}

export interface AuditResultItem {
  id: string;
  passed: boolean;
  note: string;
}

export interface AuditResult {
  overallPass: boolean;
  summary: string;
  items: AuditResultItem[];
  checkedAt: string;
}

export interface ZoneProgressRecord {
  status: ZoneStatus;
  checklist: Record<string, boolean>;
  scaleChecklist: Record<string, boolean>;
  regenCount: number;
  referenceSeed: string;
  addedDetails: string;
  pendingFixes: string;
  selectedMaterials: string[];
  shotImages: Partial<Record<ShotTypeId, string>>;
  lastAudit?: AuditResult;
}

export interface WorkbenchState {
  lockedMotherId: string;
  z00ImageUrl: string;
  activeScale: ScalePresetId;
  zones: Record<string, ZoneProgressRecord>;
  materialImages: Record<string, string>;
  anchorChecks: {
    interfaceAligned: boolean;
    lightingAligned: boolean;
    wearAligned: boolean;
  };
}
