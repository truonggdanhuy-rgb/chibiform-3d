import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  animateCharacterRig,
  buildChibiCharacter,
  disposeCharacterRig,
  type CharacterRig,
} from '../three/CharacterBuilder';
import {
  createStageEnvironment,
  INTERIOR_BOUNDS,
  YARD_BOUNDS,
  type HouseFloorLevel,
  type MarkerActionId,
  type SceneLocation,
  type StageHandle,
} from '../three/StageEnvironment';
import type {
  CharacterConfig,
  InteriorFloorId,
  InteriorWallId,
  StageThemeId,
} from '../types/character';

export type CameraPresetId = 'full' | 'face' | 'shoes' | 'yard' | 'inside';
export type WardrobeTabId =
  | 'presets'
  | 'face'
  | 'hair'
  | 'top'
  | 'bottom'
  | 'shoes'
  | 'accessories';

export interface Viewport3DHandle {
  setCameraPreset: (preset: CameraPresetId) => void;
  navigateToSpace: (location: SceneLocation, floorLevel?: HouseFloorLevel) => void;
  resetCharacterPosition: () => void;
  captureSnapshot: () => string | null;
}

interface Viewport3DProps {
  primaryConfig: CharacterConfig;
  partnerConfig: CharacterConfig;
  showDuo: boolean;
  stageTheme: StageThemeId;
  interiorFloor: InteriorFloorId;
  interiorWall: InteriorWallId;
  interiorFloorColor: string;
  interiorWallColor: string;
  smartWallCutaway: boolean;
  sceneLocation: SceneLocation;
  houseFloor: HouseFloorLevel;
  activeSlot: 'primary' | 'partner';
  onSelectPartCategory: (category: WardrobeTabId) => void;
  onSelectActiveSlot: (slot: 'primary' | 'partner') => void;
  onChangeSpace: (location: SceneLocation, floor: HouseFloorLevel, toast?: string) => void;
}

const SPAWN_POS = { x: 0, z: 2.55 };

function groundHeightAt(
  x: number,
  z: number,
  location: SceneLocation,
  floorLevel: HouseFloorLevel,
): number {
  if (location === 'inside') {
    return floorLevel === 2 ? INTERIOR_BOUNDS.floor2Y : 0.025;
  }
  if (Math.abs(x) < 1.15 && z > 0 && z <= 0.98) {
    return 0.045; // Porch pad
  }
  if (z >= 5.5 && z <= 7.75) {
    return 0.03; // Sidewalk
  }
  return 0.015; // Yard lawn / stepping stones
}

function resolveWalkCollision(
  nx: number,
  nz: number,
  ox: number,
  oz: number,
  location: SceneLocation,
  floorLevel: HouseFloorLevel,
): { x: number; z: number } {
  if (location === 'yard') {
    let x = THREE.MathUtils.clamp(nx, YARD_BOUNDS.minX, YARD_BOUNDS.maxX);
    let z = THREE.MathUtils.clamp(nz, YARD_BOUNDS.minZ, YARD_BOUNDS.maxZ);

    const margin = 0.28;
    if (Math.abs(x) >= 0.92) {
      const crossesFence =
        (oz < 5.45 && z >= 5.45 - margin) || (oz > 5.45 && z <= 5.45 + margin);
      if (crossesFence) {
        z = oz < 5.45 ? 5.45 - margin : 5.45 + margin;
      }
    }
    if (x > 4.75 && x < 6.35 && z > 0.95 && z < 1.75) {
      if (ox <= 4.75 || ox >= 6.35) x = ox;
      if (oz <= 0.95 || oz >= 1.75) z = oz;
    }
    return { x, z };
  }

  const applyObstacles = (
    px: number,
    pz: number,
    boxes: [number, number, number, number][],
  ) => {
    let rx = px;
    let rz = pz;
    for (const [bx0, bx1, bz0, bz1] of boxes) {
      if (rx > bx0 && rx < bx1 && rz > bz0 && rz < bz1) {
        if (ox <= bx0 || ox >= bx1) rx = ox;
        if (oz <= bz0 || oz >= bz1) rz = oz;
      }
    }
    return { x: rx, z: rz };
  };

  if (floorLevel === 1) {
    const x = THREE.MathUtils.clamp(nx, INTERIOR_BOUNDS.minX, INTERIOR_BOUNDS.maxX);
    const z = THREE.MathUtils.clamp(nz, INTERIOR_BOUNDS.minZ, INTERIOR_BOUNDS.maxZ);
    return applyObstacles(x, z, [
      // Vertical partition wall x = +1.2 (doorways at z=-2.0 and z=+1.9)
      [0.92, 1.48, -4.1, -2.42],
      [0.92, 1.48, -1.58, 1.48],
      [0.92, 1.48, 2.32, 4.1],
      // Horizontal partition z = -0.4 (doorways at x=-1.55 and x=+3.5)
      [-5.8, -2.02, -0.66, -0.14],
      [-1.08, 1.2, -0.66, -0.14],
      [1.2, 3.06, -0.66, -0.14],
      [3.94, 5.8, -0.66, -0.14],
      // Furniture & staircase colliders
      [-4.95, -3.78, 0.55, 2.95], // Living sofa
      [-3.6, -2.5, 0.95, 2.55], // Coffee table
      [-0.8, 0.95, -0.35, 0.3], // TV console
      [-5.8, -1.45, -4.1, -2.45], // Staircase
      [3.7, 5.45, 0.05, 2.3], // Guest bed
      [1.65, 3.05, -0.25, 0.48], // Wardrobe
      [4.35, 5.8, -3.8, -0.95], // Kitchen counter
      [2.0, 3.5, -3.25, -1.25], // Dining table
    ]);
  }

  // Floor 2: multi-room upper story + front balcony terrace
  let x = THREE.MathUtils.clamp(nx, INTERIOR_BOUNDS.minX, INTERIOR_BOUNDS.maxX);
  let z = THREE.MathUtils.clamp(nz, INTERIOR_BOUNDS.minZ, 5.35);

  if (z > INTERIOR_BOUNDS.maxZ) {
    if (oz <= INTERIOR_BOUNDS.maxZ && (x < -3.15 || x > -1.65)) {
      z = INTERIOR_BOUNDS.maxZ;
    } else {
      x = THREE.MathUtils.clamp(x, -5.1, 0.25);
    }
  }

  return applyObstacles(x, z, [
    // Vertical partition wall x = +0.6 (doorways at z=-1.6 and z=+2.0)
    [0.32, 0.88, -4.1, -2.02],
    [0.32, 0.88, -1.18, 1.58],
    [0.32, 0.88, 2.42, 4.1],
    // Horizontal partition z = -0.3 (left doorway at x=-2.2) & z = +0.2 (right doorway at x=+3.2)
    [-5.8, -2.68, -0.56, -0.04],
    [-1.72, 0.6, -0.56, -0.04],
    [0.6, 2.78, -0.06, 0.46],
    [3.62, 5.8, -0.06, 0.46],
    // Stairwell void + Floor 2 furniture
    [-5.8, -1.3, -4.1, -2.35],
    [2.35, 4.55, -3.85, -1.35], // Master bed
    [-5.35, -4.1, 0.65, 2.45], // Study desk
    [3.65, 5.55, 2.25, 3.5], // Soaking tub
    [1.45, 2.85, 0.3, 1.05], // Vanity
  ]);
}

// Reusable math helpers outside loop (zero GC)
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _moveDir = new THREE.Vector3();

export const Viewport3D = React.forwardRef<Viewport3DHandle, Viewport3DProps>(
  function Viewport3D(
    {
      primaryConfig,
      partnerConfig,
      showDuo,
      stageTheme,
      interiorFloor,
      interiorWall,
      interiorFloorColor,
      interiorWallColor,
      smartWallCutaway,
      sceneLocation,
      houseFloor,
      activeSlot,
      onSelectPartCategory,
      onSelectActiveSlot,
      onChangeSpace,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement>(null);
    const [contextLost, setContextLost] = useState(false);

    const primaryConfigRef = useRef(primaryConfig);
    const partnerConfigRef = useRef(partnerConfig);
    const showDuoRef = useRef(showDuo);
    const smartWallCutawayRef = useRef(smartWallCutaway);
    const sceneLocationRef = useRef<SceneLocation>(sceneLocation);
    const houseFloorRef = useRef<HouseFloorLevel>(houseFloor);
    const activeSlotRef = useRef(activeSlot);
    const onSelectPartRef = useRef(onSelectPartCategory);
    const onSelectSlotRef = useRef(onSelectActiveSlot);
    const onChangeSpaceRef = useRef(onChangeSpace);

    primaryConfigRef.current = primaryConfig;
    partnerConfigRef.current = partnerConfig;
    showDuoRef.current = showDuo;
    smartWallCutawayRef.current = smartWallCutaway;
    sceneLocationRef.current = sceneLocation;
    houseFloorRef.current = houseFloor;
    activeSlotRef.current = activeSlot;
    onSelectPartRef.current = onSelectPartCategory;
    onSelectSlotRef.current = onSelectActiveSlot;
    onChangeSpaceRef.current = onChangeSpace;

    const sceneRefs = useRef<{
      renderer?: THREE.WebGLRenderer;
      scene?: THREE.Scene;
      camera?: THREE.PerspectiveCamera;
      controls?: OrbitControls;
      stage?: StageHandle;
      primaryRig?: CharacterRig;
      partnerRig?: CharacterRig;
      rebuildPrimary?: (cfg: CharacterConfig) => void;
      rebuildPartner?: (cfg: CharacterConfig) => void;
      transitionActive?: boolean;
      goalPos?: THREE.Vector3;
      goalTarget?: THREE.Vector3;
      primaryWorldPos?: THREE.Vector3;
      primaryFacing?: number;
      walkTarget?: { x: number; z: number } | null;
      portalCooldownUntil?: number;
      triggerPortalAction?: (action: MarkerActionId) => void;
      moveSpace?: (
        loc: SceneLocation,
        fl: HouseFloorLevel,
        spawnX: number,
        spawnZ: number,
        facing: number,
        toast?: string,
      ) => void;
    }>({});

    useImperativeHandle(ref, () => ({
      navigateToSpace(location: SceneLocation, floorLevel: HouseFloorLevel = 1) {
        const s = sceneRefs.current;
        if (!s.moveSpace) return;
        if (location === 'yard') {
          s.moveSpace('yard', 1, 0, 1.45, 0, 'Đã ra sân vườn trước nhà');
        } else if (floorLevel === 2) {
          s.moveSpace('inside', 2, -0.75, -2.35, 0.35, 'Đã lên Lầu 2');
        } else {
          s.moveSpace('inside', 1, -1.2, 2.55, Math.PI, 'Đã vào Tầng 1');
        }
      },
      setCameraPreset(preset: CameraPresetId) {
        const s = sceneRefs.current;
        if (!s.goalPos || !s.goalTarget || !s.primaryWorldPos) return;

        if (preset === 'yard') {
          if (sceneLocationRef.current !== 'yard') {
            s.moveSpace?.('yard', 1, SPAWN_POS.x, SPAWN_POS.z, 0);
          }
          s.goalPos.set(4.5, 5.8, 12.6);
          s.goalTarget.set(0, 1.5, 0.2);
          s.transitionActive = true;
          return;
        }

        if (preset === 'inside') {
          if (sceneLocationRef.current !== 'inside') {
            s.moveSpace?.('inside', 1, -1.2, 2.55, Math.PI, 'Đã vào trong nhà');
          } else {
            const fy =
              houseFloorRef.current === 2 ? INTERIOR_BOUNDS.floor2Y : 0;
            s.goalPos.set(5.8, fy + 6.4, 6.8);
            s.goalTarget.set(0, fy + 0.9, 0);
            s.transitionActive = true;
          }
          return;
        }

        const activeRigPos =
          showDuoRef.current &&
          activeSlotRef.current === 'partner' &&
          s.partnerRig
            ? s.partnerRig.root.position
            : s.primaryWorldPos;

        const baseX =
          showDuoRef.current && preset === 'full'
            ? (s.primaryWorldPos.x +
                (s.partnerRig?.root.position.x ?? s.primaryWorldPos.x)) *
              0.5
            : activeRigPos.x;
        const baseY = activeRigPos.y;
        const baseZ = activeRigPos.z;

        if (preset === 'face') {
          s.goalPos.set(baseX, baseY + 1.65, baseZ + 1.95);
          s.goalTarget.set(baseX, baseY + 1.56, baseZ);
        } else if (preset === 'shoes') {
          s.goalPos.set(baseX + 0.45, baseY + 0.54, baseZ + 1.85);
          s.goalTarget.set(baseX, baseY + 0.34, baseZ);
        } else {
          const zBoost = showDuoRef.current ? 0.55 : 0;
          s.goalPos.set(baseX, baseY + 1.65, baseZ + 3.95 + zBoost);
          s.goalTarget.set(baseX, baseY + 1.05, baseZ);
        }
        s.transitionActive = true;
      },
      resetCharacterPosition() {
        const s = sceneRefs.current;
        s.moveSpace?.('yard', 1, SPAWN_POS.x, SPAWN_POS.z, 0);
      },
      captureSnapshot() {
        const s = sceneRefs.current;
        if (!s.renderer || !s.scene || !s.camera) return null;
        s.renderer.render(s.scene, s.camera);
        return s.renderer.domElement.toDataURL('image/png');
      },
    }));

    // Mount WebGL once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = (() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 0.96;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
      );
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener(
        'webglcontextrestored',
        handleContextRestored,
      );

      const scene = new THREE.Scene();

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTex = pmremGenerator.fromScene(
        new RoomEnvironment(),
        0.04,
      ).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 130);
      camera.position.set(1.2, 2.8, 8.2);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 1.35, 1.85);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.minDistance = 1.35;
      controls.maxDistance = 24;
      controls.maxPolarAngle = Math.PI * 0.485;
      controls.minPolarAngle = 0.18;
      controls.enablePan = true;
      controls.update();

      const hemiLight = new THREE.HemisphereLight(0xfff9f2, 0xcad6c8, 0.86);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff6eb, 1.15);
      keyLight.position.set(8.5, 14.5, 10.5);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 38;
      const d = 11;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.62);
      rimLight.position.set(-7.0, 6.5, -8.5);
      scene.add(rimLight);

      const maxAnisotropy = Math.min(
        renderer.capabilities.getMaxAnisotropy(),
        8,
      );
      const stage = createStageEnvironment(
        stageTheme,
        interiorFloor,
        interiorWall,
        scene,
        maxAnisotropy,
        interiorFloorColor,
        interiorWallColor,
      );

      const spawnY = groundHeightAt(
        SPAWN_POS.x,
        SPAWN_POS.z,
        sceneLocationRef.current,
        houseFloorRef.current,
      );
      const primaryWorldPos = new THREE.Vector3(
        SPAWN_POS.x,
        spawnY,
        SPAWN_POS.z,
      );

      const rebuildPrimary = (cfg: CharacterConfig) => {
        if (sceneRefs.current.primaryRig) {
          scene.remove(sceneRefs.current.primaryRig.root);
          disposeCharacterRig(sceneRefs.current.primaryRig);
        }
        const rig = buildChibiCharacter(cfg, maxAnisotropy);
        rig.root.position.copy(primaryWorldPos);
        rig.root.rotation.y = sceneRefs.current.primaryFacing ?? 0;
        scene.add(rig.root);
        sceneRefs.current.primaryRig = rig;
      };

      const rebuildPartner = (cfg: CharacterConfig) => {
        if (sceneRefs.current.partnerRig) {
          scene.remove(sceneRefs.current.partnerRig.root);
          disposeCharacterRig(sceneRefs.current.partnerRig);
        }
        const rig = buildChibiCharacter(cfg, maxAnisotropy);
        rig.root.position.set(
          primaryWorldPos.x + 0.85,
          primaryWorldPos.y,
          primaryWorldPos.z,
        );
        rig.root.rotation.y = -0.15;
        rig.root.visible = showDuoRef.current;
        scene.add(rig.root);
        sceneRefs.current.partnerRig = rig;
      };

      const moveSpace = (
        loc: SceneLocation,
        fl: HouseFloorLevel,
        sx: number,
        sz: number,
        facing: number,
        toast?: string,
      ) => {
        sceneLocationRef.current = loc;
        houseFloorRef.current = fl;
        const gy = groundHeightAt(sx, sz, loc, fl);
        const px = showDuoRef.current ? sx - 0.4 : sx;

        primaryWorldPos.set(px, gy, sz);
        sceneRefs.current.primaryFacing = facing;
        sceneRefs.current.walkTarget = null;
        sceneRefs.current.portalCooldownUntil = performance.now() + 1800;

        if (sceneRefs.current.primaryRig) {
          sceneRefs.current.primaryRig.root.position.copy(primaryWorldPos);
          sceneRefs.current.primaryRig.root.rotation.y = facing;
        }
        stage.contactShadowMesh.position.set(px, gy + 0.006, sz);

        if (showDuoRef.current && sceneRefs.current.partnerRig) {
          const partnerX = px + 0.85;
          sceneRefs.current.partnerRig.root.position.set(partnerX, gy, sz);
          sceneRefs.current.partnerRig.root.rotation.y = facing - 0.15;
          stage.partnerShadowMesh.position.set(partnerX, gy + 0.006, sz);
        }

        if (loc === 'yard') {
          sceneRefs.current.goalPos?.set(1.2, 2.8, 8.2);
          sceneRefs.current.goalTarget?.set(0, 1.35, 1.85);
        } else if (fl === 2) {
          sceneRefs.current.goalPos?.set(5.8, INTERIOR_BOUNDS.floor2Y + 6.5, 6.8);
          sceneRefs.current.goalTarget?.set(0, INTERIOR_BOUNDS.floor2Y + 0.9, 0);
        } else {
          sceneRefs.current.goalPos?.set(5.8, 6.4, 6.8);
          sceneRefs.current.goalTarget?.set(0, 0.9, 0);
        }
        sceneRefs.current.transitionActive = true;
        onChangeSpaceRef.current(loc, fl, toast);
      };

      const triggerPortalAction = (action: MarkerActionId) => {
        if (action === 'enter-house') {
          moveSpace('inside', 1, -1.2, 2.55, Math.PI, 'Đã vào Tầng 1');
        } else if (action === 'exit-house') {
          moveSpace('yard', 1, 0, 1.45, 0, 'Đã ra sân vườn');
        } else if (action === 'go-upstairs') {
          moveSpace('inside', 2, -0.75, -2.35, 0.35, 'Đã lên Lầu 2');
        } else if (action === 'go-downstairs') {
          moveSpace('inside', 1, -0.85, -2.25, 0.3, 'Đã xuống Tầng 1');
        }
      };

      sceneRefs.current = {
        renderer,
        scene,
        camera,
        controls,
        stage,
        rebuildPrimary,
        rebuildPartner,
        transitionActive: false,
        goalPos: new THREE.Vector3(1.2, 2.8, 8.2),
        goalTarget: new THREE.Vector3(0, 1.35, 1.85),
        primaryWorldPos,
        primaryFacing: 0,
        walkTarget: null,
        portalCooldownUntil: 0,
        triggerPortalAction,
        moveSpace,
      };

      rebuildPrimary(primaryConfigRef.current);
      rebuildPartner(partnerConfigRef.current);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      controls.addEventListener('start', () => {
        sceneRefs.current.transitionActive = false;
      });

      const keys = new Set<string>();
      const onKeyDown = (e: KeyboardEvent) => {
        if (
          document.activeElement instanceof HTMLInputElement ||
          document.activeElement instanceof HTMLTextAreaElement
        ) {
          return;
        }
        keys.add(e.code);
        sceneRefs.current.walkTarget = null;
      };
      const onKeyUp = (e: KeyboardEvent) => {
        keys.delete(e.code);
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      // Raycaster for: (1) Blinking ▼ markers, (2) Character dress-up tap, (3) Tap-to-walk on ground/floor
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downX = 0;
      let downY = 0;

      const onPointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
      };

      const onPointerUp = (e: PointerEvent) => {
        const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
        if (dist > 6) return;

        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        const curLoc = sceneLocationRef.current;
        const curFloor = houseFloorRef.current;

        // 1. Check active blinking yellow ▼ portal markers (door & staircase!)
        const activeMarkers = stage.markerTargets.filter((m) => {
          if (curLoc === 'yard') return m.action === 'enter-house';
          if (curFloor === 1) {
            return m.action === 'exit-house' || m.action === 'go-upstairs';
          }
          return m.action === 'go-downstairs';
        });
        const markerHits = raycaster.intersectObjects(
          activeMarkers.map((m) => m.mesh),
          false,
        );
        if (markerHits.length > 0) {
          const hitMarker = activeMarkers.find(
            (m) => m.mesh === markerHits[0].object,
          );
          if (hitMarker) {
            triggerPortalAction(hitMarker.action);
            return;
          }
        }

        // 2. Check character meshes (click to select outfit category)
        const charTargets: THREE.Object3D[] = [];
        if (sceneRefs.current.primaryRig) {
          charTargets.push(sceneRefs.current.primaryRig.root);
        }
        if (showDuoRef.current && sceneRefs.current.partnerRig) {
          charTargets.push(sceneRefs.current.partnerRig.root);
        }
        const charHits = raycaster.intersectObjects(charTargets, true);
        if (charHits.length > 0) {
          const hitObj = charHits[0].object;
          if (showDuoRef.current && sceneRefs.current.partnerRig) {
            let cur: THREE.Object3D | null = hitObj;
            let isPartner = false;
            while (cur) {
              if (cur === sceneRefs.current.partnerRig.root) {
                isPartner = true;
                break;
              }
              cur = cur.parent;
            }
            onSelectSlotRef.current(isPartner ? 'partner' : 'primary');
          }
          const cat = hitObj.userData.partCategory as WardrobeTabId | undefined;
          if (cat) onSelectPartRef.current(cat);
          return;
        }

        // 3. Tap-to-walk on ground / sidewalk / floor / balcony!
        const walkMeshes =
          curLoc === 'yard'
            ? stage.walkableYardMeshes
            : curFloor === 2
              ? stage.walkableFloor2Meshes
              : stage.walkableFloor1Meshes;
        const groundHits = raycaster.intersectObjects(walkMeshes, false);
        if (groundHits.length > 0) {
          const pt = groundHits[0].point;
          const clamped = resolveWalkCollision(
            pt.x,
            pt.z,
            primaryWorldPos.x,
            primaryWorldPos.z,
            curLoc,
            curFloor,
          );
          sceneRefs.current.walkTarget = { x: clamped.x, z: clamped.z };
          sceneRefs.current.transitionActive = false;
          stage.showTapIndicator(
            clamped.x,
            groundHeightAt(clamped.x, clamped.z, curLoc, curFloor),
            clamped.z,
          );
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      const handleResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);

      const clock = new THREE.Clock();
      let frameId = 0;
      let disposed = false;

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      const tick = () => {
        if (disposed) return;
        const delta = Math.min(clock.getDelta(), 0.1);
        const elapsed = clock.getElapsedTime();
        const curLoc = sceneLocationRef.current;
        const curFloor = houseFloorRef.current;

        // Manual WASD OR Tap-to-walk movement
        let dx = 0;
        let dz = 0;
        if (keys.has('KeyW') || keys.has('ArrowUp')) dz -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) dz += 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;

        let isWalking = false;
        let facing = sceneRefs.current.primaryFacing ?? 0;

        if (dx !== 0 || dz !== 0) {
          _moveDir.set(dx, 0, dz).normalize();
          isWalking = true;
        } else if (sceneRefs.current.walkTarget) {
          const wt = sceneRefs.current.walkTarget;
          const vx = wt.x - primaryWorldPos.x;
          const vz = wt.z - primaryWorldPos.z;
          const dist = Math.hypot(vx, vz);
          if (dist < 0.12) {
            sceneRefs.current.walkTarget = null;
          } else {
            _moveDir.set(vx / dist, 0, vz / dist);
            isWalking = true;
          }
        }

        if (isWalking) {
          const walkSpeed = 2.65;
          const prevX = primaryWorldPos.x;
          const prevZ = primaryWorldPos.z;
          const next = resolveWalkCollision(
            prevX + _moveDir.x * walkSpeed * delta,
            prevZ + _moveDir.z * walkSpeed * delta,
            prevX,
            prevZ,
            curLoc,
            curFloor,
          );
          const movedDist = Math.hypot(next.x - prevX, next.z - prevZ);
          if (movedDist < 0.002 && sceneRefs.current.walkTarget) {
            sceneRefs.current.walkTarget = null;
            isWalking = false;
          } else {
            primaryWorldPos.x = next.x;
            primaryWorldPos.z = next.z;
            primaryWorldPos.y = groundHeightAt(next.x, next.z, curLoc, curFloor);

            const stepX = next.x - prevX;
            const stepZ = next.z - prevZ;
            if (!sceneRefs.current.transitionActive) {
              camera.position.x += stepX;
              camera.position.z += stepZ;
              controls.target.x += stepX;
              controls.target.z += stepZ;
            }

            const targetRot = Math.atan2(_moveDir.x, _moveDir.z);
            let diff = targetRot - facing;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            facing += diff * (1 - Math.exp(-12 * delta));
            sceneRefs.current.primaryFacing = facing;

            // Check stepping onto blinking ▼ portal pad
            if (performance.now() > (sceneRefs.current.portalCooldownUntil ?? 0)) {
              const activeMarkers = stage.markerTargets.filter((m) => {
                if (curLoc === 'yard') return m.action === 'enter-house';
                if (curFloor === 1) {
                  return m.action === 'exit-house' || m.action === 'go-upstairs';
                }
                return m.action === 'go-downstairs';
              });
              for (const m of activeMarkers) {
                if (
                  Math.hypot(
                    primaryWorldPos.x - m.pos.x,
                    primaryWorldPos.z - m.pos.z,
                  ) < 0.56
                ) {
                  triggerPortalAction(m.action);
                  break;
                }
              }
            }
          }
        }

        if (sceneRefs.current.primaryRig) {
          const rig = sceneRefs.current.primaryRig;
          rig.root.position.copy(primaryWorldPos);
          rig.root.rotation.y = facing;
          stage.contactShadowMesh.position.set(
            primaryWorldPos.x,
            primaryWorldPos.y + 0.006,
            primaryWorldPos.z,
          );
          animateCharacterRig(
            rig,
            primaryConfigRef.current.pose,
            elapsed,
            isWalking,
          );
        }

        if (sceneRefs.current.partnerRig && showDuoRef.current) {
          animateCharacterRig(
            sceneRefs.current.partnerRig,
            partnerConfigRef.current.pose,
            elapsed + 0.65,
            false,
          );
        }

        if (
          sceneRefs.current.transitionActive &&
          sceneRefs.current.goalPos &&
          sceneRefs.current.goalTarget
        ) {
          _camGoalPos.copy(sceneRefs.current.goalPos);
          _camGoalTarget.copy(sceneRefs.current.goalTarget);

          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            _camGoalPos.x,
            6,
            delta,
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            _camGoalPos.y,
            6,
            delta,
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            _camGoalPos.z,
            6,
            delta,
          );

          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            _camGoalTarget.x,
            6,
            delta,
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            _camGoalTarget.y,
            6,
            delta,
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            _camGoalTarget.z,
            6,
            delta,
          );

          if (
            camera.position.distanceTo(_camGoalPos) < 0.015 &&
            controls.target.distanceTo(_camGoalTarget) < 0.015
          ) {
            sceneRefs.current.transitionActive = false;
          }
        }

        controls.update();

        stage.updateFrame(
          camera,
          controls.target,
          curLoc,
          curFloor,
          elapsed,
          delta,
          smartWallCutawayRef.current,
        );

        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      frameId = requestAnimationFrame(tick);

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener(
          'webglcontextlost',
          handleContextLost,
        );
        renderer.domElement.removeEventListener(
          'webglcontextrestored',
          handleContextRestored,
        );
        controls.dispose();
        if (sceneRefs.current.primaryRig) {
          disposeCharacterRig(sceneRefs.current.primaryRig);
        }
        if (sceneRefs.current.partnerRig) {
          disposeCharacterRig(sceneRefs.current.partnerRig);
        }
        stage.dispose();
        envTex.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      sceneRefs.current.rebuildPrimary?.(primaryConfig);
    }, [primaryConfig]);

    useEffect(() => {
      sceneRefs.current.rebuildPartner?.(partnerConfig);
    }, [partnerConfig]);

    useEffect(() => {
      const s = sceneRefs.current;
      if (!s.primaryRig || !s.partnerRig || !s.stage || !s.primaryWorldPos) {
        return;
      }
      const curY = s.primaryWorldPos.y;
      const curZ = s.primaryWorldPos.z;
      if (showDuo) {
        const px = THREE.MathUtils.clamp(s.primaryWorldPos.x - 0.38, -3.5, 3.5);
        s.primaryWorldPos.set(px, curY, curZ);
        s.primaryFacing = 0.14;
        s.primaryRig.root.position.copy(s.primaryWorldPos);
        s.primaryRig.root.rotation.y = 0.14;

        const partnerX = px + 0.88;
        s.partnerRig.root.visible = true;
        s.partnerRig.root.position.set(partnerX, curY, curZ);
        s.partnerRig.root.rotation.y = -0.14;

        s.stage.contactShadowMesh.position.set(px, curY + 0.006, curZ);
        s.stage.partnerShadowMesh.visible = true;
        s.stage.partnerShadowMesh.position.set(partnerX, curY + 0.006, curZ);

        s.goalPos?.set(px + 0.44, curY + 1.58, curZ + 4.25);
        s.goalTarget?.set(px + 0.44, curY + 1.05, curZ);
        s.transitionActive = true;
      } else {
        s.primaryFacing = 0;
        s.primaryRig.root.rotation.y = 0;
        s.partnerRig.root.visible = false;
        s.stage.partnerShadowMesh.visible = false;
        s.goalPos?.set(s.primaryWorldPos.x, curY + 1.55, curZ + 3.85);
        s.goalTarget?.set(s.primaryWorldPos.x, curY + 1.05, curZ);
        s.transitionActive = true;
      }
    }, [showDuo]);

    useEffect(() => {
      const s = sceneRefs.current;
      if (s.stage && s.scene) {
        s.stage.updateTheme(stageTheme, s.scene);
      }
    }, [stageTheme]);

    useEffect(() => {
      sceneRefs.current.stage?.updateInteriorFloor(interiorFloor);
    }, [interiorFloor]);

    useEffect(() => {
      sceneRefs.current.stage?.updateInteriorWall(interiorWall);
    }, [interiorWall]);

    useEffect(() => {
      sceneRefs.current.stage?.updateInteriorFloorColor(interiorFloorColor);
    }, [interiorFloorColor]);

    useEffect(() => {
      sceneRefs.current.stage?.updateInteriorWallColor(interiorWallColor);
    }, [interiorWallColor]);

    return (
      <div className="relative w-full h-full">
        <div
          ref={mountRef}
          className="w-full h-full cursor-pointer active:cursor-grabbing"
        />
        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#f5f5f3] text-zinc-800 p-6">
            <div className="max-w-sm text-center space-y-2 border border-zinc-200 bg-white p-6 rounded-2xl shadow-sm">
              <p className="font-display font-semibold text-base">
                Khung hình 3D tạm gián đoạn
              </p>
              <p className="text-sm text-zinc-500">
                WebGL context vừa được làm mới. Vui lòng tải lại trang nếu khung hình chưa hiển thị lại.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  },
);
