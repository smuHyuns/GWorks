'use strict';

const { app, BrowserWindow, dialog, ipcMain, Menu, shell, session } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { Workspace, FILE_NAME } = require('./store.cjs');
const { createUpdates } = require('./updates.cjs');

const page = path.join(__dirname, 'ui', 'index.html');
const pageURL = pathToFileURL(page).href;
const isMac = process.platform === 'darwin';
let win, db, profile;
let closing = false;
let ready = false;

function remember(folder) {
  const temp = profile + '.tmp';
  fs.writeFileSync(temp, JSON.stringify({ folder }), { mode: 0o600, flush: true });
  fs.renameSync(temp, profile);
}

function activate(next) {
  try {
    remember(next.folder);
  } catch (e) {
    next.close();
    throw e;
  }
  const previous = db;
  db = next;
  previous?.close();
}

function startStorage() {
  const base = app.getPath('userData');
  profile = path.join(base, 'storage.json');
  let folder = path.join(base, 'data');
  try {
    const newProfile = !fs.existsSync(profile);
    if (newProfile) fs.mkdirSync(folder, { recursive: true });
    else folder = JSON.parse(fs.readFileSync(profile, 'utf8')).folder;
    activate(new Workspace(folder, newProfile));
    return true;
  } catch (e) {
    while (true) {
      const answer = dialog.showMessageBoxSync({
        type: 'warning',
        title: 'GWorks',
        message: '저장 폴더를 열 수 없습니다.',
        detail: `${folder}\n${e.message}\n\n외장 드라이브 연결과 쓰기 권한을 확인하거나 기존 gworks.sqlite가 있는 폴더를 선택하세요.`,
        buttons: ['기존 폴더 선택', '종료'],
        cancelId: 1,
      });
      if (answer !== 0) return false;
      const pick = dialog.showOpenDialogSync({ properties: ['openDirectory'] });
      if (!pick) return false;
      folder = pick[0];
      try {
        activate(new Workspace(folder));
        return true;
      } catch (error) {
        e = error;
      }
    }
  }
}

function switchFolder() {
  const pick = dialog.showOpenDialogSync(win, {
    title: 'GWorks 데이터 폴더 선택',
    properties: ['openDirectory', 'createDirectory'],
  });
  if (!pick) return null;
  const folder = fs.realpathSync(pick[0]);
  if (path.relative(db.folder, folder) === '') return null;
  const existing = fs.existsSync(path.join(folder, FILE_NAME));
  const choice = dialog.showMessageBoxSync(win, {
    type: 'question',
    title: '저장 폴더 변경',
    message: existing ? '이 폴더의 GWorks 데이터를 열까요?' : '이 폴더를 어떻게 사용할까요?',
    detail:
      folder +
      '\n\n' +
      (existing ? '두 폴더의 데이터는 합쳐지지 않습니다. ' : '') +
      '원래 폴더의 파일은 남겨두고 앞으로 선택한 폴더에 저장합니다.',
    buttons: existing ? ['기존 데이터 열기', '취소'] : ['현재 데이터 복사', '빈 작업 공간 만들기', '취소'],
    defaultId: 0,
    cancelId: existing ? 1 : 2,
  });
  if (choice < 0 || choice >= (existing ? 1 : 2)) return null;
  const next = existing ? new Workspace(folder) : choice === 0 ? db.copyTo(folder) : new Workspace(folder, true);
  activate(next);
  return db.read();
}

function saveAs({ name, bytes }) {
  if (typeof name !== 'string' || !(bytes instanceof Uint8Array)) throw new Error('잘못된 내보내기 요청입니다.');
  const safe = name.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').replace(/[ .]+$/, '') || 'GWorks';
  const dest = dialog.showSaveDialogSync(win, { defaultPath: path.join(app.getPath('downloads'), safe) });
  if (!dest) return false;
  if (fs.existsSync(dest)) {
    const real = fs.realpathSync(dest);
    if ([db.file, profile].some((file) => path.relative(file, real) === '') || /\.sqlite(-.*)?$/i.test(real)) {
      throw new Error('저장소 파일을 덮어쓸 수 없습니다.');
    }
  }
  fs.writeFileSync(dest, bytes, { flush: true });
  return true;
}

function trusted(e) {
  return (
    e.sender === win?.webContents &&
    e.senderFrame === win.webContents.mainFrame &&
    e.senderFrame.url.split('#')[0] === pageURL
  );
}

function registerIPC() {
  const actions = {
    ...createUpdates({
      version: app.isPackaged ? app.getVersion() : require('../package.json').version,
      platform: process.platform,
      arch: isMac && app.runningUnderARM64Translation ? 'arm64' : process.arch,
      openExternal: (url) => shell.openExternal(url),
    }),
    read: () => db.read(),
    save: (data) => db.save(data),
    putFile: (data) => db.putFile(data),
    getFile: (id) => db.getFile(id),
    prune: () => db.prune(),
    replace: (data) => db.replace(data),
    revert: () => db.revert(),
    showFolder: () => shell.showItemInFolder(db.file),
    switchFolder,
    saveAs,
  };
  for (const [name, handler] of Object.entries(actions)) {
    ipcMain.handle('gw:' + name, (event, data) => {
      if (!trusted(event)) throw new Error('Invalid sender');
      return handler(data);
    });
  }
  ipcMain.on('gw:ready', (event) => {
    if (trusted(event)) ready = true;
  });
  ipcMain.on('gw:closed', (event, saved) => {
    if (!trusted(event) || !closing) return;
    if (!saved) {
      closing = false;
      dialog.showErrorBox(
        'GWorks',
        '저장하지 못한 내용이 있습니다. 작업을 마친 후 다시 시도하거나 ZIP으로 내보내세요.',
      );
      return;
    }
    win.destroy();
  });
}

function createWindow() {
  ready = false;
  closing = false;
  win = new BrowserWindow({
    title: 'GWorks',
    width: 1440,
    height: 900,
    minWidth: 480,
    minHeight: 560,
    backgroundColor: '#f7f8fb',
    show: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, '../assets/GWorks.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webviewTag: false,
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.on('will-attach-webview', (e) => e.preventDefault());
  win.once('ready-to-show', () => win.show());
  win.on('close', (e) => {
    if (!ready || win.webContents.isCrashed()) return;
    e.preventDefault();
    if (closing) return;
    closing = true;
    win.webContents.send('gw:closing');
  });
  win.on('closed', () => {
    win = null;
  });
  win.loadFile(page);
}

function start() {
  app.setName('GWorks');
  if (!app.requestSingleInstanceLock()) return app.quit();
  app.on('second-instance', () => {
    if (win?.isMinimized()) win.restore();
    win?.show();
    win?.focus();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => db?.close());
  app
    .whenReady()
    .then(() => {
      if (!startStorage()) return app.quit();
      session.defaultSession.setPermissionRequestHandler((web, permission, cb) => cb(false));
      session.defaultSession.webRequest.onBeforeRequest(
        { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
        (details, cb) => cb({ cancel: true }),
      );
      Menu.setApplicationMenu(
        isMac ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null,
      );
      registerIPC();
      createWindow();
    })
    .catch((error) => {
      dialog.showErrorBox('GWorks', error.message);
      app.quit();
    });
}

start();
