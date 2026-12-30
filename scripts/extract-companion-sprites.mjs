import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import omggif from 'omggif';

const { GifReader } = omggif;

const SHEET_PATH =
  process.argv[2] ||
  'C:/Users/zoyaa/.gemini/antigravity/brain/42f2729f-b40a-4733-9eaf-482ddc4e6cb4/.user_uploaded/media_1797631173451_46bf89f5.png';
const IDLE_GIF_PATH = path.resolve('public/companion/Chibi Moonlit Cat Idle Animation.gif');
const WALK_GIF_PATH = path.resolve('public/companion/Chibi Moonlit Cat Walk Cycle.gif');
const OUT_ROOT = path.resolve('public/companion');

// Uniform shared stage canvas: generous width lets side props sit cleanly beside the cat
// WITHOUT ever shrinking the cat's body height!
const OUT_W = 480;
const OUT_H = 300;
const BOTTOM_MARGIN = 16; // baseline at y = 284
const TARGET_CAT_H = 192; // 192 / 300 = 0.64 exact stage ratio
const SIDE_MARGIN = 10;
const TOP_MARGIN = 8;

// 5x4 grid splits measured from dark gutters in media_1797631173451_46bf89f5.png (727x669)
const SHEET_ROW_SPLITS = [0, 141, 267, 393, 516, 669];
const SHEET_COL_SPLITS = [0, 168, 338, 508, 727];

// Curated HD poses only (matching canonical reference character, hood ALWAYS UP)
const CURATED_SHEET_FRAMES = [
  { row: 0, col: 3, role: 'stretch' },        // frame_00: stretch
  { row: 2, col: 0, role: 'notice' },         // frame_01: alert / notification notice
  { row: 3, col: 1, role: 'pet' },            // frame_02: petting (leaning up with 1 heart)
  { row: 3, col: 2, role: 'cuddle' },         // frame_03: cuddling (contented closed eyes)
  { row: 3, col: 3, role: 'purr' },           // frame_04: purring (blissful closed eyes with 2 hearts)
  { row: 4, col: 0, role: 'play_watch' },     // frame_05: play crouch watching
  { row: 4, col: 1, role: 'play_wiggle' },    // frame_06: play crouch wiggle
  { row: 4, col: 2, role: 'play_jump' },      // frame_07: play jump reaching paw toward star
  { row: 4, col: 3, role: 'catch_star' },     // frame_08: catch / celebrate holding glowing star
];

// --- Lanczos-3 kernel for sharp anime linework ---
function sinc(x) {
  if (x === 0) return 1;
  const px = Math.PI * x;
  return Math.sin(px) / px;
}

function lanczos3(x) {
  const ax = Math.abs(x);
  if (ax >= 3) return 0;
  return sinc(x) * sinc(x / 3);
}

/**
 * Resizes an RGBA cell buffer using separable premultiplied-alpha Lanczos-3 resampling
 * onto a uniform 480x300 transparent canvas, aligned consistently to the bottom baseline.
 */
function normalizeToUniformCanvas(cell, scale, extraBottomLift = 0) {
  const srcW = cell.maxX - cell.minX + 1;
  const srcH = cell.maxY - cell.minY + 1;
  const maxW = OUT_W - SIDE_MARGIN * 2;
  const maxH = OUT_H - TOP_MARGIN - BOTTOM_MARGIN;

  let finalScale = scale;
  if (srcW * finalScale > maxW) finalScale = maxW / srcW;
  if (srcH * finalScale > maxH) finalScale = maxH / srcH;

  const dstW = Math.max(1, Math.round(srcW * finalScale));
  const dstH = Math.max(1, Math.round(srcH * finalScale));
  const offsetX = Math.round((OUT_W - dstW) / 2);
  const offsetY = Math.max(TOP_MARGIN, OUT_H - BOTTOM_MARGIN - dstH - extraBottomLift);

  const support = 3;
  const invScaleX = srcW / dstW;
  const filterScaleX = Math.max(1, invScaleX);
  const radiusX = support * filterScaleX;

  const tmp = new Float32Array(dstW * srcH * 4);
  for (let dx = 0; dx < dstW; dx++) {
    const center = cell.minX + (dx + 0.5) * invScaleX - 0.5;
    const xStart = Math.max(cell.minX, Math.floor(center - radiusX));
    const xEnd = Math.min(cell.maxX, Math.ceil(center + radiusX));

    const weights = [];
    let wSum = 0;
    for (let sx = xStart; sx <= xEnd; sx++) {
      const w = lanczos3((sx - center) / filterScaleX);
      weights.push([sx, w]);
      wSum += w;
    }
    if (wSum === 0) continue;

    for (let ry = 0; ry < srcH; ry++) {
      const sy = cell.minY + ry;
      let r = 0, g = 0, b = 0, a = 0;
      for (const [sx, w] of weights) {
        const si = (sy * cell.cw + sx) * 4;
        const sa = cell.buf[si + 3] / 255;
        const wn = w / wSum;
        r += cell.buf[si] * sa * wn;
        g += cell.buf[si + 1] * sa * wn;
        b += cell.buf[si + 2] * sa * wn;
        a += sa * wn;
      }
      const ti = (ry * dstW + dx) * 4;
      tmp[ti] = r;
      tmp[ti + 1] = g;
      tmp[ti + 2] = b;
      tmp[ti + 3] = a;
    }
  }

  const invScaleY = srcH / dstH;
  const filterScaleY = Math.max(1, invScaleY);
  const radiusY = support * filterScaleY;
  const out = new PNG({ width: OUT_W, height: OUT_H });
  out.data.fill(0);

  for (let dy = 0; dy < dstH; dy++) {
    const center = (dy + 0.5) * invScaleY - 0.5;
    const yStart = Math.max(0, Math.floor(center - radiusY));
    const yEnd = Math.min(srcH - 1, Math.ceil(center + radiusY));

    const weights = [];
    let wSum = 0;
    for (let ry = yStart; ry <= yEnd; ry++) {
      const w = lanczos3((ry - center) / filterScaleY);
      weights.push([ry, w]);
      wSum += w;
    }
    if (wSum === 0) continue;

    for (let dx = 0; dx < dstW; dx++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (const [ry, w] of weights) {
        const ti = (ry * dstW + dx) * 4;
        const wn = w / wSum;
        r += tmp[ti] * wn;
        g += tmp[ti + 1] * wn;
        b += tmp[ti + 2] * wn;
        a += tmp[ti + 3] * wn;
      }
      const alpha = Math.max(0, Math.min(1, a));
      const di = ((offsetY + dy) * OUT_W + (offsetX + dx)) * 4;
      if (alpha < 0.02) continue;

      out.data[di] = Math.max(0, Math.min(255, Math.round(r / alpha)));
      out.data[di + 1] = Math.max(0, Math.min(255, Math.round(g / alpha)));
      out.data[di + 2] = Math.max(0, Math.min(255, Math.round(b / alpha)));
      out.data[di + 3] = Math.max(0, Math.min(255, Math.round(alpha * 255)));
    }
  }

  // Very gentle unsharp mask only on moderate upscales (keeps crisp ink outlines)
  if (finalScale > 1.15) {
    applySubtleUnsharpMask(out, 0.28, 5);
  }

  return out;
}

function applySubtleUnsharpMask(png, amount, threshold) {
  const { width, height, data } = png;
  const copy = new Uint8Array(data);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;
      if (copy[i + 3] < 200) continue;
      if (
        copy[((y - 1) * width + x) * 4 + 3] < 160 ||
        copy[((y + 1) * width + x) * 4 + 3] < 160 ||
        copy[(y * width + x - 1) * 4 + 3] < 160 ||
        copy[(y * width + x + 1) * 4 + 3] < 160
      ) {
        continue;
      }
      for (let c = 0; c < 3; c++) {
        const center = copy[i + c];
        const blur =
          (copy[((y - 1) * width + x) * 4 + c] +
            copy[((y + 1) * width + x) * 4 + c] +
            copy[(y * width + x - 1) * 4 + c] +
            copy[(y * width + x + 1) * 4 + c] +
            center * 4) /
          8;
        const diff = center - blur;
        if (Math.abs(diff) > threshold) {
          data[i + c] = Math.max(0, Math.min(255, Math.round(center + diff * amount)));
        }
      }
    }
  }
}

function tightBounds(buf, cw, ch, alphaThreshold = 24) {
  let minX = cw, maxX = -1, minY = ch, maxY = -1;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (buf[(y * cw + x) * 4 + 3] > alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  return { minX, maxX, minY, maxY };
}

/**
 * Removes ONLY exterior near-black background pixels connected to image borders
 * (for Walk Cycle GIF where corners are literal [0,0,0]).
 */
function stripExteriorBlackBackground(buf, cw, ch) {
  const visited = new Uint8Array(cw * ch);
  const queue = [];

  const isExteriorBlack = (idx) => {
    const p = idx * 4;
    if (buf[p + 3] === 0) return true;
    const r = buf[p], g = buf[p + 1], b = buf[p + 2];
    return r <= 4 && g <= 4 && b <= 4;
  };
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= cw || y >= ch) return;
    const idx = y * cw + x;
    if (visited[idx]) return;
    if (isExteriorBlack(idx)) {
      visited[idx] = 1;
      queue.push(idx);
    }
  };

  for (let x = 0; x < cw; x++) { push(x, 0); push(x, ch - 1); }
  for (let y = 0; y < ch; y++) { push(0, y); push(cw - 1, y); }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const p = idx * 4;
    buf[p] = 0; buf[p + 1] = 0; buf[p + 2] = 0; buf[p + 3] = 0;
    const x = idx % cw;
    const y = (idx - x) / cw;
    push(x - 1, y);
    push(x + 1, y);
    push(x, y - 1);
    push(x, y + 1);
  }

  const soften = [];
  for (let y = 1; y < ch - 1; y++) {
    for (let x = 1; x < cw - 1; x++) {
      const idx = y * cw + x;
      const p = idx * 4;
      if (buf[p + 3] === 0) continue;
      const touchesZero =
        buf[(idx - 1) * 4 + 3] === 0 ||
        buf[(idx + 1) * 4 + 3] === 0 ||
        buf[(idx - cw) * 4 + 3] === 0 ||
        buf[(idx + cw) * 4 + 3] === 0;
      if (!touchesZero) continue;
      const r = buf[p], g = buf[p + 1], b = buf[p + 2];
      if (r <= 10 && g <= 10 && b <= 10) {
        soften.push(p);
      }
    }
  }
  for (const p of soften) {
    buf[p + 3] = Math.round(buf[p + 3] * 0.45);
  }
}

/**
 * Extracts a cell from the 5x4 high-res canonical sprite sheet and strips ONLY
 * its exterior dark/cool-navy vignette background via border-connected BFS flood-fill.
 */
function extractSheetCell(sheet, x0, y0, x1, y1) {
  const cw = x1 - x0;
  const ch = y1 - y0;
  const buf = new Uint8Array(cw * ch * 4);

  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const si = ((y0 + y) * sheet.width + (x0 + x)) * 4;
      const di = (y * cw + x) * 4;
      buf[di] = sheet.data[si];
      buf[di + 1] = sheet.data[si + 1];
      buf[di + 2] = sheet.data[si + 2];
      buf[di + 3] = 255;
    }
  }

  // 1. Build a barrier mask of genuine character pixels (clearly brighter or more colorful than the dark backdrop)
  //    PLUS high-gradient ink outline pixels right beside character pixels.
  const isFg = new Uint8Array(cw * ch);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const idx = y * cw + x;
      const p = idx * 4;
      const r = buf[p], g = buf[p + 1], b = buf[p + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max - min;
      // Exclude the dark-navy screenshot glow bar at the top-right (r<=22, g<=30, b<=45, b-r>=8).
      const isDarkNavyGlow = r <= 22 && g <= 30 && b <= 45 && b - r >= 8;
      if (isDarkNavyGlow) continue;
      // Warm dark grey backdrop is max <= 38 and very neutral (sat <= 9, b-g <= 2).
      // Plum-charcoal fur (e.g. tail base in r0c3: [38,28,33]) has r-g>=7 and b-g>=4.
      if (max >= 42 || (max >= 26 && sat >= 12) || (max >= 32 && r - g >= 7 && b - g >= 4)) {
        isFg[idx] = 1;
      }
    }
  }

  // Dilate foreground mask by 2px so the dark outline surrounding the hood/paws/tail acts as an impenetrable wall
  // (prevents flood-fill from EVER leaking into dark under-hood or under-cape shadows!).
  const barrier = new Uint8Array(cw * ch);
  const R = 2;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (!isFg[y * cw + x]) continue;
      for (let dy = -R; dy <= R; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= ch) continue;
        for (let dx = -R; dx <= R; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= cw) continue;
          if (dx * dx + dy * dy <= R * R) {
            barrier[ny * cw + nx] = 1;
          }
        }
      }
    }
  }

  // 2. Flood-fill exterior backdrop from cell borders ONLY where !barrier[idx].
  const bg = new Uint8Array(cw * ch);
  const queue = [];
  const pushBg = (x, y) => {
    if (x < 0 || y < 0 || x >= cw || y >= ch) return;
    const idx = y * cw + x;
    if (bg[idx] || barrier[idx]) return;
    bg[idx] = 1;
    queue.push(idx);
  };
  for (let x = 0; x < cw; x++) { pushBg(x, 0); pushBg(x, ch - 1); }
  for (let y = 0; y < ch; y++) { pushBg(0, y); pushBg(cw - 1, y); }
  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const x = idx % cw;
    const y = (idx - x) / cw;
    pushBg(x - 1, y);
    pushBg(x + 1, y);
    pushBg(x, y - 1);
    pushBg(x, y + 1);
  }

  // 3. Reclaim the 2px halo zone right outside the dark outline:
  //    Walk inward up to 2px from known bg; erase pixels that match the flat dark backdrop (max <= 38, sat <= 10)
  //    and soften transition pixels touching transparent bg so outlines stay crisp without a dark box halo.
  for (let step = 0; step < 3; step++) {
    const toBg = [];
    for (let y = 1; y < ch - 1; y++) {
      for (let x = 1; x < cw - 1; x++) {
        const idx = y * cw + x;
        if (bg[idx] || isFg[idx]) continue;
        const touchesBg =
          bg[idx - 1] || bg[idx + 1] || bg[idx - cw] || bg[idx + cw];
        if (!touchesBg) continue;
        const p = idx * 4;
        const r = buf[p], g = buf[p + 1], b = buf[p + 2];
        const max = Math.max(r, g, b);
        const sat = max - Math.min(r, g, b);
        // Only peel smooth dark backdrop pixels; stop at the actual dark ink outline right next to foreground!
        const touchesFg =
          isFg[idx - 1] || isFg[idx + 1] || isFg[idx - cw] || isFg[idx + cw];
        if (!touchesFg && max <= 38 && sat <= 10) {
          toBg.push(idx);
        }
      }
    }
    for (const idx of toBg) bg[idx] = 1;
  }

  // Apply transparency & remove soft dark exterior fringe along the final 1px silhouette edge
  for (let i = 0; i < cw * ch; i++) {
    if (bg[i]) {
      const p = i * 4;
      buf[p] = 0; buf[p + 1] = 0; buf[p + 2] = 0; buf[p + 3] = 0;
    }
  }

  // Keep only foreground components worth keeping (drop tiny dark noise specks <= 12px)
  const seen = new Uint8Array(cw * ch);
  for (let i = 0; i < cw * ch; i++) {
    if (seen[i] || buf[i * 4 + 3] === 0) continue;
    const comp = [i];
    seen[i] = 1;
    let maxLum = 0;
    for (let h = 0; h < comp.length; h++) {
      const idx = comp[h];
      const p = idx * 4;
      const lum = Math.max(buf[p], buf[p + 1], buf[p + 2]);
      if (lum > maxLum) maxLum = lum;
      const x = idx % cw;
      const y = (idx - x) / cw;
      const nbs = [
        x > 0 ? idx - 1 : -1,
        x + 1 < cw ? idx + 1 : -1,
        y > 0 ? idx - cw : -1,
        y + 1 < ch ? idx + cw : -1,
      ];
      for (const n of nbs) {
        if (n >= 0 && !seen[n] && buf[n * 4 + 3] > 0) {
          seen[n] = 1;
          comp.push(n);
        }
      }
    }
    if (comp.length <= 28 && maxLum <= 85) {
      for (const idx of comp) {
        const p = idx * 4;
        buf[p] = 0; buf[p + 1] = 0; buf[p + 2] = 0; buf[p + 3] = 0;
      }
    }
  }

  // Smooth 1px anti-aliasing edge against backdrop
  const soften = [];
  for (let y = 1; y < ch - 1; y++) {
    for (let x = 1; x < cw - 1; x++) {
      const idx = y * cw + x;
      const p = idx * 4;
      if (buf[p + 3] === 0) continue;
      const touchesZero =
        buf[(idx - 1) * 4 + 3] === 0 ||
        buf[(idx + 1) * 4 + 3] === 0 ||
        buf[(idx - cw) * 4 + 3] === 0 ||
        buf[(idx + cw) * 4 + 3] === 0;
      if (!touchesZero) continue;
      const r = buf[p], g = buf[p + 1], b = buf[p + 2];
      const max = Math.max(r, g, b);
      if (max <= 24) {
        soften.push([p, 0.35]);
      } else if (max <= 38) {
        soften.push([p, 0.65]);
      }
    }
  }
  for (const [p, mult] of soften) {
    buf[p + 3] = Math.round(buf[p + 3] * mult);
  }

  const b = tightBounds(buf, cw, ch, 28);
  if (!b) return null;
  return { buf, cw, ch, ...b };
}

function decodeGifFrames(gifPath, removeExteriorBlack) {
  const bytes = fs.readFileSync(gifPath);
  const reader = new GifReader(bytes);
  const w = reader.width;
  const h = reader.height;
  const count = reader.numFrames();
  const cells = [];

  for (let i = 0; i < count; i++) {
    const rgba = new Uint8Array(w * h * 4);
    reader.decodeAndBlitFrameRGBA(i, rgba);
    if (removeExteriorBlack) {
      stripExteriorBlackBackground(rgba, w, h);
    }
    const b = tightBounds(rgba, w, h, 24);
    if (!b) throw new Error(`Empty GIF frame ${i} in ${gifPath}`);
    cells.push({ buf: rgba, cw: w, ch: h, ...b });
  }
  return { cells, count, srcW: w, srcH: h };
}

function assertCleanCorners(png, label) {
  const { width: w, height: h, data: d } = png;
  for (const [cx, cy] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) {
    if (d[(cy * w + cx) * 4 + 3] !== 0) {
      throw new Error(`Corner (${cx},${cy}) not transparent in ${label}`);
    }
  }
}

function writeSequence(id, label, cells, scale, loop, frameMs, priority, manifest, roles = null) {
  const seqDir = path.join(OUT_ROOT, id);
  fs.mkdirSync(seqDir, { recursive: true });
  const framePaths = [];
  for (let i = 0; i < cells.length; i++) {
    const png = normalizeToUniformCanvas(cells[i], scale);
    const fileName = `frame_${String(i).padStart(2, '0')}.png`;
    assertCleanCorners(png, `${id}/${fileName}`);
    fs.writeFileSync(path.join(seqDir, fileName), PNG.sync.write(png));
    framePaths.push(`/companion/${id}/${fileName}`);
  }
  manifest.sequences[id] = {
    id,
    label,
    frames: framePaths,
    ...(roles ? { roles } : {}),
    frameCount: framePaths.length,
    frameDurationMs: frameMs,
    loop,
    priority,
    canvasWidth: OUT_W,
    canvasHeight: OUT_H,
    scaleFactor: Math.round(scale * 1000) / 1000,
  };
  return framePaths.length;
}

function main() {
  const manifest = {
    version: 3,
    character: {
      name: 'ORACULUM Companion',
      hoodAlwaysUp: true,
      canvasWidth: OUT_W,
      canvasHeight: OUT_H,
      targetCatHeightPx: TARGET_CAT_H,
      bottomBaselinePx: OUT_H - BOTTOM_MARGIN,
    },
    sequences: {},
  };

  let total = 0;

  // 1. High-resolution transparent Idle GIF -> 9 crisp 480x300 PNG frames (canonical reference)
  const idleGif = decodeGifFrames(IDLE_GIF_PATH, false);
  const idleRefH = idleGif.cells[0].maxY - idleGif.cells[0].minY + 1;
  const idleScale = TARGET_CAT_H / idleRefH;
  total += writeSequence('idle_hd', 'Idle (HD Canonical Seated)', idleGif.cells, idleScale, true, 260, 10, manifest);
  console.log(`[idle_hd] ${idleGif.count} frames from ${idleGif.srcW}x${idleGif.srcH} GIF (refH=${idleRefH}, scale=${idleScale.toFixed(3)})`);

  // 2. High-resolution Walk Cycle GIF -> border-flood-fill #000000 background -> 12 crisp 480x300 PNG frames
  const walkGif = decodeGifFrames(WALK_GIF_PATH, true);
  const walkHeights = walkGif.cells.map((c) => c.maxY - c.minY + 1).sort((a, b) => a - b);
  const walkRefH = walkHeights[Math.floor(walkHeights.length / 2)];
  const walkScale = TARGET_CAT_H / walkRefH;
  total += writeSequence('walk_hd', 'Walk Cycle (HD 4-Legged)', walkGif.cells, walkScale, true, 85, 30, manifest);
  console.log(`[walk_hd] ${walkGif.count} frames from ${walkGif.srcW}x${walkGif.srcH} GIF (refH=${walkRefH}, scale=${walkScale.toFixed(3)})`);

  // 3. Curated high-res canonical sprite sheet (stretch, notice, pet, cuddle, purr, play, jump, catch/celebrate)
  // Scaled strictly using r0c0 (upright seated reference cat from the SAME sheet) so proportions NEVER drift!
  const sheet = PNG.sync.read(fs.readFileSync(SHEET_PATH));
  const refCell = extractSheetCell(
    sheet,
    SHEET_COL_SPLITS[0],
    SHEET_ROW_SPLITS[0],
    SHEET_COL_SPLITS[1],
    SHEET_ROW_SPLITS[1]
  );
  if (!refCell) throw new Error('Could not extract canonical r0c0 reference from sprite sheet');
  const sheetRefH = refCell.maxY - refCell.minY + 1;
  const sheetScale = TARGET_CAT_H / sheetRefH;

  const curatedCells = [];
  const roles = [];
  for (const spec of CURATED_SHEET_FRAMES) {
    const cell = extractSheetCell(
      sheet,
      SHEET_COL_SPLITS[spec.col],
      SHEET_ROW_SPLITS[spec.row],
      SHEET_COL_SPLITS[spec.col + 1],
      SHEET_ROW_SPLITS[spec.row + 1]
    );
    if (!cell) throw new Error(`Empty curated cell r${spec.row}c${spec.col} (${spec.role})`);
    curatedCells.push(cell);
    roles.push(spec.role);
    console.log(
      `  [sheet_hd:${curatedCells.length - 1}] ${spec.role} (r${spec.row}c${spec.col}) bbox=${cell.maxX - cell.minX + 1}x${cell.maxY - cell.minY + 1}`
    );
  }
  total += writeSequence(
    'sheet_hd',
    'Curated HD Expressions & Play Poses',
    curatedCells,
    sheetScale,
    false,
    220,
    55,
    manifest,
    roles
  );
  console.log(`[sheet_hd] ${curatedCells.length} curated frames from ${sheet.width}x${sheet.height} sheet (refH=${sheetRefH}, scale=${sheetScale.toFixed(3)})`);

  const manifestDir = path.join(OUT_ROOT, 'manifest');
  fs.mkdirSync(manifestDir, { recursive: true });
  fs.writeFileSync(path.join(manifestDir, 'animations.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`Done! Generated ${total} crisp uniform ${OUT_W}x${OUT_H} HD transparent PNG frames (manifest v3, 0 opaque corners).`);
}

main();
