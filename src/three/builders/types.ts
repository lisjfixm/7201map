import * as THREE from 'three';
import type { ZoneId } from '../../data/laboratoryData';
import type {
  InteractableType,
  PuzzleAnimType,
  PuzzleId,
  SoundCueType,
} from '../../data/puzzleData';
import type { LabSaveState } from '../../data/puzzleEngine';
import type { ObstacleBox2D } from '../firstPersonController';

export interface PickableZoneTarget {
  mesh: THREE.Object3D;
  targetZone: ZoneId;
  label: string;
}

export interface PuzzleNode {
  id: string; // e.g. 'Z22-valve-red' or 'DOC-08-NOTE'
  zoneId: ZoneId;
  puzzleId?: PuzzleId;
  type: InteractableType;
  label: string;
  mesh: THREE.Object3D;
  /** Optional movable sub-mesh for spin/slide/press/spring-back animations */
  animTarget?: THREE.Object3D;
  /** Optional status lamp material updated dynamically on state changes */
  lampMaterial?: THREE.MeshStandardMaterial;
  state: 'idle' | 'active' | 'solved' | 'error';
  feedback: {
    lampColor?: number;
    soundCue: SoundCueType;
    anim?: PuzzleAnimType;
  };
  clueRef?: string;
  requires?: string[];
  onSolved?: () => void;
  /** Optional local animation trigger invoked by SceneEngine on click */
  onVisualTrigger?: (outcome: 'step' | 'solved' | 'error' | 'already_solved' | 'clue_collected' | 'locked') => void;
}

export interface DoorPortalTarget {
  id: string;
  targetZone: ZoneId;
  label: string;
  doorType: string;
  side: 'north' | 'south' | 'east' | 'west';
  position: [number, number, number];
  wallPosition: [number, number, number];
  normal: [number, number, number];
  width: number;
  height: number;
  floorY: number;
  mesh: THREE.Object3D;
  doorwayHitBox: THREE.Object3D;
  doorPivot: THREE.Object3D | null;
  secondaryDoorPivot?: THREE.Object3D | null;
  doorSlitMesh: THREE.Object3D | null;
  occluderMeshes: THREE.Object3D[];
  doorMotion: 'hinge' | 'slide' | 'doubleHinge';
  isOpen: boolean;
  openProgress: number;
  closedAngle: number;
  openAngle: number;
  secondaryClosedAngle?: number;
  secondaryOpenAngle?: number;
  closedSlideX?: number;
  openSlideX?: number;
}

export interface ArchiveCabinetTarget {
  id: string;
  label: string;
  group: THREE.Group;
  closedModel: THREE.Group;
  openModel: THREE.Group;
  isOpen: boolean;
  closedCollider: ObstacleBox2D;
  openCollider: ObstacleBox2D;
}

export interface InspectablePropTarget {
  id: string;
  zoneId: ZoneId;
  label: string;
  group: THREE.Group;
}

export interface CassetteTapeTarget {
  id: string;
  label: string;
  group: THREE.Group;
  audioUrl: string;
  /** Optional alternate-language tape (e.g. English vocal) */
  audioUrlEn?: string;
  isPlaying: boolean;
  reelLeft: THREE.Object3D | null;
  reelRight: THREE.Object3D | null;
  lampMaterial?: THREE.MeshStandardMaterial;
}

export interface BuiltZoneResult {
  group: THREE.Group;
  backgroundColor: number;
  fogColor: number;
  baseFogDensity: number;
  ambientColor: number;
  ambientIntensity: number;
  pickables: PickableZoneTarget[];
  puzzleNodes?: PuzzleNode[];
  doorPortals?: DoorPortalTarget[];
  interactiveCabinets?: ArchiveCabinetTarget[];
  cassettePlayers?: CassetteTapeTarget[];
  inspectableProps?: InspectablePropTarget[];
  /** Zone aberrations (muwen / gongzhan / qixun / luoyu), inspected on a separate card chain from props. */
  creatureTargets?: InspectablePropTarget[];
  solidColliders?: ObstacleBox2D[];
  /** Syncs 3D room indicators/doors/hazards with save state & multi-loop level */
  onPuzzleStateSync?: (saveState: LabSaveState, loopLevel: number) => void;
  animate: (elapsed: number, delta: number, loopLevel: number) => void;
}
