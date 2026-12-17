import * as THREE from 'three';
import type { CharacterConfig, HairStyleId, PoseId } from '../types/character';
import {
  createAlienSlipperTexture,
  createFaceTexture,
  createHeadbandPlateTexture,
  createLegGarterTexture,
  createOutfitTexture,
  createShortsTexture,
  createSkirtTexture,
} from './textures';

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  backHairPivot: THREE.Group;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

function trackGeo<T extends THREE.BufferGeometry>(
  rig: CharacterRig,
  geo: T,
): T {
  rig.disposables.geometries.push(geo);
  return geo;
}

function trackMat<T extends THREE.Material>(rig: CharacterRig, mat: T): T {
  rig.disposables.materials.push(mat);
  return mat;
}

function trackTex<T extends THREE.Texture>(rig: CharacterRig, tex: T): T {
  rig.disposables.textures.push(tex);
  return tex;
}

function tagCategory(obj: THREE.Object3D, category: string) {
  obj.traverse((child) => {
    child.userData.partCategory = category;
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function createStarShape(outerR: number, innerR: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createBoneShape(scale = 1): THREE.Shape {
  const s = new THREE.Shape();
  const len = 0.08 * scale;
  const bar = 0.022 * scale;
  const knob = 0.03 * scale;
  s.moveTo(-len, bar);
  s.absarc(-len, bar + knob * 0.45, knob, Math.PI * 1.4, Math.PI * 0.3, false);
  s.absarc(-len, -bar - knob * 0.45, knob, Math.PI * 1.7, Math.PI * 0.6, false);
  s.lineTo(-len, -bar);
  s.lineTo(len, -bar);
  s.absarc(len, -bar - knob * 0.45, knob, Math.PI * 0.4, Math.PI * 1.3, false);
  s.absarc(len, bar + knob * 0.45, knob, Math.PI * 0.7, Math.PI * 1.6, false);
  s.lineTo(len, bar);
  s.closePath();
  return s;
}

function createLeafShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.08, 0.09, 0.02, 0.22);
  s.quadraticCurveTo(-0.07, 0.12, 0, 0);
  return s;
}

function createGlassesFrameGeometry(): THREE.ExtrudeGeometry {
  const outer = new THREE.Shape();
  const w = 0.36;
  const h = 0.11;
  const r = 0.018;

  outer.moveTo(-w + r, -h);
  outer.lineTo(w - r, -h);
  outer.quadraticCurveTo(w, -h, w, -h + r);
  outer.lineTo(w, h - r);
  outer.quadraticCurveTo(w, h, w - r, h);
  outer.lineTo(-w + r, h);
  outer.quadraticCurveTo(-w, h, -w, h - r);
  outer.lineTo(-w, -h + r);
  outer.quadraticCurveTo(-w, -h, -w + r, -h);

  const leftHole = new THREE.Path();
  leftHole.moveTo(-0.325, -0.075);
  leftHole.lineTo(-0.052, -0.075);
  leftHole.lineTo(-0.052, 0.075);
  leftHole.lineTo(-0.325, 0.075);
  leftHole.closePath();
  outer.holes.push(leftHole);

  const rightHole = new THREE.Path();
  rightHole.moveTo(0.052, -0.075);
  rightHole.lineTo(0.325, -0.075);
  rightHole.lineTo(0.325, 0.075);
  rightHole.lineTo(0.052, 0.075);
  rightHole.closePath();
  outer.holes.push(rightHole);

  return new THREE.ExtrudeGeometry(outer, {
    depth: 0.022,
    bevelEnabled: false,
  });
}

// ==================== SINGLE-MESH SCULPTED HAIR GENERATOR ====================
interface HairProfilePoint {
  angle: number; // -PI..PI where 0 is +Z front face
  endY: number; // vertical bottom endpoint relative to head center
  endRScale: number; // radial multiplier relative to head base radius
  zOffset?: number; // extra forward/back drape
}

function sampleHairProfile(
  angle: number,
  points: HairProfilePoint[],
): { endY: number; endRScale: number; zOffset: number } {
  // Points are sorted by angle from -PI to +PI
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    if (angle >= p0.angle && angle <= p1.angle) {
      const span = p1.angle - p0.angle || 1;
      const t = (angle - p0.angle) / span;
      return {
        endY: THREE.MathUtils.lerp(p0.endY, p1.endY, t),
        endRScale: THREE.MathUtils.lerp(p0.endRScale, p1.endRScale, t),
        zOffset: THREE.MathUtils.lerp(p0.zOffset ?? 0, p1.zOffset ?? 0, t),
      };
    }
  }
  const last = points[points.length - 1];
  return {
    endY: last.endY,
    endRScale: last.endRScale,
    zOffset: last.zOffset ?? 0,
  };
}

function getHairProfilePoints(style: HairStyleId): HairProfilePoint[] {
  if (style === 'apple-cape') {
    // Symmetric left/right profile: front bangs with 2 crisp V-notches,
    // cheek-hugging side locks, and long jagged flared back hair cape
    return [
      { angle: -Math.PI, endY: -1.34, endRScale: 1.44, zOffset: -0.14 },
      { angle: -2.72, endY: -1.44, endRScale: 1.46, zOffset: -0.13 },
      { angle: -2.35, endY: -1.33, endRScale: 1.42, zOffset: -0.11 },
      { angle: -1.96, endY: -1.46, endRScale: 1.42, zOffset: -0.08 },
      { angle: -1.58, endY: -1.34, endRScale: 1.38, zOffset: -0.04 },
      // Transition behind ear into cheek lock
      { angle: -1.42, endY: -0.34, endRScale: 1.04, zOffset: 0.04 },
      { angle: -1.16, endY: -0.38, endRScale: 0.96, zOffset: 0.06 },
      { angle: -0.84, endY: -0.26, endRScale: 0.99, zOffset: 0.04 },
      // Front straight bangs + left notch
      { angle: -0.74, endY: 0.065, endRScale: 1.06, zOffset: 0.01 },
      { angle: -0.44, endY: 0.06, endRScale: 1.06, zOffset: 0.01 },
      { angle: -0.36, endY: 0.21, endRScale: 1.06, zOffset: 0.01 },
      { angle: -0.28, endY: 0.055, endRScale: 1.06, zOffset: 0.01 },
      // Center bangs + right notch
      { angle: 0.22, endY: 0.055, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.3, endY: 0.20, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.38, endY: 0.06, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.74, endY: 0.065, endRScale: 1.06, zOffset: 0.01 },
      // Right cheek lock
      { angle: 0.84, endY: -0.26, endRScale: 0.99, zOffset: 0.04 },
      { angle: 1.16, endY: -0.38, endRScale: 0.96, zOffset: 0.06 },
      { angle: 1.42, endY: -0.34, endRScale: 1.04, zOffset: 0.04 },
      // Right back cape
      { angle: 1.58, endY: -1.34, endRScale: 1.38, zOffset: -0.04 },
      { angle: 1.96, endY: -1.46, endRScale: 1.42, zOffset: -0.08 },
      { angle: 2.35, endY: -1.33, endRScale: 1.42, zOffset: -0.11 },
      { angle: 2.72, endY: -1.44, endRScale: 1.46, zOffset: -0.13 },
      { angle: Math.PI, endY: -1.34, endRScale: 1.44, zOffset: -0.14 },
    ];
  }

  if (style === 'zigzag-pigtails' || style === 'oreo-twintails') {
    // Smooth continuous bob helmet with notched bangs & cheek-hugging jawline
    const isCenterNotch = style === 'zigzag-pigtails';
    const frontPart: HairProfilePoint[] = isCenterNotch
      ? [
          { angle: -0.74, endY: 0.06, endRScale: 1.06, zOffset: 0.01 },
          { angle: -0.11, endY: 0.055, endRScale: 1.06, zOffset: 0.01 },
          { angle: 0.0, endY: 0.22, endRScale: 1.06, zOffset: 0.01 },
          { angle: 0.11, endY: 0.055, endRScale: 1.06, zOffset: 0.01 },
          { angle: 0.74, endY: 0.06, endRScale: 1.06, zOffset: 0.01 },
        ]
      : [
          { angle: -0.74, endY: 0.06, endRScale: 1.06, zOffset: 0.01 },
          { angle: -0.28, endY: 0.055, endRScale: 1.06, zOffset: 0.01 },
          { angle: -0.22, endY: 0.19, endRScale: 1.06, zOffset: 0.01 },
          { angle: -0.16, endY: 0.055, endRScale: 1.06, zOffset: 0.01 },
          { angle: 0.16, endY: 0.055, endRScale: 1.06, zOffset: 0.01 },
          { angle: 0.22, endY: 0.19, endRScale: 1.06, zOffset: 0.01 },
          { angle: 0.28, endY: 0.055, endRScale: 1.06, zOffset: 0.01 },
          { angle: 0.74, endY: 0.06, endRScale: 1.06, zOffset: 0.01 },
        ];

    return [
      { angle: -Math.PI, endY: -0.30, endRScale: 1.05, zOffset: -0.04 },
      { angle: -2.2, endY: -0.33, endRScale: 1.04, zOffset: -0.03 },
      { angle: -1.5, endY: -0.36, endRScale: 1.01, zOffset: 0.02 },
      { angle: -1.1, endY: -0.38, endRScale: 0.94, zOffset: 0.05 },
      { angle: -0.82, endY: -0.22, endRScale: 0.98, zOffset: 0.03 },
      ...frontPart,
      { angle: 0.82, endY: -0.22, endRScale: 0.98, zOffset: 0.03 },
      { angle: 1.1, endY: -0.38, endRScale: 0.94, zOffset: 0.05 },
      { angle: 1.5, endY: -0.36, endRScale: 1.01, zOffset: 0.02 },
      { angle: 2.2, endY: -0.33, endRScale: 1.04, zOffset: -0.03 },
      { angle: Math.PI, endY: -0.30, endRScale: 1.05, zOffset: -0.04 },
    ];
  }

  if (style === 'oreo-shaggy') {
    // Boy messy shaggy single-piece helmet (Image 3 left!)
    // Continuous jagged bangs between eyes + side locks + spiky nape points
    return [
      { angle: -Math.PI, endY: -0.26, endRScale: 1.06, zOffset: -0.05 },
      { angle: -2.65, endY: -0.36, endRScale: 1.10, zOffset: -0.06 },
      { angle: -2.2, endY: -0.23, endRScale: 1.07, zOffset: -0.03 },
      { angle: -1.75, endY: -0.37, endRScale: 1.09, zOffset: 0.0 },
      { angle: -1.35, endY: -0.24, endRScale: 1.03, zOffset: 0.03 },
      { angle: -1.02, endY: -0.38, endRScale: 0.97, zOffset: 0.05 },
      { angle: -0.78, endY: -0.10, endRScale: 1.05, zOffset: 0.02 },
      // Jagged boy bangs across forehead & between eyes
      { angle: -0.58, endY: 0.14, endRScale: 1.06, zOffset: 0.01 },
      { angle: -0.36, endY: -0.02, endRScale: 1.07, zOffset: 0.02 },
      { angle: -0.16, endY: 0.16, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.0, endY: -0.06, endRScale: 1.07, zOffset: 0.02 },
      { angle: 0.16, endY: 0.16, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.36, endY: -0.02, endRScale: 1.07, zOffset: 0.02 },
      { angle: 0.58, endY: 0.14, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.78, endY: -0.10, endRScale: 1.05, zOffset: 0.02 },
      { angle: 1.02, endY: -0.38, endRScale: 0.97, zOffset: 0.05 },
      { angle: 1.35, endY: -0.24, endRScale: 1.03, zOffset: 0.03 },
      { angle: 1.75, endY: -0.37, endRScale: 1.09, zOffset: 0.0 },
      { angle: 2.2, endY: -0.23, endRScale: 1.07, zOffset: -0.03 },
      { angle: 2.65, endY: -0.36, endRScale: 1.10, zOffset: -0.06 },
      { angle: Math.PI, endY: -0.26, endRScale: 1.06, zOffset: -0.05 },
    ];
  }

  if (style === 'wolf-cut') {
    // Layered unisex wolf cut: wispy bangs + jaw hug + flared mullet back
    return [
      { angle: -Math.PI, endY: -0.68, endRScale: 1.24, zOffset: -0.10 },
      { angle: -2.55, endY: -0.78, endRScale: 1.26, zOffset: -0.08 },
      { angle: -2.05, endY: -0.62, endRScale: 1.20, zOffset: -0.05 },
      { angle: -1.55, endY: -0.46, endRScale: 1.10, zOffset: 0.0 },
      { angle: -1.05, endY: -0.38, endRScale: 0.97, zOffset: 0.05 },
      { angle: -0.75, endY: 0.05, endRScale: 1.06, zOffset: 0.01 },
      { angle: -0.35, endY: 0.03, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.0, endY: 0.19, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.35, endY: 0.03, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.75, endY: 0.05, endRScale: 1.06, zOffset: 0.01 },
      { angle: 1.05, endY: -0.38, endRScale: 0.97, zOffset: 0.05 },
      { angle: 1.55, endY: -0.46, endRScale: 1.10, zOffset: 0.0 },
      { angle: 2.05, endY: -0.62, endRScale: 1.20, zOffset: -0.05 },
      { angle: 2.55, endY: -0.78, endRScale: 1.26, zOffset: -0.08 },
      { angle: Math.PI, endY: -0.68, endRScale: 1.24, zOffset: -0.10 },
    ];
  }

  if (style === 'short-bob') {
    // Sleek short bob with straight split bangs (Image 1 Alien Girl!)
    return [
      { angle: -Math.PI, endY: -0.34, endRScale: 1.05, zOffset: -0.04 },
      { angle: -2.2, endY: -0.35, endRScale: 1.04, zOffset: -0.02 },
      { angle: -1.45, endY: -0.36, endRScale: 1.02, zOffset: 0.02 },
      { angle: -1.05, endY: -0.37, endRScale: 0.96, zOffset: 0.05 },
      { angle: -0.78, endY: -0.22, endRScale: 1.00, zOffset: 0.03 },
      { angle: -0.68, endY: 0.07, endRScale: 1.06, zOffset: 0.01 },
      { angle: -0.30, endY: 0.06, endRScale: 1.06, zOffset: 0.01 },
      { angle: -0.22, endY: 0.21, endRScale: 1.06, zOffset: 0.01 },
      { angle: -0.14, endY: 0.06, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.14, endY: 0.06, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.22, endY: 0.21, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.30, endY: 0.06, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.68, endY: 0.07, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.78, endY: -0.22, endRScale: 1.00, zOffset: 0.03 },
      { angle: 1.05, endY: -0.37, endRScale: 0.96, zOffset: 0.05 },
      { angle: 1.45, endY: -0.36, endRScale: 1.02, zOffset: 0.02 },
      { angle: 2.2, endY: -0.35, endRScale: 1.04, zOffset: -0.02 },
      { angle: Math.PI, endY: -0.34, endRScale: 1.05, zOffset: -0.04 },
    ];
  }

  if (style === 'wiigirl-drills') {
    // Crimson cute chibi bangs (eyes 100% visible!) + tidy cheek tufts (Image 2 Left)
    return [
      { angle: -Math.PI, endY: -0.29, endRScale: 1.05, zOffset: -0.03 },
      { angle: -2.2, endY: -0.31, endRScale: 1.05, zOffset: -0.02 },
      { angle: -1.55, endY: -0.29, endRScale: 1.06, zOffset: 0.0 },
      { angle: -1.16, endY: -0.24, endRScale: 1.12, zOffset: 0.02 },
      { angle: -0.94, endY: -0.30, endRScale: 1.01, zOffset: 0.04 },
      { angle: -0.74, endY: -0.10, endRScale: 1.04, zOffset: 0.02 },
      { angle: -0.52, endY: 0.06, endRScale: 1.05, zOffset: 0.01 },
      { angle: -0.28, endY: 0.14, endRScale: 1.05, zOffset: 0.01 },
      { angle: 0.0, endY: 0.02, endRScale: 1.06, zOffset: 0.01 },
      { angle: 0.28, endY: 0.14, endRScale: 1.05, zOffset: 0.01 },
      { angle: 0.52, endY: 0.06, endRScale: 1.05, zOffset: 0.01 },
      { angle: 0.74, endY: -0.10, endRScale: 1.04, zOffset: 0.02 },
      { angle: 0.94, endY: -0.30, endRScale: 1.01, zOffset: 0.04 },
      { angle: 1.16, endY: -0.24, endRScale: 1.12, zOffset: 0.02 },
      { angle: 1.55, endY: -0.29, endRScale: 1.06, zOffset: 0.0 },
      { angle: 2.2, endY: -0.31, endRScale: 1.05, zOffset: -0.02 },
      { angle: Math.PI, endY: -0.29, endRScale: 1.05, zOffset: -0.03 },
    ];
  }

  if (style === 'miku-twintails') {
    // Cyan smooth dome with gentle asymmetrical bangs (BOTH eyes 100% visible!)
    return [
      { angle: -Math.PI, endY: -0.29, endRScale: 1.04, zOffset: -0.03 },
      { angle: -2.2, endY: -0.30, endRScale: 1.04, zOffset: -0.02 },
      { angle: -1.48, endY: -0.30, endRScale: 1.02, zOffset: 0.01 },
      { angle: -1.04, endY: -0.29, endRScale: 0.98, zOffset: 0.04 },
      { angle: -0.80, endY: -0.12, endRScale: 1.02, zOffset: 0.02 },
      { angle: -0.64, endY: 0.065, endRScale: 1.05, zOffset: 0.01 },
      { angle: -0.12, endY: 0.06, endRScale: 1.05, zOffset: 0.01 },
      { angle: 0.28, endY: 0.045, endRScale: 1.05, zOffset: 0.01 },
      { angle: 0.58, endY: 0.005, endRScale: 1.05, zOffset: 0.01 },
      { angle: 0.78, endY: -0.14, endRScale: 1.03, zOffset: 0.02 },
      { angle: 1.04, endY: -0.29, endRScale: 0.98, zOffset: 0.04 },
      { angle: 1.48, endY: -0.30, endRScale: 1.02, zOffset: 0.01 },
      { angle: 2.2, endY: -0.30, endRScale: 1.04, zOffset: -0.02 },
      { angle: Math.PI, endY: -0.29, endRScale: 1.04, zOffset: -0.03 },
    ];
  }

  // preppy-crop: Neat short boyish/tomboy crop
  return [
    { angle: -Math.PI, endY: -0.22, endRScale: 1.04, zOffset: -0.02 },
    { angle: -2.0, endY: -0.20, endRScale: 1.04, zOffset: 0 },
    { angle: -1.15, endY: -0.10, endRScale: 1.04, zOffset: 0.01 },
    { angle: -0.75, endY: 0.11, endRScale: 1.06, zOffset: 0.01 },
    { angle: -0.18, endY: 0.08, endRScale: 1.06, zOffset: 0.01 },
    { angle: 0.08, endY: 0.21, endRScale: 1.06, zOffset: 0.01 },
    { angle: 0.32, endY: 0.09, endRScale: 1.06, zOffset: 0.01 },
    { angle: 0.75, endY: 0.12, endRScale: 1.06, zOffset: 0.01 },
    { angle: 1.15, endY: -0.10, endRScale: 1.04, zOffset: 0.01 },
    { angle: 2.0, endY: -0.20, endRScale: 1.04, zOffset: 0 },
    { angle: Math.PI, endY: -0.22, endRScale: 1.04, zOffset: -0.02 },
  ];
}

function buildUnifiedHairGeometry(
  style: HairStyleId,
  tuckForHood = false,
): THREE.BufferGeometry {
  // Base head radii (matching headGeo scale)
  const rx = 0.47;
  const ry = 0.39;
  const rz = 0.41;

  const profilePoints = getHairProfilePoints(style);

  // Build exact angular samples: combine uniform slices + all sharp notch/tip angles
  const angleSet = new Set<number>();
  const baseSlices = 36;
  for (let i = 0; i <= baseSlices; i++) {
    angleSet.add(-Math.PI + (i / baseSlices) * Math.PI * 2);
  }
  for (const pt of profilePoints) {
    angleSet.add(pt.angle);
  }
  const angles = Array.from(angleSet).sort((a, b) => a - b);
  const cols = angles.length - 1;
  const rows = 14;

  // Helper to evaluate a point (x, y, z) on the continuous sculpted hair surface
  const evalVertex = (
    angle: number,
    v: number,
    isInner: boolean,
  ): [number, number, number] => {
    const sample = sampleHairProfile(angle, profilePoints);
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);

    // Inner shell stays strictly deeper & slightly tucked in Z/Y so it never clips through outer hair
    const thicknessOffset = isInner ? -0.038 : 0;
    const baseShell = tuckForHood ? 1.095 : 1.13;
    const shellScale = baseShell + thicknessOffset;
    const crownY = ry * shellScale;
    const browLatY = 0.23;
    const splitV = 0.44;
    const phiBrow = Math.acos(
      THREE.MathUtils.clamp(browLatY / ry, -0.95, 0.98),
    );

    if (v <= splitV) {
      const vt = v / splitV;
      const theta = vt * phiBrow;
      const y = Math.cos(theta) * crownY;
      const cosRatio = THREE.MathUtils.clamp(y / crownY, -1, 1);
      const rScale = Math.sqrt(Math.max(0, 1 - cosRatio * cosRatio)) * shellScale;
      return [sinA * rx * rScale, y, cosA * rz * rScale];
    }

    const vt = (v - splitV) / (1 - splitV);
    const startY = Math.cos(phiBrow) * crownY;
    const targetY = Math.min(sample.endY, startY - 0.005);
    const baseY = THREE.MathUtils.lerp(startY, targetY, vt);
    const y = isInner ? baseY + 0.007 * vt : baseY;

    let rScale: number;
    if (y >= 0) {
      const cosRatio = THREE.MathUtils.clamp(y / crownY, -1, 1);
      rScale = Math.sqrt(Math.max(0, 1 - cosRatio * cosRatio)) * shellScale;
    } else {
      const belowFrac =
        targetY < 0
          ? THREE.MathUtils.clamp(baseY / targetY, 0, 1)
          : 0;
      const cappedEndR =
        tuckForHood && Math.abs(angle) > 0.72 && baseY > -0.45
          ? Math.min(sample.endRScale, 1.07)
          : sample.endRScale;
      const outerR = THREE.MathUtils.lerp(
        baseShell,
        cappedEndR,
        Math.pow(belowFrac, 0.9),
      );
      const headRAtY =
        Math.abs(baseY) < ry
          ? Math.sqrt(Math.max(0, 1 - (baseY / ry) * (baseY / ry))) * 1.04
          : 0;
      const safeOuterR = Math.max(outerR, headRAtY + 0.068);
      rScale = isInner ? Math.max(0.76, safeOuterR - 0.042) : safeOuterR;
    }

    const zShift = (isInner ? sample.zOffset * 0.55 : sample.zOffset) * vt;
    return [sinA * rx * rScale, y, cosA * rz * rScale + zShift];
  };

  // Build TWO watertight shells welded seamlessly at the rim:
  // Group 0: Outer hair shell
  // Group 1: Inner lining shell (strictly tucked inside outer shell)
  const positions: number[] = [];
  const outerIndices: number[] = [];
  const innerIndices: number[] = [];

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    for (let col = 0; col <= cols; col++) {
      const [x, y, z] = evalVertex(angles[col], v, false);
      positions.push(x, y, z);
    }
  }

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const a = row * (cols + 1) + col;
      const b = a + cols + 1;
      const c = a + 1;
      const d = b + 1;
      outerIndices.push(a, b, c);
      outerIndices.push(c, b, d);
    }
  }

  const innerStartVert = (rows + 1) * (cols + 1);
  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    for (let col = 0; col <= cols; col++) {
      const [x, y, z] = evalVertex(angles[col], v, true);
      positions.push(x, y, z);
    }
  }

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const a = innerStartVert + row * (cols + 1) + col;
      const b = a + cols + 1;
      const c = a + 1;
      const d = b + 1;
      innerIndices.push(a, c, b);
      innerIndices.push(c, d, b);
    }
  }

  const outerRimRow = rows * (cols + 1);
  const innerRimRow = innerStartVert + rows * (cols + 1);
  for (let col = 0; col < cols; col++) {
    const o0 = outerRimRow + col;
    const o1 = outerRimRow + col + 1;
    const i0 = innerRimRow + col;
    const i1 = innerRimRow + col + 1;
    outerIndices.push(o0, i0, o1);
    outerIndices.push(o1, i0, i1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex([...outerIndices, ...innerIndices]);
  geo.clearGroups();
  geo.addGroup(0, outerIndices.length, 0);
  geo.addGroup(outerIndices.length, innerIndices.length, 1);
  geo.computeVertexNormals();
  return geo;
}

interface AnimeTuftSpec {
  az: number; // -PI..PI, 0 = front +Z
  el: number; // polar angle from +Y crown (0 = top, PI/2 = equator)
  wU: number; // tangent horizontal footprint radius (rad)
  wV: number; // tangent vertical footprint radius (rad)
  len: number; // displacement pull length
  outward: number;
  lift: number;
  sweepBack: number;
  drop: number;
  twist: number;
}

function buildAnimeSpikyHairGeometry(
  tuckForHood = false,
): THREE.BufferGeometry {
  // Single continuous sculpted mesh ("1 khối vít lên tỉa nhọn mượt mà") — ZERO disjoint cone primitives!
  const rx = 0.47;
  const ry = 0.39;
  const rz = 0.41;

  // Ragged layered bangs framing headband + cheek sideburns + spiky back nape
  const rimProfile: HairProfilePoint[] = [
    { angle: -Math.PI, endY: -0.29, endRScale: 1.15, zOffset: -0.06 },
    { angle: -2.62, endY: -0.37, endRScale: 1.18, zOffset: -0.06 },
    { angle: -2.18, endY: -0.26, endRScale: 1.14, zOffset: -0.03 },
    { angle: -1.72, endY: -0.36, endRScale: 1.15, zOffset: 0.0 },
    { angle: -1.34, endY: -0.24, endRScale: 1.07, zOffset: 0.03 },
    { angle: -1.04, endY: -0.33, endRScale: 0.99, zOffset: 0.05 },
    // Layered front bangs framing the headband cleanly from above without burying the metal plate
    { angle: -0.78, endY: -0.08, endRScale: 1.09, zOffset: 0.02 },
    { angle: -0.58, endY: 0.055, endRScale: 1.12, zOffset: 0.022 },
    { angle: -0.40, endY: 0.165, endRScale: 1.10, zOffset: 0.015 },
    { angle: -0.22, endY: 0.145, endRScale: 1.11, zOffset: 0.018 },
    { angle: -0.05, endY: 0.205, endRScale: 1.10, zOffset: 0.012 },
    { angle: 0.14, endY: 0.142, endRScale: 1.11, zOffset: 0.018 },
    { angle: 0.34, endY: 0.195, endRScale: 1.10, zOffset: 0.012 },
    { angle: 0.56, endY: 0.055, endRScale: 1.12, zOffset: 0.022 },
    { angle: 0.78, endY: -0.08, endRScale: 1.09, zOffset: 0.02 },
    { angle: 1.04, endY: -0.33, endRScale: 0.99, zOffset: 0.05 },
    { angle: 1.34, endY: -0.24, endRScale: 1.07, zOffset: 0.03 },
    { angle: 1.72, endY: -0.36, endRScale: 1.15, zOffset: 0.0 },
    { angle: 2.18, endY: -0.26, endRScale: 1.14, zOffset: -0.03 },
    { angle: 2.62, endY: -0.37, endRScale: 1.18, zOffset: -0.06 },
    { angle: Math.PI, endY: -0.29, endRScale: 1.15, zOffset: -0.06 },
  ];

  // High-density smooth meridian-angle grid (merge uniform grid + exact bangs notch angles)
  const angleSet = new Set<number>();
  const uniformCols = 112;
  for (let i = 0; i <= uniformCols; i++) {
    angleSet.add(-Math.PI + (i / uniformCols) * Math.PI * 2);
  }
  for (const pt of rimProfile) angleSet.add(pt.angle);
  const angles = Array.from(angleSet).sort((a, b) => a - b);
  const cols = angles.length - 1;
  const rows = 44;

  const baseShell = tuckForHood ? 1.10 : 1.15;
  const evalBase = (
    angle: number,
    v: number,
    isInner: boolean,
  ): [number, number, number] => {
    const sample = sampleHairProfile(angle, rimProfile);
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    const shellScale = baseShell + (isInner ? -0.042 : 0);
    const crownY = ry * shellScale;
    const browLatY = 0.23;
    const splitV = 0.48;
    const phiBrow = Math.acos(THREE.MathUtils.clamp(browLatY / ry, -0.95, 0.98));

    if (v <= splitV) {
      const theta = (v / splitV) * phiBrow;
      const y = Math.cos(theta) * crownY;
      const cosRatio = THREE.MathUtils.clamp(y / crownY, -1, 1);
      const rScale = Math.sqrt(Math.max(0, 1 - cosRatio * cosRatio)) * shellScale;
      return [sinA * rx * rScale, y, cosA * rz * rScale];
    }

    const vt = (v - splitV) / (1 - splitV);
    const startY = Math.cos(phiBrow) * crownY;
    const targetY = Math.min(sample.endY, startY - 0.005);
    const baseY = THREE.MathUtils.lerp(startY, targetY, vt);
    const y = isInner ? baseY + 0.007 * vt : baseY;

    let rScale: number;
    if (y >= 0) {
      const cosRatio = THREE.MathUtils.clamp(y / crownY, -1, 1);
      rScale = Math.sqrt(Math.max(0, 1 - cosRatio * cosRatio)) * shellScale;
    } else {
      const belowFrac =
        targetY < 0 ? THREE.MathUtils.clamp(baseY / targetY, 0, 1) : 0;
      const cappedEndR =
        tuckForHood && Math.abs(angle) > 0.72 && baseY > -0.45
          ? Math.min(sample.endRScale, 1.07)
          : sample.endRScale;
      const outerR = THREE.MathUtils.lerp(
        baseShell,
        cappedEndR,
        Math.pow(belowFrac, 0.9),
      );
      const headRAtY =
        Math.abs(baseY) < ry
          ? Math.sqrt(Math.max(0, 1 - (baseY / ry) * (baseY / ry))) * 1.04
          : 0;
      const safeOuterR = Math.max(outerR, headRAtY + 0.072);
      rScale = isInner ? Math.max(0.76, safeOuterR - 0.044) : safeOuterR;
    }

    const zShift = (isInner ? sample.zOffset * 0.5 : sample.zOffset) * vt;
    return [sinA * rx * rScale, y, cosA * rz * rScale + zShift];
  };

  // Curated layered anime spiky hair tufts (crown, upper side halo, mid/back shingles, swept bangs)
  const tuftScale = tuckForHood ? 0.35 : 1.0;
  const rawTufts: AnimeTuftSpec[] = [
    // Tier 1: Top crown tufts (subtle organic asymmetry, swept up & slightly back)
    { az: -0.55, el: 0.24, wU: 0.27, wV: 0.25, len: 0.21, outward: 0.75, lift: 0.65, sweepBack: 0.22, drop: 0, twist: 0.2 },
    { az: 0.68, el: 0.28, wU: 0.26, wV: 0.24, len: 0.19, outward: 0.78, lift: 0.62, sweepBack: 0.18, drop: 0, twist: -0.3 },
    { az: -1.85, el: 0.26, wU: 0.28, wV: 0.26, len: 0.22, outward: 0.76, lift: 0.58, sweepBack: 0.30, drop: 0, twist: 0.4 },
    { az: 2.05, el: 0.30, wU: 0.27, wV: 0.25, len: 0.21, outward: 0.76, lift: 0.55, sweepBack: 0.32, drop: 0, twist: -0.2 },
    { az: 0.05, el: 0.38, wU: 0.26, wV: 0.24, len: 0.17, outward: 0.72, lift: 0.62, sweepBack: 0.12, drop: 0, twist: 0.1 },

    // Tier 2: Iconic wide halo flare (gives Naruto's signature bouncy spiky crown silhouette!)
    { az: -0.92, el: 0.62, wU: 0.27, wV: 0.25, len: 0.27, outward: 0.82, lift: 0.52, sweepBack: 0.14, drop: 0, twist: 0.3 },
    { az: 0.96, el: 0.60, wU: 0.27, wV: 0.25, len: 0.26, outward: 0.82, lift: 0.54, sweepBack: 0.14, drop: 0, twist: -0.3 },
    { az: -1.48, el: 0.64, wU: 0.28, wV: 0.25, len: 0.28, outward: 0.86, lift: 0.42, sweepBack: 0.18, drop: 0, twist: 0.5 },
    { az: 1.52, el: 0.62, wU: 0.28, wV: 0.25, len: 0.27, outward: 0.86, lift: 0.44, sweepBack: 0.18, drop: 0, twist: -0.5 },
    { az: -2.12, el: 0.64, wU: 0.27, wV: 0.25, len: 0.24, outward: 0.84, lift: 0.36, sweepBack: 0.28, drop: 0, twist: 0.2 },
    { az: 2.18, el: 0.66, wU: 0.27, wV: 0.25, len: 0.23, outward: 0.84, lift: 0.34, sweepBack: 0.28, drop: 0, twist: -0.2 },
    { az: -2.75, el: 0.66, wU: 0.27, wV: 0.24, len: 0.22, outward: 0.85, lift: 0.30, sweepBack: 0.30, drop: 0, twist: 0.35 },
    { az: 2.82, el: 0.68, wU: 0.27, wV: 0.24, len: 0.22, outward: 0.85, lift: 0.28, sweepBack: 0.30, drop: 0, twist: -0.35 },
    { az: -0.45, el: 0.66, wU: 0.24, wV: 0.22, len: 0.18, outward: 0.78, lift: 0.52, sweepBack: 0.08, drop: 0, twist: 0.15 },
    { az: 0.46, el: 0.64, wU: 0.24, wV: 0.22, len: 0.18, outward: 0.78, lift: 0.52, sweepBack: 0.08, drop: 0, twist: -0.15 },

    // Tier 3: Lower temple & back head layered locks (cleanly behind face plane)
    { az: -1.18, el: 1.02, wU: 0.25, wV: 0.24, len: 0.23, outward: 0.90, lift: 0.16, sweepBack: 0.22, drop: 0, twist: 0.3 },
    { az: 1.22, el: 1.00, wU: 0.25, wV: 0.24, len: 0.22, outward: 0.90, lift: 0.18, sweepBack: 0.22, drop: 0, twist: -0.3 },
    { az: -1.78, el: 1.04, wU: 0.26, wV: 0.24, len: 0.22, outward: 0.88, lift: 0.06, sweepBack: 0.26, drop: 0.10, twist: 0.2 },
    { az: 1.82, el: 1.04, wU: 0.26, wV: 0.24, len: 0.22, outward: 0.88, lift: 0.06, sweepBack: 0.26, drop: 0.10, twist: -0.2 },
    { az: -2.42, el: 1.06, wU: 0.27, wV: 0.25, len: 0.21, outward: 0.86, lift: 0, sweepBack: 0.30, drop: 0.16, twist: 0.4 },
    { az: 2.48, el: 1.06, wU: 0.27, wV: 0.25, len: 0.21, outward: 0.86, lift: 0, sweepBack: 0.30, drop: 0.16, twist: -0.4 },
    { az: Math.PI, el: 1.04, wU: 0.28, wV: 0.25, len: 0.20, outward: 0.85, lift: 0.04, sweepBack: 0.32, drop: 0.14, twist: 0 },

    // Lower nape flare locks
    { az: -1.45, el: 1.38, wU: 0.23, wV: 0.22, len: 0.16, outward: 0.86, lift: 0, sweepBack: 0.22, drop: 0.26, twist: 0.2 },
    { az: 1.48, el: 1.38, wU: 0.23, wV: 0.22, len: 0.16, outward: 0.86, lift: 0, sweepBack: 0.22, drop: 0.26, twist: -0.2 },
    { az: -2.18, el: 1.42, wU: 0.25, wV: 0.22, len: 0.17, outward: 0.84, lift: 0, sweepBack: 0.28, drop: 0.30, twist: 0.1 },
    { az: 2.22, el: 1.42, wU: 0.25, wV: 0.22, len: 0.17, outward: 0.84, lift: 0, sweepBack: 0.28, drop: 0.30, twist: -0.1 },
    { az: -2.85, el: 1.44, wU: 0.26, wV: 0.23, len: 0.16, outward: 0.82, lift: 0, sweepBack: 0.30, drop: 0.32, twist: 0.25 },
    { az: 2.85, el: 1.44, wU: 0.26, wV: 0.23, len: 0.16, outward: 0.82, lift: 0, sweepBack: 0.30, drop: 0.32, twist: -0.25 },

    // Tier 4: Forward-curled layered bangs ridge over the headband
    { az: -0.58, el: 0.94, wU: 0.20, wV: 0.19, len: 0.11, outward: 0.56, lift: 0.10, sweepBack: 0, drop: 0.65, twist: 0.1 },
    { az: -0.24, el: 0.92, wU: 0.20, wV: 0.19, len: 0.10, outward: 0.52, lift: 0.12, sweepBack: 0, drop: 0.68, twist: -0.1 },
    { az: 0.04, el: 0.90, wU: 0.20, wV: 0.19, len: 0.105, outward: 0.54, lift: 0.14, sweepBack: 0, drop: 0.66, twist: 0 },
    { az: 0.32, el: 0.92, wU: 0.20, wV: 0.19, len: 0.10, outward: 0.52, lift: 0.12, sweepBack: 0, drop: 0.68, twist: 0.1 },
    { az: 0.60, el: 0.95, wU: 0.20, wV: 0.19, len: 0.11, outward: 0.56, lift: 0.10, sweepBack: 0, drop: 0.65, twist: -0.1 },
  ];

  // Precompute tangent frames and 3D pull vectors for every tuft
  const tufts = rawTufts.map((t) => {
    const sinEl = Math.sin(t.el);
    const dir = new THREE.Vector3(
      sinEl * Math.sin(t.az),
      Math.cos(t.el),
      sinEl * Math.cos(t.az),
    ).normalize();
    const refUp = Math.abs(dir.y) > 0.92 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(refUp, dir).normalize();
    const upTan = new THREE.Vector3().crossVectors(dir, right).normalize();
    const pull = new THREE.Vector3(
      dir.x * t.outward,
      dir.y * t.outward + t.lift - t.drop,
      dir.z * t.outward - t.sweepBack,
    ).normalize();
    return { ...t, len: t.len * tuftScale, dir, right, upTan, pull };
  });

  // Evaluate base outer dome vertices first
  const totalOuter = (rows + 1) * (cols + 1);
  const outerBase: THREE.Vector3[] = [];
  const outerUnit: THREE.Vector3[] = [];
  const outerVFrac: number[] = [];

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    for (let col = 0; col <= cols; col++) {
      const [bx, by, bz] = evalBase(angles[col], v, false);
      const p = new THREE.Vector3(bx, by, bz);
      outerBase.push(p);
      outerUnit.push(new THREE.Vector3(bx / rx, by / ry, bz / rz).normalize());
      outerVFrac.push(v);
    }
  }

  // Snap closest interior vertex of each tuft onto its exact axis so every spike tip is razor-crisp
  const snappedVert = new Set<number>();
  for (const t of tufts) {
    let bestIdx = -1;
    let bestDot = -2;
    for (let row = 2; row <= rows - 5; row++) {
      for (let col = 0; col < cols; col++) {
        const idx = row * (cols + 1) + col;
        if (snappedVert.has(idx)) continue;
        const dot = outerUnit[idx].dot(t.dir);
        if (dot > bestDot) {
          bestDot = dot;
          bestIdx = idx;
        }
      }
    }
    if (bestIdx >= 0 && bestDot > 0.96) {
      snappedVert.add(bestIdx);
      outerUnit[bestIdx].copy(t.dir);
      const col = bestIdx % (cols + 1);
      const row = Math.floor(bestIdx / (cols + 1));
      const v = row / rows;
      const targetAz = Math.atan2(t.dir.x, t.dir.z);
      const [sx, sy, sz] = evalBase(targetAz, v, false);
      outerBase[bestIdx].set(sx, sy, sz);
      if (col === 0) {
        const seamIdx = row * (cols + 1) + cols;
        outerUnit[seamIdx].copy(t.dir);
        outerBase[seamIdx].set(sx, sy, sz);
      }
    }
  }

  // Sculpt the single outer surface + compute AO vertex colors
  const positions: number[] = [];
  const colors: number[] = [];
  const outerIndices: number[] = [];
  const innerIndices: number[] = [];

  const diff = new THREE.Vector3();
  const bestVec = new THREE.Vector3();
  const secondVec = new THREE.Vector3();

  for (let idx = 0; idx < totalOuter; idx++) {
    const p = outerBase[idx];
    const u = outerUnit[idx];
    const v = outerVFrac[idx];
    const rimFade = 1 - THREE.MathUtils.smoothstep(v, 0.78, 1.0);

    let bestMag = 0;
    let secondMag = 0;
    bestVec.set(0, 0, 0);
    secondVec.set(0, 0, 0);

    for (const t of tufts) {
      if (u.dot(t.dir) < 0.25) continue;
      diff.subVectors(u, t.dir);
      const du = diff.dot(t.right);
      const dv = diff.dot(t.upTan);
      const rEllip = Math.sqrt(
        (du / t.wU) * (du / t.wU) + (dv / t.wV) * (dv / t.wV),
      );
      if (rEllip >= 1.12) continue;

      const localPhi = Math.atan2(dv, du);
      const bladeMod = 1 + 0.11 * Math.cos(4 * localPhi + t.twist);
      const d = rEllip / bladeMod;
      if (d >= 1.0) continue;

      const s = 1.0 - d;
      // C1 seamless root blend (slope 0 at s=0), sharp pointed tip at s=1!
      const taper = Math.pow(s, 1.44);
      const mag = t.len * taper * rimFade;

      if (mag > bestMag) {
        secondMag = bestMag;
        secondVec.copy(bestVec);
        bestMag = mag;
        bestVec.copy(t.pull).multiplyScalar(mag);
      } else if (mag > secondMag) {
        secondMag = mag;
        secondVec.copy(t.pull).multiplyScalar(mag);
      }
    }

    const blendFactor = bestMag > 1e-4 ? 0.14 * (secondMag / bestMag) : 0;
    const dx = bestVec.x + secondVec.x * blendFactor;
    const dy = bestVec.y + secondVec.y * blendFactor;
    const dz = bestVec.z + secondVec.z * blendFactor;
    const dispLen = Math.sqrt(dx * dx + dy * dy + dz * dz);

    positions.push(p.x + dx, p.y + dy, p.z + dz);

    // Subtle root-to-tip ambient occlusion shading
    const ao = THREE.MathUtils.clamp(
      0.62 + 0.38 * Math.min(1, dispLen / (0.17 * tuftScale + 1e-4)),
      0.60,
      1.0,
    );
    colors.push(ao, ao, ao);
  }

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const a = row * (cols + 1) + col;
      const b = a + cols + 1;
      const c = a + 1;
      const d = b + 1;
      outerIndices.push(a, b, c);
      outerIndices.push(c, b, d);
    }
  }

  // Inner lining shell welded seamlessly along the front bangs & nape rim
  const innerStartVert = totalOuter;
  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    for (let col = 0; col <= cols; col++) {
      const [ix, iy, iz] = evalBase(angles[col], v, true);
      positions.push(ix, iy, iz);
      colors.push(0.56, 0.56, 0.56);
    }
  }

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const a = innerStartVert + row * (cols + 1) + col;
      const b = a + cols + 1;
      const c = a + 1;
      const d = b + 1;
      innerIndices.push(a, c, b);
      innerIndices.push(c, d, b);
    }
  }

  const outerRimRow = rows * (cols + 1);
  const innerRimRow = innerStartVert + rows * (cols + 1);
  for (let col = 0; col < cols; col++) {
    const o0 = outerRimRow + col;
    const o1 = outerRimRow + col + 1;
    const i0 = innerRimRow + col;
    const i1 = innerRimRow + col + 1;
    outerIndices.push(o0, i0, o1);
    outerIndices.push(o1, i0, i1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex([...outerIndices, ...innerIndices]);
  geo.clearGroups();
  geo.addGroup(0, outerIndices.length, 0);
  geo.addGroup(outerIndices.length, innerIndices.length, 1);
  geo.computeVertexNormals();
  return geo;
}

function buildSculptedZigzagPigtailGeometry(side: -1 | 1): THREE.BufferGeometry {
  // Single continuous Lathe/profiled zig-zag braid mesh (no disjoint beads!)
  const pts: THREE.Vector2[] = [];
  pts.push(new THREE.Vector2(0.0, 0.0));
  const segments = 4;
  const segLen = 0.125;
  for (let i = 0; i < segments; i++) {
    const y0 = i * segLen;
    pts.push(new THREE.Vector2(0.028, y0));
    pts.push(new THREE.Vector2(0.072, y0 + segLen * 0.5));
  }
  const tipBase = segments * segLen;
  pts.push(new THREE.Vector2(0.025, tipBase));
  pts.push(new THREE.Vector2(0.088, tipBase + 0.03));
  pts.push(new THREE.Vector2(0.0, tipBase + 0.14));

  const geo = new THREE.LatheGeometry(pts, 4);
  geo.rotateZ(side * -Math.PI * 0.5);
  return geo;
}

function buildOreoTwintailFanGeometry(side: -1 | 1): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.04);
  s.lineTo(side * 0.18, 0.12);
  s.lineTo(side * 0.09, 0.02);
  s.lineTo(side * 0.24, 0.02);
  s.lineTo(side * 0.1, -0.04);
  s.lineTo(side * 0.21, -0.14);
  s.lineTo(0, -0.08);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.055,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.028);
  return geo;
}

function buildWiiGirlDrillGeometry(side: -1 | 1): THREE.BufferGeometry {
  // Chunky, stacked sculpted helical twin-drill cone (Image 2 Left) — overlapping clay tiers, zero gaps
  const pathSteps = 60;
  const ringSegs = 12;
  const turns = 3.6;
  const totalHeight = 0.76;

  const spine: THREE.Vector3[] = [];
  for (let i = 0; i <= pathSteps; i++) {
    const t = i / pathSteps;
    const angle = t * turns * Math.PI * 2 * side;
    const helixR = THREE.MathUtils.lerp(0.092, 0.022, Math.pow(t, 0.88));
    const cx =
      side * THREE.MathUtils.lerp(0.02, 0.10, Math.sin(t * Math.PI * 0.5)) +
      Math.cos(angle) * helixR;
    const cy = -t * totalHeight;
    const cz = Math.sin(angle) * helixR * 0.75;
    spine.push(new THREE.Vector3(cx, cy, cz));
  }

  const positions: number[] = [];
  const indices: number[] = [];
  const tangent = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const binormal = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= pathSteps; i++) {
    const t = i / pathSteps;
    const p = spine[i];
    if (i < pathSteps) {
      tangent.subVectors(spine[i + 1], p).normalize();
    } else {
      tangent.subVectors(p, spine[i - 1]).normalize();
    }
    binormal.crossVectors(tangent, up);
    if (binormal.lengthSq() < 1e-4) binormal.set(1, 0, 0);
    binormal.normalize();
    normal.crossVectors(binormal, tangent).normalize();

    let taper: number;
    if (t < 0.06) {
      taper = THREE.MathUtils.lerp(0.28, 1.0, t / 0.06);
    } else if (t < 0.86) {
      taper = THREE.MathUtils.lerp(1.0, 0.42, (t - 0.06) / 0.80);
    } else {
      taper = THREE.MathUtils.lerp(0.42, 0.04, (t - 0.86) / 0.14);
    }
    const rx = 0.165 * taper;
    const ry = 0.142 * taper;

    for (let j = 0; j <= ringSegs; j++) {
      const phi = (j / ringSegs) * Math.PI * 2;
      const lx = Math.cos(phi) * rx;
      const ly = Math.sin(phi) * ry;
      positions.push(
        p.x + binormal.x * lx + normal.x * ly,
        p.y + binormal.y * lx + normal.y * ly,
        p.z + binormal.z * lx + normal.z * ly,
      );
    }
  }

  for (let i = 0; i < pathSteps; i++) {
    for (let j = 0; j < ringSegs; j++) {
      const a = i * (ringSegs + 1) + j;
      const b = a + ringSegs + 1;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c);
      indices.push(c, b, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildWiiGirlAhogeGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.01, 0);
  s.quadraticCurveTo(-0.03, 0.14, 0.04, 0.19);
  s.quadraticCurveTo(0.11, 0.21, 0.09, 0.12);
  s.lineTo(0.055, 0.11);
  s.quadraticCurveTo(0.065, 0.16, 0.028, 0.15);
  s.quadraticCurveTo(-0.005, 0.11, 0.015, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.024,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -0.012);
  return geo;
}

function buildMikuTwintailGeometry(side: -1 | 1): THREE.BufferGeometry {
  // Slender-at-root, soft flowing ribbon twin-tail sweeping outward to a crisp point (Image 2 Right)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(side * 0.10, -0.14, -0.02),
    new THREE.Vector3(side * 0.15, -0.48, -0.04),
    new THREE.Vector3(side * 0.19, -0.82, -0.03),
    new THREE.Vector3(side * 0.28, -1.04, 0.0),
    new THREE.Vector3(side * 0.44, -0.97, 0.02),
  ]);

  const pathSteps = 24;
  const ringSegs = 10;
  const points = curve.getPoints(pathSteps);
  const positions: number[] = [];
  const indices: number[] = [];
  const tangent = new THREE.Vector3();
  const forward = new THREE.Vector3(0, 0, 1);
  const sideAxis = new THREE.Vector3();
  const depthAxis = new THREE.Vector3();

  for (let i = 0; i <= pathSteps; i++) {
    const t = i / pathSteps;
    const p = points[i];
    if (i < pathSteps) tangent.subVectors(points[i + 1], p).normalize();
    else tangent.subVectors(p, points[i - 1]).normalize();

    sideAxis.crossVectors(tangent, forward);
    if (sideAxis.lengthSq() < 1e-4) sideAxis.set(1, 0, 0);
    sideAxis.normalize();
    depthAxis.crossVectors(sideAxis, tangent).normalize();

    let width: number;
    let depth: number;
    if (t < 0.20) {
      const k = t / 0.20;
      width = THREE.MathUtils.lerp(0.042, 0.105, k);
      depth = THREE.MathUtils.lerp(0.04, 0.08, k);
    } else if (t < 0.78) {
      const k = (t - 0.20) / 0.58;
      width = THREE.MathUtils.lerp(0.105, 0.145, Math.sin(k * Math.PI * 0.58));
      depth = THREE.MathUtils.lerp(0.08, 0.098, Math.sin(k * Math.PI * 0.58));
    } else {
      const k = (t - 0.78) / 0.22;
      width = THREE.MathUtils.lerp(0.14, 0.01, Math.pow(k, 0.85));
      depth = THREE.MathUtils.lerp(0.092, 0.008, Math.pow(k, 0.85));
    }

    for (let j = 0; j <= ringSegs; j++) {
      const phi = (j / ringSegs) * Math.PI * 2;
      const lx = Math.cos(phi) * width;
      const lz = Math.sin(phi) * depth;
      positions.push(
        p.x + sideAxis.x * lx + depthAxis.x * lz,
        p.y + sideAxis.y * lx + depthAxis.y * lz,
        p.z + sideAxis.z * lx + depthAxis.z * lz,
      );
    }
  }

  for (let i = 0; i < pathSteps; i++) {
    for (let j = 0; j < ringSegs; j++) {
      const a = i * (ringSegs + 1) + j;
      const b = a + ringSegs + 1;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c);
      indices.push(c, b, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildAlienHoodShellGeometry(): THREE.BufferGeometry {
  // Generous sculpted plush hood shell sitting cleanly outside ALL hair caps (shellScale = 1.24)
  // Front opening leaves face & bangs visible, side earflaps curve gracefully down cheeks
  const rx = 0.47;
  const ry = 0.39;
  const rz = 0.41;

  const profile: HairProfilePoint[] = [
    { angle: -Math.PI, endY: -0.37, endRScale: 1.20, zOffset: -0.05 },
    { angle: -2.2, endY: -0.37, endRScale: 1.20, zOffset: -0.03 },
    { angle: -1.42, endY: -0.39, endRScale: 1.18, zOffset: 0.03 },
    { angle: -1.04, endY: -0.41, endRScale: 1.10, zOffset: 0.06 },
    { angle: -0.80, endY: -0.14, endRScale: 1.15, zOffset: 0.03 },
    // Open face arch across brow
    { angle: -0.72, endY: 0.14, endRScale: 1.22, zOffset: 0.01 },
    { angle: 0.0, endY: 0.18, endRScale: 1.23, zOffset: 0.01 },
    { angle: 0.72, endY: 0.14, endRScale: 1.22, zOffset: 0.01 },
    { angle: 0.80, endY: -0.14, endRScale: 1.15, zOffset: 0.03 },
    { angle: 1.04, endY: -0.41, endRScale: 1.10, zOffset: 0.06 },
    { angle: 1.42, endY: -0.39, endRScale: 1.18, zOffset: 0.03 },
    { angle: 2.2, endY: -0.37, endRScale: 1.20, zOffset: -0.03 },
    { angle: Math.PI, endY: -0.37, endRScale: 1.20, zOffset: -0.05 },
  ];

  const angleSet = new Set<number>();
  for (let i = 0; i <= 32; i++) {
    angleSet.add(-Math.PI + (i / 32) * Math.PI * 2);
  }
  for (const pt of profile) angleSet.add(pt.angle);
  const angles = Array.from(angleSet).sort((a, b) => a - b);
  const cols = angles.length - 1;
  const rows = 10;

  const evalPt = (angle: number, v: number, off: number): [number, number, number] => {
    const sample = sampleHairProfile(angle, profile);
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    const shell = 1.24 + off;
    const crownY = ry * shell;
    const browY = 0.25;
    const splitV = 0.42;
    const phiBrow = Math.acos(THREE.MathUtils.clamp(browY / ry, -0.95, 0.98));

    if (v <= splitV) {
      const theta = (v / splitV) * phiBrow;
      const y = Math.cos(theta) * crownY;
      const cosRatio = THREE.MathUtils.clamp(y / crownY, -1, 1);
      const rScale = Math.sqrt(Math.max(0, 1 - cosRatio * cosRatio)) * shell;
      return [sinA * rx * rScale, y, cosA * rz * rScale];
    }

    const vt = (v - splitV) / (1 - splitV);
    const startY = Math.cos(phiBrow) * crownY;
    const targetY = Math.min(sample.endY, startY - 0.005);
    const y = THREE.MathUtils.lerp(startY, targetY, vt);
    let rScale: number;
    if (y >= 0) {
      const cosRatio = THREE.MathUtils.clamp(y / crownY, -1, 1);
      rScale = Math.sqrt(Math.max(0, 1 - cosRatio * cosRatio)) * shell;
    } else {
      const belowFrac = targetY < 0 ? THREE.MathUtils.clamp(y / targetY, 0, 1) : 0;
      rScale = THREE.MathUtils.lerp(shell, sample.endRScale + off, belowFrac);
    }
    return [sinA * rx * rScale, y, cosA * rz * rScale + sample.zOffset * vt];
  };

  const positions: number[] = [];
  const outerIndices: number[] = [];
  const innerIndices: number[] = [];

  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= cols; col++) {
      positions.push(...evalPt(angles[col], row / rows, 0));
    }
  }
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const a = row * (cols + 1) + col;
      const b = a + cols + 1;
      outerIndices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  const innerStart = (rows + 1) * (cols + 1);
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= cols; col++) {
      positions.push(...evalPt(angles[col], row / rows, -0.025));
    }
  }
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const a = innerStart + row * (cols + 1) + col;
      const b = a + cols + 1;
      innerIndices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }

  const outerRim = rows * (cols + 1);
  const innerRim = innerStart + rows * (cols + 1);
  for (let col = 0; col < cols; col++) {
    const o0 = outerRim + col;
    const i0 = innerRim + col;
    outerIndices.push(o0, i0, o0 + 1, o0 + 1, i0, i0 + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex([...outerIndices, ...innerIndices]);
  geo.clearGroups();
  geo.addGroup(0, outerIndices.length, 0);
  geo.addGroup(outerIndices.length, innerIndices.length, 1);
  geo.computeVertexNormals();
  return geo;
}

function buildSoftGarmentGeometry(isDress: boolean): THREE.BufferGeometry {
  // Closed-thickness sculpted garment shell:
  // Includes smooth collar tuck around neck, soft tailored torso/dress drape,
  // and inward-wrapped bottom hem thickness so it NEVER looks hollow or paper-thin.
  const radialSegs = 36;
  const totalH = isDress ? 0.56 : 0.51;
  const topY = totalH * 0.5;
  const botY = -totalH * 0.5;

  // Parametric vertical profile rings: [y, radius, texV]
  const rings: [number, number, number][] = [];
  // Inner collar tuck (hugs neck cleanly)
  rings.push([topY - 0.014, 0.088, 1.0]);
  rings.push([topY, 0.132, 0.99]);

  const bodySteps = 14;
  for (let i = 1; i <= bodySteps; i++) {
    const t = i / bodySteps;
    const y = THREE.MathUtils.lerp(topY, botY, t);
    let r: number;
    if (isDress) {
      if (t < 0.34) {
        const k = t / 0.34;
        r = THREE.MathUtils.lerp(0.144, 0.162, Math.sin(k * Math.PI * 0.5));
      } else {
        const k = (t - 0.34) / 0.66;
        const bell = k * k * (3 - 2 * k);
        r = THREE.MathUtils.lerp(0.162, 0.242, bell);
      }
    } else {
      if (t < 0.18) {
        const k = t / 0.18;
        r = THREE.MathUtils.lerp(0.136, 0.180, Math.sin(k * Math.PI * 0.5));
      } else if (t < 0.88) {
        const k = (t - 0.18) / 0.70;
        r = THREE.MathUtils.lerp(0.180, 0.204, k);
      } else {
        const k = (t - 0.88) / 0.12;
        r = THREE.MathUtils.lerp(0.204, 0.194, k);
      }
    }
    rings.push([y, r, 1 - t]);
  }

  // Smooth rounded hem lip & inner thickness return (closes bottom rim cleanly!)
  const hemR = isDress ? 0.242 : 0.194;
  rings.push([botY - 0.008, hemR - 0.014, 0.01]);
  rings.push([botY + 0.024, 0.075, 0.0]);

  const rowCount = rings.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let row = 0; row < rowCount; row++) {
    const [y, baseR, texV] = rings[row];
    const foldStrength = row >= 2 && row <= rowCount - 3 ? (row - 2) / bodySteps : 0;

    for (let col = 0; col <= radialSegs; col++) {
      const u = col / radialSegs;
      const theta = Math.PI + u * Math.PI * 2;
      const ripple = isDress
        ? Math.cos(theta * 8) * 0.008 * foldStrength
        : Math.cos(theta * 6) * 0.004 * foldStrength;
      const r = Math.max(0.05, baseR + ripple);
      const x = Math.sin(theta) * r * 1.1;
      const z = Math.cos(theta) * r * 0.85;
      positions.push(x, y, z);
      uvs.push(u, texV);
    }
  }

  for (let row = 0; row < rowCount - 1; row++) {
    for (let col = 0; col < radialSegs; col++) {
      const a = row * (radialSegs + 1) + col;
      const b = a + radialSegs + 1;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c);
      indices.push(c, b, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildSoftSleeveGeometry(
  length: number,
  topR: number,
  botR: number,
): THREE.BufferGeometry {
  // Ordered bottom -> top so LatheGeometry normals face cleanly OUTWARD around the arm!
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.044, -length + 0.028),
    new THREE.Vector2(botR - 0.008, -length - 0.006),
    new THREE.Vector2(botR, -length),
    new THREE.Vector2(THREE.MathUtils.lerp(topR, botR, 0.52), -length * 0.5),
    new THREE.Vector2(topR, 0.0),
    new THREE.Vector2(topR * 0.88, 0.024),
    new THREE.Vector2(topR * 0.56, 0.044),
    new THREE.Vector2(0.0, 0.052),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.scale(1.0, 1.0, 0.96);
  geo.computeVertexNormals();
  return geo;
}

function buildSoftSkirtGeometry(
  topR: number,
  botR: number,
  height: number,
  pleatCount: number,
  pleatAmp: number,
): THREE.BufferGeometry {
  // Solid closed-top & inward-wrapped-bottom pleated skirt/shorts waist geometry:
  // Zero floating ring gap from top-down OR upward viewing angles!
  const radialSegs = 36;
  const topY = height * 0.5;
  const botY = -height * 0.5;

  const rings: [number, number, number, number][] = [
    // Closed waist cap tucked inside torso/hips
    [topY - 0.012, 0.068, 1.0, 0],
    [topY, topR, 0.98, 0.15],
  ];

  const steps = 8;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const y = THREE.MathUtils.lerp(topY, botY, t);
    const r = THREE.MathUtils.lerp(topR, botR, t * (0.45 + 0.55 * t));
    rings.push([y, r, 1 - t, t]);
  }

  // Closed hem thickness return
  rings.push([botY - 0.006, botR - 0.012, 0.02, 0.85]);
  rings.push([botY + 0.022, 0.072, 0.0, 0]);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const rowCount = rings.length;

  for (let row = 0; row < rowCount; row++) {
    const [y, baseR, texV, pleatScale] = rings[row];
    for (let col = 0; col <= radialSegs; col++) {
      const u = col / radialSegs;
      const theta = Math.PI + u * Math.PI * 2;
      const r = baseR + Math.cos(theta * pleatCount) * pleatAmp * pleatScale;
      positions.push(Math.sin(theta) * r * 1.1, y, Math.cos(theta) * r * 0.86);
      uvs.push(u, texV);
    }
  }

  for (let row = 0; row < rowCount - 1; row++) {
    for (let col = 0; col < radialSegs; col++) {
      const a = row * (radialSegs + 1) + col;
      const b = a + radialSegs + 1;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c);
      indices.push(c, b, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildChibiCharacter(
  config: CharacterConfig,
  maxAnisotropy = 8,
): CharacterRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const headGroup = new THREE.Group();
  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  const leftLegPivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();
  const backHairPivot = new THREE.Group();

  const rig: CharacterRig = {
    root,
    bodyGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    backHairPivot,
    disposables: {
      geometries: [],
      materials: [],
      textures: [],
    },
  };

  root.add(bodyGroup);

  // Calibrated matte PBR materials so colors stay rich and faithful (not blown-out plastic)
  const skinMat = trackMat(
    rig,
    new THREE.MeshStandardMaterial({
      color: config.skinColor,
      roughness: 0.85,
      metalness: 0.0,
      envMapIntensity: 0.3,
    }),
  );

  const faceTex = trackTex(
    rig,
    createFaceTexture(
      {
        skinColor: config.skinColor,
        eyeStyle: config.eyeStyle,
        mouthStyle: config.mouthStyle,
        browStyle: config.browStyle,
        blushStyle: config.blushStyle,
      },
      maxAnisotropy,
    ),
  );

  const faceMat = trackMat(
    rig,
    new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.84,
      metalness: 0.0,
      envMapIntensity: 0.3,
    }),
  );

  const useHairVertexAO = config.hairStyle === 'anime-spiky';

  const hairMat = trackMat(
    rig,
    new THREE.MeshStandardMaterial({
      color: config.hairColor,
      roughness: 0.72,
      metalness: 0.02,
      envMapIntensity: 0.35,
      vertexColors: useHairVertexAO,
    }),
  );

  const hairInnerMat = trackMat(
    rig,
    new THREE.MeshStandardMaterial({
      color: config.hairInnerColor,
      roughness: 0.78,
      metalness: 0.0,
      envMapIntensity: 0.25,
      vertexColors: useHairVertexAO,
    }),
  );

  const outfitTex = trackTex(
    rig,
    createOutfitTexture(
      {
        topStyle: config.topStyle,
        topColor: config.topColor,
        topAccentColor: config.topAccentColor,
      },
      maxAnisotropy,
    ),
  );

  const topMat = trackMat(
    rig,
    new THREE.MeshStandardMaterial({
      map: outfitTex,
      roughness: 0.8,
      metalness: 0.0,
      envMapIntensity: 0.28,
      side: THREE.DoubleSide,
    }),
  );

  const topSolidMat = trackMat(
    rig,
    new THREE.MeshStandardMaterial({
      color: config.topColor,
      roughness: 0.8,
      metalness: 0.0,
      envMapIntensity: 0.28,
    }),
  );

  const isShorts =
    config.bottomStyle === 'denim-shorts' ||
    config.bottomStyle === 'cargo-shorts';
  const isSkirt =
    config.bottomStyle === 'mini-hem-garters' ||
    config.bottomStyle === 'plain-hem' ||
    config.bottomStyle === 'pleated-skirt';

  const bottomTex = trackTex(
    rig,
    isShorts
      ? createShortsTexture(config.bottomColor, config.bottomStyle, maxAnisotropy)
      : createSkirtTexture(config.bottomColor, config.bottomStyle, maxAnisotropy),
  );

  const bottomMat = trackMat(
    rig,
    new THREE.MeshStandardMaterial({
      map: isSkirt || isShorts ? bottomTex : null,
      color: isSkirt || isShorts ? '#ffffff' : config.bottomColor,
      roughness: 0.78,
      metalness: 0.02,
      envMapIntensity: 0.28,
      side: THREE.DoubleSide,
    }),
  );

  // ==================== 1. TORSO & SOFT CONTOURED OUTFIT SHELL ====================
  const isDress =
    config.topStyle === 'strawberry-lace' ||
    config.topStyle === 'plaid-dress' ||
    config.topStyle === 'alien-overall' ||
    config.topStyle === 'wiigirl-uniform' ||
    config.topStyle === 'miku-uniform';
  const isBoxyTop =
    config.topStyle === 'oreo-tee' ||
    config.topStyle === 'varsity-tee' ||
    config.topStyle === 'oversized-hoodie' ||
    config.topStyle === 'sailor-top' ||
    config.topStyle === 'naruto-jacket';

  const torsoY = isDress ? 0.94 : 0.955;
  const torsoGeo = trackGeo(rig, buildSoftGarmentGeometry(isDress));
  const torsoMesh = new THREE.Mesh(torsoGeo, topMat);
  torsoMesh.position.y = torsoY;
  tagCategory(torsoMesh, 'top');
  bodyGroup.add(torsoMesh);

  // Neck peg
  const neckGeo = trackGeo(
    rig,
    new THREE.CylinderGeometry(0.082, 0.1, 0.14, 12),
  );
  const neckMesh = new THREE.Mesh(neckGeo, skinMat);
  neckMesh.position.y = 1.235;
  tagCategory(neckMesh, 'face');
  bodyGroup.add(neckMesh);

  if (config.topStyle === 'strawberry-lace') {
    const strapMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: config.topAccentColor,
        roughness: 0.75,
        envMapIntensity: 0.28,
      }),
    );
    const strapGeo = trackGeo(rig, new THREE.CylinderGeometry(0.016, 0.016, 0.19, 8));
    strapGeo.rotateX(Math.PI * 0.5);
    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(strapGeo, strapMat);
      strap.position.set(side * 0.098, 1.202, 0);
      tagCategory(strap, 'top');
      bodyGroup.add(strap);
    }
  }

  if (config.topStyle === 'oversized-hoodie') {
    const hoodGeo = trackGeo(
      rig,
      new THREE.TorusGeometry(0.155, 0.048, 10, 18, Math.PI * 1.32),
    );
    const hood = new THREE.Mesh(hoodGeo, topSolidMat);
    hood.rotation.x = Math.PI * 0.44;
    hood.rotation.z = -Math.PI * 0.16;
    hood.position.set(0, 1.205, -0.045);
    hood.scale.set(1.0, 0.88, 0.9);
    tagCategory(hood, 'top');
    bodyGroup.add(hood);
  }

  if (config.topStyle === 'naruto-jacket') {
    // High stand-up black shinobi tracksuit collar framing the neck
    const collarMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: config.topAccentColor || '#1a1b20',
        roughness: 0.76,
        envMapIntensity: 0.28,
        side: THREE.DoubleSide,
      }),
    );
    const collarGeo = trackGeo(
      rig,
      new THREE.CylinderGeometry(0.128, 0.138, 0.088, 18, 1, true),
    );
    collarGeo.scale(1.06, 1, 0.9);
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.set(0, 1.205, 0);
    tagCategory(collar, 'top');
    bodyGroup.add(collar);

    const collarRimGeo = trackGeo(
      rig,
      new THREE.TorusGeometry(0.125, 0.015, 8, 20),
    );
    collarRimGeo.rotateX(Math.PI * 0.5);
    collarRimGeo.scale(1.06, 1, 0.9);
    const collarRim = new THREE.Mesh(collarRimGeo, collarMat);
    collarRim.position.set(0, 1.245, 0);
    tagCategory(collarRim, 'top');
    bodyGroup.add(collarRim);
  }

  // Modest undershorts/bloomers core inside skirts & dresses (zero gaps, zero bare pelvis)
  const isPants = config.bottomStyle === 'naruto-pants';
  const hipColor =
    isShorts || isSkirt || isPants
      ? config.bottomColor
      : '#20222b';
  const hipMat = trackMat(
    rig,
    new THREE.MeshStandardMaterial({
      color: hipColor,
      roughness: 0.82,
      envMapIntensity: 0.25,
    }),
  );
  const hipGeo = trackGeo(
    rig,
    new THREE.CylinderGeometry(0.152, 0.148, 0.16, 16),
  );
  hipGeo.scale(1.08, 1, 0.84);
  const hipMesh = new THREE.Mesh(hipGeo, hipMat);
  hipMesh.position.y = 0.69;
  tagCategory(hipMesh, 'bottom');
  bodyGroup.add(hipMesh);

  // ==================== 2. SEAMLESS BOTTOMS / SKIRTS / SHORTS ====================
  if (
    config.bottomStyle === 'mini-hem-garters' ||
    config.bottomStyle === 'plain-hem'
  ) {
    const skirtTopR = isDress ? 0.188 : 0.168;
    const skirtBotR = isDress ? 0.244 : 0.228;
    const skirtY = isDress ? 0.665 : 0.675;
    const hemGeo = trackGeo(
      rig,
      buildSoftSkirtGeometry(skirtTopR, skirtBotR, 0.145, 8, 0.009),
    );
    const hemMesh = new THREE.Mesh(hemGeo, bottomMat);
    hemMesh.position.y = skirtY;
    tagCategory(hemMesh, 'bottom');
    bodyGroup.add(hemMesh);
  } else if (config.bottomStyle === 'pleated-skirt') {
    const skirtGeo = trackGeo(
      rig,
      buildSoftSkirtGeometry(0.166, 0.286, 0.225, 16, 0.015),
    );
    const skirtMesh = new THREE.Mesh(skirtGeo, bottomMat);
    skirtMesh.position.y = 0.642;
    tagCategory(skirtMesh, 'bottom');
    bodyGroup.add(skirtMesh);
  } else if (isShorts) {
    // Wide oval pelvis block that fully encloses torso hem -> zero side-hip corner exposure
    const waistGeo = trackGeo(
      rig,
      buildSoftSkirtGeometry(0.186, 0.198, 0.155, 4, 0.002),
    );
    const waistMesh = new THREE.Mesh(waistGeo, bottomMat);
    waistMesh.position.y = 0.692;
    tagCategory(waistMesh, 'bottom');
    bodyGroup.add(waistMesh);

    const shortLegGeo = trackGeo(
      rig,
      new THREE.CylinderGeometry(0.104, 0.112, 0.16, 16),
    );
    shortLegGeo.scale(1.06, 1, 0.94);
    for (const side of [-1, 1]) {
      const cuff = new THREE.Mesh(shortLegGeo, bottomMat);
      cuff.position.set(side * 0.104, 0.585, 0);
      tagCategory(cuff, 'bottom');
      bodyGroup.add(cuff);
    }

    if (config.bottomStyle === 'cargo-shorts') {
      const pocketGeo = trackGeo(rig, new THREE.BoxGeometry(0.032, 0.075, 0.088));
      const flapGeo = trackGeo(rig, new THREE.BoxGeometry(0.036, 0.022, 0.092));
      for (const side of [-1, 1]) {
        const pocket = new THREE.Mesh(pocketGeo, hipMat);
        pocket.position.set(side * 0.214, 0.585, 0.008);
        tagCategory(pocket, 'bottom');
        bodyGroup.add(pocket);

        const flap = new THREE.Mesh(flapGeo, bottomMat);
        flap.position.set(side * 0.216, 0.625, 0.008);
        tagCategory(flap, 'bottom');
        bodyGroup.add(flap);
      }
    }
  } else if (isPants) {
    // Full pelvis waist wrap for long ninja trousers (zero gaps)
    const waistGeo = trackGeo(
      rig,
      buildSoftSkirtGeometry(0.184, 0.194, 0.16, 4, 0.002),
    );
    const waistMesh = new THREE.Mesh(waistGeo, bottomMat);
    waistMesh.position.y = 0.692;
    tagCategory(waistMesh, 'bottom');
    bodyGroup.add(waistMesh);
  }

  // ==================== 3. CLEAR OUTWARD ARMS & SCULPTED SLEEVES ====================
  const hasSleeves =
    isBoxyTop ||
    config.topStyle === 'plaid-dress' ||
    config.topStyle === 'alien-overall';
  const hasArmWarmers =
    config.topStyle === 'wiigirl-uniform' || config.topStyle === 'miku-uniform';

  const sleeveMat =
    config.topStyle === 'alien-overall'
      ? trackMat(
          rig,
          new THREE.MeshStandardMaterial({
            color: config.topAccentColor || '#8ec81f',
            roughness: 0.8,
            envMapIntensity: 0.28,
          }),
        )
      : config.topStyle === 'naruto-jacket'
        ? trackMat(
            rig,
            new THREE.MeshStandardMaterial({
              color: config.topAccentColor || '#1a1b20',
              roughness: 0.78,
              envMapIntensity: 0.28,
            }),
          )
        : topSolidMat;

  const warmerBaseMat = trackMat(
    rig,
    new THREE.MeshStandardMaterial({
      color: '#1f232e',
      roughness: 0.45,
      metalness: 0.08,
      envMapIntensity: 0.4,
    }),
  );
  const warmerCuffMat = trackMat(
    rig,
    new THREE.MeshStandardMaterial({
      color:
        config.topStyle === 'wiigirl-uniform'
          ? config.topAccentColor || '#d92638'
          : config.topAccentColor || '#4cd6e3',
      roughness: 0.5,
      envMapIntensity: 0.35,
    }),
  );

  const buildArm = (side: -1 | 1, pivot: THREE.Group) => {
    pivot.position.set(side * 0.178, 1.152, 0);
    pivot.rotation.z = side * 0.46;
    bodyGroup.add(pivot);

    if (hasSleeves) {
      const isNarutoJacket = config.topStyle === 'naruto-jacket';
      const sleeveLen = isNarutoJacket
        ? 0.345
        : config.topStyle === 'oversized-hoodie'
          ? 0.235
          : 0.132;
      const sleeveRBot = isNarutoJacket
        ? 0.072
        : config.topStyle === 'oversized-hoodie'
          ? 0.086
          : 0.078;
      const sleeveGeo = trackGeo(
        rig,
        buildSoftSleeveGeometry(sleeveLen, 0.066, sleeveRBot),
      );
      const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
      tagCategory(sleeve, 'top');
      pivot.add(sleeve);

      if (isNarutoJacket) {
        // White & crimson circular Uzumaki shoulder crest patch on upper sleeves
        const patchMat = trackMat(
          rig,
          new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 }),
        );
        const crestRedMat = trackMat(
          rig,
          new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.55 }),
        );
        const patchGeo = trackGeo(
          rig,
          new THREE.CylinderGeometry(0.036, 0.036, 0.012, 12),
        );
        patchGeo.rotateZ(Math.PI * 0.5);
        const patch = new THREE.Mesh(patchGeo, patchMat);
        patch.position.set(side * 0.064, -0.078, 0);
        const dotGeo = trackGeo(
          rig,
          new THREE.CylinderGeometry(0.019, 0.019, 0.015, 10),
        );
        dotGeo.rotateZ(Math.PI * 0.5);
        const dot = new THREE.Mesh(dotGeo, crestRedMat);
        dot.position.set(side * 0.065, -0.078, 0);
        tagCategory(patch, 'top');
        tagCategory(dot, 'top');
        pivot.add(patch, dot);
      }
    }

    const armGeo = trackGeo(
      rig,
      new THREE.CylinderGeometry(0.048, 0.068, 0.41, 12),
    );
    const arm = new THREE.Mesh(armGeo, skinMat);
    arm.position.y = -0.205;
    tagCategory(arm, 'face');
    pivot.add(arm);

    if (hasArmWarmers) {
      // Detached dark forearm warmers with bright colored top cuff (WiiGirl & Miku)
      const cuffGeo = trackGeo(
        rig,
        new THREE.CylinderGeometry(0.061, 0.063, 0.032, 12),
      );
      const cuff = new THREE.Mesh(cuffGeo, warmerCuffMat);
      cuff.position.y = -0.175;
      tagCategory(cuff, 'top');
      pivot.add(cuff);

      const warmerGeo = trackGeo(
        rig,
        new THREE.CylinderGeometry(0.062, 0.078, 0.21, 12),
      );
      const warmer = new THREE.Mesh(warmerGeo, warmerBaseMat);
      warmer.position.y = -0.29;
      tagCategory(warmer, 'top');
      pivot.add(warmer);
    }

    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.42, 0);

    const palmGeo = trackGeo(rig, new THREE.BoxGeometry(0.105, 0.095, 0.105));
    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.rotation.y = Math.PI * 0.15;
    handGroup.add(palm);

    const thumbGeo = trackGeo(rig, new THREE.BoxGeometry(0.05, 0.06, 0.055));
    const thumb = new THREE.Mesh(thumbGeo, skinMat);
    thumb.position.set(-side * 0.054, 0.005, 0.032);
    handGroup.add(thumb);

    tagCategory(handGroup, 'face');
    pivot.add(handGroup);
  };

  buildArm(-1, leftArmPivot);
  buildArm(1, rightArmPivot);

  // Optional handheld item mounted cleanly inside the right hand grip
  if (config.handheld !== 'none') {
    const propGroup = new THREE.Group();
    propGroup.position.set(0.02, -0.45, 0.055);
    propGroup.rotation.z = -0.46;

    if (config.handheld === 'red-apple') {
      const appleMat = trackMat(
        rig,
        new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 }),
      );
      const appleGeo = trackGeo(rig, new THREE.SphereGeometry(0.105, 14, 10));
      appleGeo.scale(1.06, 0.94, 1.0);
      const apple = new THREE.Mesh(appleGeo, appleMat);
      propGroup.add(apple);

      const sMat = trackMat(
        rig,
        new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 }),
      );
      const sGeo = trackGeo(rig, new THREE.CylinderGeometry(0.012, 0.01, 0.06, 6));
      const stem = new THREE.Mesh(sGeo, sMat);
      stem.position.y = 0.1;
      propGroup.add(stem);

      const lMat = trackMat(
        rig,
        new THREE.MeshStandardMaterial({ color: '#84cc16', roughness: 0.6 }),
      );
      const lGeo = trackGeo(rig, new THREE.BoxGeometry(0.055, 0.014, 0.03));
      const leaf = new THREE.Mesh(lGeo, lMat);
      leaf.position.set(0.03, 0.11, 0);
      leaf.rotation.z = 0.35;
      propGroup.add(leaf);
    } else if (config.handheld === 'oreo-cookie') {
      const wMat = trackMat(
        rig,
        new THREE.MeshStandardMaterial({ color: '#1b1918', roughness: 0.7 }),
      );
      const cMat = trackMat(
        rig,
        new THREE.MeshStandardMaterial({ color: '#f5f5f4', roughness: 0.5 }),
      );
      const wGeo = trackGeo(rig, new THREE.CylinderGeometry(0.095, 0.095, 0.02, 14));
      const cGeo = trackGeo(rig, new THREE.CylinderGeometry(0.09, 0.09, 0.018, 14));
      const b1 = new THREE.Mesh(wGeo, wMat);
      b1.position.z = -0.018;
      b1.rotation.x = Math.PI * 0.5;
      const cr = new THREE.Mesh(cGeo, cMat);
      cr.rotation.x = Math.PI * 0.5;
      const b2 = new THREE.Mesh(wGeo, wMat);
      b2.position.z = 0.018;
      b2.rotation.x = Math.PI * 0.5;
      propGroup.add(b1, cr, b2);
    } else if (config.handheld === 'lollipop') {
      const stickMat = trackMat(
        rig,
        new THREE.MeshStandardMaterial({ color: '#fafafa', roughness: 0.5 }),
      );
      const candyMat = trackMat(
        rig,
        new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.35 }),
      );
      const stickGeo = trackGeo(rig, new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8));
      const stick = new THREE.Mesh(stickGeo, stickMat);
      stick.position.y = 0.06;
      const candyGeo = trackGeo(rig, new THREE.CylinderGeometry(0.095, 0.095, 0.036, 16));
      candyGeo.rotateX(Math.PI * 0.5);
      const candy = new THREE.Mesh(candyGeo, candyMat);
      candy.position.y = 0.22;
      propGroup.add(stick, candy);
    } else if (config.handheld === 'mini-tote') {
      const bagMat = trackMat(
        rig,
        new THREE.MeshStandardMaterial({ color: '#d89d58', roughness: 0.72 }),
      );
      const strapMat = trackMat(
        rig,
        new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.65 }),
      );
      const bagGeo = trackGeo(rig, new THREE.BoxGeometry(0.18, 0.16, 0.08));
      const bag = new THREE.Mesh(bagGeo, bagMat);
      bag.position.y = -0.09;
      const handleGeo = trackGeo(rig, new THREE.TorusGeometry(0.055, 0.012, 6, 12, Math.PI));
      const handle = new THREE.Mesh(handleGeo, strapMat);
      handle.position.y = -0.01;
      propGroup.add(bag, handle);
    }

    tagCategory(propGroup, 'accessories');
    rightArmPivot.add(propGroup);
  }

  // ==================== 4. LEGS & LOW-PROFILE CUTE SHOES ====================
  const hasGarters = config.bottomStyle === 'mini-hem-garters';
  const legMode =
    config.bottomStyle === 'knee-socks'
      ? 'knee-socks'
      : config.bottomStyle === 'thigh-highs'
        ? 'thigh-highs'
        : 'default';
  const legTex = trackTex(
    rig,
    createLegGarterTexture(
      config.skinColor,
      config.topAccentColor,
      config.sockColor,
      hasGarters,
      maxAnisotropy,
      legMode,
    ),
  );
  const legMat = trackMat(
    rig,
    new THREE.MeshStandardMaterial({
      map: legTex,
      roughness: 0.84,
      metalness: 0.0,
      envMapIntensity: 0.28,
    }),
  );

  const shoeMainMat = trackMat(
    rig,
    new THREE.MeshStandardMaterial({
      color: config.shoeColor,
      roughness: 0.45,
      metalness: 0.06,
      envMapIntensity: 0.45,
    }),
  );

  const soleColorHex =
    config.shoeStyle === 'chunky-boot'
      ? '#d6d3d1'
      : config.shoeStyle === 'skate-sneaker'
        ? '#f4f4f5'
        : config.shoeStyle === 'wiigirl-boots'
          ? '#d92638'
          : config.shoeStyle === 'miku-boots'
            ? '#4cd6e3'
            : config.shoeStyle === 'shinobi-boots'
              ? '#0d0e12'
              : config.shoeStyle === 'alien-slippers'
                ? '#6ea814'
                : '#2c1512';

  const shoeSoleMat = trackMat(
    rig,
    new THREE.MeshStandardMaterial({
      color: soleColorHex,
      roughness: 0.68,
      metalness: 0.02,
      envMapIntensity: 0.28,
    }),
  );

  const sockMat = trackMat(
    rig,
    new THREE.MeshStandardMaterial({
      color: config.sockColor,
      roughness: 0.85,
      envMapIntensity: 0.25,
    }),
  );

  const alienSlipperMat =
    config.shoeStyle === 'alien-slippers'
      ? trackMat(
          rig,
          new THREE.MeshStandardMaterial({
            map: trackTex(
              rig,
              createAlienSlipperTexture(config.shoeColor, maxAnisotropy),
            ),
            roughness: 0.78,
            envMapIntensity: 0.25,
          }),
        )
      : shoeMainMat;

  const buildLegAndShoe = (side: -1 | 1, pivot: THREE.Group) => {
    pivot.position.set(side * 0.115, 0.66, 0);
    pivot.rotation.z = side * 0.045;
    bodyGroup.add(pivot);

    // Tapered leg extending cleanly into hip socket & seated deep inside shoe collar
    const legGeo = trackGeo(
      rig,
      new THREE.CylinderGeometry(
        0.064,
        0.092,
        0.61,
        14,
        1,
        false,
        Math.PI,
        Math.PI * 2,
      ),
    );
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.y = -0.28;
    tagCategory(leg, 'bottom');
    pivot.add(leg);

    if (isPants) {
      // Sculpted full-length ninja trousers covering legs smoothly down to boot collars
      const pantGeo = trackGeo(
        rig,
        new THREE.CylinderGeometry(0.086, 0.104, 0.56, 14),
      );
      const pantMesh = new THREE.Mesh(pantGeo, bottomMat);
      pantMesh.position.y = -0.26;
      tagCategory(pantMesh, 'bottom');
      pivot.add(pantMesh);

      const cuffGeo = trackGeo(
        rig,
        new THREE.CylinderGeometry(0.108, 0.102, 0.055, 14),
      );
      const cuff = new THREE.Mesh(cuffGeo, bottomMat);
      cuff.position.y = -0.535;
      tagCategory(cuff, 'bottom');
      pivot.add(cuff);

      if (side === 1) {
        // White shinobi thigh bandage wrap + small black kunai pouch on right leg
        const wrapMat = trackMat(
          rig,
          new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.78 }),
        );
        const wrapGeo = trackGeo(
          rig,
          new THREE.CylinderGeometry(0.094, 0.096, 0.082, 14),
        );
        const wrap = new THREE.Mesh(wrapGeo, wrapMat);
        wrap.position.y = -0.155;
        tagCategory(wrap, 'bottom');
        pivot.add(wrap);

        const pouchMat = trackMat(
          rig,
          new THREE.MeshStandardMaterial({ color: '#111217', roughness: 0.65 }),
        );
        const pouchGeo = trackGeo(rig, new THREE.BoxGeometry(0.044, 0.095, 0.068));
        const pouch = new THREE.Mesh(pouchGeo, pouchMat);
        pouch.position.set(0.096, -0.155, 0.01);
        tagCategory(pouch, 'bottom');
        pivot.add(pouch);
      }
    }

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.66, 0.04);

    const soleH = 0.036;
    const soleGeo = trackGeo(
      rig,
      new THREE.CylinderGeometry(0.106, 0.116, soleH, 8),
    );
    soleGeo.scale(0.96, 1, 1.38);
    soleGeo.rotateY(Math.PI / 8);
    const sole = new THREE.Mesh(soleGeo, shoeSoleMat);
    sole.position.y = soleH * 0.5;
    shoeGroup.add(sole);

    const upperH =
      config.shoeStyle === 'chunky-boot' ||
      config.shoeStyle === 'wiigirl-boots' ||
      config.shoeStyle === 'miku-boots' ||
      config.shoeStyle === 'shinobi-boots'
        ? 0.108
        : 0.082;
    const upperGeo = trackGeo(
      rig,
      new THREE.CylinderGeometry(0.096, 0.108, upperH, 8),
    );
    upperGeo.scale(0.94, 1, 1.32);
    upperGeo.rotateY(Math.PI / 8);
    const upper = new THREE.Mesh(upperGeo, shoeMainMat);
    upper.position.y = soleH + upperH * 0.5;
    shoeGroup.add(upper);

    if (config.shoeStyle === 'mary-jane') {
      const vampGeo = trackGeo(rig, new THREE.BoxGeometry(0.1, 0.045, 0.095));
      const vamp = new THREE.Mesh(vampGeo, sockMat);
      vamp.position.set(0, soleH + upperH - 0.005, 0.02);
      shoeGroup.add(vamp);

      const strapGeo = trackGeo(rig, new THREE.BoxGeometry(0.155, 0.02, 0.028));
      const strap = new THREE.Mesh(strapGeo, shoeMainMat);
      strap.position.set(0, soleH + upperH + 0.004, 0.022);
      shoeGroup.add(strap);
    } else if (config.shoeStyle === 'chunky-loafer') {
      const cuffGeo = trackGeo(
        rig,
        new THREE.CylinderGeometry(0.094, 0.098, 0.042, 10),
      );
      const cuff = new THREE.Mesh(cuffGeo, sockMat);
      cuff.position.set(0, soleH + upperH + 0.015, -0.032);
      shoeGroup.add(cuff);
    } else if (config.shoeStyle === 'skate-sneaker') {
      const toeGeo = trackGeo(rig, new THREE.BoxGeometry(0.13, 0.042, 0.065));
      const toe = new THREE.Mesh(toeGeo, sockMat);
      toe.position.set(0, soleH + 0.02, 0.105);
      shoeGroup.add(toe);

      const tongueGeo = trackGeo(rig, new THREE.BoxGeometry(0.1, 0.048, 0.08));
      const tongue = new THREE.Mesh(tongueGeo, sockMat);
      tongue.position.set(0, soleH + upperH - 0.002, 0.025);
      shoeGroup.add(tongue);
    } else if (config.shoeStyle === 'alien-slippers') {
      const vampGeo = trackGeo(rig, new THREE.BoxGeometry(0.165, 0.048, 0.13));
      const vamp = new THREE.Mesh(vampGeo, alienSlipperMat);
      vamp.position.set(0, soleH + upperH - 0.006, 0.045);
      vamp.rotation.x = 0.16;
      shoeGroup.add(vamp);
    } else if (
      config.shoeStyle === 'wiigirl-boots' ||
      config.shoeStyle === 'miku-boots'
    ) {
      const stripeGeo = trackGeo(rig, new THREE.BoxGeometry(0.03, upperH + 0.01, 0.145));
      const stripe = new THREE.Mesh(stripeGeo, shoeSoleMat);
      stripe.position.set(0, soleH + upperH * 0.5, 0.035);
      shoeGroup.add(stripe);
    } else if (config.shoeStyle === 'shinobi-boots') {
      // Chunky shinobi boot cuff collar & front wrap detail (matches reference)
      const collarGeo = trackGeo(
        rig,
        new THREE.CylinderGeometry(0.105, 0.102, 0.042, 8),
      );
      collarGeo.scale(0.95, 1, 1.32);
      collarGeo.rotateY(Math.PI / 8);
      const collar = new THREE.Mesh(collarGeo, shoeMainMat);
      collar.position.set(0, soleH + upperH + 0.014, 0);
      shoeGroup.add(collar);
    }

    tagCategory(shoeGroup, 'shoes');
    pivot.add(shoeGroup);
  };

  buildLegAndShoe(-1, leftLegPivot);
  buildLegAndShoe(1, rightLegPivot);

  // ==================== 5. BIG CHIBI HEAD (SOFT CHUBBY CHEEKS) ====================
  headGroup.position.set(0, 1.62, 0);
  bodyGroup.add(headGroup);

  const headGeo = trackGeo(
    rig,
    new THREE.SphereGeometry(1, 24, 18, Math.PI * 1.5, Math.PI * 2),
  );
  headGeo.scale(0.47, 0.39, 0.41);
  // Subtle chibi cheek fullness on lower third of face
  const headPos = headGeo.attributes.position;
  for (let i = 0; i < headPos.count; i++) {
    const py = headPos.getY(i);
    if (py < 0 && py > -0.3) {
      const cheekBoost = 1 + (1 - Math.abs(py + 0.14) / 0.16) * 0.045;
      headPos.setX(i, headPos.getX(i) * cheekBoost);
    }
  }
  headGeo.computeVertexNormals();

  const headMesh = new THREE.Mesh(headGeo, faceMat);
  tagCategory(headMesh, 'face');
  headGroup.add(headMesh);

  // ==================== 6. SINGLE UNIFIED SCULPTED HAIR MESH ====================
  const hasAlienHood = config.accessories.includes('alien-hood');
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);
  hairGroup.add(backHairPivot);

  const unifiedHairGeo = trackGeo(
    rig,
    config.hairStyle === 'anime-spiky'
      ? buildAnimeSpikyHairGeometry(hasAlienHood)
      : buildUnifiedHairGeometry(config.hairStyle, hasAlienHood),
  );
  const unifiedHairMesh = new THREE.Mesh(unifiedHairGeo, [
    hairMat,
    hairInnerMat,
  ]);
  backHairPivot.add(unifiedHairMesh);

  // Side pigtails/drills/twintails (each a single sculpted mesh, cleanly positioned under hood if worn!)
  if (config.hairStyle === 'zigzag-pigtails') {
    for (const side of [-1, 1] as const) {
      const braidGeo = trackGeo(rig, buildSculptedZigzagPigtailGeometry(side));
      const braid = new THREE.Mesh(braidGeo, hairMat);
      if (hasAlienHood) {
        braid.position.set(side * 0.48, -0.34, -0.10);
        braid.rotation.z = side * 0.35;
      } else {
        braid.position.set(side * 0.45, -0.14, -0.04);
        braid.rotation.z = side * 0.18;
      }
      backHairPivot.add(braid);
    }
  } else if (config.hairStyle === 'oreo-twintails' && !hasAlienHood) {
    // High twin-fans tuck cleanly inside Alien Hood so nothing pokes out!
    for (const side of [-1, 1] as const) {
      const fanGeo = trackGeo(rig, buildOreoTwintailFanGeometry(side));
      const fan = new THREE.Mesh(fanGeo, hairMat);
      fan.position.set(side * 0.44, 0.17, -0.02);
      fan.rotation.y = side * -0.18;
      backHairPivot.add(fan);
    }
  } else if (config.hairStyle === 'wiigirl-drills') {
    if (!hasAlienHood) {
      const ahogeGeo = trackGeo(rig, buildWiiGirlAhogeGeometry());
      const ahoge = new THREE.Mesh(ahogeGeo, hairMat);
      ahoge.position.set(0, 0.43, 0.02);
      backHairPivot.add(ahoge);
    }
    for (const side of [-1, 1] as const) {
      const drillGeo = trackGeo(rig, buildWiiGirlDrillGeometry(side));
      const drill = new THREE.Mesh(drillGeo, hairMat);
      if (hasAlienHood) {
        drill.position.set(side * 0.47, -0.26, -0.10);
        drill.rotation.z = side * 0.16;
        drill.scale.setScalar(0.84);
      } else {
        drill.position.set(side * 0.43, 0.18, -0.04);
        drill.rotation.z = side * 0.14;
      }
      backHairPivot.add(drill);
    }
  } else if (config.hairStyle === 'miku-twintails') {
    for (const side of [-1, 1] as const) {
      const tailGeo = trackGeo(rig, buildMikuTwintailGeometry(side));
      const tail = new THREE.Mesh(tailGeo, hairMat);
      if (hasAlienHood) {
        tail.position.set(side * 0.46, -0.28, -0.10);
        tail.scale.setScalar(0.88);
      } else {
        tail.position.set(side * 0.41, 0.06, -0.06);
      }
      backHairPivot.add(tail);
    }
  }

  tagCategory(hairGroup, 'hair');

  // ==================== 7. HEADWEAR & ACCESSORIES ====================
  const accGroup = new THREE.Group();
  headGroup.add(accGroup);

  if (config.accessories.includes('apple-stem')) {
    const stemMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#b91c1c',
        roughness: 0.65,
        envMapIntensity: 0.3,
      }),
    );
    const stemGeo = trackGeo(
      rig,
      new THREE.CylinderGeometry(0.052, 0.022, 0.21, 7),
    );
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.set(-0.02, 0.515, 0.01);
    stem.rotation.z = 0.14;
    accGroup.add(stem);

    const leafMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#84cc16',
        roughness: 0.65,
        envMapIntensity: 0.3,
        side: THREE.DoubleSide,
      }),
    );
    const leafGeo = trackGeo(
      rig,
      new THREE.ExtrudeGeometry(createLeafShape(), {
        depth: 0.015,
        bevelEnabled: false,
      }),
    );
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(0.05, 0.465, 0.02);
    leaf.rotation.z = -0.35;
    leaf.rotation.y = 0.25;
    accGroup.add(leaf);
  }

  if (config.accessories.includes('gold-stars')) {
    const starMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#e5b94c',
        roughness: 0.32,
        metalness: 0.4,
      }),
    );
    const starBigGeo = trackGeo(
      rig,
      new THREE.ExtrudeGeometry(createStarShape(0.088, 0.03), {
        depth: 0.016,
        bevelEnabled: false,
      }),
    );
    const star1 = new THREE.Mesh(starBigGeo, starMat);
    star1.position.set(0.32, 0.23, 0.36);
    star1.rotation.y = 0.58;
    star1.rotation.x = -0.32;
    accGroup.add(star1);

    const star2 = new THREE.Mesh(starBigGeo, starMat);
    star2.scale.setScalar(0.65);
    star2.position.set(0.41, 0.13, 0.29);
    star2.rotation.y = 0.78;
    star2.rotation.x = -0.22;
    accGroup.add(star2);
  }

  if (config.accessories.includes('bone-clips')) {
    const boneMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#e7e5e4',
        roughness: 0.48,
      }),
    );
    const boneGeo = trackGeo(
      rig,
      new THREE.ExtrudeGeometry(createBoneShape(0.92), {
        depth: 0.018,
        bevelEnabled: false,
      }),
    );
    const bone1 = new THREE.Mesh(boneGeo, boneMat);
    bone1.position.set(0.25, 0.23, 0.40);
    bone1.rotation.y = 0.42;
    bone1.rotation.x = -0.28;
    bone1.rotation.z = -0.45;
    accGroup.add(bone1);

    const bone2 = new THREE.Mesh(boneGeo, boneMat);
    bone2.position.set(0.32, 0.15, 0.36);
    bone2.rotation.y = 0.56;
    bone2.rotation.x = -0.2;
    bone2.rotation.z = -0.45;
    accGroup.add(bone2);
  }

  if (config.accessories.includes('oreo-hat')) {
    const oreoGroup = new THREE.Group();
    oreoGroup.position.set(-0.27, 0.45, 0.03);
    oreoGroup.rotation.z = 0.38;
    oreoGroup.rotation.x = 0.12;

    const waferMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#1b1918',
        roughness: 0.7,
        envMapIntensity: 0.3,
      }),
    );
    const creamMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#f5f5f4',
        roughness: 0.55,
        envMapIntensity: 0.3,
      }),
    );
    const waferGeo = trackGeo(
      rig,
      new THREE.CylinderGeometry(0.18, 0.18, 0.036, 16),
    );
    const creamGeo = trackGeo(
      rig,
      new THREE.CylinderGeometry(0.172, 0.172, 0.032, 16),
    );

    const botWafer = new THREE.Mesh(waferGeo, waferMat);
    botWafer.position.y = -0.034;
    const cream = new THREE.Mesh(creamGeo, creamMat);
    const topWafer = new THREE.Mesh(waferGeo, waferMat);
    topWafer.position.y = 0.034;

    oreoGroup.add(botWafer, cream, topWafer);
    accGroup.add(oreoGroup);
  }

  if (config.accessories.includes('square-glasses')) {
    const glassMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#141418',
        roughness: 0.38,
        metalness: 0.15,
      }),
    );
    const frameGeo = trackGeo(rig, createGlassesFrameGeometry());
    const frame = new THREE.Mesh(frameGeo, glassMat);
    frame.position.set(0, -0.015, 0.402);
    accGroup.add(frame);

    const templeGeo = trackGeo(rig, new THREE.BoxGeometry(0.018, 0.022, 0.34));
    for (const side of [-1, 1]) {
      const temple = new THREE.Mesh(templeGeo, glassMat);
      temple.position.set(side * 0.35, 0.01, 0.24);
      accGroup.add(temple);
    }
  }

  if (config.accessories.includes('alien-hood')) {
    const hoodGroup = new THREE.Group();
    const hoodGreenMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#8ec81f',
        roughness: 0.78,
        envMapIntensity: 0.28,
      }),
    );
    const hoodInnerMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#6ca112',
        roughness: 0.85,
        envMapIntensity: 0.2,
      }),
    );
    const whiteEyeMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.45,
        envMapIntensity: 0.35,
      }),
    );
    const blackPupilMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#111116',
        roughness: 0.35,
      }),
    );
    const strapBlueMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#2563b8',
        roughness: 0.7,
      }),
    );
    const strapStripeMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#93c5fd',
        roughness: 0.7,
      }),
    );

    const hoodShellGeo = trackGeo(rig, buildAlienHoodShellGeometry());
    const hoodShell = new THREE.Mesh(hoodShellGeo, [hoodGreenMat, hoodInnerMat]);
    hoodGroup.add(hoodShell);

    // Top antenna stalk + green ball
    const stalkGeo = trackGeo(rig, new THREE.CylinderGeometry(0.024, 0.028, 0.16, 10));
    const stalk = new THREE.Mesh(stalkGeo, hoodGreenMat);
    stalk.position.set(0, 0.54, 0.02);
    const ballGeo = trackGeo(rig, new THREE.SphereGeometry(0.072, 14, 10));
    const ball = new THREE.Mesh(ballGeo, hoodGreenMat);
    ball.position.set(0, 0.64, 0.02);
    hoodGroup.add(stalk, ball);

    // 3 big Alien hood eyes across the front brow
    const eyeSpecs = [
      { x: -0.175, y: 0.26, z: 0.435, r: 0.088, ry: -0.32 },
      { x: 0, y: 0.295, z: 0.468, r: 0.104, ry: 0 },
      { x: 0.175, y: 0.26, z: 0.435, r: 0.088, ry: 0.32 },
    ];
    for (const sp of eyeSpecs) {
      const eGroup = new THREE.Group();
      eGroup.position.set(sp.x, sp.y, sp.z);
      eGroup.rotation.y = sp.ry;
      eGroup.rotation.x = -0.34;
      const scleraGeo = trackGeo(rig, new THREE.CylinderGeometry(sp.r, sp.r, 0.04, 16));
      scleraGeo.rotateX(Math.PI * 0.5);
      const sclera = new THREE.Mesh(scleraGeo, whiteEyeMat);
      const pupilGeo = trackGeo(
        rig,
        new THREE.CylinderGeometry(sp.r * 0.42, sp.r * 0.42, 0.046, 14),
      );
      pupilGeo.rotateX(Math.PI * 0.5);
      const pupil = new THREE.Mesh(pupilGeo, blackPupilMat);
      pupil.position.z = 0.006;
      eGroup.add(sclera, pupil);
      hoodGroup.add(eGroup);
    }

    // 2 pointed side alien ears + dangling earflap cords with spiky green puff balls
    const earGeo = trackGeo(rig, new THREE.ConeGeometry(0.11, 0.24, 6));
    const cordGeo = trackGeo(rig, new THREE.CylinderGeometry(0.022, 0.022, 0.26, 8));
    const ringGeo = trackGeo(rig, new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8));
    const puffGeo = trackGeo(rig, new THREE.DodecahedronGeometry(0.085, 0));

    for (const side of [-1, 1] as const) {
      const ear = new THREE.Mesh(earGeo, hoodGreenMat);
      ear.position.set(side * 0.57, 0.14, 0.02);
      ear.rotation.z = side * -1.05;
      ear.rotation.y = side * -0.15;
      hoodGroup.add(ear);

      const cordGroup = new THREE.Group();
      cordGroup.position.set(side * 0.44, -0.34, 0.12);
      cordGroup.rotation.z = side * 0.16;

      const cord = new THREE.Mesh(cordGeo, strapBlueMat);
      cord.position.y = -0.12;
      cordGroup.add(cord);

      for (const ry of [-0.06, -0.14]) {
        const stripe = new THREE.Mesh(ringGeo, strapStripeMat);
        stripe.position.y = ry;
        cordGroup.add(stripe);
      }

      const puff = new THREE.Mesh(puffGeo, hoodGreenMat);
      puff.position.y = -0.27;
      cordGroup.add(puff);

      hoodGroup.add(cordGroup);
    }

    accGroup.add(hoodGroup);
  }

  if (config.accessories.includes('miku-headset')) {
    const headsetGroup = new THREE.Group();
    const plateBlackMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#15171e',
        roughness: 0.35,
        metalness: 0.15,
      }),
    );
    const neonPinkMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#ec4899',
        roughness: 0.3,
        emissive: '#be185d',
        emissiveIntensity: 0.25,
      }),
    );

    const plateShape = new THREE.Shape();
    plateShape.moveTo(-0.055, -0.16);
    plateShape.lineTo(0.065, -0.16);
    plateShape.lineTo(0.04, 0.22);
    plateShape.lineTo(-0.032, 0.22);
    plateShape.closePath();

    const plateGeo = trackGeo(
      rig,
      new THREE.ExtrudeGeometry(plateShape, {
        depth: 0.038,
        bevelEnabled: false,
      }),
    );
    plateGeo.translate(0, 0, -0.019);

    const trimGeo = trackGeo(rig, new THREE.BoxGeometry(0.026, 0.32, 0.046));
    const cupGeo = trackGeo(rig, new THREE.CylinderGeometry(0.09, 0.09, 0.052, 12));
    cupGeo.rotateZ(Math.PI * 0.5);
    const cupRingGeo = trackGeo(rig, new THREE.CylinderGeometry(0.066, 0.066, 0.058, 12));
    cupRingGeo.rotateZ(Math.PI * 0.5);

    for (const side of [-1, 1] as const) {
      const clip = new THREE.Group();
      clip.position.set(side * 0.47, 0.27, 0.0);
      clip.rotation.z = side * -0.26;
      clip.rotation.y = Math.PI * 0.5 - side * 0.22;
      const plate = new THREE.Mesh(plateGeo, plateBlackMat);
      const trim = new THREE.Mesh(trimGeo, neonPinkMat);
      trim.position.set(0, 0.02, 0);
      clip.add(plate, trim);
      headsetGroup.add(clip);

      const earcup = new THREE.Group();
      earcup.position.set(side * 0.48, -0.05, 0.03);
      const cup = new THREE.Mesh(cupGeo, plateBlackMat);
      const ring = new THREE.Mesh(cupRingGeo, neonPinkMat);
      earcup.add(cup, ring);
      headsetGroup.add(earcup);
    }

    // Mic boom curving from viewer's left earcup toward mouth
    const micCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.48, -0.08, 0.05),
      new THREE.Vector3(-0.42, -0.17, 0.25),
      new THREE.Vector3(-0.24, -0.21, 0.37),
      new THREE.Vector3(-0.10, -0.21, 0.39),
    ]);
    const micGeo = trackGeo(rig, new THREE.TubeGeometry(micCurve, 12, 0.012, 6, false));
    const mic = new THREE.Mesh(micGeo, plateBlackMat);
    headsetGroup.add(mic);

    accGroup.add(headsetGroup);
  }

  if (config.accessories.includes('cat-ears')) {
    const earOuterGeo = trackGeo(rig, new THREE.ConeGeometry(0.13, 0.22, 4));
    const earInnerGeo = trackGeo(rig, new THREE.ConeGeometry(0.07, 0.14, 4));
    const innerMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#f472b6',
        roughness: 0.72,
      }),
    );
    for (const side of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(side * 0.31, 0.405, 0.04);
      ear.rotation.z = side * -0.45;
      ear.rotation.y = side * 0.25;
      const outer = new THREE.Mesh(earOuterGeo, hairMat);
      const inner = new THREE.Mesh(earInnerGeo, innerMat);
      inner.position.set(0, -0.01, 0.045);
      ear.add(outer, inner);
      accGroup.add(ear);
    }
  }

  if (config.accessories.includes('mini-beret')) {
    const beretMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: config.topAccentColor || '#e11d48',
        roughness: 0.8,
      }),
    );
    const beretGeo = trackGeo(
      rig,
      new THREE.CylinderGeometry(0.24, 0.18, 0.09, 14),
    );
    const beret = new THREE.Mesh(beretGeo, beretMat);
    beret.position.set(0.18, 0.42, 0.04);
    beret.rotation.z = -0.35;
    accGroup.add(beret);

    const pipGeo = trackGeo(
      rig,
      new THREE.CylinderGeometry(0.02, 0.02, 0.05, 8),
    );
    const pip = new THREE.Mesh(pipGeo, beretMat);
    pip.position.set(0.21, 0.48, 0.04);
    pip.rotation.z = -0.35;
    accGroup.add(pip);
  }

  if (config.accessories.includes('shinobi-headband')) {
    const hbGroup = new THREE.Group();
    hbGroup.position.set(0, 0.116, 0);
    hbGroup.rotation.x = -0.04;

    const clothMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#1b1d24',
        roughness: 0.78,
        envMapIntensity: 0.25,
        side: THREE.DoubleSide,
      }),
    );

    const plateTex = trackTex(rig, createHeadbandPlateTexture(maxAnisotropy));
    const plateMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        map: plateTex,
        roughness: 0.28,
        metalness: 0.55,
        envMapIntensity: 0.65,
        side: THREE.DoubleSide,
      }),
    );

    const bezelMat = trackMat(
      rig,
      new THREE.MeshStandardMaterial({
        color: '#475569',
        roughness: 0.35,
        metalness: 0.5,
        side: THREE.DoubleSide,
      }),
    );

    // Cloth band sitting cleanly outside forehead hair shell (zero sunken clipping!)
    const bandGeo = trackGeo(
      rig,
      new THREE.CylinderGeometry(0.534, 0.526, 0.098, 36, 1, true),
    );
    bandGeo.scale(1.02, 1, 0.925);
    const band = new THREE.Mesh(bandGeo, clothMat);
    hbGroup.add(band);

    // Solid metallic plate + dark bezel resting proudly on front of cloth band
    const bezelGeo = trackGeo(
      rig,
      new THREE.CylinderGeometry(0.542, 0.536, 0.096, 16, 1, true, -0.37, 0.74),
    );
    bezelGeo.scale(1.02, 1, 0.935);
    const bezel = new THREE.Mesh(bezelGeo, bezelMat);
    hbGroup.add(bezel);

    const plateGeo = trackGeo(
      rig,
      new THREE.CylinderGeometry(0.547, 0.542, 0.086, 16, 1, true, -0.34, 0.68),
    );
    plateGeo.scale(1.02, 1, 0.942);
    const plate = new THREE.Mesh(plateGeo, plateMat);
    hbGroup.add(plate);

    // Two neat trailing cloth ribbons tied at back
    const tieGeo = trackGeo(rig, new THREE.BoxGeometry(0.052, 0.18, 0.016));
    for (const side of [-1, 1]) {
      const tie = new THREE.Mesh(tieGeo, clothMat);
      tie.position.set(side * 0.06, -0.06, -0.52);
      tie.rotation.z = side * 0.42;
      tie.rotation.x = 0.28;
      hbGroup.add(tie);
    }

    accGroup.add(hbGroup);
  }

  tagCategory(accGroup, 'accessories');

  return rig;
}

export function animateCharacterRig(
  rig: CharacterRig,
  pose: PoseId,
  elapsed: number,
  isWalkingManual: boolean,
) {
  const effectivePose: PoseId = isWalkingManual ? 'walk' : pose;

  if (effectivePose === 'a-pose') {
    rig.bodyGroup.position.y = 0;
    rig.bodyGroup.rotation.set(0, 0, 0);
    rig.headGroup.rotation.set(0, 0, 0);
    rig.leftArmPivot.rotation.set(0, 0, -0.46);
    rig.rightArmPivot.rotation.set(0, 0, 0.46);
    rig.leftLegPivot.rotation.set(0, 0, -0.045);
    rig.rightLegPivot.rotation.set(0, 0, 0.045);
    rig.backHairPivot.rotation.set(0, 0, 0);
    return;
  }

  if (effectivePose === 'idle') {
    const bob = Math.abs(Math.sin(elapsed * 2.4)) * 0.024;
    rig.bodyGroup.position.y = bob;
    rig.bodyGroup.rotation.z = Math.sin(elapsed * 1.2) * 0.018;
    rig.headGroup.rotation.z = Math.sin(elapsed * 1.2 - 0.5) * 0.035;
    rig.headGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.06;
    rig.leftArmPivot.rotation.set(
      Math.sin(elapsed * 2.4) * 0.05,
      0,
      -0.46 - Math.sin(elapsed * 2.4) * 0.03,
    );
    rig.rightArmPivot.rotation.set(
      -Math.sin(elapsed * 2.4) * 0.05,
      0,
      0.46 + Math.sin(elapsed * 2.4) * 0.03,
    );
    rig.leftLegPivot.rotation.set(0, 0, -0.045);
    rig.rightLegPivot.rotation.set(0, 0, 0.045);
    rig.backHairPivot.rotation.x = Math.sin(elapsed * 2.4 - 0.6) * 0.02;
    return;
  }

  if (effectivePose === 'walk') {
    const speed = isWalkingManual ? 8.5 : 5.4;
    const s = Math.sin(elapsed * speed);
    rig.bodyGroup.position.y = Math.abs(s) * 0.055;
    rig.bodyGroup.rotation.z = s * 0.035;
    rig.headGroup.rotation.z = -s * 0.04;
    rig.headGroup.rotation.y = Math.sin(elapsed * speed * 0.5) * 0.06;
    rig.leftArmPivot.rotation.set(s * 0.55, 0, -0.44);
    rig.rightArmPivot.rotation.set(-s * 0.55, 0, 0.44);
    rig.leftLegPivot.rotation.set(-s * 0.5, 0, -0.04);
    rig.rightLegPivot.rotation.set(s * 0.5, 0, 0.04);
    rig.backHairPivot.rotation.x = 0.03 + Math.abs(s) * 0.04;
    return;
  }

  if (effectivePose === 'wave') {
    rig.bodyGroup.position.y = Math.abs(Math.sin(elapsed * 2.6)) * 0.025;
    rig.bodyGroup.rotation.z = -0.05;
    rig.headGroup.rotation.z = 0.08;
    rig.headGroup.rotation.y = Math.sin(elapsed * 1.5) * 0.08;
    rig.leftArmPivot.rotation.set(0.1, 0, -0.46);
    rig.rightArmPivot.rotation.set(
      0.15,
      0,
      2.35 + Math.sin(elapsed * 7.5) * 0.28,
    );
    rig.leftLegPivot.rotation.set(0, 0, -0.05);
    rig.rightLegPivot.rotation.set(0, 0, 0.05);
    rig.backHairPivot.rotation.x = 0.015;
    return;
  }

  // Dance
  const t = elapsed * 5.2;
  rig.bodyGroup.position.y = Math.abs(Math.sin(t)) * 0.09;
  rig.bodyGroup.rotation.z = Math.sin(t * 0.5) * 0.1;
  rig.headGroup.rotation.z = -Math.sin(t * 0.5) * 0.12;
  rig.headGroup.rotation.y = Math.sin(t * 0.5) * 0.16;
  rig.leftArmPivot.rotation.set(
    Math.cos(t) * 0.5,
    0,
    -0.55 - Math.abs(Math.sin(t * 0.5)) * 0.9,
  );
  rig.rightArmPivot.rotation.set(
    -Math.cos(t) * 0.5,
    0,
    0.55 + Math.abs(Math.cos(t * 0.5)) * 0.9,
  );
  rig.leftLegPivot.rotation.set(Math.sin(t * 0.5) * 0.28, 0, -0.08);
  rig.rightLegPivot.rotation.set(-Math.sin(t * 0.5) * 0.28, 0, 0.08);
  rig.backHairPivot.rotation.x = 0.03 + Math.abs(Math.sin(t)) * 0.05;
}

export function disposeCharacterRig(rig: CharacterRig) {
  for (const g of rig.disposables.geometries) g.dispose();
  for (const m of rig.disposables.materials) m.dispose();
  for (const t of rig.disposables.textures) t.dispose();
}
