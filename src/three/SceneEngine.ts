import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ZONE_MAP, type CameraPresetSpec, type ZoneId } from '../data/laboratoryData';
import { createLabMaterialLibrary, type LabMaterialLibrary } from './materials';
import { buildZoneScene } from './zoneRegistry';
import type { BuiltZoneResult, PickableZoneTarget } from './builders/types';

// Pre-allocated scratch objects (zero GC in render loop)
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _pointer = new THREE.Vector2();

function detectSoftwareGl(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export interface SceneEngineCallbacks {
  onSelectZoneFromCanvas: (zoneId: ZoneId) => void;
  onHoverBlueprintLabel: (label: string | null) => void;
}

export class SceneEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private mats: LabMaterialLibrary;
  private envTexture: THREE.Texture;
  private ambientLight: THREE.AmbientLight;
  private isSoftwareGl: boolean;
  private callbacks: SceneEngineCallbacks;

  private currentZoneId: ZoneId = 'Z00';
  private currentZone: BuiltZoneResult | null = null;
  private loopLevel = 1;
  private freeWalk = false;

  // Smooth camera transition state
  private transitionActive = false;
  private targetCamPos = new THREE.Vector3();
  private targetLookAt = new THREE.Vector3();
  private targetFov = 68;

  // Raycasting state
  private raycaster = new THREE.Raycaster();
  private lastRaycastMs = 0;
  private hoveredPick: PickableZoneTarget | null = null;
  private pointerDownPos = { x: 0, y: 0 };

  // Keyboard WASD walk state
  private keys = new Set<string>();

  // Loop management
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: SceneEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0c0e);

    // Mandatory RoomEnvironment via PMREMGenerator on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = 0.28;
    pmrem.dispose();

    this.ambientLight = new THREE.AmbientLight(0x1a1a22, 0.35);
    this.scene.add(this.ambientLight);

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(68, aspect, 0.08, 120);
    this.camera.position.set(19, 17, 21);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.85;
    this.controls.maxDistance = 48;
    this.controls.minDistance = 0.25;
    this.controls.addEventListener('start', this.handleControlStart);

    this.raycaster.layers.set(1);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.mats = createLabMaterialLibrary(maxAniso);

    this.bindEvents();
    this.loadZone('Z01', 'main', true);
    this.startLoop();
  }

  private handleControlStart = () => {
    this.transitionActive = false;
  };

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.currentZone || this.currentZone.pickables.length === 0) return;
    const now = performance.now();
    if (now - this.lastRaycastMs < 48) return;
    this.lastRaycastMs = now;

    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_pointer, this.camera);

    const meshes = this.currentZone.pickables.map((p) => p.mesh);
    const hits = this.raycaster.intersectObjects(meshes, false);
    const hit = hits.length > 0 ? this.currentZone.pickables.find((p) => p.mesh === hits[0].object) || null : null;

    if (hit !== this.hoveredPick) {
      if (this.hoveredPick && this.hoveredPick.mesh instanceof THREE.Mesh) {
        (this.hoveredPick.mesh.material as THREE.MeshStandardMaterial).emissive.setHex(0x000000);
      }
      this.hoveredPick = hit;
      if (hit && hit.mesh instanceof THREE.Mesh) {
        (hit.mesh.material as THREE.MeshStandardMaterial).emissive.setHex(0x3a6b5f);
        this.renderer.domElement.style.cursor = 'pointer';
        this.callbacks.onHoverBlueprintLabel(hit.label);
      } else {
        this.renderer.domElement.style.cursor = 'grab';
        this.callbacks.onHoverBlueprintLabel(null);
      }
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist < 6 && this.hoveredPick) {
      const target = this.hoveredPick.targetZone;
      this.callbacks.onSelectZoneFromCanvas(target);
    }
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  private handleContextRestored = () => {
    if (!this.disposed) this.startLoop();
  };

  private disposeCurrentZone() {
    if (!this.currentZone) return;
    const sharedMats = new Set(this.mats.materials);
    this.currentZone.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && !sharedMats.has(m)) {
            m.dispose();
          }
        });
      }
    });
    this.scene.remove(this.currentZone.group);
    this.currentZone = null;
    this.hoveredPick = null;
    this.callbacks.onHoverBlueprintLabel(null);
  }

  public loadZone(zoneId: ZoneId, presetId: CameraPresetSpec['id'] = 'main', instant = false) {
    this.disposeCurrentZone();
    this.currentZoneId = zoneId;
    const built = buildZoneScene(zoneId, this.mats);
    this.currentZone = built;
    this.scene.add(built.group);

    this.scene.background = new THREE.Color(built.backgroundColor);
    this.ambientLight.color.setHex(built.ambientColor);
    this.ambientLight.intensity = built.ambientIntensity;
    this.applyLoopAtmosphere();

    this.scene.environmentIntensity = zoneId === 'Z00' ? 0.55 : zoneId === 'Z21' ? 0.42 : 0.25;
    this.renderer.domElement.style.cursor = 'grab';

    const spec = ZONE_MAP[zoneId];
    const preset = spec.cameras.find((c) => c.id === presetId) ?? spec.cameras[0];
    this.setCameraPreset(preset, instant);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public setCameraPreset(preset: CameraPresetSpec, instant = false) {
    this.freeWalk = false;
    this.targetCamPos.set(...preset.position);
    this.targetLookAt.set(...preset.target);
    this.targetFov = preset.fov;

    if (instant) {
      this.camera.position.copy(this.targetCamPos);
      this.controls.target.copy(this.targetLookAt);
      this.camera.fov = this.targetFov;
      this.camera.updateProjectionMatrix();
      this.controls.update();
      this.transitionActive = false;
    } else {
      this.transitionActive = true;
    }
  }

  public setFreeWalk(enabled: boolean) {
    this.freeWalk = enabled;
    if (enabled) {
      this.transitionActive = false;
      if (this.currentZoneId !== 'Z00') {
        this.camera.position.y = 1.7;
        this.camera.getWorldDirection(_forward);
        _forward.y = 0;
        if (_forward.lengthSq() < 0.001) _forward.set(0, 0, -1);
        _forward.normalize();
        this.controls.target.copy(this.camera.position).addScaledVector(_forward, 1.8);
        this.controls.update();
      }
    }
  }

  public setLoopLevel(loop: number) {
    this.loopLevel = Math.max(1, Math.min(5, loop));
    this.applyLoopAtmosphere();
  }

  private applyLoopAtmosphere() {
    if (!this.currentZone) return;
    if (this.currentZone.baseFogDensity <= 0) {
      this.scene.fog = null;
      return;
    }
    // GDD 3.3: fog increases from loop 2 onward
    const extraFog = (this.loopLevel - 1) * 0.0075;
    const density = this.currentZone.baseFogDensity + extraFog;
    this.scene.fog = new THREE.FogExp2(this.currentZone.fogColor, density);
    this.ambientLight.intensity = Math.max(0.16, this.currentZone.ambientIntensity - (this.loopLevel - 1) * 0.03);
  }

  public captureSnapshot(): string {
    // Three.js skill rule: render synchronously right before toDataURL
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    this.clock.start();
    const tick = () => {
      if (this.disposed) return;
      const delta = Math.min(this.clock.getDelta(), 0.1);
      const elapsed = this.clock.getElapsedTime();

      // Smooth damped camera preset transition
      if (this.transitionActive) {
        const lambda = 5.5;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.targetCamPos.x, lambda, delta);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.targetCamPos.y, lambda, delta);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.targetCamPos.z, lambda, delta);

        this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.targetLookAt.x, lambda, delta);
        this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.targetLookAt.y, lambda, delta);
        this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.targetLookAt.z, lambda, delta);

        const nextFov = THREE.MathUtils.damp(this.camera.fov, this.targetFov, lambda, delta);
        if (Math.abs(nextFov - this.camera.fov) > 0.01) {
          this.camera.fov = nextFov;
          this.camera.updateProjectionMatrix();
        }

        if (
          this.camera.position.distanceToSquared(this.targetCamPos) < 0.0004 &&
          this.controls.target.distanceToSquared(this.targetLookAt) < 0.0004
        ) {
          this.transitionActive = false;
        }
      }

      // WASD / Arrow first-person movement (always available, locks eye height 1.7m when in freeWalk indoor)
      if (this.keys.size > 0) {
        const speed = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 5.2 : 2.8) * delta;
        this.camera.getWorldDirection(_forward);
        if (this.currentZoneId !== 'Z00') _forward.y = 0;
        if (_forward.lengthSq() > 0.0001) _forward.normalize();
        _right.crossVectors(_forward, this.camera.up).normalize();
        _move.set(0, 0, 0);

        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) _move.add(_forward);
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) _move.sub(_forward);
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) _move.add(_right);
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) _move.sub(_right);

        if (_move.lengthSq() > 0.0001) {
          this.transitionActive = false;
          _move.normalize().multiplyScalar(speed);
          this.camera.position.add(_move);
          this.controls.target.add(_move);
          if (this.freeWalk && this.currentZoneId !== 'Z00') {
            this.camera.position.y = 1.7;
          }
        }
      }

      this.controls.update();
      if (this.currentZone) {
        this.currentZone.animate(elapsed, delta, this.loopLevel);
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      tick();
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.removeEventListener('start', this.handleControlStart);
    this.controls.dispose();
    this.disposeCurrentZone();
    this.mats.dispose();
    this.envTexture.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
