import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BASE_4CM_DIPS,
  REALM_ACTIVITIES,
  advancePettingProgress,
  clampSizeScale,
  clampWindowToWorkArea,
  computePhysicalSizePx,
  getRealmActivityDescriptor,
  resolveHoodState,
} from '../companionStateMachine.ts';
import {
  COMPANION_STATES,
  HD_SEQUENCE_FRAME_COUNTS,
  canInterruptState,
  computeNotificationTargetPos,
  getAnimationForState,
  getFrameUrl,
  pickNextEngineIdleState,
  stepCompanionLocomotion,
} from '../companionAnimationEngine.ts';

const ALLOWED_HD_SEQUENCES = new Set(['idle_hd', 'walk_hd', 'sheet_hd']);

// 1. All curated states map ONLY to crisp HD sequences (zero blurry 60px atlas references!)
for (const state of COMPANION_STATES) {
  const def = getAnimationForState(state, 'observatory');
  assert.ok(def.frameIndices.length > 0, `State ${state} must have frames`);
  assert.ok(def.frameDurationMs >= 60);
  assert.ok(
    ALLOWED_HD_SEQUENCES.has(def.sequence),
    `State ${state} must use curated HD sequence, got ${def.sequence}`
  );
  const url = getFrameUrl(def.sequence, def.frameIndices[0]);
  assert.ok(url.startsWith('/companion/') && url.endsWith('.png'));
}

// 2. Priority & interruption rules
assert.equal(canInterruptState('idle', 'pet'), true);
assert.equal(canInterruptState('walk', 'dragged'), true);
assert.equal(canInterruptState('dragged', 'pet'), false);
assert.equal(canInterruptState('dragged', 'idle'), true);
assert.equal(canInterruptState('cuddle', 'idle'), false);
assert.equal(canInterruptState('realm_activity', 'notification_reaction'), true);

// 3. Strict character rule: hoodie ALWAYS remains UP & no realm prefers hood down
assert.equal(resolveHoodState(), 'up');
for (const r of Object.values(REALM_ACTIVITIES)) {
  assert.equal(r.prefersHoodDown, false, `Realm ${r.realm} must keep hood UP`);
}

// 4. Calm defaults in seed.ts: NO automatic cursor following, NO wandering
const seedSrc = fs.readFileSync(path.resolve('src/data/seed.ts'), 'utf8');
assert.ok(seedSrc.includes('cursorTracking: false'), 'seed must disable cursorTracking by default');
assert.ok(seedSrc.includes('followCursorMovement: false'), 'seed must disable followCursorMovement by default');
assert.ok(seedSrc.includes('allowWandering: false'), 'seed must disable allowWandering by default');
assert.ok(seedSrc.includes("idleFrequency: 'calm'"), 'seed must default idleFrequency to calm');

// 5. Physical ~4 cm sizing & DPI scaling for uniform 480x300 stage
assert.equal(BASE_4CM_DIPS, 151);
const szDefault = computePhysicalSizePx(1.0, 1.25);
assert.equal(szDefault.catHeightPx, 151);
assert.equal(szDefault.approxCm, 4.0);
assert.equal(szDefault.stageHeightPx, 236);
assert.equal(szDefault.stageWidthPx, 378);
assert.equal(szDefault.backingHeightPx, 295);
assert.equal(clampSizeScale(0.2), 0.75);
assert.equal(clampSizeScale(3.0), 1.4);

// 6. Notification walk-out target computation stays inside work area
const rightCornerTarget = computeNotificationTargetPos({
  restingX: 1400,
  restingY: 800,
  itemWidth: 400,
  itemHeight: 236,
  workArea: { x: 0, y: 0, width: 1920, height: 1040 },
  offsetPx: 148,
});
assert.equal(rightCornerTarget.x, 1252);
assert.equal(rightCornerTarget.y, 800);

const leftCornerTarget = computeNotificationTargetPos({
  restingX: 16,
  restingY: 800,
  itemWidth: 400,
  itemHeight: 236,
  workArea: { x: 0, y: 0, width: 1920, height: 1040 },
  offsetPx: 148,
});
assert.equal(leftCornerTarget.x, 164);
assert.equal(leftCornerTarget.y, 800);

// 7. Deliberate 4-legged walking physics (smooth walk, exact arrival at resting position)
const walkStep = stepCompanionLocomotion({
  state: { x: 500, y: 100, vx: 0, vy: 0, facing: 'right' },
  targetX: 352,
  targetY: 100,
  dtSec: 0.016,
  stopRadiusPx: 6,
});
assert.equal(walkStep.mode, 'walk');
assert.equal(walkStep.arrived, false);
assert.equal(walkStep.next.facing, 'left');
assert.ok(walkStep.next.x < 500 && walkStep.next.x > 460, 'Should walk smoothly, never teleport');

const arrivedHome = stepCompanionLocomotion({
  state: { x: 102, y: 100, vx: 10, vy: 0, facing: 'left' },
  targetX: 100,
  targetY: 100,
  dtSec: 0.016,
  stopRadiusPx: 6,
});
assert.equal(arrivedHome.mode, 'idle');
assert.equal(arrivedHome.arrived, true);
assert.equal(arrivedHome.next.x, 100, 'Snaps cleanly to exact resting X');
assert.equal(arrivedHome.next.y, 100, 'Snaps cleanly to exact resting Y');

// 8. Continuous petting progression (idle -> petting -> purring)
let pet = advancePettingProgress(0, 300, true);
assert.equal(pet.state, 'petting');
pet = advancePettingProgress(pet.energy, 400, true);
pet = advancePettingProgress(pet.energy, 400, true);
assert.equal(pet.state, 'purring');

// 9. Multi-monitor work area clamping
const monitors = [
  { x: 0, y: 0, width: 1920, height: 1040 },
  { x: 1920, y: 0, width: 1920, height: 1040 },
];
assert.deepEqual(clampWindowToWorkArea(-50, 2000, 300, 200, monitors), { x: 0, y: 840 });
assert.deepEqual(clampWindowToWorkArea(5000, 100, 300, 200, monitors), { x: 3540, y: 100 });

// 10. Calm idle engine stays seated upright most of the time and never randomly triggers realm activities
assert.equal(
  pickNextEngineIdleState({
    current: 'idle',
    realm: 'observatory',
    isQuietWorkSession: false,
    realmActivitiesEnabled: true,
    roll: 0.5,
  }),
  'idle'
);
assert.equal(
  pickNextEngineIdleState({
    current: 'idle',
    realm: 'observatory',
    isQuietWorkSession: true,
    realmActivitiesEnabled: true,
    roll: 0.9,
  }),
  'sleep'
);

// 11. All 8 realm activities exist & stay on curated HD sequences
const realms = [
  'observatory', 'scriptorium', 'almanac', 'sanctuary',
  'academy', 'athenaeum', 'treasury', 'guild',
] as const;
assert.equal(Object.keys(REALM_ACTIVITIES).length, 8);
for (const r of realms) {
  const def = getAnimationForState('realm_activity', r);
  assert.ok(ALLOWED_HD_SEQUENCES.has(def.sequence), `Realm ${r} must use curated HD sequence`);
  assert.equal(def.loop, false, `Realm ${r} activity must return cleanly to idle`);
  assert.equal(getRealmActivityDescriptor(r).realm, r);
}

// 12. Manifest v3 contains ONLY the 30 audited crisp uniform 480x300 HD PNG frames
const manifestPath = path.resolve('public/companion/manifest/animations.json');
assert.ok(fs.existsSync(manifestPath), 'animations.json manifest must exist');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
assert.equal(manifest.version, 3);
assert.equal(manifest.character.hoodAlwaysUp, true);
assert.equal(manifest.character.canvasWidth, 480);
assert.equal(manifest.character.canvasHeight, 300);
assert.deepEqual(Object.keys(manifest.sequences).sort(), ['idle_hd', 'sheet_hd', 'walk_hd']);

let fileCount = 0;
for (const [id, seq] of Object.entries(manifest.sequences) as Array<[string, { frames: string[] }]>) {
  const expectedCount = HD_SEQUENCE_FRAME_COUNTS[id as keyof typeof HD_SEQUENCE_FRAME_COUNTS];
  assert.equal(seq.frames.length, expectedCount, `Unexpected frame count in ${id}`);
  for (const frameUrl of seq.frames) {
    const abs = path.resolve('public', frameUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(abs), `Missing sprite frame: ${abs}`);
    const hdr = fs.readFileSync(abs).subarray(0, 24);
    assert.equal(hdr.readUInt32BE(16), 480, `Frame width must be 480: ${abs}`);
    assert.equal(hdr.readUInt32BE(20), 300, `Frame height must be 300: ${abs}`);
    fileCount++;
  }
}
assert.equal(fileCount, 30);

console.log('All Refined Desktop Cat Companion HD engine, calm-behaviour, notification-walk, and 30-frame manifest v3 tests passed.');
