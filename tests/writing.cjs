'use strict';

// Runs in the sandboxed renderer of a disposable workspace.
module.exports = async function checkWriting() {
  const check = (v, msg) => {
    if (!v) throw new Error(msg);
  };
  const waitFor = async (fn) => {
    for (let n = 0; n < 80 && !fn(); n++) await new Promise((resolve) => setTimeout(resolve, 20));
  };
  const key = (key, init = {}) =>
    document.activeElement.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
    );
  const type = (s) => {
    check(document.execCommand('insertText', false, s), 'Insert ' + s);
  };
  const select = (from, to = from) => placeText(document.activeElement, from, to);
  const doc = put(mkDoc('test1', null, { title: '현장 노트', body: [nb('t')] }));
  go({ view: 'dash', item: doc.id, full: true }, true);
  const ed = editors.get(doc.id),
    body = () => doc.body,
    last = () => body().at(-1);
  ed.focus(last().id, 0);
  type('##');
  type(' ');
  type('오전 일정');
  check(last().level === 2 && $('.kind-h2 .prose')?.textContent === '오전 일정', 'Title shortcut');
  key('Enter');
  type('북촌 산책');
  select(0, 2);
  await waitFor(() => $('[data-format="bold"]'));
  check($('[data-format="bold"]'), 'Floating toolbar');
  key('b', { metaKey: true });
  key('h', { ctrlKey: true, shiftKey: true });
  check($('.rt-bold.rt-highlight')?.textContent === '북촌', 'Format selection');
  key('z', { ctrlKey: true });
  check(!$('.rt-highlight') && $('.rt-bold'), 'Undo');
  key('z', { metaKey: true, shiftKey: true });
  check($('.rt-highlight'), 'Redo');
  select(2);
  key('Enter');
  check(last().v === ' 산책' && !last().marks, 'Split styled text');
  key('Backspace');
  check(last().v === '북촌 산책' && last().marks.length === 2, 'Merge styled text');
  select(0, 2);
  const clip = new DataTransfer();
  const transfer = (type) =>
    document.activeElement.dispatchEvent(
      new ClipboardEvent(type, { clipboardData: clip, bubbles: true, cancelable: true }),
    );
  transfer('copy');
  select(5);
  transfer('paste');
  check(last().v === '북촌 산책북촌' && last().marks.length === 4, 'Styled clipboard');
  key('Enter');
  type('**예정**');
  type(' ');
  type('==강조==');
  check(last().v === '예정 강조' && last().marks.length === 2, 'Inline markdown');
  key('Enter');
  type('/');
  check($('.commands [data-command="callout"]'), 'Slash menu');
  key('ArrowDown');
  check($('.commands [aria-selected=true]').dataset.command === 'h1', 'Menu keyboard');
  key('Escape');
  check(!$('.commands') && last().v === '/' && S.route.item === doc.id, 'Dismiss slash');
  const el = document.activeElement;
  el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  type('콜아웃');
  check(
    key('Enter', { isComposing: true }) && el === document.activeElement && !$('.commands'),
    'Composition guard',
  );
  el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '콜아웃' }));
  await waitFor(() => $('.commands'));
  check($('.commands [aria-selected=true]')?.dataset.command === 'callout', 'Korean search');
  key('Enter');
  type('휴관일 확인');
  check(last().style === 'callout' && last().v === '휴관일 확인', 'Callout');
  key('Enter');
  type('[] ');
  type('입장권');
  $('.note-check').click();
  check(last().checked && last().v === '입장권', 'Check');
  ed.focus(last().id, 'end');
  key('Enter');
  check(last().style === 'check' && !last().checked, 'Continue checklist');
  key('Enter');
  check(!last().style, 'End checklist');
  type('/toggle');
  key('Enter');
  type('이동');
  key('Enter');
  type('버스');
  check(last().v === '이동\n버스', 'Fold text');
  $('.fold-switch').click();
  check($('.fold-content').hidden && last().collapsed, 'Collapse');
  $('.fold-switch').click();
  ed.focus(last().id, 'end');
  key('Enter');
  type('--- ');
  check(body().at(-2).style === 'divider', 'Rule');
  type('/date');
  key('Enter');
  check($('dialog input[type=date]'), 'Date prompt');
  $('dialog').close('ok');
  await waitFor(() => last().v === TODAY);
  check(last().v === TODAY, 'Date inserted');
  key('Enter');
  type('/code');
  key('Enter');
  type('## ');
  check(last().t === 'code' && last().v === '## ', 'Literal code');
  key('a', { ctrlKey: true });
  check(ed.range.picked.length === body().length, 'Select all');
  const count = body().length;
  key('d', { ctrlKey: true });
  check(body().length === count * 2, 'Duplicate');
  key('Delete');
  check(body().length === count, 'Delete selection');
  const markdown = toMd(doc, false);
  check(
    markdown.includes('## 오전 일정') && markdown.includes('- [x] 입장권') && markdown.includes('💡 휴관일 확인'),
    'Markdown export',
  );
  await addFiles(doc, [new File(['테스트'], '도보 일정.txt', { type: 'text/plain' })]);
  check(doc.files[0].name === '도보 일정.txt' && $('.d-files'), 'Document attachment');
  check(await flush(), 'Save');
  const stored = (await native.read()).items.find((it) => it.id === doc.id);
  check(
    JSON.stringify(stored.body) === JSON.stringify(body()) && stored.files[0].blob === doc.files[0].blob,
    'SQLite round trip',
  );
  go({ view: 'dash', item: 'test1', full: false }, true);
  const work = get('test1'),
    taskEd = editors.get(work.id);
  taskEd.focus(work.body[0].id, 'end');
  key('Enter');
  key('b', { ctrlKey: true });
  type('준비');
  key('b', { ctrlKey: true });
  type('물');
  check(
    $('.rt-bold')?.textContent === '준비' && work.body.at(-1).v === '준비물',
    'Typing mode in task description',
  );
  select(0, 3);
  for (const [letter, style, shiftKey] of [
    ['i', 'italic'],
    ['u', 'underline'],
    ['s', 'strike', true],
    ['e', 'code'],
  ]) {
    key(letter, { ctrlKey: true, shiftKey });
    check($('.rt-' + style)?.textContent, 'Shortcut ' + style);
  }
  key('\\', { metaKey: true, code: 'Backslash' });
  check(!work.body.at(-1).marks, 'Clear styles');
  select(3);
  key('Enter');
  type('/');
  key('Escape');
  check(!$('.commands'), 'Close on Escape');
  select(0, 1);
  type('1. ');
  type('하나');
  key('Enter');
  type('둘');
  check(
    $$('.kind-number .note-symbol')
      .map((n) => n.textContent)
      .join('') === '1.2.',
    'Numbered items',
  );
  key('Enter');
  key('Enter');
  type('> ');
  type('참고');
  check($('.kind-quote'), 'Quotation');
  key('Enter');
  type('- ');
  type('목록');
  check($('.kind-bullet'), 'Bullet');
  key('Enter');
  key('Enter');
  type('/사진');
  check($('[data-command=img]'), 'Image search');
  key('Escape');
  go({ item: null }, true);
  check(!$('.writing-pop'), 'Release detached popup');
};
