'use strict';

module.exports = async function checkTables() {
  const check = (ok, msg) => {
    if (!ok) throw Error(msg);
  };
  const key = (key, init = {}) =>
    document.activeElement.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
    );
  const type = (s) => check(document.execCommand('insertText', false, s), 'insert ' + s);
  const note = put(mkDoc('test1', null, { title: '표 편집', body: [nb('t')] }));
  go({ view: 'dash', item: note.id, full: true }, true);
  const ed = editors.get(note.id);
  const block = () => note.body.find((b) => b.t === 'table');
  const cell = (r, c) => $('.grid-wrap [data-r="' + r + '"][data-c="' + c + '"] .cell-text');
  const tool = (name) => $('[data-grid="' + name + '"]');
  const press = (target, kind, init = {}) =>
    target.dispatchEvent(
      new PointerEvent(kind, { pointerId: 1, bubbles: true, cancelable: true, isPrimary: true, ...init }),
    );
  const pick = (a, b) => {
    a.focus();
    press(a, 'pointerdown');
    press(a, 'pointerup');
    press(b, 'pointerdown', { shiftKey: true });
    press(b, 'pointerup');
  };
  ed.focus(note.body[0].id, 0);
  type('코드 test 예시');
  placeText(document.activeElement, 3, 7);
  for (let n = 0; n < 60 && !$('[data-format=code]'); n++) await new Promise((r) => setTimeout(r, 20));
  check($('[data-format=code]')?.textContent.includes('코드'), 'Discoverable inline code action');
  $('[data-format=code]').click();
  check($('.prose .rt-code')?.textContent === 'test', 'Code on dragged text');
  key('\x60');
  check(!$('.prose .rt-code') && note.body[0].v === '코드 test 예시', 'Toggle code with backtick');
  key('e', { metaKey: true });
  check($('.prose .rt-code')?.textContent === 'test', 'Inline code shortcut');
  ed.focus(note.body[0].id, 'end');
  key('Enter');
  type('/표');
  check($('.commands [aria-selected=true]')?.dataset.command === 'table', 'Korean table command');
  key('Enter');
  check(
    block() && block().rows.length === 3 && block().widths.length === 3 && document.activeElement === cell(0, 0),
    'Insert table and focus',
  );
  check(
    !$('.edbar:not(.rangebar)').getClientRects().length && tool('row').getClientRects().length,
    'Table actions replace line tools',
  );
  type('일정');
  key('Tab');
  type('경로');
  key('Tab');
  type('메모');
  key('Tab');
  type('오전');
  key('Tab');
  type('북촌');
  check(
    block().rows[1][1].v === '북촌' && !key('Tab', { shiftKey: true }) && document.activeElement === cell(1, 0),
    'Move between cells',
  );
  placeText(cell(1, 0), 0, 2);
  key('e', { ctrlKey: true });
  check($('.cell-text .rt-code')?.textContent === '오전', 'Inline code in a cell');
  // Focusing a new cell during the drag must not cancel the pointer tracker.
  const dragStart = cell(0, 0),
    dragEnd = cell(1, 1);
  dragEnd.scrollIntoView({ block: 'nearest' });
  press(dragStart, 'pointerdown');
  dragStart.focus({ preventScroll: true });
  const rect = dragEnd.getBoundingClientRect();
  const point = { clientX: rect.left + 12, clientY: rect.top + 12 };
  press(dragEnd, 'pointermove', point);
  press(dragEnd, 'pointerup', point);
  check(ed.tables.multi && $$('.cell-on').length === 4, 'Drag across newly focused cells');
  pick(cell(1, 0), cell(2, 1));
  check(!tool('merge').disabled && $$('.cell-on').length === 4 && !ed.range.active, 'Rectangular selection');
  tool('merge').click();
  check(
    cell(1, 0).parentElement.rowSpan === 2 && cell(1, 0).parentElement.colSpan === 2 && !cell(2, 1),
    '2x2 merge',
  );
  check(block().rows[1][0].v === '오전\n북촌' && cell(1, 0).querySelector('.rt-code'), 'Merge values and marks');
  key('z', { ctrlKey: true });
  check(cell(2, 1) && cell(1, 1).textContent === '북촌', 'Undo merge');
  key('z', { metaKey: true, shiftKey: true });
  check(!cell(2, 1) && !tool('split').disabled, 'Redo merge');
  tool('split').click();
  check(
    cell(1, 0).textContent === '오전' && cell(1, 1).textContent === '북촌' && cell(1, 0).querySelector('.rt-code'),
    'Split preserves cell contents',
  );
  const handle = $('[data-edge="0"]');
  const start = cell(0, 0).getBoundingClientRect().width;
  press(handle, 'pointerdown', { clientX: 100 });
  press(handle, 'pointermove', { clientX: 140 });
  press(handle, 'pointerup', { clientX: 140 });
  check(
    block().widths[0] > block().widths[1] && cell(0, 0).getBoundingClientRect().width > start + 25,
    'Drag column boundary',
  );
  tool('even').click();
  check(block().widths[0] === block().widths[1], 'Equalize selected columns');
  tool('row').click();
  tool('col').click();
  check(
    block().rows.length === 4 && block().widths.length === 4 && TableGrid.valid(block()),
    'Insert row and column',
  );
  tool('more').click();
  const action = $$('.pop button').find((btn) => btn.textContent.includes('현재 열 삭제'));
  check(action, 'Column options');
  action.click();
  check(block().widths.length === 3 && TableGrid.valid(block()), 'Delete column');
  cell(2, 0).focus();
  const data = new DataTransfer();
  data.setData('text/plain', '오후\t광화문\n저녁\t서울역');
  document.activeElement.dispatchEvent(
    new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
  );
  check(cell(3, 1).textContent === '서울역' && ed.tables.multi, 'Paste spreadsheet');
  const copy = new DataTransfer();
  document.activeElement.dispatchEvent(
    new ClipboardEvent('copy', { clipboardData: copy, bubbles: true, cancelable: true }),
  );
  check(copy.getData('text/plain') === data.getData('text/plain'), 'Copy rectangle');
  key('Delete');
  check(cell(3, 1).textContent === '' && block().rows.length === 4, 'Clear selected cells');
  key('z', { ctrlKey: true });
  check(cell(3, 1).textContent === '서울역', 'Undo cell deletion');
  cell(3, 2).focus();
  key('Tab');
  check(block().rows.length === 5 && document.activeElement === cell(4, 0), 'Tab extends table');
  type('- ');
  type('글');
  key('Enter');
  type('한 줄');
  check(block().rows[4][0].v === '- 글\n한 줄' && note.body.length === 2, 'Cell input stays in table');
  pick(cell(1, 0), cell(1, 1));
  tool('merge').click();
  check(
    toMd(note, false).includes('colspan="2"') &&
      toTxt(note, false).includes('서울역') &&
      JSON.parse(toJson(note, false)).본문[1].행[1][0].cs === 2,
    'Export table with merged cells',
  );
  check(plain(note.body).includes('광화문'), 'Table is searchable');
  check(await flush(), 'Save table');
  const stored = (await native.read()).items.find((it) => it.id === note.id);
  check(JSON.stringify(stored.body) === JSON.stringify(note.body), 'SQLite round trip for merged table');
  key('Enter', { ctrlKey: true });
  check(
    note.body.length === 3 && document.activeElement.matches('.prose:not(.cell-text)'),
    'Continue below table',
  );
  document.activeElement.click();
  $('.edbar [data-t=table]').click();
  check($$('.grid-wrap').length === 2 && document.activeElement.matches('.cell-text'), 'Click to insert a table');
  $('.b-table .grip').click();
  key('d', { ctrlKey: true });
  check($$('.grid-wrap').length === 3, 'Duplicate table as a block');
  key('Delete');
  check($$('.grid-wrap').length === 2, 'Delete table as a block');
  go({ view: 'dash', item: 'test1', full: false }, true);
  const taskEd = editors.get('test1');
  taskEd.focus(taskEd.bs.at(-1).id, 'end');
  key('Enter');
  type('/table');
  key('Enter');
  check($('.grid-wrap') && document.activeElement.matches('.cell-text'), 'Table in task side panel');
  const scroller = $('.grid-scroll');
  check(scroller.parentElement.clientWidth <= scroller.closest('.dl').clientWidth, 'Side panel fits table');
  go({ item: null }, true);
};
