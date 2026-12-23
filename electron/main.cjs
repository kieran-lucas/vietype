const { app, BrowserWindow, Menu, nativeTheme, screen, session, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const isDev = Boolean(process.env.VITE_DEV_SERVER_URL);

// Strict CSP for the packaged app (everything is local, no network needed).
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
].join('; ');

const DEFAULT_BOUNDS = { width: 1220, height: 820 };

function getWindowStatePath() {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function loadWindowState() {
  try {
    const raw = fs.readFileSync(getWindowStatePath(), 'utf8');
    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.width !== 'number' ||
      typeof parsed?.height !== 'number' ||
      parsed.width < 760 ||
      parsed.height < 600
    ) {
      return { ...DEFAULT_BOUNDS, isMaximized: false };
    }
    const state = {
      width: Math.round(parsed.width),
      height: Math.round(parsed.height),
      isMaximized: parsed.isMaximized === true,
    };
    if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
      // Ensure saved position still overlaps an active display (handles disconnected monitors).
      const displays = screen.getAllDisplays();
      const visible = displays.some(({ workArea }) => {
        const right = parsed.x + state.width;
        const bottom = parsed.y + state.height;
        return (
          right > workArea.x + 80 &&
          parsed.x < workArea.x + workArea.width - 80 &&
          bottom > workArea.y + 80 &&
          parsed.y < workArea.y + workArea.height - 80
        );
      });
      if (visible) {
        state.x = Math.round(parsed.x);
        state.y = Math.round(parsed.y);
      }
    }
    return state;
  } catch {
    return { ...DEFAULT_BOUNDS, isMaximized: false };
  }
}

function saveWindowState(win) {
  try {
    const isMaximized = win.isMaximized();
    const bounds = isMaximized ? win.getNormalBounds() : win.getBounds();
    fs.writeFileSync(
      getWindowStatePath(),
      JSON.stringify({
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
        isMaximized,
      }),
    );
  } catch {
    // Ignore write failures silently
  }
}

let mainWindow = null;

function createMainWindow() {
  const saved = loadWindowState();
  const initialBg = nativeTheme.shouldUseDarkColors ? '#0B101B' : '#F5F7FB';

  mainWindow = new BrowserWindow({
    width: saved.width,
    height: saved.height,
    x: saved.x,
    y: saved.y,
    minWidth: 760,
    minHeight: 600,
    show: false,
    title: 'ViệtKý — Đánh giá tốc độ gõ tiếng Việt',
    icon: path.join(__dirname, 'icon.png'),
    backgroundColor: initialBg,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  Menu.setApplicationMenu(null);

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow) return;
    if (saved.isMaximized) {
      mainWindow.maximize();
    }
    mainWindow.show();
  });

  let saveTimer = null;
  const scheduleSave = () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        saveWindowState(mainWindow);
      }
    }, 300);
  };
  mainWindow.on('resize', scheduleSave);
  mainWindow.on('move', scheduleSave);
  mainWindow.on('close', () => {
    if (saveTimer) clearTimeout(saveTimer);
    if (mainWindow && !mainWindow.isDestroyed()) {
      saveWindowState(mainWindow);
    }
  });

  // F11 toggles fullscreen, Ctrl +/- / 0 adjust zoom (menu is hidden, so wire them up).
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const wc = mainWindow.webContents;
    if (input.key === 'F11') {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
      event.preventDefault();
    } else if (input.control && (input.key === '=' || input.key === '+')) {
      wc.setZoomLevel(Math.min(wc.getZoomLevel() + 0.5, 3));
      event.preventDefault();
    } else if (input.control && input.key === '-') {
      wc.setZoomLevel(Math.max(wc.getZoomLevel() - 0.5, -2));
      event.preventDefault();
    } else if (input.control && input.key === '0') {
      wc.setZoomLevel(0);
      event.preventDefault();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

// Only one instance: opening the app again focuses the existing window.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    if (!isDev) {
      session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
        callback({
          responseHeaders: {
            ...details.responseHeaders,
            'Content-Security-Policy': [CSP],
          },
        });
      });
    }
    createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
