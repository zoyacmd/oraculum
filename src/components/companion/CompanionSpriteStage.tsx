import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getAnimationForState,
  getFrameUrl,
  type CompanionAnimState,
} from '../../data/companionAnimationEngine';
import type { RealmId } from '../../types/models';

export interface CompanionSpriteStageProps {
  state: CompanionAnimState;
  realm: RealmId;
  facing: 'left' | 'right';
  stageWidthPx: number;
  stageHeightPx: number;
  catHeightPx: number;
  dpr: number;
  reducedMotion: boolean;
  isDragging?: boolean;
  showSparkles?: boolean;
  onSequenceComplete?: (completedState: CompanionAnimState) => void;
  onHeadPointerMove?: () => void;
  onHeadPointerLeave?: () => void;
  onNoseClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onBodyPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onDoubleClick?: () => void;
}

const imageCache = new Map<string, HTMLImageElement>();

function loadCachedImage(url: string, onLoad?: (img: HTMLImageElement) => void): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  const cached = imageCache.get(url);
  if (cached) {
    if (cached.complete && cached.naturalWidth > 0) {
      return cached;
    }
    if (onLoad) {
      cached.addEventListener('load', () => onLoad(cached), { once: true });
    }
    return null;
  }
  const img = new Image();
  img.decoding = 'async';
  imageCache.set(url, img);
  if (onLoad) {
    img.addEventListener('load', () => onLoad(img), { once: true });
  }
  img.src = url;
  return null;
}

function preloadSequenceUrls(urls: string[]) {
  for (const url of urls) {
    loadCachedImage(url);
  }
}

/**
 * Draws a small, crisp, canonical-palette illustrated miniature prop beside the
 * seated cat ONLY during brief one-shot `realm_activity` moments.
 */
function drawRealmProp(
  ctx: CanvasRenderingContext2D,
  realm: RealmId,
  w: number,
  h: number,
  stepIdx: number
) {
  const s = h / 300;
  const px = w * 0.74;
  const baseY = h * (284 / 300);
  const ink = '#24202B';
  const navy = '#2B3459';
  const navyLight = '#404D7D';
  const gold = '#F4DB69';
  const brass = '#D4AF5A';
  const ivory = '#E8DFC9';
  const slate = '#7B8299';
  const pulse = stepIdx % 2 === 0 ? 1 : 0.78;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.2, 2.1 * s);
  ctx.strokeStyle = ink;

  const drawMiniStar = (cx: number, cy: number, r: number, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.34, cy - r * 0.34);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx + r * 0.34, cy + r * 0.34);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * 0.34, cy + r * 0.34);
    ctx.lineTo(cx - r, cy);
    ctx.lineTo(cx - r * 0.34, cy - r * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = Math.max(1, 1.2 * s);
    ctx.stroke();
    ctx.restore();
  };

  if (realm === 'observatory') {
    // Tripod
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(2, 4.2 * s);
    ctx.beginPath();
    ctx.moveTo(px, baseY - 26 * s);
    ctx.lineTo(px - 16 * s, baseY - 1 * s);
    ctx.moveTo(px, baseY - 26 * s);
    ctx.lineTo(px + 15 * s, baseY - 1 * s);
    ctx.moveTo(px, baseY - 26 * s);
    ctx.lineTo(px, baseY - 2 * s);
    ctx.stroke();
    ctx.strokeStyle = brass;
    ctx.lineWidth = Math.max(1, 1.9 * s);
    ctx.beginPath();
    ctx.moveTo(px, baseY - 26 * s);
    ctx.lineTo(px - 16 * s, baseY - 1 * s);
    ctx.moveTo(px, baseY - 26 * s);
    ctx.lineTo(px + 15 * s, baseY - 1 * s);
    ctx.stroke();
    // Telescope tube
    ctx.save();
    ctx.translate(px, baseY - 30 * s);
    ctx.rotate(-0.48);
    ctx.fillStyle = navy;
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.2, 2.1 * s);
    ctx.beginPath();
    ctx.roundRect(-20 * s, -7 * s, 44 * s, 14 * s, 4 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = brass;
    ctx.fillRect(14 * s, -7 * s, 10 * s, 14 * s);
    ctx.strokeRect(14 * s, -7 * s, 10 * s, 14 * s);
    ctx.restore();
    drawMiniStar(px + 26 * s, baseY - 56 * s, 8 * s, pulse);
  } else if (realm === 'scriptorium') {
    // Open moonlit-ivory journal + gold quill
    ctx.fillStyle = navy;
    ctx.beginPath();
    ctx.roundRect(px - 24 * s, baseY - 16 * s, 48 * s, 15 * s, 3 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ivory;
    ctx.fillRect(px - 20 * s, baseY - 18 * s, 19 * s, 13 * s);
    ctx.strokeRect(px - 20 * s, baseY - 18 * s, 19 * s, 13 * s);
    ctx.fillRect(px + 1 * s, baseY - 18 * s, 19 * s, 13 * s);
    ctx.strokeRect(px + 1 * s, baseY - 18 * s, 19 * s, 13 * s);
    // Quill
    ctx.save();
    ctx.translate(px + 10 * s, baseY - 22 * s);
    ctx.rotate(0.45);
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(0, 6 * s);
    ctx.quadraticCurveTo(-7 * s, -12 * s, 0, -24 * s);
    ctx.quadraticCurveTo(7 * s, -12 * s, 0, 6 * s);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (realm === 'almanac') {
    // Miniature crescent-moon planner card
    ctx.fillStyle = navy;
    ctx.beginPath();
    ctx.roundRect(px - 19 * s, baseY - 40 * s, 38 * s, 39 * s, 5 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ivory;
    ctx.beginPath();
    ctx.roundRect(px - 15 * s, baseY - 31 * s, 30 * s, 26 * s, 2 * s);
    ctx.fill();
    ctx.stroke();
    // Little grid dots
    ctx.fillStyle = slate;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillRect(px - 11 * s + c * 6.5 * s, baseY - 26 * s + r * 6.5 * s, 3.2 * s, 3.2 * s);
      }
    }
    // Binding rings
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(px - 9 * s, baseY - 39 * s, 2.8 * s, 0, Math.PI * 2);
    ctx.arc(px + 9 * s, baseY - 39 * s, 2.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (realm === 'sanctuary') {
    // Miniature slate dumbbell beside stretching cat
    ctx.fillStyle = slate;
    ctx.fillRect(px - 12 * s, baseY - 11 * s, 24 * s, 5 * s);
    ctx.strokeRect(px - 12 * s, baseY - 11 * s, 24 * s, 5 * s);
    ctx.fillStyle = navyLight;
    ctx.beginPath();
    ctx.roundRect(px - 20 * s, baseY - 18 * s, 9 * s, 18 * s, 3 * s);
    ctx.roundRect(px + 11 * s, baseY - 18 * s, 9 * s, 18 * s, 3 * s);
    ctx.fill();
    ctx.stroke();
  } else if (realm === 'academy') {
    // Stacked books + candle
    ctx.fillStyle = navy;
    ctx.beginPath();
    ctx.roundRect(px - 22 * s, baseY - 13 * s, 44 * s, 12 * s, 3 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = navyLight;
    ctx.beginPath();
    ctx.roundRect(px - 18 * s, baseY - 24 * s, 36 * s, 11 * s, 3 * s);
    ctx.fill();
    ctx.stroke();
    // Candle
    ctx.fillStyle = ivory;
    ctx.fillRect(px - 5 * s, baseY - 40 * s, 10 * s, 16 * s);
    ctx.strokeRect(px - 5 * s, baseY - 40 * s, 10 * s, 16 * s);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(px, baseY - 52 * s);
    ctx.quadraticCurveTo(px + 6 * s, baseY - 44 * s, px, baseY - 41 * s);
    ctx.quadraticCurveTo(px - 6 * s, baseY - 44 * s, px, baseY - 52 * s);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (realm === 'athenaeum') {
    // Gilded open book + tiny floating sparkle
    ctx.fillStyle = navy;
    ctx.beginPath();
    ctx.roundRect(px - 22 * s, baseY - 20 * s, 44 * s, 19 * s, 3 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ivory;
    ctx.fillRect(px - 18 * s, baseY - 23 * s, 17 * s, 16 * s);
    ctx.strokeRect(px - 18 * s, baseY - 23 * s, 17 * s, 16 * s);
    ctx.fillRect(px + 1 * s, baseY - 23 * s, 17 * s, 16 * s);
    ctx.strokeRect(px + 1 * s, baseY - 23 * s, 17 * s, 16 * s);
    drawMiniStar(px, baseY - 38 * s, 6.5 * s, pulse);
  } else if (realm === 'treasury') {
    // Midnight coin pouch + stack of gold coins
    ctx.fillStyle = navy;
    ctx.beginPath();
    ctx.ellipse(px - 8 * s, baseY - 14 * s, 13 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.roundRect(px - 14 * s, baseY - 28 * s, 12 * s, 5 * s, 2 * s);
    ctx.fill();
    ctx.stroke();
    // Stacked coins
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.ellipse(px + 15 * s, baseY - 5 * s - i * 6 * s, 9 * s, 3.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (realm === 'guild') {
    // Subtle celebratory sparkle crest beside star-holding cat
    drawMiniStar(px + 10 * s, baseY - 52 * s, 9 * s, pulse);
    drawMiniStar(px + 24 * s, baseY - 32 * s, 5.5 * s, 0.85);
  }

  ctx.restore();
}

/**
 * HiDPI transparent `<canvas>` sprite renderer driven by the curated HD state machine.
 * - Uses ONLY 30 audited uniform 480x300 transparent HD PNG frames (zero blurry atlas!)
 * - Executes `ctx.clearRect()` before every single draw
 * - Scales backing buffer by `devicePixelRatio` with high-quality smoothing (crisp anime lines)
 * - Keeps empty transparent margins click-through (`pointer-events: none`)
 */
export function CompanionSpriteStage({
  state,
  realm,
  facing,
  stageWidthPx,
  stageHeightPx,
  catHeightPx,
  dpr,
  reducedMotion,
  isDragging = false,
  showSparkles = false,
  onSequenceComplete,
  onHeadPointerMove,
  onHeadPointerLeave,
  onNoseClick,
  onBodyPointerDown,
  onDoubleClick,
}: CompanionSpriteStageProps) {
  const anim = useMemo(() => getAnimationForState(state, realm), [state, realm]);
  const [stepIdx, setStepIdx] = useState(0);
  const [loadedTick, setLoadedTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedCallbackRef = useRef(onSequenceComplete);
  completedCallbackRef.current = onSequenceComplete;

  const safeW = Math.max(1, Math.round(stageWidthPx));
  const safeH = Math.max(1, Math.round(stageHeightPx));
  const safeDpr = Math.max(1, Math.min(3, Number.isFinite(dpr) ? dpr : 1));
  const backingW = Math.round(safeW * safeDpr);
  const backingH = Math.round(safeH * safeDpr);

  // Preload all 30 curated HD frames upfront once for zero-flicker transitions
  useEffect(() => {
    const urls: string[] = [];
    for (let i = 0; i < 9; i++) urls.push(getFrameUrl('idle_hd', i));
    for (let i = 0; i < 12; i++) urls.push(getFrameUrl('walk_hd', i));
    for (let i = 0; i < 9; i++) urls.push(getFrameUrl('sheet_hd', i));
    preloadSequenceUrls(urls);
  }, []);

  useEffect(() => {
    setStepIdx(0);
  }, [anim.sequence, state, realm]);

  useEffect(() => {
    if (reducedMotion || anim.frameIndices.length <= 1) return;
    const ms = Math.max(60, Math.round(anim.frameDurationMs));
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        const next = prev + 1;
        if (next >= anim.frameIndices.length) {
          if (anim.loop) return 0;
          window.setTimeout(() => {
            completedCallbackRef.current?.(state);
          }, 0);
          return anim.frameIndices.length - 1;
        }
        return next;
      });
    }, ms);
    return () => window.clearInterval(timer);
  }, [anim.frameDurationMs, anim.frameIndices.length, anim.loop, reducedMotion, state]);

  const frameNumber = anim.frameIndices[Math.min(stepIdx, anim.frameIndices.length - 1)] ?? 0;
  const activeUrl = getFrameUrl(
    anim.sequence,
    reducedMotion ? (anim.frameIndices[0] ?? 0) : frameNumber
  );
  const flipX = facing === 'left' && state === 'walk';

  // Draw current transparent HD PNG frame (+ optional crisp miniature realm prop) onto HiDPI canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    if (canvas.width !== backingW || canvas.height !== backingH) {
      canvas.width = backingW;
      canvas.height = backingH;
    }

    const drawImg = (img: HTMLImageElement) => {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (flipX) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      // Uniform 480x300 aspect ratio matches stageWidthPx/stageHeightPx exactly -> zero distortion, zero size jumps!
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.restore();

      if (state === 'realm_activity') {
        drawRealmProp(ctx, realm, canvas.width, canvas.height, stepIdx);
      }
    };

    const ready = loadCachedImage(activeUrl, () => {
      setLoadedTick((t) => t + 1);
    });
    if (ready) {
      drawImg(ready);
    }
  }, [activeUrl, backingW, backingH, flipX, loadedTick, realm, state, stepIdx]);

  // Central hitbox sits tightly over the visible cat body (side transparent margins stay click-through!)
  const bodyHitW = Math.round(catHeightPx * 1.12);
  const bodyHitH = Math.round(catHeightPx * 1.06);
  const bodyHitLeft = Math.round((safeW - bodyHitW) / 2);
  const bodyHitBottom = Math.round(safeH * (16 / 300)); // matches 16px baseline margin on 300px canvas

  return (
    <div
      data-anim-state={state}
      data-sequence={anim.sequence}
      data-realm={realm}
      data-facing={facing}
      data-frame-url={activeUrl}
      className="pointer-events-none relative select-none"
      style={{
        width: safeW,
        height: safeH,
        background: 'transparent',
      }}
    >
      {/* Gentle sparkle burst on celebration / star catch / boop */}
      {showSparkles && !reducedMotion && (
        <svg
          width={catHeightPx}
          height={catHeightPx}
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden="true"
          className="cat-rig-sparkle pointer-events-none absolute z-20"
          style={{
            left: Math.round((safeW - catHeightPx) / 2),
            bottom: bodyHitBottom + Math.round(catHeightPx * 0.12),
          }}
        >
          <path d="M22 28l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" fill="#F4DB69" />
          <path d="M98 22l1.8 4 4 1.8-4 1.8-1.8 4-1.8-4-4-1.8 4-1.8 1.8-4Z" fill="#CBD4EC" />
          <circle cx="34" cy="14" r="2" fill="#E3A8B9" />
          <circle cx="88" cy="40" r="1.8" fill="#F4DB69" />
        </svg>
      )}

      {/* HiDPI transparent canvas — zero black box, zero CSS blur, crisp anime linework */}
      <canvas
        ref={canvasRef}
        width={backingW}
        height={backingH}
        aria-label={`ORACULUM cat companion — ${state.replace('_', ' ')}`}
        className="pointer-events-none block"
        style={{
          width: safeW,
          height: safeH,
          background: 'transparent',
        }}
      />

      {/* Interactive body hitbox ONLY over the cat (side transparent margins stay click-through!) */}
      <div
        data-hit-zone="body"
        className="pointer-events-auto absolute"
        style={{
          left: bodyHitLeft,
          bottom: bodyHitBottom,
          width: bodyHitW,
          height: bodyHitH,
          cursor: isDragging ? 'grabbing' : 'grab',
          background: 'transparent',
          zIndex: 8,
        }}
        onPointerDown={onBodyPointerDown}
        onDoubleClick={onDoubleClick}
      >
        {/* Continuous petting hit zone over the cat's head */}
        <div
          aria-hidden="true"
          data-hit-zone="head"
          onPointerMove={onHeadPointerMove}
          onPointerLeave={onHeadPointerLeave}
          style={{
            position: 'absolute',
            left: '14%',
            top: '8%',
            width: '72%',
            height: '38%',
            cursor: 'pointer',
            zIndex: 10,
          }}
        />

        {/* Mirror-aware nose boop hit zone */}
        <button
          type="button"
          aria-label="Boop cat nose"
          data-hit-zone="nose"
          onClick={onNoseClick}
          style={{
            position: 'absolute',
            left: flipX ? '28%' : '50%',
            top: '44%',
            width: '22%',
            height: '18%',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            zIndex: 12,
          }}
        />
      </div>
    </div>
  );
}
