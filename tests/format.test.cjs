'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Rich = require('../src/ui/format.js');
const { writeBackup, unpackBackup } = require('../src/ui/archive.js');

test('하위 항목은 따로 번호를 매기고 상위 번호를 이어 간다', () => {
  const entry = (indent, style = 'number') => ({ t: 't', style, indent, v: '산책' });
  const blocks = [
    entry(0),
    entry(1),
    entry(2, 'check'),
    entry(1),
    entry(0),
    entry(1),
    { t: 't', v: '' },
    entry(0),
  ];
  assert.deepEqual(blocks.map(Rich.numbering()), [1, 1, 0, 2, 2, 1, 0, 1]);
  assert.equal(Rich.markdown(blocks[2]), '        - [ ] 산책');
  assert.equal(Rich.markdown(blocks[3], 3, 2), '    2. 산책');
  const bullet = { ...entry(1, 'bullet'), v: '산책\n경로' };
  assert.equal(Rich.markdown(bullet), '    - 산책\n      경로');
  assert.equal(Rich.asBlock(bullet, 'text').indent, undefined);
});

test('목록과 그 아래 항목을 함께 이동하고 허용 범위를 벗어나면 전체를 보존한다', () => {
  const blocks = [0, 1, 2, 1, 0].map((indent) => ({ t: 't', style: 'bullet', indent, v: '일정' }));
  const levels = () => blocks.map(Rich.depth);
  assert.ok(Rich.shiftList(blocks, 1, 1, 1));
  assert.deepEqual(levels(), [0, 2, 3, 1, 0]);
  assert.ok(Rich.shiftList(blocks, 1, 3, -1));
  assert.deepEqual(levels(), [0, 1, 2, 0, 0]);
  assert.equal(Rich.shiftList(blocks, 0, 0, -1), false);
  blocks[2].indent = 8;
  assert.equal(Rich.shiftList(blocks, 0, 1, 1), false);
  assert.deepEqual(levels(), [0, 1, 8, 0, 0]);
  blocks[1].style = 'quote';
  assert.equal(Rich.shiftList(blocks, 0, 3, 1), false);
  assert.deepEqual(levels(), [0, 0, 8, 0, 0]);
  assert.equal(Rich.depth({ ...blocks[0], indent: '1px' }), 0);
});

test('한글과 이모지에 겹친 서식을 분할하고 다시 병합한다', () => {
  const b = { t: 't', v: '오늘 💡 초안' };
  Rich.format(b, 'bold', 0, 5);
  Rich.format(b, 'highlight', 3, 8);
  assert.deepEqual([...Rich.active(b, 3, 5)], ['bold', 'highlight']);
  const right = Rich.part(b, 3);
  assert.deepEqual(right.marks, [
    { type: 'bold', from: 0, to: 2 },
    { type: 'highlight', from: 0, to: 5 },
  ]);
  const before = structuredClone(b);
  Rich.replace(b, 3, 8, { v: '' });
  Rich.replace(b, 3, 3, right);
  assert.deepEqual(b, before);
  Rich.format(b, 'clear', 3, 5);
  assert.deepEqual(b.marks, [
    { type: 'bold', from: 0, to: 3 },
    { type: 'highlight', from: 5, to: 8 },
  ]);
  Rich.replace(b, 3, 5, Rich.text('계획', ['bold']));
  assert.equal(b.v, '오늘 계획 초안');
  assert.equal(b.marks[0].to, 5);
});

test('한글 조합과 반복 문자의 변경 위치를 커서에 맞춘다', () => {
  assert.deepEqual(Rich.change('여ㄹ기', '여리기', 2), { from: 1, to: 2, v: '리' });
  assert.deepEqual(Rich.change('가가', '가가가', 1), { from: 0, to: 0, v: '가' });
  assert.deepEqual(Rich.change('가가가', '가가', 1), { from: 1, to: 2, v: '' });
});

test('마크다운을 입력할 때 양옆 글자와 기존 서식은 보존한다', () => {
  for (const [token, type] of [
    ['**', 'bold'],
    ['==', 'highlight'],
    ['~~', 'strike'],
    [String.fromCharCode(96), 'code'],
  ]) {
    const b = { t: 't', v: '앞 ' + token + '한글' + token + ' 뒤' };
    Rich.format(b, 'italic', 0, 1);
    assert.equal(Rich.inline(b, b.v.length - 2), 4);
    assert.equal(b.v, '앞 한글 뒤');
    assert.ok(Rich.active(b, 0, 1).has('italic'));
    assert.ok(Rich.active(b, 2, 4).has(type));
    assert.equal(Rich.markdown(b), '*앞* ' + token + '한글' + token + ' 뒤');
  }
  assert.equal(Rich.inline({ t: 't', v: '\\**취소**' }, 7), null);
  assert.equal(Rich.inline({ t: 't', v: '==  ==' }, 6), null);
  assert.equal(Rich.inline({ t: 't', v: String.fromCharCode(96).repeat(3) }, 3), null);
});

test('기존 제목과 새 블록의 Markdown 내보내기', () => {
  const b = { t: 'h', v: '할 일' };
  assert.equal(Rich.markdown(b, 4), '#### 할 일');
  Rich.asBlock(b, 'h2');
  assert.equal(Rich.markdown(b, 4), '## 할 일');
  Rich.asBlock(b, 'callout');
  assert.equal(Rich.markdown(b), '> 💡 할 일');
  Rich.asBlock(b, 'check');
  b.checked = true;
  assert.equal(Rich.markdown(b), '- [x] 할 일');
  Rich.asBlock(b, 'number');
  assert.equal(Rich.markdown(b, 3, 2), '2. 할 일');
  assert.equal(b.checked, undefined);
  Rich.asBlock(b, 'divider');
  assert.equal(Rich.editable(b), false);
});

test('ZIP에 기존 문단, 토글, 문자 서식 및 문서 첨부를 함께 보존한다', async () => {
  const body = [
    { id: 'a', t: 'h', v: '기존 제목' },
    { id: 'b', t: 't', style: 'toggle', collapsed: true, v: '준비\n메모' },
  ];
  Rich.format(body[1], 'underline', 3, 5);
  const items = [
    {
      id: 'd1',
      type: 'doc',
      taskId: 't1',
      title: '문서',
      body,
      files: [{ id: 'f', name: '일정.txt', blob: 'b1' }],
    },
  ];
  const raw = await writeBackup(items, () => new Blob(['일정']));
  const out = await unpackBackup(raw, { mkDoc: () => ({}) });
  assert.deepEqual(out.items, items);
  assert.equal(await out.blobs.get('b1').text(), '일정');
});
