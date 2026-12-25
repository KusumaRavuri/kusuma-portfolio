import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CoreZoneId, SKILL_NODES, ZONES, ZoneId } from '../data/portfolioData';
import { WorldAudio } from './audio';
import { buildDigitalWorld, InteractiveMeta, WorldHandles } from './islandBuilder';
import { createProceduralTextures, ProceduralTextures } from './textures';

export interface WorldSyncState {
  activeZone: ZoneId;
  discoveredZones: Set<CoreZoneId>;
  selectedEduId: string;
  selectedExpId: string;
  selectedProjectId: string;
  selectedSkillId: string;
  selectedAchId: string;
  discoveredAchIds: Set<string>;
  secretClicks: number;
  secretRevealed: boolean;
}

export interface HoverPayload {
  label: string;
  x: number;
  y: number;
}

export interface EngineCallbacks {
  onSelectZone: (zoneId: ZoneId) => void;
  onSelectEdu: (id: string) => void;
  onSelectExp: (id: string) => void;
  onSelectProject: (id: string) => void;
  onSelectSkill: (id: string) => void;
  onSelectAch: (id: string) => void;
  onSelectWorkshop: () => void;
  onSecretInteract: () => void;
  onFirstInteraction: () => void;
  onHoverChange: (hover: HoverPayload | null) => void;
  onContextLost: (lost: boolean) => void;
}

// Reusable module-scope math helpers (zero GC inside animation loop)
const _v3 = new THREE.Vector3();
const _v3b = new THREE.Vector3();
const _v3c = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _ndc = new THREE.Vector2();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _raycaster = new THREE.Raycaster();
_raycaster.layers.set(1);

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class SceneEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private audio: WorldAudio;
  private isSoftwareGl: boolean;
  private reducedMotion: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTextures;
  private world: WorldHandles;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  private state: WorldSyncState;
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;

  // Camera transition state
  private transitioning = false;
  private camGoalPos = new THREE.Vector3(...ZONES.overview.cameraPos);
  private camGoalTarget = new THREE.Vector3(...ZONES.overview.cameraTarget);

  // Pointer & hover state
  private pointerNdc = new THREE.Vector2(0, 0);
  private pointerDownPos = new THREE.Vector2(0, 0);
  private lastHoverCheck = 0;
  private hoveredMeta: InteractiveMeta | null = null;
  private orbPulse = 0;
  private keys = new Set<string>();
  private hasInteracted = false;
  private resizeRaf = 0;
  private lastW = 0;
  private lastH = 0;

  // Bound event listeners
  private onResizeBound: () => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  constructor(
    container: HTMLElement,
    initialState: WorldSyncState,
    callbacks: EngineCallbacks,
    audio: WorldAudio,
  ) {
    this.container = container;
    this.state = {
      ...initialState,
      discoveredZones: new Set(initialState.discoveredZones),
      discoveredAchIds: new Set(initialState.discoveredAchIds),
    };
    this.callbacks = callbacks;
    this.audio = audio;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.lastW = width;
    this.lastH = height;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('aria-label', 'Interactive 3D floating island portfolio');
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050811);
    this.fog = new THREE.FogExp2(0x050811, 0.0155);
    this.scene.fog = this.fog;

    // Procedural studio reflection environment for crisp brushed metal & glass speculars
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 240);
    this.camera.position.set(...ZONES.overview.cameraPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 42;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.minPolarAngle = 0.14;
    this.controls.target.set(...ZONES.overview.cameraTarget);
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.transitioning = false;
      this.markInteracted();
    });

    // Balanced 3-point warm/cool midnight lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x5da9ff, 0x091124, 0.68);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xcbe6ff, 1.35);
    this.keyLight.position.set(16, 22, 14);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 60;
    const d = 16;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x287bff, 0.95);
    this.rimLight.position.set(-14, 9, -16);
    this.scene.add(this.rimLight);

    // Procedural textures & island assembly
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.world = buildDigitalWorld(this.textures);
    this.scene.add(this.world.root);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.onResizeBound = this.handleResize.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onContextLostBound = this.handleContextLost.bind(this);
    this.onContextRestoredBound = this.handleContextRestored.bind(this);

    window.addEventListener('resize', this.onResizeBound);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMoveBound);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound, false);

    this.lastTime = performance.now();
    this.tick();
  }

  public syncState(next: WorldSyncState, flyToActiveZone = false): void {
    const zoneChanged = next.activeZone !== this.state.activeZone;
    this.state = {
      ...next,
      discoveredZones: new Set(next.discoveredZones),
      discoveredAchIds: new Set(next.discoveredAchIds),
    };
    const ratio = this.state.discoveredZones.size / 6;
    this.audio.updateWorldEnergy(ratio);

    if (zoneChanged || flyToActiveZone) {
      this.flyToZone(next.activeZone);
    }
  }

  public flyToZone(zoneId: ZoneId): void {
    const z = ZONES[zoneId];
    this.camGoalPos.set(...z.cameraPos);
    this.camGoalTarget.set(...z.cameraTarget);
    this.transitioning = true;
    if (this.reducedMotion) {
      this.camera.position.copy(this.camGoalPos);
      this.controls.target.copy(this.camGoalTarget);
      this.controls.update();
      this.transitioning = false;
    }
  }

  private markInteracted(): void {
    if (!this.hasInteracted) {
      this.hasInteracted = true;
      this.callbacks.onFirstInteraction();
    }
  }

  private handleResize(): void {
    if (this.resizeRaf) cancelAnimationFrame(this.resizeRaf);
    this.resizeRaf = requestAnimationFrame(() => {
      this.resizeRaf = 0;
      if (this.disposed) return;
      const w = Math.max(this.container.clientWidth, 1);
      const h = Math.max(this.container.clientHeight, 1);
      if (w === this.lastW && h === this.lastH) return;
      this.lastW = w;
      this.lastH = h;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });
  }

  private updateNdcFromEvent(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.pointerNdc.copy(_ndc);
  }

  private handlePointerMove(e: PointerEvent): void {
    this.updateNdcFromEvent(e);
    const now = performance.now();
    if (now - this.lastHoverCheck < 55) return;
    this.lastHoverCheck = now;

    _raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = _raycaster.intersectObjects(this.world.raycastTargets, false);
    const firstHit = hits[0];
    if (firstHit) {
      const meta = firstHit.object.userData.interactive as InteractiveMeta;
      this.hoveredMeta = meta;
      this.renderer.domElement.style.cursor = 'pointer';
      this.emitHoverPosition(meta);
    } else {
      this.hoveredMeta = null;
      this.renderer.domElement.style.cursor = 'grab';
      this.callbacks.onHoverChange(null);
    }
  }

  private emitHoverPosition(meta: InteractiveMeta): void {
    meta.worldAnchor.getWorldPosition(_proj);
    _proj.project(this.camera);
    if (_proj.z > 1) {
      this.callbacks.onHoverChange(null);
      return;
    }
    const rect = this.renderer.domElement.getBoundingClientRect();
    const x = (_proj.x * 0.5 + 0.5) * rect.width;
    const y = (-_proj.y * 0.5 + 0.5) * rect.height;
    this.callbacks.onHoverChange({ label: meta.label, x, y });
  }

  private handlePointerDown(e: PointerEvent): void {
    this.pointerDownPos.set(e.clientX, e.clientY);
  }

  private handlePointerUp(e: PointerEvent): void {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return; // Was a drag, not a click

    this.updateNdcFromEvent(e);
    _raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = _raycaster.intersectObjects(this.world.raycastTargets, false);
    const firstHit = hits[0];
    if (!firstHit) return;

    this.markInteracted();
    const meta = firstHit.object.userData.interactive as InteractiveMeta;
    this.handleObjectClick(meta);
  }

  private handleObjectClick(meta: InteractiveMeta): void {
    if (meta.kind === 'orb') {
      this.orbPulse = 1.0;
      this.audio.playChime(5, 0.28);
      return;
    }
    if (meta.kind === 'platform' && meta.id) {
      const idx = Number(meta.id.split('-')[1] || 0);
      const p = this.world.platforms[idx];
      if (p) {
        p.active = !p.active;
        p.targetOffset = p.active ? 1.15 : 0;
        this.audio.playChime(idx + 1, 0.25);
      }
      return;
    }
    if (meta.kind === 'workshop') {
      this.callbacks.onSelectWorkshop();
      this.audio.playChime(5, 0.32);
      return;
    }
    if (meta.kind === 'secret') {
      this.callbacks.onSecretInteract();
      this.audio.playChime(6, 0.3);
      return;
    }
    if (meta.kind === 'eduStar' && meta.id) {
      this.callbacks.onSelectEdu(meta.id);
      this.audio.playChime(2, 0.3);
      return;
    }
    if (meta.kind === 'expFragment' && meta.id) {
      this.callbacks.onSelectExp(meta.id);
      this.audio.playChime(3, 0.3);
      return;
    }
    if (meta.kind === 'project' && meta.id) {
      this.callbacks.onSelectProject(meta.id);
      this.audio.playChime(4, 0.32);
      return;
    }
    if (meta.kind === 'skill' && meta.id) {
      this.callbacks.onSelectSkill(meta.id);
      this.audio.playChime(5, 0.26);
      return;
    }
    if (meta.kind === 'achStar' && meta.id) {
      this.callbacks.onSelectAch(meta.id);
      this.audio.playChime(7, 0.32);
      return;
    }
    if (meta.kind === 'zone' && meta.zoneId) {
      this.callbacks.onSelectZone(meta.zoneId);
      this.audio.playChime(1, 0.32);
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      this.keys.add(e.code);
      this.transitioning = false;
      this.markInteracted();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleContextLost(e: Event): void {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  }

  private handleContextRestored(): void {
    this.callbacks.onContextLost(false);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.08);
    this.lastTime = now;
    const motionScale = this.reducedMotion ? 0.15 : 1.0;
    this.elapsed += dt * motionScale;

    this.updateCamera(dt);
    this.updateWorld(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private updateCamera(dt: number): void {
    // Gentle keyboard panning/gliding along camera XZ plane
    if (this.keys.size > 0) {
      const speed = 8.5 * dt;
      this.camera.getWorldDirection(_v3);
      _v3.y = 0;
      _v3.normalize();
      _v3b.crossVectors(_v3, THREE.Object3D.DEFAULT_UP).normalize();
      _v3c.set(0, 0, 0);
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) _v3c.add(_v3);
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) _v3c.sub(_v3);
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) _v3c.add(_v3b);
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) _v3c.sub(_v3b);
      if (_v3c.lengthSq() > 0) {
        _v3c.normalize().multiplyScalar(speed);
        this.camera.position.add(_v3c);
        this.controls.target.add(_v3c);
        // Keep within comfortable island radius
        const maxR = 16;
        if (this.controls.target.length() > maxR) {
          this.controls.target.setLength(maxR);
        }
      }
    }

    if (this.transitioning) {
      const k = 3.8;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.camGoalPos.x, k, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.camGoalPos.y, k, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.camGoalPos.z, k, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.camGoalTarget.x, k, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.camGoalTarget.y, k, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.camGoalTarget.z, k, dt);
      if (
        this.camera.position.distanceTo(this.camGoalPos) < 0.05 &&
        this.controls.target.distanceTo(this.camGoalTarget) < 0.05
      ) {
        this.transitioning = false;
      }
    }

    this.controls.update();

    if (this.hoveredMeta) {
      this.emitHoverPosition(this.hoveredMeta);
    }
  }

  private updateWorld(dt: number): void {
    const t = this.elapsed;
    const {
      discoveredZones,
      activeZone,
      selectedEduId,
      selectedExpId,
      selectedProjectId,
      selectedSkillId,
      selectedAchId,
      discoveredAchIds,
      secretClicks,
      secretRevealed,
    } = this.state;

    const awakenedRatio = discoveredZones.size / 6;
    const allAwakened = discoveredZones.size >= 6;
    const aboutActive = discoveredZones.has('about') || activeZone === 'about';
    const eduActive = discoveredZones.has('education') || activeZone === 'education';
    const expActive = discoveredZones.has('experience') || activeZone === 'experience';
    const projActive = discoveredZones.has('projects') || activeZone === 'projects';
    const skillActive = discoveredZones.has('skills') || activeZone === 'skills';
    const achActive = discoveredZones.has('achievements') || activeZone === 'achievements';

    // -----------------------------------------------------------------------
    // Environmental evolution: atmosphere brightens gently as zones awaken
    // -----------------------------------------------------------------------
    _colorA.setHex(0x050811);
    _colorB.setHex(allAwakened ? 0x0b1630 : 0x081023);
    _colorA.lerp(_colorB, awakenedRatio);
    (this.scene.background as THREE.Color).lerp(_colorA, dt * 1.5);
    this.fog.color.copy(this.scene.background as THREE.Color);
    this.fog.density = THREE.MathUtils.damp(this.fog.density, 0.0155 - awakenedRatio * 0.004, 1.4, dt);

    this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, 0.65 + awakenedRatio * 0.55, 1.5, dt);
    this.keyLight.intensity = THREE.MathUtils.damp(this.keyLight.intensity, 1.3 + awakenedRatio * 0.45, 1.5, dt);
    this.rimLight.intensity = THREE.MathUtils.damp(this.rimLight.intensity, 0.9 + awakenedRatio * 0.65, 1.5, dt);

    this.world.deckMat.emissiveIntensity = THREE.MathUtils.damp(
      this.world.deckMat.emissiveIntensity,
      (aboutActive ? 0.45 : 0.12) + awakenedRatio * 0.45,
      2.2,
      dt,
    );
    this.world.subCoreMat.emissiveIntensity = 0.7 + awakenedRatio * 0.7 + Math.sin(t * 1.8) * 0.15;

    // Aurora sky halo emerges gracefully when all core structures awaken
    this.world.auroraRingMat.opacity = THREE.MathUtils.damp(
      this.world.auroraRingMat.opacity,
      allAwakened ? 0.18 + Math.sin(t * 0.9) * 0.04 : 0.0,
      1.2,
      dt,
    );
    this.world.auroraRing.rotation.z = t * 0.08;

    // -----------------------------------------------------------------------
    // Energy bridges illuminate when their district awakens
    // -----------------------------------------------------------------------
    this.world.bridges.forEach((bridge, bIdx) => {
      const lit = discoveredZones.has(bridge.zoneId) || aboutActive;
      const full = discoveredZones.has(bridge.zoneId);
      bridge.conduitMat.emissiveIntensity = THREE.MathUtils.damp(
        bridge.conduitMat.emissiveIntensity,
        full ? 1.15 : lit ? 0.48 : 0.12,
        2.5,
        dt,
      );
      bridge.nodes.forEach((n, ni) => {
        const wave = full ? 1.0 + Math.sin(t * 3.0 - ni * 0.8 + bIdx) * 0.25 : 1.0;
        n.scale.set(wave, 1, 1);
      });
    });

    // -----------------------------------------------------------------------
    // Hovering stepping platforms
    // -----------------------------------------------------------------------
    this.world.platforms.forEach((p, idx) => {
      const hover = Math.sin(t * 1.4 + idx * 1.9) * 0.14;
      p.group.position.y = THREE.MathUtils.damp(p.group.position.y, p.baseY + p.targetOffset + hover, 3.2, dt);
      p.ringMat.emissiveIntensity = THREE.MathUtils.damp(p.ringMat.emissiveIntensity, p.active ? 1.45 : 0.35, 4.0, dt);
    });

    // -----------------------------------------------------------------------
    // Companion digital orb (gently tracks pointer + pulses on touch)
    // -----------------------------------------------------------------------
    this.orbPulse = THREE.MathUtils.damp(this.orbPulse, 0, 3.2, dt);
    const targetOrbX = -2.3 + this.pointerNdc.x * 1.5;
    const targetOrbY = 3.15 + this.pointerNdc.y * 1.0 + Math.sin(t * 1.8) * 0.22;
    const targetOrbZ = 2.5 + Math.cos(t * 0.6) * 0.35;
    this.world.orbGroup.position.x = THREE.MathUtils.damp(this.world.orbGroup.position.x, targetOrbX, 2.4, dt);
    this.world.orbGroup.position.y = THREE.MathUtils.damp(this.world.orbGroup.position.y, targetOrbY, 2.4, dt);
    this.world.orbGroup.position.z = THREE.MathUtils.damp(this.world.orbGroup.position.z, targetOrbZ, 2.4, dt);
    this.world.orbRing1.rotation.x += dt * (0.9 + this.orbPulse * 4.0);
    this.world.orbRing1.rotation.y += dt * 0.7;
    this.world.orbRing2.rotation.z -= dt * (0.8 + this.orbPulse * 3.5);
    const orbHovered = this.hoveredMeta?.kind === 'orb';
    const orbIntensity = 1.05 + (orbHovered ? 0.9 : 0) + this.orbPulse * 1.8;
    this.world.orbCoreMat.emissiveIntensity = THREE.MathUtils.damp(this.world.orbCoreMat.emissiveIntensity, orbIntensity, 5.0, dt);
    this.world.orbGlow.scale.setScalar(1.85 + this.orbPulse * 1.15 + (orbHovered ? 0.35 : 0));
    this.world.orbLight.intensity = 2.4 + this.orbPulse * 4.0 + (orbHovered ? 1.5 : 0);

    // -----------------------------------------------------------------------
    // Zone 1: Central Beacon (About Me) — pylons open & holo panels unfold
    // -----------------------------------------------------------------------
    const beaconOpen = aboutActive ? 0.36 : 0.04;
    this.world.beaconPylons.forEach((p) => {
      p.rotation.z = THREE.MathUtils.damp(p.rotation.z, -beaconOpen, 2.6, dt);
    });
    this.world.beaconCrystal.rotation.y = t * (aboutActive ? 1.1 : 0.45);
    this.world.beaconCrystal.position.y = 2.6 + Math.sin(t * 1.6) * 0.16;
    this.world.beaconCoreMat.emissiveIntensity = THREE.MathUtils.damp(
      this.world.beaconCoreMat.emissiveIntensity,
      aboutActive ? 1.9 + awakenedRatio * 0.5 : 0.8,
      2.5,
      dt,
    );
    this.world.beaconShaftMat.opacity = THREE.MathUtils.damp(
      this.world.beaconShaftMat.opacity,
      aboutActive ? 0.14 + awakenedRatio * 0.06 : 0.04,
      2.0,
      dt,
    );
    this.world.beaconLight.intensity = THREE.MathUtils.damp(
      this.world.beaconLight.intensity,
      aboutActive ? 14 + awakenedRatio * 6 : 7,
      2.0,
      dt,
    );
    const beaconRing0 = this.world.beaconHaloRings[0];
    const beaconRing1 = this.world.beaconHaloRings[1];
    if (beaconRing0) {
      beaconRing0.rotation.x = t * 0.45;
      beaconRing0.rotation.y = t * 0.25;
    }
    if (beaconRing1) {
      beaconRing1.rotation.x = -t * 0.3;
      beaconRing1.rotation.z = t * 0.4;
    }

    const holoTargetScale = activeZone === 'about' || aboutActive ? 1.0 : 0.01;
    this.world.beaconHoloPanels.forEach((panel, i) => {
      const s = THREE.MathUtils.damp(panel.scale.x, holoTargetScale, 3.4, dt);
      panel.scale.set(s, s, s);
      panel.position.y = 2.35 + Math.sin(t * 1.4 + i * 2.1) * 0.08;
      const mat = panel.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, activeZone === 'about' ? 0.85 : aboutActive ? 0.35 : 0, 3.0, dt);
    });

    // -----------------------------------------------------------------------
    // Zone 2: Knowledge Observatory (Education) — rings & orbital stars
    // -----------------------------------------------------------------------
    const obsSpeed = eduActive ? 1.4 : 0.55;
    const obsRing0 = this.world.obsRings[0];
    const obsRing1 = this.world.obsRings[1];
    const obsRing2 = this.world.obsRings[2];
    if (obsRing0) {
      obsRing0.rotation.y = t * 0.32 * obsSpeed;
      obsRing0.rotation.x = 0.45 + Math.sin(t * 0.3) * 0.1;
    }
    if (obsRing1) {
      obsRing1.rotation.x = t * 0.46 * obsSpeed;
      obsRing1.rotation.z = 0.3;
    }
    if (obsRing2) {
      obsRing2.rotation.y = -t * 0.65 * obsSpeed;
      obsRing2.rotation.z = -t * 0.28 * obsSpeed;
    }

    const starIds = ['edu-degree', 'edu-secondary', 'edu-research'];
    const linePts = this.world.obsLinkLine.geometry.attributes.position as THREE.BufferAttribute;
    this.world.obsStars.forEach((s, i) => {
      const a = s.angle + t * s.speed * obsSpeed;
      const isSelected = activeZone === 'education' && selectedEduId === starIds[i];
      s.group.position.set(Math.cos(a) * s.radius, s.y + Math.sin(t * 1.4 + i) * 0.14, Math.sin(a) * s.radius);
      s.group.rotation.y += dt * (isSelected ? 2.2 : 0.8);
      const sc = THREE.MathUtils.damp(s.group.scale.x, isSelected ? 1.45 : 1.0, 4.0, dt);
      s.group.scale.setScalar(sc);
      s.mat.emissiveIntensity = THREE.MathUtils.damp(
        s.mat.emissiveIntensity,
        isSelected ? 2.2 : eduActive ? 1.15 : 0.6,
        3.5,
        dt,
      );
      linePts.setXYZ(i, s.group.position.x, s.group.position.y, s.group.position.z);
    });
    const firstObsStar = this.world.obsStars[0];
    if (firstObsStar) {
      linePts.setXYZ(3, firstObsStar.group.position.x, firstObsStar.group.position.y, firstObsStar.group.position.z);
    }
    linePts.needsUpdate = true;
    this.world.obsLinkMat.opacity = THREE.MathUtils.damp(this.world.obsLinkMat.opacity, eduActive ? 0.68 : 0.2, 2.5, dt);
    this.world.obsLight.intensity = THREE.MathUtils.damp(this.world.obsLight.intensity, eduActive ? 8.5 : 3.5, 2.2, dt);

    // -----------------------------------------------------------------------
    // Zone 3: Memory Chamber (Experience) — fragments rise into focus
    // -----------------------------------------------------------------------
    const expIds = ['exp-1', 'exp-2', 'exp-3'];
    this.world.chamberArchMat.emissiveIntensity = THREE.MathUtils.damp(
      this.world.chamberArchMat.emissiveIntensity,
      expActive ? 1.2 : 0.24,
      2.4,
      dt,
    );
    this.world.chamberLight.intensity = THREE.MathUtils.damp(this.world.chamberLight.intensity, expActive ? 8.0 : 3.6, 2.2, dt);
    this.world.chamberFragments.forEach((f, i) => {
      const selected = activeZone === 'experience' && selectedExpId === expIds[i];
      const lift = selected ? 0.55 : 0;
      f.group.position.y = THREE.MathUtils.damp(
        f.group.position.y,
        f.baseY + lift + Math.sin(t * 1.5 + i * 2.0) * 0.12,
        3.5,
        dt,
      );
      f.group.rotation.y += dt * (selected ? 1.65 : 0.5);
      f.ring.rotation.z += dt * (selected ? 2.4 : 0.7);
      const sc = THREE.MathUtils.damp(f.group.scale.x, selected ? 1.32 : 1.0, 4.0, dt);
      f.group.scale.setScalar(sc);
      f.coreMat.emissiveIntensity = THREE.MathUtils.damp(f.coreMat.emissiveIntensity, selected ? 2.1 : expActive ? 1.0 : 0.55, 3.5, dt);
    });

    // -----------------------------------------------------------------------
    // Zone 4: Interactive Workshop (Projects) — machinery & artifact assembly
    // -----------------------------------------------------------------------
    this.world.workshopPowerStripMat.emissiveIntensity = THREE.MathUtils.damp(
      this.world.workshopPowerStripMat.emissiveIntensity,
      projActive ? 1.35 : 0.28,
      2.5,
      dt,
    );
    this.world.workshopLight.intensity = THREE.MathUtils.damp(this.world.workshopLight.intensity, projActive ? 9.0 : 4.0, 2.2, dt);
    this.world.workshopGantryArm.rotation.y = Math.sin(t * (projActive ? 0.85 : 0.22)) * 0.42;
    this.world.workshopConsoleBars.forEach((bar, i) => {
      const amp = projActive ? 0.55 : 0.2;
      bar.scale.y = 0.55 + Math.abs(Math.sin(t * 2.6 + i * 0.9)) * amp;
    });

    this.world.projectArtifacts.forEach((art, idx) => {
      const selected = activeZone === 'projects' && selectedProjectId === art.id;
      const lift = selected ? 0.55 : 0;
      art.turntable.position.y = THREE.MathUtils.damp(
        art.turntable.position.y,
        art.baseY + lift + Math.sin(t * 1.6 + idx * 1.5) * 0.08,
        3.5,
        dt,
      );
      art.turntable.rotation.y += dt * (selected ? 1.15 : 0.35);
      art.glowMat.emissiveIntensity = THREE.MathUtils.damp(art.glowMat.emissiveIntensity, selected ? 1.95 : projActive ? 0.95 : 0.5, 3.5, dt);

      if (idx === 0) {
        // Drone rotor blades spin rapidly when active
        const spinSpeed = selected ? 14 : projActive ? 6 : 1.5;
        art.subParts.forEach((b) => {
          b.rotation.y += dt * spinSpeed;
        });
      } else if (idx === 1) {
        // Web interface glass panels fan open when selected
        const spread = selected ? 0.32 : 0.14;
        art.subParts.forEach((layer, li) => {
          layer.position.z = THREE.MathUtils.damp(layer.position.z, (li - 1) * spread, 4.0, dt);
        });
      } else if (idx === 2) {
        // Security shield plates expand outward smoothly when selected
        const rad = selected ? 0.62 : 0.44;
        art.subParts.forEach((part, pi) => {
          const isShield = pi % 2 === 0;
          const slot = Math.floor(pi / 2);
          const sa = (slot / 4) * Math.PI * 2;
          const r = isShield ? rad : rad + 0.1;
          part.position.x = THREE.MathUtils.damp(part.position.x, Math.cos(sa) * r, 3.8, dt);
          part.position.z = THREE.MathUtils.damp(part.position.z, Math.sin(sa) * r, 3.8, dt);
        });
      }
    });

    // -----------------------------------------------------------------------
    // Zone 5: Energy Network (Skills) — selected node & neighbors ignite
    // -----------------------------------------------------------------------
    const activeSkill = SKILL_NODES.find((s) => s.id === selectedSkillId);
    const neighborSet = new Set(activeSkill ? activeSkill.connections : []);
    this.world.skillLight.intensity = THREE.MathUtils.damp(this.world.skillLight.intensity, skillActive ? 7.8 : 3.6, 2.2, dt);

    this.world.skillNodeMeshes.forEach((nodeObj, id) => {
      const isSelected = activeZone === 'skills' && id === selectedSkillId;
      const isNeighbor = activeZone === 'skills' && neighborSet.has(id);
      const targetIntensity = isSelected ? 2.4 : isNeighbor ? 1.55 : skillActive ? 0.72 : 0.38;
      nodeObj.mat.emissiveIntensity = THREE.MathUtils.damp(nodeObj.mat.emissiveIntensity, targetIntensity, 4.5, dt);
      nodeObj.group.position.y = nodeObj.baseY + Math.sin(t * 1.4 + nodeObj.baseY * 2) * 0.06;
      const sc = THREE.MathUtils.damp(nodeObj.group.scale.x, isSelected ? 1.38 : isNeighbor ? 1.15 : 0.96, 4.5, dt);
      nodeObj.group.scale.setScalar(sc);
      const haloScale = isSelected ? 1.65 : isNeighbor ? 1.25 : 0.8;
      nodeObj.halo.scale.setScalar(THREE.MathUtils.damp(nodeObj.halo.scale.x, haloScale, 4.0, dt));
    });

    this.world.skillEdges.forEach((edge) => {
      const lit =
        activeZone === 'skills' &&
        (edge.a === selectedSkillId || edge.b === selectedSkillId);
      edge.mat.emissiveIntensity = THREE.MathUtils.damp(
        edge.mat.emissiveIntensity,
        lit ? 1.85 : skillActive ? 0.36 : 0.14,
        4.0,
        dt,
      );
    });

    // -----------------------------------------------------------------------
    // Zone 6: Sky Constellation (Achievements) — stars connect into constellation
    // -----------------------------------------------------------------------
    this.world.constellationStars.forEach((s, i) => {
      const discovered = discoveredAchIds.has(s.id) || achActive;
      const selected = activeZone === 'achievements' && selectedAchId === s.id;
      s.group.position.y = s.basePos.y + Math.sin(t * 0.9 + i * 1.3) * 0.22;
      s.group.rotation.y += dt * (selected ? 1.4 : 0.35);
      s.mat.emissiveIntensity = THREE.MathUtils.damp(s.mat.emissiveIntensity, selected ? 2.4 : discovered ? 1.3 : 0.55, 3.0, dt);
      const hs = selected ? 3.5 : discovered ? 2.5 : 1.7;
      s.halo.scale.setScalar(THREE.MathUtils.damp(s.halo.scale.x, hs, 3.0, dt));
    });

    this.world.constellationEdges.forEach((edge) => {
      const starA = this.world.constellationStars[edge.a];
      const starB = this.world.constellationStars[edge.b];
      if (!starA || !starB) return;
      const both = (discoveredAchIds.has(starA.id) && discoveredAchIds.has(starB.id)) || achActive;
      edge.mat.opacity = THREE.MathUtils.damp(edge.mat.opacity, both ? 0.72 : 0.14, 2.2, dt);
    });

    // -----------------------------------------------------------------------
    // Northern Ridge: Agentic AI Workshop (IIIT Hyderabad)
    // -----------------------------------------------------------------------
    const aiWorkshopActive = activeZone === 'workshop';
    const aiWorkshopHovered = this.hoveredMeta?.kind === 'workshop';
    const aiSpeed = aiWorkshopActive ? 1.55 : aiWorkshopHovered ? 1.05 : 0.55;
    this.world.aiWorkshopCrystal.position.y = 1.95 + Math.sin(t * 1.65) * 0.14;
    this.world.aiWorkshopCrystal.rotation.y += dt * (aiWorkshopActive ? 1.6 : 0.65);
    const aiRing0 = this.world.aiWorkshopOrbitalRings[0];
    const aiRing1 = this.world.aiWorkshopOrbitalRings[1];
    if (aiRing0) {
      aiRing0.rotation.y += dt * 0.72 * aiSpeed;
      aiRing0.rotation.x = 0.55 + Math.sin(t * 0.6) * 0.12;
    }
    if (aiRing1) {
      aiRing1.rotation.y -= dt * 0.54 * aiSpeed;
      aiRing1.rotation.z = 0.65 + Math.cos(t * 0.5) * 0.1;
    }
    this.world.aiWorkshopCoreMat.emissiveIntensity = THREE.MathUtils.damp(
      this.world.aiWorkshopCoreMat.emissiveIntensity,
      aiWorkshopActive ? 2.25 : aiWorkshopHovered ? 1.65 : 1.05,
      3.8,
      dt,
    );
    this.world.aiWorkshopRingMat.emissiveIntensity = THREE.MathUtils.damp(
      this.world.aiWorkshopRingMat.emissiveIntensity,
      aiWorkshopActive ? 1.75 : aiWorkshopHovered ? 1.35 : 0.9,
      3.8,
      dt,
    );
    this.world.aiWorkshopGlow.position.y = this.world.aiWorkshopCrystal.position.y;
    const aiGlowScale = aiWorkshopActive ? 2.9 : aiWorkshopHovered ? 2.45 : 2.05;
    this.world.aiWorkshopGlow.scale.setScalar(THREE.MathUtils.damp(this.world.aiWorkshopGlow.scale.x, aiGlowScale, 3.8, dt));
    this.world.aiWorkshopLight.intensity = THREE.MathUtils.damp(
      this.world.aiWorkshopLight.intensity,
      aiWorkshopActive ? 11.0 : aiWorkshopHovered ? 8.2 : 6.2,
      3.2,
      dt,
    );

    // -----------------------------------------------------------------------
    // Hidden Secret: The Quiet Prism
    // -----------------------------------------------------------------------
    const openAmt = secretRevealed ? 1.15 : Math.min(secretClicks * 0.28, 0.7);
    this.world.secretPetals.forEach((p) => {
      p.rotation.z = THREE.MathUtils.damp(p.rotation.z, -openAmt, 3.5, dt);
    });
    this.world.secretBlossom.position.y = THREE.MathUtils.damp(
      this.world.secretBlossom.position.y,
      (secretRevealed ? 0.85 : 0.28 + secretClicks * 0.12) + Math.sin(t * 2.2) * 0.06,
      3.5,
      dt,
    );
    this.world.secretBlossom.rotation.y += dt * (secretRevealed ? 1.8 : 0.6);
    this.world.secretCoreMat.emissiveIntensity = secretRevealed ? 2.2 : 0.75 + secretClicks * 0.4 + Math.sin(t * 2.8) * 0.2;
    this.world.secretSpark.scale.setScalar(
      secretRevealed ? 2.4 : 0.95 + Math.sin(t * 2.6) * 0.25 + secretClicks * 0.3,
    );
    this.world.secretLight.intensity = THREE.MathUtils.damp(this.world.secretLight.intensity, secretRevealed ? 5.2 : 1.4, 3.0, dt);

    // -----------------------------------------------------------------------
    // Subtle particle drift reacting to pointer movement
    // -----------------------------------------------------------------------
    const dAttr = this.world.dustPoints.geometry.attributes.position as THREE.BufferAttribute;
    const base = this.world.dustBasePositions;
    const pxOff = this.pointerNdc.x * 0.9;
    const pyOff = this.pointerNdc.y * 0.6;
    for (let i = 0; i < dAttr.count; i++) {
      const i3 = i * 3;
      const sway = Math.sin(t * 0.45 + i * 0.37) * 0.32;
      const driftY = Math.cos(t * 0.35 + i * 0.51) * 0.4;
      const bx = base[i3] ?? 0;
      const by = base[i3 + 1] ?? 0;
      const bz = base[i3 + 2] ?? 0;
      dAttr.setXYZ(i, bx + sway + pxOff * 0.5, by + driftY + pyOff * 0.4, bz + sway * 0.5);
    }
    dAttr.needsUpdate = true;

    this.world.starPoints.rotation.y = t * 0.008;
    this.world.floatingRocks.rotation.y = t * 0.012;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    if (this.resizeRaf) cancelAnimationFrame(this.resizeRaf);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResizeBound);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMoveBound);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.controls.dispose();
    this.world.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
