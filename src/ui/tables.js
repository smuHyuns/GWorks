'use strict';

const cellAlignment = {
  general: { t: '일반', ic: 'alignGeneral' },
  left: { t: '왼쪽 정렬', ic: 'alignLeft' },
  center: { t: '가운데 정렬', ic: 'alignCenter' },
  right: { t: '오른쪽 정렬', ic: 'alignRight' },
};

function tableToolsHTML(id) {
  const button = (action, label, icon, title = label) =>
    `<button type="button" data-grid="${action}" title="${title}" aria-label="${title}">${ic(icon)}<span>${label}</span></button>`;
  const tools = [
    button('merge', '셀 병합', 'merge'),
    button('split', '분할', 'split', '셀 분할'),
    button('even', '너비 맞춤', 'even', '열 너비 맞춤'),
    button('align', '정렬', 'alignGeneral', '셀 정렬'),
    '<i></i>',
    button('row', '행', 'plus', '아래에 행 추가'),
    button('col', '열', 'plus', '오른쪽에 열 추가'),
    button('size', '100%', 'width', '표 너비 및 행 간격'),
    button('more', '표 옵션', 'dots'),
  ].join('');
  return `<div class="grid-tools" data-keep="grid-tools-${id}" role="toolbar" aria-label="표 편집">${tools}</div>`;
}

function tableHTML(b) {
  const total = b.widths.reduce((a, x) => a + x, 0);
  const cols = b.widths.map((w) => `<col style="width:${(100 * w) / total}%">`).join('');
  const lines = b.rows.map((line, r) => {
    const tag = b.header && !r ? 'th' : 'td';
    const cells = line.map((cell, c) => {
      if (!cell) return '';
      const end = c + (cell.cs || 1);
      const handle =
        end < b.widths.length
          ? `<span class="grid-handle" data-edge="${end - 1}" title="드래그로 열 너비 조절 · 두 번 클릭해 너비 맞춤"></span>`
          : '';
      return `<${tag} data-r="${r}" data-c="${c}" data-align="${TableGrid.alignment(cell)}" rowspan="${cell.rs || 1}" colspan="${cell.cs || 1}"><div class="prose cell-text" contenteditable="plaintext-only" role="textbox" aria-multiline="true" spellcheck="false" aria-label="${r + 1}행 ${c + 1}열">${editableHTML(cell)}</div>${handle}</${tag}>`;
    });
    return `<tr>${cells.join('')}</tr>`;
  });
  const pct = b.widthPct ?? 100;
  return `<div class="grid-wrap${b.compact ? ' compact' : ''}" style="width:${pct}%">
    <div class="grid-scroll"><table aria-label="본문 표" style="--columns:${b.widths.length}"><colgroup>${cols}</colgroup><tbody>${lines.join('')}</tbody></table></div>
    <span class="grid-edge" title="표 너비 조절 · 두 번 클릭하면 본문 너비로 복원" aria-hidden="true"></span>
  </div>`;
}

class TableEditor {
  constructor(ed) {
    this.ed = ed;
    this.tools = $('.phd .grid-tools', ed.host.closest('#panel'));
    this.alignButton = $('[data-grid=align]', this.tools);
    this.alignButton.setAttribute('aria-haspopup', 'menu');
    this.bind();
  }
  reset() {
    this.cancel?.();
    this.state = null;
  }
  get multi() {
    return this.state?.area.cells.length > 1;
  }
  pos(el) {
    const { r, c } = el.closest('[data-r]').dataset;
    return { r: +r, c: +c };
  }
  block(root) {
    return this.ed.bs.find((b) => b.id === root.closest('[data-b]').dataset.b);
  }
  cell(el) {
    const { r, c } = this.pos(el);
    return this.block(el).rows[r][c];
  }
  slot(root, { r, c }) {
    return root.querySelector('[data-r="' + r + '"][data-c="' + c + '"]');
  }
  focus(root, pos, at = 0) {
    const field = this.slot(root, pos)?.querySelector('.cell-text');
    if (!field) return;
    if (document.activeElement === field) this.select(root, pos);
    else field.focus();
    placeText(field, at === 'end' ? field.textContent.length : at);
    field.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  select(root, anchor, edge = anchor) {
    const b = this.block(root);
    const area = TableGrid.range(b, anchor, edge);
    if (this.state?.root !== root) this.state?.root.classList.remove('grid-active');
    root.classList.add('grid-active');
    this.state = { root, b, anchor, edge, area };
    this.updateAlignment();
    this.updateWidthLabel(b.widthPct ?? 100);
    if (this.multi) {
      for (const td of $$('[data-r]', root)) {
        const { r, c } = this.pos(td);
        td.classList.toggle('cell-on', r >= area.r && r <= area.bottom && c >= area.c && c <= area.right);
      }
    } else {
      for (const td of $$('.cell-on', root)) td.classList.remove('cell-on');
      this.slot(root, area.cells[0]).classList.add('cell-on');
    }
    $('[data-grid=row]', this.tools).disabled = b.rows.length >= TableGrid.maxRows;
    $('[data-grid=col]', this.tools).disabled = b.widths.length >= TableGrid.maxCols;
    root.classList.toggle('cell-range', this.multi);
    $('[data-grid=merge]', this.tools).disabled = !this.multi;
    $('[data-grid=split]', this.tools).disabled = !area.cells.some((p) => p.cell.rs > 1 || p.cell.cs > 1);
    const even = $('[data-grid=even]', this.tools);
    even.disabled = b.widths.length === 1;
    even.title = area.c === area.right ? '모든 열 너비를 같게' : '선택한 열 너비를 같게';
    if (this.multi) {
      this.ed.rich.close();
      getSelection().removeAllRanges();
    }
  }
  updateAlignment() {
    const { cells } = this.state.area;
    const first = TableGrid.alignment(cells[0].cell);
    const current = cells.every(({ cell }) => TableGrid.alignment(cell) === first) ? first : 'mixed';
    const btn = this.alignButton;
    if (btn.dataset.align === current) return;
    btn.dataset.align = current;
    const item = cellAlignment[current];
    $('svg', btn).outerHTML = ic(item?.ic ?? 'alignGeneral');
    btn.title = '셀 정렬 · ' + (item?.t ?? '혼합');
    btn.setAttribute('aria-label', btn.title);
  }
  alignmentMenu(at) {
    const { root, anchor, edge, area } = this.state;
    const field = $('.cell-text', this.slot(root, anchor));
    const { start, end } = selectionIn(field);
    const current = this.alignButton.dataset.align;
    menu(
      this.alignButton,
      [
        { h: current === 'mixed' ? '셀 정렬 · 혼합' : '셀 정렬' },
        ...TableGrid.alignments.map((value) => ({
          ...cellAlignment[value],
          on: current === value,
          fn: () => {
            if (!root.isConnected) return;
            const changed = TableGrid.align(area, value);
            if (changed) for (const td of $$('.cell-on', root)) td.dataset.align = value;
            field.focus({ preventScroll: true });
            if (area.cells.length > 1) this.select(root, anchor, edge);
            else placeText(field, start, end);
            if (changed) this.ed.commit();
          },
        })),
      ],
      at,
    );
  }
  refresh(pos, edge = pos) {
    const { root, b } = this.state,
      scroll = $('.grid-scroll', root).scrollLeft;
    const node = root.closest('.bk');
    this.ed.rich.reset();
    root.outerHTML = tableHTML(b);
    const next = $('.grid-wrap', node);
    $('.grid-scroll', next).scrollLeft = scroll;
    this.focus(next, pos);
    if (pos !== edge) this.select(next, pos, edge);
    this.ed.commit();
  }
  change(axis, index, delta, column) {
    const { b, area } = this.state;
    if (!TableGrid.change(b, axis, index, delta)) return;
    const r = Math.min(axis === 'row' ? index : area.r, b.rows.length - 1);
    const c = Math.min(axis === 'col' ? index : (column ?? area.c), b.widths.length - 1);
    this.refresh(TableGrid.range(b, { r, c }).cells[0]);
  }
  action(action, btn, at) {
    const { root, b, area, anchor, edge } = this.state;
    const pos = { r: area.r, c: area.c };
    if (action === 'align') return this.alignmentMenu(at);
    if (action === 'merge') {
      TableGrid.merge(b, area);
      this.refresh(pos);
    } else if (action === 'split') {
      TableGrid.split(b, area);
      this.refresh(pos, { r: area.bottom, c: area.right });
    } else if (action === 'even') {
      if (area.c === area.right) TableGrid.distribute(b);
      else TableGrid.distribute(b, area.c, area.right);
      this.refresh(anchor, edge);
    } else if (action === 'row' || action === 'col') {
      this.change(action, action === 'row' ? area.bottom + 1 : area.right + 1, 1);
    } else if (action === 'size') {
      menu(btn, [
        { h: '표 너비' },
        ...[33, 50, 75, 100].map((pct) => ({
          t: pct === 100 ? '100% · 본문 너비' : pct + '%',
          on: (b.widthPct ?? 100) === pct,
          fn: () => {
            this.focus(root, anchor, 'end');
            if (area.cells.length > 1) this.select(root, anchor, edge);
            this.setWidth(pct);
          },
        })),
        { sep: 1 },
        {
          t: '행 간격 좁게',
          on: !!b.compact,
          fn: () => {
            b.compact = !b.compact;
            this.refresh(anchor, edge);
          },
        },
      ]);
    } else if (action === 'more') {
      const edit = (t, axis, index, d = 1) => ({
        t,
        off:
          d < 0
            ? (axis === 'row' ? b.rows.length : b.widths.length) === 1
            : axis === 'row'
              ? b.rows.length >= TableGrid.maxRows
              : b.widths.length >= TableGrid.maxCols,
        fn: () => this.change(axis, index, d),
      });
      menu(
        btn,
        [
          {
            t: '셀 정렬',
            ic: cellAlignment[this.alignButton.dataset.align]?.ic ?? 'alignGeneral',
            fn: () => this.alignmentMenu(at),
          },
          { t: '셀 병합', ic: 'merge', off: !this.multi, fn: () => this.action('merge') },
          {
            t: '셀 분할',
            ic: 'split',
            off: $('[data-grid=split]', this.tools).disabled,
            fn: () => this.action('split'),
          },
          {
            t: '모든 열 너비 맞춤',
            ic: 'even',
            fn: () => {
              TableGrid.distribute(b);
              this.refresh(anchor, edge);
            },
          },
          {
            t: '첫 행을 머리글로',
            on: b.header,
            fn: () => {
              b.header = !b.header;
              this.refresh(anchor, edge);
            },
          },
          { sep: 1 },
          edit('위에 행 삽입', 'row', area.r),
          edit('아래에 행 삽입', 'row', area.bottom + 1),
          edit('왼쪽에 열 삽입', 'col', area.c),
          edit('오른쪽에 열 삽입', 'col', area.right + 1),
          { sep: 1 },
          edit('현재 행 삭제', 'row', anchor.r, -1),
          edit('현재 열 삭제', 'col', anchor.c, -1),
          { t: '표 삭제', ic: 'trash', danger: 1, fn: () => this.ed.del(b.id) },
        ],
        at,
      );
    }
  }
  // Keep a normal text selection inside one cell. Crossing a cell boundary
  // changes the gesture into a rectangular selection.
  pointer(e, root) {
    if (e.button !== 0 || e.isPrimary === false) return;
    if (e.target.closest('.grid-edge')) {
      e.preventDefault();
      if (this.state?.root !== root || !root.contains(document.activeElement)) this.focus(root, { r: 0, c: 0 });
      return this.resizeTable(e, root);
    }
    const td = e.target.closest('[data-r]');
    if (!td) return;
    const spot = this.pos(td),
      field = $('.cell-text', td);
    const handle = e.target.closest('.grid-handle');
    if (handle) {
      e.preventDefault();
      if (!root.contains(document.activeElement)) this.focus(root, spot);
      return this.resize(e, root, +handle.dataset.edge);
    }
    if (e.shiftKey && this.state?.root === root && root.contains(document.activeElement)) {
      e.preventDefault();
      this.select(root, this.state.anchor, spot);
      return;
    }
    if (!e.target.closest('.cell-text')) {
      e.preventDefault();
      this.focus(root, spot, 'end');
    } else this.select(root, spot);
    if (e.pointerType === 'touch') return;
    let last = td;
    this.track(
      e,
      (m) => {
        const hit = document.elementFromPoint(m.clientX, m.clientY)?.closest('[data-r]');
        if (!hit || hit === last || !root.contains(hit)) return;
        m.preventDefault();
        last = hit;
        if (document.activeElement !== field) field.focus({ preventScroll: true });
        this.select(root, spot, this.pos(hit));
      },
      () => {
        if (this.multi) getSelection().removeAllRanges();
      },
    );
  }
  track(e, move, end) {
    this.cancel?.();
    const control = new AbortController(),
      opt = { capture: true, signal: control.signal };
    const stop = () => {
      control.abort();
      this.cancel = null;
    };
    this.cancel = stop;
    document.addEventListener(
      'pointermove',
      (m) => {
        if (m.pointerId === e.pointerId) move(m);
      },
      opt,
    );
    const done = (m) => {
      if (m.pointerId !== undefined && m.pointerId !== e.pointerId) return;
      stop();
      end(m.type !== 'pointerup');
    };
    document.addEventListener('pointerup', done, opt);
    document.addEventListener('pointercancel', done, opt);
    // A drag may focus a different cell. Only leaving the window cancels it.
    window.addEventListener('blur', done, { signal: control.signal });
  }
  updateWidthLabel(pct) {
    $('[data-grid=size] span', this.tools).textContent = pct + '%';
  }
  setWidth(pct, preview = false) {
    const { root, b } = this.state;
    root.style.width = pct + '%';
    this.updateWidthLabel(pct);
    if (preview || (b.widthPct ?? 100) === pct) return;
    if (pct === 100) delete b.widthPct;
    else b.widthPct = pct;
    this.ed.commit();
  }
  resizeTable(e, root) {
    const original = this.state.b.widthPct ?? 100;
    const { left, width } = root.parentElement.getBoundingClientRect();
    const minimum = Math.min(width * 0.33, 132);
    const start = root.getBoundingClientRect().right;
    let pct = original;
    root.classList.add('resizing');
    if (e.isTrusted) e.target.setPointerCapture(e.pointerId);
    this.track(
      e,
      (m) => {
        m.preventDefault();
        const pixels = Math.max(minimum, Math.min(width, start - left + m.clientX - e.clientX));
        pct = Math.min(100, Math.ceil((100 * pixels) / width));
        this.setWidth(pct, true);
      },
      (cancel) => {
        root.classList.remove('resizing');
        if (this.state?.root !== root || !root.isConnected) return;
        this.setWidth(cancel ? original : pct);
      },
    );
  }
  resize(e, root, left) {
    const b = this.block(root),
      widths = b.widths.slice(),
      cols = $$('col', root);
    const table = $('table', root),
      pixels = table.getBoundingClientRect().width;
    const total = widths.reduce((a, x) => a + x, 0);
    let next = widths;
    const paint = (values) => cols.forEach((el, i) => (el.style.width = (100 * values[i]) / total + '%'));
    root.classList.add('resizing');
    if (e.target.hasPointerCapture?.(e.pointerId) === false && e.isTrusted)
      e.target.setPointerCapture(e.pointerId);
    this.track(
      e,
      (m) => {
        m.preventDefault();
        next = TableGrid.resize(widths, left, m.clientX - e.clientX, pixels);
        paint(next);
      },
      (cancel) => {
        root.classList.remove('resizing');
        if (cancel || !root.isConnected) return paint(widths);
        if (next !== widths) {
          b.widths = next;
          this.ed.commit();
        }
      },
    );
  }
  clear() {
    const { area } = this.state;
    for (const { cell } of area.cells) {
      cell.v = '';
      delete cell.marks;
      delete cell.pieces;
    }
    this.refresh(area.cells[0]);
  }
  key(e) {
    if (e.isComposing || e.keyCode === 229 || this.ed.rich.composing) return;
    const ed = this.ed,
      { anchor, root, b, area, edge } = this.state;
    const stop = () => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const type = styleKey(e);
    if (this.multi && type) {
      stop();
      const cells = area.cells.map((p) => p.cell).filter((s) => s.v);
      const enable = !cells.every((s) => Rich.active(s, 0, s.v.length).has(type));
      cells.forEach((s) => Rich.format(s, type, 0, s.v.length, enable));
      return this.refresh(anchor, edge);
    }
    if (e.key === 'Escape') {
      stop();
      if (this.multi || ed.rich.popup) {
        ed.rich.close();
        return this.focus(root, anchor, 'end');
      }
      return ed.range.pick(ed.bs.indexOf(b));
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      stop();
      ed.cur = b.id;
      ed.lastTa = null;
      return ed.add('t');
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Tab') {
      stop();
      const slots = TableGrid.entries(b),
        idx = slots.findIndex((p) => p.r === anchor.r && p.c === anchor.c);
      const next = slots[idx + (e.shiftKey ? -1 : 1)];
      if (next) return this.focus(root, next, 'end');
      if (!e.shiftKey && b.rows.length < TableGrid.maxRows) return this.change('row', b.rows.length, 1, 0);
      const other = ed.bs[ed.bs.indexOf(b) + (e.shiftKey ? -1 : 1)];
      if (other) ed.focus(other.id, e.shiftKey ? 'end' : 0);
      return;
    }
    if (this.multi && (e.key === 'Backspace' || e.key === 'Delete')) {
      stop();
      return this.clear();
    }
    if (this.multi && (e.key.length === 1 || e.key === 'Enter')) this.focus(root, anchor, 'end');
    if (e.key === 'Enter') {
      stop();
      return ed.rich.edit(document.activeElement, { v: '\n' });
    }
    if (e.key === 'Backspace' || e.key === 'Delete' || e.key.startsWith('Arrow')) e.stopImmediatePropagation();
  }
  clipboard(e) {
    if (!this.multi || !e.clipboardData) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    e.clipboardData.setData('text/plain', TableGrid.text(this.state.b, this.state.area));
    if (e.type === 'cut') this.clear();
  }
  paste(e) {
    const data = e.clipboardData;
    if (!data) return;
    const text = data.getData('text/plain').replace(/\r\n?/g, '\n');
    if (!text) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const { b, area, root, anchor } = this.state;
    if (!text.includes('\t') && !(this.multi && text.includes('\n'))) {
      if (this.multi) this.focus(root, anchor, 'end');
      return this.ed.rich.paste(e);
    }
    const lines = text
      .replace(/\n$/, '')
      .split('\n')
      .map((line) => line.split('\t'));
    const height = area.r + lines.length,
      width = area.c + lines.reduce((n, row) => Math.max(n, row.length), 0);
    if (height > TableGrid.maxRows || width > TableGrid.maxCols)
      return toast('표는 최대 500행, 50열까지 지원합니다.');
    if (
      lines.some((line, y) =>
        line.some((v, x) => {
          const cell = b.rows[y + area.r]?.[x + area.c];
          return cell === null || cell?.rs > 1 || cell?.cs > 1;
        }),
      )
    )
      return toast('병합된 셀을 분할한 뒤 붙여넣어 주세요.');
    while (b.widths.length < width) b.widths.push(1);
    while (b.rows.length < height) b.rows.push([]);
    for (const row of b.rows) while (row.length < b.widths.length) row.push({ t: 't', v: '' });
    lines.forEach((line, y) =>
      line.forEach((v, x) => {
        const cell = b.rows[y + area.r][x + area.c];
        cell.v = v;
        delete cell.marks;
      }),
    );
    this.refresh({ r: area.r, c: area.c }, { r: height - 1, c: width - 1 });
  }
  bind() {
    const host = this.ed.host;
    const on = (name, fn) =>
      host.addEventListener(
        name,
        (e) => {
          const root = e.target.closest('.grid-wrap');
          if (root) fn(e, root);
        },
        true,
      );
    on('pointerdown', (e, root) => this.pointer(e, root));
    // The panel has one persistent toolbar, independent of table redraws.
    this.tools.onmousedown = (e) => e.preventDefault();
    this.tools.onclick = (e) => {
      const btn = e.target.closest('[data-grid]');
      if (btn && this.state?.root.isConnected) this.action(btn.dataset.grid, btn);
    };
    on('mousedown', (e) => {
      if (e.target.closest('.grid-handle,.grid-edge')) e.preventDefault();
    });
    on('focusin', (e, root) => {
      if (e.target.matches('.cell-text')) this.select(root, this.pos(e.target));
    });
    on('dblclick', (e, root) => {
      if (e.target.closest('.grid-edge')) return this.setWidth(100);
      const handle = e.target.closest('.grid-handle');
      if (!handle) return;
      const i = +handle.dataset.edge;
      TableGrid.distribute(this.block(root), i, i + 1);
      this.refresh(this.state.anchor);
    });
    on('contextmenu', (e, root) => {
      const td = e.target.closest('[data-r]');
      if (!td || (!this.multi && !getSelection().isCollapsed)) return;
      e.preventDefault();
      e.stopPropagation();
      if (!td.classList.contains('cell-on') || this.state?.root !== root) this.focus(root, this.pos(td));
      this.action('more', $('[data-grid=more]', this.tools), [e.clientX, e.clientY]);
    });
    on('keydown', (e) => {
      if (e.target.matches('.cell-text')) this.key(e);
    });
    for (const type of ['copy', 'cut']) on(type, (e) => this.clipboard(e));
    on('paste', (e) => this.paste(e));
  }
}
