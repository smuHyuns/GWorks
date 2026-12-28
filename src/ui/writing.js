'use strict';

// DOM selections and stored marks both use UTF-16 offsets. The second field of a
// toggle shares the original block's v, separated from the summary by a newline.
function fieldOffset(el, b) {
  return b && el?.classList.contains('fold-note') ? b.v.indexOf('\n') + 1 : 0;
}
function selectionIn(el) {
  if (!el?.classList.contains('prose'))
    return { start: el?.selectionStart ?? 0, end: el?.selectionEnd ?? 0, length: el?.value?.length ?? 0 };
  const sel = getSelection(),
    length = el.textContent.length;
  if (!sel.rangeCount || !el.contains(sel.anchorNode) || !el.contains(sel.focusNode))
    return { start: length, end: length, length };
  const r = sel.getRangeAt(0);
  const offset = (node, n) => {
    if (node === el.firstChild && node.nodeType === 3) return n;
    const probe = document.createRange();
    probe.selectNodeContents(el);
    probe.setEnd(node, n);
    return probe.toString().length;
  };
  return { start: offset(r.startContainer, r.startOffset), end: offset(r.endContainer, r.endOffset), length };
}

function placeText(el, start, end = start) {
  if (!el.classList.contains('prose')) return el.setSelectionRange?.(start, end);
  const locate = (n) => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = w.nextNode())) {
      if (n <= node.length) return [node, Math.max(0, n)];
      n -= node.length;
    }
    return [el, el.childNodes.length];
  };
  getSelection().setBaseAndExtent(...locate(start), ...locate(end));
}
function inlineHTML(b) {
  return Rich.runs(b, (s, types) =>
    types.length ? '<span class="' + types.map((k) => 'rt-' + k).join(' ') + '">' + esc(s) + '</span>' : esc(s),
  );
}
// Chromium needs a final line box for the caret after a trailing newline.
// A real break contributes no characters to the stored text or mark offsets.
function editableHTML(b) {
  return inlineHTML(b) + (b.v.endsWith('\n') ? '<br>' : '');
}
function textHTML(b, number) {
  const kind = Rich.kind(b);
  const field = (part, label, placeholder, cls = '') =>
    `<div class="prose ${cls}" role="textbox" aria-multiline="true" aria-label="${label}" contenteditable="plaintext-only" spellcheck="false" data-placeholder="${placeholder}">${editableHTML(part)}</div>`;
  if (kind === 'divider') return '<hr class="note-rule">';
  if (kind === 'toggle') {
    const n = b.v.indexOf('\n'),
      open = !b.collapsed;
    return (
      `<button class="fold-switch" data-writing="fold" aria-expanded="${open}" aria-label="${open ? '내용 접기' : '내용 펼치기'}">${ic('right')}</button>` +
      field(Rich.part(b, 0, n < 0 ? b.v.length : n), '토글 제목', '토글 제목', 'fold-title') +
      `<div class="fold-content" ${open ? '' : 'hidden'}>` +
      field(Rich.part(b, n < 0 ? b.v.length : n + 1), '토글 내용', '토글 내용', 'fold-note') +
      '</div>'
    );
  }
  const prefix =
    {
      callout: '<span class="note-symbol" aria-hidden="true">💡</span>',
      check:
        '<input type="checkbox" class="ck note-check" data-writing="check" aria-label="항목 완료" ' +
        (b.checked ? 'checked' : '') +
        '>',
      number: '<span class="note-symbol">' + number + '.</span>',
      bullet: '<span class="note-symbol" aria-hidden="true">' + ['•', '◦', '▪'][Rich.depth(b) % 3] + '</span>',
    }[kind] || '';
  return (
    prefix + field(b, Rich.names[kind], kind === 'text' ? '내용을 입력하거나 / 로 블록 추가' : Rich.names[kind])
  );
}

const inlineTools = [
  ['bold', '굵게', 'B', '<b>B</b>'],
  ['italic', '기울임', 'I', '<em>I</em>'],
  ['underline', '밑줄', 'U', '<u>U</u>'],
  ['strike', '취소선', 'Shift+S', '<s>S</s>'],
  ['code', '인라인 코드', 'E', '<span class="code-sample">&#96;코드&#96;</span>'],
  ['highlight', '형광펜', 'Shift+H', '<span class="swatch">A</span>'],
  ['clear', '서식 지우기', '\\', 'T<sub>×</sub>'],
];
const commands = [
  ['text', 'text paragraph 글 본문', 'T', ''],
  ['h1', 'heading1 제목1 큰제목', 'H1', '#'],
  ['h2', 'heading2 제목2 중간제목', 'H2', '##'],
  ['h3', 'heading3 제목3 소제목', 'H3', '###'],
  ['callout', 'callout 강조 안내', '💡', ''],
  ['check', 'todo checklist checkbox 체크 할일', '☑', '[]'],
  ['toggle', 'toggle 접기 펼치기', '▸', ''],
  ['quote', 'quote 인용문', '❝', '>'],
  ['bullet', 'bullet list 글머리 목록', '•', '-'],
  ['number', 'number ordered 숫자 목록', '1.', '1.'],
  ['table', 'table grid 표 테이블', 'table', '3 × 3'],
  ['divider', 'divider line 구분선', '―', '---'],
  ['code', 'code 코드블록', '</>', '```'],
  ['img', 'image 그림 사진', 'img', ''],
  ['file', 'file attach 첨부파일', 'clip', ''],
  ['date', 'date 달력 오늘', 'cal', ''],
];

function styleKey(e) {
  if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
  const k = e.code === 'Backslash' ? '\\' : e.code?.startsWith('Key') ? e.code.slice(3) : e.key.toUpperCase();
  if (e.shiftKey) return { S: 'strike', H: 'highlight' }[k];
  return { B: 'bold', I: 'italic', U: 'underline', E: 'code', '\\': 'clear' }[k];
}

let inlineClip;
class Writing {
  constructor(editor) {
    this.ed = editor;
    this.host = editor.host;
    this.bind();
  }
  block(el) {
    if (el.matches('.cell-text')) return this.ed.tables.cell(el);
    return this.ed.bs.find((b) => b.id === el.closest('[data-b]')?.dataset.b);
  }
  reset() {
    this.close();
    this.pending = null;
    this.composing = null;
  }
  close() {
    this.popup?.remove();
    this.popup = null;
    this.slash = null;
    this.watch?.abort();
    this.watch = this.place = null;
  }
  float(cls, anchor, role, label) {
    this.ed.hideTools();
    this.close();
    const panel = document.createElement('div');
    panel.className = 'writing-pop ' + cls;
    panel.setAttribute('role', role);
    panel.setAttribute('aria-label', label);
    panel.addEventListener('mousedown', (e) => e.preventDefault());
    this.popup = panel;
    document.body.append(panel);
    this.watch = new AbortController();
    const signal = this.watch.signal;
    this.place = () => {
      if (!anchor.isConnected || !this.host.isConnected) return this.close();
      const sel = getSelection();
      const r =
        sel.rangeCount && anchor.contains(sel.anchorNode) ? sel.getRangeAt(0).getBoundingClientRect() : null;
      const rect = r?.height ? r : anchor.getBoundingClientRect();
      const up = rect.top - 10,
        down = innerHeight - rect.bottom - 10;
      const above = cls === 'formats' ? up > 52 : down < Math.min(360, panel.scrollHeight) && up > down;
      panel.style.maxHeight = Math.min(348, Math.max(56, (above ? up : down) - 6)) + 'px';
      const x = cls === 'formats' ? rect.left + rect.width / 2 - panel.offsetWidth / 2 : rect.left - 8;
      panel.style.left = Math.max(8, Math.min(x, innerWidth - panel.offsetWidth - 8)) + 'px';
      panel.style.top = Math.max(6, above ? rect.top - panel.offsetHeight - 7 : rect.bottom + 7) + 'px';
    };
    document.addEventListener(
      'pointerdown',
      (e) => {
        if (!panel.contains(e.target)) this.close();
      },
      { signal, capture: true },
    );
    document.addEventListener(
      'scroll',
      (e) => {
        if (!panel.contains(e.target)) this.place();
      },
      { signal, capture: true },
    );
    window.addEventListener('resize', this.place, { signal });
    return panel;
  }
  selection() {
    if (this.composing || this.slash) return;
    const el = document.activeElement;
    if (el.matches('.cell-text') && this.ed.tables.multi) return this.close();
    if (!this.host.contains(el) || !el.matches('.prose') || this.ed.range.active) return this.close();
    const { start, end } = selectionIn(el),
      b = this.block(el);
    if (!b) return;
    const offset = fieldOffset(el, b);
    if (this.pending && (this.pending.el !== el || this.pending.pos !== start || start !== end))
      this.pending = null;
    if (start === end) return this.close();
    this.bar(el, Rich.active(b, offset + start, offset + end));
  }
  bar(el, on) {
    const mod = isMac ? '⌘' : 'Ctrl+';
    const p = this.float('formats', el, 'toolbar', '문자 서식');
    p.innerHTML = inlineTools
      .map(
        ([id, name, key, icon]) =>
          `<button type="button" data-format="${id}" title="${name} (${mod}${key})" aria-label="${name}" aria-pressed="${on.has(id)}">${icon}</button>`,
      )
      .join('');
    p.onclick = (e) => {
      const type = e.target.closest('button')?.dataset.format;
      if (type) this.format(el, type);
    };
    this.place();
  }
  format(el, type) {
    const ed = this.ed;
    if (ed.range.active) {
      const bs = ed.range.picked
        .flatMap((b) => (b.t === 'table' ? b.rows.flat().filter(Boolean) : [b]))
        .filter((b) => Rich.editable(b) && b.v);
      if (!bs.length) return;
      const enable = !bs.every((b) => Rich.active(b, 0, b.v.length).has(type));
      const { anchor, end } = ed.range;
      bs.forEach((b) => Rich.format(b, type, 0, b.v.length, enable));
      ed.draw();
      ed.range.pick(anchor, end);
      ed.commit();
      return;
    }
    const b = this.block(el),
      offset = fieldOffset(el, b),
      { start, end } = selectionIn(el);
    if (start === end) {
      const on = this.flags(el, b, start, end);
      if (type === 'clear') on.clear();
      else on.has(type) ? on.delete(type) : on.add(type);
      this.pending = { el, pos: start, on };
      this.bar(el, on);
      return;
    }
    Rich.format(b, type, start + offset, end + offset);
    this.paint(el, b, start, end);
    ed.commit();
    this.selection();
  }
  flags(el, b, start, end) {
    if (this.pending?.el === el && start === this.pending.pos && start === end) return new Set(this.pending.on);
    const at = fieldOffset(el, b);
    return Rich.active(b, at + start, at + end);
  }
  segment(el, b) {
    if (Rich.kind(b) !== 'toggle') return b;
    const i = b.v.indexOf('\n');
    if (el.matches('.fold-note')) return Rich.part(b, i < 0 ? b.v.length : i + 1);
    return Rich.part(b, 0, i < 0 ? b.v.length : i);
  }
  paint(el, b, start, end = start) {
    const value = this.segment(el, b);
    el.innerHTML = editableHTML(value);
    if (document.activeElement === el) placeText(el, start, end);
  }
  edit(el, fragment, range = selectionIn(el)) {
    const b = this.block(el);
    if (!b) return;
    const offset = fieldOffset(el, b);
    Rich.replace(b, offset + range.start, offset + range.end, fragment);
    const pos = range.start + fragment.v.length;
    this.paint(el, b, pos);
    this.pending = null;
    this.close();
    this.ed.commit();
  }
  input(el, event) {
    const b = this.block(el);
    if (!b) return;
    const value = this.segment(el, b);
    const v = el.textContent;
    const { start: pos } = selectionIn(el);
    const { from, to, v: added } = Rich.change(value.v, v, pos);
    const offset = fieldOffset(el, b);
    const composing = event.isComposing || this.composing === el;
    const flags = this.flags(el, b, from, to);
    Rich.replace(b, offset + from, offset + to, Rich.text(added, flags));
    if (this.pending?.el === el) this.pending.pos = pos;
    if (!composing) {
      if (this.shortcut(el, b, pos, added)) return;
      if (value.marks || b.marks || el.firstElementChild) this.paint(el, b, pos);
    }
    this.ed.commit(this.typingKey(el, b));
    if (el.matches('.cell-text')) {
      if (!composing) this.close();
    } else if (!composing && (v.startsWith('/') || this.popup)) this.query(el);
  }
  typingKey(el, b) {
    if (!el.matches('.cell-text')) return 'type' + b.id;
    const { r, c } = this.ed.tables.pos(el);
    return 'cell-' + this.ed.cur + '-' + r + '-' + c;
  }
  shortcut(el, b, pos, added) {
    if (!added || !/[ *=~\u00a0\x60]$/.test(added)) return false;
    const prefix = b.v.slice(0, pos);
    if (!el.matches('.cell-text') && Rich.kind(b) === 'text' && /[ \u00a0]$/.test(prefix)) {
      const key = prefix.slice(0, -1),
        kind = Rich.shortcuts.get(key);
      if (kind) {
        this.ed.commit(this.typingKey(el, b));
        this.command(el, kind, pos, key === '[x]');
        return true;
      }
    }
    if (el.matches('.fold-title,.fold-note') || !/[*=~`]$/.test(prefix)) return false;
    const changed = structuredClone(b);
    const end = Rich.inline(changed, pos);
    if (end == null) return false;
    this.ed.commit(this.typingKey(el, b));
    Rich.replace(b, 0, b.v.length, changed);
    this.pending = { el, pos: end, on: new Set() };
    this.paint(el, b, end);
    this.ed.commit();
    this.close();
    return true;
  }
  query(el) {
    if (el.matches('.cell-text')) return this.close();
    const { start, end } = selectionIn(el);
    const m = el.textContent.match(/^\/\s*([^/\n]{0,24})$/);
    if (!m || start !== end || end !== el.textContent.length || el.matches('.fold-title,.fold-note')) {
      this.close();
      return;
    }
    this.menu(el, m[1], end);
  }
  menu(el, term = '', remove = 0) {
    const q = term.trim().toLowerCase().replace(/\s+/g, '');
    const options = commands.filter(
      ([id, keys]) =>
        !q ||
        [id, Rich.names[id], ...keys.split(' ')].some((s) => s.toLowerCase().replace(/\s+/g, '').includes(q)),
    );
    if (!options.length) return this.close();
    const p = this.float('commands', el, 'listbox', '블록 추가 및 변경');
    this.slash = { el, options, remove, index: 0 };
    p.innerHTML =
      '<div class="command-title">' +
      (q ? '검색 결과' : '블록 추가 및 변경') +
      '<small>↑ ↓ 선택 · Enter 적용</small></div>' +
      options
        .map(
          ([id, , icon, hint], i) =>
            `<button type="button" tabindex="-1" role="option" data-command="${id}" aria-selected="${i === 0}"><span class="command-icon">${['cal', 'clip', 'img', 'table'].includes(icon) ? ic(icon) : esc(icon)}</span><span>${Rich.names[id]}</span>${hint ? '<kbd>' + esc(hint) + '</kbd>' : ''}</button>`,
        )
        .join('');
    p.onmousemove = (e) => {
      const item = e.target.closest('[data-command]');
      if (item)
        this.select(
          options.findIndex(([id]) => id === item.dataset.command),
          false,
        );
    };
    p.onclick = (e) => {
      const id = e.target.closest('[data-command]')?.dataset.command;
      if (id) this.command(el, id, remove);
    };
    this.place();
  }
  select(index, scroll = true) {
    const s = this.slash;
    if (!s || s.index === index) return;
    const buttons = $$('button', this.popup);
    buttons[s.index].setAttribute('aria-selected', 'false');
    s.index = (index + buttons.length) % buttons.length;
    buttons[s.index].setAttribute('aria-selected', 'true');
    if (scroll) buttons[s.index].scrollIntoView({ block: 'nearest' });
  }
  command(el, id, remove = 0, checked = false) {
    const ed = this.ed,
      b = this.block(el);
    this.close();
    if (!b || !Rich.editable(b)) return;
    const index = ed.bs.indexOf(b);
    if (remove) Rich.replace(b, 0, remove, { v: '' });
    if (['file', 'img', 'date'].includes(id)) {
      if (remove) {
        this.paint(el, b, 0);
        ed.commit();
      }
      const range = selectionIn(el);
      if (id === 'date') {
        const d = dlg({
          title: '날짜 넣기',
          cls: 'pdlg',
          body: `<label class="fl">날짜<input type="date" required value="${TODAY}" aria-label="날짜 선택"></label>`,
          foot: '<button type="submit" class="btn" formnovalidate>취소</button><button type="submit" class="btn pri" value="ok">날짜 넣기</button>',
        });
        const field = $('input', d);
        d.addEventListener('close', () => {
          if (!el.isConnected) return;
          el.focus();
          if (d.returnValue === 'ok' && field.value) this.edit(el, { v: field.value }, range);
        });
        field.focus();
      } else if (id === 'img') ed.add('img');
      else {
        const picker = document.createElement('input');
        picker.type = 'file';
        picker.multiple = true;
        picker.onchange = () => {
          if (ed.host.isConnected) addFiles(ed.it, [...picker.files]);
        };
        picker.click();
      }
      return;
    }
    if (id === 'table') {
      if (!b.v) {
        const table = nb('table');
        ed.bs.splice(index, 1, table);
        ed.draw();
        ed.focus(table.id, 0);
        ed.commit();
      } else ed.add('table');
      return;
    }
    if (id === 'divider') {
      const after = nb('t');
      const newBlocks = [Rich.asBlock(nb('t'), 'divider'), after];
      ed.bs.splice(index + (b.v ? 1 : 0), b.v ? 0 : 1, ...newBlocks);
      ed.draw();
      ed.focus(after.id, 0);
    } else if (id === 'code') {
      const block = nb('code', { v: b.v });
      ed.bs.splice(index, 1, block);
      ed.draw();
      ed.focus(block.id, 'end');
    } else {
      Rich.asBlock(b, id);
      if (checked) b.checked = true;
      ed.draw();
      ed.focus(b.id, id === 'toggle' ? 0 : 'end');
    }
    ed.commit();
  }
  indent(el, delta) {
    const ed = this.ed,
      r = ed.range;
    const first = r.active ? r.lo : ed.bs.indexOf(this.block(el));
    const { anchor, end: edge } = r;
    const { start, end } = selectionIn(el);
    const pending = this.pending;
    if (!Rich.shiftList(ed.bs, first, r.active ? r.hi : first, delta)) return;
    const id = ed.bs[first].id;
    ed.draw();
    if (anchor >= 0) r.pick(anchor, edge);
    else {
      ed.focus(id, start);
      if (end !== start) placeText(ed.ta(id), start, end);
      else if (pending?.el === el && pending.pos === start) this.pending = { ...pending, el: ed.ta(id) };
    }
    ed.commit();
  }
  enter(el, b, soft) {
    const ed = this.ed,
      kind = Rich.kind(b),
      { start, end } = selectionIn(el);
    if (el.matches('.fold-title')) {
      const note = el.closest('.bk').querySelector('.fold-note');
      note.parentElement.hidden = false;
      el.closest('.bk').querySelector('.fold-switch').setAttribute('aria-expanded', 'true');
      if (b.collapsed) {
        b.collapsed = false;
        ed.commit();
      }
      note.focus();
      placeText(note, 0);
      return;
    }
    if (soft) return this.edit(el, Rich.text('\n', this.flags(el, b, start, end)));
    const i = ed.bs.indexOf(b),
      offset = fieldOffset(el, b);
    const repeat = Rich.isList(b);
    if (Rich.depth(b) && !b.v) return this.indent(el, -1);
    if (!b.v && kind !== 'text') return this.command(el, 'text');
    const tail = Rich.part(b, offset + end);
    const next = Rich.asBlock(nb('t', tail), repeat ? kind : 'text');
    if (Rich.depth(b)) next.indent = Rich.depth(b);
    Rich.replace(b, offset + start, b.v.length, { v: '' });
    ed.bs.splice(i + 1, 0, next);
    ed.draw();
    ed.focus(next.id, 0);
    ed.commit();
  }
  erase(el, b, back) {
    const ed = this.ed,
      i = ed.bs.indexOf(b);
    if (back && el.matches('.fold-note')) {
      const title = ed.ta(b.id);
      title.focus();
      placeText(title, title.textContent.length);
      return;
    }
    if (back && Rich.depth(b)) return this.indent(el, -1);
    if (back && Rich.kind(b) !== 'text') {
      this.command(el, 'text');
      ed.focus(b.id, 0);
      return;
    }
    if (!back && el.matches('.fold-title')) return this.enter(el, b, false);
    const other = ed.bs[i + (back ? -1 : 1)];
    if (!other) return;
    if (Rich.kind(other) === 'divider') return ed.del(other.id);
    if (!Rich.editable(other)) {
      if (!b.v) return ed.del(b.id);
      return ed.focus(other.id, back ? 'end' : 0);
    }
    const a = back ? other : b,
      z = back ? b : other,
      at = a.v.length;
    if (a.style === 'toggle') a.collapsed = false;
    Rich.replace(a, at, at, z);
    ed.bs.splice(back ? i : i + 1, 1);
    ed.draw();
    ed.focus(a.id, at);
    ed.commit();
  }
  key(e) {
    if (e.isComposing || e.keyCode === 229 || this.composing) return;
    const el = e.target,
      ed = this.ed,
      k = e.key;
    const handled = () => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const selectedCode =
      k === '`' &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      (ed.range.active || (el.matches('.prose') && !getSelection().isCollapsed));
    const type = selectedCode ? 'code' : styleKey(e);
    if (type && (el.matches('.prose') || ed.range.active)) {
      handled();
      this.format(el, type);
      return;
    }
    const tab = k === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (tab && ed.range.active && el === ed.range.proxy && ed.range.picked.every(Rich.isList)) {
      handled();
      return this.indent(el, e.shiftKey ? -1 : 1);
    }
    if (!el.matches('.prose') || el.matches('.cell-text')) return;
    if (this.slash && this.slash.el !== el) this.close();
    if (this.slash) {
      const { options, index, remove } = this.slash;
      if (k === 'ArrowDown' || k === 'ArrowUp') {
        handled();
        this.select(index + (k === 'ArrowDown' ? 1 : -1));
        return;
      }
      if (k === 'Enter' || k === 'Tab') {
        handled();
        this.command(el, options[index][0], remove);
        return;
      }
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(k)) this.close();
    }
    if (k === 'Escape' && this.popup) {
      handled();
      this.close();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const b = this.block(el),
      { start, end, length } = selectionIn(el);
    const i = ed.bs.indexOf(b);
    if (tab && Rich.isList(b)) {
      handled();
      return this.indent(el, e.shiftKey ? -1 : 1);
    }
    if (tab && !e.shiftKey && Rich.kind(b) === 'text' && b.v === '-' && start === 1 && end === 1) {
      handled();
      Rich.replace(b, 0, 1, { v: '' });
      Rich.asBlock(b, 'bullet');
      b.indent = 1;
      ed.draw();
      ed.focus(b.id, 0);
      return ed.commit();
    }
    if (k === 'Enter') {
      handled();
      return this.enter(el, b, e.shiftKey);
    }
    if (start !== end || e.shiftKey) return;
    if ((k === 'Backspace' && start === 0) || (k === 'Delete' && end === length)) {
      handled();
      return this.erase(el, b, k === 'Backspace');
    }
    if (k === 'ArrowUp' && start === 0) {
      if (el.matches('.fold-note')) {
        handled();
        return ed.focus(b.id, b.v.indexOf('\n'));
      }
      if (i) {
        handled();
        ed.focus(ed.bs[i - 1].id, 'end');
      }
    } else if (k === 'ArrowDown' && end === length) {
      if (el.matches('.fold-title') && !b.collapsed) {
        handled();
        return this.enter(el, b, false);
      }
      if (ed.bs[i + 1]) {
        handled();
        ed.focus(ed.bs[i + 1].id, 0);
      }
    }
  }
  clipboard(ev) {
    if (!ev.target.matches('.prose') || !ev.clipboardData) return;
    const el = ev.target,
      b = this.block(el);
    const { start, end } = selectionIn(el);
    if (start === end) return;
    const offset = fieldOffset(el, b);
    const part = Rich.part(b, offset + start, offset + end),
      token = uid();
    ev.preventDefault();
    ev.clipboardData.setData('text/plain', part.v);
    ev.clipboardData.setData(
      'text/html',
      '<span data-gworks-text="' + token + '">' + inlineHTML(part) + '</span>',
    );
    inlineClip = { token, part };
    if (ev.type === 'cut') this.edit(el, { v: '' });
  }
  paste(ev) {
    const el = ev.target;
    if (!el.matches('.prose')) return;
    const text = ev.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n');
    if (!text) return;
    ev.preventDefault();
    const own =
      inlineClip &&
      text === inlineClip.part.v &&
      ev.clipboardData.getData('text/html').includes('data-gworks-text="' + inlineClip.token + '"');
    const b = this.block(el),
      { start, end } = selectionIn(el);
    const value = el.matches('.fold-title') ? text.replace(/\n/g, ' ') : text;
    this.edit(el, own && text === value ? inlineClip.part : Rich.text(value, this.flags(el, b, start, end)));
  }
  bind() {
    const h = this.host;
    h.addEventListener('keydown', (e) => this.key(e), true);
    h.addEventListener('beforeinput', (e) => {
      if (!e.target.matches('.prose') || e.isComposing || this.composing || !e.cancelable) return;
      const fmt = {
        formatBold: 'bold',
        formatItalic: 'italic',
        formatUnderline: 'underline',
        formatStrikeThrough: 'strike',
      }[e.inputType];
      if (fmt) {
        e.preventDefault();
        this.format(e.target, fmt);
      }
      if (e.inputType === 'historyUndo' || e.inputType === 'historyRedo') {
        e.preventDefault();
        const { u, r } = this.ed.h;
        if (e.inputType === 'historyUndo') this.ed.hop(u, r);
        else this.ed.hop(r, u);
      }
    });
    h.addEventListener('compositionstart', (e) => {
      if (!e.target.matches('.prose')) return;
      this.composing = e.target;
      this.close();
    });
    h.addEventListener('compositionend', (e) => {
      const el = e.target;
      if (el !== this.composing) return;
      this.composing = null;
      queueMicrotask(() => {
        if (!el.isConnected || this.composing || document.activeElement !== el) return;
        const b = this.block(el);
        if (this.segment(el, b).v !== el.textContent) this.input(el, e);
        else {
          if (b.marks || el.firstElementChild) this.paint(el, b, selectionIn(el).start);
          this.query(el);
        }
      });
    });
    h.addEventListener('focusout', (e) => {
      if (e.target.matches('.prose')) {
        this.close();
        this.pending = null;
      }
    });
    for (const name of ['copy', 'cut']) h.addEventListener(name, (e) => this.clipboard(e));
    h.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-writing]');
      if (!btn) return;
      const b = this.block(btn);
      if (btn.dataset.writing === 'more') {
        const current = this.ed.ta(this.ed.cur);
        if (!current?.matches('.prose')) {
          this.ed.add('t');
        }
        const el = this.ed.ta(this.ed.cur);
        if (!el) return;
        el.focus();
        this.menu(el);
      } else if (btn.dataset.writing === 'fold') {
        b.collapsed = !b.collapsed;
        this.ed.draw();
        this.ed.commit();
      }
    });
    h.addEventListener('change', (e) => {
      if (!e.target.matches('.note-check')) return;
      const b = this.block(e.target);
      b.checked = e.target.checked;
      e.target.closest('.bk').classList.toggle('checked', b.checked);
      this.ed.commit();
    });
  }
}
document.addEventListener('selectionchange', () => {
  const el = document.activeElement;
  if (!el?.matches('.prose')) return;
  const host = el.closest('[data-ed]');
  editors.get(host?.dataset.ed)?.rich.selection();
});
