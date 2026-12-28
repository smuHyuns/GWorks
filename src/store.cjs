'use strict';

const TableGrid = require('./ui/grid.js');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const FILE_NAME = 'gworks.sqlite';
const APP_ID = 0x47574f52; // GWOR
const VERSION = 1;

function requireValue(condition, message = '잘못된 GWorks 데이터입니다.') {
  if (!condition) throw new Error(message);
}

function validID(id) {
  requireValue(typeof id === 'string' && /^[a-z0-9_-]{1,120}$/i.test(id), '잘못된 항목 ID입니다.');
  return id;
}

function validate(item) {
  validID(item.id);
  requireValue(['project', 'task', 'doc'].includes(item.type));
  if (item.type === 'project') {
    requireValue(typeof item.name === 'string' && Number.isInteger(item.icon) && Number.isInteger(item.color));
    return item;
  }
  requireValue(typeof item.title === 'string' && Array.isArray(item.body));
  if (item.type === 'task') {
    requireValue(['work', 'todo'].includes(item.kind) && ['plan', 'doing', 'done'].includes(item.status));
    requireValue(Array.isArray(item.files) && Array.isArray(item.subs));
  }
  for (const k of ['taskId', 'pid', 'parentId', 'conflictOf']) if (item[k]) validID(item[k]);
  for (const b of item.body) {
    validID(b.id);
    requireValue(['t', 'h', 'code', 'img', 'table'].includes(b.t));
    if (b.t === 'table') requireValue(TableGrid.valid(b), '표의 셀 구조가 올바르지 않습니다.');
    else if (b.t !== 'img') requireValue(typeof b.v === 'string');
    if (b.blob) validID(b.blob);
  }
  for (const f of item.files || []) {
    validID(f.id);
    validID(f.blob);
    requireValue(typeof f.name === 'string');
  }
  for (const sub of item.subs || []) validID(sub.id);
  return item;
}

function refs(items) {
  const result = new Set();
  for (const it of items) {
    for (const b of it.body || []) if (b.blob) result.add(b.blob);
    for (const f of it.files || []) result.add(f.blob);
  }
  return result;
}

class Workspace {
  constructor(folder, create = false) {
    this.folder = fs.realpathSync(folder);
    this.file = path.join(this.folder, FILE_NAME);
    const existed = fs.existsSync(this.file);
    requireValue(existed || create, '지정한 폴더에서 gworks.sqlite 파일을 찾을 수 없습니다.');
    if (existed) {
      const stat = fs.lstatSync(this.file);
      requireValue(stat.isFile() && stat.size > 0, '잘못된 저장 파일입니다.');
    }
    const db = (this.db = new DatabaseSync(this.file, { timeout: 2000 }));
    try {
      db.exec('PRAGMA trusted_schema=OFF; PRAGMA busy_timeout=2000;');
      if (existed) {
        requireValue(
          db.prepare('PRAGMA application_id').get().application_id === APP_ID,
          '이 폴더에는 다른 형식의 파일이 있습니다. 다른 폴더를 골라 주세요.',
        );
        requireValue(
          db.prepare('PRAGMA user_version').get().user_version === VERSION,
          '지원하지 않는 데이터 버전입니다. GWorks 버전을 확인하세요.',
        );
      }
      // A single active writer keeps the database portable after the app closes.
      db.exec('PRAGMA locking_mode=EXCLUSIVE; PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL;');
      // Hand the validated snapshot to the first reader, then release it.
      this.openingSnapshot = this.transaction(() => {
        if (!existed)
          db.exec(`
          PRAGMA application_id=${APP_ID};
          PRAGMA user_version=${VERSION};
          CREATE TABLE items (slot INTEGER, id TEXT, json TEXT NOT NULL, PRIMARY KEY(slot,id));
          CREATE TABLE blobs (slot INTEGER, id TEXT, mime TEXT NOT NULL, bytes BLOB NOT NULL, PRIMARY KEY(slot,id));
          CREATE TABLE meta (name TEXT PRIMARY KEY, value INTEGER NOT NULL);
        `);
        db.prepare('SELECT id FROM blobs LIMIT 1').get();
        return this.read();
      });
      this.upsert = db.prepare(
        'INSERT INTO items VALUES(0,?,?) ON CONFLICT(slot,id) DO UPDATE SET json=excluded.json',
      );
      this.remove = db.prepare('DELETE FROM items WHERE slot=0 AND id=?');
      this.addFile = db.prepare('INSERT INTO blobs VALUES(0,?,?,?)');
    } catch (error) {
      db.close();
      throw error;
    }
  }

  transaction(fn) {
    // A write can precede the first read (for example immediately after a copy).
    this.openingSnapshot = null;
    this.db.exec('BEGIN EXCLUSIVE');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (err) {
      if (this.db.isTransaction) this.db.exec('ROLLBACK');
      throw err;
    }
  }

  items(slot) {
    return this.db
      .prepare('SELECT json FROM items WHERE slot=? ORDER BY rowid')
      .all(slot)
      .map((row) => validate(JSON.parse(row.json)));
  }

  read() {
    if (this.openingSnapshot) {
      const snapshot = this.openingSnapshot;
      this.openingSnapshot = null;
      return snapshot;
    }
    const at = this.db.prepare("SELECT value FROM meta WHERE name='before'").get()?.value;
    const before = at ? { at, works: 0, todos: 0 } : null;
    if (before) {
      // Check the restore point without retaining or sending a second workspace over IPC.
      for (const row of this.db.prepare('SELECT json FROM items WHERE slot=1').iterate()) {
        const it = validate(JSON.parse(row.json));
        if (it.type === 'task' && !it.deleted) before[it.kind === 'work' ? 'works' : 'todos']++;
      }
    }
    return { file: this.file, items: this.items(0), before };
  }

  save({ items, deleted }) {
    this.transaction(() => {
      for (const id of deleted) this.remove.run(validID(id));
      for (const it of items) this.upsert.run(validID(it.id), JSON.stringify(validate(it)));
    });
  }

  putFile({ id, mime, bytes }) {
    requireValue(typeof mime === 'string' && bytes instanceof Uint8Array);
    this.addFile.run(validID(id), mime, bytes);
  }

  getFile(id) {
    return this.db.prepare('SELECT mime, bytes FROM blobs WHERE slot=0 AND id=?').get(validID(id)) || null;
  }

  prune() {
    const keep = refs(this.items(0));
    this.transaction(() => {
      const remove = this.db.prepare('DELETE FROM blobs WHERE slot=0 AND id=?');
      for (const { id } of this.db.prepare('SELECT id FROM blobs WHERE slot=0').all()) {
        if (!keep.has(id)) remove.run(id);
      }
    });
  }

  // Imported files may reuse existing IDs. Keep both data sets separate for full undo.
  replace({ items, files }) {
    const ids = new Set(items.map((it) => validate(it).id));
    requireValue(ids.size === items.length, '백업에 중복된 항목이 있습니다.');
    const supplied = new Set(files.map((f) => validID(f.id)));
    for (const id of refs(items)) requireValue(supplied.has(id), '백업에 첨부 파일이 누락되었습니다.');
    this.transaction(() => {
      for (const table of ['items', 'blobs']) {
        this.db.exec(`DELETE FROM ${table} WHERE slot=1; UPDATE ${table} SET slot=1 WHERE slot=0`);
      }
      for (const file of files) this.putFile(file);
      for (const it of items) this.upsert.run(it.id, JSON.stringify(it));
      this.db.prepare("INSERT OR REPLACE INTO meta VALUES('before',?)").run(Date.now());
    });
    return this.read();
  }

  revert() {
    requireValue(this.db.prepare("SELECT 1 FROM meta WHERE name='before'").get());
    this.transaction(() => {
      for (const table of ['items', 'blobs']) {
        this.db.exec(`UPDATE ${table} SET slot=2 WHERE slot=1;
          UPDATE ${table} SET slot=1 WHERE slot=0; UPDATE ${table} SET slot=0 WHERE slot=2;`);
      }
      this.db.prepare("UPDATE meta SET value=? WHERE name='before'").run(Date.now());
    });
    return this.read();
  }

  copyTo(folder) {
    const dest = path.join(fs.realpathSync(folder), FILE_NAME);
    requireValue(!fs.existsSync(dest), '대상 폴더에 저장 파일이 이미 있습니다.');
    this.db.prepare('VACUUM INTO ?').run(dest);
    return new Workspace(folder);
  }

  close() {
    this.db.close();
  }
}

module.exports = { Workspace, FILE_NAME };
