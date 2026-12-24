'use strict';
// Launch the unmodified desktop app with a disposable local profile.
// The renderer signals readiness only after its first storage read and render.
const { app, ipcMain, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gworks-test-'));
app.setPath('userData', dir);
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
store.close();
let closed = false;
const fail = (reason) => {
  console.error(reason);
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
ipcMain.once('gw:ready', () => {
  console.log('GWorks renderer and database ready');
  setImmediate(() => BrowserWindow.getAllWindows()[0].close());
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
