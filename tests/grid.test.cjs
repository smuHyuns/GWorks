'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Grid = require('../src/ui/grid.js');
const { writeBackup, unpackBackup } = require('../src/ui/archive.js');
const Rich = require('../src/ui/format.js');
const pos = (r, c) => ({ r, c });

test('백업 ZIP에서 셀 정렬, 병합, 열 너비와 인라인 코드가 유지된다', async () => {
  const table = { id: 'table1', t: 'table', ...Grid.create(), widthPct: 75, compact: true };
  table.rows[1][1].v = 'map.svg';
  Rich.format(table.rows[1][1], 'code', 0, 7);
  Grid.align(Grid.range(table, pos(0, 0), pos(0, 2)), 'center');
  Grid.align(Grid.range(table, pos(1, 1)), 'right');
  Grid.merge(table, Grid.range(table, pos(1, 0), pos(2, 1)));
  table.widths = Grid.resize(table.widths, 0, 45, 650);
  const items = [{ id: 'doc1', type: 'doc', taskId: 't1', title: '일정', files: [], body: [table] }];
  const zip = await writeBackup(items, () => {
    throw Error('unexpected attachment');
  });
  const restored = await unpackBackup(zip, { mkDoc: () => ({}) });
  assert.deepEqual(restored.items, items);
  assert.ok(Grid.valid(restored.items[0].body[0]));
});

test('정렬은 선택한 셀에만 적용되며 일반으로 초기화된다', () => {
  const g = Grid.create();
  const rect = Grid.range(g, pos(2, 1), pos(1, 0));
  assert.equal(Grid.align(rect, 'center'), true);
  assert.equal(Grid.align(rect, 'center'), false);
  assert.deepEqual(
    g.rows.map((row) => row.map(Grid.alignment)),
    [
      ['general', 'general', 'general'],
      ['center', 'center', 'general'],
      ['center', 'center', 'general'],
    ],
  );
  assert.ok(Grid.align(rect, 'general'));
  assert.deepEqual(g, Grid.create());
  assert.equal(Grid.align(rect, 'bad'), false);
  g.rows[0][0].align = 'bad';
  assert.equal(Grid.valid(g), false);
  assert.equal(Grid.alignment(g.rows[0][0]), 'general');
});

test('빈 셀과 중첩된 병합 영역의 정렬을 복원하고 새 정렬은 분할 후에도 유지한다', () => {
  const g = Grid.create(2, 3);
  g.rows[0][0].v = '일정';
  Grid.align(Grid.range(g, pos(0, 0)), 'left');
  Grid.align(Grid.range(g, pos(1, 1)), 'center');
  Grid.align(Grid.range(g, pos(1, 2)), 'right');
  const initial = structuredClone(g);
  Grid.merge(g, Grid.range(g, pos(0, 1), pos(1, 2)));
  Grid.merge(g, Grid.range(g, pos(0, 0), pos(1, 2)));
  assert.equal(g.rows[0][0].align, 'left');
  assert.ok(Grid.valid(g));
  const bad = structuredClone(g);
  bad.rows[0][0].splitAlign[1] = 'bad';
  assert.equal(Grid.valid(bad), false);
  Grid.split(g, Grid.range(g, pos(0, 0)));
  assert.deepEqual(g, initial);
  Grid.merge(g, Grid.range(g, pos(0, 0), pos(1, 2)));
  Grid.align(Grid.range(g, pos(0, 0)), 'right');
  Grid.split(g, Grid.range(g, pos(0, 0)));
  assert.ok(g.rows.flat().every((cell) => cell.align === 'right'));
});

test('열과 개별 셀의 정렬을 Markdown으로 내보낸다', () => {
  const g = Grid.create(2, 4);
  ['general', 'left', 'center', 'right'].forEach((value, c) =>
    Grid.align(Grid.range(g, pos(0, c), pos(1, c)), value),
  );
  assert.equal(Grid.markdown(g, (s) => s).split('\n')[1], '| --- | :--- | :---: | ---: |');
  Grid.align(Grid.range(g, pos(1, 1)), 'right');
  assert.match(
    Grid.markdown(g, (s) => s),
    /<th align="left">.*<th align="center">/,
  );
  assert.match(
    Grid.markdown(g, (s) => s),
    /<td align="right">/,
  );
  Grid.merge(g, Grid.range(g, pos(0, 2), pos(0, 3)));
  assert.match(
    Grid.markdown(g, (s) => s),
    /<th colspan="2" align="center">/,
  );
});

test('기존 표와 크기를 줄인 표를 모두 읽고 유효하지 않은 크기는 거부한다', () => {
  const b = Grid.create();
  assert.ok(Grid.valid(b));
  assert.ok(Grid.valid({ ...b, widthPct: 33, compact: true }));
  for (const widthPct of [-1, 0, 101, Infinity, '50%']) assert.equal(Grid.valid({ ...b, widthPct }), false);
  assert.equal(Grid.valid({ ...b, compact: 'disabled' }), false);
  const small = Grid.resize(b.widths, 0, 10, 150);
  assert.ok(small[0] > small[1] && small[0] + small[1] === 2);
});

test('사각형 병합과 분할로 한글, 빈 칸, 줄바꿈과 인라인 서식을 보존한다', () => {
  const g = Grid.create();
  g.rows[0][0].v = '지역';
  g.rows[1][0].v = '한옥\n마을';
  g.rows[1][1].v = 'test';
  Rich.format(g.rows[1][1], 'code', 0, 4);
  const initial = structuredClone(g);
  Grid.merge(g, Grid.range(g, pos(1, 1), pos(0, 0)));
  assert.ok(Grid.valid(g));
  assert.equal(g.rows[0][0].v, '지역\n한옥\n마을\ntest');
  assert.match(
    Grid.markdown(g, (s) => s),
    /rowspan="2" colspan="2".*<code>test<\/code>/,
  );
  const expanded = Grid.range(g, pos(1, 2), pos(1, 1));
  assert.deepEqual(
    [expanded.r, expanded.c, expanded.bottom, expanded.right, expanded.cells.length],
    [0, 0, 1, 2, 3],
  );
  Grid.merge(g, expanded);
  Grid.split(g, Grid.range(g, pos(1, 2)));
  assert.deepEqual(g, initial);
  Grid.merge(g, Grid.range(g, pos(0, 0), pos(1, 1)));
  Rich.replace(g.rows[0][0], 0, 2, { v: '장소' });
  Grid.split(g, Grid.range(g, pos(0, 0)));
  assert.equal(g.rows[0][0].v, '장소\n한옥\n마을\ntest');
  assert.equal(g.rows[1][0].v, '');
});
test('병합 영역 중간에 행과 열을 추가하거나 첫 좌표를 지워도 겹치지 않는다', () => {
  const g = Grid.create();
  g.rows[0][0].v = '계획';
  Grid.merge(g, Grid.range(g, pos(0, 0), pos(1, 1)));
  for (const axis of ['row', 'col']) {
    assert.ok(Grid.change(g, axis, 1, 1));
    assert.ok(Grid.valid(g));
    assert.ok(Grid.change(g, axis, 0, -1));
    assert.ok(Grid.valid(g));
  }
  assert.equal(g.rows[0][0].v, '계획');
  assert.equal(g.rows[0][0].rs, 2);
  assert.equal(g.rows[0][0].cs, 2);
  for (const axis of ['row', 'col']) {
    for (let i = 0; i < 2; i++) assert.ok(Grid.change(g, axis, 0, -1));
    assert.equal(Grid.change(g, axis, 0, -1), false);
    assert.ok(Grid.valid(g));
  }
});
test('선택 열의 너비만 균등화하고 경계 이동 시 전체 폭을 유지한다', () => {
  const g = Grid.create();
  g.widths = Grid.resize(g.widths, 1, 60, 600);
  assert.deepEqual(g.widths, [1, 1.3, 0.7]);
  g.widths = Grid.resize(g.widths, 0, -1200, 600);
  assert.ok(g.widths[0] >= 0.32);
  const last = g.widths[2];
  Grid.distribute(g, 0, 1);
  assert.equal(g.widths[0], g.widths[1]);
  assert.equal(g.widths[2], last);
  Grid.distribute(g);
  assert.deepEqual(g.widths, [1, 1, 1]);
});
test('손상된 표는 거부하고 빈 칸과 구분 기호를 내보낸다', () => {
  const g = Grid.create(2, 2);
  g.rows[0][1].v = 'A|B';
  g.rows[1][1].v = '2026';
  assert.equal(Grid.text(g), '\tA|B\n\t2026');
  assert.equal(
    Grid.markdown(g, (s) => s),
    '|  | A\\|B |\n| --- | --- |\n|  | 2026 |',
  );
  assert.ok(!Grid.valid({ ...g, widths: [0, 1] }));
  assert.ok(!Grid.valid({ ...g, widths: ['2', 1] }));
  g.rows[0][0].cs = 2;
  assert.ok(!Grid.valid(g));
  g.rows[0][1] = null;
  assert.ok(Grid.valid(g));
  g.rows[0][0].cs = 999;
  assert.ok(!Grid.valid(g));
});
