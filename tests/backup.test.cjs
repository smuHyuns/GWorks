'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const path = require('node:path');
const { zip, unzip, writeBackup, unpackBackup } = require('../src/ui/archive.js');
const defaults = { mkTask: () => ({}), mkProject: () => ({}), mkDoc: () => ({}) };
const items = [
  {
    type: 'task',
    kind: 'work',
    status: 'plan',
    title: '기획',
    id: 't1',
    body: [{ t: 'img', id: 'b1', blob: 'f1' }],
    files: [{ id: 'a1', blob: 'f1', name: '새 파일.png' }],
  },
];

test('기존 HTML의 moa.json과 files를 읽고 한글 이름과 첨부 데이터를 보존한다', async () => {
  const text = (v) => new TextEncoder().encode(v);
  const raw = zip([
    { name: 'moa.json', data: text(JSON.stringify({ app: 'moa', version: 1, items })) },
    { name: 'files/f1', data: Uint8Array.of(0, 7, 255) },
    { name: 'files/f1.type', data: text('image/png') },
  ]);
  const b = await unpackBackup(raw, defaults);
  assert.deepEqual(b.items, items);
  assert.equal(b.blobs.get('f1').type, 'image/png');
  const next = await writeBackup(b.items, (id) => b.blobs.get(id));
  const files = await unzip(next);
  assert.equal(files.size, 3);
  assert.deepEqual(files.get('files/f1'), Uint8Array.of(0, 7, 255));
});
test('손상된 ZIP 및 누락된 파일은 조용히 무시하지 않는다', async () => {
  await assert.rejects(unpackBackup(new Blob(['oops']), defaults));
  await assert.rejects(writeBackup(items, () => null));
  const raw = new Uint8Array(await (await writeBackup(items, () => new Blob(['a']))).arrayBuffer());
  raw[45] ^= 1;
  await assert.rejects(unpackBackup(new Blob([raw]), defaults));
});
test('로고, 폰트, 렌더러 스크립트가 패키지에 포함될 경로에 존재한다', () => {
  const dir = path.resolve(__dirname, '../src/ui');
  for (const name of ['index.html', 'app.js', 'style.css']) {
    const text = readFileSync(path.join(dir, name), 'utf8');
    for (const [, file] of text.matchAll(
      /(?:src="|href="|url\()((?:\.\.\/\.\.\/assets\/)?[A-Za-z0-9_.-]+)["\)]/g,
    )) {
      assert.ok(existsSync(path.resolve(dir, file)), file);
    }
  }
});
