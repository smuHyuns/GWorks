'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Workspace, FILE_NAME } = require('../src/store.cjs');

const task = {
  id: 't1',
  type: 'task',
  kind: 'work',
  title: '한글 일정 📎',
  status: 'doing',
  subs: [{ id: 's1', name: '정리' }],
  files: [{ id: 'f1', name: '보고서.pdf', blob: 'a1' }],
  body: [{ id: 'b1', t: 'img', blob: 'a1', cap: '첨부 테스트' }],
};
const file = { id: 'a1', mime: 'application/pdf', bytes: Uint8Array.of(0, 2, 32, 230, 255) };
function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'GWorks 테스트 '));
  const db = new Workspace(dir, true);
  t.after(() => {
    // Windows keeps the database file locked until the connection is closed.
    if (db.db.isOpen) db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  });
  db.putFile(file);
  db.save({ items: [task], deleted: [] });
  return db;
}

test('한글 경로와 업무, 첨부 바이너리가 재실행 후 유지된다', (t) => {
  const db = setup(t);
  const { folder } = db;
  db.close();
  assert.deepEqual(fs.readdirSync(folder), [FILE_NAME]);
  const re = new Workspace(folder);
  assert.deepEqual(re.read().items, [task]);
  assert.deepEqual(re.getFile('a1').bytes, file.bytes);
  assert.equal(re.getFile('a1').mime, file.mime);
  re.close();
});
test('데이터 폴더 복사 후 원본은 바뀌지 않고 기존 파일은 덮어쓰지 않는다', (t) => {
  const db = setup(t),
    dest = path.join(db.folder, 'copy');
  fs.mkdirSync(dest);
  const other = db.copyTo(dest);
  assert.deepEqual(other.getFile('a1').bytes, file.bytes);
  other.save({ items: [], deleted: ['t1'] });
  other.prune();
  assert.equal(other.getFile('a1'), null);
  other.close();
  assert.throws(() => db.copyTo(dest));
  assert.deepEqual(db.read().items, [task]);
});
test('저장 실패는 트랜잭션 전체를 되돌린다', (t) => {
  const db = setup(t);
  assert.throws(() => db.save({ items: [{ ...task, id: 'invalid/id' }], deleted: ['t1'] }));
  assert.deepEqual(db.read().items, [task]);
  assert.throws(() => db.replace({ items: [task], files: [] }));
  assert.throws(() => db.replace({ items: [task], files: [file, file] }));
  assert.deepEqual(db.read().items, [task]);
  assert.deepEqual(db.getFile('a1').bytes, file.bytes);
  assert.equal(db.read().before, null);
});
test('백업과 원본이 같은 ID를 써도 첨부 내용을 함께 되돌린다', (t) => {
  const db = setup(t);
  const other = { ...file, bytes: Uint8Array.of(10, 9, 8) };
  db.replace({ items: [{ ...task, title: '백업' }], files: [other] });
  assert.deepEqual(db.getFile('a1').bytes, other.bytes);
  assert.equal(db.read().before.works, 1);
  db.close();
  const again = new Workspace(db.folder);
  assert.deepEqual(again.revert().items, [task]);
  assert.deepEqual(again.getFile('a1').bytes, file.bytes);
  assert.equal(again.revert().items[0].title, '백업');
  assert.deepEqual(again.getFile('a1').bytes, other.bytes);
  again.close();
});
test('시작할 때 읽은 내용은 한 번만 사용하고 쓰기 이후에는 재사용하지 않는다', (t) => {
  const db = setup(t);
  assert.deepEqual(db.read().items, [task]);
  db.close();
  const opened = new Workspace(db.folder);
  try {
    opened.save({ items: [{ ...task, title: '저장 직후' }], deleted: [] });
    const first = opened.read();
    assert.equal(first.items[0].title, '저장 직후');
    first.items[0].title = '화면에서만 수정';
    assert.equal(opened.read().items[0].title, '저장 직후');
  } finally {
    opened.close();
  }
});
test('이전 작업 공간은 집계만 전달하고 삭제 항목과 파일까지 복원한다', (t) => {
  const db = setup(t);
  const todo = { ...task, kind: 'todo', id: 't2' };
  const trashed = { ...task, id: 't3', deleted: 123 };
  db.save({ items: [todo, trashed], deleted: [] });
  const { before } = db.replace({ items: [], files: [] });
  assert.ok(before.at);
  assert.deepEqual(before, { at: before.at, works: 1, todos: 1 });
  assert.deepEqual(db.revert().items, [task, todo, trashed]);
  assert.deepEqual(db.getFile('a1').bytes, file.bytes);
});
test('없는 폴더와 다른 프로그램 파일은 자동 교체하지 않는다', (t) => {
  const db = setup(t),
    other = path.join(db.folder, 'empty');
  fs.mkdirSync(other);
  assert.throws(() => new Workspace(other));
  const target = path.join(other, FILE_NAME);
  fs.writeFileSync(target, '사용자 파일');
  assert.throws(() => new Workspace(other, true));
  assert.equal(fs.readFileSync(target, 'utf8'), '사용자 파일');
});
