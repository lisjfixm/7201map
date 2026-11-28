import * as THREE from 'three';
import type { ZoneId } from '../../data/laboratoryData';

export interface PickableZoneTarget {
  mesh: THREE.Object3D;
  targetZone: ZoneId;
  label: string;
}

export interface BuiltZoneResult {
  group: THREE.Group;
  backgroundColor: number;
  fogColor: number;
  baseFogDensity: number;
  ambientColor: number;
  ambientIntensity: number;
  pickables: PickableZoneTarget[];
  animate: (elapsed: number, delta: number, loopLevel: number) => void;
}
