const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  ipcMain,
  nativeImage,
  powerMonitor,
  screen,
} = require('electron');

const BASE_4CM_DIPS = 151;
const MIN_SCALE = 0.75;
const MAX_SCALE = 1.4;
const IS_PROD = process.argv.includes('--prod') || app.isPackaged;
const IS_SMOKE = process.argv.includes('--smoke-test');

const STATE_FILE = () => path.join(app.getPath('userData'), 'companion-state.json');

const DEFAULT_STATE = {
  sizeScale: 1,
  visible: true,
  alwaysOnTop: true,
  openAtLogin: false,
  startMinimised: false,
  x: undefined,
  y: undefined,
};

let desktopState = { ...DEFAULT_STATE };
let mainWindow = null;
let companionWindow = null;
let tray = null;
let staticServer = null;
let baseUrl = 'http://localhost:5173';
let cursorTimer = null;
let lastCursor = { x: -1, y: -1 };
let isQuitting = false;

function clampScale(scale) {
  const n = Number(scale);
  if (!Number.isFinite(n)) return 1;
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.round(n * 100) / 100));
}

function computeWindowDims(scale) {
  const safe = clampScale(scale);
  const catPx = Math.round(BASE_4CM_DIPS * safe);
  const stageH = Math.round(catPx / (192 / 300));
  const stageW = Math.round(stageH * (480 / 300));
  return {
    catPx,
    stageW,
    stageH,
    width: stageW + 220, // transparent room for optional notification bubble left of the cat
    height: stageH,
  };
}

function loadState() {
  try {
    const file = STATE_FILE();
    if (!fs.existsSync(file)) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return { ...DEFAULT_STATE, ...parsed, sizeScale: clampScale(parsed.sizeScale) };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function saveState() {
  try {
    fs.mkdirSync(path.dirname(STATE_FILE()), { recursive: true });
    fs.writeFileSync(STATE_FILE(), JSON.stringify(desktopState, null, 2), 'utf8');
  } catch {
    // Ignore disk write issues
  }
}

function clampToWorkAreas(x, y, width, height) {
  const displays = screen.getAllDisplays();
  if (!displays.length) return { x: Math.round(x), y: Math.round(y) };

  const cx = x + width / 2;
  const cy = y + height / 2;
  let best = displays[0].workArea;
  let bestDist = Infinity;

  for (const d of displays) {
    const wa = d.workArea;
    if (cx >= wa.x && cx <= wa.x + wa.width && cy >= wa.y && cy <= wa.y + wa.height) {
      best = wa;
      break;
    }
    const dist = Math.hypot(cx - (wa.x + wa.width / 2), cy - (wa.y + wa.height / 2));
    if (dist < bestDist) {
      bestDist = dist;
      best = wa;
    }
  }

  return {
    x: Math.round(Math.min(best.x + Math.max(0, best.width - width), Math.max(best.x, x))),
    y: Math.round(Math.min(best.y + Math.max(0, best.height - height), Math.max(best.y, y))),
  };
}

function getCornerPosition(width, height, corner = 'bottom-right', workArea) {
  const wa = workArea || screen.getPrimaryDisplay().workArea;
  const pad = 16;
  if (corner === 'bottom-left') return { x: Math.round(wa.x + pad), y: Math.round(wa.y + wa.height - height - pad) };
  if (corner === 'top-left') return { x: Math.round(wa.x + pad), y: Math.round(wa.y + pad) };
  if (corner === 'top-right') return { x: Math.round(wa.x + wa.width - width - pad), y: Math.round(wa.y + pad) };
  return {
    x: Math.round(wa.x + wa.width - width - pad),
    y: Math.round(wa.y + wa.height - height - pad),
  };
}

function getDefaultCompanionPosition(width, height) {
  return getCornerPosition(width, height, 'bottom-right');
}

function createTrayIcon() {
  // Simple 16x16 midnight-indigo & charcoal cat silhouette data URL
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
    <circle cx="16" cy="16" r="15" fill="#182544" stroke="#E2C98F" stroke-width="1.5"/>
    <path d="M9 12L8 5l6 4h4l6-4-1 7c2 2 2 7-1 10-3 3-9 3-12 0-3-3-3-8-1-10Z" fill="#2F2C35" stroke="#CBD4EC" stroke-width="1"/>
    <circle cx="12.5" cy="16.5" r="2.2" fill="#989BA6"/>
    <circle cx="19.5" cy="16.5" r="2.2" fill="#989BA6"/>
    <circle cx="12.5" cy="16.5" r="1" fill="#19161F"/>
    <circle cx="19.5" cy="16.5" r="1" fill="#19161F"/>
  </svg>`;
  return nativeImage.createFromDataURL(`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function startDistServer() {
  const distDir = path.join(__dirname, '..', 'dist');
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      let filePath = path.join(distDir, cleanUrl === '/' ? 'index.html' : cleanUrl);
      if (!filePath.startsWith(distDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distDir, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      staticServer = server;
      resolve(`http://127.0.0.1:${addr.port}`);
    });
  });
}

function createMainWindow(route = '/observatory', startHidden = false) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (!startHidden) {
      mainWindow.show();
      mainWindow.focus();
      if (route) {
        mainWindow.loadURL(`${baseUrl}${route}`).catch(() => {});
      }
    }
    return mainWindow;
  }

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 390,
    minHeight: 600,
    show: !startHidden && !IS_SMOKE,
    backgroundColor: '#101426',
    title: 'ORACULUM — A Personal Universe',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadURL(`${baseUrl}${route}`).catch(() => {});

  mainWindow.on('close', (e) => {
    if (!isQuitting && companionWindow && !companionWindow.isDestroyed() && desktopState.visible) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  return mainWindow;
}

function createCompanionWindow() {
  const { width, height } = computeWindowDims(desktopState.sizeScale);
  const initial =
    typeof desktopState.x === 'number' && typeof desktopState.y === 'number'
      ? clampToWorkAreas(desktopState.x, desktopState.y, width, height)
      : getDefaultCompanionPosition(width, height);

  companionWindow = new BrowserWindow({
    x: initial.x,
    y: initial.y,
    width,
    height,
    transparent: true,
    frame: false,
    hasShadow: false,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: Boolean(desktopState.alwaysOnTop),
    backgroundColor: '#00000000',
    focusable: false,
    show: false, // wait for ready-to-show to eliminate initial black compositor flash on Windows!
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: true,
    },
  });

  companionWindow.once('ready-to-show', () => {
    if (desktopState.visible && !IS_SMOKE && companionWindow && !companionWindow.isDestroyed()) {
      companionWindow.showInactive();
    }
  });

  companionWindow.setIgnoreMouseEvents(true, { forward: true });
  companionWindow.loadURL(`${baseUrl}/companion`).catch(() => {});

  companionWindow.on('closed', () => {
    companionWindow = null;
  });

  return companionWindow;
}

function updateTrayMenu() {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    {
      label: 'Open ORACULUM',
      click: () => createMainWindow('/observatory', false),
    },
    {
      label: desktopState.visible ? 'Hide Cat Companion' : 'Show Cat Companion',
      click: () => {
        desktopState.visible = !desktopState.visible;
        saveState();
        if (companionWindow && !companionWindow.isDestroyed()) {
          if (desktopState.visible) companionWindow.showInactive();
          else companionWindow.hide();
        }
        updateTrayMenu();
      },
    },
    {
      label: 'Play with Star Toy',
      click: () => {
        if (companionWindow && !companionWindow.isDestroyed()) {
          if (!desktopState.visible) {
            desktopState.visible = true;
            companionWindow.showInactive();
            saveState();
          }
          companionWindow.webContents.send('companion:tray-command', 'summon-star');
        }
      },
    },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: Boolean(desktopState.alwaysOnTop),
      click: (item) => {
        desktopState.alwaysOnTop = item.checked;
        companionWindow?.setAlwaysOnTop(desktopState.alwaysOnTop);
        saveState();
      },
    },
    {
      label: 'Reset Companion Position',
      click: () => {
        if (!companionWindow || companionWindow.isDestroyed()) return;
        const b = companionWindow.getBounds();
        const next = getDefaultCompanionPosition(b.width, b.height);
        companionWindow.setPosition(next.x, next.y);
        desktopState.x = next.x;
        desktopState.y = next.y;
        saveState();
      },
    },
    { type: 'separator' },
    {
      label: 'Quit ORACULUM',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

function startCursorMonitor() {
  if (cursorTimer) return;
  cursorTimer = setInterval(() => {
    if (!companionWindow || companionWindow.isDestroyed() || !desktopState.visible) return;
    // Pause OS cursor polling when user is idle (>= 45s) to save CPU
    try {
      if (powerMonitor.getSystemIdleTime() >= 45) return;
    } catch {
      // Ignore on unsupported environments
    }

    const pt = screen.getCursorScreenPoint();
    if (pt.x === lastCursor.x && pt.y === lastCursor.y) return;
    lastCursor = pt;

    const bounds = companionWindow.getBounds();
    companionWindow.webContents.send('companion:cursor', {
      screenX: pt.x,
      screenY: pt.y,
      windowX: bounds.x,
      windowY: bounds.y,
      windowWidth: bounds.width,
      windowHeight: bounds.height,
    });
  }, 60);
}

function wireIpc() {
  ipcMain.on('companion:set-ignore-mouse', (_e, ignore, forward) => {
    if (companionWindow && !companionWindow.isDestroyed()) {
      companionWindow.setIgnoreMouseEvents(Boolean(ignore), { forward: Boolean(forward) });
    }
  });

  ipcMain.on('companion:move-by', (_e, dx, dy, persist = true) => {
    if (!companionWindow || companionWindow.isDestroyed()) return;
    const b = companionWindow.getBounds();
    const clamped = clampToWorkAreas(b.x + dx, b.y + dy, b.width, b.height);
    companionWindow.setPosition(clamped.x, clamped.y);
    if (persist) {
      desktopState.x = clamped.x;
      desktopState.y = clamped.y;
      saveState();
    }
  });

  ipcMain.handle('companion:set-position', (_e, x, y, persist = true) => {
    if (!companionWindow || companionWindow.isDestroyed()) return { x: 0, y: 0 };
    const b = companionWindow.getBounds();
    const clamped = clampToWorkAreas(x, y, b.width, b.height);
    companionWindow.setPosition(clamped.x, clamped.y);
    if (persist) {
      desktopState.x = clamped.x;
      desktopState.y = clamped.y;
      saveState();
    }
    return clamped;
  });

  ipcMain.handle('companion:get-work-area', () => {
    if (!companionWindow || companionWindow.isDestroyed()) {
      const wa = screen.getPrimaryDisplay().workArea;
      return { workArea: wa, restingX: desktopState.x ?? wa.x, restingY: desktopState.y ?? wa.y };
    }
    const b = companionWindow.getBounds();
    const display = screen.getDisplayMatching(b) || screen.getPrimaryDisplay();
    return {
      workArea: display.workArea,
      restingX: typeof desktopState.x === 'number' ? desktopState.x : b.x,
      restingY: typeof desktopState.y === 'number' ? desktopState.y : b.y,
    };
  });

  ipcMain.handle('companion:get-bounds', () => {
    if (!companionWindow || companionWindow.isDestroyed()) return { x: 0, y: 0, width: 0, height: 0 };
    return companionWindow.getBounds();
  });

  ipcMain.handle('companion:reset-position', (_e, corner) => {
    if (!companionWindow || companionWindow.isDestroyed()) return { x: 0, y: 0 };
    const b = companionWindow.getBounds();
    const next = getCornerPosition(b.width, b.height, corner || 'bottom-right');
    companionWindow.setPosition(next.x, next.y);
    desktopState.x = next.x;
    desktopState.y = next.y;
    saveState();
    return next;
  });

  ipcMain.handle('companion:get-displays', () => {
    const primaryId = screen.getPrimaryDisplay().id;
    return screen.getAllDisplays().map((d, idx) => ({
      id: d.id,
      label: d.label || `Display ${idx + 1}`,
      width: d.workArea.width,
      height: d.workArea.height,
      primary: d.id === primaryId,
    }));
  });

  ipcMain.handle('companion:move-to-monitor', (_e, displayId) => {
    if (!companionWindow || companionWindow.isDestroyed()) return { x: 0, y: 0 };
    const target = screen.getAllDisplays().find((d) => d.id === Number(displayId)) || screen.getPrimaryDisplay();
    const b = companionWindow.getBounds();
    const next = getCornerPosition(b.width, b.height, 'bottom-right', target.workArea);
    companionWindow.setPosition(next.x, next.y);
    desktopState.x = next.x;
    desktopState.y = next.y;
    desktopState.preferredMonitorId = target.id;
    saveState();
    return next;
  });

  ipcMain.on('companion:set-size-scale', (_e, scale) => {
    desktopState.sizeScale = clampScale(scale);
    saveState();
    if (!companionWindow || companionWindow.isDestroyed()) return;
    const dims = computeWindowDims(desktopState.sizeScale);
    const b = companionWindow.getBounds();
    // Anchor bottom-right corner when resizing
    const nextX = b.x + b.width - dims.width;
    const nextY = b.y + b.height - dims.height;
    const clamped = clampToWorkAreas(nextX, nextY, dims.width, dims.height);
    companionWindow.setBounds({ x: clamped.x, y: clamped.y, width: dims.width, height: dims.height });
  });

  ipcMain.on('companion:set-always-on-top', (_e, enabled) => {
    desktopState.alwaysOnTop = Boolean(enabled);
    companionWindow?.setAlwaysOnTop(desktopState.alwaysOnTop);
    saveState();
    updateTrayMenu();
  });

  ipcMain.on('companion:set-visible', (_e, visible) => {
    desktopState.visible = Boolean(visible);
    saveState();
    if (companionWindow && !companionWindow.isDestroyed()) {
      if (desktopState.visible) companionWindow.showInactive();
      else companionWindow.hide();
    }
    updateTrayMenu();
  });

  ipcMain.on('companion:set-login-item', (_e, openAtLogin) => {
    desktopState.openAtLogin = Boolean(openAtLogin);
    saveState();
    try {
      app.setLoginItemSettings({ openAtLogin: desktopState.openAtLogin });
    } catch {
      // Ignore if OS blocks login item registration
    }
  });

  ipcMain.on('app:open-main', (_e, route) => {
    createMainWindow(route || '/observatory', false);
  });

  ipcMain.on('app:quit', () => {
    isQuitting = true;
    app.quit();
  });

  ipcMain.handle('companion:get-state', () => ({ ...desktopState, isProduction: IS_PROD }));

  ipcMain.on('companion:save-prefs', (_e, patch) => {
    desktopState = { ...desktopState, ...patch, sizeScale: clampScale(patch?.sizeScale ?? desktopState.sizeScale) };
    saveState();
  });
}

function handleDisplayChange() {
  if (!companionWindow || companionWindow.isDestroyed()) return;
  const b = companionWindow.getBounds();
  const clamped = clampToWorkAreas(b.x, b.y, b.width, b.height);
  companionWindow.setPosition(clamped.x, clamped.y);
  desktopState.x = clamped.x;
  desktopState.y = clamped.y;
  saveState();
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock && !IS_SMOKE) {
  app.quit();
} else {
  app.on('second-instance', () => {
    createMainWindow('/observatory', false);
  });

  app.whenReady().then(async () => {
    desktopState = loadState();
    if (IS_PROD) {
      baseUrl = await startDistServer();
    } else if (process.env.ORACULUM_URL) {
      baseUrl = process.env.ORACULUM_URL;
    }

    wireIpc();
    createCompanionWindow();
    createMainWindow('/observatory', Boolean(desktopState.startMinimised));

    tray = new Tray(createTrayIcon());
    tray.setToolTip('ORACULUM — Desktop Companion');
    tray.on('double-click', () => createMainWindow('/observatory', false));
    updateTrayMenu();

    screen.on('display-metrics-changed', handleDisplayChange);
    screen.on('display-removed', handleDisplayChange);
    startCursorMonitor();

    if (IS_SMOKE) {
      const dims = computeWindowDims(desktopState.sizeScale);
      const b = companionWindow.getBounds();
      let transparencyAudit = null;
      try {
        await new Promise((resolve) => {
          if (companionWindow.webContents.isLoading()) {
            companionWindow.webContents.once('did-finish-load', resolve);
          } else {
            resolve();
          }
          setTimeout(resolve, 6000);
        });
        await new Promise((r) => setTimeout(r, 900));
        transparencyAudit = await companionWindow.webContents.executeJavaScript(`(() => {
          const htmlBg = getComputedStyle(document.documentElement).backgroundColor;
          const bodyBg = getComputedStyle(document.body).backgroundColor;
          const rootEl = document.getElementById('root');
          const rootBg = rootEl ? getComputedStyle(rootEl).backgroundColor : null;
          const canvas = document.querySelector('canvas');
          if (!canvas) return { htmlBg, bodyBg, rootBg, hasCanvas: false };
          const ctx = canvas.getContext('2d');
          const w = canvas.width, h = canvas.height;
          const cornerAlphas = [
            ctx.getImageData(0, 0, 1, 1).data[3],
            ctx.getImageData(w - 1, 0, 1, 1).data[3],
            ctx.getImageData(0, h - 1, 1, 1).data[3],
            ctx.getImageData(w - 1, h - 1, 1, 1).data[3],
          ];
          const data = ctx.getImageData(0, 0, w, h).data;
          let opaque = 0;
          for (let i = 3; i < data.length; i += 16) if (data[i] > 20) opaque++;
          const stage = document.querySelector('[data-anim-state]');
          return {
            htmlBg,
            bodyBg,
            rootBg,
            hasCanvas: true,
            canvasWidth: w,
            canvasHeight: h,
            cssWidth: canvas.style.width,
            cssHeight: canvas.style.height,
            cornerAlphas,
            sampledOpaquePixels: opaque,
            animState: stage ? stage.getAttribute('data-anim-state') : null,
            sequence: stage ? stage.getAttribute('data-sequence') : null,
            frameUrl: stage ? stage.getAttribute('data-frame-url') : null,
          };
        })()`);
      } catch (err) {
        transparencyAudit = { error: String(err) };
      }
      // Verify non-persistent temporary movement preserves exact saved resting coordinates
      const beforeTemp = companionWindow.getBounds();
      const savedRestingX = desktopState.x;
      const savedRestingY = desktopState.y;
      const tempTarget = clampToWorkAreas(beforeTemp.x - 120, beforeTemp.y, beforeTemp.width, beforeTemp.height);
      companionWindow.setPosition(tempTarget.x, tempTarget.y);
      const tempMovedOk = desktopState.x === savedRestingX && desktopState.y === savedRestingY;
      companionWindow.setPosition(beforeTemp.x, beforeTemp.y);

      console.log(
        JSON.stringify({
          ok: true,
          baseUrl,
          transparentWindowCreated: Boolean(companionWindow && !companionWindow.isDestroyed()),
          mainWindowCreated: Boolean(mainWindow && !mainWindow.isDestroyed()),
          companionBounds: b,
          expectedCatPx: dims.catPx,
          alwaysOnTop: companionWindow.isAlwaysOnTop(),
          workAreaCount: screen.getAllDisplays().length,
          tempMovePreservesRestingPos: tempMovedOk,
          transparencyAudit,
        })
      );
      isQuitting = true;
      setTimeout(() => app.quit(), 250);
    }
  });

  app.on('before-quit', () => {
    isQuitting = true;
    if (cursorTimer) {
      clearInterval(cursorTimer);
      cursorTimer = null;
    }
    if (staticServer) {
      staticServer.close();
      staticServer = null;
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' || isQuitting) {
      app.quit();
    }
  });
}
