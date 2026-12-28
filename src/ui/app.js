'use strict';
/* ───────── 1. 도구 ───────── */
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const LS = {
  get(k, d) {
    try {
      const v = localStorage.getItem('moa.' + k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('moa.' + k, JSON.stringify(v));
    } catch {}
  },
};
/* 화면 모드는 업무 데이터와 별도로 이 브라우저에 저장한다. */
function themeMode() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}
function themeIcon(mode) {
  const body =
    mode === 'dark'
      ? '<path d="M20.8 13.3A9 9 0 0 1 10.7 3.2 9 9 0 1 0 20.8 13.3Z"/>'
      : '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>';
  return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>';
}
function applyTheme(mode) {
  document.documentElement.dataset.theme = mode;
  const btn = $('#appearance'),
    dark = mode === 'dark';
  btn.innerHTML = themeIcon(dark ? 'light' : 'dark');
  btn.title = (dark ? '라이트' : '다크') + ' 모드로 전환';
  btn.setAttribute('aria-label', btn.title);
  $$('[data-theme-choice]').forEach((el) =>
    el.setAttribute('aria-pressed', String(mode === el.dataset.themeChoice)),
  );
}
applyTheme(themeMode());
document.addEventListener('click', (e) => {
  const btn = e.target.closest('#appearance,[data-theme-choice]');
  if (!btn) return;
  const mode = btn.dataset.themeChoice || (themeMode() === 'light' ? 'dark' : 'light');
  applyTheme(mode);
  LS.set('appearance', mode);
});
window.addEventListener('storage', (e) => {
  if (e.key === 'moa.appearance') applyTheme(LS.get('appearance', 'light') === 'dark' ? 'dark' : 'light');
});

const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/* 날짜는 모두 사용자 시간대의 'YYYY-MM-DD' 문자열로 다룬다 */
const p2 = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const pd = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d || 1);
};
const addD = (s, n) => {
  const d = pd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
const addM = (ym, n) => {
  const d = pd(ym + '-01');
  d.setMonth(d.getMonth() + n);
  return ymd(d).slice(0, 7);
};
const diffD = (a, b) => Math.round((pd(a) - pd(b)) / 864e5);
const WD = '일월화수목금토';
let TODAY = ymd(new Date());
const fD = (s) => {
  const d = pd(s);
  return (
    (d.getFullYear() === pd(TODAY).getFullYear() ? '' : d.getFullYear() + '년 ') +
    `${d.getMonth() + 1}월 ${d.getDate()}일`
  );
};
const fDw = (s) => `${fD(s)} ${WD[pd(s).getDay()]}요일`;
const fTime = (d) => `${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${p2(d.getMinutes())}`;
const fWhen = (ts, time) => {
  const d = new Date(ts),
    s = ymd(d),
    n = diffD(TODAY, s),
    day = n === 0 ? '오늘' : n === 1 ? '어제' : fD(s);
  return time ? `${day} ${fTime(d)}` : n === 0 ? fTime(d) : day;
};
const fStamp = (ts) => {
  const d = new Date(ts);
  return `${ymd(d)} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
};
const quarterOf = (s) => (s ? `${s.slice(0, 4)}-${Math.ceil(+s.slice(5, 7) / 3)}` : null);
const qLabel = (q) => (q ? `${q.slice(0, 4)}년 ${q.slice(5)}분기` : '분기 없음');
const qShort = (q) => (q.slice(0, 4) === TODAY.slice(0, 4) ? `${q.slice(5)}분기` : qLabel(q));
const fSize = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB');

const ST = { plan: '예정', doing: '진행 중', done: '완료' };
const LANGS = [
  '일반 텍스트',
  'JavaScript',
  'TypeScript',
  'Python',
  'Java',
  'Kotlin',
  'Go',
  'SQL',
  'HTML',
  'CSS',
  'JSON',
  'YAML',
  'Bash',
  'PHP',
];
const LANG_ALIAS = {
  js: 1,
  jsx: 1,
  javascript: 1,
  ts: 2,
  tsx: 2,
  typescript: 2,
  py: 3,
  python: 3,
  java: 4,
  kt: 5,
  kotlin: 5,
  go: 6,
  golang: 6,
  sql: 7,
  html: 8,
  xml: 8,
  css: 9,
  json: 10,
  yaml: 11,
  yml: 11,
  sh: 12,
  bash: 12,
  zsh: 12,
  php: 13,
};

/* 조사: 받침에 맞춰 고른다. q('이름', '을/를') → ‘이름’을 */
const jo = (w, pair) => {
  const [a, b] = pair.split('/'),
    c = String(w).trim().slice(-1),
    n = c.charCodeAt(0) - 0xac00;
  return (n >= 0 && n < 11172 ? n % 28 : /[013678lmnr]/i.test(c)) ? a : b;
};
const qj = (w, pair) => `‘${w}’${jo(w, pair)}`;

/* ───────── 2. 상태 ───────── */
const S = {
  items: new Map(),
  fileReads: new Map(),
  urls: new Map(),
  draft: null,
  draftMode: 'write',
  imp: null,
  route: { view: 'dash', arg: null, item: null, full: false },
  hist: [],
  hi: -1,
  day: TODAY,
  month: TODAY.slice(0, 7),
  year: +TODAY.slice(0, 4),
  urgent: null,
  q: '',
  tmp: {},
  more: {},
  layout: LS.get('layout', 'board'),
  wf: 'all',
  star: false,
  exp: new Set(LS.get('exp', [])),
  openCard: new Set(),
  openDesc: new Set(),
  sec: new Set(),
  openDone: new Set(),
  dk: 'all',
  dg: LS.get('doneGroup', 'day'),
  db: LS.get('doneBasis', 'set'),
  dy: +TODAY.slice(0, 4),
  dq: 0,
  po: LS.get('projOrder', 'new'),
  pmClosed: new Set(),
  save: 'ok',
  saveWhy: '',
  file: '',
  before: null,
  zipTrash: true,
  drawer: false,
};
const get = (id) => (S.draft && S.draft.id === id ? S.draft : S.items.get(id));

/* 색인: 렌더링할 때 한 번 만들고, 데이터가 바뀌면 버린다 */
let _ix = null;
function ix() {
  if (_ix) return _ix;
  const o = {
    projects: [],
    works: [],
    todos: [],
    docs: [],
    kids: new Map(),
    trash: [],
    byProject: new Map(),
    quarters: new Map(),
    done: 0,
    searchText: new Map(),
  };
  for (const it of S.items.values()) {
    if (it.type === 'project') o.projects.push(it);
    else if (it.deleted) o.trash.push(it);
    else if (it.type === 'task') {
      const key = pidOf(it) || 'none';
      if (!o.byProject.has(key)) o.byProject.set(key, { works: [], todos: [] });
      const list = it.kind === 'work' ? 'works' : 'todos';
      o[list].push(it);
      o.byProject.get(key)[list].push(it);
      if (it.status === 'done') o.done++;
      const q = qOf(it);
      if (q) o.quarters.set(q, (o.quarters.get(q) || 0) + 1);
    } else if (it.type === 'doc') {
      const k = it.parentId || it.taskId;
      if (!o.kids.has(k)) o.kids.set(k, []);
      o.kids.get(k).push(it);
    }
  }
  for (const a of o.kids.values()) a.sort((a, b) => a.order - b.order);
  /* 살아 있는 업무에서 닿을 수 있는 문서만 센다 */
  const walk = (id) =>
    (o.kids.get(id) || []).forEach((d) => {
      o.docs.push(d);
      walk(d.id);
    });
  if (o.kids.size) {
    for (const t of o.works) walk(t.id);
    for (const t of o.todos) walk(t.id);
  }
  o.projects.sort((a, b) => a.created - b.created);
  o.trash.sort((a, b) => b.deleted - a.deleted);
  return (_ix = o);
}
const projectTasks = (id) => ix().byProject.get(id) || { works: [], todos: [] };
const kids = (id) => ix().kids.get(id) || [];
const allDocs = (id) => kids(id).flatMap((d) => [d, ...allDocs(d.id)]);
const byDue = (a, b) =>
  (a.end || '9999').localeCompare(b.end || '9999') || (b.star ? 1 : 0) - (a.star ? 1 : 0) || a.created - b.created;
const byDone = (a, b) => (b.doneAt || '').localeCompare(a.doneAt || '') || b.updated - a.updated;
const srcOf = (t) => (t.src ? S.items.get(t.src.taskId) : null);
const pidOf = (t) => {
  const s = srcOf(t);
  const p = s ? s.pid : t.pid;
  return p && S.items.has(p) ? p : null;
};
const projOf = (t) => S.items.get(pidOf(t));
const qOf = (t) => (t.qFixed ? t.q : quarterOf(t.start));
const lastDay = (t) => t.end || t.start;
const onDay = (t, d) => t.start && t.start <= d && d <= lastDay(t);
const nameOf = (t) => t.title.trim() || '제목 없음';
const prog = (t) => (t.subs.length ? [t.subs.filter((s) => s.done).length, t.subs.length] : null);
const taskOfDoc = (d) => get(d.taskId);
const blockValue = (b) => (b.t === 'table' ? TableGrid.text(b) : b.t === 'img' ? b.cap : b.v);
const plain = (body) => (body || []).map(blockValue).filter(Boolean).join('\n');
const hasBody = (body) => (body || []).some((b) => b.t !== 't' || b.style || (b.v || '').trim());

const urgentSets = () => {
  const index = ix();
  if (index.urgent) return index.urgent;
  const { works, todos } = index,
    live = works.filter((t) => t.status !== 'done');
  index.urgent = {
    late: live.filter((t) => t.end && t.end < TODAY).sort(byDue),
    missed: todos
      .filter((t) => t.status !== 'done' && lastDay(t) < TODAY)
      .sort((a, b) => lastDay(b).localeCompare(lastDay(a)) || a.created - b.created),
    today: live.filter((t) => t.end === TODAY).sort(byDue),
  };
  return index.urgent;
};

const native = window.gworks;
const updates = {
  auto: LS.get('autoCheckUpdates', true) === true,
  checking: false,
  failed: false,
  release: null,
};
const dirty = new Set(),
  gone = new Set();
let saveT,
  saving = null,
  busy = false,
  pendingFiles = 0,
  fileEpoch = 0;

function whyFail(err) {
  return /full|ENOSPC/i.test(err?.message)
    ? '저장 공간이 부족합니다.'
    : '저장 폴더 연결과 쓰기 권한을 확인하세요.';
}
function loadWorkspace(data) {
  fileEpoch++;
  for (const url of S.urls.values()) URL.revokeObjectURL(url);
  S.urls.clear();
  S.fileReads.clear();
  S.items = new Map(data.items.map((it) => [it.id, it]));
  S.file = data.file;
  S.before = data.before;
  _ix = null;
  S.draft = null;
  S.q = '';
  S.tmp = {};
  S.imp = null;
  for (const e of editors.values()) e.rich.reset();
  editors.clear();
  undoStacks.clear();
  inlineClip = blockClip = null;
  S.openDesc.clear();
  S.sec.clear();
  S.urgent = null;
  S.openCard.clear();
  S.openDone.clear();
  dirty.clear();
  gone.clear();
}
async function flush() {
  clearTimeout(saveT);
  if (saving) return saving;
  saving = drainChanges();
  try {
    return await saving;
  } finally {
    saving = null;
  }
}
async function drainChanges() {
  while (dirty.size || gone.size) {
    const items = Array.from(dirty, (id) => S.items.get(id)).filter(Boolean);
    const deleted = [...gone];
    dirty.clear();
    gone.clear();
    setSave('saving');
    try {
      await native.save({ items, deleted });
    } catch (err) {
      for (const it of items) if (S.items.has(it.id)) dirty.add(it.id);
      for (const id of deleted) if (!S.items.has(id)) gone.add(id);
      setSave('fail', whyFail(err));
      render();
      return false;
    }
  }
  const failed = S.save === 'fail';
  setSave('ok');
  if (failed) render();
  return true;
}
async function switchData(action, message) {
  if (busy || pendingFiles) {
    toast('진행 중인 파일 작업을 마친 뒤 다시 시도하세요.');
    return false;
  }
  busy = true;
  $('#app').inert = true;
  try {
    if (!(await flush())) return false;
    const data = await action();
    if (!data) return false;
    loadWorkspace(data);
    LS.set('lastBackup', null);
    S.hist = ['dash'];
    S.hi = 0;
    S.route = { view: 'dash', item: null, arg: null, full: false };
    history.replaceState(null, '', '#dash');
    LS.set('route', 'dash');
    closePop(true);
    render();
    toast(message);
    return true;
  } catch (err) {
    toast('변경하지 못했습니다. ' + err.message, null, true);
    return false;
  } finally {
    $('#app').inert = false;
    busy = false;
  }
}
async function putBlob(blob) {
  const id = 'f' + uid();
  pendingFiles++;
  try {
    await native.putFile({ id, mime: blob.type, bytes: new Uint8Array(await blob.arrayBuffer()) });
    return id;
  } catch (e) {
    throw new Error(whyFail(e));
  } finally {
    pendingFiles--;
  }
}
async function getBlob(id) {
  // Concurrent previews share one IPC request. A ZIP export must not pin every attachment.
  if (S.fileReads.has(id)) return S.fileReads.get(id);
  const epoch = fileEpoch;
  const request = native
    .getFile(id)
    .then((row) => (row && epoch === fileEpoch ? new Blob([row.bytes], { type: row.mime }) : null))
    .catch(() => null);
  S.fileReads.set(id, request);
  try {
    return await request;
  } finally {
    if (S.fileReads.get(id) === request) S.fileReads.delete(id);
  }
}
async function saveFile(name, data) {
  try {
    if (data == null) throw new Error('파일이 없습니다.');
    const content = data instanceof Blob ? data : new Blob([data]);
    return await native.saveAs({ name, bytes: new Uint8Array(await content.arrayBuffer()) });
  } catch (e) {
    toast('파일로 저장하지 못했습니다. ' + e.message, null, true);
    return false;
  }
}
async function importWorkspace(backup) {
  return switchData(async () => {
    const files = [];
    for (const [id, b] of backup.blobs) {
      files.push({ id, mime: b.type, bytes: new Uint8Array(await b.arrayBuffer()) });
    }
    return native.replace({ items: backup.items, files });
  }, '백업을 불러왔습니다. 설정 및 백업에서 직전 상태로 되돌릴 수 있습니다.');
}
async function revert() {
  if (S.before) await switchData(() => native.revert(), '직전 데이터로 되돌렸습니다.');
}
async function doExport() {
  if (busy || pendingFiles) return toast('파일 작업을 마친 뒤 다시 시도하세요.');
  busy = true;
  try {
    const b = await writeBackup(
      [...S.items.values()].filter((i) => S.zipTrash || !i.deleted),
      getBlob,
    );
    if (await saveFile(`GWorks-백업-${TODAY}.zip`, b)) {
      LS.set('lastBackup', Date.now());
      render();
      toast('백업을 저장했습니다.');
    }
  } catch (err) {
    toast('백업을 만들지 못했습니다. ' + err.message, null, true);
  } finally {
    busy = false;
  }
}

function touch(it) {
  _ix = null;
  it.updated = Date.now();
  if (it === S.draft) {
    const full = it.title.trim() || hasBody(it.body) || it.subs?.length || it.files?.length;
    if (!full) return;
    S.items.set(it.id, it);
    S.draft = null;
    S.draftMode = 'write';
  }
  dirty.add(it.id);
  schedule();
}
/* 문서의 제목이나 본문을 고쳤을 때만 수정일을 남긴다. 옮기거나 순서를 바꾼 것은 수정이 아니다 */
const editedOf = (d) => d.edited ?? d.updated ?? d.created;
function wrote(it) {
  if (it.type === 'doc') it.edited = Date.now();
  touch(it);
}
function put(it) {
  S.items.set(it.id, it);
  gone.delete(it.id);
  touch(it);
  return it;
}
function drop(id) {
  S.items.delete(id);
  dirty.delete(id);
  gone.add(id);
  _ix = null;
  schedule();
}
function schedule() {
  setSave('saving');
  clearTimeout(saveT);
  saveT = setTimeout(flush, 500);
}
function setSave(s, why = '') {
  S.save = s;
  S.saveWhy = why;
  renderBar();
}

function releaseUnusedURLs() {
  if (!S.urls.size) return;
  const visible = new Set($$('img[data-blob],video[data-blob]').map((el) => el.dataset.blob));
  for (const [id, url] of S.urls) {
    if (visible.has(id)) continue;
    URL.revokeObjectURL(url);
    S.urls.delete(id);
  }
}
function hydrateBlobs(root = document) {
  releaseUnusedURLs();
  $$('img[data-blob]:not([src]),video[data-blob]:not([src])', root).forEach(async (el) => {
    const id = el.dataset.blob;
    const epoch = fileEpoch;
    if (!S.urls.has(id)) {
      const blob = await getBlob(id);
      if (epoch !== fileEpoch || !el.isConnected || el.dataset.blob !== id || el.hasAttribute('src')) return;
      if (blob && !S.urls.has(id)) S.urls.set(id, URL.createObjectURL(blob));
    }
    const u = S.urls.get(id);
    if (u) el.src = u;
    else {
      const s = document.createElement('span');
      s.className = 'lost';
      s.textContent = '파일을 불러오지 못했습니다';
      el.replaceWith(s);
    }
  });
}

/* ───────── 4. 규칙 ───────── */
const mkTask = (kind, o = {}) => ({
  id: 't' + uid(),
  type: 'task',
  kind,
  title: '',
  status: 'plan',
  prev: null,
  start: null,
  end: null,
  pid: null,
  q: null,
  qFixed: false,
  star: false,
  body: [],
  subs: [],
  files: [],
  doneAt: null,
  src: null,
  deleted: null,
  created: Date.now(),
  updated: Date.now(),
  rev: 0,
  ...o,
});
const mkDoc = (taskId, parentId, o = {}) => ({
  id: 'd' + uid(),
  type: 'doc',
  taskId,
  parentId: parentId || null,
  title: '',
  body: [],
  order: Date.now(),
  deleted: null,
  created: Date.now(),
  edited: Date.now(),
  updated: Date.now(),
  rev: 0,
  ...o,
});
const mkProject = (o = {}) => ({
  id: 'p' + uid(),
  type: 'project',
  name: '',
  desc: '',
  icon: 0,
  color: 0,
  archived: false,
  created: Date.now(),
  updated: Date.now(),
  rev: 0,
  ...o,
});

/* R-1, R-2: 완료일 기록, 완료 전 상태 기억 */
function rawStatus(t, s) {
  if (s === t.status) return;
  if (s === 'done') {
    t.prev = t.status;
    t.doneAt = TODAY;
  } else t.doneAt = null;
  t.status = s;
  touch(t);
}
/* R-4: 가져온 할 일과 원본 하위 업무는 함께 바뀐다. R-3: 업무 상태는 건드리지 않는다 */
const linked = (taskId, subId) =>
  [...S.items.values()].filter((t) => t.kind === 'todo' && t.src?.taskId === taskId && t.src.subId === subId);
function setStatus(t, s) {
  rawStatus(t, s);
  const src = srcOf(t),
    sub = src?.subs.find((x) => x.id === t.src.subId);
  if (sub && sub.done !== (s === 'done')) {
    sub.done = s === 'done';
    touch(src);
    linked(src.id, sub.id).forEach((o) => o !== t && rawStatus(o, sub.done ? 'done' : o.prev || 'plan'));
  }
}
const checkTodo = (t, on) => setStatus(t, on ? 'done' : t.prev || 'plan');
function toggleSub(t, sub, on) {
  sub.done = on;
  touch(t);
  linked(t.id, sub.id).forEach((o) => rawStatus(o, on ? 'done' : o.prev || 'plan'));
}
/* W-6 */
function dueInfo(t) {
  if (t.status === 'done') return t.doneAt ? { c: 'ok', s: `${fD(t.doneAt)} 완료` } : null;
  const e = lastDay(t);
  if (!e || (t.kind === 'work' && !t.end)) return null;
  const n = diffD(e, TODAY);
  if (n < 0) return { c: 'late', s: `${-n}일 지남` };
  if (t.kind === 'todo') return null;
  if (n === 0) return { c: 'today', s: '오늘 마감' };
  if (n === 1) return { c: 'soon', s: '내일 마감' };
  return { c: '', s: `${fD(e)} 마감` };
}
const endText = (t) => {
  const e = pd(t.end),
    md = `${e.getMonth() + 1}월 ${e.getDate()}일`;
  return t.start.slice(0, 4) === t.end.slice(0, 4) ? md : `${e.getFullYear()}년 ${md}`;
};
const periodText = (t) =>
  !t.start && !t.end
    ? ''
    : t.start && t.end
      ? t.start === t.end
        ? fD(t.start)
        : `${fD(t.start)} – ${endText(t)}`
      : t.start
        ? `${fD(t.start)}부터`
        : `${fD(t.end)}까지`;

/* R-10: 휴지통으로 보내고 바로 되돌릴 수 있게 */
function trash(it) {
  const kind = it.type === 'doc' ? '문서' : it.kind === 'todo' ? '할 일' : '업무';
  const wasOpen =
    S.route.item &&
    (S.route.item === it.id ||
      (it.type === 'task' && get(S.route.item)?.taskId === it.id) ||
      pathOf(get(S.route.item)).includes(it.id));
  it.deleted = Date.now();
  touch(it);
  if (wasOpen)
    go({ item: it.type === 'doc' ? it.parentId || it.taskId : null, full: S.route.full && it.type === 'doc' });
  toast(`${kind} ${qj(short(it.title || '제목 없음'), '을/를')} 휴지통으로 옮겼습니다.`, {
    label: '실행 취소',
    fn: () => {
      restore(it.id, true);
      render();
    },
  });
}
const short = (s, n = 24) => (s.length > n ? s.slice(0, n) + '…' : s);
function pathOf(d) {
  const a = [];
  while (d?.type === 'doc' && d.parentId) {
    a.push(d.parentId);
    d = get(d.parentId);
  }
  return a;
}
function restore(id, quiet) {
  const it = S.items.get(id);
  if (!it) return;
  it.deleted = null;
  if (it.type === 'doc') {
    if (it.parentId && (!S.items.has(it.parentId) || pathOf(it).some((p) => S.items.get(p)?.deleted)))
      it.parentId = null;
    const t = S.items.get(it.taskId);
    if (t?.deleted) {
      t.deleted = null;
      touch(t);
      toast('문서가 들어 있던 업무도 함께 복원했습니다.');
    }
  }
  touch(it);
  if (!quiet)
    toast(`${qj(short(it.title || '제목 없음'), '을/를')} 복원했습니다.`, {
      label: '열기',
      fn: () => go({ item: id }),
    });
}
function moveDoc(d, taskId, parentId, beforeId) {
  if (parentId === d.id || (parentId && pathOf(get(parentId)).includes(d.id))) return false;
  const all = [d, ...allDocs(d.id)];
  d.parentId = parentId || null;
  all.forEach((x) => {
    x.taskId = taskId;
    touch(x);
  });
  const sib = kids(parentId || taskId).filter((x) => x !== d),
    i = beforeId ? sib.findIndex((x) => x.id === beforeId) : sib.length;
  sib.splice(i < 0 ? sib.length : i, 0, d);
  sib.forEach((x, n) => {
    if (x.order !== n) {
      x.order = n;
      touch(x);
    }
  });
  return true;
}

/* ───────── 5. ZIP (외부 라이브러리 없이) ───────── */
const countsOf = (items) => {
  const a = items.filter((i) => !i.deleted);
  return {
    프로젝트: a.filter((i) => i.type === 'project').length,
    '프로젝트 업무': a.filter((i) => i.kind === 'work').length,
    '할 일': a.filter((i) => i.kind === 'todo').length,
    문서: a.filter((i) => i.type === 'doc').length,
    휴지통: items.length - a.length,
  };
};
/* ───────── 7. 그리기 도구 ───────── */
const IC = {
  dash: '<rect x="4" y="4" width="7" height="9" rx="1.5"/><rect x="13" y="4" width="7" height="5" rx="1.5"/><rect x="13" y="11" width="7" height="9" rx="1.5"/><rect x="4" y="15" width="7" height="5" rx="1.5"/>',
  board:
    '<rect x="4" y="4" width="4.5" height="16" rx="1.5"/><rect x="10" y="4" width="4.5" height="10" rx="1.5"/><rect x="16" y="4" width="4.5" height="13" rx="1.5"/>',
  todo: '<path d="m4 7 1.5 1.5L8 6M4 16l1.5 1.5L8 15M12 7h8M12 16.5h8"/>',
  done: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>',
  folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  trash: '<path d="M5 7h14M10 4h4M7 7l.8 12h8.4L17 7M10.5 11v5M13.5 11v5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9 18 18M18 6l-2.1 2.1M8.1 15.9 6 18"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m15.5 15.5 4.5 4.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  star: '<path d="m12 4 2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8L7 19l1.100-5.500L4 9.700 9.600 9z"/>',
  right: '<path d="m9.500 6 6 6-6 6"/>',
  left: '<path d="m14.500 6-6 6 6 6"/>',
  down: '<path d="m6 9.500 6 6 6-6"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  fwd: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  dots: '<circle cx="6" cy="12" r="1.300" fill="currentColor"/><circle cx="12" cy="12" r="1.300" fill="currentColor"/><circle cx="18" cy="12" r="1.300" fill="currentColor"/>',
  grow: '<path d="M13.500 5H19v5.500M10.500 19H5v-5.500M19 5l-6.500 6.500M5 19l6.500-6.500"/>',
  shrink: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M14 5v14"/>',
  doc: '<path d="M6.500 3.500h7l4 4v13h-11zM13.500 3.500v4h4M9.500 12h5M9.500 15.500h5"/>',
  clip: '<path d="m18.500 11.500-6.800 6.800a4 4 0 0 1-5.700-5.700l7.500-7.500a2.700 2.700 0 0 1 3.800 3.800l-7.300 7.300a1.300 1.300 0 0 1-1.900-1.900l6.300-6.300"/>',
  img: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.500"/><path d="m5 17.500 4.500-4 3 2.500 3-3 4 4"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14.5h18M9 9v11m6-11v11"/>',
  merge: '<path d="M4 9V4h16v5M4 15v5h16v-5M2 12h7m-3-3 3 3-3 3m16-3h-7m3-3-3 3 3 3"/>',
  split: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M9 9l-3 3 3 3m6-6 3 3-3 3"/>',
  width: '<path d="M3 5v14M21 5v14M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3"/>',
  alignGeneral: '<path d="M3 5h18M3 10h18M3 15h18M3 20h18"/>',
  alignLeft: '<path d="M3 5h18M3 10h11M3 15h18M3 20h9"/>',
  alignCenter: '<path d="M3 5h18M6.5 10h11M3 15h18M7.5 20h9"/>',
  alignRight: '<path d="M3 5h18M10 10h11M3 15h18M12 20h9"/>',
  even: '<path d="M3 5v14M21 5v14M12 5v14M5 12h5m4 0h5"/>',
  code: '<path d="m8.500 7.500-5 4.500 5 4.500M15.500 7.500l5 4.500-5 4.500"/>',
  text: '<path d="M5 6.500h14M5 11h14M5 15.500h9"/>',
  head: '<path d="M6.500 5v14M17.500 5v14M6.500 12h11"/>',
  grip: '<g fill="currentColor" stroke="none"><circle cx="9" cy="6.500" r="1.400"/><circle cx="15" cy="6.500" r="1.400"/><circle cx="9" cy="12" r="1.400"/><circle cx="15" cy="12" r="1.400"/><circle cx="9" cy="17.500" r="1.400"/><circle cx="15" cy="17.500" r="1.400"/></g>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  dn: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 5.500h-9a2 2 0 0 0-2 2v8"/>',
  out: '<path d="M12 15V4M8 8l4-4 4 4M5 14v5h14v-5"/>',
  in: '<path d="M12 4v11M8 11l4 4 4-4M5 14v5h14v-5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  warn: '<path d="M12 4 3 19.500h18zM12 10v4.500M12 17v.200"/>',
  move: '<path d="M4 12h12M12 8l4 4-4 4M20 5v14"/>',
  edit: '<path d="M5 19h3.500L19 8.500 15.500 5 5 15.500z"/>',
  box: '<path d="M4 8h16v11H4zM3 4.500h18V8H3zM10 12h4"/>',
  film: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="m10.500 9 4.500 3-4.500 3z"/>',
  undo: '<path d="M8 5 4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11H9"/>',
  redo: '<path d="m16 5 4 4-4 4M20 9H10a5.500 5.500 0 0 0 0 11h5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.700 0l2.600-2.600a4 4 0 0 0-5.700-5.700L11.500 6.800M14 10a4 4 0 0 0-5.700 0l-2.600 2.600a4 4 0 0 0 5.700 5.700l1.100-1.100"/>',
  check: '<path d="m5.500 12.500 4 4 9-9.500"/>',
  app: '<rect x="3.500" y="4.500" width="17" height="12" rx="2"/><path d="M9 20h6M12 16.500V20"/>',
  p0: '<path d="M7 20V4.500M7 5h10l-2.500 3.500L17 12H7"/>',
  p1: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M9 20h6"/>',
  p2: '<path d="M5 5.500h6a2 2 0 0 1 1 1.500 2 2 0 0 1 1-1.500h6V18h-6l-1 1-1-1H5zM12 7v12"/>',
  p3: '<path d="M5 6h14v9.500h-7L8 19v-3.500H5z"/>',
  p4: '<path d="M4 9.500 6 5h12l2 4.500M5 10v9h14v-9M10 19v-5h4v5"/>',
  p5: '<path d="M12 20v-8M12 13c0-4-2.500-6-7-6 0 4 2.500 6 7 6zM12 11c0-3.500 2.500-5 7-5 0 3.500-2.500 5-7 5z"/>',
};
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const PNAME = ['깃발', '화면', '책', '말풍선', '가게', '새싹'],
  CNAME = ['청록', '파랑', '보라', '분홍', '주황', '올리브'];
const stIcon = (s) =>
  `<svg class="sti ${s}" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/>${s === 'doing' ? '<path d="M8 4.500a3.500 3.500 0 0 1 0 7z"/>' : s === 'done' ? '<path d="m5.200 8.200 2 2 3.600-4"/>' : ''}</svg>`;
const ib = (icon, label, a, attr = '', c = '') =>
  `<button type="button" class="ib ${c}" data-a="${a}" aria-label="${esc(label)}" title="${esc(label)}" ${attr}>${ic(icon)}</button>`;
const pIcon = (p, c = '') =>
  p
    ? `<span class="pi c${p.color} ${c}">${ic('p' + p.icon)}</span>`
    : `<span class="pi none ${c}">${ic('folder')}</span>`;
const pTag = (t) => {
  const p = projOf(t);
  return `<span class="ptag ${p ? 'c' + p.color : 'none'}"><i></i><span>${esc(p ? p.name : '프로젝트 없음')}</span></span>`;
};
const chip = (d) => (d ? `<span class="due ${d.c}">${esc(d.s)}</span>` : '');
const bar = (p) =>
  `<span class="prog" aria-label="하위 업무 ${p[1]}개 중 ${p[0]}개 완료"><span class="track"><i style="width:${(p[0] / p[1]) * 100}%"></i></span><b>${p[0]}/${p[1]}</b></span>`;
const stBtn = (t, k = '') =>
  `<button type="button" class="st ${t.status} ${k}" title="상태 바꾸기: ${ST[t.status]}" data-a="status" data-id="${t.id}" aria-haspopup="menu" aria-label="상태: ${ST[t.status]}. 바꾸기">${stIcon(t.status)}<span>${ST[t.status]}</span></button>`;
const empty = (msg, act = '') => `<div class="empty"><p>${msg}</p>${act}</div>`;
const quick = (key, ph, data) =>
  `<form class="quick" data-k="qf-${key}" data-f="quick" ${data}>${ic('plus')}<input data-k="q-${key}" data-tmp="${key}" value="${esc(S.tmp[key] || '')}" placeholder="${esc(ph)}" aria-label="${esc(ph)}" maxlength="240" autocomplete="off" enterkeyhint="done"></form>`;
const seg = (name, cur, opts, label) =>
  `<div class="seg" role="group" aria-label="${label}">${opts.map(([v, s]) => `<button type="button" data-a="${name}" data-v="${v}" aria-pressed="${v === cur}">${s}</button>`).join('')}</div>`;
const openId = () => {
  const it = get(S.route.item);
  return it?.type === 'doc' ? it.taskId : it?.id;
};
const on = (t) => (openId() === t.id ? ' on' : '');

/* 바뀐 곳만 고쳐 포커스, 스크롤, 입력 중인 글을 지킨다 */
function patch(el, html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  const act = document.activeElement,
    inside = act && act !== el && el.contains(act),
    sig = inside && sigOf(act);
  kidsPatch(el, t.content);
  if (inside && document.activeElement !== act) refocus(sig, el);
}
function kidsPatch(a, b) {
  const want = new Set([...b.children].map((n) => n.dataset.k).filter(Boolean)),
    old = new Map();
  for (const c of [...a.children]) if (c.dataset.k) want.has(c.dataset.k) ? old.set(c.dataset.k, c) : c.remove();
  let cur = a.firstChild;
  for (const n of [...b.childNodes]) {
    const k = n.nodeType === 1 && n.dataset.k;
    let m = null;
    if (k) {
      m = old.get(k);
      if (m && m.nodeName !== n.nodeName) m = null;
    } else if (
      cur &&
      cur.nodeType === n.nodeType &&
      cur.nodeName === n.nodeName &&
      !(cur.nodeType === 1 && cur.dataset.k)
    )
      m = cur;
    if (m) {
      if (m === cur) cur = cur.nextSibling;
      else a.insertBefore(m, cur);
      nodePatch(m, n);
    } else a.insertBefore(n, cur);
  }
  while (cur) {
    const x = cur.nextSibling;
    cur.remove();
    cur = x;
  }
}
function nodePatch(a, b) {
  if (a.nodeType !== 1) {
    if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue;
    return;
  }
  if (a.dataset.keep && a.dataset.keep === b.dataset.keep) return;
  const file = a.dataset.blob && a.dataset.blob === b.dataset.blob;
  for (const x of [...a.attributes])
    if (
      !b.hasAttribute(x.name) &&
      !(file && x.name === 'src') &&
      !(a.nodeName === 'TEXTAREA' && x.name === 'style')
    )
      a.removeAttribute(x.name);
  for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
  if (a.nodeName === 'INPUT') {
    if (/checkbox|radio/.test(a.type)) a.checked = b.hasAttribute('checked');
    else if (a !== document.activeElement && a.type !== 'file') a.value = b.getAttribute('value') || '';
    return;
  }
  if (a.nodeName === 'TEXTAREA') {
    if (a !== document.activeElement) a.value = b.value;
    return;
  }
  if (a.nodeName === 'svg') {
    if (a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML;
    return;
  }
  kidsPatch(a, b);
  if (a.nodeName === 'SELECT') a.value = b.value;
}
/* X-6: 다시 그린 뒤에도 포커스가 사라지지 않게 */
function sigOf(el) {
  if (!el || el === document.body) return null;
  const k = el.closest('[data-k]'),
    root = el.closest('#main,#panel,#side,#bar,dialog,.pop');
  return {
    k: k?.dataset.k,
    a: el.dataset.a,
    id: el.dataset.id,
    own: k === el,
    next: k ? $$('[data-k]', k.parentNode).map((x) => x.dataset.k) : [],
    root,
  };
}
function refocus(sig, root) {
  if (!sig) return;
  root = root || sig.root || document;
  const find = (k) => k && root.querySelector(`[data-k="${CSS.escape(k)}"]`);
  let el = find(sig.k);
  if (!el && sig.next.length) {
    const i = sig.next.indexOf(sig.k);
    for (const k of [...sig.next.slice(i + 1), ...sig.next.slice(0, i).reverse()]) if ((el = find(k))) break;
  }
  const f = 'button,input,textarea,select,a[href]';
  const target =
    (el && (el.matches(f) ? el : (sig.a && el.querySelector(`[data-a="${sig.a}"]`)) || el.querySelector(f))) ||
    (sig.a && root.querySelector?.(`[data-a="${sig.a}"]`)) ||
    (root.id ? root : null);
  target?.focus({ preventScroll: true });
}

/* ───────── 8. 틀: 제목줄과 메뉴 ───────── */
const NEW = () => (S.route.view === 'projects' ? '새 프로젝트' : S.route.view === 'todo' ? '새 할 일' : '새 업무');
function renderBar() {
  const s = $('#savest'),
    m = { saving: ['저장 중', 'saving'], ok: ['자동저장됨', 'ok'], fail: ['저장되지 않음', 'fail'] }[S.save];
  if (s.dataset.s !== S.save) {
    s.dataset.s = S.save;
    s.className = m[1];
    s.innerHTML = (S.save === 'fail' ? ic('warn') : '<i></i>') + `<span>${m[0]}</span>`;
  }
  const n = $('#newbtn span');
  if (n.textContent !== NEW()) n.textContent = NEW();
  $('#back').disabled = S.hi <= 0;
  $('#fwd').disabled = S.hi >= S.hist.length - 1;
  const q = $('#q');
  if (q !== document.activeElement && q.value !== S.q) q.value = S.q;
}
let lastSidebar = '';
function renderSide() {
  const { projects, works, todos } = ix(),
    r = S.route,
    u = urgentSets(),
    urgent = u.late.length + u.missed.length + u.today.length,
    doneN = ix().done;
  const item = (v, icon, label, n, unit, c = '') =>
    `<button type="button" class="nav${r.view === v ? ' cur' : ''}" data-a="nav" data-v="${v}" ${r.view === v ? 'aria-current="page"' : ''}>${ic(icon)}<span>${label}</span>${n == null ? '' : `<b class="${c}" aria-label="${unit} ${n}개">${n}</b>`}</button>`;
  const docRow = (d) => {
    const c = kids(d.id),
      k = 'n-' + d.id,
      x = S.exp.has(k);
    return `<li data-k="${k}"><div class="tr doc${r.item === d.id ? ' cur' : ''}" draggable="true" data-dnd="doc" data-id="${d.id}">${c.length ? `<button type="button" class="tw" data-a="exp" data-v="${k}" aria-expanded="${x}" aria-label="안에 든 문서 ${x ? '접기' : '펼치기'}">${ic('right')}</button>` : '<span class="tw"></span>'}<button type="button" class="tl" data-a="open" data-id="${d.id}" title="${esc(d.title || '제목 없음')}">${ic('doc')}<span>${esc(d.title || '제목 없음')}</span></button></div>${c.length && x ? `<ul>${c.map(docRow).join('')}</ul>` : ''}</li>`;
  };
  const taskRow = (t) => {
    const c = kids(t.id),
      k = 'n-' + t.id,
      x = S.exp.has(k);
    return `<li data-k="${k}"><div class="tr task${r.item === t.id ? ' cur' : ''}" data-dnd="task" data-id="${t.id}">${c.length ? `<button type="button" class="tw" data-a="exp" data-v="${k}" aria-expanded="${x}" aria-label="하위 문서 ${x ? '접기' : '펼치기'}">${ic('right')}</button>` : '<span class="tw"></span>'}<button type="button" class="tl" data-a="open" data-id="${t.id}" title="${esc(nameOf(t))}">${stIcon(t.status)}<span>${esc(nameOf(t))}</span></button></div>${c.length && x ? `<ul>${c.map(docRow).join('')}</ul>` : ''}</li>`;
  };
  const proj = (p, id, list) => {
    const k = 'n-' + id,
      x = S.exp.has(k),
      dk = k + '-done',
      dx = S.exp.has(dk),
      live = x && list.filter((t) => t.status !== 'done').sort(byDue),
      fin = x && list.filter((t) => t.status === 'done');
    if (x && dx) fin.sort(byDone);
    return `<li data-k="${k}"><div class="tr proj${r.view === 'project' && r.arg === id ? ' cur' : ''}"><button type="button" class="tw" data-a="exp" data-v="${k}" aria-expanded="${x}" aria-label="소속 업무 ${x ? '접기' : '펼치기'}">${ic('right')}</button><button type="button" class="tl" data-a="nav" data-v="project" data-arg="${id}" title="${esc(p ? p.name : '프로젝트 없음')}">${pIcon(p)}<span>${esc(p ? p.name : '프로젝트 없음')}</span><b aria-label="프로젝트 업무 ${list.length}개">${list.length}</b></button></div>${x ? `<ul>${live.map(taskRow).join('')}${fin.length ? `<li data-k="${dk}"><div class="tr"><button type="button" class="tw" data-a="exp" data-v="${dk}" aria-expanded="${dx}" aria-label="완료한 업무 ${dx ? '접기' : '펼치기'}">${ic('right')}</button><button type="button" class="tl mut" data-a="exp" data-v="${dk}">완료 ${fin.length}개</button></div>${dx ? `<ul>${fin.map(taskRow).join('')}</ul>` : ''}</li>` : ''}${list.length ? '' : '<li class="none">아직 업무가 없습니다</li>'}</ul>` : ''}</li>`;
  };
  const byP = (id) => projectTasks(id).works,
    noneW = byP('none'),
    act = projects.filter((p) => !p.archived);
  const qn = (q) => ix().quarters.get(q) || 0,
    nowQ = quarterOf(TODAY);
  const html = `
  <nav aria-label="화면">${item('dash', 'dash', '대시보드', urgent || null, '급한 일', 'hot')}${item('work', 'board', '프로젝트 업무', works.length, '업무')}${item('todo', 'todo', '날짜별 할 일', todos.length, '할 일')}${item('done', 'done', '완료 업무', doneN, '완료')}</nav>
  <section class="ps"><div class="sh"><button type="button" class="nav${r.view === 'projects' ? ' cur' : ''}" data-a="nav" data-v="projects">${ic('folder')}<span>프로젝트</span><b aria-label="프로젝트 ${act.length}개">${act.length}</b></button>${ib('plus', '새 프로젝트', 'newProject')}</div>
  <ul class="tree">${act.map((p) => proj(p, p.id, byP(p.id))).join('')}${noneW.length ? proj(null, 'none', noneW) : ''}</ul></section>
  <section class="qs"><div class="sh"><span class="lb">${ic('cal')}분기</span>${ib('left', '이전 연도', 'year', 'data-v="-1"')}<b>${S.year}년</b>${ib('right', '다음 연도', 'year', 'data-v="1"')}</div>
  <div class="qg">${[1, 2, 3, 4]
    .map((n) => {
      const q = `${S.year}-${n}`,
        c = r.view === 'q' && r.arg === q;
      return `<button type="button" data-a="nav" data-v="q" data-arg="${q}" class="${c ? 'cur' : ''}${q === nowQ ? ' now' : ''}" ${c ? 'aria-current="page"' : ''} title="${q === nowQ ? '이번 분기' : ''}" aria-label="${n}분기${q === nowQ ? ' (이번 분기)' : ''}, 업무와 할 일 ${qn(q)}개"><span>${n}분기</span><b>${qn(q)}</b></button>`;
    })
    .join('')}</div></section>
  <nav class="low" aria-label="관리">${item('trash', 'trash', '휴지통', ix().trash.length, '휴지통 항목')}${item('prefs', 'gear', '설정 및 백업' + (updates.release?.available ? '<i class="update-dot" role="img" aria-label="새 버전 있음"></i>' : ''), null)}</nav>`;
  if (html === lastSidebar) return;
  patch($('#side-in'), html);
  lastSidebar = html;
}

/* ───────── 9. 화면 ───────── */
const todoRow = (t, x, o = {}) => {
  const src = srcOf(t),
    sub = [
      o.date ? `<span>${fD(lastDay(t))}</span>` : '',
      o.proj === false ? '' : projOf(t) ? pTag(t) : '',
      src && !src.deleted ? `<span class="srcn">${ic('link')}<span>${esc(nameOf(src))}</span></span>` : '',
      t.end && t.end !== t.start ? `<span>${periodText(t)}</span>` : '',
    ]
      .filter(Boolean)
      .join('');
  return `<li class="todo ${t.status}${on(t)}" data-k="${x}-${t.id}" data-id="${t.id}" data-ctx><input type="checkbox" class="ck" data-c="check" data-id="${t.id}" ${t.status === 'done' ? 'checked' : ''} aria-label="${esc(nameOf(t))} 완료"><div class="tb"><button type="button" class="tt" data-a="open" data-id="${t.id}">${esc(nameOf(t))}</button>${sub || (o.due && dueInfo(t)) ? `<div class="meta">${o.due ? chip(dueInfo(t)) : ''}${sub}</div>` : ''}</div>${stBtn(t, t.status === 'doing' ? '' : 'quiet')}${ib('dots', '더 보기', 'menu', `data-id="${t.id}" aria-haspopup="menu"`, 'hov')}</li>`;
};
const starBtn = (t) =>
  `<button type="button" class="ib star${t.star ? ' yes' : ''}" data-a="star" data-id="${t.id}" aria-pressed="${t.star}" aria-label="주요 업무" title="주요 업무">${ic('star')}</button>`;
const nextSub = (t) => {
  const s = t.subs.find((s) => !s.done);
  return s ? `<p class="next"><span>다음</span>${esc(s.name)}</p>` : '';
};
const workRow = (t, x) => {
  const p = prog(t);
  return `<li class="wrow${on(t)}" data-k="${x}-${t.id}" data-id="${t.id}" data-ctx><div class="wl">${pTag(t)}${chip(dueInfo(t))}</div><div class="wt"><button type="button" class="tt" data-a="open" data-id="${t.id}">${esc(nameOf(t))}</button>${t.star ? starBtn(t) : ''}</div><div class="wb">${nextSub(t)}${p ? bar(p) : ''}</div></li>`;
};
const card = (t, x, o = {}) => {
  const p = prog(t),
    docs = kids(t.id),
    k = x + t.id,
    op = S.openCard.has(k),
    d = dueInfo(t),
    near = d && d.c,
    q = qOf(t);
  const dt = docs.length
    ? `<button type="button" class="dt" data-a="cardDocs" data-v="${k}" aria-expanded="${op}">${ic('doc')}문서 ${docs.length}${ic('down', 'cv')}</button>`
    : `<button type="button" class="dt hov" data-a="newDoc" data-id="${t.id}">${ic('doc')}문서 만들기</button>`;
  return `<li class="card ${t.status}${on(t)}" data-k="${x}-${t.id}" data-id="${t.id}" data-ctx data-open-task draggable="true" data-dnd="card"><div class="ch">${o.proj === false ? (q ? `<span class="qt">${qShort(q)}</span>` : '') : pTag(t)}<span class="sp"></span>${starBtn(t)}${ib('dots', '더 보기', 'menu', `data-id="${t.id}" aria-haspopup="menu"`)}</div><button type="button" class="tt" data-a="open" data-id="${t.id}">${esc(nameOf(t))}</button>${t.status === 'done' ? '' : nextSub(t)}<div class="cm">${t.start || t.end ? `<span class="per">${periodText(t)}</span>` : ''}${near ? chip(d) : ''}${o.proj === false || o.q === false || !q ? '' : `<span class="qt">${qShort(q)}</span>`}${p ? '' : dt}</div>${p ? `<div class="cf">${bar(p)}${dt}</div>` : ''}${op && docs.length ? `<ul class="cd">${docs.map((d) => `<li><button type="button" data-a="open" data-id="${d.id}">${ic('doc')}<span>${esc(d.title || '제목 없음')}</span><time>${fWhen(editedOf(d))}</time></button></li>`).join('')}<li><button type="button" data-a="newDoc" data-id="${t.id}">${ic('plus')}<span>새 문서</span></button></li></ul>` : ''}</li>`;
};
function board(list, key, o = {}) {
  return `<div class="board">${['plan', 'doing', 'done']
    .map((s) => {
      const a = list.filter((t) => t.status === s).sort(s === 'done' ? byDone : byDue),
        mk = key + s,
        lim = s === 'done' ? 10 : 40,
        n = S.more[mk] ? a.length : Math.min(a.length, lim);
      return `<section class="col ${s}" data-k="col-${key}-${s}" data-drop="${s}" aria-label="${ST[s]} ${a.length}개"><h2>${stIcon(s)}${ST[s]}<b>${a.length}</b></h2>${quick(`${key}-${s}`, '업무 추가', `data-kind="work" data-st="${s}" ${o.pid ? `data-pid="${o.pid}"` : ''} ${o.qv ? `data-q="${o.qv}"` : ''}`)}<ul>${a
        .slice(0, n)
        .map((t) => card(t, key, o))
        .join(
          '',
        )}</ul>${a.length > n ? `<button type="button" class="more" data-a="more" data-v="${mk}">이전 완료 ${a.length - n}개 더 보기</button>` : ''}${a.length ? '' : `<p class="colno">${{ plan: '예정된 업무가 없습니다', doing: '진행 중인 업무가 없습니다', done: '완료한 업무가 없습니다' }[s]}</p>`}</section>`;
    })
    .join('')}</div>`;
}
const listRow = (t, x) => {
  const p = prog(t),
    s = plain(t.body).replace(/\s+/g, ' ').slice(0, 120);
  return `<li class="lrow${on(t)}" data-k="${x}-${t.id}" data-id="${t.id}" data-ctx${x === 'l' ? ' data-open-task' : ''}>${stBtn(t, x === 'l' ? 'ico' : '')}<div class="tb"><div class="wt"><button type="button" class="tt" data-a="open" data-id="${t.id}">${esc(nameOf(t))}</button></div>${s ? `<p class="sum">${esc(s)}</p>` : ''}<div class="meta">${pTag(t)}${qOf(t) ? `<span>${qShort(qOf(t))}</span>` : ''}${t.start || t.end ? `<span>${periodText(t)}</span>` : ''}${t.files.length ? `<span class="fc">${ic('clip')}${t.files.length}</span>` : ''}</div></div>${p ? bar(p) : '<span class="prog"></span>'}<span class="dcol">${dueInfo(t)?.c ? chip(dueInfo(t)) : ''}</span>${starBtn(t)}${ib('dots', '더 보기', 'menu', `data-id="${t.id}" aria-haspopup="menu"`, 'hov')}</li>`;
};

function calGrid(ym, act, deco, sel) {
  const first = pd(ym + '-01'),
    start = addD(ymd(first), -first.getDay()),
    rows = Math.ceil((first.getDay() + new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()) / 7);
  return `<div class="cal" role="grid" aria-label="${first.getFullYear()}년 ${first.getMonth() + 1}월" data-ym="${ym}"><div class="wk" aria-hidden="true">${[...WD].map((w) => `<span>${w}</span>`).join('')}</div><div class="dg">${Array.from(
    { length: rows * 7 },
    (_, i) => {
      const d = addD(start, i),
        x = deco?.(d) || {},
        s = sel(d),
        cur = s === true || s === 'a' || s === 'b';
      return `<button type="button" data-k="${act}${d}" data-a="${act}" data-d="${d}" class="${d.slice(0, 7) === ym ? '' : 'off'}${d === TODAY ? ' tdy' : ''}${s ? ' sel ' + (s === true ? 'one' : s) : ''}" ${x.no ? 'disabled' : ''} aria-label="${fDw(d)}${d === TODAY ? ', 오늘' : ''}${x.say || ''}" ${cur ? 'aria-current="date"' : ''} tabindex="${cur || (!cur && d === ym + '-01') ? 0 : -1}"><span>${+d.slice(8)}</span>${x.html || ''}</button>`;
    },
  ).join('')}</div></div>`;
}
const monthNav = (ym, act) =>
  `<div class="mn"><b>${+ym.slice(0, 4)}년 ${+ym.slice(5)}월</b>${ib('left', '이전 달', act, 'data-v="-1"')}${ib('right', '다음 달', act, 'data-v="1"')}</div>`;

function signingNotice() {
  if (updates.platform === 'darwin')
    return 'Mac용 앱은 로컬 서명만 적용했고 Apple 공증을 받지 않아 macOS가 실행을 차단할 수 있습니다.';
  if (updates.platform === 'win32')
    return 'Windows 설치 파일에 코드 서명이 없어 게시자 확인 또는 SmartScreen 경고가 표시될 수 있습니다.';
  return '설치 파일에 배포용 서명이 없어 실행 시 보안 경고가 표시될 수 있습니다.';
}

function updateSettings() {
  const { version, checking, failed, auto, release } = updates;
  let status = '';
  if (checking) status = 'GitHub에서 새 버전을 확인하고 있습니다.';
  else if (failed) status = '버전을 확인하지 못했습니다. 인터넷 연결을 확인하고 잠시 후 다시 시도하세요.';
  else if (release?.available) {
    status = `<strong>새 버전(v${esc(release.latest)})이 있습니다.</strong>`;
    if (!release.installer) status += ' 이 기기용 설치 파일은 GitHub 릴리스에서 확인하세요.';
  } else if (release) {
    status = release.latest === version
      ? '최신 버전을 사용하고 있습니다.'
      : `현재 버전이 최신 공개 버전(v${esc(release.latest)})보다 높습니다.`;
  }
  return `<section class="update-settings" aria-labelledby="update-heading">
    <div class="update-head">
      <h2 id="update-heading">앱 업데이트 <span>v${esc(version)}</span></h2>
      <button type="button" class="btn sm" data-a="checkUpdates" ${checking ? 'disabled' : ''}>${checking ? '확인 중…' : '업데이트 확인'}</button>
    </div>
    <label class="cb"><input type="checkbox" class="ck" data-c="autoCheckUpdates" ${auto ? 'checked' : ''}>앱 실행 시 GitHub에서 새 버전 자동 확인</label>
    <div class="update-status" role="status">${status}</div>
    <div class="update-notice">${ic('warn')}<span>${signingNotice()}</span></div>
    ${!checking && (release?.available || failed) ? `<div class="acts">
      ${release?.installer ? `<button type="button" class="btn pri" data-a="downloadUpdate">${ic('in')}설치 파일 받기</button>` : ''}
      <button type="button" class="btn" data-a="openRelease">${ic('grow')}${release?.installer ? '변경 사항 보기' : 'GitHub 릴리스 열기'}</button>
    </div>` : ''}
  </section>`;
}

async function checkUpdates(automatic = false) {
  if (updates.checking) return;
  const hadUpdate = !!updates.release?.available;
  updates.checking = true;
  if (S.route.view === 'prefs') renderMain();
  updates.release = await native.checkForUpdates().catch(() => null);
  updates.failed = !updates.release;
  updates.checking = false;
  if (hadUpdate !== !!updates.release?.available) renderSide();
  if (S.route.view === 'prefs') renderMain();
  else if (updates.release?.available && (!automatic || updates.auto)) {
    toast(`GWorks v${updates.release.latest} 업데이트가 있습니다.`, {
      label: '자세히 보기',
      fn: () => go({ view: 'prefs', item: null }),
    });
  }
}

async function openUpdatePage(download) {
  const release = updates.release;
  if (download) {
    if (!release?.installer) return;
    const confirmed = await ask({
      title: `GWorks v${release.latest} 설치 파일을 받을까요?`,
      body: `<p>${signingNotice()}</p>
        <p>공식 GitHub 저장소(smuHyuns/GWorks)에서 <b>${esc(release.installer)}</b> 파일을 받습니다. 출처가 다르면 실행하지 마세요.</p>
        <p>자동 저장을 확인하고 GWorks를 종료한 뒤 ${updates.platform === 'darwin' ? 'DMG를 열어 응용 프로그램 폴더의 GWorks를 교체하세요.' : 'EXE를 실행해 기존 설치 폴더를 선택하세요.'}</p>`,
      ok: '브라우저에서 받기',
    });
    if (!confirmed) return;
  }
  try {
    if (download) await native.downloadUpdate(release.latest);
    else await native.openRelease();
  } catch {
    toast('브라우저를 열지 못했습니다. 기본 브라우저 설정을 확인하세요.', null, true);
  }
}

const V = {
  dash() {
    const { works, todos, projects } = ix(),
      u = urgentSets(),
      d = S.day;
    if (!works.length && !todos.length && !projects.length)
      return `<header class="vh"><h1>대시보드</h1></header><div class="first"><img class="intro-icon" alt="" src="../../assets/GWorks.png"><h2>GWorks 시작하기</h2><p>오늘 할 일을 한 줄 적거나, 며칠 걸리는 일이라면 프로젝트와 업무를 먼저 만드세요.</p>${quick('day', '오늘 할 일을 적고 Enter', `data-kind="todo" data-date="${TODAY}"`)}<div class="acts"><button type="button" class="btn pri" data-a="newProject">첫 프로젝트 만들기</button><button type="button" class="btn" data-a="newWork">첫 업무 만들기</button><label class="btn filebtn">${ic('in')}ZIP 백업 불러오기<input type="file" accept=".zip,application/zip" data-c="importZip" aria-label="ZIP 백업 불러오기"></label></div><button type="button" class="first-local" data-a="nav" data-v="prefs">${ic('folder')}저장 폴더 확인 및 변경${ic('right')}</button></div>`;
    const segs = [
      ['late', '기한 지난 업무', u.late],
      ['missed', '지난 미완료 할 일', u.missed],
      ['today', '오늘 마감', u.today],
    ].filter((x) => x[2].length);
    const cur = segs.find((x) => x[0] === S.urgent),
      act = works.filter((t) => t.status === 'doing').sort(byDue);
    const day = todos.filter((t) => onDay(t, d)).sort((a, b) => a.created - b.created),
      dn = day.filter((t) => t.status === 'done').length,
      dues =
        d === TODAY ? [] : works.filter((t) => t.end === d).sort(byDue); /* 오늘 마감은 위의 카드가 알려준다 */
    // Only the displayed month and up to six adjacent dates can appear in this grid.
    const first = addD(S.month + '-01', -6);
    const last = addD(addM(S.month, 1) + '-01', 5);
    const visible = todos.filter((t) => t.start && t.start <= last && lastDay(t) >= first);
    const due = new Map();
    for (const t of works) {
      if (t.status !== 'done' && t.end >= first && t.end <= last) due.set(t.end, (due.get(t.end) || 0) + 1);
    }
    const deco = (x) => {
      const a = visible.filter((t) => onDay(t, x)),
        w = due.get(x) || 0,
        c = (s) => a.filter((t) => t.status === s).length,
        m = ['plan', 'doing', 'done'].filter((s) => c(s));
      return {
        html: `<em>${m.map((s) => `<i class="${s}"></i>`).join('')}</em>${w ? '<u></u>' : ''}`,
        say:
          (a.length ? `, 할 일 예정 ${c('plan')}개, 진행 중 ${c('doing')}개, 완료 ${c('done')}개` : '') +
          (w ? `, 업무 마감 ${w}개` : ''),
      };
    };
    return `<header class="vh"><h1>대시보드</h1></header>
    ${segs.length ? `<div class="urg" style="--n:${segs.length}">${segs.map(([k, l, a]) => `<button type="button" class="${k}" data-a="urgent" data-v="${k}" aria-expanded="${S.urgent === k}" data-k="u-${k}"><b>${a.length}</b><span><strong>${l}</strong><small>${esc(nameOf(a[0]))}${a.length > 1 ? ` 외 ${a.length - 1}개` : ''}</small></span>${ic('down')}</button>`).join('')}</div>${cur ? `<ul class="ulist ${cur[0]}" data-k="ul-${cur[0]}">${cur[2].map((t) => (t.kind === 'todo' ? todoRow(t, 'u', { due: true, date: true }) : workRow(t, 'u'))).join('')}</ul>` : ''}` : ''}
    <div class="dashg">
      <section class="gd" aria-label="선택한 날짜의 할 일"><div class="dh"><div><h2>${d === TODAY ? '오늘 할 일' : '할 일'}</h2><p>${fDw(d)}</p></div>${day.length ? `<b class="cnt" aria-label="할 일 ${day.length}개 중 ${dn}개 완료">${dn}/${day.length}</b>` : ''}<span class="sp"></span>${d === TODAY ? '' : '<button type="button" class="btn sm" data-a="today">오늘로</button>'}${ib('left', '전날', 'day', 'data-v="-1"')}${ib('right', '다음 날', 'day', 'data-v="1"')}</div>
        ${dues.length ? `<div class="dues"><h3>이날 마감하는 업무</h3><ul>${dues.map((t) => `<li class="${on(t)}" data-k="due-${t.id}" data-id="${t.id}" data-ctx>${stIcon(t.status)}<button type="button" class="tt" data-a="open" data-id="${t.id}">${esc(nameOf(t))}</button>${prog(t) ? bar(prog(t)) : ''}</li>`).join('')}</ul></div>` : ''}
        ${quick('day', d === TODAY ? '오늘 할 일을 적고 Enter' : `${fD(d)}에 할 일을 적고 Enter`, `data-kind="todo" data-date="${d}"`)}
        <ul class="tlist">${day.map((t) => todoRow(t, 'd')).join('')}</ul>${day.length ? '' : empty(`${d === TODAY ? '오늘' : '이날'} 할 일이 아직 없습니다. 위에 바로 적거나 진행 중인 업무에서 가져오세요.`)}
        <button type="button" class="btn imp" data-a="import">${ic('in')}진행 업무에서 가져오기</button></section>
      <section class="gc" aria-label="달력">${monthNav(S.month, 'month')}${calGrid(S.month, 'pickday', deco, (x) => x === d)}<ul class="leg"><li><i class="plan"></i>예정</li><li><i class="doing"></i>진행 중</li><li><i class="done"></i>완료</li><li><u></u>업무 마감</li></ul></section>
      <section class="ga"><div class="dh"><h2>진행 중인 업무</h2><b class="cnt">${act.length}</b><span class="sp"></span><small>마감 빠른 순</small></div>${act.length ? `<ul class="wlist">${act.map((t) => workRow(t, 'a')).join('')}</ul>` : empty('진행 중인 업무가 없습니다. 예정된 업무를 시작하거나 새로 만드세요.', '<button type="button" class="btn sm" data-a="nav" data-v="work">프로젝트 업무 보기</button>')}</section>
    </div>`;
  },
  work() {
    let a = ix().works;
    if (S.star) a = a.filter((t) => t.star);
    const list = S.wf !== 'all' || S.layout === 'list';
    if (S.wf !== 'all') a = a.filter((t) => t.status === S.wf);
    const head = `<header class="vh"><h1>프로젝트 업무</h1><span class="sp"></span><div class="tools">${seg(
      'wf',
      S.wf,
      [
        ['all', '전체'],
        ['plan', '예정'],
        ['doing', '진행 중'],
        ['done', '완료'],
      ],
      '상태로 거르기',
    )}<button type="button" class="btn sm tog" data-a="starf" aria-pressed="${S.star}">${ic('star')}주요 업무만</button>${seg(
      'layout',
      list ? 'list' : 'board',
      [
        ['board', ic('board') + '보드'],
        ['list', ic('todo') + '목록'],
      ],
      '보기 방식',
    )}</div></header>`;
    if (!ix().works.length)
      return (
        head +
        `<div class="pad">${empty('프로젝트 업무가 없습니다. 며칠 이상 걸리는 일을 만들어 보세요.', '<button type="button" class="btn pri" data-a="newWork">첫 업무 만들기</button>')}</div>`
      );
    if (!a.length)
      return (
        head +
        `<div class="pad">${empty('조건에 맞는 업무가 없습니다.', '<button type="button" class="btn sm" data-a="wreset">조건 지우기</button>')}</div>`
      );
    if (!list) return head + board(a, 'work');
    return (
      head +
      `<div class="pad">${['doing', 'plan', 'done']
        .map((s) => {
          const g = a.filter((t) => t.status === s).sort(s === 'done' ? byDone : byDue);
          if (!g.length) return '';
          const k = 'l' + s,
            n = S.more[k] ? g.length : Math.min(30, g.length);
          return `<section class="grp" data-k="g-${s}"><h2>${stIcon(s)}${ST[s]}<b>${g.length}</b></h2><ul class="llist">${g
            .slice(0, n)
            .map((t) => listRow(t, 'l'))
            .join(
              '',
            )}</ul>${g.length > n ? `<button type="button" class="more" data-a="more" data-v="${k}">${g.length - n}개 더 보기</button>` : ''}</section>`;
        })
        .join('')}</div>`
    );
  },
  todo() {
    const a = ix().todos,
      by = new Map();
    a.forEach((t) => {
      const k = t.start;
      by.has(k) || by.set(k, []);
      by.get(k).push(t);
    });
    const days = [...by.keys()].sort().reverse(),
      n = S.more.todo ? days.length : 40;
    return `<header class="vh"><h1>날짜별 할 일</h1></header><div class="pad narrow">${quick('todo', '오늘 할 일을 적고 Enter', `data-kind="todo" data-date="${TODAY}"`)}${
      days.length
        ? days
            .slice(0, n)
            .map((d) => {
              const g = by.get(d).sort((x, y) => x.created - y.created),
                f = g.filter((t) => t.status === 'done').length;
              return `<section class="grp day${d === TODAY ? ' tdy' : ''}" data-k="td-${d}"><h2><button type="button" data-a="goDay" data-d="${d}" title="대시보드에서 이날 보기">${fDw(d)}</button>${d === TODAY ? '<em>오늘</em>' : ''}<b aria-label="${g.length}개 중 ${f}개 완료">${f}/${g.length}</b></h2><ul class="tlist">${g.map((t) => todoRow(t, 't')).join('')}</ul></section>`;
            })
            .join('') +
          (days.length > n
            ? `<button type="button" class="more" data-a="more" data-v="todo">이전 날짜 ${days.length - n}일 더 보기</button>`
            : '')
        : empty('할 일이 아직 없습니다. 위에 한 줄 적으면 오늘 할 일로 들어갑니다.')
    }</div>`;
  },
  done() {
    const { works, todos } = ix(),
      all = [...works, ...todos].filter((t) => t.status === 'done').sort(byDone),
      a = all.filter((t) => S.dk === 'all' || t.kind === S.dk);
    const row = (t) =>
      `<li class="drow${on(t)}" data-k="f-${t.id}" data-id="${t.id}" data-ctx><span class="kd k-${t.kind}">${t.kind === 'work' ? '업무' : '할 일'}</span><div class="tb"><button type="button" class="tt" data-a="open" data-id="${t.id}">${esc(nameOf(t))}</button><div class="meta">${pTag(t)}${qOf(t) ? `<span>${qShort(qOf(t))}</span>` : ''}${(t.start || t.end) && !(t.start === t.end && t.end === t.doneAt) ? `<span>${periodText(t)}</span>` : ''}${S.dg === 'q' && t.doneAt ? `<span>${fD(t.doneAt)} 완료</span>` : ''}</div></div>${stBtn(t, 'soft')}</li>`;
    const head = `<header class="vh"><h1>완료 업무</h1><span class="sp"></span><div class="tools">${seg(
      'dk',
      S.dk,
      [
        ['all', '전체'],
        ['work', '프로젝트 업무'],
        ['todo', '할 일'],
      ],
      '종류',
    )}${seg(
      'dg',
      S.dg,
      [
        ['day', '완료일별'],
        ['q', '분기별'],
      ],
      '묶는 방법',
    )}</div></header>`;
    if (!all.length)
      return (
        head +
        `<div class="pad">${empty('완료한 일이 아직 없습니다. 할 일을 체크하면 여기에 날짜별로 쌓입니다.', '<button type="button" class="btn sm" data-a="nav" data-v="dash">오늘 할 일로 가기</button>')}</div>`
      );
    if (!a.length)
      return (
        head +
        `<div class="pad">${empty(`완료한 ${S.dk === 'work' ? '프로젝트 업무가' : '할 일이'} 없습니다.`)}</div>`
      );
    if (S.dg === 'day') {
      const by = new Map();
      a.forEach((t) => {
        const k = t.doneAt || '';
        by.has(k) || by.set(k, []);
        by.get(k).push(t);
      });
      const ks = [...by.keys()],
        n = S.more.done ? ks.length : 30;
      return (
        head +
        `<div class="pad narrow">${ks
          .slice(0, n)
          .map(
            (k) =>
              `<section class="grp" data-k="fd-${k}"><h2>${k ? fDw(k) : '완료일 없음'}${k === TODAY ? '<em>오늘</em>' : ''}<b>${by.get(k).length}</b></h2><ul>${by.get(k).map(row).join('')}</ul></section>`,
          )
          .join(
            '',
          )}${ks.length > n ? '<button type="button" class="more" data-a="more" data-v="done">더 보기</button>' : ''}</div>`
      );
    }
    const qf = (t) => (S.db === 'set' ? qOf(t) : quarterOf(t.doneAt)),
      yr = a.filter((t) => (qf(t) || '').startsWith(S.dy + '-')),
      c = (n) => yr.filter((t) => qf(t).endsWith('-' + n)),
      mx = Math.max(1, ...[1, 2, 3, 4].map((n) => c(n).length)),
      noq = a.filter((t) => !qf(t));
    return (
      head +
      `<div class="pad"><div class="ybar"><div class="yh">${ib('left', '이전 연도', 'dy', 'data-v="-1"')}<h2>${S.dy}년</h2>${ib('right', '다음 연도', 'dy', 'data-v="1"')}<span class="sp"></span>${seg(
        'db',
        S.db,
        [
          ['set', '지정한 분기'],
          ['done', '완료일'],
        ],
        '분기 집계 기준',
      )}</div><div class="yb"><button type="button" class="tot" data-a="dq" data-v="0" aria-pressed="${!S.dq}"><b>${yr.length}</b><span>연간 전체</span></button><div class="bars">${[1, 2, 3, 4].map((n) => `<button type="button" data-a="dq" data-v="${n}" aria-pressed="${S.dq === n}"><span>${n}분기</span><span class="bt"><i style="width:${(c(n).length / mx) * 100}%"></i></span><b>${c(n).length}</b></button>`).join('')}</div></div></div>${
        [4, 3, 2, 1]
          .filter((n) => (!S.dq || S.dq === n) && c(n).length)
          .map(
            (n) =>
              `<section class="grp" data-k="fq-${n}"><h2>${n}분기<b>${c(n).length}</b></h2><ul>${c(n).map(row).join('')}</ul></section>`,
          )
          .join('') || empty(`${S.dy}년${S.dq ? ` ${S.dq}분기` : ''}에 완료한 일이 없습니다.`)
      }${noq.length && !S.dq ? `<section class="grp"><h2>분기 없음<b>${noq.length}</b></h2><ul>${noq.map(row).join('')}</ul></section>` : ''}</div>`
    );
  },
  projects() {
    const { projects } = ix();
    const stat = (id) => {
      const { works, todos } = projectTasks(id);
      const counts = { plan: 0, doing: 0, done: 0 };
      for (const t of works) counts[t.status]++;
      return {
        ...counts,
        w: works.length,
        l: todos.length,
        r: works.length ? Math.round((counts.done / works.length) * 100) : 0,
      };
    };
    const one = (p, id) => {
      const s = stat(id);
      return `<li class="pcard" data-k="p-${id}" ${p ? `data-id="${id}" data-ctx` : ''}><div class="pt">${pIcon(p, 'lg')}<div><button type="button" class="tt" data-a="nav" data-v="project" data-arg="${id}">${esc(p ? p.name : '프로젝트 없음')}</button><p>${esc(p ? p.desc : '프로젝트를 정하지 않은 일')}</p></div>${p ? ib('dots', '더 보기', 'menu', `data-id="${id}" aria-haspopup="menu"`) : ''}</div><div class="pr"><b>${s.r}<small>%</small></b><div><span class="stack" role="img" aria-label="예정 ${s.plan}, 진행 중 ${s.doing}, 완료 ${s.done}">${s.w ? `<i class="done" style="flex:${s.done}"></i><i class="doing" style="flex:${s.doing}"></i><i class="plan" style="flex:${s.plan}"></i>` : ''}</span><span class="pc"><span>${stIcon('done')}완료 ${s.done}</span><span>${stIcon('doing')}진행 중 ${s.doing}</span><span>${stIcon('plan')}예정 ${s.plan}</span></span></div></div><p class="pn">프로젝트 업무 ${s.w}개 · 할 일 ${s.l}개</p></li>`;
    };
    const act = projects.filter((p) => !p.archived),
      arc = projects.filter((p) => p.archived),
      none = stat('none');
    return `<header class="vh"><h1>프로젝트</h1></header><div class="pad">${act.length || none.w || none.l ? `<ul class="pgrid">${act.map((p) => one(p, p.id)).join('')}${none.w || none.l ? one(null, 'none') : ''}</ul>` : empty('프로젝트가 아직 없습니다. 관련된 업무를 묶을 프로젝트를 만들어 보세요.', '<button type="button" class="btn pri" data-a="newProject">첫 프로젝트 만들기</button>')}${
      arc.length
        ? `<section class="grp"><h2>${ic('box')}보관한 프로젝트<b>${arc.length}</b></h2><ul class="arc">${arc
            .map((p) => {
              const s = stat(p.id);
              return `<li data-k="arc-${p.id}" data-id="${p.id}" data-ctx>${pIcon(p)}<button type="button" class="tt" data-a="nav" data-v="project" data-arg="${p.id}">${esc(p.name)}</button><span class="mut">업무 ${s.w}개, 완료율 ${s.r}%</span><button type="button" class="btn sm" data-a="unarchive" data-id="${p.id}">보관 해제</button>${ib('dots', '더 보기', 'menu', `data-id="${p.id}" aria-haspopup="menu"`)}</li>`;
            })
            .join('')}</ul></section>`
        : ''
    }</div>`;
  },
  project() {
    const id = S.route.arg,
      p = S.items.get(id);
    if (!p && id !== 'none')
      return `<header class="vh"><h1>프로젝트</h1></header><div class="pad">${empty('이 프로젝트를 찾을 수 없습니다. 삭제됐을 수 있습니다.', '<button type="button" class="btn sm" data-a="nav" data-v="projects">프로젝트 목록</button>')}</div>`;
    const { works: w, todos } = projectTasks(id),
      l = todos.slice(),
      dn = w.filter((t) => t.status === 'done').length,
      r = w.length ? Math.round((dn / w.length) * 100) : 0;
    const by = new Map();
    l.sort(
      (a, b) => (S.po === 'new' ? -1 : 1) * (a.start.localeCompare(b.start) || a.created - b.created),
    ).forEach((t) => {
      const k = t.start.slice(0, 7);
      by.has(k) || by.set(k, []);
      by.get(k).push(t);
    });
    return `<header class="vh ph"><div class="pt">${pIcon(p, 'lg')}<div><h1>${esc(p ? p.name : '프로젝트 없음')}</h1><p>${esc(p ? p.desc : '프로젝트를 정하지 않은 일이 모입니다.')}</p></div></div><span class="sp"></span>${p?.archived ? '<span class="kd">보관됨</span>' : ''}${w.length ? `<div class="prate"><b>${r}<small>%</small></b><span class="track"><i style="width:${r}%"></i></span></div>` : ''}${p ? `<div class="tools"><button type="button" class="btn sm" data-a="editProject" data-id="${id}">${ic('edit')}수정</button>${ib('dots', '더 보기', 'menu', `data-id="${id}" aria-haspopup="menu"`)}</div>` : ''}</header>${board(w, 'p' + id, { pid: p ? id : '', proj: false })}
    <div class="pad"><section class="ptodo"><div class="dh"><h2>소속 할 일</h2><b class="cnt">${l.length}</b><span class="sp"></span>${
      l.length
        ? seg(
            'po',
            S.po,
            [
              ['new', '최신순'],
              ['old', '오래된순'],
            ],
            '정렬',
          )
        : ''
    }</div>${
      l.length
        ? [...by]
            .map(([m, g]) => {
              const c = S.pmClosed.has(id + m);
              return `<section class="grp" data-k="pm-${m}"><h3><button type="button" data-a="pm" data-v="${id + m}" aria-expanded="${!c}">${ic('right')}${+m.slice(0, 4)}년 ${+m.slice(5)}월<b>${g.length}</b></button></h3>${c ? '' : `<ul class="tlist">${g.map((t) => todoRow(t, 'pt', { proj: false, date: true })).join('')}</ul>`}</section>`;
            })
            .join('')
        : empty('이 프로젝트에 속한 할 일이 없습니다. 진행 중인 업무에서 가져오면 여기에 모입니다.')
    }</section></div>`;
  },
  q() {
    const q = S.route.arg,
      w = ix().works.filter((t) => qOf(t) === q),
      l = ix()
        .todos.filter((t) => qOf(t) === q)
        .sort((a, b) => b.start.localeCompare(a.start) || a.created - b.created),
      dw = w.filter((t) => t.status === 'done').length,
      dl = l.filter((t) => t.status === 'done').length,
      tot = w.length + l.length,
      n = S.more['q' + q] ? l.length : 30;
    return `<header class="vh"><h1>${qLabel(q)}</h1>${q === quarterOf(TODAY) ? '<em class="nowq">이번 분기</em>' : ''}</header><div class="qsum"><div><b>${w.length}</b><span>프로젝트 업무</span></div><div><b>${l.length}</b><span>할 일</span></div><div class="dn"><b>${dw + dl}</b><span>완료</span></div><div class="qbar"><span class="track"><i style="width:${tot ? ((dw + dl) / tot) * 100 : 0}%"></i></span><span>업무 ${dw}개, 할 일 ${dl}개를 끝냈습니다</span></div></div>${board(w, 'q' + q, { qv: q, q: false })}<div class="pad"><section class="ptodo"><div class="dh"><h2>할 일</h2><b class="cnt">${l.length}</b></div>${
      l.length
        ? `<ul class="tlist">${l
            .slice(0, n)
            .map((t) => todoRow(t, 'qt', { date: true }))
            .join(
              '',
            )}</ul>${l.length > n ? `<button type="button" class="more" data-a="more" data-v="q${q}">${l.length - n}개 더 보기</button>` : ''}`
        : empty('이 분기에 속한 할 일이 없습니다.')
    }</section></div>`;
  },
  search() {
    const ws = S.q.toLowerCase().split(/\s+/).filter(Boolean);
    const { searchText } = ix();
    const hit = (t) => {
      let text = searchText.get(t.id);
      if (text === undefined) {
        text = [
          t.title,
          plain(t.body),
          projOf(t)?.name,
          ...t.subs.map((s) => s.name),
          ...t.files.map((f) => f.name),
          ...allDocs(t.id).flatMap((d) => [d.title, plain(d.body), ...(d.files || []).map((f) => f.name)]),
        ]
          .join('\n')
          .toLowerCase();
        searchText.set(t.id, text);
      }
      return ws.every((word) => text.includes(word));
    };
    const w = ws.length ? ix().works.filter(hit).sort(byDue) : [],
      l = ws.length
        ? ix()
            .todos.filter(hit)
            .sort((a, b) => b.start.localeCompare(a.start))
        : [];
    return `<header class="vh"><h1>검색</h1></header><div class="pad"><label class="msearch">${ic('search')}<input type="search" data-k="mq" data-i="q" value="${esc(S.q)}" placeholder="업무, 문서, 첨부 검색" aria-label="검색어"></label>${
      !ws.length
        ? empty('제목, 설명, 하위 업무, 문서 내용, 첨부 이름에서 찾습니다.')
        : !w.length && !l.length
          ? empty(`${esc(qj(S.q, '이/가'))} 들어 있는 일이 없습니다. 다른 말로 찾아보세요.`)
          : `${
              w.length
                ? `<section class="grp" data-k="sw"><h2>프로젝트 업무<b>${w.length}</b></h2><ul class="llist">${w
                    .slice(0, 80)
                    .map((t) => listRow(t, 's'))
                    .join('')}</ul></section>`
                : ''
            }${
              l.length
                ? `<section class="grp" data-k="sl"><h2>할 일<b>${l.length}</b></h2><ul class="tlist">${l
                    .slice(0, 80)
                    .map((t) => todoRow(t, 's', { date: true }))
                    .join('')}</ul></section>`
                : ''
            }`
    }</div>`;
  },
  trash() {
    const a = ix().trash;
    return `<header class="vh"><h1>휴지통</h1><span class="sp"></span>${a.length ? '<button type="button" class="btn sm dan" data-a="emptyTrash">휴지통 비우기</button>' : ''}</header><div class="pad narrow">${
      a.length
        ? `<ul class="trl">${a
            .map((i) => {
              const k = i.type === 'doc' ? '문서' : i.kind === 'todo' ? '할 일' : '업무',
                n = i.type === 'doc' ? i : i;
              return `<li data-k="x-${i.id}"><span class="kd k-${i.type === 'doc' ? 'doc' : i.kind}">${k}</span><div class="tb"><span class="tt">${esc(i.title || '제목 없음')}</span><div class="meta"><span>${fD(ymd(new Date(n.deleted)))}에 삭제</span>${i.type === 'doc' && S.items.get(i.taskId) ? `<span>${esc(nameOf(S.items.get(i.taskId)))}</span>` : ''}</div></div><button type="button" class="btn sm" data-a="restore" data-id="${i.id}">복원</button></li>`;
            })
            .join('')}</ul>`
        : empty('휴지통이 비어 있습니다. 삭제한 업무, 할 일, 문서가 여기로 옵니다.')
    }</div>`;
  },
  prefs() {
    const c = countsOf([...S.items.values()]),
      last = LS.get('lastBackup', null),
      ok = S.save !== 'fail';
    c['문서'] = ix().docs.length;
    const arcN = ix().projects.filter((p) => p.archived).length;
    return `<header class="vh"><h1>설정 및 백업</h1></header><div class="pad narrow set">
    <section class="safe ${ok ? '' : 'bad'}">${ic(ok ? 'done' : 'warn')}<div><h2>${ok ? '이 기기에 자동으로 저장하고 있습니다' : '저장하지 못했습니다'}</h2><p>${ok ? '업무와 첨부파일은 로컬 파일에만 저장됩니다. 다른 기기와 자동으로 동기화되지 않습니다.' : esc(S.saveWhy) + ' 지금 ZIP으로 내보내면 내용을 지킬 수 있습니다.'}</p><p class="mut">마지막 백업: ${last ? fDw(ymd(new Date(last))) : '아직 없음'}</p></div></section>
    <section class="theme-settings"><h2>화면 모드</h2><div class="seg" role="group" aria-label="화면 모드">${['light', 'dark'].map((mode) => `<button type="button" data-theme-choice="${mode}" aria-pressed="${mode === themeMode()}">${themeIcon(mode)}${mode === 'light' ? '라이트' : '다크'}</button>`).join('')}</div></section>
    ${updateSettings()}
    <dl class="cnts">${['프로젝트', '프로젝트 업무', '할 일', '문서'].map((k) => `<div><dd>${c[k]}</dd><dt>${k}${k === '프로젝트' && arcN ? ` (보관 ${arcN}개 포함)` : ''}</dt></div>`).join('')}</dl>
    <section class="storage"><h2>로컬 저장 폴더</h2>
    <p>새 폴더로 데이터를 복사하거나 기존 gworks.sqlite가 있는 폴더를 열 수 있습니다. 원본은 그대로 남습니다.</p>
    <code class="location-path">${esc(S.file)}</code>
    <div class="acts"><button class="btn" data-a="showFolder">${ic('folder')}폴더 열기</button><button class="btn pri" data-a="switchFolder">저장 폴더 변경</button></div>
    </section>
    <section><h2>백업 내보내기</h2><p>모든 프로젝트, 업무, 할 일, 문서와 첨부 파일을 ZIP 하나로 저장합니다.</p><label class="cb"><input type="checkbox" class="ck" data-c="ztrash" ${S.zipTrash ? 'checked' : ''}>휴지통 ${c['휴지통']}개도 포함</label><button type="button" class="btn pri" data-a="exportZip">${ic('out')}ZIP으로 내보내기</button></section>
    <section><h2>백업 불러오기</h2><p>ZIP을 고르면 내용을 먼저 보여드리고, 확인한 뒤에 지금 데이터를 바꿉니다.</p><label class="btn filebtn">${ic('in')}ZIP 고르기<input type="file" accept=".zip,application/zip" data-c="importZip" aria-label="백업 ZIP 고르기"></label>${S.before ? `<div class="bef"><p>${fDw(ymd(new Date(S.before.at)))} ${new Date(S.before.at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })}에 바꾸기 직전의 데이터를 보관하고 있습니다. 업무 ${S.before.works}개, 할 일 ${S.before.todos}개.</p><button type="button" class="btn sm" data-a="revert">${ic('undo')}직전 데이터로 되돌리기</button></div>` : ''}</section>
    </div>`;
  },
};
function renderMain() {
  if (S.route.view !== 'search' && _ix?.searchText.size) _ix.searchText.clear();
  const m = $('#main'),
    v = S.route.view + (S.route.arg || '');
  const banner =
    S.save === 'fail'
      ? `<div class="failb" data-k="failb" role="alert">${ic('warn')}<p><b>저장되지 않았습니다.</b> ${esc(S.saveWhy)} 이 창을 닫기 전에 ZIP으로 내보내세요.</p><button type="button" class="btn sm" data-a="exportZip">ZIP으로 내보내기</button><button type="button" class="btn sm" data-a="retry">다시 저장</button></div>`
      : '';
  const html =
    banner + `<div class="view v-${S.route.view}" data-k="v-${v}">${(V[S.route.view] || V.dash)()}</div>`;
  const same = m.dataset.v === v;
  m.dataset.v = v;
  patch(m, html);
  if (!same) m.scrollTop = 0;
}

/* ───────── 10. 업무 상세 ───────── */
const crumbs = (it) => {
  const a = [],
    t = it.type === 'doc' ? taskOfDoc(it) : it,
    p = t && projOf(t),
    id = (t && pidOf(t)) || 'none';
  a.push(
    `<button type="button" data-a="nav" data-v="project" data-arg="${id}" data-close="1">${esc(p ? p.name : '프로젝트 없음')}</button>`,
  );
  if (it.type === 'doc') {
    if (t) a.push(`<button type="button" data-a="open" data-id="${t.id}">${esc(nameOf(t))}</button>`);
    pathOf(it)
      .reverse()
      .forEach((x) => {
        const d = get(x);
        if (d)
          a.push(`<button type="button" data-a="open" data-id="${x}">${esc(d.title || '제목 없음')}</button>`);
      });
  }
  return `<nav class="crumb" aria-label="경로">${a.join(ic('right'))}</nav>`;
};
const docTree = (id, lv = 0) =>
  kids(id)
    .map((d, _, all) => {
      const any = all.some((x) => kids(x.id).length),
        c = kids(d.id),
        k = 't-' + d.id,
        x = S.exp.has(k);
      return `<li data-k="dt-${d.id}"><div class="dr" data-id="${d.id}" data-ctx>${c.length ? `<button type="button" class="tw" data-a="exp" data-v="${k}" aria-expanded="${x}" aria-label="안에 든 문서 ${c.length}개 ${x ? '접기' : '펼치기'}">${ic('right')}</button>` : any ? '<span class="tw"></span>' : ''}<button type="button" class="tl" data-a="open" data-id="${d.id}">${ic('doc')}<span>${esc(d.title || '제목 없음')}</span>${c.length ? `<b title="안에 든 문서">${c.length}</b>` : ''}<time title="수정 ${fStamp(editedOf(d))}">${fWhen(editedOf(d))}</time></button><span class="ha">${ib('plus', '안에 새 문서', 'newDoc', `data-id="${d.id}"`)}${ib('dots', '더 보기', 'menu', `data-id="${d.id}" aria-haspopup="menu"`)}</span></div>${c.length && x ? `<ul>${docTree(d.id, lv + 1)}</ul>` : ''}</li>`;
    })
    .join('');
const FK = (f) =>
  f.mime.startsWith('image/')
    ? ['이미지', 'img']
    : f.mime.startsWith('video/')
      ? ['동영상', 'film']
      : /zip|compress|tar|7z|rar/.test(f.mime) || /\.(zip|7z|rar|gz|tar)$/i.test(f.name)
        ? ['압축 파일', 'box']
        : ['파일', 'clip'];
const sec = (it, k) => S.sec.has(it.id + k);

const P = {
  info(t) {
    const src = srcOf(t),
      q = qOf(t),
      d = dueInfo(t),
      late = d && d.c;
    const row = (l, v) => `<div class="ir"><dt>${l}</dt><dd>${v}</dd></div>`;
    return `<dl class="info">${row('상태', `<button type="button" class="val st ${t.status}" data-k="i-st" data-a="status" data-id="${t.id}" aria-haspopup="menu">${stIcon(t.status)}${ST[t.status]}</button>${t.status === 'done' ? chip(d) : ''}`)}${row(t.kind === 'todo' ? '날짜' : '기간', `<button type="button" class="val${periodText(t) ? '' : ' no'}" data-k="i-pe" data-a="period" data-id="${t.id}" aria-haspopup="dialog">${periodText(t) || '정하지 않음'}</button>${t.status !== 'done' && late ? chip(d) : ''}`)}${row('프로젝트', src ? `<span class="val fix" title="원본 업무의 프로젝트를 따릅니다">${pTag(t)}</span>` : `<button type="button" class="val" data-k="i-pr" data-a="project" data-id="${t.id}" aria-haspopup="menu">${pTag(t)}</button>`)}${row('분기', `<button type="button" class="val${q ? '' : ' no'}" data-k="i-q" data-a="quarter" data-id="${t.id}" aria-haspopup="menu">${q ? qLabel(q) : '정하지 않음'}${t.qFixed ? '<small>직접 고름</small>' : ''}</button>`)}${src ? row('원본 업무', `<button type="button" class="val src" data-k="i-src" data-a="open" data-id="${src.id}">${ic('link')}<span>${esc(nameOf(src))}</span></button>`) : ''}</dl>`;
  },
  desc(it) {
    const doc = it.type === 'doc',
      long = !doc && !S.route.full,
      op = S.openDesc.has(it.id);
    if (!doc && !hasBody(it.body) && !sec(it, 'desc')) return '';
    return `<section class="d-desc${doc ? ' isdoc' : ''}" data-k="s-desc">${doc ? '' : '<h3>설명</h3>'}<div class="clampw${long && !op ? ' may' : ''}" data-k="cw-${it.id}"><div class="ed" data-keep="ed-${it.id}" data-k="ed-${it.id}" data-ed="${it.id}"></div></div>${long ? `<button type="button" class="more dmore" data-a="descTog" data-id="${it.id}" hidden>${op ? '설명 접기' : '설명 모두 보기'}</button>` : ''}</section>`;
  },
  subs(t) {
    if (!t.subs.length && !sec(t, 'subs')) return '';
    const live = t.subs.filter((s) => !s.done),
      fin = t.subs.filter((s) => s.done),
      op = S.openDone.has(t.id),
      p = prog(t);
    const row = (s) =>
      `<li data-k="sb-${s.id}" class="${s.done ? 'done' : ''}"><input type="checkbox" class="ck" data-c="sub" data-id="${t.id}" data-sub="${s.id}" ${s.done ? 'checked' : ''} aria-label="${esc(s.name)} 완료"><textarea rows="1" class="fit" data-k="sn-${s.id}" data-i="sub" data-id="${t.id}" data-sub="${s.id}" maxlength="240" aria-label="하위 업무 이름">${esc(s.name)}</textarea>${ib('x', '하위 업무 삭제', 'delSub', `data-id="${t.id}" data-sub="${s.id}"`, 'hov')}</li>`;
    return `<section class="d-subs" data-k="s-subs"><div class="dh"><h3>하위 업무</h3>${p ? bar(p) : ''}</div><ul class="subs">${live.map(row).join('')}</ul>${quick('sub-' + t.id, '하위 업무를 적고 Enter', `data-kind="sub" data-id="${t.id}"`)}${fin.length ? `<button type="button" class="more fin" data-a="doneSubs" data-id="${t.id}" aria-expanded="${op}">${ic('right')}끝난 하위 업무 ${fin.length}개</button>${op ? `<ul class="subs">${fin.map(row).join('')}</ul>` : ''}` : ''}</section>`;
  },
  docs(it) {
    if (!kids(it.id).length) return '';
    return `<section class="d-docs" data-k="s-docs"><div class="dh"><h3>${it.type === 'doc' ? '안에 든 문서' : '하위 문서'}</h3><span class="sp"></span><button type="button" class="btn sm" data-a="newDoc" data-id="${it.id}">${ic('plus')}새 문서</button></div><ul class="dtree">${docTree(it.id)}</ul></section>`;
  },
  files(t) {
    if (!t.files?.length) return '';
    return `<section class="d-files" data-k="s-files"><div class="dh"><h3>첨부</h3><span class="sp"></span><label class="btn sm filebtn">${ic('plus')}파일 추가<input type="file" multiple data-c="attach" data-id="${t.id}" aria-label="첨부 파일 고르기"></label></div><ul class="files">${t.files
      .map((f) => {
        const [k, i] = FK(f);
        return `<li data-k="fl-${f.id}"><button type="button" class="fb" data-a="preview" data-id="${t.id}" data-v="${f.id}"><span class="th">${k === '이미지' ? `<img data-blob="${f.blob}" alt="">` : ic(i)}</span><span class="fn"><span>${esc(f.name)}</span><small>${k}, ${fSize(f.size)}</small></span></button>${ib('x', '첨부 삭제', 'delFile', `data-id="${t.id}" data-v="${f.id}"`, 'hov')}</li>`;
      })
      .join('')}</ul></section>`;
  },
  add(it) {
    const c = [];
    const t = it.type === 'task',
      b = (k, i, s) =>
        `<button type="button" class="btn sm" data-k="ad-${k}" data-a="addSec" data-id="${it.id}" data-v="${k}">${ic(i)}${s}</button>`;
    if (t && !hasBody(it.body) && !sec(it, 'desc')) c.push(b('desc', 'text', '설명'));
    if (t && !it.subs.length && !sec(it, 'subs')) c.push(b('subs', 'todo', '하위 업무'));
    if (!kids(it.id).length) c.push(b('docs', 'doc', '문서'));
    if (!it.files?.length)
      c.push(
        `<label class="btn sm filebtn">${ic('clip')}첨부<input type="file" multiple data-c="attach" data-id="${it.id}" aria-label="첨부 파일 고르기"></label>`,
      );
    return c.length ? `<div class="adds" data-k="adds"><span>추가</span>${c.join('')}</div>` : '';
  },
};
const docMeta = (d) => {
  const c = d.created,
    e = editedOf(d),
    same = e - c < 60000;
  return `<span title="${fStamp(c)}">작성 ${fWhen(c, 1)}</span>${same ? '' : `<span title="${fStamp(e)}">수정 ${fWhen(e, 1)}</span>`}`;
};
function importPicker() {
  const i = S.imp,
    w = ix()
      .works.filter((t) => t.status === 'doing' && t.subs.some((s) => !s.done))
      .sort(byDue),
    n = i.sel.size;
  return `<div class="impv"><h2>진행 업무에서 가져오기</h2><p class="mut">고른 하위 업무가 <b>${fDw(i.date)}</b> 할 일이 됩니다.</p>${
    w.length
      ? `<ul class="il">${w
          .map((t) => {
            const live = t.subs.filter((s) => !s.done),
              all = live.every((s) => i.sel.has(t.id + '|' + s.id));
            return `<li data-k="im-${t.id}"><div class="ih"><div>${pTag(t)}<b>${esc(nameOf(t))}</b></div><button type="button" class="btn sm" data-a="impAll" data-id="${t.id}" aria-pressed="${all}">${all ? '전체 해제' : '전체 선택'}</button></div>${live
              .map((s) => {
                const has = linked(t.id, s.id).find((x) => !x.deleted),
                  same = has && onDay(has, i.date);
                return `<label class="cb${same ? ' no' : ''}"><input type="checkbox" class="ck" data-c="imp" data-v="${t.id}|${s.id}" ${i.sel.has(t.id + '|' + s.id) ? 'checked' : ''} ${same ? 'disabled' : ''}><span>${esc(s.name)}</span>${has ? `<small>${same ? '이미 이날 할 일에 있음' : fD(has.start) + ' 할 일에 있음'}</small>` : ''}</label>`;
              })
              .join('')}</li>`;
          })
          .join('')}</ul>`
      : empty('가져올 하위 업무가 없습니다. 진행 중인 업무에 하위 업무를 먼저 적어 주세요.')
  }</div><footer class="impf"><label class="cb"><input type="checkbox" class="ck" data-c="impLink" ${i.link ? 'checked' : ''}>원본과 연결 <small>어느 쪽에서 끝내도 함께 완료됩니다</small></label><button type="button" class="btn pri" data-a="impGo" ${n ? '' : 'disabled'}>${n ? `${n}개 가져오기` : '하위 업무를 고르세요'}</button></footer>`;
}
function renderPanel() {
  const el = $('#panel'),
    it = get(S.route.item),
    app = $('#app');
  const show = it && !(it.deleted && S.route.item !== it.id);
  app.classList.toggle('has-panel', !!it);
  app.classList.toggle('full', !!it && S.route.full);
  $('#main').inert = !!it && (S.route.full || innerWidth <= 760);
  if (!it) {
    for (const editor of editors.values()) editor.rich.reset();
    editors.clear();
    el.innerHTML = '';
    el.hidden = true;
    return;
  }
  el.hidden = false;
  const doc = it.type === 'doc',
    draft = it === S.draft,
    todoDraft = draft && it.kind === 'todo',
    imp = todoDraft && S.draftMode === 'import';
  const twinOf = it.conflictOf && S.items.get(it.conflictOf);
  const head = `<header class="phd">${draft ? `<nav class="crumb"><span>${it.kind === 'todo' ? '새 할 일' : '새 프로젝트 업무'}</span></nav>` : crumbs(it)}${tableToolsHTML(it.id)}<div class="pa">${!doc && it.kind === 'work' ? starBtn(it) : ''}${ib(S.route.full ? 'shrink' : 'grow', S.route.full ? '사이드 패널로 보기' : '전체 페이지로 보기', 'full', '', 'fullb')}${draft ? '' : ib('dots', '더 보기', 'menu', `data-id="${it.id}" aria-haspopup="menu"`)}${ib('x', '닫기 (Esc)', 'closeItem')}</div></header>`;
  const mode = todoDraft
    ? `<div class="dmode">${seg(
        'dmode',
        S.draftMode,
        [
          ['write', '직접 입력'],
          ['import', '진행 업무에서 가져오기'],
        ],
        '할 일을 만드는 방법',
      )}</div>`
    : '';
  const notes =
    (twinOf && !twinOf.deleted
      ? `<div class="twin">${ic('warn')}<p>같은 항목을 두 곳에서 동시에 고쳐 두 버전을 남겼습니다. 필요한 쪽만 남기고 지우세요.</p><button type="button" class="btn sm" data-a="open" data-id="${twinOf.id}">다른 버전 열기</button></div>`
      : '') +
    (it.deleted
      ? `<div class="twin">${ic('trash')}<p>휴지통에 있는 항목입니다.</p><button type="button" class="btn sm" data-a="restore" data-id="${it.id}">복원</button></div>`
      : '');
  const title = `<textarea rows="1" class="title fit" id="title" data-k="ti-${it.id}" data-i="title" data-id="${it.id}" maxlength="${doc ? 120 : 240}" placeholder="${doc ? '문서 제목' : it.kind === 'todo' ? '할 일 제목' : '업무 제목'}" aria-label="제목">${esc(it.title)}</textarea>`;
  let body;
  if (imp) body = importPicker();
  else if (doc)
    body = `<div class="dl">${title}<p class="dmeta" id="dmeta">${docMeta(it)}</p>${P.desc(it)}${P.docs(it)}${P.files(it)}${P.add(it)}</div>`;
  else if (S.route.full)
    body = `<div class="dl">${title}${P.desc(it)}${P.docs(it)}${P.files(it)}${P.add(it)}</div><div class="dr2">${P.info(it)}${P.subs(it)}</div>`;
  else
    body = `<div class="dl">${title}${P.info(it)}${P.desc(it)}${P.subs(it)}${P.docs(it)}${P.files(it)}${P.add(it)}</div>`;
  const key = it.id + S.route.full,
    same = el.dataset.v === key;
  el.dataset.v = key;
  patch(el, `${head}${mode}<div class="pbody${doc ? ' docb' : ''}" data-k="pb-${it.id}">${notes}${body}</div>`);
  if (!same) $('.pbody', el).scrollTop = 0;
  mountEditors();
  fitAll(el);
  clampCheck();
}
const FS = CSS.supports('field-sizing', 'content');
const fit = (t) => {
  if (FS) return;
  t.style.height = 'auto';
  t.style.height = t.scrollHeight + 'px';
};
const fitAll = (r) => FS || $$('textarea', r).forEach(fit);
/* W-17: 사이드 패널에서 긴 설명은 접는다 */
function clampCheck() {
  $$('.clampw').forEach((w) => {
    const m = w.parentNode.querySelector('.dmore');
    if (!m) return;
    const long = w.firstElementChild.scrollHeight > 250;
    w.classList.toggle('cut', long && w.classList.contains('may'));
    m.hidden = !long;
  });
}

/* ───────── 11. 본문 편집기 ───────── */
const editors = new Map(),
  undoStacks = new Map();
const nb = (t, o = {}) => ({
  id: 'b' + uid(),
  t,
  ...(t === 'table' ? TableGrid.create() : t === 'img' ? { blob: null, cap: '' } : { v: '' }),
  ...(t === 'code' ? { lang: LANGS[0] } : {}),
  ...o,
});
const TN = { t: '글', h: '소제목', img: '이미지', table: '표', code: '코드' };
/* 본문 블록 범위. 클립보드에는 텍스트와 임시 식별자만 내보내며,
   같은 창으로 붙일 때만 저장된 블록 종류와 이미지 참조를 복원한다. */
let blockClip = null;
const cloneBlocks = (blocks) => structuredClone(blocks).map((b) => ({ ...b, id: 'b' + uid() }));
const blockText = (blocks) => {
  const nested = blocks.some((b) => Rich.depth(b)),
    number = Rich.numbering();
  return blocks
    .map((b) => {
      const n = number(b);
      if (nested && Rich.isList(b)) return Rich.markdown(b, 3, n, true);
      return b.t === 'img' ? b.cap || '[이미지]' : blockValue(b);
    })
    .join('\n');
};
class BlockSelection {
  constructor(editor) {
    this.ed = editor;
    this.host = editor.host;
    this.anchor = this.end = -1;
  }
  get active() {
    return this.anchor >= 0;
  }
  get lo() {
    return Math.min(this.anchor, this.end);
  }
  get hi() {
    return Math.max(this.anchor, this.end);
  }
  get picked() {
    return this.ed.bs.slice(this.lo, this.hi + 1);
  }
  mount() {
    const H = this.host,
      mod = isMac ? '⌘' : 'Ctrl+';
    const btn = (id, icon, title, label = '', key = '') =>
      `<button type="button" data-range="${id}" aria-label="${title}" title="${title}${key ? ' (' + key + ')' : ''}">${icon.startsWith('<') ? icon : ic(icon)}${label ? '<span>' + label + '</span>' : ''}</button>`;
    const all =
      '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7V4h3m4 0h4m4 0h3v3M3 11v2m18-2v2M3 17v3h3m4 0h4m4 0h3v-3M7 10h10m-10 4h7"/></svg>';
    const dup =
      '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2m6.5-.5h6m-3-3v6"/></svg>';
    this.nodes = $$('.bks > .bk', H);
    $('.edbar i', H).insertAdjacentHTML('afterend', btn('all', all, '블록 전체 선택', '', mod + 'A'));
    H.insertAdjacentHTML(
      'beforeend',
      `<div class="edbar rangebar" role="toolbar" aria-label="선택한 블록 편집" hidden>
      <strong role="status" aria-live="polite"></strong>
      ${btn('menu', 'dots', '블록 메뉴')}
      ${btn('copy', 'copy', '선택한 블록 복사', '복사', mod + 'C')}
      ${btn('inline', 'code', '인라인 코드', '인라인 코드')}
      ${btn('duplicate', dup, '선택한 블록 복제', '복제', mod + 'D')}<i></i>
      ${btn('up', 'up', '선택한 블록 위로 이동', '', 'Alt+↑') + btn('down', 'dn', '선택한 블록 아래로 이동', '', 'Alt+↓')}
      ${btn('delete', 'trash', '선택한 블록 삭제', '삭제', 'Delete')}<i></i>${btn('cancel', 'x', '선택 해제', '', 'Esc')}
      </div><input class="range-input" type="text" tabindex="-1" autocomplete="off" spellcheck="false" aria-label="선택한 블록" hidden>`,
    );
    this.bar = $('.rangebar', H);
    this.proxy = $('.range-input', H);
  }
  clear() {
    if (!this.active) return;
    this.anchor = this.end = -1;
    this.host.classList.remove('has-range');
    for (const node of $$('.bk.picked', this.host)) {
      node.classList.remove('picked');
      $('.grip', node).setAttribute('aria-pressed', 'false');
    }
    this.bar.hidden = true;
    this.proxy.hidden = true;
    this.proxy.value = '';
  }
  leave(which = this.end, pos = 'end') {
    const id = this.ed.bs[which]?.id;
    this.clear();
    if (id) this.ed.focus(id, pos);
  }
  pick(a, b = a) {
    if (!this.nodes[a] || !this.nodes[b]) return;
    const first = !this.active;
    this.anchor = a;
    this.end = b;
    this.ed.cur = this.ed.bs[b].id;
    this.nodes.forEach((n, i) => {
      const picked = i >= this.lo && i <= this.hi;
      if (n.classList.contains('picked') === picked) return;
      n.classList.toggle('picked', picked);
      $('.grip', n).setAttribute('aria-pressed', String(picked));
    });
    $('[data-range="menu"]', this.bar).hidden = this.lo !== this.hi;
    this.host.classList.add('has-range');
    this.bar.hidden = this.proxy.hidden = false;
    $('strong', this.bar).textContent = this.hi - this.lo + 1 + '개 선택';
    $('[data-range="up"]', this.bar).disabled = this.lo === 0;
    $('[data-range="down"]', this.bar).disabled = this.hi === this.nodes.length - 1;
    if (first || document.activeElement !== this.proxy) {
      window.getSelection()?.removeAllRanges();
      this.focusProxy();
    }
  }
  openMenu() {
    if (!this.active || this.lo !== this.hi) return;
    const node = this.nodes[this.lo];
    this.ed.menu($('.grip', node), node.dataset.b);
  }
  focusProxy() {
    // 실제 텍스트 입력란에 포커스를 두어 브라우저의 복사, 잘라내기, 한글 조합을 받는다.
    this.proxy.value = '\u200b';
    this.proxy.focus({ preventScroll: true });
    this.proxy.select();
  }
  replace(news = []) {
    if (!this.active) return;
    const e = this.ed,
      i = this.lo;
    e.bs.splice(i, this.hi - i + 1, ...news);
    e.draw();
    const target = news.at(-1) || e.bs[i] || e.bs.at(-1);
    e.focus(target.id, news.length || !e.bs[i] ? 'end' : 0);
    e.commit();
  }
  move(delta) {
    const e = this.ed,
      i = this.lo + delta,
      count = this.hi - this.lo + 1;
    if (i < 0 || i + count > e.bs.length) return;
    const a = this.anchor + delta,
      b = this.end + delta,
      group = e.bs.splice(this.lo, count);
    e.bs.splice(i, 0, ...group);
    e.draw();
    this.pick(a, b);
    e.commit();
    this.nodes[delta < 0 ? this.lo : this.hi].scrollIntoView({ block: 'nearest' });
  }
  duplicate() {
    const e = this.ed,
      start = this.hi + 1,
      copy = cloneBlocks(this.picked);
    e.bs.splice(start, 0, ...copy);
    e.draw();
    this.pick(start, start + copy.length - 1);
    e.commit();
    this.nodes[start].scrollIntoView({ block: 'nearest' });
  }
  clipboard(ev) {
    if (!this.active || !ev.clipboardData) return;
    const blocks = structuredClone(this.picked),
      text = blockText(blocks),
      token = uid();
    ev.preventDefault();
    ev.stopPropagation();
    try {
      ev.clipboardData.setData('text/plain', text);
      try {
        ev.clipboardData.setData(
          'text/html',
          '<div data-moa-selection="' + token + '">' + esc(text).replace(/\n/g, '<br>') + '</div>',
        );
      } catch {}
      try {
        ev.clipboardData.setData('application/x-moa-selection', token);
      } catch {}
      blockClip = { token, blocks, text };
      this.didCopy = true;
      if (ev.type === 'cut') this.replace();
      toast(blocks.length + '개 블록을 ' + (ev.type === 'cut' ? '잘라냈습니다.' : '복사했습니다.'));
    } catch {
      toast('클립보드에 복사하지 못했습니다.', null, true);
    }
  }
  async copyButton() {
    this.focusProxy();
    this.didCopy = false;
    try {
      document.execCommand('copy');
    } catch {}
    if (this.didCopy) return;
    const blocks = structuredClone(this.picked),
      text = blockText(blocks);
    try {
      await navigator.clipboard.writeText(text);
      blockClip = { blocks, text, plain: true };
      toast(blocks.length + '개 블록을 복사했습니다.');
    } catch {
      toast((isMac ? '⌘C' : 'Ctrl+C') + '로 복사해 주세요.');
    }
  }
  paste(ev) {
    const data = ev.clipboardData;
    if (!data) return;
    const e = this.ed,
      clip = blockClip,
      text = data.getData('text/plain').replace(/\r\n?/g, '\n');
    if (
      clip &&
      (clip.plain
        ? text && text === clip.text
        : data.getData('application/x-moa-selection') === clip.token ||
          data.getData('text/html').includes('data-moa-selection="' + clip.token + '"'))
    ) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const news = cloneBlocks(clip.blocks);
      if (this.active) return this.replace(news);
      const i = e.bs.findIndex((b) => b.id === e.cur),
        old = e.bs[i],
        t = ev.target;
      if (Rich.editable(old) && t.matches('.prose')) {
        const { start, end } = selectionIn(t),
          offset = fieldOffset(t, old);
        const arr = [];
        if (offset + start) arr.push({ ...old, marks: undefined, ...Rich.part(old, 0, offset + start) });
        arr.push(...news);
        if (offset + end < old.v.length) arr.push(nb('t', Rich.part(old, offset + end)));
        e.bs.splice(i, 1, ...arr);
        e.draw();
        e.focus(news.at(-1).id, 'end');
        e.commit();
      } else e.insert(news);
    } else if (this.active && ![...data.files].some((f) => f.type.startsWith('image/'))) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if (text) this.replace(text.split('\n').map((v) => nb('t', { v })));
    }
  }
  key(ev) {
    if (ev.target.closest('.grid-wrap')) return;
    if (ev.isComposing || ev.keyCode === 229) return;
    const key = ev.key,
      mod = (ev.metaKey || ev.ctrlKey) && !ev.altKey,
      e = this.ed;
    const handled = () => {
      ev.preventDefault();
      ev.stopImmediatePropagation();
    };
    // A held key must not keep deleting text after focus moves into the next block.
    if (!ev.repeat) this.deleting = false;
    if (key === 'Backspace' || key === 'Delete') {
      if (this.deleting) return handled();
      if (this.active || ev.target.matches('.grip')) {
        handled();
        this.deleting = true;
        if (!this.active) this.pick(this.nodes.indexOf(ev.target.closest('.bk')));
        return this.replace();
      }
    }
    if (mod && !ev.shiftKey && (key.toLowerCase() === 'a' || ev.code === 'KeyA')) {
      handled();
      this.pick(0, e.bs.length - 1);
      return;
    }
    const dy = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
    if (!this.active) {
      if (dy && ev.shiftKey && !mod && !ev.altKey && ev.target.matches('.bk textarea,.cap,.prose')) {
        const t = ev.target,
          i = this.nodes.indexOf(t.closest('.bk'));
        const range = selectionIn(t);
        if (this.nodes[i + dy] && (dy < 0 ? range.start === 0 : range.end === range.length)) {
          handled();
          this.pick(i, i + dy);
          this.nodes[i + dy].scrollIntoView({ block: 'nearest' });
        }
      }
      return;
    }
    if (key === 'Escape') {
      handled();
      return this.leave();
    }
    if (mod && (key.toLowerCase() === 'd' || ev.code === 'KeyD')) {
      handled();
      return this.duplicate();
    }
    if (dy && ev.altKey) {
      handled();
      return this.move(dy);
    }
    if (dy && ev.shiftKey) {
      handled();
      this.pick(this.anchor, this.end + dy);
      this.nodes[this.end].scrollIntoView({ block: 'nearest' });
      return;
    }
    if (ev.target !== this.proxy) return;
    if (key === 'Enter') {
      handled();
      if (this.lo === this.hi) return this.openMenu();
      return this.replace([nb('t')]);
    }
    if (dy || key === 'ArrowLeft' || key === 'ArrowRight') {
      handled();
      const left = dy < 0 || key === 'ArrowLeft';
      return this.leave(left ? this.lo : this.hi, left ? 0 : 'end');
    }
  }
  pointer(ev) {
    if (ev.target.closest('.grid-wrap')) {
      this.clear();
      this.suppressClick = false;
      return;
    }
    const H = this.host,
      node = ev.target.closest('.bk');
    if (ev.button !== 0 || ev.isPrimary === false || ev.target.closest('.rangebar')) return;
    const i = this.nodes.indexOf(node),
      last = this.active ? this.anchor : this.ed.bs.findIndex((b) => b.id === this.ed.cur);
    if (i >= 0 && last >= 0 && ev.shiftKey && (i !== last || this.active)) {
      ev.preventDefault();
      this.suppressClick = true;
      this.pick(last, i);
      return;
    }
    this.suppressClick = false;
    this.clear();
    if (i < 0 || ev.pointerType === 'touch' || ev.target.closest('.grip,.cdh,.fold-switch,.note-check')) return;
    const abort = new AbortController(),
      opt = { capture: true, signal: abort.signal };
    let on = false,
      y = ev.clientY,
      frame = 0;
    const scroll = H.closest('.pbody');
    const stop = () => {
      abort.abort();
      cancelAnimationFrame(frame);
      H.classList.remove('range-drag');
    };
    const update = () => {
      if (!H.isConnected || !node.isConnected) return stop();
      let j = i;
      if (y < node.getBoundingClientRect().top) {
        while (j > 0 && y < this.nodes[j].getBoundingClientRect().top) j--;
      } else while (j < this.nodes.length - 1 && y >= this.nodes[j].getBoundingClientRect().bottom) j++;
      if (!on && i === j) return;
      if (!on) {
        on = true;
        this.suppressClick = true;
        H.classList.add('range-drag');
        try {
          H.setPointerCapture(ev.pointerId);
        } catch {}
      }
      if (this.anchor !== i || this.end !== j) this.pick(i, j);
    };
    const tick = () => {
      frame = 0;
      if (!on || !scroll || abort.signal.aborted) return;
      const r = scroll.getBoundingClientRect(),
        step = y < r.top + 30 ? -12 : y > r.bottom - 42 ? 12 : 0;
      if (!step) return;
      const old = scroll.scrollTop;
      scroll.scrollTop += step;
      if (old !== scroll.scrollTop) {
        update();
        frame = requestAnimationFrame(tick);
      }
    };
    document.addEventListener(
      'pointermove',
      (m) => {
        if (m.pointerId !== ev.pointerId) return;
        if (!(m.buttons & 1)) return stop();
        y = m.clientY;
        update();
        if (on) {
          m.preventDefault();
          if (!frame) frame = requestAnimationFrame(tick);
        }
      },
      opt,
    );
    document.addEventListener(
      'pointerup',
      (m) => {
        if (m.pointerId !== ev.pointerId) return;
        y = m.clientY;
        update();
        stop();
        if (on && this.active) this.focusProxy();
      },
      opt,
    );
    document.addEventListener('pointercancel', stop, opt);
    // 문단에서 선택 입력란으로 포커스가 바뀔 때는 드래그를 계속한다.
    window.addEventListener('blur', stop, { signal: abort.signal });
    H.addEventListener('dragstart', (d) => d.preventDefault(), opt);
  }
  bind() {
    const H = this.host;
    H.addEventListener('pointerdown', (ev) => this.pointer(ev), true);
    H.addEventListener(
      'mousedown',
      (ev) => {
        if (ev.target.closest('[data-range]')) ev.preventDefault();
      },
      true,
    );
    H.addEventListener(
      'focusin',
      (ev) => {
        if (this.active && ev.target !== this.proxy && !ev.target.closest('.rangebar')) this.clear();
      },
      true,
    );
    H.addEventListener('focusout', (ev) => {
      if (this.active && !H.contains(ev.relatedTarget)) {
        queueMicrotask(() => {
          if (!H.contains(document.activeElement)) this.clear();
        });
      }
    });
    H.addEventListener(
      'click',
      (ev) => {
        const act = ev.target.closest('[data-range]')?.dataset.range;
        if (act) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          const actions = {
            all: () => this.pick(0, this.ed.bs.length - 1),
            menu: () => this.openMenu(),
            copy: () => this.copyButton(),
            inline: () => this.ed.rich.format(this.proxy, 'code'),
            duplicate: () => this.duplicate(),
            delete: () => this.replace(),
            up: () => this.move(-1),
            down: () => this.move(1),
            cancel: () => this.leave(),
          };
          if (act === 'all' || this.active) actions[act]?.();
        } else if (this.suppressClick && ev.detail) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          this.suppressClick = false;
        } else {
          if (ev.target.closest('.grid-wrap')) return;
          const node = ev.target.closest('.bk');
          if (!node || ev.defaultPrevented || ev.button !== 0) return;
          // Keep caret placement, text selection, image previews and controls native.
          if (ev.target.closest('button,input,textarea,select,a,label,[contenteditable]')) return;
          const sel = getSelection();
          if (!sel.isCollapsed && node.contains(sel.anchorNode)) return;
          this.pick(this.nodes.indexOf(node));
        }
      },
      true,
    );
    H.addEventListener('keydown', (ev) => this.key(ev), true);
    for (const name of ['cut', 'copy']) H.addEventListener(name, (ev) => this.clipboard(ev), true);
    H.addEventListener('paste', (ev) => this.paste(ev), true);
    const typed = (ev) => {
      if (this.active && ev.target === this.proxy && !ev.isComposing) {
        const v = this.proxy.value.replace('\u200b', '');
        if (v) this.replace([nb('t', { v })]);
      }
    };
    H.addEventListener('input', typed, true);
    H.addEventListener('compositionend', typed, true);
  }
}

class Editor {
  constructor(host, id) {
    this.host = host;
    this.id = id;
    this.cur = null;
    if (!undoStacks.has(id)) undoStacks.set(id, { u: [], r: [], lbl: '', at: 0 });
    this.h = undoStacks.get(id);
    this.tables = new TableEditor(this);
    this.bindLineTools();
    this.range = new BlockSelection(this);
    this.range.bind();
    this.rich = new Writing(this);
    this.draw();
    this.last = this.shot();
    this.bind();
  }
  get it() {
    return get(this.id);
  }
  get bs() {
    return this.it.body;
  }
  ta(id) {
    return this.host.querySelector('[data-b="' + id + '"]')?.querySelector('.prose,textarea,input.cap');
  }
  shot() {
    const t = document.activeElement,
      b = this.bs.find((b) => b.id === this.cur);
    const p =
      this.host.contains(t) && t.matches('.prose,textarea,input.cap') && b
        ? selectionIn(t).start + fieldOffset(t, b)
        : null;
    return {
      b: structuredClone(this.it.body),
      c: this.cur,
      p,
      cell: t.matches('.cell-text') && this.host.contains(t) ? this.tables.pos(t) : null,
    };
  }
  /* E-6: 블록을 넘나드는 되돌리기. 이어서 친 글자는 한 묶음으로 센다 */
  commit(lbl) {
    const h = this.h,
      now = Date.now();
    if (!(lbl && lbl === h.lbl && now - h.at < 900)) h.u.push(this.last);
    if (h.u.length > 200) h.u.shift();
    h.r = [];
    h.lbl = lbl || '';
    h.at = now;
    this.last = this.shot();
    wrote(this.it);
    this.tools();
    lite();
  }
  hop(a, b) {
    if (!a.length) return;
    b.push(this.shot());
    const s = a.pop();
    this.it.body = structuredClone(s.b);
    this.cur = s.c;
    this.h.lbl = '';
    this.draw();
    this.last = s;
    wrote(this.it);
    if (s.c && this.ta(s.c)) this.focus(s.c, s.p ?? 0, s.cell);
    else this.focus(this.bs[0]?.id, 0);
    this.tools();
    lite();
  }
  html(b, number) {
    if (Rich.kind(b) === 'toggle' && !b.v.includes('\n')) b.v += '\n';
    const n = Rich.names[Rich.kind(b)] || TN[b.t];
    const inner =
      b.t === 'table'
        ? tableHTML(b)
        : b.t === 'img'
          ? `<figure>${b.blob ? `<button type="button" class="zoom" data-e="zoom" aria-label="이미지 크게 보기"><img data-blob="${esc(b.blob)}" alt="${esc(b.cap)}"></button>` : '<span class="lost">이미지가 없습니다</span>'}<input class="cap" maxlength="300" value="${esc(b.cap)}" placeholder="이미지 설명" aria-label="이미지 설명"></figure>`
          : b.t === 'code'
            ? `<div class="cdh"><select aria-label="코드 언어">${LANGS.map((l) => `<option ${l === b.lang ? 'selected' : ''}>${l}</option>`).join('')}</select><button type="button" class="btn sm" data-e="copy">${ic('copy')}복사</button></div><textarea rows="1" class="fit" spellcheck="false" wrap="off" aria-label="코드" placeholder="코드를 적거나 붙여넣으세요">${esc('\n' + b.v)}</textarea>`
            : textHTML(b, number);
    return `<div class="bk b-${b.t} kind-${Rich.kind(b)} ${b.checked ? 'checked' : ''}" data-b="${b.id}"${Rich.depth(b) ? ' style="--list-depth:' + Rich.depth(b) + '"' : ''}><button type="button" class="grip" draggable="true" data-e="grip" aria-pressed="false" aria-label="${n} 블록 선택. Delete로 삭제, 위아래 방향키로 이동, Enter로 메뉴 열기" title="클릭하여 선택 · Delete로 삭제 · 드래그로 이동 · 우클릭으로 메뉴 열기">${ic('grip')}</button>${inner}</div>`;
  }
  draw() {
    this.hideTools();
    this.tables.reset();
    this.rich.reset();
    this.lastTa = null;
    this.range.clear();
    const number = Rich.numbering();
    if (!this.bs.length) this.it.body = [nb('t')];
    this.host.innerHTML = `<div class="bks">${this.bs.map((b) => this.html(b, number(b))).join('')}</div>${!Rich.editable(this.bs.at(-1)) ? '<button type="button" class="tail" data-e="tail">이어서 쓰기</button>' : ''}<div class="edbar" role="toolbar" aria-label="편집 도구">${[
      ['t', 'text'],
      ['h', 'head'],
      ['img', 'img'],
      ['table', 'table'],
      ['code', 'code'],
    ]
      .map(
        ([t, i]) =>
          `<button type="button" data-e="add" data-t="${t}" aria-label="${TN[t]} 추가">${ic(i)}<span>${TN[t]}</span></button>`,
      )
      .join(
        '',
      )}<button type="button" data-writing="more" title="블록 메뉴 (/)" aria-label="블록 메뉴"><b>/</b><span>더보기</span></button><i></i><button type="button" data-e="undo" aria-label="되돌리기" title="되돌리기">${ic('undo')}</button><button type="button" data-e="redo" aria-label="다시 실행" title="다시 실행">${ic('redo')}</button><input type="file" accept="image/*" multiple hidden></div>`;
    this.range.mount();
    hydrateBlobs(this.host);
    fitAll(this.host);
    this.tools();
    setTimeout(clampCheck);
  }
  hideTools() {
    if (this.host.classList.contains('show-tools')) this.host.classList.remove('show-tools');
  }
  bindLineTools() {
    const host = this.host;
    const hide = () => this.hideTools();
    // Keyboard focus (including Enter creating the next row) is not a request for the toolbar.
    host.addEventListener('click', (e) => {
      if (e.target.closest('.edbar')) return;
      const field = e.target.closest('.bk .prose, .bk textarea, .bk .cap');
      if (
        !field ||
        field.matches('.cell-text') ||
        this.range.active ||
        this.rich.composing ||
        document.activeElement !== field
      )
        return hide();
      const { start, end } = selectionIn(field);
      host.classList.toggle('show-tools', start === end);
    });
    for (const name of ['beforeinput', 'input', 'compositionstart', 'paste', 'cut', 'drop'])
      host.addEventListener(name, hide, true);
    host.addEventListener('focusout', (e) => {
      if (!e.relatedTarget?.closest?.('.edbar')) hide();
    });
    host.addEventListener(
      'keydown',
      (e) => {
        if (!host.classList.contains('show-tools') || ['Shift', 'Control', 'Meta', 'Alt'].includes(e.key)) return;
        if (e.key === 'Escape' && !e.isComposing && e.keyCode !== 229) {
          e.preventDefault();
          e.stopImmediatePropagation();
          hide();
        } else if (!e.target.closest('.edbar')) hide();
      },
      true,
    );
  }
  tools() {
    const q = (e) => this.host.querySelector(`[data-e="${e}"]`);
    if (q('undo')) {
      q('undo').disabled = !this.h.u.length;
      q('redo').disabled = !this.h.r.length;
    }
  }
  focus(id, pos, cell) {
    this.cur = id;
    let t = this.ta(id);
    if (!t) return this.host.querySelector(`[data-b="${id}"] .grip`)?.focus();
    const b = this.bs.find((b) => b.id === id);
    if (b.t === 'table') return this.tables.focus(t.closest('.grid-wrap'), cell || { r: 0, c: 0 }, pos);
    let p = pos === 'end' ? (b.v?.length ?? t.value?.length ?? 0) : (pos ?? 0);
    if (t.matches('.fold-title') && b.v.includes('\n') && p > b.v.indexOf('\n')) {
      if (b.collapsed) p = b.v.indexOf('\n');
      else {
        t = t.closest('.bk').querySelector('.fold-note');
        p -= fieldOffset(t, b);
      }
    }
    t.focus();
    placeText(t, p);
  }
  /* E-1: 커서 자리에서 글을 나누거나, 고른 블록 다음에 넣는다 */
  insert(news) {
    if (this.range.active) return this.range.replace(news);
    let i = this.bs.findIndex((b) => b.id === this.cur);
    if (i < 0) i = this.bs.length - 1;
    const b = this.bs[i],
      t = b && this.ta(b.id),
      at = [];
    if (b && Rich.kind(b) === 'text' && !b.v.trim()) this.bs.splice(i, 1, ...news);
    else {
      if (Rich.editable(b) && t && this.lastTa === t && !t.matches('.fold-title')) {
        const { start, end } = selectionIn(t);
        if (start > 0 && start < b.v.length) {
          const rest = Rich.part(b, end);
          Rich.replace(b, start, b.v.length, { v: '' });
          if (rest.v) at.push(nb('t', rest));
        }
      }
      this.bs.splice(i + 1, 0, ...news, ...at);
    }
    this.draw();
    this.focus(news.at(-1).id, 'end');
    this.commit();
  }
  async images(files) {
    const news = [];
    for (const f of files) {
      if (!f.type.startsWith('image/')) {
        toast(`${qj(short(f.name), '은/는')} 이미지가 아니어서 넣지 않았습니다. 파일은 첨부에 추가하세요.`);
        continue;
      }
      try {
        news.push(nb('img', { blob: await putBlob(f), cap: '' }));
      } catch (e) {
        toast(
          `이미지 ${qj(short(f.name || '붙여넣은 이미지'), '을/를')} 저장하지 못했습니다. ${e.message}`,
          null,
          true,
        );
      }
    }
    if (news.length && this.host.isConnected) this.range.active ? this.range.replace(news) : this.insert(news);
  }
  move(id, d) {
    const i = this.bs.findIndex((b) => b.id === id),
      j = i + d;
    if (j < 0 || j >= this.bs.length) return;
    const [b] = this.bs.splice(i, 1);
    this.bs.splice(j, 0, b);
    const g = document.activeElement?.classList.contains('grip');
    this.draw();
    g ? this.host.querySelector(`[data-b="${id}"] .grip`).focus() : this.focus(id, 'end');
    this.cur = id;
    this.commit();
  }
  del(id) {
    const i = this.bs.findIndex((b) => b.id === id);
    this.bs.splice(i, 1);
    this.draw();
    this.focus((this.bs[i - 1] || this.bs[0]).id, 'end');
    this.commit();
  }
  menu(btn, id) {
    this.range.clear();
    this.cur = id;
    this.lastTa = null;
    const i = this.bs.findIndex((b) => b.id === id),
      b = this.bs[i];
    menu(btn, [
      { t: '블록 선택', ic: 'check', fn: () => this.range.pick(i) },
      { t: '위로 옮기기', ic: 'up', off: !i, fn: () => this.move(id, -1) },
      { t: '아래로 옮기기', ic: 'dn', off: i === this.bs.length - 1, fn: () => this.move(id, 1) },
      ...(Rich.editable(b)
        ? [
            {
              t: b.t === 'h' ? '글로 바꾸기' : '소제목으로 바꾸기',
              ic: b.t === 'h' ? 'text' : 'head',
              fn: () => {
                Rich.asBlock(b, b.t === 'h' ? 'text' : 'h3');
                this.draw();
                this.focus(id, 'end');
                this.commit();
              },
            },
          ]
        : []),
      { sep: 1 },
      ...Object.entries({ t: 'text', h: 'head', img: 'img', table: 'table', code: 'code' }).map(([t, i]) => ({
        t: `아래에 ${TN[t]} 추가`,
        ic: i,
        fn: () => this.add(t),
      })),
      { sep: 1 },
      { t: '블록 삭제', ic: 'trash', danger: 1, fn: () => this.del(id) },
    ]);
  }
  add(t) {
    if (t === 'img') return this.host.querySelector('.edbar input').click();
    this.insert([nb(t)]);
  }
  bind() {
    const H = this.host,
      bid = (e) => e.target.closest('[data-b]')?.dataset.b,
      blk = (id) => this.bs.find((b) => b.id === id);
    H.addEventListener('focusin', (e) => {
      const b = bid(e);
      if (b) this.cur = b;
      if (e.target.matches('.bk textarea,.prose')) this.lastTa = e.target;
      if (!S.openDesc.has(this.id) && !e.target.closest('.edbar') && H.parentNode.classList.contains('may')) {
        S.openDesc.add(this.id);
        H.parentNode.classList.remove('may', 'cut');
        const m = H.parentNode.parentNode.querySelector('.dmore');
        if (m) m.textContent = '설명 접기';
      }
    });
    H.addEventListener('mousedown', (e) => {
      if (e.target.closest('.edbar button')) e.preventDefault();
    });
    H.addEventListener('input', (e) => {
      const b = blk(bid(e));
      if (!b) return;
      if (e.target.matches('.prose')) return this.rich.input(e.target, e);
      if (e.target.matches('.note-check')) return;
      if (e.target.matches('select')) {
        b.lang = e.target.value;
        return this.commit();
      }
      if (b.t === 'img') b.cap = e.target.value;
      else {
        b.v = e.target.value;
        fit(e.target);
      }
      this.commit('type' + b.id);
    });
    H.addEventListener('change', (e) => {
      if (e.target.type === 'file') {
        const f = [...e.target.files];
        e.target.value = '';
        this.images(f);
      }
    });
    H.addEventListener('click', (e) => {
      const x = e.target.closest('[data-e]');
      if (!x) return;
      const b = blk(bid(e));
      ({
        add: () => this.add(x.dataset.t),
        undo: () => this.hop(this.h.u, this.h.r),
        redo: () => this.hop(this.h.r, this.h.u),
        grip: () => {
          closePop(true);
          this.range.pick(this.bs.indexOf(b));
        },
        zoom: () => zoom(b.blob, b.cap),
        copy: () => copyText(b.v, x),
        tail: () => {
          this.cur = this.bs.at(-1).id;
          this.lastTa = null;
          this.insert([nb('t')]);
        },
      })[x.dataset.e]?.();
    });
    H.addEventListener('contextmenu', (e) => {
      const grip = e.target.closest('.grip');
      if (!grip) return;
      e.preventDefault();
      e.stopPropagation();
      this.menu(grip, bid(e));
    });
    H.addEventListener('keydown', (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      const mod = e.metaKey || e.ctrlKey,
        k = e.key.toLowerCase(),
        t = e.target,
        id = bid(e),
        b = blk(id),
        i = this.bs.indexOf(b);
      if (mod && !e.altKey && (k === 'z' || k === 'y' || e.code === 'KeyZ' || e.code === 'KeyY')) {
        e.preventDefault();
        return e.shiftKey || k === 'y' || e.code === 'KeyY'
          ? this.hop(this.h.r, this.h.u)
          : this.hop(this.h.u, this.h.r);
      }
      if (!b) return;
      if (t.classList.contains('grip')) {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          this.move(id, e.key === 'ArrowUp' ? -1 : 1);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          this.menu(t, id);
        }
        return;
      }
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        return this.move(id, e.key === 'ArrowUp' ? -1 : 1);
      }
      if (t.nodeName !== 'TEXTAREA') return;
      const p = t.selectionStart,
        none = p === t.selectionEnd,
        prev = this.bs[i - 1],
        next = this.bs[i + 1];
      if (e.key === 'ArrowUp' && none && p === 0 && prev) {
        e.preventDefault();
        return this.focus(prev.id, 'end');
      }
      if (e.key === 'ArrowDown' && none && p === t.value.length && next) {
        e.preventDefault();
        return this.focus(next.id, 0);
      }
    });
    H.addEventListener('paste', (e) => {
      const fs = [...e.clipboardData.files].filter((f) => f.type.startsWith('image/'));
      if (fs.length) {
        e.preventDefault();
        return this.images(fs);
      }
      const b = blk(bid(e)),
        s = e.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n');
      if (!Rich.editable(b) || !/```[^\n]*\n[\s\S]*?```/.test(s)) return this.rich.paste(e);
      e.preventDefault();
      const out = [];
      let at = 0;
      for (const m of s.matchAll(/```([^\n]*)\n([\s\S]*?)\n?```/g)) {
        const pre = s.slice(at, m.index).trim();
        if (pre) out.push(nb('t', { v: pre }));
        out.push(nb('code', { v: m[2], lang: LANGS[LANG_ALIAS[m[1].trim().toLowerCase()] || 0] }));
        at = m.index + m[0].length;
      }
      const rest = s.slice(at).trim();
      if (rest) out.push(nb('t', { v: rest }));
      this.insert(out);
    });
    let drag = null;
    const clear = () => $$('.over,.under', H).forEach((x) => x.classList.remove('over', 'under'));
    H.addEventListener('dragstart', (e) => {
      if (!e.target.closest?.('.grip')) return;
      drag = bid(e);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/x-moa-block', drag);
      e.dataTransfer.setDragImage(e.target.parentNode, 20, 10);
      e.stopPropagation();
    });
    H.addEventListener('dragover', (e) => {
      const f = e.dataTransfer.types.includes('Files');
      if (!drag && !f) return;
      e.preventDefault();
      e.stopPropagation();
      clear();
      const x = e.target.closest('[data-b]');
      if (x) {
        const r = x.getBoundingClientRect();
        x.classList.add(e.clientY < r.top + r.height / 2 ? 'over' : 'under');
      }
      H.classList.toggle('dropf', f);
    });
    H.addEventListener('dragleave', (e) => {
      if (!H.contains(e.relatedTarget)) {
        clear();
        H.classList.remove('dropf');
      }
    });
    H.addEventListener('dragend', () => {
      drag = null;
      clear();
    });
    H.addEventListener('drop', (e) => {
      const x = e.target.closest('[data-b]'),
        up = x?.classList.contains('over');
      clear();
      H.classList.remove('dropf');
      if (e.dataTransfer.files.length) {
        e.preventDefault();
        e.stopPropagation();
        if (x) {
          const i = this.bs.findIndex((b) => b.id === x.dataset.b);
          this.cur = this.bs[Math.max(0, up ? i - 1 : i)].id;
          this.lastTa = null;
        }
        const files = [...e.dataTransfer.files];
        const other = files.filter((f) => !f.type.startsWith('image/'));
        if (other.length) addFiles(this.it, other);
        return this.images(files.filter((f) => f.type.startsWith('image/')));
      }
      if (!drag || !x) return;
      e.preventDefault();
      e.stopPropagation();
      if (x.dataset.b === drag) return (drag = null);
      const b = blk(drag);
      this.bs.splice(this.bs.indexOf(b), 1);
      this.bs.splice(this.bs.findIndex((y) => y.id === x.dataset.b) + (up ? 0 : 1), 0, b);
      drag = null;
      this.draw();
      this.commit();
    });
  }
}
function mountEditors() {
  $$('.ed').forEach((h) => {
    const id = h.dataset.ed,
      e = editors.get(id);
    if (!e || e.host !== h) {
      e?.rich.reset();
      e?.tables.reset();
      editors.set(id, new Editor(h, id));
    }
  });
  for (const [id, e] of editors)
    if (!e.host.isConnected) {
      e.rich.reset();
      e.tables.reset();
      editors.delete(id);
    }
  hydrateBlobs($('#panel'));
}
function refreshEditor(id) {
  const e = editors.get(id);
  if (e && e.host.isConnected) {
    const f = e.host.contains(document.activeElement);
    const c = e.cur,
      p =
        selectionIn(document.activeElement).start +
        fieldOffset(
          document.activeElement,
          e.bs.find((b) => b.id === c),
        );
    e.draw();
    e.last = e.shot();
    if (f && e.bs.some((b) => b.id === c)) e.focus(c, p);
  }
}
/* 글을 치는 동안에는 편집기 밖만 다시 그린다 */
let liteT = 0;
function lite() {
  clearTimeout(liteT);
  liteT = setTimeout(() => {
    const d = get(S.route.item),
      m = $('#dmeta');
    if (m && d?.type === 'doc') patch(m, docMeta(d));
    renderSide();
    if (!S.route.full) renderMain();
    hydrateBlobs($('#main'));
  }, 250);
}

/* ───────── 12. 팝오버, 대화상자, 알림 ───────── */
const pops = [];
function closePop(all) {
  while (pops.length) {
    const p = pops.pop(),
      had = p.el.contains(document.activeElement) || document.activeElement === document.body;
    p.el.remove();
    // Contextual anchors may be visible only while the menu is open or focused.
    if (had)
      (p.anchor?.isConnected ? p.anchor : null)?.focus?.({ preventScroll: true }) ||
        p.anchor?.isConnected ||
        refocus(p.sig);
    p.anchor?.removeAttribute?.('data-open');
    if (!all) break;
  }
}
function pop(anchor, draw, o = {}) {
  if (pops.at(-1)?.anchor === anchor && !o.at) return closePop();
  closePop(true);
  if (!o.at) anchor.setAttribute('data-open', '');
  const el = document.createElement('div');
  el.className = 'pop ' + (o.cls || '');
  el.setAttribute('role', o.role || 'dialog');
  if (o.label) el.setAttribute('aria-label', o.label);
  (anchor.closest?.('dialog') || document.body).append(el);
  const p = { el, anchor, draw, o, sig: sigOf(anchor) };
  pops.push(p);
  drawPop(p);
  (
    el.querySelector('[aria-checked="true"],[aria-current="date"]') ||
    el.querySelector('button:not(:disabled),input')
  )?.focus({ preventScroll: true });
  return p;
}
function drawPop(p) {
  patch(p.el, p.draw());
  place(p);
}
function place({ el, anchor, o }) {
  if (o.at || anchor.isConnected) {
    const r = o.at
        ? { left: o.at[0], right: o.at[0], top: o.at[1], bottom: o.at[1] }
        : anchor.getBoundingClientRect(),
      w = el.offsetWidth,
      h = el.offsetHeight;
    let x = r.left,
      y = r.bottom + 4;
    if (x + w > innerWidth - 8) x = Math.max(8, r.right - w);
    if (y + h > innerHeight - 8) y = r.top - h - 4 > 8 ? r.top - h - 4 : Math.max(8, innerHeight - h - 8);
    el.style.left = Math.max(8, x) + 'px';
    el.style.top = y + 'px';
  }
}
let menuItems = [];
function menu(anchor, items, at) {
  menuItems = items;
  pop(
    anchor,
    () =>
      items
        .map((m, i) =>
          m.sep
            ? '<hr>'
            : m.h
              ? `<p class="mh">${esc(m.h)}</p>`
              : `<button type="button" role="${'on' in m ? 'menuitemradio' : 'menuitem'}" ${'on' in m ? `aria-checked="${!!m.on}"` : ''} data-a="mi" data-v="${i}" class="${m.danger ? 'dan' : ''}" ${m.off ? 'disabled' : ''}>${m.html || (m.ic ? ic(m.ic) : '')}<span>${esc(m.t)}</span>${m.on ? ic('check', 'ck2') : ''}</button>`,
        )
        .join(''),
    { role: 'menu', at },
  );
}
function dlg({ title, body, foot = '', cls = '', on }) {
  closePop(true);
  const from = document.activeElement,
    sig = sigOf(from),
    d = document.createElement('dialog');
  d.className = cls;
  d.setAttribute('aria-label', title);
  d.innerHTML = `<form method="dialog"><header><h2>${esc(title)}</h2><button type="button" class="ib dx" aria-label="닫기">${ic('x')}</button></header><div class="db">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</form>`;
  document.body.append(d);
  d.showModal();
  on?.(d);
  $('.dx', d).onclick = () => d.close('');
  $('form', d).addEventListener('submit', (e) => {
    if (!e.submitter) e.preventDefault();
  });
  d.addEventListener('mousedown', (e) => {
    if (e.target === d) d.close('');
  });
  d.addEventListener('close', () => {
    d.remove();
    releaseUnusedURLs();
    if (document.activeElement === document.body) from?.isConnected ? from.focus() : refocus(sig);
  });
  return d;
}
const ask = ({ title, body, ok, danger }) =>
  new Promise((r) => {
    const d = dlg({
      title,
      body,
      cls: 'ask',
      foot: `<button type="submit" value="" class="btn" autofocus>취소</button><button type="submit" value="ok" class="btn ${danger ? 'dan solid' : 'pri'}">${esc(ok)}</button>`,
    });
    d.addEventListener('close', () => r(d.returnValue === 'ok'));
  });
function toast(msg, act, bad) {
  const t = document.createElement('div');
  t.className = 'toast' + (bad ? ' bad' : '');
  t.innerHTML = `<p></p>${act ? '<button type="button"></button>' : ''}<button type="button" class="ib" aria-label="알림 닫기">${ic('x')}</button>`;
  t.firstChild.textContent = msg;
  if (act) {
    t.children[1].textContent = act.label;
    t.children[1].onclick = () => {
      t.remove();
      act.fn();
      $('#main').focus({ preventScroll: true });
    };
  }
  t.lastChild.onclick = () => t.remove();
  let h;
  const go = () => (h = setTimeout(() => t.remove(), act || bad ? 9000 : 4500));
  t.onpointerenter = t.onfocusin = () => clearTimeout(h);
  t.onpointerleave = t.onfocusout = go;
  go();
  const box = $('#toasts');
  box.append(t);
  while (box.children.length > 2) box.firstChild.remove();
}
async function copyText(s, btn) {
  try {
    await navigator.clipboard.writeText(s);
  } catch {
    const t = document.createElement('textarea');
    t.value = s;
    (btn?.closest('dialog') || document.body).append(t);
    t.select();
    document.execCommand('copy');
    t.remove();
    btn?.focus();
  }
  if (btn) {
    const o = btn.innerHTML;
    btn.innerHTML = ic('check') + '복사했습니다';
    setTimeout(() => (btn.innerHTML = o), 1600);
  }
}
async function zoom(blob, cap) {
  const d = dlg({
    title: cap || '이미지',
    cls: 'zoomd',
    body: `<img alt="${esc(cap || '')}" data-blob="${esc(blob)}">`,
  });
  hydrateBlobs(d);
}

function periodPop(anchor, t) {
  const todo = t.kind === 'todo',
    p = {
      m: (t.start || t.end || TODAY).slice(0, 7),
      f: t.start && !t.end ? 'end' : 'start',
      multi: !todo || (t.end && t.end !== t.start),
    };
  S.pp = { t, p };
  pop(
    anchor,
    () => {
      const t = get(S.pp.t.id) || S.pp.t,
        a = t.start,
        b = t.end,
        fb = (k, l, v) =>
          `<div class="pf${p.f === k ? ' act' : ''}"><button type="button" data-a="ppf" data-v="${k}" aria-pressed="${p.f === k}"><small>${l}</small><b>${v ? fD(v) : '고르기'}</b></button>${v && !todo ? ib('x', l + ' 지우기', 'ppx', `data-v="${k}"`) : ''}</div>`;
      return `${
        todo
          ? seg(
              'ppm',
              p.multi ? 'm' : 's',
              [
                ['s', '하루'],
                ['m', '여러 날'],
              ],
              '기간',
            )
          : ''
      }${p.multi ? `<div class="pfs">${fb('start', '시작일', a)}${fb('end', '종료일', b)}</div>` : ''}${monthNav(p.m, 'ppn')}${calGrid(
        p.m,
        'ppd',
        (d) => ({ no: p.multi && p.f === 'end' && a && d < a }),
        (d) =>
          a && b && a !== b ? (d === a ? 'a' : d === b ? 'b' : d > a && d < b ? 'mid' : false) : d === (a || b),
      )}`;
    },
    { cls: 'period', label: '기간 고르기' },
  );
}
function pickPeriod(d) {
  const { p } = S.pp,
    t = get(S.pp.t.id);
  if (!t) return;
  if (!p.multi) {
    t.start = t.end = d;
    touch(t);
    closePop();
    return;
  }
  if (p.f === 'start') {
    t.start = d;
    if (t.end && t.end < d) t.end = t.kind === 'todo' ? d : null;
    if (t.kind === 'todo' && !t.end) t.end = d;
    p.f = 'end';
  } else if (!t.start || d >= t.start) {
    t.end = d;
    if (t.kind === 'todo' && !t.start) t.start = d;
    if (!t.start) p.f = 'start';
  }
  touch(t);
}
function projectDlg(p) {
  const v = p ? { ...p } : { name: '', desc: '', icon: 0, color: ix().projects.length % 6 };
  const pick = (n, arr, cur, f) =>
    `<fieldset><legend>${n}</legend><div class="picks">${arr.map((l, i) => `<label title="${l}"><input type="radio" name="${n === '색상' ? 'color' : 'icon'}" value="${i}" ${i === cur ? 'checked' : ''} aria-label="${l}">${f(i)}</label>`).join('')}</div></fieldset>`;
  const d = dlg({
    title: p ? '프로젝트 수정' : '새 프로젝트',
    cls: 'pdlg',
    body: `<label class="fl">이름<input name="name" id="p-name" maxlength="42" required value="${esc(v.name)}" placeholder="예: 예약 서비스 개편" autocomplete="off"></label><label class="fl">설명<textarea name="desc" id="p-desc" maxlength="500" rows="3" placeholder="무엇을 이루려는 프로젝트인가요? (선택)">${esc(v.desc)}</textarea></label>${pick('아이콘', PNAME, v.icon, (i) => `<span class="pi c0">${ic('p' + i)}</span>`)}${pick('색상', CNAME, v.color, (i) => `<span class="sw c${i}"></span>`)}`,
    foot: `<button type="submit" value="" class="btn" formnovalidate>취소</button><button type="submit" value="ok" class="btn pri">${p ? '저장' : '만들기'}</button>`,
  });
  const f = $('form', d);
  $('#p-name', d).focus();
  f.addEventListener('submit', (e) => {
    if (e.submitter?.value !== 'ok' && e.submitter) return;
    e.preventDefault();
    const name = f.name.value.trim();
    if (!name) {
      f.elements.name.focus();
      return;
    }
  });
  /* 이름 칸에서 Enter를 눌러도 만들기로 처리한다 */
  f.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.nodeName === 'INPUT' && !e.isComposing) {
      e.preventDefault();
      save();
    }
  });
  const save = () => {
    const g = (n) => f.elements[n].value,
      name = g('name').trim();
    if (!name) {
      f.elements.name.setCustomValidity('이름을 적어 주세요.');
      f.elements.name.reportValidity();
      return;
    }
    const o = { name, desc: g('desc').trim(), icon: +g('icon'), color: +g('color') };
    d.close('ok');
    if (p) {
      Object.assign(p, o);
      touch(p);
      render();
    } else {
      const n = put(mkProject(o));
      S.exp.add('n-' + n.id);
      go({ view: 'project', arg: n.id, item: null });
    }
  };
  f.elements.name.addEventListener('input', (e) => e.target.setCustomValidity(''));
  $('footer .pri', d).addEventListener('click', (e) => {
    e.preventDefault();
    save();
  });
}
function toMd(it, sub, lv = 1, plainText = false) {
  const o = ['#'.repeat(Math.min(6, lv)) + ' ' + (it.title || '제목 없음')];
  if (it.type === 'task')
    o.push(
      [
        `- 상태: ${ST[it.status]}`,
        periodText(it) && `- 기간: ${periodText(it)}`,
        `- 프로젝트: ${projOf(it)?.name || '프로젝트 없음'}`,
        qOf(it) && `- 분기: ${qLabel(qOf(it))}`,
        it.doneAt && `- 완료일: ${fD(it.doneAt)}`,
      ]
        .filter(Boolean)
        .join('\n'),
    );
  else o.push(`- 작성: ${fStamp(it.created)}\n- 수정: ${fStamp(editedOf(it))}`);
  const number = Rich.numbering();
  let inList = false;
  for (const b of it.body) {
    const ordinal = number(b);
    if (b.t === 'table') o.push(plainText ? TableGrid.text(b) : TableGrid.markdown(b, esc));
    else if (b.t === 'img') o.push(`[이미지${b.cap ? ': ' + b.cap : ''}]`);
    else if (b.t === 'code')
      o.push('```' + (b.lang === LANGS[0] ? '' : b.lang.toLowerCase()) + '\n' + b.v + '\n```');
    else if (b.v.trim() || b.style) {
      const line = Rich.markdown(b, Math.min(6, lv + 1), ordinal, plainText);
      if (inList && Rich.isList(b)) o[o.length - 1] += '\n' + line;
      else o.push(line);
    }
    inList = Rich.isList(b);
  }
  if (it.subs?.length)
    o.push(
      '#'.repeat(Math.min(6, lv + 1)) + ' 하위 업무',
      it.subs.map((s) => `- [${s.done ? 'x' : ' '}] ${s.name}`).join('\n'),
    );
  if (it.files?.length)
    o.push('#'.repeat(Math.min(6, lv + 1)) + ' 첨부', it.files.map((f) => `- ${f.name}`).join('\n'));
  if (sub) kids(it.id).forEach((d) => o.push(toMd(d, true, lv + 1, plainText)));
  return o.join('\n\n');
}
const toTxt = (it, sub) =>
  toMd(it, sub, 1, true)
    .replace(/^```.*$/gm, '')
    .replace(/^#+ /gm, '')
    .replace(/^( *)- \[x\] /gm, '$1[완료] ')
    .replace(/^( *)- \[ \] /gm, '$1[남음] ')
    .replace(/\n{3,}/g, '\n\n');
const toJson = (it, sub) => {
  const f = (d) => ({
    제목: d.title,
    ...(d.type === 'task'
      ? {
          종류: d.kind === 'work' ? '프로젝트 업무' : '할 일',
          상태: ST[d.status],
          시작일: d.start,
          종료일: d.end,
          프로젝트: projOf(d)?.name || null,
          분기: qOf(d),
          완료일: d.doneAt,
          하위업무: d.subs.map((s) => ({ 이름: s.name, 완료: s.done })),
          첨부: d.files.map((x) => x.name),
        }
      : { 작성일시: fStamp(d.created), 수정일시: fStamp(editedOf(d)), 첨부: (d.files || []).map((x) => x.name) }),
    본문: d.body.map((b) => ({
      종류: Rich.names[Rich.kind(b)] || TN[b.t],
      ...(Rich.depth(b) ? { 들여쓰기: Rich.depth(b) } : {}),
      ...(b.marks ? { 서식: b.marks } : {}),
      ...(b.style === 'check' ? { 완료: b.checked } : {}),
      ...(b.t === 'table'
        ? { 머리글: b.header, 표너비퍼센트: b.widthPct ?? 100, 좁은행: !!b.compact, 열너비: b.widths, 행: b.rows }
        : b.t === 'img'
          ? { 설명: b.cap }
          : { 내용: b.v }),
      ...(b.t === 'code' ? { 언어: b.lang } : {}),
    })),
    ...(sub && kids(d.id).length ? { 하위문서: kids(d.id).map(f) } : {}),
  });
  return JSON.stringify(f(it), null, 2);
};
function exportDlg(it) {
  const n = allDocs(it.id).length,
    d = dlg({
      title: '내보내기',
      cls: 'edlg',
      body: `<fieldset class="fm"><legend>형식</legend>${[
        ['md', 'Markdown'],
        ['txt', '일반 텍스트'],
        ['json', 'JSON'],
      ]
        .map(([v, l], i) => `<label><input type="radio" name="f" value="${v}" ${i ? '' : 'checked'}>${l}</label>`)
        .join(
          '',
        )}</fieldset>${n ? `<label class="cb"><input type="checkbox" class="ck" name="s" checked>하위 문서 ${n}개도 포함</label>` : ''}<pre tabindex="0" aria-label="미리보기"></pre>`,
      foot: `<button type="button" class="btn" id="x-copy">${ic('copy')}복사</button><button type="button" class="btn pri" id="x-save">${ic('out')}파일로 저장</button>`,
    });
  const f = $('form', d),
    out = () => {
      const s = f.elements.s?.checked;
      return { md: toMd, txt: toTxt, json: toJson }[f.elements.f.value](it, s);
    },
    up = () => ($('pre', d).textContent = out());
  up();
  f.addEventListener('change', up);
  $('#x-copy', d).onclick = (e) => copyText(out(), e.currentTarget);
  $('#x-save', d).onclick = async () => {
    if (
      await saveFile(
        short(it.title || '제목 없음', 60)
          .replace(/[\\/:*?"<>|\n]/g, ' ')
          .trim() +
          '.' +
          f.elements.f.value,
        out(),
      )
    )
      d.close();
  };
}
function moveDlg(doc) {
  const bad = new Set([doc.id, ...allDocs(doc.id).map((x) => x.id)]),
    rows = [];
  const walk = (id, tid, lv) =>
    kids(id).forEach((d) => {
      if (bad.has(d.id)) return;
      rows.push([tid, d.id, d.title || '제목 없음', lv, 'doc']);
      walk(d.id, tid, lv + 1);
    });
  [
    ...ix()
      .works.filter((t) => t.status !== 'done')
      .sort(byDue),
    ...ix()
      .works.filter((t) => t.status === 'done')
      .sort(byDone),
    ...ix().todos.filter((t) => t.status !== 'done'),
  ].forEach((t) => {
    rows.push([t.id, '', nameOf(t), 0, t.kind, projOf(t)?.name || '프로젝트 없음']);
    walk(t.id, t.id, 1);
  });
  const d = dlg({
    title: '문서 옮기기',
    cls: 'mdlg',
    body: `<p class="mut">${esc(doc.title || '제목 없음')}${bad.size > 1 ? `${jo(doc.title || '제목 없음', '과/와')} 안에 든 문서 ${bad.size - 1}개를` : jo(doc.title || '제목 없음', '을/를')} 옮길 곳을 고르세요.</p><input type="search" id="mv-q" placeholder="업무나 문서 이름으로 찾기" aria-label="옮길 곳 찾기" autocomplete="off"><ul></ul>`,
  });
  const draw = () => {
    const q = $('#mv-q', d).value.trim().toLowerCase(),
      a = rows.filter((r) => !q || r[2].toLowerCase().includes(q));
    $('ul', d).innerHTML = a.length
      ? a
          .slice(0, 200)
          .map((r) => {
            const now = (r[1] || r[0]) === (doc.parentId || doc.taskId);
            return `<li><button type="button" data-t="${r[0]}" data-p="${r[1]}" style="--lv:${q ? 0 : r[3]}" ${now ? 'disabled' : ''}>${ic(r[4] === 'doc' ? 'doc' : r[4] === 'work' ? 'board' : 'todo')}<span>${esc(r[2])}</span><small>${now ? '지금 위치' : esc(r[5] || '')}</small></button></li>`;
          })
          .join('')
      : '<li class="mut">맞는 업무나 문서가 없습니다.</li>';
  };
  draw();
  $('#mv-q', d).oninput = draw;
  $('ul', d).onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const back = [doc.taskId, doc.parentId];
    moveDoc(doc, b.dataset.t, b.dataset.p || null);
    d.close();
    render();
    toast('문서를 옮겼습니다.', {
      label: '실행 취소',
      fn: () => {
        moveDoc(doc, ...back);
        render();
      },
    });
  };
}

/* ───────── 13. 이동 ───────── */
const VIEWS = ['dash', 'work', 'todo', 'done', 'projects', 'project', 'q', 'search', 'trash', 'prefs'];
const toHash = (r) =>
  r.view + (r.arg ? '-' + r.arg : '') + (r.item ? '--' + r.item + (r.full ? '--full' : '') : '');
function fromHash(h) {
  const [v, item, full] = h.replace(/^#/, '').split('--'),
    i = v.indexOf('-'),
    view = i < 0 ? v : v.slice(0, i);
  if (!VIEWS.includes(view)) return null;
  const arg = i < 0 ? null : v.slice(i + 1);
  if ((view === 'project' || view === 'q') && !arg) return null;
  return { view, arg, item: item || null, full: full === 'full' };
}
let mute = false;
function go(to, replace) {
  const old = S.route,
    r = { ...old, ...to };
  if (to.view && to.view !== 'project' && to.view !== 'q' && !('arg' in to)) r.arg = null;
  if (!r.item) r.full = false;
  else if (!('full' in to) && to.item && to.item !== old.item) r.full = false;
  if (S.draft && r.item !== S.draft.id) S.draft = null;
  const h = toHash(r);
  if (h === toHash(old)) return render();
  S.route = r;
  const it = get(r.item);
  if (it?.type === 'doc') reveal(it);
  if (replace) {
    S.hist[S.hi] = h;
    try {
      mute = true;
      history.replaceState(null, '', '#' + h);
    } catch {}
    mute = false;
  } else {
    S.hist = S.hist.slice(0, S.hi + 1);
    S.hist.push(h);
    S.hi++;
    mute = true;
    location.hash = h;
    setTimeout(() => (mute = false));
  }
  LS.set('route', h);
  S.drawer = false;
  closePop(true);
  render(old);
}
function onHash() {
  const h = location.hash.slice(1);
  if (mute || h === toHash(S.route)) return;
  const r = fromHash(h);
  if (!r) return;
  if (S.hist[S.hi - 1] === h) S.hi--;
  else if (S.hist[S.hi + 1] === h) S.hi++;
  else {
    S.hist = S.hist.slice(0, S.hi + 1);
    S.hist.push(h);
    S.hi++;
  }
  if (r.item && !get(r.item)) r.item = null;
  const old = S.route;
  S.route = r;
  if (S.draft && r.item !== S.draft.id) S.draft = null;
  LS.set('route', h);
  closePop(true);
  render(old);
}
/* 제목줄의 뒤로, 앞으로 (C-7, W-16) */
function step(n) {
  const h = S.hist[S.hi + n];
  if (!h) return;
  const before = location.hash;
  history.go(n);
  setTimeout(() => {
    if (location.hash === before) {
      S.hi += n;
      const old = S.route,
        r = fromHash(h);
      if (r.item && !get(r.item)) r.item = null;
      S.route = r;
      LS.set('route', h);
      try {
        history.replaceState(null, '', '#' + h);
      } catch {}
      render(old);
    }
  }, 250);
}
function revealTask(task) {
  const key = 'n-' + (pidOf(task) || 'none');
  S.exp.add(key);
  if (task.status === 'done') S.exp.add(key + '-done');
  if (kids(task.id).length) S.exp.add('n-' + task.id);
}
function reveal(d) {
  const task = taskOfDoc(d);
  if (task) revealTask(task);
  pathOf(d).forEach((p) => {
    S.exp.add('n-' + p);
    S.exp.add('t-' + p);
  });
  LS.set('exp', [...S.exp]);
}
const title = () => {
  const it = get(S.route.item),
    v = {
      dash: '대시보드',
      work: '프로젝트 업무',
      todo: '날짜별 할 일',
      done: '완료 업무',
      projects: '프로젝트',
      project: S.items.get(S.route.arg)?.name || '프로젝트',
      q: S.route.arg && qLabel(S.route.arg),
      search: '검색',
      trash: '휴지통',
      prefs: '설정 및 백업',
    }[S.route.view];
  return it ? nameOf(it.type === 'doc' ? { title: it.title } : it) : v;
};
function render(old) {
  renderBar();
  renderSide();
  renderMain();
  renderPanel();
  pops.forEach(drawPop);
  hydrateBlobs();
  $('#app').classList.toggle('drawer', S.drawer);
  $('#side').inert = innerWidth <= 1000 && !S.drawer;
  $('#live').textContent !== title() && ($('#live').textContent = title());
  if (old) {
    const o = old.item,
      n = S.route.item;
    if (n && n !== o) {
      const it = get(n);
      if (it && !it.title.trim() && !(it === S.draft && S.draftMode === 'import')) $('#title')?.focus();
      else $('#panel').focus({ preventScroll: true });
    } else if (o && !n && (document.activeElement === document.body || !document.activeElement))
      ($(`#main [data-id="${CSS.escape(o)}"] .tt`) || $('#main')).focus({ preventScroll: true });
    else if (old.view !== S.route.view && document.activeElement === document.body)
      $('#main').focus({ preventScroll: true });
  }
}

/* ───────── 14. 누르기 ───────── */
function newTask(kind, o = {}, mode = 'write') {
  const r = S.route,
    t = mkTask(kind, o);
  if (kind === 'todo') {
    t.start = t.start || (r.view === 'dash' ? S.day : TODAY);
    t.end = t.end || t.start;
  } else {
    if (r.view === 'q') {
      t.q = r.arg;
      t.qFixed = true;
    }
    if (r.view === 'project' && S.items.has(r.arg)) t.pid = r.arg;
  }
  S.draft = t;
  S.draftMode = mode;
  S.imp = { sel: new Set(), link: true, date: t.start || TODAY };
  go({ item: t.id, full: false });
}
function newDoc(pid) {
  const p = get(pid);
  if (!p) return;
  if (p === S.draft) {
    p.title = p.title || '제목 없음';
    touch(p);
  }
  const tid = p.type === 'doc' ? p.taskId : p.id,
    d = put(mkDoc(tid, p.type === 'doc' ? p.id : null, { order: kids(p.id).length }));
  S.openCard.add('work' + tid);
  go({ item: d.id, full: S.route.full && !!S.route.item });
}
const statusItems = (t) =>
  ['plan', 'doing', 'done'].map((s) => ({
    t: ST[s],
    html: stIcon(s),
    on: t.status === s,
    fn: () => {
      setStatus(t, s);
      render();
    },
  }));
function itemMenu(it) {
  if (it.type === 'project')
    return [
      { t: '수정', ic: 'edit', fn: () => projectDlg(it) },
      { t: it.archived ? '보관 해제' : '보관', ic: 'box', fn: () => archive(it, !it.archived) },
      { sep: 1 },
      { t: '프로젝트 삭제', ic: 'trash', danger: 1, fn: () => delProject(it) },
    ];
  const op = [
    { t: '열기', ic: 'shrink', fn: () => go({ item: it.id, full: false }) },
    { t: '전체 페이지로 열기', ic: 'grow', fn: () => go({ item: it.id, full: true }) },
  ].filter((_, i) => S.route.item !== it.id);
  if (it.type === 'doc') {
    const sib = kids(it.parentId || it.taskId),
      i = sib.indexOf(it),
      mv = (d) => () => {
        const b = sib.filter((x) => x !== it);
        moveDoc(it, it.taskId, it.parentId, b[i + d]?.id);
        render();
      };
    return [
      ...op,
      { t: '안에 새 문서', ic: 'plus', fn: () => newDoc(it.id) },
      { sep: 1 },
      { t: '위로 옮기기', ic: 'up', off: i <= 0, fn: mv(-1) },
      { t: '아래로 옮기기', ic: 'dn', off: i < 0 || i === sib.length - 1, fn: mv(1) },
      { t: '다른 곳으로 옮기기…', ic: 'move', fn: () => moveDlg(it) },
      { t: '내보내기…', ic: 'out', fn: () => exportDlg(it) },
      { sep: 1 },
      {
        t: '삭제',
        ic: 'trash',
        danger: 1,
        fn: () => {
          trash(it);
          render();
        },
      },
    ];
  }
  return [
    ...op,
    ...(op.length ? [{ sep: 1 }] : []),
    { h: '상태' },
    ...statusItems(it),
    { sep: 1 },
    ...(it.kind === 'work'
      ? [
          {
            t: it.star ? '주요 업무 해제' : '주요 업무로 표시',
            ic: 'star',
            fn: () => {
              it.star = !it.star;
              touch(it);
              render();
            },
          },
        ]
      : []),
    { t: '안에 새 문서', ic: 'doc', fn: () => newDoc(it.id) },
    { t: '내보내기…', ic: 'out', fn: () => exportDlg(it) },
    { sep: 1 },
    {
      t: '삭제',
      ic: 'trash',
      danger: 1,
      fn: () => {
        trash(it);
        render();
      },
    },
  ];
}
function archive(p, on) {
  p.archived = on;
  touch(p);
  if (on && S.route.view === 'project' && S.route.arg === p.id) go({ view: 'projects', arg: null });
  render();
  toast(
    on
      ? `${qj(short(p.name), '을/를')} 보관했습니다. 프로젝트 화면 아래에서 볼 수 있습니다.`
      : `‘${short(p.name)}’의 보관을 해제했습니다.`,
    {
      label: '실행 취소',
      fn: () => {
        p.archived = !on;
        touch(p);
        render();
      },
    },
  );
}
async function delProject(p) {
  const own = [...S.items.values()].filter((t) => t.type === 'task' && t.pid === p.id),
    w = own.filter((t) => t.kind === 'work' && !t.deleted).length;
  if (
    !(await ask({
      title: '프로젝트를 삭제할까요?',
      body: `<p><b>${esc(p.name)}</b>의 이름, 설명, 아이콘이 사라집니다.</p><p>소속 업무 ${w}개와 할 일은 지우지 않고 ‘프로젝트 없음’으로 남깁니다.</p>`,
      ok: '프로젝트 삭제',
      danger: 1,
    }))
  )
    return;
  own.forEach((t) => {
    t.pid = null;
    touch(t);
  });
  drop(p.id);
  if (S.route.arg === p.id) go({ view: 'projects', arg: null });
  render();
  toast(`‘${short(p.name)}’ 프로젝트를 삭제했습니다.`, {
    label: '실행 취소',
    fn: () => {
      p.rev = 0;
      put(p);
      own.forEach((t) => {
        const x = S.items.get(t.id);
        if (x) {
          x.pid = p.id;
          touch(x);
        }
      });
      render();
    },
  });
}
const nowCounts = () => {
  const c = countsOf([...S.items.values()]);
  return `프로젝트 ${c['프로젝트']}개, 업무 ${c['프로젝트 업무']}개, 할 일 ${c['할 일']}개, 문서 ${c['문서']}개, 휴지통 ${c['휴지통']}개`;
};
async function importZip(file) {
  let b;
  try {
    b = await unpackBackup(file, { mkProject, mkDoc, mkTask });
  } catch (e) {
    return dlg({
      title: '백업을 불러오지 못했습니다',
      cls: 'ask',
      body: `<p><b>${esc(file.name)}</b></p><p>${esc(e.message || '파일을 읽는 중에 문제가 생겼습니다.')}</p><p class="mut">지금 데이터는 그대로입니다. 다른 백업 파일을 골라 주세요.</p>`,
      foot: '<button type="submit" value="" class="btn pri">확인</button>',
    });
  }
  const a = countsOf([...S.items.values()]),
    n = countsOf(b.items);
  if (
    !(await ask({
      title: '이 백업으로 바꿀까요?',
      body: `<p><b>${esc(file.name)}</b>${b.at ? `<br><span class="mut">${fDw(ymd(new Date(b.at)))}에 내보낸 백업</span>` : ''}</p><table><thead><tr><th></th><th>지금</th><th>백업</th></tr></thead><tbody>${Object.keys(
        n,
      )
        .map((k) => `<tr><th>${k}</th><td>${a[k]}</td><td><b>${n[k]}</b></td></tr>`)
        .join('')}</tbody></table><p>지금 데이터를 모두 백업의 내용으로 바꿉니다.</p>`,
      ok: '백업으로 바꾸기',
      danger: 1,
    }))
  )
    return;
  await importWorkspace(b);
}
async function addFiles(t, files) {
  t.files ??= [];
  for (const f of files)
    try {
      const blob = await putBlob(f);
      t.files.push({ id: uid(), name: f.name, mime: f.type || 'application/octet-stream', size: f.size, blob });
      touch(t);
    } catch (e) {
      toast(`${qj(short(f.name), '을/를')} 첨부하지 못했습니다. ${e.message}`, null, true);
    }
  render();
}
async function preview(t, id) {
  const f = t.files.find((x) => x.id === id);
  if (!f) return;
  const [k] = FK(f);
  let body;
  if (k === '이미지') body = `<img data-blob="${esc(f.blob)}" alt="${esc(f.name)}">`;
  else if (k === '동영상') body = `<video controls data-blob="${esc(f.blob)}"></video>`;
  else {
    let li = '';
    try {
      const m = await unzip(await getBlob(f.blob), true);
      li = `<ul class="zl">${[...m].map(([n, s]) => `<li>${ic('doc')}<span>${esc(n)}</span><small>${fSize(s)}</small></li>`).join('')}</ul>`;
    } catch {
      li = '<p class="mut">이 형식은 안에 든 파일을 미리 볼 수 없습니다. 저장해서 열어 주세요.</p>';
    }
    body = li;
  }
  const d = dlg({
    title: f.name,
    cls: k === '이미지' || k === '동영상' ? 'zoomd' : 'edlg',
    body,
    foot: `<span class="mut">${k}, ${fSize(f.size)}</span><button type="button" class="btn" id="f-save">${ic('out')}파일로 저장</button>`,
  });
  hydrateBlobs(d);
  $('#f-save', d).onclick = async () => saveFile(f.name, await getBlob(f.blob));
}

const A = {
  home: () => {
    S.drawer = false;
    closePop(true);
    go({ view: 'dash', item: null, arg: null, full: false });
    $('#main').scrollTop = 0;
    $('#main').focus({ preventScroll: true });
  },
  nav: (el) => {
    const v = el.dataset.v;
    if (v === 'q') S.year = +el.dataset.arg.slice(0, 4);
    go({
      view: v,
      arg: el.dataset.arg || null,
      ...(S.route.full || innerWidth <= 760 || el.dataset.close ? { item: null } : {}),
    });
  },
  open: (el) => {
    const item = el.dataset.id;
    const task = el.closest('[data-open-task]') && get(item);
    if (task?.kind === 'work') {
      revealTask(task);
      LS.set('exp', [...S.exp]);
      go({ item, full: false });
      if (innerWidth > 1000) $('#side .task.cur')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return;
    }
    go({ item, full: S.route.full && !!el.closest('#panel') });
  },
  closeItem: () => go({ item: null }),
  full: () => go({ full: !S.route.full }, true),
  exp: (el) => {
    const k = el.dataset.v;
    S.exp.has(k) ? S.exp.delete(k) : S.exp.add(k);
    LS.set('exp', [...S.exp]);
    render();
  },
  year: (el) => {
    S.year += +el.dataset.v;
    render();
  },
  create: () =>
    (({ projects: () => projectDlg(), todo: () => newTask('todo') })[S.route.view] || (() => newTask('work')))(),
  newProject: () => projectDlg(),
  newWork: () => newTask('work'),
  import: () => newTask('todo', {}, 'import'),
  newDoc: (el) => newDoc(el.dataset.id),
  editProject: (el) => projectDlg(S.items.get(el.dataset.id)),
  unarchive: (el) => archive(S.items.get(el.dataset.id), false),
  star: (el) => {
    const t = get(el.dataset.id);
    t.star = !t.star;
    touch(t);
    render();
  },
  status: (el) => {
    const t = get(el.dataset.id);
    menu(el, statusItems(t));
  },
  menu: (el) => menu(el, itemMenu(get(el.dataset.id))),
  mi: (el) => {
    const m = menuItems[+el.dataset.v];
    closePop();
    m.fn();
  },
  urgent: (el) => {
    S.urgent = S.urgent === el.dataset.v ? null : el.dataset.v;
    render();
  },
  day: (el) => {
    S.day = addD(S.day, +el.dataset.v);
    S.month = S.day.slice(0, 7);
    render();
  },
  today: () => {
    S.day = TODAY;
    S.month = TODAY.slice(0, 7);
    render();
  },
  month: (el) => {
    S.month = addM(S.month, +el.dataset.v);
    render();
  },
  pickday: (el) => {
    S.day = el.dataset.d;
    S.month = S.day.slice(0, 7);
    render();
  },
  goDay: (el) => {
    S.day = el.dataset.d;
    S.month = S.day.slice(0, 7);
    go({ view: 'dash' });
  },
  wf: (el) => {
    S.wf = el.dataset.v;
    render();
  },
  starf: () => {
    S.star = !S.star;
    render();
  },
  wreset: () => {
    S.wf = 'all';
    S.star = false;
    render();
  },
  layout: (el) => {
    S.layout = el.dataset.v;
    if (S.layout === 'board') S.wf = 'all';
    LS.set('layout', S.layout);
    render();
  },
  cardDocs: (el) => {
    const k = el.dataset.v;
    S.openCard.has(k) ? S.openCard.delete(k) : S.openCard.add(k);
    render();
  },
  more: (el) => {
    S.more[el.dataset.v] = 1;
    render();
  },
  dk: (el) => {
    S.dk = el.dataset.v;
    render();
  },
  dg: (el) => {
    S.dg = el.dataset.v;
    LS.set('doneGroup', S.dg);
    render();
  },
  db: (el) => {
    S.db = el.dataset.v;
    LS.set('doneBasis', S.db);
    render();
  },
  dy: (el) => {
    S.dy += +el.dataset.v;
    S.dq = 0;
    render();
  },
  dq: (el) => {
    const v = +el.dataset.v;
    S.dq = S.dq === v ? 0 : v;
    render();
  },
  po: (el) => {
    S.po = el.dataset.v;
    LS.set('projOrder', S.po);
    render();
  },
  pm: (el) => {
    const k = el.dataset.v;
    S.pmClosed.has(k) ? S.pmClosed.delete(k) : S.pmClosed.add(k);
    render();
  },
  restore: (el) => {
    restore(el.dataset.id);
    render();
  },
  emptyTrash: async () => {
    const a = ix().trash,
      c = (k) => a.filter(k).length,
      own = new Set(a.map((i) => i.id));
    let grew = 1;
    while (grew) {
      grew = 0;
      for (const d of S.items.values())
        if (d.type === 'doc' && !own.has(d.id) && (own.has(d.taskId) || own.has(d.parentId))) {
          own.add(d.id);
          grew = 1;
        }
    }
    const inner = [...own].filter((i) => S.items.get(i).type === 'doc').length - c((i) => i.type === 'doc');
    if (
      !(await ask({
        title: '휴지통을 비울까요?',
        body: `<p>${[
          ['업무', c((i) => i.kind === 'work')],
          ['할 일', c((i) => i.kind === 'todo')],
          ['문서', c((i) => i.type === 'doc')],
        ]
          .filter((x) => x[1])
          .map((x) => `${x[0]} ${x[1]}개`)
          .join(
            ', ',
          )}${inner ? `와 그 안에 든 문서 ${inner}개` : ''}를 <b>영구히 삭제</b>합니다. 첨부 파일도 함께 사라지며 되돌릴 수 없습니다.</p>`,
        ok: '영구 삭제',
        danger: 1,
      }))
    )
      return;
    for (const t of S.items.values())
      if (t.src && own.has(t.src.taskId)) {
        t.pid = S.items.get(t.src.taskId).pid;
        t.src = null;
        touch(t);
      }
    own.forEach(drop);
    render();
    if (await flush()) {
      try {
        await native.prune();
      } catch {
        toast('첨부파일 정리는 다음에 다시 시도합니다.');
      }
      toast('휴지통을 비웠습니다.');
    }
  },
  retry: flush,
  checkUpdates: () => checkUpdates(),
  openRelease: () => openUpdatePage(false),
  downloadUpdate: () => openUpdatePage(true),
  showFolder: () => native.showFolder(),
  switchFolder: () => switchData(() => native.switchFolder(), '저장 폴더를 변경했습니다.'),
  exportZip: doExport,
  revert: async () => {
    if (
      await ask({
        title: '직전 데이터로 되돌릴까요?',
        body: `<p>지금 데이터(${nowCounts()})와 자리를 바꿉니다. 다시 되돌릴 수도 있습니다.</p>`,
        ok: '되돌리기',
      })
    )
      revert();
  },
  period: (el) => periodPop(el, get(el.dataset.id)),
  ppf: (el) => {
    S.pp.p.f = el.dataset.v;
    render();
  },
  ppn: (el) => {
    S.pp.p.m = addM(S.pp.p.m, +el.dataset.v);
    pops.forEach(drawPop);
  },
  ppd: (el) => {
    pickPeriod(el.dataset.d);
    render();
  },
  ppx: (el) => {
    const t = get(S.pp.t.id);
    t[el.dataset.v] = null;
    S.pp.p.f = el.dataset.v;
    touch(t);
    render();
  },
  ppm: (el) => {
    const t = get(S.pp.t.id),
      p = S.pp.p;
    p.multi = el.dataset.v === 'm';
    if (!p.multi) {
      t.end = t.start;
      touch(t);
    } else p.f = 'end';
    render();
  },
  project: (el) => {
    const t = get(el.dataset.id),
      set = (id) => () => {
        t.pid = id;
        touch(t);
        render();
      };
    menu(el, [
      ...ix()
        .projects.filter((p) => !p.archived || p.id === t.pid)
        .map((p) => ({ t: p.name, html: pIcon(p), on: t.pid === p.id, fn: set(p.id) })),
      { sep: 1 },
      { t: '프로젝트 없음', html: pIcon(null), on: !pidOf(t), fn: set(null) },
    ]);
  },
  quarter: (el) => {
    const t = get(el.dataset.id),
      auto = quarterOf(t.start),
      y = +(qOf(t) || quarterOf(TODAY)).slice(0, 4),
      set = (q) => () => {
        t.q = q;
        t.qFixed = q != null;
        touch(t);
        render();
      };
    menu(el, [
      { t: `기간에 맞추기${auto ? ` (${qLabel(auto)})` : ''}`, ic: 'cal', on: !t.qFixed, fn: set(null) },
      ...[y - 1, y, y + 1].flatMap((Y) => [
        { sep: 1 },
        { h: Y + '년' },
        ...[1, 2, 3, 4].map((n) => ({ t: `${n}분기`, on: t.qFixed && t.q === `${Y}-${n}`, fn: set(`${Y}-${n}`) })),
      ]),
    ]);
  },
  addSec: (el) => {
    const it = get(el.dataset.id),
      k = el.dataset.v;
    if (k === 'docs') return newDoc(it.id);
    S.sec.add(it.id + k);
    if (k === 'desc') S.openDesc.add(it.id);
    render();
    k === 'desc'
      ? $('#panel .ed .prose,#panel .ed textarea,#panel .ed .cap').focus()
      : $(`#panel [data-k="q-sub-${it.id}"]`).focus();
  },
  descTog: (el) => {
    const id = el.dataset.id;
    S.openDesc.has(id) ? S.openDesc.delete(id) : S.openDesc.add(id);
    render();
  },
  doneSubs: (el) => {
    const id = el.dataset.id;
    S.openDone.has(id) ? S.openDone.delete(id) : S.openDone.add(id);
    render();
  },
  delSub: (el) => {
    const t = get(el.dataset.id),
      i = t.subs.findIndex((s) => s.id === el.dataset.sub),
      [s] = t.subs.splice(i, 1);
    touch(t);
    render();
    toast(`하위 업무 ${qj(short(s.name), '을/를')} 삭제했습니다.`, {
      label: '실행 취소',
      fn: () => {
        const x = get(t.id) || t;
        x.subs.splice(i, 0, s);
        touch(x);
        render();
      },
    });
  },
  delFile: (el) => {
    const t = get(el.dataset.id),
      i = t.files.findIndex((f) => f.id === el.dataset.v),
      [f] = t.files.splice(i, 1);
    touch(t);
    render();
    toast(`첨부 ${qj(short(f.name), '을/를')} 삭제했습니다.`, {
      label: '실행 취소',
      fn: () => {
        t.files.splice(i, 0, f);
        touch(t);
        render();
      },
    });
  },
  preview: (el) => preview(get(el.dataset.id), el.dataset.v),
  dmode: (el) => {
    S.draftMode = el.dataset.v;
    if (S.draft) S.imp.date = S.draft.start;
    render();
    if (S.draftMode === 'write') $('#title')?.focus();
  },
  impAll: (el) => {
    const t = get(el.dataset.id),
      a = t.subs
        .filter((s) => !s.done && !linked(t.id, s.id).some((x) => !x.deleted && onDay(x, S.imp.date)))
        .map((s) => t.id + '|' + s.id),
      all = a.every((k) => S.imp.sel.has(k));
    a.forEach((k) => (all ? S.imp.sel.delete(k) : S.imp.sel.add(k)));
    render();
  },
  impGo: () => {
    const { sel, link, date } = S.imp,
      made = [...sel].map((k) => {
        const [tid, sid] = k.split('|'),
          t = get(tid),
          s = t.subs.find((x) => x.id === sid);
        return put(
          mkTask('todo', {
            title: s.name,
            start: date,
            end: date,
            pid: t.pid,
            src: link ? { taskId: tid, subId: sid } : null,
          }),
        );
      });
    go({ item: null });
    toast(`할 일 ${made.length}개를 가져왔습니다.`, {
      label: '실행 취소',
      fn: () => {
        made.forEach((t) => drop(t.id));
        render();
      },
    });
  },
  drawer: () => {
    S.drawer = !S.drawer;
    render();
    if (S.drawer) $('#side button').focus();
  },
  goSearch: () => {
    go({ view: 'search', item: null });
    $('[data-k="mq"]')?.focus();
  },
  back: () => step(-1),
  fwd: () => step(1),
  savest: (el) => {
    if (S.save !== 'fail') return flush();
    menu(el, [
      { h: S.saveWhy },
      { t: 'ZIP으로 내보내기', ic: 'out', fn: doExport },
      { t: '다시 저장', ic: 'redo', fn: A.retry },
    ]);
  },
};
/* 체크, 파일 고르기 */
const C = {
  autoCheckUpdates: (el) => {
    updates.auto = el.checked;
    LS.set('autoCheckUpdates', updates.auto);
  },
  check: (el) => {
    checkTodo(get(el.dataset.id), el.checked);
    render();
  },
  sub: (el) => {
    const t = get(el.dataset.id);
    toggleSub(
      t,
      t.subs.find((s) => s.id === el.dataset.sub),
      el.checked,
    );
    render();
  },
  imp: (el) => {
    el.checked ? S.imp.sel.add(el.dataset.v) : S.imp.sel.delete(el.dataset.v);
    render();
  },
  impLink: (el) => {
    S.imp.link = el.checked;
  },
  ztrash: (el) => {
    S.zipTrash = el.checked;
  },
  importZip: (el) => {
    const f = el.files[0];
    el.value = '';
    if (f) importZip(f);
  },
  attach: (el) => {
    const f = [...el.files];
    el.value = '';
    addFiles(get(el.dataset.id), f);
  },
};
function quickAdd(form) {
  const i = form.querySelector('input'),
    v = i.value.trim(),
    d = form.dataset;
  if (!v) return;
  if (d.kind === 'sub') {
    const t = get(d.id);
    t.subs.push({ id: 's' + uid(), name: v, done: false });
    touch(t);
  } else if (d.kind === 'todo') put(mkTask('todo', { title: v, start: d.date, end: d.date }));
  else {
    const t = mkTask('work', { title: v, pid: d.pid || null, ...(d.q ? { q: d.q, qFixed: true } : {}) });
    S.items.set(t.id, t);
    if (d.st !== 'plan') rawStatus(t, d.st);
    touch(t);
  }
  const had = new Set($$('#main li[data-id],#panel .subs li').map((x) => x.dataset.k));
  i.value = '';
  delete S.tmp[i.dataset.tmp];
  render();
  i.focus();
  $$('#main li[data-id],#panel .subs li')
    .filter((x) => !had.has(x.dataset.k))
    .slice(0, 1)
    .forEach((x) => {
      x.classList.add('fresh');
      x.scrollIntoView({ block: 'nearest' });
      setTimeout(() => x.classList.remove('fresh'), 1300);
    });
}

/* ───────── 15. 입력 처리 ───────── */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (el) {
    if (!el.disabled) A[el.dataset.a]?.(el, e);
    return;
  }
  const row = e.target.closest('#main [data-open-task]');
  if (
    !row ||
    e.defaultPrevented ||
    e.button !== 0 ||
    drag ||
    e.target.closest('button,label,input,select,textarea,a,[contenteditable]')
  )
    return;
  const sel = getSelection();
  if (!sel.isCollapsed && row.contains(sel.anchorNode)) return;
  A.open(row);
});
document.addEventListener('change', (e) => {
  const c = e.target.dataset.c;
  if (c) C[c](e.target);
});
document.addEventListener('submit', (e) => {
  if (e.target.dataset.f === 'quick') {
    e.preventDefault();
    quickAdd(e.target);
  }
});
document.addEventListener('input', (e) => {
  const el = e.target,
    i = el.dataset.i;
  if (el.dataset.tmp) S.tmp[el.dataset.tmp] = el.value;
  if (el.nodeName === 'TEXTAREA') fit(el);
  if (el.id === 'q' || i === 'q') {
    S.q = el.value;
    if (S.route.view !== 'search') go({ view: 'search', item: null });
    else {
      renderMain();
      renderBar();
    }
    el.focus();
  } else if (i === 'title') {
    const t = get(el.dataset.id);
    t.title = el.value.replace(/\n/g, ' ');
    wrote(t);
    lite();
  } else if (i === 'sub') {
    const t = get(el.dataset.id),
      s = t.subs.find((x) => x.id === el.dataset.sub);
    s.name = el.value.replace(/\n/g, ' ');
    touch(t);
    lite();
  }
});
document.addEventListener('focusout', (e) => {
  if (e.target.dataset?.i === 'sub' && !e.target.value.trim()) {
    const b = e.target.parentNode?.querySelector('[data-a=delSub]');
    setTimeout(() => {
      if (b?.isConnected) A.delSub(b);
    });
  }
});
document.addEventListener(
  'pointerdown',
  (e) => {
    const p = pops.at(-1);
    if (p && !p.el.contains(e.target) && !p.anchor.contains?.(e.target)) closePop(true);
  },
  true,
);
document.addEventListener(
  'scroll',
  (e) => {
    if (pops.length && !e.target.closest?.('.pop')) pops.forEach((p) => (p.o.at ? closePop(true) : place(p)));
  },
  true,
);
document.addEventListener('contextmenu', (e) => {
  if (e.target.closest('input,textarea,.prose,.pop,dialog')) return;
  const el = e.target.closest('[data-ctx],.tr[data-id]');
  if (!el) return;
  const it = get(el.dataset.id);
  if (!it) return;
  e.preventDefault();
  menu(el.querySelector('.tt,.tl') || el, itemMenu(it), [e.clientX, e.clientY]);
});
document.addEventListener('keydown', (e) => {
  if (e.isComposing || e.keyCode === 229) return;
  const mod = e.metaKey || e.ctrlKey,
    k = e.key.toLowerCase(),
    t = e.target,
    p = pops.at(-1);
  if (mod && !e.shiftKey && !e.altKey && k === 'k') {
    e.preventDefault();
    if (document.querySelector('dialog')) return;
    const q = $('#q');
    if (q.offsetParent) {
      q.focus();
      q.select();
    } else A.goSearch();
    return;
  }
  if (mod && !e.altKey && k === 's') {
    e.preventDefault();
    return void flush();
  }
  if (mod && !e.altKey && !document.querySelector('dialog')) {
    if (k === 'n') {
      e.preventDefault();
      return A.create();
    }
    if (/^[1-8]$/.test(k)) {
      e.preventDefault();
      return menuGo(+k);
    }
  }
  if (e.key === 'Escape') {
    if (p) {
      e.preventDefault();
      return closePop();
    }
    if (document.querySelector('dialog')) return;
    if (S.drawer) {
      S.drawer = false;
      render();
      return $('#menub').focus();
    }
    if ((t.id === 'q' || t.dataset?.i === 'q') && S.q) {
      e.preventDefault();
      t.value = S.q = '';
      return renderMain();
    }
    if (S.route.item) {
      e.preventDefault();
      return A.closeItem();
    }
    return;
  }
  if (p?.el.getAttribute('role') === 'menu' && /^(Arrow(Up|Down)|Home|End)$/.test(e.key)) {
    e.preventDefault();
    const b = $$('button:not(:disabled)', p.el),
      i = b.indexOf(document.activeElement);
    return b[
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? b.length - 1
          : (i + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length
    ].focus();
  }
  if (p && e.key === 'Tab') {
    const b = $$('button:not(:disabled):not([tabindex="-1"])', p.el),
      i = b.indexOf(document.activeElement);
    if (e.shiftKey ? i <= 0 : i === b.length - 1) {
      e.preventDefault();
      b[e.shiftKey ? b.length - 1 : 0].focus();
    }
  }
  const c = t.closest?.('.cal');
  if (c && t.dataset.d && /^Arrow|^Page/.test(e.key)) {
    e.preventDefault();
    const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key],
      cur = t.dataset.d,
      d = n
        ? addD(cur, n)
        : addD(addM(cur.slice(0, 7), e.key === 'PageUp' ? -1 : 1) + '-01', Math.min(27, +cur.slice(8) - 1)),
      root = c.closest('.pop') || $('#main');
    if (d.slice(0, 7) !== c.dataset.ym) {
      if (root.id) {
        S.month = d.slice(0, 7);
        renderMain();
      } else {
        S.pp.p.m = d.slice(0, 7);
        pops.forEach(drawPop);
      }
    }
    return root.querySelector(`[data-d="${d}"]`)?.focus();
  }
  if (e.key === 'Enter' && t.dataset?.i === 'title') {
    e.preventDefault();
    const it = get(t.dataset.id),
      ed = $('#panel .ed .prose,#panel .ed textarea,#panel .ed .cap');
    ed ? ed.focus() : it?.title.trim() ? A.addSec({ dataset: { id: it.id, v: 'desc' } }) : 0;
  }
  if (e.key === 'Enter' && t.dataset?.i === 'sub') {
    e.preventDefault();
    $(`#panel [data-k="q-sub-${t.dataset.id}"]`)?.focus();
  }
});

/* 끌어서 옮기기: 카드는 상태로, 메뉴의 문서는 업무나 문서 안으로 (같은 일을 메뉴로도 할 수 있다) */
let drag = null;
const unmark = () =>
  $$('.dropin,.dropup,.dropdn').forEach((x) => x.classList.remove('dropin', 'dropup', 'dropdn'));
document.addEventListener('dragstart', (e) => {
  const el = e.target.closest?.('[draggable][data-dnd]');
  if (!el) return;
  drag = { k: el.dataset.dnd, id: el.dataset.id };
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/x-moa', drag.id);
  setTimeout(() => el.classList.add('drag'));
});
document.addEventListener('dragend', () => {
  drag = null;
  unmark();
  $$('.drag').forEach((x) => x.classList.remove('drag'));
});
document.addEventListener('dragover', (e) => {
  if (e.dataTransfer.types.includes('Files')) {
    e.preventDefault();
    return;
  }
  if (!drag) return;
  unmark();
  if (drag.k === 'card') {
    const c = e.target.closest('[data-drop]');
    if (c) {
      e.preventDefault();
      c.classList.add('dropin');
    }
    return;
  }
  const r = e.target.closest('#side .tr[data-dnd]');
  if (!r || r.dataset.id === drag.id) return;
  const t = get(r.dataset.id),
    me = get(drag.id);
  if (t.type === 'doc' && pathOf(t).includes(me.id)) return;
  e.preventDefault();
  const b = r.getBoundingClientRect(),
    y = (e.clientY - b.top) / b.height,
    sib = t.type === 'doc' && t.parentId === me.parentId && t.taskId === me.taskId;
  drag.at = sib && y < 0.28 ? 'dropup' : sib && y > 0.72 ? 'dropdn' : 'dropin';
  r.classList.add(drag.at);
});
document.addEventListener('drop', (e) => {
  if (e.dataTransfer.files.length) {
    e.preventDefault();
    const it = get(S.route.item);
    if (e.target.closest('#panel') && it) addFiles(it, [...e.dataTransfer.files]);
    return;
  }
  if (!drag) return;
  unmark();
  if (drag.k === 'card') {
    const c = e.target.closest('[data-drop]');
    if (c) {
      e.preventDefault();
      setStatus(get(drag.id), c.dataset.drop);
    }
  } else {
    const r = e.target.closest('#side .tr[data-dnd]');
    if (r && r.dataset.id !== drag.id) {
      e.preventDefault();
      const t = get(r.dataset.id),
        me = get(drag.id),
        back = [me.taskId, me.parentId];
      if (drag.at === 'dropin') {
        if (moveDoc(me, t.type === 'doc' ? t.taskId : t.id, t.type === 'doc' ? t.id : null)) {
          S.exp.add('n-' + t.id);
          toast('문서를 옮겼습니다.', {
            label: '실행 취소',
            fn: () => {
              moveDoc(me, ...back);
              render();
            },
          });
        }
      } else {
        const sib = kids(t.parentId || t.taskId).filter((x) => x !== me),
          i = sib.indexOf(t);
        moveDoc(me, t.taskId, t.parentId, drag.at === 'dropup' ? t.id : sib[i + 1]?.id);
      }
    }
  }
  drag = null;
  render();
});

/* C-8: 너비 조절 */
function sizer(el, key, min, max, sign) {
  const root = document.documentElement,
    set = (v) => {
      v = Math.round(Math.max(min, Math.min(max, v)));
      root.style.setProperty('--' + key, v + 'px');
      el.setAttribute('aria-valuenow', v);
      LS.set(key, v);
      return v;
    };
  let w = LS.get(key, null);
  if (w) set(w);
  const now = () => (key === 'sw' ? $('#side').offsetWidth : $('#panel').offsetWidth);
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    const x = e.clientX,
      s = now();
    document.body.classList.add('sizing');
    el.onpointermove = (m) => set(s + (m.clientX - x) * sign);
    el.onpointerup = el.onpointercancel = () => {
      el.onpointermove = null;
      document.body.classList.remove('sizing');
      clampCheck();
      fitAll($('#panel'));
    };
  });
  el.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -16, ArrowRight: 16 }[e.key];
    if (d) {
      e.preventDefault();
      set(now() + d * sign);
    }
  });
  el.addEventListener('dblclick', () => {
    root.style.removeProperty('--' + key);
    LS.set(key, null);
  });
}

const menuGo = (n) => {
  const v = ['dash', 'work', 'todo', 'done', 'projects', 'q', 'trash', 'prefs'][n - 1];
  go({ view: v, arg: v === 'q' ? quarterOf(TODAY) : null, item: null });
};

async function start() {
  loadWorkspace(await native.read());
  Object.assign(updates, await native.updateInfo());
  const r = fromHash(location.hash) ||
    fromHash(LS.get('route', '') || '') || { view: 'dash', arg: null, item: null, full: false };
  if (r.item && !get(r.item)) r.item = null;
  if (r.view === 'project' && r.arg !== 'none' && !S.items.has(r.arg)) {
    r.view = 'projects';
    r.arg = null;
  }
  if (!S.exp.size) {
    const p = ix().projects[0];
    if (p) S.exp.add('n-' + p.id);
  }
  S.route = r;
  const h = toHash(r);
  S.hist = [h];
  S.hi = 0;
  try {
    history.replaceState(null, '', '#' + h);
  } catch {}
  sizer($('#rs'), 'sw', 200, 380, 1);
  sizer($('#rp'), 'pw', 380, 760, -1);
  $('#q').placeholder = '업무, 문서, 첨부 검색';
  $('#kbd').textContent = isMac ? '⌘K' : 'Ctrl K';
  addEventListener('hashchange', onHash);
  render();
  document.body.classList.add('ready');
  /* R-11: 자정이 지나면 오늘을 바꾼다 */
  setInterval(() => {
    const t = ymd(new Date());
    if (t !== TODAY) {
      const was = TODAY;
      TODAY = t;
      if (S.day === was) {
        S.day = t;
        S.month = t.slice(0, 7);
      }
      _ix = null;
      render();
    }
  }, 15000);
  const band = () => (innerWidth <= 760) + (innerWidth <= 1000);
  let w = band();
  addEventListener('resize', () => {
    const n = band();
    if (n !== w) {
      w = n;
      S.drawer = false;
      render();
    }
    pops.forEach(place);
    clampCheck();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush();
  });
  native.onClose(async () => {
    if (busy || pendingFiles) return false;
    $('#app').inert = true;
    const saved = await flush();
    if (!saved) $('#app').inert = false;
    return saved;
  });
  if (updates.auto) checkUpdates(true);
}
start().catch((e) => {
  document.body.replaceChildren();
  document.body.style.padding = '32px';
  document.body.textContent = '데이터를 열지 못했습니다. ' + e.message;
});
