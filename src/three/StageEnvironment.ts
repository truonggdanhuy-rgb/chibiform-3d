import * as THREE from 'three';
import type {
  InteriorFloorId,
  InteriorWallId,
  StageThemeId,
} from '../types/character';
import {
  createCityBuildingTexture,
  createContactShadowTexture,
  createExteriorHouseTexture,
  createExteriorWindowTexture,
  createInteriorFloorTexture,
  createInteriorWallTexture,
  createMeadowGrassTexture,
  createNameplateTexture,
  createRoadAsphaltTexture,
  createRoofShingleTexture,
  createSidewalkTileTexture,
  createSkyBackdropTexture,
} from './textures';

export type SceneLocation = 'yard' | 'inside';
export type HouseFloorLevel = 1 | 2;
export type MarkerActionId =
  | 'enter-house'
  | 'exit-house'
  | 'go-upstairs'
  | 'go-downstairs';

export interface MarkerTarget {
  mesh: THREE.Mesh;
  action: MarkerActionId;
  pos: THREE.Vector3;
}

export interface WallCutawayNode {
  upperGroup: THREE.Group;
  sillCapGroup: THREE.Group;
  normalX: number;
  normalZ: number;
}

export interface StageHandle {
  group: THREE.Group;
  contactShadowMesh: THREE.Mesh;
  partnerShadowMesh: THREE.Mesh;
  walkableYardMeshes: THREE.Object3D[];
  walkableFloor1Meshes: THREE.Object3D[];
  walkableFloor2Meshes: THREE.Object3D[];
  markerTargets: MarkerTarget[];
  showTapIndicator: (x: number, y: number, z: number) => void;
  updateTheme: (theme: StageThemeId, scene: THREE.Scene) => void;
  updateInteriorFloor: (floorId: InteriorFloorId) => void;
  updateInteriorWall: (wallId: InteriorWallId) => void;
  updateInteriorFloorColor: (hex: string) => void;
  updateInteriorWallColor: (hex: string) => void;
  updateFrame: (
    camera: THREE.Camera,
    target: THREE.Vector3,
    location: SceneLocation,
    floorLevel: HouseFloorLevel,
    elapsed: number,
    delta: number,
    smartWallCutaway: boolean,
  ) => void;
  dispose: () => void;
}

export const YARD_BOUNDS = {
  minX: -6.85,
  maxX: 6.85,
  minZ: 0.45,
  maxZ: 7.25,
  doorX: 0,
  doorZ: 0.62,
};

export const INTERIOR_BOUNDS = {
  minX: -5.45,
  maxX: 5.45,
  minZ: -3.75,
  maxZ: 3.75,
  wallMinX: -5.8,
  wallMaxX: 5.8,
  wallMinZ: -4.1,
  wallMaxZ: 4.1,
  floor2Y: 2.94,
  centerX: 0,
  centerZ: 0,
  exitX: -1.2,
  exitZ: 3.45,
  stairUpX: -0.85,
  stairUpZ: -3.25,
  stairDownX: -0.75,
  stairDownZ: -3.25,
};

export function createStageEnvironment(
  initialTheme: StageThemeId,
  initialFloor: InteriorFloorId,
  initialWall: InteriorWallId,
  scene: THREE.Scene,
  maxAnisotropy = 8,
  initialFloorColor = '#ffffff',
  initialWallColor = '#ffffff',
): StageHandle {
  const group = new THREE.Group();
  const outdoorGroup = new THREE.Group();
  const interiorGroup = new THREE.Group();
  const interiorGardenGroup = new THREE.Group();
  const floor1Group = new THREE.Group();
  const floor2Group = new THREE.Group();

  interiorGroup.add(interiorGardenGroup, floor1Group, floor2Group);
  group.add(outdoorGroup, interiorGroup);

  const walkableYardMeshes: THREE.Object3D[] = [];
  const walkableFloor1Meshes: THREE.Object3D[] = [];
  const walkableFloor2Meshes: THREE.Object3D[] = [];
  const markerTargets: MarkerTarget[] = [];

  const disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  } = { geometries: [], materials: [], textures: [] };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.textures.push(t);
    return t;
  };

  // ==================== SHARED MATERIALS ====================
  const woodOakMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#b47d4e', roughness: 0.72 }),
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#6b472c', roughness: 0.72 }),
  );
  const trimOakMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#c48f5a', roughness: 0.7 }),
  );
  const wallCapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#d6c8b6', roughness: 0.78 }),
  );
  const doorFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#e5ddd0', roughness: 0.74 }),
  );
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#3b8c32', roughness: 0.84 }),
  );
  const flowerOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.62 }),
  );
  const flowerPinkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.62 }),
  );
  const potTerraMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#a855f7', roughness: 0.7 }),
  );
  const terraPotMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#c87152', roughness: 0.8 }),
  );
  const fabricCreamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#ece5da', roughness: 0.88 }),
  );
  const fabricSageMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#8da38e', roughness: 0.86 }),
  );
  const pillowTerraMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#d47c5b', roughness: 0.84 }),
  );
  const rugMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#dfd3c3', roughness: 0.94 }),
  );
  const rugSageMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#c6d1c3', roughness: 0.94 }),
  );
  const ceramicWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.38 }),
  );
  const waterBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#7dd3fc', roughness: 0.2 }),
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#27272a',
      roughness: 0.45,
      metalness: 0.35,
    }),
  );
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#fbbf24',
      emissiveIntensity: 0.85,
      roughness: 0.35,
    }),
  );

  const portalMarkerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 0.9,
      roughness: 0.25,
    }),
  );
  const glowRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );

  const markerGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.42, 4));
  markerGeo.rotateX(Math.PI);
  const markerRingGeo = trackGeo(new THREE.CircleGeometry(0.36, 20));
  markerRingGeo.rotateX(-Math.PI / 2);

  const addPortalMarker = (
    parent: THREE.Group,
    x: number,
    baseY: number,
    z: number,
    action: MarkerActionId | null,
  ) => {
    const m = new THREE.Mesh(markerGeo, portalMarkerMat);
    m.position.set(x, baseY + 0.62, z);
    m.userData.baseY = baseY + 0.62;
    const ring = new THREE.Mesh(markerRingGeo, glowRingMat);
    ring.position.set(x, baseY + 0.025, z);
    parent.add(m, ring);
    if (action) {
      markerTargets.push({
        mesh: m,
        action,
        pos: new THREE.Vector3(x, baseY, z),
      });
    }
    return m;
  };

  // ==================== SKY BACKDROP ====================
  const skyGeo = trackGeo(new THREE.SphereGeometry(56, 32, 18));
  let currentSkyTex = createSkyBackdropTexture(initialTheme, maxAnisotropy);
  const skyMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: currentSkyTex,
      side: THREE.BackSide,
      fog: false,
    }),
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // Shared Grass, Sidewalk, Trees & Flowers helpers
  const grassTex = trackTex(createMeadowGrassTexture(maxAnisotropy));
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 }),
  );
  const meadowGeo = trackGeo(new THREE.CircleGeometry(46, 48));
  meadowGeo.rotateX(-Math.PI / 2);

  const stonePadMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#c2c7cf', roughness: 0.86 }),
  );
  const bushGeo = trackGeo(new THREE.DodecahedronGeometry(0.22, 0));
  const bloomGeo = trackGeo(new THREE.SphereGeometry(0.055, 8, 6));

  const addFlowerCluster = (parent: THREE.Group, fx: number, fz: number) => {
    const bush = new THREE.Mesh(bushGeo, foliageMat);
    bush.position.set(fx, 0.14, fz);
    bush.scale.set(1.2, 0.7, 0.9);
    bush.castShadow = true;
    parent.add(bush);
    for (let b = 0; b < 4; b++) {
      const fl = new THREE.Mesh(
        bloomGeo,
        b % 2 === 0 ? flowerOrangeMat : flowerPinkMat,
      );
      fl.position.set(
        fx + (b - 1.5) * 0.1,
        0.24 + (b % 2) * 0.04,
        fz + (b % 2 === 0 ? 0.08 : -0.06),
      );
      parent.add(fl);
    }
  };

  const addIndoorPlant = (
    parent: THREE.Group,
    px: number,
    baseY: number,
    pz: number,
    sc = 1,
  ) => {
    const pot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.2 * sc, 0.15 * sc, 0.32 * sc, 10)),
      terraPotMat,
    );
    pot.position.set(px, baseY + 0.16 * sc, pz);
    pot.castShadow = true;
    const leaves = new THREE.Mesh(
      trackGeo(new THREE.DodecahedronGeometry(0.28 * sc, 0)),
      foliageMat,
    );
    leaves.position.set(px, baseY + 0.48 * sc, pz);
    leaves.scale.set(0.95, 1.35, 0.95);
    leaves.castShadow = true;
    parent.add(pot, leaves);
  };

  // ==================== PART A: OUTDOOR YARD & COZY 2-STORY EXTERIOR ====================
  const outdoorMeadow = new THREE.Mesh(meadowGeo, grassMat);
  outdoorMeadow.position.y = -0.02;
  outdoorMeadow.receiveShadow = true;
  outdoorGroup.add(outdoorMeadow);
  walkableYardMeshes.push(outdoorMeadow);

  const sidewalkTex = trackTex(createSidewalkTileTexture(maxAnisotropy));
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.85 }),
  );
  const sidewalkMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(34, 0.06, 2.2)),
    sidewalkMat,
  );
  sidewalkMesh.position.set(0, 0.0, 6.6);
  sidewalkMesh.receiveShadow = true;
  outdoorGroup.add(sidewalkMesh);
  walkableYardMeshes.push(sidewalkMesh);

  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#aeb5bf', roughness: 0.82 }),
  );
  const curbMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(34, 0.09, 0.22)),
    curbMat,
  );
  curbMesh.position.set(0, 0.025, 7.82);
  curbMesh.receiveShadow = true;
  outdoorGroup.add(curbMesh);

  const roadTex = trackTex(createRoadAsphaltTexture(maxAnisotropy));
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 }),
  );
  const roadGeo = trackGeo(new THREE.PlaneGeometry(42, 6.2));
  roadGeo.rotateX(-Math.PI / 2);
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.position.set(0, -0.004, 11.03);
  roadMesh.receiveShadow = true;
  outdoorGroup.add(roadMesh);

  const fenceWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#f4f6f8', roughness: 0.72 }),
  );
  const picketPositions: { x: number; z: number; rotY: number }[] = [];
  for (let x = -7.25; x <= -1.35; x += 0.34) {
    picketPositions.push({ x, z: 5.45, rotY: 0 });
  }
  for (let x = 1.35; x <= 7.25; x += 0.34) {
    picketPositions.push({ x, z: 5.45, rotY: 0 });
  }
  for (let z = -7.0; z <= 5.25; z += 0.34) {
    picketPositions.push({ x: -7.4, z, rotY: Math.PI * 0.5 });
    picketPositions.push({ x: 7.4, z, rotY: Math.PI * 0.5 });
  }
  for (let x = -7.2; x <= 7.2; x += 0.34) {
    picketPositions.push({ x, z: -7.2, rotY: 0 });
  }

  const picketShape = new THREE.Shape();
  picketShape.moveTo(-0.085, 0);
  picketShape.lineTo(0.085, 0);
  picketShape.lineTo(0.085, 0.52);
  picketShape.lineTo(0, 0.66);
  picketShape.lineTo(-0.085, 0.52);
  picketShape.closePath();
  const picketGeo = trackGeo(
    new THREE.ExtrudeGeometry(picketShape, { depth: 0.045, bevelEnabled: false }),
  );
  picketGeo.translate(0, 0, -0.0225);

  const picketInst = new THREE.InstancedMesh(
    picketGeo,
    fenceWhiteMat,
    picketPositions.length,
  );
  picketInst.castShadow = true;
  picketInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  picketPositions.forEach((p, idx) => {
    dummy.position.set(p.x, 0, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    picketInst.setMatrixAt(idx, dummy.matrix);
  });
  picketInst.instanceMatrix.needsUpdate = true;
  picketInst.computeBoundingSphere();
  outdoorGroup.add(picketInst);

  const railSpecs: [number, number, number, number, number][] = [
    [-4.28, 5.405, 6.08, 0.036, 0],
    [4.28, 5.405, 6.08, 0.036, 0],
    [-7.355, -0.88, 12.48, 0.036, Math.PI * 0.5],
    [7.355, -0.88, 12.48, 0.036, Math.PI * 0.5],
    [0, -7.155, 14.62, 0.036, 0],
  ];
  for (const [rx, rz, len, thick, rotY] of railSpecs) {
    const rGeo = trackGeo(new THREE.BoxGeometry(len, 0.072, thick));
    for (const ry of [0.18, 0.44]) {
      const rail = new THREE.Mesh(rGeo, fenceWhiteMat);
      rail.position.set(rx, ry, rz);
      rail.rotation.y = rotY;
      rail.castShadow = true;
      outdoorGroup.add(rail);
    }
  }

  const postPositions: [number, number][] = [
    [-7.4, 5.45],
    [-1.15, 5.45],
    [1.15, 5.45],
    [7.4, 5.45],
    [-7.4, -7.2],
    [7.4, -7.2],
  ];
  const postGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.78, 0.16));
  const postCapGeo = trackGeo(new THREE.ConeGeometry(0.125, 0.12, 4));
  postCapGeo.rotateY(Math.PI * 0.25);
  for (const [px, pz] of postPositions) {
    const post = new THREE.Mesh(postGeo, fenceWhiteMat);
    post.position.set(px, 0.39, pz);
    post.castShadow = true;
    const cap = new THREE.Mesh(postCapGeo, fenceWhiteMat);
    cap.position.set(px, 0.842, pz);
    outdoorGroup.add(post, cap);
  }

  // Gate Signboard: legs cleanly recessed behind the signboard (zero coplanar Z-fighting)
  const signTex = trackTex(createNameplateTexture('ChibiForm Home', maxAnisotropy));
  const signFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const signGroup = new THREE.Group();
  signGroup.position.set(-2.45, 0, 5.64);
  const signLegGeo = trackGeo(new THREE.BoxGeometry(0.085, 1.04, 0.07));
  for (const sx of [-0.56, 0.56]) {
    const leg = new THREE.Mesh(signLegGeo, darkWoodMat);
    leg.position.set(sx, 0.52, -0.048);
    leg.castShadow = true;
    signGroup.add(leg);
  }
  const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.46, 0.64, 0.068)), [
    darkWoodMat,
    darkWoodMat,
    darkWoodMat,
    darkWoodMat,
    signFaceMat,
    darkWoodMat,
  ]);
  board.position.set(0, 0.84, 0.024);
  board.castShadow = true;
  const boardCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.52, 0.05, 0.085)),
    darkWoodMat,
  );
  boardCap.position.set(0, 1.186, 0.024);
  boardCap.castShadow = true;
  signGroup.add(board, boardCap);
  outdoorGroup.add(signGroup);

  const paverGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.04, 0.48));
  for (let i = 0; i < 4; i++) {
    const pz = 4.6 - i * 0.92;
    for (const px of [-0.42, 0.42]) {
      const paver = new THREE.Mesh(paverGeo, stonePadMat);
      paver.position.set(px, 0.008, pz);
      paver.receiveShadow = true;
      outdoorGroup.add(paver);
      walkableYardMeshes.push(paver);
    }
  }
  const porchPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, 0.06, 0.96)),
    stonePadMat,
  );
  porchPad.position.set(0, 0.015, 0.48);
  porchPad.receiveShadow = true;
  outdoorGroup.add(porchPad);
  walkableYardMeshes.push(porchPad);

  const outdoorMarkers: THREE.Mesh[] = [];
  outdoorMarkers.push(addPortalMarker(outdoorGroup, 0, 0.03, 6.08, null));
  outdoorMarkers.push(
    addPortalMarker(
      outdoorGroup,
      YARD_BOUNDS.doorX,
      0.045,
      YARD_BOUNDS.doorZ,
      'enter-house',
    ),
  );

  for (const fx of [-3.6, -2.55, -1.55, 1.55, 2.55, 3.6]) {
    addFlowerCluster(outdoorGroup, fx, 0.36);
  }

  const potGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.32, 12));
  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#452c1e', roughness: 0.95 }),
  );
  const soilGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 10));
  for (const pz of [2.1, 2.95, 3.8]) {
    const pot = new THREE.Mesh(potGeo, potTerraMat);
    pot.position.set(6.75, 0.16, pz);
    pot.castShadow = true;
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.set(6.75, 0.31, pz);
    const sprout = new THREE.Mesh(bushGeo, foliageMat);
    sprout.scale.setScalar(0.55);
    sprout.position.set(6.75, 0.4, pz);
    outdoorGroup.add(pot, soil, sprout);
  }

  const benchGroup = new THREE.Group();
  benchGroup.position.set(5.55, 0, 1.35);
  benchGroup.rotation.y = -0.35;
  const bSeat = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.35, 0.07, 0.46)),
    woodOakMat,
  );
  bSeat.position.y = 0.38;
  bSeat.castShadow = true;
  const bBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.35, 0.38, 0.06)),
    woodOakMat,
  );
  bBack.position.set(0, 0.64, -0.2);
  bBack.rotation.x = -0.14;
  bBack.castShadow = true;
  const benchLegGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.38, 0.42));
  for (const lx of [-0.55, 0.55]) {
    const leg = new THREE.Mesh(benchLegGeo, darkWoodMat);
    leg.position.set(lx, 0.19, 0);
    leg.castShadow = true;
    benchGroup.add(leg);
  }
  benchGroup.add(bSeat, bBack);
  outdoorGroup.add(benchGroup);

  // Cozy 2-Story House Exterior (zero Z-fighting, opaque windows)
  const extHouseGroup = new THREE.Group();
  outdoorGroup.add(extHouseGroup);

  const exteriorTex = trackTex(createExteriorHouseTexture(maxAnisotropy));
  const exteriorWallMat = trackMat(
    new THREE.MeshStandardMaterial({ map: exteriorTex, roughness: 0.86 }),
  );
  const exteriorUpperWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#f2e8d7', roughness: 0.86 }),
  );
  const exteriorWindowTex = trackTex(createExteriorWindowTexture(maxAnisotropy));
  const exteriorWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: exteriorWindowTex,
      roughness: 0.38,
      metalness: 0.08,
    }),
  );
  const roofTex = trackTex(createRoofShingleTexture(maxAnisotropy));
  const roofMat = trackMat(
    new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.82 }),
  );

  const addOpaqueFramedWindow = (
    parent: THREE.Group,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    rotY: number,
    withFlowerBox: boolean,
  ) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    const pane = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w - 0.09, h - 0.09, 0.04)),
      exteriorWindowMat,
    );
    pane.position.z = 0.024;
    wg.add(pane);

    const hBarGeo = trackGeo(new THREE.BoxGeometry(w + 0.09, 0.09, 0.1));
    const vBarGeo = trackGeo(new THREE.BoxGeometry(0.09, h - 0.092, 0.1));
    const mullVGeo = trackGeo(new THREE.BoxGeometry(0.04, h - 0.092, 0.025));
    const mullHGeo = trackGeo(new THREE.BoxGeometry(w - 0.092, 0.04, 0.025));

    const topF = new THREE.Mesh(hBarGeo, trimOakMat);
    topF.position.set(0, h * 0.5, 0.052);
    const botF = new THREE.Mesh(hBarGeo, trimOakMat);
    botF.position.set(0, -h * 0.5, 0.052);
    const leftF = new THREE.Mesh(vBarGeo, trimOakMat);
    leftF.position.set(-w * 0.5, 0, 0.052);
    const rightF = new THREE.Mesh(vBarGeo, trimOakMat);
    rightF.position.set(w * 0.5, 0, 0.052);
    const mV = new THREE.Mesh(mullVGeo, trimOakMat);
    mV.position.set(0, 0, 0.058);
    const mH = new THREE.Mesh(mullHGeo, trimOakMat);
    mH.position.set(0, 0.08, 0.085);
    wg.add(topF, botF, leftF, rightF, mV, mH);

    if (withFlowerBox) {
      const box = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w * 0.92, 0.18, 0.22)),
        woodOakMat,
      );
      box.position.set(0, -h * 0.5 - 0.145, 0.13);
      wg.add(box);
      for (let i = -2; i <= 2; i++) {
        const fl = new THREE.Mesh(
          bloomGeo,
          i % 2 === 0 ? flowerOrangeMat : flowerPinkMat,
        );
        fl.position.set(i * (w * 0.15), -h * 0.5 - 0.02, 0.16);
        wg.add(fl);
      }
    }
    parent.add(wg);
  };

  const gfBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.6, 2.5, 6.2)),
    exteriorWallMat,
  );
  gfBox.position.set(0, 1.25, -3.1);
  gfBox.castShadow = true;
  gfBox.receiveShadow = true;
  extHouseGroup.add(gfBox);

  const gfCornerGeo = trackGeo(new THREE.BoxGeometry(0.24, 2.496, 0.24));
  for (const [cx, cz] of [
    [-4.3, 0.0],
    [4.3, 0.0],
    [-4.3, -6.2],
    [4.3, -6.2],
  ] as const) {
    const col = new THREE.Mesh(gfCornerGeo, trimOakMat);
    col.position.set(cx, 1.248, cz);
    col.castShadow = true;
    extHouseGroup.add(col);
  }

  // Disjoint 3-piece exterior doorframe flanking the recessed door leaf
  const extDoorJambGeo = trackGeo(new THREE.BoxGeometry(0.1, 2.12, 0.14));
  for (const dx of [-0.73, 0.73]) {
    const jamb = new THREE.Mesh(extDoorJambGeo, trimOakMat);
    jamb.position.set(dx, 1.06, 0.072);
    extHouseGroup.add(jamb);
  }
  const extDoorLintel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.356, 0.1, 0.14)),
    trimOakMat,
  );
  extDoorLintel.position.set(0, 2.07, 0.072);

  const extDoorLeaf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.356, 2.016, 0.08)),
    woodOakMat,
  );
  extDoorLeaf.position.set(0, 1.01, 0.044);
  extDoorLeaf.castShadow = true;
  const extDoorGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.56, 0.68, 0.03)),
    exteriorWindowMat,
  );
  extDoorGlass.position.set(0, 1.44, 0.102);
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#eab308',
      metalness: 0.75,
      roughness: 0.25,
    }),
  );
  const extKnob = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.055, 10, 8)),
    brassMat,
  );
  extKnob.position.set(0.48, 0.96, 0.13);
  const porchRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.35, 0.13, 0.98)),
    roofMat,
  );
  porchRoof.position.set(0, 2.31, 0.49);
  porchRoof.rotation.x = 0.16;
  porchRoof.castShadow = true;

  const lanternGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.16, 8));
  for (const lx of [-1.02, 1.02]) {
    const lan = new THREE.Mesh(lanternGeo, lanternGlowMat);
    lan.position.set(lx, 1.85, 0.14);
    extHouseGroup.add(lan);
  }
  extHouseGroup.add(extDoorLintel, extDoorLeaf, extDoorGlass, extKnob, porchRoof);

  addOpaqueFramedWindow(extHouseGroup, 1.55, 1.15, -2.55, 1.38, 0.01, 0, true);
  addOpaqueFramedWindow(extHouseGroup, 1.55, 1.15, 2.55, 1.38, 0.01, 0, true);
  addOpaqueFramedWindow(extHouseGroup, 1.8, 1.15, -4.31, 1.38, -3.1, -Math.PI * 0.5, false);
  addOpaqueFramedWindow(extHouseGroup, 1.8, 1.15, 4.31, 1.38, -3.1, Math.PI * 0.5, false);

  const beltTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.92, 0.16, 6.52)),
    trimOakMat,
  );
  beltTrim.position.set(0, 2.58, -3.1);
  beltTrim.castShadow = true;
  extHouseGroup.add(beltTrim);

  const sfBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.3, 2.26, 5.6)),
    exteriorUpperWallMat,
  );
  sfBox.position.set(0, 3.79, -3.35);
  sfBox.castShadow = true;
  sfBox.receiveShadow = true;
  extHouseGroup.add(sfBox);

  const sfCornerGeo = trackGeo(new THREE.BoxGeometry(0.22, 2.256, 0.22));
  for (const [cx, cz] of [
    [-4.15, -0.55],
    [4.15, -0.55],
    [-4.15, -6.15],
    [4.15, -6.15],
  ] as const) {
    const col = new THREE.Mesh(sfCornerGeo, trimOakMat);
    col.position.set(cx, 3.79, cz);
    col.castShadow = true;
    extHouseGroup.add(col);
  }

  const balconyDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.4, 0.14, 1.04)),
    woodOakMat,
  );
  balconyDeck.position.set(0, 2.732, -0.02);
  balconyDeck.castShadow = true;
  extHouseGroup.add(balconyDeck);

  const balFrontRail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.38, 0.08, 0.095)),
    trimOakMat,
  );
  balFrontRail.position.set(0, 3.465, 0.45);
  const balFrontMid = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.34, 0.05, 0.03)),
    darkWoodMat,
  );
  balFrontMid.position.set(0, 3.06, 0.388);
  extHouseGroup.add(balFrontRail, balFrontMid);

  const balPostGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.62, 0.085));
  for (let bx = -2.14; bx <= 2.15; bx += 0.535) {
    const bp = new THREE.Mesh(balPostGeo, trimOakMat);
    bp.position.set(bx, 3.112, 0.45);
    extHouseGroup.add(bp);
  }
  for (const sx of [-2.14, 2.14]) {
    const sideRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.94)),
      trimOakMat,
    );
    sideRail.position.set(sx, 3.465, -0.072);
    extHouseGroup.add(sideRail);
  }

  addOpaqueFramedWindow(extHouseGroup, 1.95, 1.65, 0, 3.65, -0.54, 0, false);
  addOpaqueFramedWindow(extHouseGroup, 1.35, 1.08, -2.75, 3.85, -0.54, 0, true);
  addOpaqueFramedWindow(extHouseGroup, 1.35, 1.08, 2.75, 3.85, -0.54, 0, true);
  addOpaqueFramedWindow(extHouseGroup, 1.55, 1.08, -4.16, 3.85, -3.35, -Math.PI * 0.5, false);
  addOpaqueFramedWindow(extHouseGroup, 1.55, 1.08, 4.16, 3.85, -3.35, Math.PI * 0.5, false);

  const roofPitch = 0.34;
  const slopeLen = Math.hypot(4.15, 1.48) + 0.65;
  const slopeGeo = trackGeo(new THREE.BoxGeometry(slopeLen, 0.16, 6.45));
  const leftRoofSlope = new THREE.Mesh(slopeGeo, roofMat);
  leftRoofSlope.position.set(-2.32, 5.72, -3.35);
  leftRoofSlope.rotation.z = roofPitch;
  leftRoofSlope.castShadow = true;

  const rightRoofSlope = new THREE.Mesh(slopeGeo, roofMat);
  rightRoofSlope.position.set(2.32, 5.72, -3.35);
  rightRoofSlope.rotation.z = -roofPitch;
  rightRoofSlope.castShadow = true;

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-4.04, 0);
  gableShape.lineTo(4.04, 0);
  gableShape.lineTo(0, 1.24);
  gableShape.closePath();
  const gableGeo = trackGeo(
    new THREE.ExtrudeGeometry(gableShape, { depth: 0.16, bevelEnabled: false }),
  );
  const frontGable = new THREE.Mesh(gableGeo, exteriorUpperWallMat);
  frontGable.position.set(0, 4.924, -0.71);
  const backGable = new THREE.Mesh(gableGeo, exteriorUpperWallMat);
  backGable.position.set(0, 4.924, -6.15);

  const ridgeCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.24, 6.56)),
    trimOakMat,
  );
  ridgeCap.position.set(0, 6.54, -3.35);
  ridgeCap.castShadow = true;

  const chimneyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#b46952', roughness: 0.85 }),
  );
  const chimney = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.66, 1.35, 0.66)),
    chimneyMat,
  );
  chimney.position.set(-2.35, 6.28, -4.55);
  chimney.castShadow = true;

  extHouseGroup.add(
    leftRoofSlope,
    rightRoofSlope,
    frontGable,
    backGable,
    ridgeCap,
    chimney,
  );

  // Outer Trees, Mountains & City Skyline (shared helper populates any parent)
  const treeTrunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#784b2a', roughness: 0.9 }),
  );
  const treeLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#42a329',
      roughness: 0.82,
      flatShading: true,
    }),
  );
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 1.45, 7));
  const crownLowGeo = trackGeo(new THREE.ConeGeometry(1.15, 1.45, 7));
  const crownMidGeo = trackGeo(new THREE.ConeGeometry(0.92, 1.3, 7));
  const crownTopGeo = trackGeo(new THREE.ConeGeometry(0.62, 1.05, 7));

  const addTrees = (parent: THREE.Group, list: [number, number, number][]) => {
    for (const [tx, tz, sc] of list) {
      const tGroup = new THREE.Group();
      tGroup.position.set(tx, 0, tz);
      tGroup.scale.setScalar(sc);
      const tr = new THREE.Mesh(trunkGeo, treeTrunkMat);
      tr.position.y = 0.72;
      tr.castShadow = true;
      const c1 = new THREE.Mesh(crownLowGeo, treeLeafMat);
      c1.position.y = 1.65;
      c1.castShadow = true;
      const c2 = new THREE.Mesh(crownMidGeo, treeLeafMat);
      c2.position.y = 2.38;
      const c3 = new THREE.Mesh(crownTopGeo, treeLeafMat);
      c3.position.y = 3.0;
      tGroup.add(tr, c1, c2, c3);
      parent.add(tGroup);
    }
  };

  addTrees(outdoorGroup, [
    [-9.5, -3.5, 1.25],
    [-11.2, 1.2, 1.05],
    [-9.2, -9.5, 1.35],
    [-4.2, -10.4, 1.15],
    [1.8, -10.8, 1.3],
    [8.8, -8.5, 1.25],
    [9.4, -3.2, 1.4],
    [9.8, 1.8, 1.15],
    [12.2, -5.8, 1.1],
    [-13.0, -7.2, 1.2],
  ]);

  const mountainNearMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5f9e6e',
      roughness: 0.92,
      flatShading: true,
    }),
  );
  const mountainFarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#7da8b8',
      roughness: 0.95,
      flatShading: true,
    }),
  );
  const hillGeo = trackGeo(new THREE.ConeGeometry(6.8, 7.2, 6));
  const farPeakGeo = trackGeo(new THREE.ConeGeometry(9.0, 12.5, 5));

  const addHorizonBackdrop = (parent: THREE.Group) => {
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      const dist = 28 + (i % 3) * 3.5;
      const hill = new THREE.Mesh(
        i % 2 === 0 ? hillGeo : farPeakGeo,
        i % 2 === 0 ? mountainNearMat : mountainFarMat,
      );
      hill.position.set(
        Math.cos(angle) * dist,
        (i % 2 === 0 ? 2.4 : 4.6) + (i % 3) * 0.4,
        Math.sin(angle) * dist - 2,
      );
      hill.rotation.y = i * 0.7;
      hill.scale.set(1.2, i % 3 === 0 ? 1.15 : 0.82, 0.95);
      parent.add(hill);
    }
  };
  addHorizonBackdrop(outdoorGroup);

  const cityMat1 = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createCityBuildingTexture('#9db2c8', maxAnisotropy)),
      roughness: 0.85,
    }),
  );
  const cityMat2 = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createCityBuildingTexture('#b2bfd0', maxAnisotropy)),
      roughness: 0.85,
    }),
  );
  const cityAngles = [
    -2.65, -2.48, -2.32, -2.18, -2.02, -1.86,
    -0.85, -0.68, -0.52, -0.36, -0.18,
  ];
  cityAngles.forEach((ang, idx) => {
    const dist = 24.5 + (idx % 3) * 2.5;
    const bw = 2.0 + (idx % 3) * 0.65;
    const bh = 5.5 + (idx % 4) * 2.4;
    const bd = 1.8 + (idx % 2) * 0.6;
    const tower = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw, bh, bd)),
      idx % 2 === 0 ? cityMat1 : cityMat2,
    );
    tower.position.set(
      Math.cos(ang) * dist,
      bh * 0.5 - 0.1,
      Math.sin(ang) * dist - 2,
    );
    tower.lookAt(0, bh * 0.5, -2);
    outdoorGroup.add(tower);
  });

  // ==================== PART B: GROUNDED GARDEN SURROUND FOR INSIDE MODE ====================
  // Matches Avatar Musik interior screenshots: grass lawn, flowers & stepping stones hug the cutaway walls!
  const inMeadow = new THREE.Mesh(meadowGeo, grassMat);
  inMeadow.position.y = -0.065;
  inMeadow.receiveShadow = true;
  interiorGardenGroup.add(inMeadow);

  // Flower clusters & stepping stones right outside front wall (z = 4.55)
  for (const fx of [-4.8, -3.5, -2.3, 0.3, 1.7, 3.1, 4.5]) {
    addFlowerCluster(interiorGardenGroup, fx, 4.48);
  }
  for (const fz of [-3.2, -1.6, 0.4, 2.2]) {
    addFlowerCluster(interiorGardenGroup, 6.22, fz);
    addFlowerCluster(interiorGardenGroup, -6.22, fz);
  }
  for (let i = 0; i < 3; i++) {
    const pz = 5.15 + i * 0.85;
    for (const px of [-1.62, -0.78]) {
      const st = new THREE.Mesh(paverGeo, stonePadMat);
      st.position.set(px, -0.015, pz);
      st.receiveShadow = true;
      interiorGardenGroup.add(st);
    }
  }
  const frontStepPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.7, 0.05, 0.72)),
    stonePadMat,
  );
  frontStepPad.position.set(-1.2, -0.01, 4.42);
  interiorGardenGroup.add(frontStepPad);

  addTrees(interiorGardenGroup, [
    [-10.2, -5.5, 1.25],
    [-11.8, 1.5, 1.15],
    [-7.5, -8.5, 1.3],
    [2.5, -9.2, 1.2],
    [9.8, -7.0, 1.3],
    [10.8, 0.5, 1.2],
  ]);
  addHorizonBackdrop(interiorGardenGroup);

  // ==================== PART C: MULTI-ROOM 2-STORY 3D INTERIOR ====================
  let currentFloorTex = createInteriorFloorTexture(initialFloor, maxAnisotropy);
  const interiorFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: currentFloorTex,
      color: initialFloorColor,
      roughness: 0.72,
      metalness: 0.04,
    }),
  );
  const kitchenTileMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#d7e0e6', roughness: 0.75 }),
  );
  const bedroomAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#e8dfd5', roughness: 0.82 }),
  );

  let currentWallTex = createInteriorWallTexture(initialWall, maxAnisotropy);
  const interiorWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: currentWallTex,
      color: initialWallColor,
      roughness: 0.84,
      metalness: 0.02,
    }),
  );
  const interiorGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: exteriorWindowTex,
      roughness: 0.35,
      metalness: 0.05,
    }),
  );

  const indoorLight = new THREE.PointLight('#ffdca8', 1.05, 22, 1.3);
  indoorLight.position.set(0, 5.2, 0);
  interiorGroup.add(indoorLight);

  const floor1Walls: WallCutawayNode[] = [];
  const floor2Walls: WallCutawayNode[] = [];

  // Helper: 100% disjoint framed open doorway (no overlapping jamb/lintel/wall faces!)
  const FRAME_POST_W = 0.09;
  const addDoorwayFrame = (
    parent: THREE.Group,
    cx: number,
    baseY: number,
    cz: number,
    doorW: number,
    doorH: number,
    isZWall: boolean,
    wallThick: number,
  ) => {
    const postW = FRAME_POST_W;
    const depth = wallThick + 0.055;
    const sideH = doorH + postW;
    const sideGeo = trackGeo(
      isZWall
        ? new THREE.BoxGeometry(postW, sideH, depth)
        : new THREE.BoxGeometry(depth, sideH, postW),
    );
    const topGeo = trackGeo(
      isZWall
        ? new THREE.BoxGeometry(doorW, postW, depth)
        : new THREE.BoxGeometry(depth, postW, doorW),
    );
    const leftP = new THREE.Mesh(sideGeo, doorFrameMat);
    const rightP = new THREE.Mesh(sideGeo, doorFrameMat);
    const topB = new THREE.Mesh(topGeo, doorFrameMat);

    if (isZWall) {
      leftP.position.set(cx - doorW * 0.5 - postW * 0.5, baseY + sideH * 0.5, cz);
      rightP.position.set(cx + doorW * 0.5 + postW * 0.5, baseY + sideH * 0.5, cz);
      topB.position.set(cx, baseY + doorH + postW * 0.5, cz);
    } else {
      leftP.position.set(cx, baseY + sideH * 0.5, cz - doorW * 0.5 - postW * 0.5);
      rightP.position.set(cx, baseY + sideH * 0.5, cz + doorW * 0.5 + postW * 0.5);
      topB.position.set(cx, baseY + doorH + postW * 0.5, cz);
    }
    parent.add(leftP, rightP, topB);
  };

  // Helper: build an exterior perimeter cutaway wall with zero coplanar cap/frame overlap
  const buildPerimeterWall = (
    parent: THREE.Group,
    wallList: WallCutawayNode[],
    w: number,
    h: number,
    baseY: number,
    x: number,
    z: number,
    axis: 'front' | 'back' | 'left' | 'right',
    options?: {
      windowSpec?: { winW: number; winH: number; offset: number };
      doorGap?: { doorW: number; offset: number };
    },
  ) => {
    const sillH = 0.22;
    const upperH = h - sillH;
    const thick = 0.16;
    const isZWall = axis === 'front' || axis === 'back';
    const upperGroup = new THREE.Group();
    const sillCapGroup = new THREE.Group();
    parent.add(upperGroup, sillCapGroup);

    const addSeg = (
      target: THREE.Group,
      segLen: number,
      segH: number,
      alongCenter: number,
      centerY: number,
      mat: THREE.Material = interiorWallMat,
    ) => {
      if (segLen <= 0.04 || segH <= 0.04) return;
      const geo = trackGeo(
        isZWall
          ? new THREE.BoxGeometry(segLen, segH, thick)
          : new THREE.BoxGeometry(thick, segH, segLen),
      );
      const m = new THREE.Mesh(geo, mat);
      m.position.set(isZWall ? x + alongCenter : x, centerY, isZWall ? z : z + alongCenter);
      m.receiveShadow = true;
      m.castShadow = true;
      target.add(m);
    };

    const usableLen = w - 0.16;
    const halfSpan = usableLen * 0.5;
    const doorGap = options?.doorGap;
    const win = options?.windowSpec;
    const doorH = 2.02;

    // Permanent low sill (stops cleanly outside doorframe posts, cap only shown when upper wall is cut away!)
    if (!doorGap) {
      addSeg(parent, usableLen, sillH, 0, baseY + sillH * 0.5);
      addSeg(sillCapGroup, usableLen, 0.032, 0, baseY + sillH + 0.016, wallCapMat);
    } else {
      const fL = doorGap.offset - doorGap.doorW * 0.5 - FRAME_POST_W;
      const fR = doorGap.offset + doorGap.doorW * 0.5 + FRAME_POST_W;
      const lenL = fL + halfSpan;
      const lenR = halfSpan - fR;
      addSeg(parent, lenL, sillH, -halfSpan + lenL * 0.5, baseY + sillH * 0.5);
      addSeg(sillCapGroup, lenL, 0.032, -halfSpan + lenL * 0.5, baseY + sillH + 0.016, wallCapMat);
      addSeg(parent, lenR, sillH, halfSpan - lenR * 0.5, baseY + sillH * 0.5);
      addSeg(sillCapGroup, lenR, 0.032, halfSpan - lenR * 0.5, baseY + sillH + 0.016, wallCapMat);
    }

    // Upper cutaway section
    if (!doorGap && !win) {
      addSeg(upperGroup, usableLen, upperH, 0, baseY + sillH + upperH * 0.5);
    } else if (doorGap && !win) {
      const fL = doorGap.offset - doorGap.doorW * 0.5 - FRAME_POST_W;
      const fR = doorGap.offset + doorGap.doorW * 0.5 + FRAME_POST_W;
      const lenL = fL + halfSpan;
      const lenR = halfSpan - fR;
      addSeg(upperGroup, lenL, upperH, -halfSpan + lenL * 0.5, baseY + sillH + upperH * 0.5);
      addSeg(upperGroup, lenR, upperH, halfSpan - lenR * 0.5, baseY + sillH + upperH * 0.5);
      const headerBot = doorH + FRAME_POST_W;
      const headerH = h - headerBot;
      addSeg(
        upperGroup,
        doorGap.doorW + FRAME_POST_W * 2,
        headerH,
        doorGap.offset,
        baseY + headerBot + headerH * 0.5,
      );
      addDoorwayFrame(
        upperGroup,
        isZWall ? x + doorGap.offset : x,
        baseY,
        isZWall ? z : z + doorGap.offset,
        doorGap.doorW,
        doorH,
        isZWall,
        thick,
      );
    } else if (win) {
      const wL = win.offset - win.winW * 0.5;
      const wR = win.offset + win.winW * 0.5;
      if (doorGap) {
        const fL = doorGap.offset - doorGap.doorW * 0.5 - FRAME_POST_W;
        const fR = doorGap.offset + doorGap.doorW * 0.5 + FRAME_POST_W;
        addSeg(upperGroup, fL + halfSpan, upperH, -halfSpan + (fL + halfSpan) * 0.5, baseY + sillH + upperH * 0.5);
        const headerBot = doorH + FRAME_POST_W;
        const headerH = h - headerBot;
        addSeg(
          upperGroup,
          doorGap.doorW + FRAME_POST_W * 2,
          headerH,
          doorGap.offset,
          baseY + headerBot + headerH * 0.5,
        );
        addDoorwayFrame(
          upperGroup,
          isZWall ? x + doorGap.offset : x,
          baseY,
          isZWall ? z : z + doorGap.offset,
          doorGap.doorW,
          doorH,
          isZWall,
          thick,
        );
        if (wL > fR) {
          addSeg(upperGroup, wL - fR, upperH, (fR + wL) * 0.5, baseY + sillH + upperH * 0.5);
        }
        addSeg(upperGroup, halfSpan - wR, upperH, (wR + halfSpan) * 0.5, baseY + sillH + upperH * 0.5);
      } else {
        addSeg(upperGroup, wL + halfSpan, upperH, -halfSpan + (wL + halfSpan) * 0.5, baseY + sillH + upperH * 0.5);
        addSeg(upperGroup, halfSpan - wR, upperH, (wR + halfSpan) * 0.5, baseY + sillH + upperH * 0.5);
      }

      const winBotY = baseY + 0.86;
      const botWallH = winBotY - (baseY + sillH);
      addSeg(upperGroup, win.winW, botWallH, win.offset, baseY + sillH + botWallH * 0.5);
      const winTopY = winBotY + win.winH;
      const topWallH = baseY + h - winTopY;
      addSeg(upperGroup, win.winW, topWallH, win.offset, winTopY + topWallH * 0.5);

      // Disjoint recessed window trim seated strictly inside [wL, wR] x [winBotY, winTopY]
      const wg = new THREE.Group();
      wg.position.set(isZWall ? x + win.offset : x, winBotY + win.winH * 0.5, isZWall ? z : z + win.offset);
      if (!isZWall) wg.rotation.y = Math.PI * 0.5;
      const barT = 0.06;
      const innerW = win.winW - barT * 2;
      const innerH = win.winH - barT * 2;
      const pane = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(innerW - 0.004, innerH - 0.004, 0.04)),
        interiorGlassMat,
      );
      const topB = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(win.winW - 0.004, barT, 0.19)),
        trimOakMat,
      );
      topB.position.y = win.winH * 0.5 - barT * 0.5;
      const botB = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(win.winW - 0.004, barT, 0.19)),
        trimOakMat,
      );
      botB.position.y = -win.winH * 0.5 + barT * 0.5;
      const sideStileGeo = trackGeo(new THREE.BoxGeometry(barT, innerH - 0.004, 0.19));
      const leftStile = new THREE.Mesh(sideStileGeo, trimOakMat);
      leftStile.position.x = -win.winW * 0.5 + barT * 0.5;
      const rightStile = new THREE.Mesh(sideStileGeo, trimOakMat);
      rightStile.position.x = win.winW * 0.5 - barT * 0.5;
      const midM = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.042, innerH - 0.004, 0.085)),
        trimOakMat,
      );
      wg.add(pane, topB, botB, leftStile, rightStile, midM);
      upperGroup.add(wg);
    }

    const normalMap = {
      front: [0, 1],
      back: [0, -1],
      left: [-1, 0],
      right: [1, 0],
    } as const;
    const [nx, nz] = normalMap[axis];
    wallList.push({ upperGroup, sillCapGroup, normalX: nx, normalZ: nz });
  };

  // Helper: build interior partition wall with completely non-overlapping doorway frames & top cap
  const buildPartitionWall = (
    parent: THREE.Group,
    baseY: number,
    wallH: number,
    isZWall: boolean,
    fixedCoord: number,
    spanStart: number,
    spanEnd: number,
    doors: { center: number; width: number }[],
    mat: THREE.Material = interiorWallMat,
  ) => {
    const thick = 0.15;
    const doorH = 2.02;
    const sorted = [...doors].sort((a, b) => a.center - b.center);
    let cursor = spanStart;

    const addPartBox = (cStart: number, cEnd: number, y0: number, y1: number) => {
      const len = cEnd - cStart;
      const bh = y1 - y0;
      if (len <= 0.04 || bh <= 0.04) return;
      const mid = (cStart + cEnd) * 0.5;
      const cy = (y0 + y1) * 0.5;
      const geo = trackGeo(
        isZWall
          ? new THREE.BoxGeometry(len, bh, thick)
          : new THREE.BoxGeometry(thick, bh, len),
      );
      const m = new THREE.Mesh(geo, mat);
      m.position.set(isZWall ? mid : fixedCoord, cy, isZWall ? fixedCoord : mid);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
    };

    for (const d of sorted) {
      const fStart = d.center - d.width * 0.5 - FRAME_POST_W;
      const fEnd = d.center + d.width * 0.5 + FRAME_POST_W;
      addPartBox(cursor, fStart, baseY, baseY + wallH);
      addPartBox(fStart, fEnd, baseY + doorH + FRAME_POST_W, baseY + wallH);
      addDoorwayFrame(
        parent,
        isZWall ? d.center : fixedCoord,
        baseY,
        isZWall ? fixedCoord : d.center,
        d.width,
        doorH,
        isZWall,
        thick,
      );
      cursor = fEnd;
    }
    addPartBox(cursor, spanEnd, baseY, baseY + wallH);

    const totalLen = spanEnd - spanStart;
    const capGeo = trackGeo(
      isZWall
        ? new THREE.BoxGeometry(totalLen, 0.05, thick + 0.025)
        : new THREE.BoxGeometry(thick + 0.025, 0.05, totalLen),
    );
    const cap = new THREE.Mesh(capGeo, wallCapMat);
    const midSpan = (spanStart + spanEnd) * 0.5;
    cap.position.set(
      isZWall ? midSpan : fixedCoord,
      baseY + wallH + 0.026,
      isZWall ? fixedCoord : midSpan,
    );
    parent.add(cap);
  };

  // ==================== FLOOR 1: 4 COZY PARTITIONED ROOMS ====================
  const f1MainFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.6, 0.06, 8.2)),
    interiorFloorMat,
  );
  f1MainFloor.position.set(0, -0.01, 0);
  f1MainFloor.receiveShadow = true;
  floor1Group.add(f1MainFloor);
  walkableFloor1Meshes.push(f1MainFloor);

  const kitchenFloorPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.4, 0.012, 3.5)),
    kitchenTileMat,
  );
  kitchenFloorPad.position.set(3.5, 0.028, -2.22);
  kitchenFloorPad.receiveShadow = true;
  floor1Group.add(kitchenFloorPad);
  walkableFloor1Meshes.push(kitchenFloorPad);

  const f1WallH = 2.55;
  buildPerimeterWall(floor1Group, floor1Walls, 11.6, f1WallH, 0.02, 0, -4.1, 'back', {
    windowSpec: { winW: 2.5, winH: 1.2, offset: 3.3 },
  });
  buildPerimeterWall(floor1Group, floor1Walls, 11.6, f1WallH, 0.02, 0, 4.1, 'front', {
    doorGap: { doorW: 1.35, offset: -1.2 },
    windowSpec: { winW: 2.1, winH: 1.2, offset: 3.4 },
  });
  buildPerimeterWall(floor1Group, floor1Walls, 8.2, f1WallH, 0.02, -5.8, 0, 'left', {
    windowSpec: { winW: 2.0, winH: 1.2, offset: 1.6 },
  });
  buildPerimeterWall(floor1Group, floor1Walls, 8.2, f1WallH, 0.02, 5.8, 0, 'right', {
    windowSpec: { winW: 1.9, winH: 1.2, offset: 1.6 },
  });

  // Interior Partition Walls dividing Floor 1 into 4 distinct rooms (clean T-junction clearance)
  const partH = 2.38;
  buildPartitionWall(floor1Group, 0.02, partH, false, 1.2, -4.015, 4.015, [
    { center: -2.0, width: 1.3 },
    { center: 1.9, width: 1.3 },
  ]);
  buildPartitionWall(floor1Group, 0.02, partH, true, -0.4, -5.715, 1.105, [
    { center: -1.55, width: 1.4 },
  ]);
  buildPartitionWall(floor1Group, 0.02, partH, true, -0.4, 1.295, 5.715, [
    { center: 3.5, width: 1.3 },
  ]);

  const welcomeMat = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.25, 0.018, 0.65)),
    pillowTerraMat,
  );
  welcomeMat.position.set(-1.2, 0.031, 3.45);
  floor1Group.add(welcomeMat);
  walkableFloor1Meshes.push(welcomeMat);

  const interiorMarkers: THREE.Mesh[] = [];
  interiorMarkers.push(
    addPortalMarker(
      floor1Group,
      INTERIOR_BOUNDS.exitX,
      0.045,
      INTERIOR_BOUNDS.exitZ,
      'exit-house',
    ),
  );

  // ROOM 1: Living Lounge (Front-Left: x -5.8..1.2, z -0.4..4.1)
  const livingRug = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.3, 0.018, 2.35)),
    rugMat,
  );
  livingRug.position.set(-3.35, 0.031, 1.75);
  livingRug.receiveShadow = true;
  floor1Group.add(livingRug);
  walkableFloor1Meshes.push(livingRug);

  const sofaG = new THREE.Group();
  sofaG.position.set(-4.35, 0.02, 1.75);
  sofaG.rotation.y = Math.PI * 0.5;
  const sBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, 0.24, 0.85)),
    woodOakMat,
  );
  sBase.position.y = 0.14;
  const sSeat = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.14, 0.2, 0.82)),
    fabricCreamMat,
  );
  sSeat.position.y = 0.32;
  sSeat.castShadow = true;
  const sBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.16, 0.54, 0.22)),
    fabricCreamMat,
  );
  sBack.position.set(0, 0.54, -0.32);
  const pilGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.26, 0.12));
  const sp1 = new THREE.Mesh(pilGeo, pillowTerraMat);
  sp1.position.set(-0.58, 0.52, -0.14);
  const sp2 = new THREE.Mesh(pilGeo, fabricSageMat);
  sp2.position.set(0.58, 0.52, -0.14);
  sofaG.add(sBase, sSeat, sBack, sp1, sp2);
  floor1Group.add(sofaG);

  const f1Table = new THREE.Group();
  f1Table.position.set(-3.05, 0.02, 1.75);
  const tTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.52, 0.52, 0.06, 20)),
    woodOakMat,
  );
  tTop.scale.set(0.85, 1, 1.35);
  tTop.position.y = 0.35;
  tTop.castShadow = true;
  const tLegGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.026, 0.34, 8));
  for (const [lx, lz] of [
    [-0.22, -0.38],
    [0.22, -0.38],
    [-0.22, 0.38],
    [0.22, 0.38],
  ] as const) {
    const leg = new THREE.Mesh(tLegGeo, darkWoodMat);
    leg.position.set(lx, 0.17, lz);
    f1Table.add(leg);
  }
  f1Table.add(tTop);
  floor1Group.add(f1Table);

  // TV / Bookshelf console on Living Room partition wall (z = -0.7)
  const tvStand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.55, 0.44, 0.42)),
    woodOakMat,
  );
  tvStand.position.set(0.1, 0.24, -0.05);
  const tvScreen = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.15, 0.65, 0.05)),
    darkMetalMat,
  );
  tvScreen.position.set(0.1, 0.82, -0.08);
  floor1Group.add(tvStand, tvScreen);

  addIndoorPlant(floor1Group, -5.25, 0.02, 0.25, 1.0);
  addIndoorPlant(floor1Group, 0.65, 0.02, 3.55, 0.95);

  // ROOM 2: Staircase Hallway (Back-Left: x -5.8..1.2, z -4.1..-0.4)
  // Cozy horizontal stairs along back wall rising rightward-to-leftward (Avatar Musik signature!)
  const stairGroup = new THREE.Group();
  floor1Group.add(stairGroup);
  const stepCount = 11;
  const stepRun = 3.8 / stepCount;
  const stepRise = 2.92 / stepCount;
  const stepGeo = trackGeo(new THREE.BoxGeometry(stepRun + 0.04, stepRise * 0.92, 1.38));

  for (let i = 0; i < stepCount; i++) {
    const step = new THREE.Mesh(stepGeo, woodOakMat);
    const sx = -1.6 - i * stepRun;
    const sy = (i + 0.5) * stepRise;
    step.position.set(sx, sy, -3.28);
    step.castShadow = true;
    step.receiveShadow = true;
    stairGroup.add(step);
    walkableFloor1Meshes.push(step);
  }

  // Staircase handrail along z = -2.55
  const stairLen = Math.hypot(3.8, 2.92);
  const stairSlope = Math.atan2(2.92, 3.8);
  const sRail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(stairLen, 0.08, 0.08)),
    trimOakMat,
  );
  sRail.position.set(-3.45, 2.15, -2.56);
  sRail.rotation.z = -stairSlope;
  stairGroup.add(sRail);

  for (const [px, py] of [
    [-1.55, 0.52],
    [-3.4, 1.85],
    [-5.2, 3.1],
  ] as const) {
    const newel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.1, 0.95, 0.1)),
      darkWoodMat,
    );
    newel.position.set(px, py, -2.56);
    stairGroup.add(newel);
  }

  // Bookshelf + accent chair in Stair Hall (like Avatar Musik image_f161c266!)
  const hallShelf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.45, 1.65, 1.15)),
    woodOakMat,
  );
  hallShelf.position.set(-5.42, 0.85, -1.55);
  hallShelf.castShadow = true;
  floor1Group.add(hallShelf);
  addIndoorPlant(floor1Group, -0.1, 0.02, -3.65, 0.88);

  // Blinking yellow stair-up marker ▼ at foot of stairs!
  interiorMarkers.push(
    addPortalMarker(
      floor1Group,
      INTERIOR_BOUNDS.stairUpX,
      0.045,
      INTERIOR_BOUNDS.stairUpZ,
      'go-upstairs',
    ),
  );

  // ROOM 3: Cozy Guest Bedroom (Front-Right: x 1.2..5.8, z -0.4..4.1)
  const f1GuestRug = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 0.018, 22)),
    rugSageMat,
  );
  f1GuestRug.position.set(3.45, 0.031, 1.85);
  floor1Group.add(f1GuestRug);
  walkableFloor1Meshes.push(f1GuestRug);

  const guestBed = new THREE.Group();
  guestBed.position.set(4.55, 0.02, 1.15);
  const gbFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.42, 0.22, 2.0)),
    woodOakMat,
  );
  gbFrame.position.y = 0.14;
  const gbMatt = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.3, 0.2, 1.85)),
    fabricCreamMat,
  );
  gbMatt.position.y = 0.34;
  const gbDuvet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.34, 0.1, 1.25)),
    fabricSageMat,
  );
  gbDuvet.position.set(0, 0.41, 0.3);
  const gbPil = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.7, 0.14, 0.36)),
    pillowTerraMat,
  );
  gbPil.position.set(0, 0.48, -0.65);
  guestBed.add(gbFrame, gbMatt, gbDuvet, gbPil);
  floor1Group.add(guestBed);

  const wardrobe1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.15, 1.78, 0.54)),
    woodOakMat,
  );
  wardrobe1.position.set(2.35, 0.91, 0.05);
  wardrobe1.castShadow = true;
  floor1Group.add(wardrobe1);
  addIndoorPlant(floor1Group, 5.25, 0.02, 3.45, 0.9);

  // ROOM 4: Kitchen & Bistro Dining (Back-Right: x 1.2..5.8, z -4.1..-0.4)
  const kitchenCounter = new THREE.Group();
  kitchenCounter.position.set(4.95, 0.02, -2.35);
  const kcBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.85, 0.76, 2.55)),
    woodOakMat,
  );
  kcBody.position.y = 0.38;
  kcBody.castShadow = true;
  const kcTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.92, 0.06, 2.65)),
    ceramicWhiteMat,
  );
  kcTop.position.y = 0.79;
  const sinkBasin = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.55, 0.04, 0.72)),
    waterBlueMat,
  );
  sinkBasin.position.set(0, 0.82, -0.45);
  kitchenCounter.add(kcBody, kcTop, sinkBasin);
  floor1Group.add(kitchenCounter);

  const diningTable = new THREE.Group();
  diningTable.position.set(2.75, 0.02, -2.25);
  const dtTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 18)),
    woodOakMat,
  );
  dtTop.position.y = 0.66;
  const dtStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.14, 0.64, 10)),
    darkMetalMat,
  );
  dtStem.position.y = 0.32;
  diningTable.add(dtTop, dtStem);
  for (const dz of [-0.78, 0.78]) {
    const chSeat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.06, 0.42)),
      fabricCreamMat,
    );
    chSeat.position.set(0, 0.42, dz);
    const chBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.42, 0.06)),
      woodOakMat,
    );
    chBack.position.set(0, 0.64, dz + Math.sign(dz) * 0.18);
    diningTable.add(chSeat, chBack);
  }
  floor1Group.add(diningTable);

  // ==================== FLOOR 2: MULTI-ROOM UPPER LEVEL + BALCONY ====================
  const f2Y = INTERIOR_BOUNDS.floor2Y; // 2.94
  // Floor 2 slabs leaving open stairwell cutout at x [-5.45 .. -1.35], z [-4.0 .. -2.45]
  const f2FrontSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.6, 0.16, 6.55)),
    interiorFloorMat,
  );
  f2FrontSlab.position.set(0, f2Y - 0.08, 0.825);
  f2FrontSlab.receiveShadow = true;
  floor2Group.add(f2FrontSlab);
  walkableFloor2Meshes.push(f2FrontSlab);

  const f2BackRightSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.2, 0.16, 1.646)),
    interiorFloorMat,
  );
  f2BackRightSlab.position.set(2.2, f2Y - 0.08, -3.277);
  f2BackRightSlab.receiveShadow = true;
  floor2Group.add(f2BackRightSlab);
  walkableFloor2Meshes.push(f2BackRightSlab);

  // Stairwell safety railing on Floor 2 (zero corner overlap)
  const swRailF = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.28, 0.08, 0.08)),
    trimOakMat,
  );
  swRailF.position.set(-3.56, f2Y + 0.72, -2.45);
  const swRailS = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.08, 1.56)),
    trimOakMat,
  );
  swRailS.position.set(-1.38, f2Y + 0.72, -3.22);
  floor2Group.add(swRailF, swRailS);

  // Blinking yellow stair-down marker ▼ at top of stairs on Floor 2!
  interiorMarkers.push(
    addPortalMarker(
      floor2Group,
      INTERIOR_BOUNDS.stairDownX,
      f2Y + 0.02,
      INTERIOR_BOUNDS.stairDownZ,
      'go-downstairs',
    ),
  );

  // Floor 2 Perimeter Cutaway Walls
  const f2WallH = 2.48;
  buildPerimeterWall(floor2Group, floor2Walls, 11.6, f2WallH, f2Y, 0, -4.1, 'back', {
    windowSpec: { winW: 2.4, winH: 1.15, offset: 2.9 },
  });
  buildPerimeterWall(floor2Group, floor2Walls, 11.6, f2WallH, f2Y, 0, 4.1, 'front', {
    doorGap: { doorW: 1.85, offset: -2.4 },
    windowSpec: { winW: 2.1, winH: 1.15, offset: 3.1 },
  });
  buildPerimeterWall(floor2Group, floor2Walls, 8.2, f2WallH, f2Y, -5.8, 0, 'left', {
    windowSpec: { winW: 1.9, winH: 1.15, offset: 1.6 },
  });
  buildPerimeterWall(floor2Group, floor2Walls, 8.2, f2WallH, f2Y, 5.8, 0, 'right', {
    windowSpec: { winW: 1.8, winH: 1.15, offset: -1.6 },
  });

  // Floor 2 Interior Partition Walls (4 Distinct Upper Rooms, clean T-junction clearance!)
  buildPartitionWall(floor2Group, f2Y, 2.32, false, 0.6, -4.015, 4.015, [
    { center: -1.6, width: 1.3 },
    { center: 2.0, width: 1.3 },
  ]);
  buildPartitionWall(floor2Group, f2Y, 2.32, true, -0.3, -5.715, 0.505, [
    { center: -2.2, width: 1.4 },
  ]);
  buildPartitionWall(floor2Group, f2Y, 2.32, true, 0.2, 0.695, 5.715, [
    { center: 3.2, width: 1.3 },
  ]);

  // FLOOR 2 ROOM 1: Couple Master Suite (Back-Right: x 0.6..5.8, z -4.1..0.2)
  const f2Bed = new THREE.Group();
  f2Bed.position.set(3.45, f2Y, -2.55);
  const bFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.0, 0.22, 2.2)),
    woodOakMat,
  );
  bFrame.position.y = 0.14;
  const bHead = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.04, 0.82, 0.12)),
    woodOakMat,
  );
  bHead.position.set(0, 0.52, -1.04);
  const bMatt = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.86, 0.22, 2.05)),
    fabricCreamMat,
  );
  bMatt.position.y = 0.34;
  const bDuvet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.9, 0.12, 1.35)),
    fabricSageMat,
  );
  bDuvet.position.set(0, 0.42, 0.34);
  const bedPilGeo = trackGeo(new THREE.BoxGeometry(0.65, 0.14, 0.38));
  for (const px of [-0.44, 0.44]) {
    const bp = new THREE.Mesh(bedPilGeo, pillowTerraMat);
    bp.position.set(px, 0.5, -0.72);
    bp.rotation.x = 0.15;
    f2Bed.add(bp);
  }
  f2Bed.add(bFrame, bHead, bMatt, bDuvet);
  floor2Group.add(f2Bed);

  const f2Nightstand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.54, 0.46, 0.48)),
    woodOakMat,
  );
  f2Nightstand.position.set(1.95, f2Y + 0.23, -3.45);
  const f2BedLamp = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 10)),
    lanternGlowMat,
  );
  f2BedLamp.position.set(1.95, f2Y + 0.58, -3.45);
  floor2Group.add(f2Nightstand, f2BedLamp);

  // FLOOR 2 ROOM 2: Chill Lounge & Study (Front-Left: x -5.8..0.6, z -0.3..4.1)
  const f2Rug = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.25, 1.25, 0.022, 24)),
    rugMat,
  );
  f2Rug.position.set(-2.5, f2Y + 0.015, 1.75);
  floor2Group.add(f2Rug);
  walkableFloor2Meshes.push(f2Rug);

  const deskGroup = new THREE.Group();
  deskGroup.position.set(-4.65, f2Y, 1.55);
  deskGroup.rotation.y = Math.PI * 0.5;
  const dTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.55, 0.06, 0.68)),
    woodOakMat,
  );
  dTop.position.y = 0.68;
  const dLegGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.68, 0.6));
  for (const dx of [-0.66, 0.66]) {
    const dl = new THREE.Mesh(dLegGeo, darkWoodMat);
    dl.position.set(dx, 0.34, 0);
    deskGroup.add(dl);
  }
  const monitor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.62, 0.38, 0.04)),
    darkMetalMat,
  );
  monitor.position.set(0, 0.94, -0.14);
  deskGroup.add(dTop, monitor);
  floor2Group.add(deskGroup);

  // FLOOR 2 ROOM 3: Mini Spa & Dressing Room (Front-Right: x 0.6..5.8, z 0.2..4.1)
  const bathFloorPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.95, 0.015, 3.7)),
    kitchenTileMat,
  );
  bathFloorPad.position.set(3.2, f2Y + 0.01, 2.1);
  floor2Group.add(bathFloorPad);
  walkableFloor2Meshes.push(bathFloorPad);

  const soakingTub = new THREE.Group();
  soakingTub.position.set(4.55, f2Y, 2.85);
  const tubShell = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.55, 0.58, 0.95)),
    ceramicWhiteMat,
  );
  tubShell.position.y = 0.29;
  const tubWater = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.35, 0.04, 0.75)),
    waterBlueMat,
  );
  tubWater.position.y = 0.57;
  soakingTub.add(tubShell, tubWater);
  floor2Group.add(soakingTub);

  const vanity2 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.1, 0.78, 0.52)),
    woodOakMat,
  );
  vanity2.position.set(2.15, f2Y + 0.39, 0.65);
  floor2Group.add(vanity2);
  addIndoorPlant(floor2Group, 5.15, f2Y, 0.75, 0.95);

  // FLOOR 2 BALCONY TERRACE (z: 4.104 .. 5.744, cleanly flush behind f2FrontSlab)
  const terraceDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.2, 0.14, 1.64)),
    woodOakMat,
  );
  terraceDeck.position.set(-2.4, f2Y - 0.072, 4.924);
  terraceDeck.receiveShadow = true;
  floor2Group.add(terraceDeck);
  walkableFloor2Meshes.push(terraceDeck);

  const terraceRailFront = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.2, 0.08, 0.095)),
    trimOakMat,
  );
  terraceRailFront.position.set(-2.4, f2Y + 0.782, 5.7);
  floor2Group.add(terraceRailFront);
  for (const rx of [-5.42, -3.9, -2.4, -0.9, 0.62]) {
    const p = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.74, 0.08)),
      trimOakMat,
    );
    p.position.set(rx, f2Y + 0.37, 5.7);
    floor2Group.add(p);
  }

  // ==================== TAP-TO-WALK GROUND INDICATOR RING ====================
  const tapRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#facc15',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const tapRingGeo = trackGeo(new THREE.RingGeometry(0.16, 0.28, 24));
  tapRingGeo.rotateX(-Math.PI / 2);
  const tapRingMesh = new THREE.Mesh(tapRingGeo, tapRingMat);
  tapRingMesh.visible = false;
  group.add(tapRingMesh);
  let tapRingAge = 99;

  const showTapIndicator = (x: number, y: number, z: number) => {
    tapRingMesh.position.set(x, y + 0.025, z);
    tapRingMesh.scale.setScalar(0.6);
    tapRingMesh.visible = true;
    tapRingAge = 0;
  };

  // ==================== CONTACT SHADOWS ====================
  const shadowTex = trackTex(createContactShadowTexture());
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(0.95, 0.95));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    }),
  );

  const contactShadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadowMesh.position.set(0, 0.045, 2.6);
  group.add(contactShadowMesh);

  const partnerShadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  partnerShadowMesh.position.set(0.85, 0.045, 2.6);
  partnerShadowMesh.visible = false;
  group.add(partnerShadowMesh);

  // ==================== STATE & FRAME UPDATES ====================
  const applyTheme = (theme: StageThemeId, targetScene: THREE.Scene) => {
    currentSkyTex.dispose();
    currentSkyTex = createSkyBackdropTexture(theme, maxAnisotropy);
    skyMat.map = currentSkyTex;
    skyMat.needsUpdate = true;

    if (theme === 'golden-sunset') {
      const fogCol = new THREE.Color('#f2c79d');
      targetScene.background = fogCol;
      targetScene.fog = new THREE.Fog(0xf2c79d, 22, 58);
    } else if (theme === 'pastel-twilight') {
      const fogCol = new THREE.Color('#dcd0ec');
      targetScene.background = fogCol;
      targetScene.fog = new THREE.Fog(0xdcd0ec, 22, 58);
    } else {
      const fogCol = new THREE.Color('#cde6f5');
      targetScene.background = fogCol;
      targetScene.fog = new THREE.Fog(0xcde6f5, 24, 60);
    }
  };

  const updateInteriorFloor = (floorId: InteriorFloorId) => {
    currentFloorTex.dispose();
    currentFloorTex = createInteriorFloorTexture(floorId, maxAnisotropy);
    interiorFloorMat.map = currentFloorTex;
    interiorFloorMat.needsUpdate = true;
  };

  const updateInteriorWall = (wallId: InteriorWallId) => {
    currentWallTex.dispose();
    currentWallTex = createInteriorWallTexture(wallId, maxAnisotropy);
    interiorWallMat.map = currentWallTex;
    interiorWallMat.needsUpdate = true;
  };

  const updateInteriorFloorColor = (hex: string) => {
    interiorFloorMat.color.set(hex);
  };

  const updateInteriorWallColor = (hex: string) => {
    interiorWallMat.color.set(hex);
  };

  const updateFrame = (
    camera: THREE.Camera,
    _target: THREE.Vector3,
    location: SceneLocation,
    floorLevel: HouseFloorLevel,
    elapsed: number,
    delta: number,
    smartWallCutaway: boolean,
  ) => {
    outdoorGroup.visible = location === 'yard';
    interiorGroup.visible = location === 'inside';
    floor2Group.visible = location === 'inside' && floorLevel === 2;

    const blink = 0.55 + Math.abs(Math.sin(elapsed * 4.2)) * 0.85;
    portalMarkerMat.emissiveIntensity = blink;
    glowRingMat.opacity = 0.28 + Math.abs(Math.sin(elapsed * 4.2)) * 0.36;

    const allMarkers =
      location === 'yard' ? outdoorMarkers : interiorMarkers;
    allMarkers.forEach((m, i) => {
      const baseY = (m.userData.baseY as number) ?? 0.62;
      m.position.y = baseY + Math.sin(elapsed * 3.2 + i * 1.1) * 0.08;
      m.rotation.y = elapsed * 2.0 + i;
    });

    if (tapRingMesh.visible) {
      tapRingAge += delta;
      if (tapRingAge > 0.55) {
        tapRingMesh.visible = false;
      } else {
        const p = tapRingAge / 0.55;
        tapRingMesh.scale.setScalar(0.65 + p * 0.95);
        tapRingMat.opacity = (1 - p) * 0.78;
      }
    }

    if (location === 'inside') {
      const vx = camera.position.x - INTERIOR_BOUNDS.centerX;
      const vz = camera.position.z - INTERIOR_BOUNDS.centerZ;
      const len = Math.hypot(vx, vz) || 1;
      const nx = vx / len;
      const nz = vz / len;

      const applyCutaway = (nodes: WallCutawayNode[]) => {
        nodes.forEach((w) => {
          const showFullWall = !smartWallCutaway || w.normalX * nx + w.normalZ * nz <= 0.12;
          w.upperGroup.visible = showFullWall;
          w.sillCapGroup.visible = !showFullWall;
        });
      };

      applyCutaway(floor1Walls);
      if (floorLevel === 2) {
        applyCutaway(floor2Walls);
      }
    }
  };

  applyTheme(initialTheme, scene);
  scene.add(group);

  return {
    group,
    contactShadowMesh,
    partnerShadowMesh,
    walkableYardMeshes,
    walkableFloor1Meshes,
    walkableFloor2Meshes,
    markerTargets,
    showTapIndicator,
    updateTheme: applyTheme,
    updateInteriorFloor,
    updateInteriorWall,
    updateInteriorFloorColor,
    updateInteriorWallColor,
    updateFrame,
    dispose: () => {
      currentFloorTex.dispose();
      currentWallTex.dispose();
      currentSkyTex.dispose();
      for (const g of disposables.geometries) g.dispose();
      for (const m of disposables.materials) m.dispose();
      for (const t of disposables.textures) t.dispose();
    },
  };
}
