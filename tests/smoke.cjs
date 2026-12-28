'use strict';
// Launch the unmodified desktop app with a disposable local profile.
// The renderer signals readiness only after its first storage read and render.
const { app, ipcMain, BrowserWindow, nativeImage, shell } = require('electron');
const { once } = require('node:events');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gworks-test-'));
app.setPath('userData', dir);
// Exercise real update IPC without depending on GitHub or launching the user's browser.
let checks = 0;
const opened = [];
shell.openExternal = async (url) => opened.push(url);
global.fetch = async () => {
  checks++;
  if (checks === 2) throw new Error('Offline');
  return Response.json({
    tag_name: 'v' + (checks === 1 ? '99.0.0' : require('../package.json').version),
    draft: false,
    prerelease: false,
    assets: ['mac-arm64.dmg', 'mac-x64.dmg', 'windows-x64.exe'].map((file) => ({
      name: 'GWorks-99.0.0-' + file,
      state: 'uploaded',
    })),
  });
};
const { Workspace } = require('../src/store.cjs');
const folder = path.join(dir, 'data');
fs.mkdirSync(folder);
const store = new Workspace(folder, true);
store.save({
  items: [
    {
      id: 'test1',
      type: 'task',
      title: '시작 테스트',
      kind: 'work',
      status: 'doing',
      body: [{ id: 'txt', t: 't', v: '저장 테스트' }],
      subs: [],
      files: [],
      created: 1,
      updated: 1,
    },
  ],
  deleted: [],
});
const iconBytes = fs.readFileSync(path.join(__dirname, '..', 'assets', 'GWorks.png'));
store.putFile({
  id: 'icon',
  mime: 'image/png',
  bytes: iconBytes,
});
store.close();
let closed = false;
const fail = (reason) => {
  console.error(reason.stack || reason);
  app.exit(1);
};
const timeout = setTimeout(() => fail('Renderer startup or close timed out'), 20000);
app.on('web-contents-created', (e, wc) => {
  wc.on('preload-error', (event, p, err) => fail(err));
  wc.on('did-fail-load', (event, code, msg) => fail(msg));
  wc.on('console-message', (details) => {
    if (details.level === 'error' || details.level === 3) fail(details.message);
  });
});
ipcMain.once('gw:ready', async () => {
  console.log('GWorks renderer and database ready');
  const win = BrowserWindow.getAllWindows()[0];
  try {
    // Fail if the app icon regains a rectangular background at Dock size.
    const icon = nativeImage.createFromBuffer(iconBytes);
    if (icon.isEmpty()) throw new Error('Missing GWorks icon');
    const bitmap = icon.resize({ width: 64, height: 64 }).toBitmap();
    const alpha = (x, y) => bitmap[4 * (64 * y + x) + 3];
    for (let i = 0; i < 64; i++) {
      if (Math.max(alpha(0, i), alpha(i, 0), alpha(63, i), alpha(i, 63)) > 3) {
        throw new Error('The outer edge of the app icon must be transparent');
      }
    }
    if (alpha(32, 32) < 240) throw new Error('The app icon is missing its paper and G');
    console.log('App icon transparency passed');
    const checkUpdates = require('./updates-ui.cjs');
    await win.webContents.executeJavaScript('(' + checkUpdates + ')(true)');
    assert.equal(checks, 1);
    assert.deepEqual(opened, ['https://github.com/smuHyuns/GWorks/releases/tag/v99.0.0']);
    const ready = once(ipcMain, 'gw:ready');
    win.webContents.reload();
    await ready;
    await win.webContents.executeJavaScript('(' + checkUpdates + ')(false)');
    assert.equal(checks, 3);
    console.log('Update notice, opt-out, offline and retry checks passed');
    const checkViews = require('./renderer.cjs');
    await win.webContents.executeJavaScript('(' + checkViews + ')()');
    console.log('Dashboard, project, search, media and restore checks passed');
    // Keep CSS :focus testable even when CI runs this window in the background.
    const debuggerClient = win.webContents.debugger;
    debuggerClient.attach('1.3');
    try {
      await debuggerClient.sendCommand('Emulation.setFocusEmulationEnabled', { enabled: true });
      await win.webContents.executeJavaScript('(' + require('./writing.cjs') + ')()');
      await win.webContents.executeJavaScript('(' + require('./tables.cjs') + ')()');
      console.log('Table and inline code checks passed');
    } finally {
      debuggerClient.detach();
    }
    console.log('Document and task editor checks passed');
    win.close();
  } catch (error) {
    fail(error);
  }
});
ipcMain.once('gw:closed', (event, ok) => {
  closed = ok;
});
app.on('quit', () => {
  clearTimeout(timeout);
  if (!closed) return fail('Did not flush before close');
  console.log('Close handshake passed');
});
require('../src/main.cjs');
