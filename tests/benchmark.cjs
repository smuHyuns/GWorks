'use strict';
// Run the same synthetic workload before and after a change. No user data is read.
const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { Workspace } = require('../src/store.cjs');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gworks-bench-'));
app.setPath('userData', profile);
// Keep startup independent of GitHub and connection speed.
global.fetch = async () => Response.json({ tag_name: 'v0.0.0', draft: false, prerelease: false, assets: [] });
const folder = path.join(profile, 'data');
fs.mkdirSync(folder);

function makeItems() {
  const items = [];
  const day = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-');
  };
  for (let i = 0; i < 100; i++) {
    items.push({ type: 'project', id: 'p' + i, name: '프로젝트 ' + i, icon: i % 3, color: i % 4, created: i });
  }
  for (let i = 0; i < 5000; i++) {
    const start = day((i % 360) - 180);
    const t = {
      type: 'task',
      id: 't' + i,
      pid: 'p' + ((i + Math.floor(i / 100)) % 100),
      title: '작업 ' + i,
      kind: i % 3 ? 'work' : 'todo',
      status: i === 1 || i === 2 || i === 4 ? 'doing' : i % 5 ? 'plan' : 'done',
      start,
      end: i % 17 ? start : day((i % 360) - 176),
      created: i,
      updated: i,
      doneAt: i % 5 ? null : start,
      body: [{ id: 'b' + i, t: 't', v: '기획서에 들어갈 내용을 정리합니다. '.repeat(8) }],
      subs: [{ id: 's' + i, name: '내용 확인', done: false }],
      files: [],
    };
    items.push(t);
    if (i % 5 === 0) {
      items.push({
        id: 'd' + i,
        type: 'doc',
        taskId: t.id,
        title: '부록 ' + i,
        body: [{ id: 'c' + i, t: 't', v: '세부 자료와 그림 '.repeat(12) }],
      });
    }
  }
  return items;
}

const items = makeItems();
const seed = new Workspace(folder, true);
seed.save({ items, deleted: [] });
seed.replace({ items, files: [] });
seed.close();

function median(op) {
  const samples = [];
  for (let n = 0; n < 11; n++) {
    const start = performance.now();
    op(n);
    if (n > 1) samples.push(performance.now() - start);
  }
  return +samples.sort((a, b) => a - b)[4].toFixed(2);
}

let bytes;
const openMs = median(() => {
  const db = new Workspace(folder);
  const data = db.read();
  db.close();
  bytes ??= Buffer.byteLength(JSON.stringify(data));
});
console.log('100 projects / 5000 tasks / 1000 docs + restore point');
console.log('Open and read (ms):', openMs, 'Snapshot (JSON bytes):', bytes);

// Time the renderer synchronously, excluding network, process launch and painting.
function measureViews(median) {
  const dashboard = median(() => {
    _ix = null;
    renderSide();
    renderMain();
  });
  const projects = median(() => V.projects());
  S.route.view = 'search';
  const search = median((n) => {
    S.q = '부록 ' + (800 + n);
    renderMain();
  });
  return { dashboard, projects, search };
}

const timer = setTimeout(() => app.exit(1), 60000);
ipcMain.once('gw:ready', async () => {
  const win = BrowserWindow.getAllWindows()[0];
  try {
    console.log('Median (ms):', await win.webContents.executeJavaScript('(' + measureViews + ')(' + median + ')'));
    win.close();
  } catch (err) {
    console.error(err);
    app.exit(1);
  }
});
app.on('quit', () => {
  clearTimeout(timer);
  try {
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 2 });
  } catch {}
});
require('../src/main.cjs');
