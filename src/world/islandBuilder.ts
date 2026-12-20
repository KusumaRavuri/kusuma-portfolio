import * as THREE from 'three';
import {
  ACHIEVEMENT_STARS,
  CoreZoneId,
  EDUCATION_ITEMS,
  EXPERIENCE_ITEMS,
  PROJECT_ITEMS,
  SKILL_NODES,
  ZoneId,
} from '../data/portfolioData';
import { ProceduralTextures } from './textures';

export interface InteractiveMeta {
  kind: 'zone' | 'orb' | 'platform' | 'eduStar' | 'expFragment' | 'project' | 'skill' | 'achStar' | 'workshop' | 'secret';
  zoneId?: ZoneId;
  id?: string;
  label: string;
  worldAnchor: THREE.Object3D;
}

export interface BridgeHandle {
  zoneId: CoreZoneId;
  conduitMat: THREE.MeshStandardMaterial;
  nodes: THREE.Mesh[];
}

export interface PlatformHandle {
  group: THREE.Group;
  baseY: number;
  targetOffset: number;
  active: boolean;
  ringMat: THREE.MeshStandardMaterial;
}

export interface WorldHandles {
  root: THREE.Group;
  raycastTargets: THREE.Object3D[];
  hoverableEmissives: Map<string, THREE.MeshStandardMaterial[]>;

  // Core deck & atmosphere
  deckMat: THREE.MeshStandardMaterial;
  subCoreMat: THREE.MeshStandardMaterial;
  auroraRingMat: THREE.MeshBasicMaterial;
  auroraRing: THREE.Mesh;

  // Companion floating digital orb
  orbGroup: THREE.Group;
  orbCoreMat: THREE.MeshStandardMaterial;
  orbRing1: THREE.Mesh;
  orbRing2: THREE.Mesh;
  orbGlow: THREE.Sprite;
  orbLight: THREE.PointLight;

  // Hovering platforms
  platforms: PlatformHandle[];

  // Energy bridges
  bridges: BridgeHandle[];

  // Central Beacon (About)
  beaconPylons: THREE.Group[];
  beaconCrystal: THREE.Mesh;
  beaconCoreMat: THREE.MeshStandardMaterial;
  beaconShaftMat: THREE.MeshBasicMaterial;
  beaconShaft: THREE.Mesh;
  beaconHaloRings: THREE.Mesh[];
  beaconHoloPanels: THREE.Mesh[];
  beaconLight: THREE.PointLight;

  // Knowledge Observatory (Education)
  obsRings: THREE.Group[];
  obsStars: { group: THREE.Group; mat: THREE.MeshStandardMaterial; angle: number; radius: number; speed: number; y: number }[];
  obsLinkLine: THREE.Line;
  obsLinkMat: THREE.LineBasicMaterial;
  obsLight: THREE.PointLight;

  // Memory Chamber (Experience)
  chamberFragments: { group: THREE.Group; baseY: number; coreMat: THREE.MeshStandardMaterial; ring: THREE.Mesh }[];
  chamberArchMat: THREE.MeshStandardMaterial;
  chamberLight: THREE.PointLight;

  // Interactive Workshop (Projects)
  workshopLight: THREE.PointLight;
  workshopPowerStripMat: THREE.MeshStandardMaterial;
  workshopGantryArm: THREE.Group;
  workshopConsoleBars: THREE.Mesh[];
  projectArtifacts: {
    id: string;
    group: THREE.Group;
    turntable: THREE.Group;
    baseY: number;
    glowMat: THREE.MeshStandardMaterial;
    subParts: THREE.Object3D[];
  }[];

  // Energy Network (Skills)
  skillLight: THREE.PointLight;
  skillNodeMeshes: Map<string, { group: THREE.Group; mat: THREE.MeshStandardMaterial; halo: THREE.Sprite; baseY: number }>;
  skillEdges: { a: string; b: string; mat: THREE.MeshStandardMaterial }[];

  // Sky Constellation (Achievements)
  constellationStars: { id: string; group: THREE.Group; mat: THREE.MeshStandardMaterial; halo: THREE.Sprite; basePos: THREE.Vector3 }[];
  constellationEdges: { a: number; b: number; mat: THREE.LineBasicMaterial }[];

  // Agentic AI Workshop (Northern Ridge · IIIT Hyderabad)
  aiWorkshopCrystal: THREE.Mesh;
  aiWorkshopCoreMat: THREE.MeshStandardMaterial;
  aiWorkshopRingMat: THREE.MeshStandardMaterial;
  aiWorkshopOrbitalRings: THREE.Group[];
  aiWorkshopLight: THREE.PointLight;
  aiWorkshopGlow: THREE.Sprite;

  // Hidden Secret (Quiet Prism)
  secretGroup: THREE.Group;
  secretPetals: THREE.Group[];
  secretBlossom: THREE.Mesh;
  secretCoreMat: THREE.MeshStandardMaterial;
  secretLight: THREE.PointLight;
  secretSpark: THREE.Sprite;

  // Ambient dust / stars / floating rocks
  floatingRocks: THREE.InstancedMesh;
  dustPoints: THREE.Points;
  dustBasePositions: Float32Array;
  starPoints: THREE.Points;

  dispose: () => void;
}

const RAYCAST_LAYER = 1;

function addProxyHitbox(
  parent: THREE.Object3D,
  radius: number,
  height: number,
  yOffset: number,
  meta: Omit<InteractiveMeta, 'worldAnchor'>,
  raycastTargets: THREE.Object3D[],
  geometriesToDispose: THREE.BufferGeometry[],
  materialsToDispose: THREE.Material[],
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(radius, radius, height, 10);
  const mat = new THREE.MeshBasicMaterial({ visible: false });
  const proxy = new THREE.Mesh(geo, mat);
  proxy.position.set(0, yOffset, 0);
  proxy.layers.enable(RAYCAST_LAYER);
  const anchor = new THREE.Object3D();
  anchor.position.set(0, yOffset + height * 0.45, 0);
  parent.add(anchor);
  proxy.userData.interactive = { ...meta, worldAnchor: anchor } satisfies InteractiveMeta;
  parent.add(proxy);
  raycastTargets.push(proxy);
  geometriesToDispose.push(geo);
  materialsToDispose.push(mat);
  return proxy;
}

function addSphereProxy(
  parent: THREE.Object3D,
  radius: number,
  meta: Omit<InteractiveMeta, 'worldAnchor'>,
  raycastTargets: THREE.Object3D[],
  geometriesToDispose: THREE.BufferGeometry[],
  materialsToDispose: THREE.Material[],
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius, 10, 8);
  const mat = new THREE.MeshBasicMaterial({ visible: false });
  const proxy = new THREE.Mesh(geo, mat);
  proxy.layers.enable(RAYCAST_LAYER);
  const anchor = new THREE.Object3D();
  anchor.position.set(0, radius * 1.1, 0);
  parent.add(anchor);
  proxy.userData.interactive = { ...meta, worldAnchor: anchor } satisfies InteractiveMeta;
  parent.add(proxy);
  raycastTargets.push(proxy);
  geometriesToDispose.push(geo);
  materialsToDispose.push(mat);
  return proxy;
}

function addContactShadow(
  parent: THREE.Object3D,
  radius: number,
  y: number,
  tex: THREE.CanvasTexture,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  parent.add(mesh);
  geometries.push(geo);
  materials.push(mat);
  return mesh;
}

export function buildDigitalWorld(textures: ProceduralTextures): WorldHandles {
  const root = new THREE.Group();
  const raycastTargets: THREE.Object3D[] = [];
  const hoverableEmissives = new Map<string, THREE.MeshStandardMaterial[]>();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Shared PBR material palette
  const basaltMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.basaltColor,
      roughnessMap: textures.basaltRoughness,
      color: 0x162442,
      roughness: 0.88,
      metalness: 0.14,
      flatShading: true,
    }),
  );

  const obsidianMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b1224,
      roughness: 0.28,
      metalness: 0.78,
    }),
  );

  const brushedNavyMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.metalColor,
      color: 0x1b305c,
      roughness: 0.36,
      metalness: 0.84,
    }),
  );

  const silverTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9fc8f5,
      roughness: 0.22,
      metalness: 0.92,
    }),
  );

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x65c7ff,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.26,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  // =========================================================================
  // 1. FLOATING ISLAND TERRAIN & SUB-CORE
  // =========================================================================
  const islandGroup = new THREE.Group();
  root.add(islandGroup);

  // Main upper plateau (beveled disc with subtle procedural deck texture)
  const deckMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.deckColor,
      emissiveMap: textures.deckEmissive,
      emissive: new THREE.Color(0x287bff),
      emissiveIntensity: 0.12,
      roughness: 0.62,
      metalness: 0.35,
    }),
  );
  const deckGeo = trackGeo(new THREE.CylinderGeometry(4.4, 4.75, 0.55, 16));
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.y = -0.275;
  deckMesh.receiveShadow = true;
  islandGroup.add(deckMesh);

  // Outer chamfered structural ring around central plaza
  const outerTrimGeo = trackGeo(new THREE.TorusGeometry(4.52, 0.12, 8, 32));
  const outerTrim = new THREE.Mesh(outerTrimGeo, brushedNavyMat);
  outerTrim.rotation.x = Math.PI / 2;
  outerTrim.position.y = -0.02;
  islandGroup.add(outerTrim);

  // Sculpted underside rocky spire (central mass)
  const makeRockyUnderside = (radius: number, height: number, radialSegs: number, seed: number) => {
    const geo = new THREE.ConeGeometry(radius, height, radialSegs, 5);
    const pos = geo.attributes.position;
    if (pos) {
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const t = (vy + height / 2) / height; // 0 bottom tip -> 1 top base
        const n =
          Math.sin(vx * 0.9 + seed) * Math.cos(vz * 0.8 + seed * 1.7) * 0.48 +
          Math.sin(vy * 1.5 + seed * 0.5) * 0.25;
        const scale = 1 + n * (0.12 + (1 - t) * 0.28);
        pos.setX(i, vx * scale);
        pos.setZ(i, vz * scale);
        if (t > 0.95) pos.setY(i, vy);
      }
    }
    geo.computeVertexNormals();
    geo.rotateX(Math.PI); // tip pointing down
    return trackGeo(geo);
  };

  const centerRock = new THREE.Mesh(makeRockyUnderside(4.85, 6.2, 12, 1.3), basaltMat);
  centerRock.position.y = -3.65;
  islandGroup.add(centerRock);

  // Luminous subterranean energy crystal core peeking beneath the island
  const subCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x65c7ff,
      emissive: 0x287bff,
      emissiveIntensity: 0.7,
      roughness: 0.15,
      metalness: 0.2,
    }),
  );
  const subCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.15, 0)), subCoreMat);
  subCore.scale.set(0.9, 1.65, 0.9);
  subCore.position.y = -6.9;
  islandGroup.add(subCore);

  // Helper to build satellite island plateaus connected by energy bridges
  const buildSatelliteIsland = (x: number, y: number, z: number, radius: number, depth: number, seed: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const top = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius, radius * 1.06, 0.46, 12)), deckMat);
    top.position.y = -0.23;
    top.receiveShadow = true;
    g.add(top);

    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(radius + 0.04, 0.09, 8, 24)), brushedNavyMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.02;
    g.add(rim);

    const rock = new THREE.Mesh(makeRockyUnderside(radius * 1.02, depth, 9, seed), basaltMat);
    rock.position.y = -0.44 - depth / 2;
    g.add(rock);

    root.add(g);
    return g;
  };

  const obsIsland = buildSatelliteIsland(-7.2, 0.45, -5.2, 3.35, 4.4, 2.7);
  const expIsland = buildSatelliteIsland(7.4, 0.3, -4.8, 3.25, 4.1, 4.1);
  const projIsland = buildSatelliteIsland(7.2, 0.2, 5.2, 3.5, 4.6, 5.9);
  const skillIsland = buildSatelliteIsland(-7.4, 0.2, 5.0, 3.3, 4.2, 7.2);

  // Northern ridge arch backing the sky horizon — hosts the Agentic AI Workshop landmark
  const northRidge = buildSatelliteIsland(0, -0.5, -10.8, 2.35, 3.8, 9.4);
  const archSpireGeo = trackGeo(new THREE.ConeGeometry(0.6, 2.8, 5));
  const spireL = new THREE.Mesh(archSpireGeo, basaltMat);
  spireL.position.set(-1.65, 1.0, -0.65);
  spireL.rotation.z = -0.26;
  northRidge.add(spireL);
  const spireR = new THREE.Mesh(archSpireGeo, basaltMat);
  spireR.position.set(1.65, 1.0, -0.65);
  spireR.rotation.z = 0.26;
  northRidge.add(spireR);

  // Agentic AI Workshop (IIIT Hyderabad · October 2026)
  const aiWorkshopGroup = new THREE.Group();
  northRidge.add(aiWorkshopGroup);
  addContactShadow(aiWorkshopGroup, 1.95, 0.02, textures.contactShadow, geos, mats);

  // Layered octagonal-to-circular platform
  const aiPlatBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 1.82, 0.28, 8)), obsidianMat);
  aiPlatBase.position.y = 0.14;
  aiPlatBase.castShadow = true;
  aiPlatBase.receiveShadow = true;
  aiWorkshopGroup.add(aiPlatBase);

  const aiPlatMid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.18, 1.38, 0.24, 12)), brushedNavyMat);
  aiPlatMid.position.y = 0.4;
  aiPlatMid.castShadow = true;
  aiWorkshopGroup.add(aiPlatMid);

  const aiPlatCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.82, 0.96, 0.14, 12)), silverTrimMat);
  aiPlatCap.position.y = 0.59;
  aiWorkshopGroup.add(aiPlatCap);

  // Glowing blue accent ring inlaid around the platform
  const aiWorkshopRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x65c7ff,
      emissive: 0x287bff,
      emissiveIntensity: 0.95,
      roughness: 0.16,
      metalness: 0.35,
    }),
  );
  const aiBaseRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.36, 0.055, 10, 40)), aiWorkshopRingMat);
  aiBaseRing.rotation.x = Math.PI / 2;
  aiBaseRing.position.y = 0.3;
  aiWorkshopGroup.add(aiBaseRing);

  const aiTopRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.92, 0.032, 8, 36)), aiWorkshopRingMat);
  aiTopRing.rotation.x = Math.PI / 2;
  aiTopRing.position.y = 0.66;
  aiWorkshopGroup.add(aiTopRing);

  // Floating AI Crystal core
  const aiWorkshopCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8fddff,
      emissive: 0x287bff,
      emissiveIntensity: 1.05,
      roughness: 0.08,
      metalness: 0.16,
    }),
  );
  const aiWorkshopCrystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.46, 0)), aiWorkshopCoreMat);
  aiWorkshopCrystal.scale.set(0.82, 1.48, 0.82);
  aiWorkshopCrystal.position.y = 1.95;
  aiWorkshopGroup.add(aiWorkshopCrystal);

  const aiWorkshopGlow = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0x65c7ff,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  aiWorkshopGlow.scale.set(2.1, 2.1, 1);
  aiWorkshopGlow.position.y = 1.95;
  aiWorkshopGroup.add(aiWorkshopGlow);

  // Counter-rotating orbital rings around the AI crystal
  const aiWorkshopOrbitalRings: THREE.Group[] = [];
  const aiOrbSpecs = [
    { radius: 0.92, tube: 0.032, tiltX: 0.55, tiltZ: 0.25, mat: silverTrimMat },
    { radius: 1.18, tube: 0.024, tiltX: -0.45, tiltZ: 0.65, mat: aiWorkshopRingMat },
  ];
  aiOrbSpecs.forEach((spec) => {
    const og = new THREE.Group();
    og.position.y = 1.95;
    og.rotation.set(spec.tiltX, 0, spec.tiltZ);
    const torus = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(spec.radius, spec.tube, 8, 42)), spec.mat);
    og.add(torus);
    aiWorkshopGroup.add(og);
    aiWorkshopOrbitalRings.push(og);
  });

  // Soft blue lighting on the Northern Ridge
  const aiWorkshopLight = new THREE.PointLight(0x287bff, 6.2, 14, 1.4);
  aiWorkshopLight.position.set(0, 2.6, 0.4);
  aiWorkshopGroup.add(aiWorkshopLight);

  hoverableEmissives.set('workshop', [aiWorkshopCoreMat, aiWorkshopRingMat]);
  addProxyHitbox(
    aiWorkshopGroup,
    1.85,
    3.1,
    1.55,
    {
      kind: 'workshop',
      zoneId: 'workshop',
      id: 'agentic-ai-iiith',
      label: 'Agentic AI Workshop · IIIT Hyderabad',
    },
    raycastTargets,
    geos,
    mats,
  );

  // Subtle aurora halo ring high above the island (ignites when all zones awaken)
  const auroraRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x65c7ff,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const auroraRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(13.5, 0.22, 10, 64)), auroraRingMat);
  auroraRing.rotation.x = Math.PI / 2 - 0.12;
  auroraRing.position.y = 7.4;
  root.add(auroraRing);

  // =========================================================================
  // 2. ENERGY BRIDGES (visually awaken when zones activate)
  // =========================================================================
  const bridges: BridgeHandle[] = [];
  const bridgeSpecs: { zoneId: CoreZoneId; from: THREE.Vector3; to: THREE.Vector3 }[] = [
    { zoneId: 'education', from: new THREE.Vector3(-3.3, -0.04, -2.4), to: new THREE.Vector3(-4.7, 0.42, -3.4) },
    { zoneId: 'experience', from: new THREE.Vector3(3.4, -0.04, -2.2), to: new THREE.Vector3(4.9, 0.27, -3.2) },
    { zoneId: 'projects', from: new THREE.Vector3(3.3, -0.04, 2.3), to: new THREE.Vector3(4.7, 0.17, 3.4) },
    { zoneId: 'skills', from: new THREE.Vector3(-3.4, -0.04, 2.2), to: new THREE.Vector3(-4.9, 0.17, 3.3) },
    { zoneId: 'achievements', from: new THREE.Vector3(0, -0.04, -4.3), to: new THREE.Vector3(0, -0.5, -8.5) },
  ];

  bridgeSpecs.forEach((spec) => {
    const dir = new THREE.Vector3().subVectors(spec.to, spec.from);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(spec.from, spec.to).multiplyScalar(0.5);

    const bGroup = new THREE.Group();
    bGroup.position.copy(mid);
    bGroup.lookAt(spec.to);

    // Structural deck span
    const deckSpan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.14, len + 0.3)), brushedNavyMat);
    bGroup.add(deckSpan);

    // Side rails
    const railGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.12, len + 0.3));
    const railL = new THREE.Mesh(railGeo, obsidianMat);
    railL.position.set(-0.56, 0.12, 0);
    const railR = new THREE.Mesh(railGeo, obsidianMat);
    railR.position.set(0.56, 0.12, 0);
    bGroup.add(railL, railR);

    // Recessed glowing energy conduit strip
    const conduitMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e407a,
        emissive: 0x287bff,
        emissiveIntensity: 0.15,
        roughness: 0.25,
        metalness: 0.3,
      }),
    );
    const conduit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.06, len + 0.1)), conduitMat);
    conduit.position.y = 0.06;
    bGroup.add(conduit);

    const pulseNodes: THREE.Mesh[] = [];
    const nodeGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.05, 0.14));
    for (let i = 0; i < 4; i++) {
      const n = new THREE.Mesh(nodeGeo, conduitMat);
      n.position.set(0, 0.08, -len * 0.38 + (i / 3) * len * 0.76);
      bGroup.add(n);
      pulseNodes.push(n);
    }

    root.add(bGroup);
    bridges.push({ zoneId: spec.zoneId, conduitMat, nodes: pulseNodes });
  });

  // =========================================================================
  // 3. HOVERING INTERACTIVE STEPPING PLATFORMS
  // =========================================================================
  const platforms: PlatformHandle[] = [];
  const platformCoords: [number, number, number][] = [
    [0.0, 0.15, 6.2],
    [-4.3, 0.55, 0.2],
    [4.4, 0.45, 0.3],
  ];
  platformCoords.forEach(([x, y, z], idx) => {
    const pg = new THREE.Group();
    pg.position.set(x, y, z);

    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.75, 0.5, 0.24, 6)), obsidianMat);
    pg.add(base);
    const top = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.84, 0.8, 0.08, 6)), brushedNavyMat);
    top.position.y = 0.16;
    pg.add(top);

    const ringMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x65c7ff,
        emissive: 0x287bff,
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.5,
      }),
    );
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.62, 0.035, 8, 6)), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.21;
    pg.add(ring);

    addProxyHitbox(
      pg,
      0.95,
      0.8,
      0.15,
      { kind: 'platform', id: `platform-${idx}`, label: 'Hovering Platform' },
      raycastTargets,
      geos,
      mats,
    );

    root.add(pg);
    platforms.push({ group: pg, baseY: y, targetOffset: 0, active: false, ringMat });
  });

  // =========================================================================
  // 4. COMPANION FLOATING DIGITAL ORB (follows pointer subtly)
  // =========================================================================
  const orbGroup = new THREE.Group();
  orbGroup.position.set(-2.3, 3.0, 2.5);
  root.add(orbGroup);

  const orbCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8ad6ff,
      emissive: 0x287bff,
      emissiveIntensity: 1.15,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );
  const orbCore = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.32, 1)), orbCoreMat);
  orbGroup.add(orbCore);

  const orbRing1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.5, 0.022, 8, 32)), silverTrimMat);
  const orbRing2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.62, 0.016, 8, 32)), brushedNavyMat);
  orbRing2.rotation.x = Math.PI / 2.2;
  orbGroup.add(orbRing1, orbRing2);

  const orbGlow = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0x65c7ff,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  orbGlow.scale.set(1.9, 1.9, 1);
  orbGroup.add(orbGlow);

  const orbLight = new THREE.PointLight(0x65c7ff, 2.6, 8, 1.7);
  orbGroup.add(orbLight);

  addSphereProxy(
    orbGroup,
    0.72,
    { kind: 'orb', id: 'companion-orb', label: 'Resonance Orb' },
    raycastTargets,
    geos,
    mats,
  );

  // =========================================================================
  // 5. ZONE 1 — ABOUT ME: THE CENTRAL BEACON
  // =========================================================================
  const beaconGroup = new THREE.Group();
  root.add(beaconGroup);

  addContactShadow(beaconGroup, 2.9, 0.02, textures.contactShadow, geos, mats);

  // Stepped octagonal foundation
  const step1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.35, 2.65, 0.36, 8)), obsidianMat);
  step1.position.y = 0.18;
  step1.castShadow = true;
  step1.receiveShadow = true;
  beaconGroup.add(step1);

  const step2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 1.85, 0.42, 8)), brushedNavyMat);
  step2.position.y = 0.56;
  step2.castShadow = true;
  beaconGroup.add(step2);

  // 4 mechanical pylons that physically tilt outward & open when activated
  const beaconPylons: THREE.Group[] = [];
  const beaconEmissiveSet: THREE.MeshStandardMaterial[] = [];

  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(angle) * 1.18, 0.65, Math.sin(angle) * 1.18);
    pivot.rotation.y = -angle;

    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 3.3, 0.58)), brushedNavyMat);
    arm.position.set(0.15, 1.65, 0);
    arm.castShadow = true;
    pivot.add(arm);

    const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.75, 0.18)), silverTrimMat);
    fin.position.set(0.35, 1.75, 0);
    pivot.add(fin);

    const stripMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b8dff,
        emissive: 0x287bff,
        emissiveIntensity: 0.45,
        roughness: 0.2,
      }),
    );
    const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.85, 0.2)), stripMat);
    strip.position.set(-0.08, 1.7, 0);
    pivot.add(strip);
    beaconEmissiveSet.push(stripMat);

    beaconGroup.add(pivot);
    beaconPylons.push(pivot);
  }

  // Central levitating crystal core
  const beaconCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x80d4ff,
      emissive: 0x287bff,
      emissiveIntensity: 0.9,
      roughness: 0.1,
      metalness: 0.18,
    }),
  );
  beaconEmissiveSet.push(beaconCoreMat);
  const beaconCrystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.72, 0)), beaconCoreMat);
  beaconCrystal.scale.set(0.78, 1.65, 0.78);
  beaconCrystal.position.y = 2.6;
  beaconGroup.add(beaconCrystal);

  // Orbiting halo rings
  const beaconHaloRings: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const r = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.1 + i * 0.48, 0.035, 8, 40)),
      i === 0 ? silverTrimMat : brushedNavyMat,
    );
    r.position.y = 2.6;
    beaconGroup.add(r);
    beaconHaloRings.push(r);
  }

  // Soft vertical light shaft fading skyward
  const beaconShaftMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x3b9dff,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const beaconShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 1.05, 16, 20, 1, true)), beaconShaftMat);
  beaconShaft.position.y = 10.5;
  beaconGroup.add(beaconShaft);

  // 3 unfolding holographic arc panels around the beacon
  const beaconHoloPanels: THREE.Mesh[] = [];
  const holoMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.holoPanel,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  for (let i = 0; i < 3; i++) {
    const panel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.45, 0.92)), holoMat);
    const a = (i / 3) * Math.PI * 2 + 0.5;
    panel.position.set(Math.cos(a) * 2.25, 2.35, Math.sin(a) * 2.25);
    panel.lookAt(0, 2.35, 0);
    panel.scale.set(0.01, 0.01, 0.01);
    beaconGroup.add(panel);
    beaconHoloPanels.push(panel);
  }

  const beaconLight = new THREE.PointLight(0x287bff, 9, 24, 1.3);
  beaconLight.position.set(0, 3.6, 0);
  beaconGroup.add(beaconLight);

  hoverableEmissives.set('about', beaconEmissiveSet);
  addProxyHitbox(
    beaconGroup,
    2.2,
    4.6,
    2.3,
    { kind: 'zone', zoneId: 'about', label: 'The Central Beacon · About Me' },
    raycastTargets,
    geos,
    mats,
  );

  // =========================================================================
  // 6. ZONE 2 — EDUCATION: THE KNOWLEDGE OBSERVATORY
  // =========================================================================
  const obsGroup = new THREE.Group();
  obsIsland.add(obsGroup);
  addContactShadow(obsGroup, 2.2, 0.02, textures.contactShadow, geos, mats);

  const obsPlinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 2.1, 0.45, 12)), obsidianMat);
  obsPlinth.position.y = 0.22;
  obsGroup.add(obsPlinth);

  // Rotating gimbal armillary rings
  const obsRings: THREE.Group[] = [];
  const obsRingRadii = [1.55, 1.2, 0.85];
  obsRingRadii.forEach((rad, i) => {
    const rg = new THREE.Group();
    rg.position.y = 2.3;
    const torus = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(rad, i === 0 ? 0.065 : 0.045, 8, 42)),
      i % 2 === 0 ? silverTrimMat : brushedNavyMat,
    );
    rg.add(torus);
    obsGroup.add(rg);
    obsRings.push(rg);
  });

  // 3 interactive orbiting education stars
  const obsStars: WorldHandles['obsStars'] = [];
  const obsEmissives: THREE.MeshStandardMaterial[] = [];
  EDUCATION_ITEMS.forEach((item, i) => {
    const sg = new THREE.Group();
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x9de0ff,
        emissive: 0x287bff,
        emissiveIntensity: 0.75,
        roughness: 0.12,
        metalness: 0.1,
      }),
    );
    obsEmissives.push(mat);
    const body = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 1)), mat);
    sg.add(body);

    const halo = new THREE.Sprite(
      trackMat(
        new THREE.SpriteMaterial({
          map: textures.glowSprite,
          color: 0x65c7ff,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    halo.scale.set(1.25, 1.25, 1);
    sg.add(halo);

    addSphereProxy(
      sg,
      0.55,
      { kind: 'eduStar', zoneId: 'education', id: item.id, label: item.title },
      raycastTargets,
      geos,
      mats,
    );

    obsGroup.add(sg);
    obsStars.push({
      group: sg,
      mat,
      angle: (i / 3) * Math.PI * 2,
      radius: 1.85 + i * 0.25,
      speed: 0.22 - i * 0.04,
      y: 1.7 + i * 0.65,
    });
  });

  const obsLinkMat = trackMat(new THREE.LineBasicMaterial({ color: 0x65c7ff, transparent: true, opacity: 0.4 }));
  const obsLinkGeo = trackGeo(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]));
  const obsLinkLine = new THREE.Line(obsLinkGeo, obsLinkMat);
  obsGroup.add(obsLinkLine);

  const obsLight = new THREE.PointLight(0x65c7ff, 4.5, 14, 1.5);
  obsLight.position.set(0, 3.1, 0);
  obsGroup.add(obsLight);

  hoverableEmissives.set('education', obsEmissives);
  addProxyHitbox(
    obsGroup,
    2.1,
    3.8,
    1.9,
    { kind: 'zone', zoneId: 'education', label: 'Knowledge Observatory · Education' },
    raycastTargets,
    geos,
    mats,
  );

  // =========================================================================
  // 7. ZONE 3 — EXPERIENCE: THE MEMORY CHAMBER
  // =========================================================================
  const expGroup = new THREE.Group();
  expIsland.add(expGroup);
  addContactShadow(expGroup, 2.3, 0.02, textures.contactShadow, geos, mats);

  // Architectural crescent colonnade framing the memory chamber
  const chamberArchMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b8dff,
      emissive: 0x287bff,
      emissiveIntensity: 0.25,
      roughness: 0.2,
    }),
  );
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 0.85 + (i / 3) * Math.PI * 1.1;
    const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 3.1, 0.45)), brushedNavyMat);
    pillar.position.set(Math.cos(a) * 2.2, 1.55, Math.sin(a) * 2.2);
    pillar.lookAt(0, 1.55, 0);
    pillar.castShadow = true;
    expGroup.add(pillar);

    const vein = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 2.6, 0.08)), chamberArchMat);
    vein.position.set(0, 0, 0.22);
    pillar.add(vein);
  }
  const crownArc = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.2, 0.14, 8, 28, Math.PI * 1.12)), obsidianMat);
  crownArc.rotation.x = Math.PI / 2;
  crownArc.rotation.z = Math.PI * 0.85;
  crownArc.position.y = 3.12;
  expGroup.add(crownArc);

  // 3 floating memory fragments
  const chamberFragments: WorldHandles['chamberFragments'] = [];
  const expEmissives: THREE.MeshStandardMaterial[] = [];
  EXPERIENCE_ITEMS.forEach((item, i) => {
    const angle = (i / 3) * Math.PI * 2 + 0.4;
    const fg = new THREE.Group();
    const baseY = 1.65 + (i === 1 ? 0.35 : 0);
    fg.position.set(Math.cos(angle) * 1.15, baseY, Math.sin(angle) * 1.15);

    // Small pedestal directly underneath
    const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.42, 0.45, 6)), obsidianMat);
    ped.position.set(Math.cos(angle) * 1.15, 0.22, Math.sin(angle) * 1.15);
    expGroup.add(ped);

    const coreMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7fd1ff,
        emissive: 0x287bff,
        emissiveIntensity: 0.65,
        roughness: 0.15,
        metalness: 0.2,
      }),
    );
    expEmissives.push(coreMat);

    const geo =
      i === 0
        ? trackGeo(new THREE.OctahedronGeometry(0.36, 0))
        : i === 1
          ? trackGeo(new THREE.DodecahedronGeometry(0.33, 0))
          : trackGeo(new THREE.BoxGeometry(0.46, 0.46, 0.46));
    const core = new THREE.Mesh(geo, coreMat);
    fg.add(core);

    const shell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.62, 0.62)), glassMat);
    if (i !== 2) shell.rotation.set(0.6, 0.4, 0.2);
    fg.add(shell);

    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.55, 0.02, 8, 24)), silverTrimMat);
    ring.rotation.x = Math.PI / 2.6;
    fg.add(ring);

    addSphereProxy(
      fg,
      0.66,
      { kind: 'expFragment', zoneId: 'experience', id: item.id, label: item.role },
      raycastTargets,
      geos,
      mats,
    );

    expGroup.add(fg);
    chamberFragments.push({ group: fg, baseY, coreMat, ring });
  });

  const chamberLight = new THREE.PointLight(0x287bff, 4.2, 13, 1.5);
  chamberLight.position.set(0, 2.7, 0);
  expGroup.add(chamberLight);

  hoverableEmissives.set('experience', expEmissives);
  addProxyHitbox(
    expGroup,
    2.2,
    3.6,
    1.8,
    { kind: 'zone', zoneId: 'experience', label: 'Memory Chamber · Experience' },
    raycastTargets,
    geos,
    mats,
  );

  // =========================================================================
  // 8. ZONE 4 — PROJECTS: THE INTERACTIVE WORKSHOP
  // =========================================================================
  const projGroup = new THREE.Group();
  projIsland.add(projGroup);
  addContactShadow(projGroup, 2.5, 0.02, textures.contactShadow, geos, mats);

  // Workshop power strip around floor perimeter
  const workshopPowerStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b8dff,
      emissive: 0x287bff,
      emissiveIntensity: 0.28,
      roughness: 0.25,
    }),
  );
  const floorRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.65, 0.06, 8, 36)), workshopPowerStripMat);
  floorRing.rotation.x = Math.PI / 2;
  floorRing.position.y = 0.04;
  projGroup.add(floorRing);

  // Articulated robotic gantry arm at the rear of the workshop
  const gantryBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.6, 0.55, 8)), obsidianMat);
  gantryBase.position.set(0, 0.27, -2.05);
  projGroup.add(gantryBase);
  const gantryMast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 2.7, 0.32)), brushedNavyMat);
  gantryMast.position.set(0, 1.6, -2.05);
  projGroup.add(gantryMast);

  const workshopGantryArm = new THREE.Group();
  workshopGantryArm.position.set(0, 2.85, -2.05);
  const boom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.2, 2.0)), silverTrimMat);
  boom.position.set(0, 0, 0.9);
  workshopGantryArm.add(boom);
  const lampHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.32, 0.24, 8)), obsidianMat);
  lampHead.position.set(0, -0.18, 1.8);
  workshopGantryArm.add(lampHead);
  projGroup.add(workshopGantryArm);

  // Futuristic workshop console with oscillating holographic bars
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(0, 0, 2.1);
  consoleGroup.rotation.y = Math.PI;
  const consoleBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.72, 0.52)), obsidianMat);
  consoleBase.position.y = 0.36;
  consoleGroup.add(consoleBase);
  const consoleSlope = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.12, 0.62)), brushedNavyMat);
  consoleSlope.position.set(0, 0.76, -0.04);
  consoleSlope.rotation.x = 0.35;
  consoleGroup.add(consoleSlope);
  const workshopConsoleBars: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.38, 0.04)), workshopPowerStripMat);
    bar.position.set(-0.55 + i * 0.22, 1.05, 0.05);
    consoleGroup.add(bar);
    workshopConsoleBars.push(bar);
  }
  projGroup.add(consoleGroup);

  // 3 physical project artifacts on rotating turntables
  const projectArtifacts: WorldHandles['projectArtifacts'] = [];
  const projEmissives: THREE.MeshStandardMaterial[] = [];
  const artifactSlots: [number, number][] = [
    [-1.45, -0.25],
    [0.0, 0.3],
    [1.45, -0.25],
  ];

  PROJECT_ITEMS.forEach((proj, idx) => {
    const slot = artifactSlots[idx];
    if (!slot) return;
    const [sx, sz] = slot;
    const ag = new THREE.Group();
    ag.position.set(sx, 0, sz);

    const table = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.78, 0.42, 12)), obsidianMat);
    table.position.y = 0.21;
    ag.add(table);

    const turntable = new THREE.Group();
    turntable.position.y = 1.05;
    ag.add(turntable);

    const glowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x65c7ff,
        emissive: 0x287bff,
        emissiveIntensity: 0.6,
        roughness: 0.2,
        metalness: 0.3,
      }),
    );
    projEmissives.push(glowMat);
    const subParts: THREE.Object3D[] = [];

    if (proj.artifactType === 'drone') {
      // Autonomous AI Drone unit
      const body = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 1)), brushedNavyMat);
      body.scale.set(1.2, 0.65, 1.35);
      turntable.add(body);
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 10)), glowMat);
      eye.position.set(0, -0.02, 0.32);
      turntable.add(eye);
      for (let r = 0; r < 4; r++) {
        const ra = (r / 4) * Math.PI * 2 + Math.PI / 4;
        const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.05, 0.48)), silverTrimMat);
        arm.position.set(Math.cos(ra) * 0.28, 0.05, Math.sin(ra) * 0.28);
        arm.rotation.y = -ra + Math.PI / 2;
        turntable.add(arm);
        const rotor = new THREE.Group();
        rotor.position.set(Math.cos(ra) * 0.46, 0.1, Math.sin(ra) * 0.46);
        const duct = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.025, 6, 16)), obsidianMat);
        duct.rotation.x = Math.PI / 2;
        rotor.add(duct);
        const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.015, 0.045)), glowMat);
        rotor.add(blade);
        turntable.add(rotor);
        subParts.push(blade);
      }
    } else if (proj.artifactType === 'interface') {
      // Floating layered Web App Interface assembly (fans open when selected)
      for (let p = 0; p < 3; p++) {
        const layer = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(0.88 - p * 0.1, 0.6 - p * 0.07)),
          trackMat(
            new THREE.MeshBasicMaterial({
              map: textures.holoPanel,
              transparent: true,
              opacity: 0.55 + p * 0.15,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          ),
        );
        layer.position.set(0, 0.06 * p, -0.14 + p * 0.14);
        turntable.add(layer);
        subParts.push(layer);
      }
      const frame = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.56, 0.02, 6, 4)), glowMat);
      frame.rotation.z = Math.PI / 4;
      turntable.add(frame);
    } else {
      // AI Security interconnected shield node matrix
      const core = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.24, 0)), glowMat);
      turntable.add(core);
      for (let s = 0; s < 4; s++) {
        const sa = (s / 4) * Math.PI * 2;
        const shield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.42, 0.06)), brushedNavyMat);
        shield.position.set(Math.cos(sa) * 0.44, 0, Math.sin(sa) * 0.44);
        shield.lookAt(0, 0, 0);
        turntable.add(shield);
        subParts.push(shield);

        const node = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 8, 8)), silverTrimMat);
        node.position.set(Math.cos(sa) * 0.52, 0.34, Math.sin(sa) * 0.52);
        turntable.add(node);
        subParts.push(node);
      }
    }

    addProxyHitbox(
      ag,
      0.78,
      1.95,
      0.95,
      { kind: 'project', zoneId: 'projects', id: proj.id, label: proj.title },
      raycastTargets,
      geos,
      mats,
    );

    projGroup.add(ag);
    projectArtifacts.push({ id: proj.id, group: ag, turntable, baseY: 1.05, glowMat, subParts });
  });

  const workshopLight = new THREE.PointLight(0x287bff, 4.5, 14, 1.5);
  workshopLight.position.set(0, 3.2, 0.5);
  projGroup.add(workshopLight);

  hoverableEmissives.set('projects', projEmissives);
  addProxyHitbox(
    projGroup,
    2.65,
    3.1,
    1.55,
    { kind: 'zone', zoneId: 'projects', label: 'Interactive Workshop · Projects' },
    raycastTargets,
    geos,
    mats,
  );

  // =========================================================================
  // 9. ZONE 5 — SKILLS: THE ENERGY NETWORK
  // =========================================================================
  const skillGroup = new THREE.Group();
  skillIsland.add(skillGroup);
  addContactShadow(skillGroup, 2.3, 0.02, textures.contactShadow, geos, mats);

  const hubPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.9, 2.25, 0.3, 6)), obsidianMat);
  hubPad.position.y = 0.15;
  skillGroup.add(hubPad);

  const skillNodeMeshes = new Map<string, { group: THREE.Group; mat: THREE.MeshStandardMaterial; halo: THREE.Sprite; baseY: number }>();
  const skillEdges: WorldHandles['skillEdges'] = [];
  const edgeKeys = new Set<string>();
  const skillEmissives: THREE.MeshStandardMaterial[] = [];

  SKILL_NODES.forEach((node) => {
    const ng = new THREE.Group();
    ng.position.set(...node.position);

    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7fd1ff,
        emissive: 0x287bff,
        emissiveIntensity: 0.45,
        roughness: 0.18,
        metalness: 0.35,
      }),
    );
    skillEmissives.push(mat);

    const sphere = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.22, 1)), mat);
    ng.add(sphere);

    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.018, 6, 18)), silverTrimMat);
    ring.rotation.x = Math.PI / 2;
    ng.add(ring);

    const halo = new THREE.Sprite(
      trackMat(
        new THREE.SpriteMaterial({
          map: textures.glowSprite,
          color: 0x65c7ff,
          transparent: true,
          opacity: 0.38,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    halo.scale.set(0.95, 0.95, 1);
    ng.add(halo);

    addSphereProxy(
      ng,
      0.42,
      { kind: 'skill', zoneId: 'skills', id: node.id, label: node.label },
      raycastTargets,
      geos,
      mats,
    );

    skillGroup.add(ng);
    skillNodeMeshes.set(node.id, { group: ng, mat, halo, baseY: node.position[1] });
  });

  // Glowing connection tubes between skill nodes
  const nodeLookup = new Map(SKILL_NODES.map((n) => [n.id, new THREE.Vector3(...n.position)]));
  SKILL_NODES.forEach((node) => {
    const pa = nodeLookup.get(node.id)!;
    node.connections.forEach((targetId) => {
      const key = [node.id, targetId].sort().join('--');
      if (edgeKeys.has(key)) return;
      edgeKeys.add(key);
      const pb = nodeLookup.get(targetId);
      if (!pb) return;
      const curve = new THREE.LineCurve3(pa, pb);
      const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 1, 0.025, 6, false));
      const edgeMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x1f4788,
          emissive: 0x287bff,
          emissiveIntensity: 0.18,
          roughness: 0.3,
        }),
      );
      const tube = new THREE.Mesh(tubeGeo, edgeMat);
      skillGroup.add(tube);
      skillEdges.push({ a: node.id, b: targetId, mat: edgeMat });
    });
  });

  const skillLight = new THREE.PointLight(0x287bff, 4.2, 13, 1.5);
  skillLight.position.set(0, 2.8, 0);
  skillGroup.add(skillLight);

  hoverableEmissives.set('skills', skillEmissives);
  addProxyHitbox(
    skillGroup,
    2.1,
    3.6,
    1.8,
    { kind: 'zone', zoneId: 'skills', label: 'Energy Network · Skills' },
    raycastTargets,
    geos,
    mats,
  );

  // =========================================================================
  // 10. ZONE 6 — ACHIEVEMENTS: THE SKY CONSTELLATION
  // =========================================================================
  const constellationStars: WorldHandles['constellationStars'] = [];
  const achEmissives: THREE.MeshStandardMaterial[] = [];

  ACHIEVEMENT_STARS.forEach((star) => {
    const sg = new THREE.Group();
    const basePos = new THREE.Vector3(...star.position);
    sg.position.copy(basePos);

    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb9e8ff,
        emissive: 0x287bff,
        emissiveIntensity: 0.65,
        roughness: 0.1,
      }),
    );
    achEmissives.push(mat);

    const core = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.46, 0)), mat);
    sg.add(core);

    const crossRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.75, 0.025, 6, 24)), silverTrimMat);
    sg.add(crossRing);

    const halo = new THREE.Sprite(
      trackMat(
        new THREE.SpriteMaterial({
          map: textures.glowSprite,
          color: 0x65c7ff,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    halo.scale.set(2.4, 2.4, 1);
    sg.add(halo);

    addSphereProxy(
      sg,
      1.15,
      { kind: 'achStar', zoneId: 'achievements', id: star.id, label: star.title },
      raycastTargets,
      geos,
      mats,
    );

    root.add(sg);
    constellationStars.push({ id: star.id, group: sg, mat, halo, basePos });
  });

  const constellationEdges: WorldHandles['constellationEdges'] = [];
  for (let i = 0; i < ACHIEVEMENT_STARS.length - 1; i++) {
    const lineMat = trackMat(
      new THREE.LineBasicMaterial({
        color: 0x65c7ff,
        transparent: true,
        opacity: 0.14,
      }),
    );
    const starA = constellationStars[i];
    const starB = constellationStars[i + 1];
    if (!starA || !starB) continue;
    const lineGeo = trackGeo(
      new THREE.BufferGeometry().setFromPoints([starA.basePos, starB.basePos]),
    );
    const line = new THREE.Line(lineGeo, lineMat);
    root.add(line);
    constellationEdges.push({ a: i, b: i + 1, mat: lineMat });
  }
  hoverableEmissives.set('achievements', achEmissives);

  // =========================================================================
  // 11. HIDDEN INTERACTIVE SECRET — THE QUIET PRISM
  // =========================================================================
  const secretGroup = new THREE.Group();
  secretGroup.position.set(-2.4, -2.0, 8.2);
  root.add(secretGroup);

  const ledgeRock = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.95, 0)), basaltMat);
  ledgeRock.scale.set(1.2, 0.52, 1.05);
  ledgeRock.position.y = -0.3;
  secretGroup.add(ledgeRock);

  const secretPetals: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(a) * 0.25, 0.05, Math.sin(a) * 0.25);
    pivot.rotation.y = -a;
    const petal = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.62, 4)), brushedNavyMat);
    petal.position.y = 0.28;
    pivot.add(petal);
    secretGroup.add(pivot);
    secretPetals.push(pivot);
  }

  const secretCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x99e2ff,
      emissive: 0x65c7ff,
      emissiveIntensity: 0.7,
      roughness: 0.08,
    }),
  );
  const secretBlossom = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), secretCoreMat);
  secretBlossom.position.y = 0.28;
  secretGroup.add(secretBlossom);

  const secretSpark = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0x65c7ff,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  secretSpark.scale.set(1.05, 1.05, 1);
  secretSpark.position.y = 0.35;
  secretGroup.add(secretSpark);

  const secretLight = new THREE.PointLight(0x65c7ff, 1.6, 6, 1.5);
  secretLight.position.set(0, 0.55, 0);
  secretGroup.add(secretLight);

  addSphereProxy(
    secretGroup,
    0.85,
    { kind: 'secret', zoneId: 'secret', id: 'quiet-prism', label: 'A Faint Light' },
    raycastTargets,
    geos,
    mats,
  );

  // =========================================================================
  // 12. PERIPHERAL FLOATING ROCKS (InstancedMesh) & ATMOSPHERIC PARTICLES
  // =========================================================================
  const rockCount = 46;
  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.45, 0));
  const rockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x162647,
      roughness: 0.85,
      metalness: 0.16,
      flatShading: true,
    }),
  );
  const floatingRocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < rockCount; i++) {
    const angle = (i / rockCount) * Math.PI * 2 + Math.random() * 0.4;
    const dist = 12.5 + Math.random() * 14.5;
    const y = -8.5 + Math.random() * 15;
    const s = 0.45 + Math.random() * 1.35;
    dummy.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist);
    dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    dummy.scale.set(s * (0.8 + Math.random() * 0.4), s * (0.6 + Math.random() * 0.8), s);
    dummy.updateMatrix();
    floatingRocks.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.6 + (Math.random() - 0.5) * 0.04, 0.45, 0.14 + Math.random() * 0.12);
    floatingRocks.setColorAt(i, tint);
  }
  floatingRocks.instanceMatrix.needsUpdate = true;
  if (floatingRocks.instanceColor) floatingRocks.instanceColor.needsUpdate = true;
  floatingRocks.computeBoundingSphere();
  root.add(floatingRocks);

  // Ambient interactive floating dust motes around the island
  const dustCount = 260;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustBasePositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 2.5 + Math.random() * 15;
    const px = Math.cos(angle) * dist;
    const py = -3.0 + Math.random() * 14.5;
    const pz = Math.sin(angle) * dist;
    dustPositions[i * 3] = px;
    dustPositions[i * 3 + 1] = py;
    dustPositions[i * 3 + 2] = pz;
    dustBasePositions[i * 3] = px;
    dustBasePositions[i * 3 + 1] = py;
    dustBasePositions[i * 3 + 2] = pz;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      map: textures.glowSprite,
      color: 0x65c7ff,
      size: 0.24,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  root.add(dustPoints);

  // Deep sky starfield dome
  const starCount = 900;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 68 + Math.random() * 60;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const blueMix = Math.random();
    starColors[i * 3] = 0.65 + blueMix * 0.35;
    starColors[i * 3 + 1] = 0.8 + blueMix * 0.2;
    starColors[i * 3 + 2] = 1.0;
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = trackMat(
    new THREE.PointsMaterial({
      map: textures.glowSprite,
      size: 0.62,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const starPoints = new THREE.Points(starGeo, starMat);
  root.add(starPoints);

  return {
    root,
    raycastTargets,
    hoverableEmissives,
    deckMat,
    subCoreMat,
    auroraRingMat,
    auroraRing,
    orbGroup,
    orbCoreMat,
    orbRing1,
    orbRing2,
    orbGlow,
    orbLight,
    platforms,
    bridges,
    beaconPylons,
    beaconCrystal,
    beaconCoreMat,
    beaconShaftMat,
    beaconShaft,
    beaconHaloRings,
    beaconHoloPanels,
    beaconLight,
    obsRings,
    obsStars,
    obsLinkLine,
    obsLinkMat,
    obsLight,
    chamberFragments,
    chamberArchMat,
    chamberLight,
    workshopLight,
    workshopPowerStripMat,
    workshopGantryArm,
    workshopConsoleBars,
    projectArtifacts,
    skillLight,
    skillNodeMeshes,
    skillEdges,
    constellationStars,
    constellationEdges,
    aiWorkshopCrystal,
    aiWorkshopCoreMat,
    aiWorkshopRingMat,
    aiWorkshopOrbitalRings,
    aiWorkshopLight,
    aiWorkshopGlow,
    secretGroup,
    secretPetals,
    secretBlossom,
    secretCoreMat,
    secretLight,
    secretSpark,
    floatingRocks,
    dustPoints,
    dustBasePositions,
    starPoints,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
