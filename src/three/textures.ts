import * as THREE from 'three';
import type {
  BlushStyleId,
  BottomStyleId,
  BrowStyleId,
  EyeStyleId,
  InteriorFloorId,
  InteriorWallId,
  MouthStyleId,
  StageThemeId,
  TopStyleId,
} from '../types/character';

export interface FaceTextureParams {
  skinColor: string;
  eyeStyle: EyeStyleId;
  mouthStyle: MouthStyleId;
  browStyle: BrowStyleId;
  blushStyle: BlushStyleId;
}

export interface OutfitTextureParams {
  topStyle: TopStyleId;
  topColor: string;
  topAccentColor: string;
}

function configureColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function drawHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.65);
  ctx.bezierCurveTo(
    cx - size * 1.15,
    cy - size * 0.1,
    cx - size * 0.55,
    cy - size * 1.0,
    cx,
    cy - size * 0.3,
  );
  ctx.bezierCurveTo(
    cx + size * 0.55,
    cy - size * 1.0,
    cx + size * 1.15,
    cy - size * 0.1,
    cx,
    cy + size * 0.65,
  );
  ctx.closePath();
}

export function createFaceTexture(
  params: FaceTextureParams,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = params.skinColor;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const eyeY = h * 0.51;
  const eyeSpread = 76;

  // Soft center nose/cheek airbrush blush
  if (params.blushStyle !== 'none') {
    const noseGrad = ctx.createRadialGradient(
      cx,
      eyeY + 8,
      2,
      cx,
      eyeY + 8,
      44,
    );
    noseGrad.addColorStop(0, 'rgba(225, 130, 130, 0.28)');
    noseGrad.addColorStop(1, 'rgba(225, 130, 130, 0)');
    ctx.fillStyle = noseGrad;
    ctx.beginPath();
    ctx.arc(cx, eyeY + 8, 44, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cheek blush
  const cheekY = eyeY + 42;
  const cheekSpread = 112;
  if (params.blushStyle === 'swirl') {
    for (const dir of [-1, 1]) {
      const bx = cx + dir * cheekSpread;
      const by = cheekY;

      const softBg = ctx.createRadialGradient(bx, by, 2, bx, by, 26);
      softBg.addColorStop(0, 'rgba(244, 143, 163, 0.3)');
      softBg.addColorStop(1, 'rgba(244, 143, 163, 0)');
      ctx.fillStyle = softBg;
      ctx.beginPath();
      ctx.arc(bx, by, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(232, 128, 148, 0.72)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const turns = 2.6;
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * turns * Math.PI * 2;
        const r = (i / steps) * 20;
        const px = bx + Math.cos(t * dir) * r;
        const py = by + Math.sin(t * dir) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (params.blushStyle === 'rosy' || params.blushStyle === 'freckles') {
    for (const dir of [-1, 1]) {
      const bx = cx + dir * cheekSpread;
      const by = cheekY;
      const grad = ctx.createRadialGradient(bx, by, 3, bx, by, 32);
      grad.addColorStop(0, 'rgba(244, 114, 140, 0.45)');
      grad.addColorStop(1, 'rgba(244, 114, 140, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(bx, by, 34, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      if (params.blushStyle === 'freckles') {
        ctx.fillStyle = 'rgba(180, 95, 78, 0.55)';
        const dots = [
          [-12, -3],
          [0, -6],
          [11, -2],
          [-6, 5],
          [7, 6],
        ];
        for (const [dx, dy] of dots) {
          ctx.beginPath();
          ctx.arc(bx + dx, by + dy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else if (params.blushStyle === 'whiskers') {
    for (const dir of [-1, 1]) {
      const bx = cx + dir * (cheekSpread - 4);
      const by = cheekY;
      const grad = ctx.createRadialGradient(bx, by, 3, bx, by, 34);
      grad.addColorStop(0, 'rgba(232, 118, 128, 0.44)');
      grad.addColorStop(1, 'rgba(232, 118, 128, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(bx, by, 35, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3 crisp Naruto cheek whisker marks
      ctx.strokeStyle = 'rgba(42, 30, 26, 0.78)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (const [wy, tilt] of [
        [-10, -2.5],
        [0, 0],
        [10, 2.5],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(bx - 16, by + wy - tilt * dir * 0.4);
        ctx.quadraticCurveTo(bx, by + wy - 1.5, bx + 16, by + wy + tilt * dir * 0.4);
        ctx.stroke();
      }
    }
  }

  // Eyebrows (drawn cleanly above the eyes)
  if (params.browStyle !== 'none') {
    ctx.save();
    ctx.strokeStyle = '#1b181c';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    const browY = eyeY - 46;
    for (const dir of [-1, 1]) {
      const bx = cx + dir * eyeSpread;
      ctx.beginPath();
      if (params.browStyle === 'soft') {
        ctx.moveTo(bx - 20, browY + 2);
        ctx.quadraticCurveTo(bx, browY - 5, bx + 20, browY + 2);
      } else if (params.browStyle === 'arched') {
        const lift = dir === 1 ? -8 : 0;
        ctx.moveTo(bx - 19, browY + 3 + lift);
        ctx.quadraticCurveTo(bx, browY - 9 + lift, bx + 19, browY + 2 + lift);
      } else if (params.browStyle === 'angry') {
        ctx.moveTo(bx - dir * 18, browY - 5);
        ctx.lineTo(bx + dir * 18, browY + 8);
      } else if (params.browStyle === 'worried') {
        ctx.moveTo(bx - dir * 18, browY + 8);
        ctx.quadraticCurveTo(bx, browY + 2, bx + dir * 18, browY - 6);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Eyes
  const drawEye = (ex: number, ey: number, isRightViewer: boolean) => {
    ctx.save();
    const side = isRightViewer ? 1 : -1;

    if (params.eyeStyle === 'apple-lash') {
      const rx = 27;
      const ry = 34;

      // Soft blush-tinted sclera (matching Apple Girl reference)
      ctx.fillStyle = '#f6e4e8';
      ctx.beginPath();
      ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Right half filled jet black inside the oval
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#0c0c10';
      ctx.fillRect(ex - 1, ey - ry - 4, rx + 6, ry * 2 + 8);
      ctx.restore();

      // Crisp black outline
      ctx.strokeStyle = '#0c0c10';
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Upper outer curled lashes
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex + side * (rx - 4), ey - 18);
      ctx.quadraticCurveTo(
        ex + side * (rx + 10),
        ey - 27,
        ex + side * (rx + 7),
        ey - 35,
      );
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(ex + side * (rx - 10), ey - 26);
      ctx.quadraticCurveTo(
        ex + side * (rx - 1),
        ey - 35,
        ex + side * (rx - 3),
        ey - 41,
      );
      ctx.stroke();

      // Hugging upward-cupped lower lash arc (follows bottom curve of eye tightly!)
      const arcCenterY = ey + 7;
      const arcRadius = 33;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(ex, arcCenterY, arcRadius, Math.PI * 0.24, Math.PI * 0.76);
      ctx.stroke();

      // 3 crisp downward eyelashes radiating from the hugged arc
      const lashAngles = [Math.PI * 0.34, Math.PI * 0.5, Math.PI * 0.66];
      for (const a of lashAngles) {
        const sx = ex + Math.cos(a) * arcRadius;
        const sy = arcCenterY + Math.sin(a) * arcRadius;
        const tx = ex + Math.cos(a) * (arcRadius + 9);
        const ty = arcCenterY + Math.sin(a) * (arcRadius + 9);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
    } else if (params.eyeStyle === 'button-lash') {
      const rx = 23;
      const ry = 28;
      ctx.fillStyle = '#111116';
      ctx.beginPath();
      ctx.ellipse(ex, ey + 2, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Two crisp curved upper-outer eyelashes (matching Alien, WiiGirl & Miku!)
      ctx.strokeStyle = '#111116';
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex + side * (rx - 4), ey - 18);
      ctx.quadraticCurveTo(
        ex + side * (rx + 9),
        ey - 25,
        ex + side * (rx + 7),
        ey - 34,
      );
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(ex + side * (rx - 10), ey - 24);
      ctx.quadraticCurveTo(
        ex + side * (rx - 2),
        ey - 33,
        ex + side * (rx - 4),
        ey - 40,
      );
      ctx.stroke();
    } else if (params.eyeStyle === 'button-oval') {
      ctx.fillStyle = '#111116';
      ctx.beginPath();
      ctx.ellipse(ex, ey + 2, 23, 29, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (params.eyeStyle === 'oreo-boy-eyes') {
      const rx = 28;
      const ry = 35;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#0d0d12';
      ctx.beginPath();
      ctx.moveTo(ex - rx - 4, ey - 14);
      ctx.quadraticCurveTo(ex - 12, ey + 6, ex, ey - 8);
      ctx.quadraticCurveTo(ex + 12, ey + 6, ex + rx + 4, ey - 14);
      ctx.lineTo(ex + rx + 4, ey + ry + 6);
      ctx.lineTo(ex - rx - 4, ey + ry + 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#0d0d12';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (params.eyeStyle === 'oreo-girl-eyes') {
      const rx = 26;
      const ry = 31;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#0d0d12';
      ctx.fillRect(ex - rx - 4, ey - 6, rx * 2 + 8, ry + 10);
      ctx.restore();

      ctx.strokeStyle = '#0d0d12';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex + side * rx, ey - 6);
      ctx.lineTo(ex + side * (rx + 9), ey - 11);
      ctx.stroke();
    } else if (params.eyeStyle === 'starry-sparkle') {
      ctx.fillStyle = '#12121a';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 25, 31, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 8, ey - 11, 6.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      const sx = ex + 4;
      const sy = ey + 7;
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? 11 : 4;
        const px = sx + Math.cos(ang) * rad;
        const py = sy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else if (params.eyeStyle === 'happy-arc') {
      ctx.strokeStyle = '#121218';
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey + 10, 23, Math.PI * 1.16, Math.PI * 1.84);
      ctx.stroke();
    } else if (params.eyeStyle === 'wink-cute') {
      if (isRightViewer) {
        ctx.strokeStyle = '#121218';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, ey + 10, 23, Math.PI * 1.16, Math.PI * 1.84);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#121218';
        ctx.beginPath();
        ctx.ellipse(ex, ey + 1, 24, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 6, ey - 9, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (params.eyeStyle === 'sleepy-chill') {
      const rx = 25;
      const ry = 29;
      ctx.fillStyle = '#f8f5f2';
      ctx.beginPath();
      ctx.ellipse(ex, ey + 2, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, ey + 2, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#18181f';
      ctx.beginPath();
      ctx.arc(ex, ey + 7, 15, 0, Math.PI * 2);
      ctx.fill();
      // Heavy relaxed upper eyelid
      ctx.fillStyle = params.skinColor;
      ctx.fillRect(ex - rx - 4, ey - ry - 4, rx * 2 + 8, ry + 2);
      ctx.restore();

      ctx.strokeStyle = '#141418';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(ex - rx - 2, ey + 3);
      ctx.lineTo(ex + rx + 2, ey + 3);
      ctx.stroke();
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(ex, ey + 2, rx, 0, Math.PI);
      ctx.stroke();
    } else if (params.eyeStyle === 'dizzy-spiral') {
      ctx.strokeStyle = '#141418';
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const t = (i / 72) * 3.1 * Math.PI * 2;
        const r = (i / 72) * 24;
        const px = ex + Math.cos(t * side) * r;
        const py = ey + Math.sin(t * side) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (params.eyeStyle === 'heart-eyes') {
      ctx.fillStyle = '#e11d48';
      drawHeart(ctx, ex, ey + 2, 26);
      ctx.fill();
      ctx.strokeStyle = '#141418';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 8, ey - 8, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (params.eyeStyle === 'anime-round') {
      // Big soulful round anime chibi eye matching reference (bright center-top highlight + crisp lower lashes)
      const rx = 29;
      const ry = 33;

      ctx.fillStyle = '#141318';
      ctx.beginPath();
      ctx.ellipse(ex, ey + 2, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle warm dark rim softening
      ctx.strokeStyle = '#09090c';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Crisp bright white central catchlight (exact chibi anime-boy look)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 1, ey - 1, 9.6, 0, Math.PI * 2);
      ctx.fill();

      // Tiny upper outer sparkle dot
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(ex + side * 12, ey - 14, 3.3, 0, Math.PI * 2);
      ctx.fill();

      // Upper outer flick lash
      ctx.strokeStyle = '#141318';
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex + side * (rx - 3), ey - 14);
      ctx.quadraticCurveTo(
        ex + side * (rx + 9),
        ey - 21,
        ex + side * (rx + 7),
        ey - 28,
      );
      ctx.stroke();

      // 3 crisp radiating lower lashes hugging the bottom edge
      const arcCy = ey + 4;
      const arcR = 33;
      ctx.lineWidth = 3.0;
      for (const a of [Math.PI * 0.34, Math.PI * 0.5, Math.PI * 0.66]) {
        const sx = ex + Math.cos(a) * arcR;
        const sy = arcCy + Math.sin(a) * arcR;
        const tx = ex + Math.cos(a) * (arcR + 8.5);
        const ty = arcCy + Math.sin(a) * (arcR + 8.5);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  drawEye(cx - eyeSpread, eyeY, false);
  drawEye(cx + eyeSpread, eyeY, true);

  // Mouths
  const mouthY = eyeY + 54;
  ctx.save();
  ctx.strokeStyle = '#141418';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (params.mouthStyle === 'happy-v') {
    ctx.fillStyle = '#df4b40';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - 14, mouthY - 5);
    ctx.lineTo(cx + 14, mouthY - 5);
    ctx.lineTo(cx, mouthY + 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (params.mouthStyle === 'pout-caret') {
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(cx - 14, mouthY + 7);
    ctx.lineTo(cx, mouthY - 4);
    ctx.lineTo(cx + 14, mouthY + 7);
    ctx.stroke();
  } else if (params.mouthStyle === 'cat-w') {
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(cx - 20, mouthY);
    ctx.quadraticCurveTo(cx - 10, mouthY + 12, cx, mouthY);
    ctx.quadraticCurveTo(cx + 10, mouthY + 12, cx + 20, mouthY);
    ctx.stroke();
  } else if (params.mouthStyle === 'sweet-smile') {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, mouthY - 4, 13, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  } else if (params.mouthStyle === 'big-grin') {
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(cx - 20, mouthY - 5);
    ctx.lineTo(cx + 20, mouthY - 5);
    ctx.quadraticCurveTo(cx + 18, mouthY + 17, cx, mouthY + 17);
    ctx.quadraticCurveTo(cx - 18, mouthY + 17, cx - 20, mouthY - 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (params.mouthStyle === 'tongue-blep') {
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(cx - 16, mouthY - 2);
    ctx.quadraticCurveTo(cx, mouthY + 8, cx + 16, mouthY - 2);
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx + 4, mouthY + 7, 9, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (params.mouthStyle === 'o-surprised') {
    ctx.fillStyle = '#e05248';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + 4, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (params.mouthStyle === 'smirk-cool') {
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(cx - 13, mouthY + 4);
    ctx.quadraticCurveTo(cx + 3, mouthY + 6, cx + 17, mouthY - 4);
    ctx.stroke();
  } else if (params.mouthStyle === 'wavy-nervous') {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 18, mouthY + 3);
    ctx.quadraticCurveTo(cx - 9, mouthY - 4, cx, mouthY + 3);
    ctx.quadraticCurveTo(cx + 9, mouthY + 10, cx + 18, mouthY + 3);
    ctx.stroke();
  } else if (params.mouthStyle === 'anime-grin') {
    // Confident bright anime hero grin
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(cx - 21, mouthY - 2);
    ctx.quadraticCurveTo(cx, mouthY + 3, cx + 21, mouthY - 3);
    ctx.quadraticCurveTo(cx + 16, mouthY + 15, cx, mouthY + 15);
    ctx.quadraticCurveTo(cx - 16, mouthY + 15, cx - 21, mouthY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  return configureColorTexture(canvas, maxAnisotropy);
}

function addSoftFabricFolds(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  startY: number,
  foldCount: number,
  strength = 0.08,
) {
  for (let i = 0; i < foldCount; i++) {
    const x = (i / foldCount) * w;
    const fw = w / foldCount;
    const grad = ctx.createLinearGradient(x, 0, x + fw, 0);
    grad.addColorStop(0, `rgba(255, 255, 255, ${strength * 0.65})`);
    grad.addColorStop(0.45, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.8, `rgba(0, 0, 0, ${strength})`);
    grad.addColorStop(1, `rgba(255, 255, 255, ${strength * 0.45})`);
    ctx.fillStyle = grad;
    ctx.fillRect(x, startY, fw, h - startY);
  }
}

export function createOutfitTexture(
  params: OutfitTextureParams,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const cx = w * 0.5;

  ctx.fillStyle = params.topColor;
  ctx.fillRect(0, 0, w, h);

  if (params.topStyle === 'strawberry-lace') {
    // Warm cream base with soft vertical fabric shading
    addSoftFabricFolds(ctx, w, h, 40, 12, 0.065);

    // Delicate scattered strawberry & blossom motifs
    for (let i = 0; i < 165; i++) {
      const rx = (i * 197 + 31) % w;
      const ry = 46 + ((i * 113 + 17) % (h - 60));
      ctx.fillStyle =
        i % 3 === 0 ? params.topAccentColor : 'rgba(205, 48, 48, 0.72)';
      ctx.beginPath();
      ctx.ellipse(rx, ry, 4.5 + (i % 2), 6.5, (i % 5) * 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Tiny berry seed dot & leaf cap
      ctx.fillStyle = 'rgba(255, 240, 225, 0.75)';
      ctx.fillRect(rx - 1, ry, 2, 2);
      ctx.fillStyle = '#4d7c0f';
      ctx.fillRect(rx - 2, ry - 7, 4, 3);
    }

    // Sweetheart curved bodice lace trim at top (softly contoured, not a harsh straight stripe!)
    ctx.fillStyle = params.topAccentColor;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, 42);
    ctx.quadraticCurveTo(cx + 120, 62, cx, 36);
    ctx.quadraticCurveTo(cx - 120, 62, 0, 42);
    ctx.closePath();
    ctx.fill();

    // Soft lace scallops below sweetheart line
    for (let x = 0; x < w; x += 24) {
      const wave =
        x > cx - 140 && x < cx + 140
          ? 42 + Math.sin(((x - (cx - 140)) / 280) * Math.PI) * 14
          : 42;
      ctx.beginPath();
      ctx.arc(x + 12, wave, 12, 0, Math.PI);
      ctx.fill();
    }

    // Soft shadow under bodice & waist ribbon sash
    const waistShadow = ctx.createLinearGradient(0, 175, 0, 232);
    waistShadow.addColorStop(0, 'rgba(0,0,0,0)');
    waistShadow.addColorStop(0.5, 'rgba(0,0,0,0.08)');
    waistShadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = waistShadow;
    ctx.fillRect(0, 175, w, 58);

    // Curved gathered ribbon sash
    ctx.fillStyle = params.topAccentColor;
    ctx.beginPath();
    ctx.moveTo(0, 182);
    ctx.quadraticCurveTo(cx, 198, w, 182);
    ctx.lineTo(w, 204);
    ctx.quadraticCurveTo(cx, 220, 0, 204);
    ctx.closePath();
    ctx.fill();

    // Soft center bow & hanging ribbons
    ctx.fillStyle = params.topAccentColor;
    ctx.beginPath();
    ctx.moveTo(cx, 200);
    ctx.quadraticCurveTo(cx - 34, 174, cx - 32, 202);
    ctx.quadraticCurveTo(cx - 30, 222, cx, 204);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, 200);
    ctx.quadraticCurveTo(cx + 34, 174, cx + 32, 202);
    ctx.quadraticCurveTo(cx + 30, 222, cx, 204);
    ctx.closePath();
    ctx.fill();

    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = params.topAccentColor;
    ctx.beginPath();
    ctx.moveTo(cx - 4, 204);
    ctx.quadraticCurveTo(cx - 16, 238, cx - 22, 274);
    ctx.moveTo(cx + 4, 204);
    ctx.quadraticCurveTo(cx + 16, 238, cx + 22, 274);
    ctx.stroke();

    // Subtle vertical lace ruffle lines
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2.5;
    for (let x = 24; x < w; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, 56);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  } else if (params.topStyle === 'plaid-dress') {
    ctx.fillStyle = params.topColor;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = params.topAccentColor;
    ctx.globalAlpha = 0.34;
    for (let x = 0; x < w; x += 64) {
      ctx.fillRect(x, 0, 14, h);
      ctx.fillRect(x + 28, 0, 5, h);
    }
    for (let y = 0; y < h; y += 64) {
      ctx.fillRect(0, y, w, 14);
      ctx.fillRect(0, y + 28, w, 5);
    }

    ctx.fillStyle = '#1f1410';
    ctx.globalAlpha = 0.42;
    for (let x = 44; x < w; x += 64) {
      ctx.fillRect(x, 0, 6, h);
    }
    for (let y = 44; y < h; y += 64) {
      ctx.fillRect(0, y, w, 6);
    }
    ctx.globalAlpha = 1;

    // Soft skirt folds from waist downward
    addSoftFabricFolds(ctx, w, h, 200, 10, 0.12);

    // Rounded Peter-Pan collar V-trim
    ctx.fillStyle = 'rgba(255, 248, 240, 0.22)';
    ctx.beginPath();
    ctx.moveTo(cx - 82, 0);
    ctx.quadraticCurveTo(cx - 50, 74, cx, 78);
    ctx.quadraticCurveTo(cx + 50, 74, cx + 82, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#1c120e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 82, 0);
    ctx.quadraticCurveTo(cx - 46, 70, cx, 76);
    ctx.quadraticCurveTo(cx + 46, 70, cx + 82, 0);
    ctx.stroke();

    // Subtle front button dots
    ctx.fillStyle = '#241712';
    for (const by of [118, 160, 202]) {
      ctx.beginPath();
      ctx.arc(cx, by, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (params.topStyle === 'oreo-tee') {
    ctx.fillStyle = params.topColor;
    ctx.fillRect(0, 0, w, h);

    // Soft cotton drape shading
    addSoftFabricFolds(ctx, w, h, 160, 8, 0.08);
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, 'rgba(255,255,255,0.07)');
    shade.addColorStop(0.7, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);

    // Ribbed crew neck trim
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(cx, 0, 120, 42, 0, 0, Math.PI);
    ctx.stroke();

    // Tilted "OREO" wordmark
    ctx.save();
    ctx.translate(cx, 126);
    ctx.rotate(-0.18);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 72px "Plus Jakarta Sans", sans-serif';
    ctx.lineWidth = 14;
    ctx.strokeStyle = params.topAccentColor;
    ctx.strokeText('OREO', 0, 0);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#0c2d7a';
    ctx.strokeText('OREO', 0, 0);
    ctx.fillStyle = '#1e5be6';
    ctx.fillText('OREO', 0, 0);
    ctx.restore();

    // Chocolate cookie graphic
    ctx.save();
    ctx.translate(cx + 10, 306);
    ctx.rotate(0.24);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.ellipse(-6, 0, 50, 82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3f1ed';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 48, 79, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#25211e';
    ctx.beginPath();
    ctx.ellipse(4, 0, 48, 79, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3c3631';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(4, 0, 35, 60, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#48413c';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OREO', 4, 0);
    ctx.restore();
  } else if (params.topStyle === 'varsity-tee') {
    ctx.fillStyle = params.topColor;
    ctx.fillRect(0, 0, w, h);
    addSoftFabricFolds(ctx, w, h, 140, 8, 0.09);

    ctx.fillStyle = params.topAccentColor;
    ctx.fillRect(0, 140, w, 58);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(0, 130, w, 10);
    ctx.fillRect(0, 198, w, 10);

    ctx.fillStyle = params.topColor;
    ctx.font = '900 105px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('07', cx, 300);
    ctx.strokeStyle = params.topAccentColor;
    ctx.lineWidth = 6;
    ctx.strokeText('07', cx, 300);
  } else if (params.topStyle === 'oversized-hoodie') {
    ctx.fillStyle = params.topColor;
    ctx.fillRect(0, 0, w, h);
    addSoftFabricFolds(ctx, w, h, 120, 9, 0.09);

    ctx.strokeStyle = params.topAccentColor;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 32, 0);
    ctx.quadraticCurveTo(cx - 36, 76, cx - 34, 150);
    ctx.moveTo(cx + 32, 0);
    ctx.quadraticCurveTo(cx + 36, 76, cx + 34, 150);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.roundRect(cx - 110, 290, 220, 145, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = params.topAccentColor;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 34 : 13;
      const px = cx + Math.cos(a) * r;
      const py = 185 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (params.topStyle === 'alien-overall') {
    // Lime-green & white horizontal striped tee under blue denim overall dress
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);

    // Striped tee across upper chest/back
    ctx.fillStyle = params.topAccentColor || '#8ec81f';
    for (let y = 0; y < 220; y += 26) {
      ctx.fillRect(0, y, w, 13);
    }

    // Blue denim overall skirt + curved bib
    const denimColor = params.topColor || '#2563b8';
    ctx.fillStyle = denimColor;
    // Lower skirt from waist down
    ctx.fillRect(0, 200, w, h - 200);
    // Front overall bib
    ctx.beginPath();
    ctx.roundRect(cx - 118, 72, 236, 150, 12);
    ctx.fill();

    // Soft denim folds & hem stitch
    addSoftFabricFolds(ctx, w, h, 200, 10, 0.11);

    // Overall shoulder straps
    ctx.fillStyle = denimColor;
    ctx.fillRect(cx - 106, 0, 32, 90);
    ctx.fillRect(cx + 74, 0, 32, 90);

    // Subtle denim seam lines
    ctx.strokeStyle = 'rgba(219, 234, 254, 0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(cx - 112, 78, 224, 125);
    ctx.setLineDash([]);

    // Yellow star buttons on straps
    for (const sx of [cx - 90, cx + 90]) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? 18 : 8;
        const px = sx + Math.cos(a) * r;
        const py = 86 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Cute 3-eyed green Alien peeking out from front bib pocket
    const ay = 192;
    ctx.fillStyle = '#8ec81f';
    ctx.beginPath();
    ctx.ellipse(cx, ay, 58, 48, 0, Math.PI, 0);
    ctx.lineTo(cx + 58, ay + 16);
    ctx.lineTo(cx - 58, ay + 16);
    ctx.closePath();
    ctx.fill();
    // Alien antenna & ears
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#8ec81f';
    ctx.beginPath();
    ctx.moveTo(cx, ay - 46);
    ctx.lineTo(cx, ay - 66);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, ay - 68, 9, 0, Math.PI * 2);
    ctx.fill();
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 52, ay - 10);
      ctx.lineTo(cx + dir * 76, ay - 26);
      ctx.lineTo(cx + dir * 56, ay + 4);
      ctx.closePath();
      ctx.fill();
    }
    // 3 big Alien eyes
    for (const [ox, oy, er] of [
      [-26, ay - 16, 13],
      [0, ay - 22, 15],
      [26, ay - 16, 13],
    ] as const) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + ox, oy, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111115';
      ctx.beginPath();
      ctx.arc(cx + ox, oy, er * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dark blue front pocket pouch below alien
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(cx - 64, 200);
    ctx.lineTo(cx + 64, 200);
    ctx.quadraticCurveTo(cx + 58, 286, cx, 294);
    ctx.quadraticCurveTo(cx - 58, 286, cx - 64, 200);
    ctx.closePath();
    ctx.fill();

    // Small decorative pin patches on skirt
    ctx.fillStyle = '#9ad126';
    ctx.beginPath();
    ctx.arc(cx - 98, 360, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(cx + 96, 332, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (params.topStyle === 'wiigirl-uniform') {
    // Charcoal-navy vest dress with crimson front placket & crisp vertical pleats
    ctx.fillStyle = params.topColor || '#1f232e';
    ctx.fillRect(0, 0, w, h);
    addSoftFabricFolds(ctx, w, h, 180, 12, 0.14);

    const accent = params.topAccentColor || '#d92638';
    // Subtle lighter slate side seams & collar contour
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 4;
    for (const dx of [-110, -58, 58, 110]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, 18);
      ctx.lineTo(cx + dx * 1.15, h);
      ctx.stroke();
    }

    // Angled chest pocket details
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(cx - 86, 126, 42, 62);
    ctx.fillRect(cx + 44, 126, 42, 62);

    // Center crimson placket stripe
    ctx.fillStyle = accent;
    ctx.fillRect(cx - 12, 0, 24, h);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fillRect(cx - 12, 0, 3, h);
    ctx.fillRect(cx + 9, 0, 3, h);

    // Small button dashes down the red placket
    ctx.fillStyle = '#450a0a';
    for (let by = 52; by < h - 40; by += 56) {
      ctx.beginPath();
      ctx.arc(cx, by, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (params.topStyle === 'miku-uniform') {
    // Light silver-grey sleeveless vest with cyan collar, necktie & yellow badge
    ctx.fillStyle = params.topColor || '#dde2e7';
    ctx.fillRect(0, 0, w, h);
    addSoftFabricFolds(ctx, w, h, 140, 12, 0.12);

    const cyan = params.topAccentColor || '#4cd6e3';
    // Dark side shadow pleats near skirt hem
    ctx.fillStyle = '#1f232e';
    ctx.fillRect(0, h - 26, w, 26);

    // Subtle charcoal vertical side trim
    ctx.strokeStyle = 'rgba(31, 35, 46, 0.32)';
    ctx.lineWidth = 4;
    for (const dx of [-115, 115]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, 12);
      ctx.lineTo(cx + dx * 1.12, h - 26);
      ctx.stroke();
    }

    // Cyan collar lapels at neck
    ctx.fillStyle = cyan;
    ctx.beginPath();
    ctx.moveTo(cx - 88, 0);
    ctx.lineTo(cx, 84);
    ctx.lineTo(cx + 88, 0);
    ctx.lineTo(cx + 62, 0);
    ctx.lineTo(cx, 54);
    ctx.lineTo(cx - 62, 0);
    ctx.closePath();
    ctx.fill();

    // Long cyan necktie centered on chest
    ctx.fillStyle = cyan;
    ctx.beginPath();
    ctx.moveTo(cx - 14, 52);
    ctx.lineTo(cx + 14, 52);
    ctx.lineTo(cx + 18, 290);
    ctx.lineTo(cx, 326);
    ctx.lineTo(cx - 18, 290);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#155e75';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Small yellow chest badge on viewer's right (Miku's left chest)
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx + 46, 126, 20, 42);
    ctx.fillStyle = '#1f232e';
    ctx.fillRect(cx + 48, 240, 28, 10);
  } else if (params.topStyle === 'sailor-top') {
    ctx.fillStyle = params.topColor;
    ctx.fillRect(0, 0, w, h);
    addSoftFabricFolds(ctx, w, h, 140, 10, 0.07);

    ctx.fillStyle = params.topAccentColor;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, 120);
    ctx.lineTo(cx + 120, 120);
    ctx.lineTo(cx, 210);
    ctx.lineTo(cx - 120, 120);
    ctx.lineTo(0, 120);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, 96);
    ctx.lineTo(cx - 112, 96);
    ctx.lineTo(cx, 186);
    ctx.lineTo(cx + 112, 96);
    ctx.lineTo(w, 96);
    ctx.stroke();

    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(cx, 200);
    ctx.lineTo(cx - 38, 180);
    ctx.lineTo(cx - 32, 224);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, 200);
    ctx.lineTo(cx + 38, 180);
    ctx.lineTo(cx + 32, 224);
    ctx.closePath();
    ctx.fill();
  } else if (params.topStyle === 'naruto-jacket') {
    // Naruto Shippuden-inspired black & orange zip-up shinobi tracksuit
    const orange = params.topColor || '#ea6624';
    const black = params.topAccentColor || '#1a1b20';

    ctx.fillStyle = orange;
    ctx.fillRect(0, 0, w, h);
    addSoftFabricFolds(ctx, w, h, 140, 10, 0.10);

    // Upper black yoke covering collar, shoulders, and upper chest curve
    ctx.fillStyle = black;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, 165);
    ctx.bezierCurveTo(w * 0.78, 175, cx + 125, 160, cx + 70, 118);
    ctx.lineTo(cx - 70, 118);
    ctx.bezierCurveTo(cx - 125, 160, w * 0.22, 175, 0, 165);
    ctx.closePath();
    ctx.fill();

    // Subtle fabric fold shading inside black upper yoke
    const yokeShade = ctx.createLinearGradient(0, 0, 0, 175);
    yokeShade.addColorStop(0, 'rgba(255,255,255,0.06)');
    yokeShade.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = yokeShade;
    ctx.fillRect(0, 0, w, 175);

    // Center front metallic zipper placket & subtle jacket seam creases
    ctx.fillStyle = '#111216';
    ctx.fillRect(cx - 12, 0, 24, h - 14);
    ctx.strokeStyle = 'rgba(212, 212, 216, 0.45)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(cx, 12);
    ctx.lineTo(cx, h - 24);
    ctx.stroke();
    ctx.setLineDash([]);

    // Zipper pull slider near collar
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.roundRect(cx - 7, 36, 14, 22, 3);
    ctx.fill();

    // Stylized jacket creases along orange front panels
    ctx.strokeStyle = 'rgba(65, 22, 6, 0.36)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 32, 185);
      ctx.quadraticCurveTo(cx + dir * 68, 285, cx + dir * 48, 395);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + dir * 102, 215);
      ctx.quadraticCurveTo(cx + dir * 135, 310, cx + dir * 105, 415);
      ctx.stroke();
    }

    // Ribbed black bottom waistband + tiny orange shirt hem peek underneath
    ctx.fillStyle = black;
    ctx.fillRect(0, h - 58, w, 44);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 3;
    for (let x = 16; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, h - 56);
      ctx.lineTo(x, h - 16);
      ctx.stroke();
    }
    ctx.fillStyle = orange;
    ctx.fillRect(0, h - 14, w, 14);

    // Classic red spiral clan emblem centered on back (u = 0 / w seam!)
    for (const bx of [0, w]) {
      ctx.save();
      ctx.translate(bx, 228);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 9;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const t = (i / 48) * 2.3 * Math.PI * 2;
        const r = (i / 48) * 32;
        const px = Math.cos(t) * r;
        const py = Math.sin(t) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  return configureColorTexture(canvas, maxAnisotropy);
}

export function createLegGarterTexture(
  skinColor: string,
  ribbonColor: string,
  sockColor: string,
  hasGarters: boolean,
  maxAnisotropy = 8,
  legMode: 'default' | 'knee-socks' | 'thigh-highs' = 'default',
): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, w, h);

  if (legMode === 'knee-socks') {
    // Black knee-high socks with red top band (WiiGirl)
    ctx.fillStyle = sockColor || '#191c24';
    ctx.fillRect(0, h * 0.44, w, h * 0.56);
    ctx.fillStyle = ribbonColor || '#d92638';
    ctx.fillRect(0, h * 0.44, w, 14);
    // Optional upper garter strap line
    ctx.fillRect(0, h * 0.16, w, 12);
  } else if (legMode === 'thigh-highs') {
    // Sleek dark thigh-high stockings (Miku)
    ctx.fillStyle = sockColor || '#1b1d24';
    ctx.fillRect(0, h * 0.14, w, h * 0.86);
    const sheen = ctx.createLinearGradient(0, 0, w, 0);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0.12)');
    sheen.addColorStop(0.65, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, h * 0.14, w, h * 0.86);
  } else {
    // Cute ankle sock cuff (bottom 25%), skipped cleanly if matching skin
    if (sockColor.toLowerCase() !== skinColor.toLowerCase()) {
      ctx.fillStyle = sockColor;
      ctx.fillRect(0, h * 0.75, w, h * 0.25);
    }

    if (hasGarters) {
      const cx = w * 0.5;
      const by = h * 0.34;
      ctx.fillStyle = ribbonColor;
      ctx.beginPath();
      ctx.moveTo(cx, by);
      ctx.lineTo(cx - 24, by - 11);
      ctx.lineTo(cx - 20, by + 11);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx, by);
      ctx.lineTo(cx + 24, by - 11);
      ctx.lineTo(cx + 20, by + 11);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = ribbonColor;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(cx - 4, by + 2);
      ctx.lineTo(cx - 14, by + 38);
      ctx.moveTo(cx + 4, by + 2);
      ctx.lineTo(cx + 14, by + 38);
      ctx.stroke();
    }
  }

  return configureColorTexture(canvas, maxAnisotropy);
}

export function createAlienSlipperTexture(
  baseColor: string,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor || '#8ec81f';
  ctx.fillRect(0, 0, w, h);

  // Pink plush collar/trim around slipper opening
  ctx.fillStyle = '#e67e8b';
  ctx.fillRect(0, 0, w, 26);

  // 3 cute alien eyes + tiny smile on the vamp
  const cx = w * 0.5;
  const cy = h * 0.56;
  for (const [ox, oy, r] of [
    [-38, cy - 10, 17],
    [0, cy - 18, 20],
    [38, cy - 10, 17],
  ] as const) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + ox, oy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#141418';
    ctx.beginPath();
    ctx.arc(cx + ox, oy, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#141418';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy + 20, 14, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  return configureColorTexture(canvas, maxAnisotropy);
}

export function createSkirtTexture(
  baseColor: string,
  bottomStyle: BottomStyleId,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor || '#191a20';
  ctx.fillRect(0, 0, w, h);

  // Soft vertical pleat shadow gradients
  const foldCount = bottomStyle === 'pleated-skirt' ? 16 : 8;
  addSoftFabricFolds(ctx, w, h, 28, foldCount, 0.16);

  // Tailored waistband seam at top
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(0, 0, w, 24);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.lineTo(w, 22);
  ctx.stroke();
  ctx.setLineDash([]);

  // Delicate bottom hem trim
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(0, h - 10, w, 5);

  return configureColorTexture(canvas, maxAnisotropy);
}

export function createShortsTexture(
  baseColor: string,
  bottomStyle: BottomStyleId,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor || '#2563eb';
  ctx.fillRect(0, 0, w, h);

  // Subtle twill weave grain
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }

  // Waistband + belt loops
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(0, 0, w, 38);
  ctx.strokeStyle =
    bottomStyle === 'denim-shorts'
      ? 'rgba(250, 204, 21, 0.6)'
      : 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.lineTo(w, 34);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let x = 40; x < w; x += 96) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(x, 2, 12, 34);
  }

  // Front fly & pocket stitching at front center (u = 0.5)
  const cx = w * 0.5;
  ctx.strokeStyle =
    bottomStyle === 'denim-shorts'
      ? 'rgba(250, 204, 21, 0.55)'
      : 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, 38);
  ctx.lineTo(cx, 126);
  ctx.quadraticCurveTo(cx - 18, 124, cx - 22, 92);
  ctx.stroke();

  // Front pockets
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + dir * 48, 38);
    ctx.quadraticCurveTo(cx + dir * 56, 86, cx + dir * 102, 92);
    ctx.stroke();
  }

  return configureColorTexture(canvas, maxAnisotropy);
}

export function createMeadowGrassTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5bb339';
  ctx.fillRect(0, 0, size, size);

  // Subtle sun-dappled lawn variation
  for (let i = 0; i < 420; i++) {
    const x = (i * 173 + 19) % size;
    const y = (i * 257 + 41) % size;
    const r = 6 + (i % 14);
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(130, 214, 72, 0.16)'
        : 'rgba(60, 145, 36, 0.15)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp clover & grass blade accents
  for (let i = 0; i < 240; i++) {
    const x = (i * 97 + 11) % size;
    const y = (i * 149 + 29) % size;
    ctx.fillStyle = i % 5 === 0 ? '#9de653' : '#439627';
    ctx.fillRect(x, y, 3, 7);
    ctx.fillRect(x + 4, y + 2, 3, 5);
  }

  const tex = configureColorTexture(canvas, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  return tex;
}

export function createSidewalkTileTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c9ced6';
  ctx.fillRect(0, 0, size, size);

  const step = 128;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const shade = ((x + y) / step) % 2 === 0 ? '#d2d7de' : '#c4cad2';
      ctx.fillStyle = shade;
      ctx.fillRect(x + 3, y + 3, step - 6, step - 6);
      ctx.strokeStyle = '#9aa3b0';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
    }
  }

  const tex = configureColorTexture(canvas, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 1.2);
  return tex;
}

export function createRoadAsphaltTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3f454d';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 650; i++) {
    const x = (i * 199 + 13) % w;
    const y = (i * 131 + 27) % h;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 4, 4);
  }

  // Curb transition top shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 0, w, 18);

  // Dashed lane lines across center
  ctx.fillStyle = '#f1f5f9';
  for (let x = 36; x < w; x += 170) {
    ctx.fillRect(x, h * 0.48, 92, 16);
  }

  const tex = configureColorTexture(canvas, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

export function createExteriorHouseTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm unisex oatmeal-cream stucco
  ctx.fillStyle = '#f4ede1';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal wood siding lines on upper half
  ctx.strokeStyle = 'rgba(180, 162, 138, 0.25)';
  ctx.lineWidth = 3;
  for (let y = 24; y < h * 0.78; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Warm sandstone/terracotta lower plinth band (cozy unisex base)
  ctx.fillStyle = '#c89e74';
  ctx.fillRect(0, h * 0.78, w, h * 0.22);
  ctx.fillStyle = '#a87d54';
  ctx.fillRect(0, h * 0.78, w, 12);

  const tex = configureColorTexture(canvas, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

export function createRoofShingleTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#735440';
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 8;
  const rw = size / cols;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (rw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = (r + c) % 3 === 0 ? '#7d5b46' : (r + c) % 2 === 0 ? '#6b4d3a' : '#85624c';
      ctx.fillStyle = shade;
      ctx.fillRect(c * rw + offset + 2, r * rh + 2, rw - 4, rh - 5);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(c * rw + offset, (r + 1) * rh - 4, rw, 4);
    }
  }

  const tex = configureColorTexture(canvas, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  return tex;
}

export function createInteriorFloorTexture(
  floorId: InteriorFloorId,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (floorId === 'warm-oak') {
    ctx.fillStyle = '#cf9e6c';
    ctx.fillRect(0, 0, size, size);
    const plankH = 64;
    for (let r = 0; r < size / plankH; r++) {
      const offset = (r % 2) * 128;
      for (let c = -1; c < 4; c++) {
        const px = c * 256 + offset;
        const py = r * plankH;
        ctx.fillStyle =
          (r + c) % 3 === 0 ? '#c4915e' : (r + c) % 2 === 0 ? '#d5a776' : '#cb9866';
        ctx.fillRect(px + 2, py + 2, 252, plankH - 4);
        // Subtle wood grain lines
        ctx.strokeStyle = 'rgba(110, 68, 32, 0.14)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 12, py + plankH * 0.45);
        ctx.lineTo(px + 230, py + plankH * 0.45);
        ctx.stroke();
      }
    }
  } else if (floorId === 'herringbone') {
    ctx.fillStyle = '#9c6b42';
    ctx.fillRect(0, 0, size, size);
    const step = 64;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const alt = ((x / step) + (y / step)) % 2 === 0;
        ctx.fillStyle = alt ? '#ad794e' : '#8f5f38';
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
        ctx.strokeStyle = 'rgba(60, 34, 15, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (alt) {
          ctx.moveTo(x, y + step * 0.5);
          ctx.lineTo(x + step, y + step * 0.5);
        } else {
          ctx.moveTo(x + step * 0.5, y);
          ctx.lineTo(x + step * 0.5, y + step);
        }
        ctx.stroke();
      }
    }
  } else if (floorId === 'terrazzo') {
    ctx.fillStyle = '#efe9e0';
    ctx.fillRect(0, 0, size, size);
    const flecks = ['#c88a67', '#8aa38c', '#d9b47a', '#9ea3ab', '#b87d69'];
    for (let i = 0; i < 320; i++) {
      const x = (i * 157 + 23) % size;
      const y = (i * 223 + 17) % size;
      ctx.fillStyle = flecks[i % flecks.length];
      ctx.beginPath();
      ctx.ellipse(x, y, 4 + (i % 6), 3 + (i % 4), (i % 5) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(180, 170, 158, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, size - 4, size - 4);
  } else {
    // checker-cream
    ctx.fillStyle = '#f5efe6';
    ctx.fillRect(0, 0, size, size);
    const tile = 128;
    for (let y = 0; y < size; y += tile) {
      for (let x = 0; x < size; x += tile) {
        if (((x / tile) + (y / tile)) % 2 === 0) {
          ctx.fillStyle = '#e0d3c2';
          ctx.fillRect(x, y, tile, tile);
        }
      }
    }
  }

  const tex = configureColorTexture(canvas, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2.5);
  return tex;
}

export function createInteriorWallTexture(
  wallId: InteriorWallId,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (wallId === 'cream-wainscot') {
    ctx.fillStyle = '#f5efe5';
    ctx.fillRect(0, 0, w, h);
    // Warm honey oak lower wainscoting
    ctx.fillStyle = '#d6b48c';
    ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.fillStyle = '#b98e5f';
    ctx.fillRect(0, h * 0.62, w, 12);
    for (let x = 24; x < w; x += 64) {
      ctx.strokeStyle = 'rgba(130, 88, 48, 0.25)';
      ctx.lineWidth = 4;
      ctx.strokeRect(x, h * 0.68, 44, h * 0.26);
    }
  } else if (wallId === 'sage-linen') {
    ctx.fillStyle = '#ced8ca';
    ctx.fillRect(0, 0, w, h);
    // Subtle vertical linen weave
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    for (let x = 0; x < w; x += 12) {
      ctx.fillRect(x, 0, 4, h);
    }
    ctx.fillStyle = '#ece6db';
    ctx.fillRect(0, h * 0.84, w, h * 0.16);
    ctx.fillStyle = '#b8c4b3';
    ctx.fillRect(0, h * 0.84, w, 8);
  } else if (wallId === 'warm-brick') {
    ctx.fillStyle = '#d9cfc5';
    ctx.fillRect(0, 0, w, h);
    const rows = 12;
    const cols = 6;
    const bw = w / cols;
    const bh = h / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle =
          (r + c) % 3 === 0 ? '#c87e64' : (r + c) % 2 === 0 ? '#bd7158' : '#d28b72';
        ctx.fillRect(c * bw + off + 4, r * bh + 4, bw - 8, bh - 8);
      }
    }
  } else {
    // nordic-slat
    ctx.fillStyle = '#e8dfd4';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 28) {
      ctx.fillStyle = x % 56 === 0 ? '#d8b288' : '#ce9f6f';
      ctx.fillRect(x, 0, 18, h * 0.86);
    }
    ctx.fillStyle = '#f5efe7';
    ctx.fillRect(0, h * 0.86, w, h * 0.14);
  }

  const tex = configureColorTexture(canvas, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

export function createNameplateTexture(
  label: string,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eadfc9';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#8b5e3c';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = '#c49a6c';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Decorative top flourish
  ctx.fillStyle = '#3b281c';
  ctx.beginPath();
  ctx.arc(w * 0.5, 52, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#5c402c';
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - 72, 56);
  ctx.quadraticCurveTo(w * 0.5 - 30, 34, w * 0.5, 52);
  ctx.quadraticCurveTo(w * 0.5 + 30, 34, w * 0.5 + 72, 56);
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.font = '800 52px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w * 0.5, h * 0.63);

  return configureColorTexture(canvas, maxAnisotropy);
}

export function createExteriorWindowTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Opaque cozy sky-blue reflective glass (no see-through!)
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#6bb3de');
  grad.addColorStop(0.55, '#9ed1ee');
  grad.addColorStop(1, '#d2eaf6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle diagonal sunlit reflection streaks
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.beginPath();
  ctx.moveTo(32, 0);
  ctx.lineTo(86, 0);
  ctx.lineTo(24, h);
  ctx.lineTo(-20, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(106, 0);
  ctx.lineTo(132, 0);
  ctx.lineTo(74, h);
  ctx.lineTo(48, h);
  ctx.closePath();
  ctx.fill();

  // Warm cozy cream side curtains inside pane (drawn onto opaque glass)
  ctx.fillStyle = 'rgba(247, 236, 218, 0.85)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(54, 0);
  ctx.quadraticCurveTo(36, h * 0.55, 58, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w, 0);
  ctx.lineTo(w - 54, 0);
  ctx.quadraticCurveTo(w - 36, h * 0.55, w - 58, h);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Subtle warm interior amber glow along lower sill
  const warmGlow = ctx.createLinearGradient(0, h * 0.65, 0, h);
  warmGlow.addColorStop(0, 'rgba(253, 224, 155, 0)');
  warmGlow.addColorStop(1, 'rgba(253, 224, 155, 0.35)');
  ctx.fillStyle = warmGlow;
  ctx.fillRect(0, h * 0.65, w, h * 0.35);

  return configureColorTexture(canvas, maxAnisotropy);
}

export function createCityBuildingTexture(
  tint: string,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, w, h);

  // Subtle distant sunlit/lit windows
  for (let y = 24; y < h - 28; y += 36) {
    for (let x = 22; x < w - 24; x += 38) {
      const lit = ((x + y) / 14) % 5 === 0;
      ctx.fillStyle = lit
        ? 'rgba(254, 240, 178, 0.55)'
        : 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(x, y, 20, 22);
    }
  }

  return configureColorTexture(canvas, maxAnisotropy);
}

export function createSkyBackdropTexture(
  theme: StageThemeId,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (theme === 'golden-sunset') {
    grad.addColorStop(0, '#5a78b8');
    grad.addColorStop(0.42, '#c8929b');
    grad.addColorStop(0.75, '#f6bd8c');
    grad.addColorStop(1, '#fce7c8');
  } else if (theme === 'pastel-twilight') {
    grad.addColorStop(0, '#7882c8');
    grad.addColorStop(0.5, '#cbb8e6');
    grad.addColorStop(1, '#f4e6f7');
  } else {
    grad.addColorStop(0, '#3a8ad8');
    grad.addColorStop(0.48, '#79bce8');
    grad.addColorStop(0.85, '#c7e5f7');
    grad.addColorStop(1, '#e6f3f8');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft stylized cumulus clouds near horizon
  ctx.fillStyle =
    theme === 'golden-sunset'
      ? 'rgba(255, 241, 224, 0.45)'
      : 'rgba(255, 255, 255, 0.55)';
  for (let i = 0; i < 16; i++) {
    const cx = (i * 137 + 40) % w;
    const cy = h * 0.45 + ((i * 53) % 110);
    const rw = 58 + (i % 4) * 26;
    const rh = 20 + (i % 3) * 10;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - rw * 0.4, cy + 6, rw * 0.55, rh * 0.8, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + rw * 0.4, cy + 6, rw * 0.55, rh * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = configureColorTexture(canvas, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    8,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(20, 16, 18, 0.36)');
  grad.addColorStop(0.5, 'rgba(20, 16, 18, 0.16)');
  grad.addColorStop(1, 'rgba(20, 16, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createHeadbandPlateTexture(
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#94a3b8');
  grad.addColorStop(0.25, '#e2e8f0');
  grad.addColorStop(0.5, '#f8fafc');
  grad.addColorStop(0.75, '#cbd5e1');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle recessed border
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  // Side rivets (3 per side)
  ctx.fillStyle = '#334155';
  for (const rx of [22, w - 22]) {
    for (const ry of [28, 64, 100]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Engraved shinobi leaf-swirl emblem at center
  const cx = w * 0.5;
  const cy = h * 0.52;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Inner spiral + leaf tail + small triangle tip
  ctx.beginPath();
  for (let i = 0; i <= 46; i++) {
    const t = (i / 46) * 1.95 * Math.PI * 2;
    const r = (i / 46) * 26;
    const px = cx + Math.cos(t - 0.5) * r;
    const py = cy + Math.sin(t - 0.5) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.lineTo(cx + 38, cy + 12);
  ctx.stroke();

  // Upper-left leaf beak
  ctx.beginPath();
  ctx.moveTo(cx - 18, cy - 18);
  ctx.lineTo(cx - 33, cy - 30);
  ctx.lineTo(cx - 11, cy - 26);
  ctx.stroke();

  return configureColorTexture(canvas, maxAnisotropy);
}

