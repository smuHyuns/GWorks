'use strict';

// A cell occupies its top-left slot. Null slots are covered by exactly one span.
const TableGrid = ((rich) => {
  const maxRows = 500,
    maxCols = 50;
  const blank = () => ({ t: 't', v: '' });
  const alignments = ['general', 'left', 'center', 'right'];
  const alignment = (cell) => (alignments.includes(cell?.align) ? cell.align : 'general');
  function align(rect, value) {
    if (!alignments.includes(value)) return false;
    let changed = false;
    for (const { cell } of rect.cells) {
      if (alignment(cell) === value && !cell.splitAlign) continue;
      if (value === 'general') delete cell.align;
      else cell.align = value;
      // A deliberate change to a merged cell applies to all its constituent cells.
      delete cell.splitAlign;
      changed = true;
    }
    return changed;
  }
  function create(rows = 3, cols = 3) {
    return {
      header: true,
      widths: Array(cols).fill(1),
      rows: Array.from({ length: rows }, () => Array.from({ length: cols }, blank)),
    };
  }
  function valid(b) {
    if (!Array.isArray(b.rows) || !Array.isArray(b.widths) || typeof b.header !== 'boolean') return false;
    if (b.widthPct !== undefined && (!Number.isFinite(b.widthPct) || b.widthPct < 1 || b.widthPct > 100))
      return false;
    if (b.compact !== undefined && typeof b.compact !== 'boolean') return false;
    const n = b.rows.length,
      m = b.widths.length;
    if (!n || !m || n > maxRows || m > maxCols || b.widths.some((w) => !Number.isFinite(w) || w <= 0 || w > 1e6))
      return false;
    if (b.rows.some((row) => !Array.isArray(row) || row.length !== m)) return false;
    const used = new Uint8Array(n * m);
    for (let r = 0; r < n; r++)
      for (let c = 0; c < m; c++) {
        const cell = b.rows[r][c];
        if (used[r * m + c]) {
          if (cell !== null) return false;
          continue;
        }
        if (cell?.t !== 't' || typeof cell.v !== 'string' || cell.style != null) return false;
        const { rs = 1, cs = 1, pieces, splitAlign } = cell;
        if (!Number.isInteger(rs) || !Number.isInteger(cs) || rs < 1 || cs < 1 || r + rs > n || c + cs > m)
          return false;
        if (cell.align !== undefined && !alignments.includes(cell.align)) return false;
        if (
          splitAlign !== undefined &&
          (!Array.isArray(splitAlign) ||
            splitAlign.length !== rs * cs ||
            splitAlign.some((value) => !alignments.includes(value)))
        )
          return false;
        if (
          pieces !== undefined &&
          (!Array.isArray(pieces) ||
            pieces.length > rs * cs ||
            pieces.some(
              (p) =>
                !Array.isArray(p) ||
                p.length !== 4 ||
                !p.every(Number.isInteger) ||
                p[0] < 0 ||
                p[0] >= rs ||
                p[1] < 0 ||
                p[1] >= cs ||
                p[2] < 0 ||
                p[2] > p[3] ||
                p[3] > cell.v.length,
            ))
        )
          return false;
        for (let y = r; y < r + rs; y++)
          for (let x = c; x < c + cs; x++) {
            if (used[y * m + x]) return false;
            used[y * m + x] = 1;
          }
      }
    return true;
  }
  function entries(b) {
    const out = [];
    b.rows.forEach((row, r) =>
      row.forEach((cell, c) => {
        if (cell) out.push({ r, c, bottom: r + (cell.rs || 1) - 1, right: c + (cell.cs || 1) - 1, cell });
      }),
    );
    return out;
  }
  const intersects = (a, b) => a.r <= b.bottom && b.r <= a.bottom && a.c <= b.right && b.c <= a.right;
  // Expand the selection until no merged cell is only partially selected.
  function range(b, a, z = a) {
    const rect = {
      r: Math.min(a.r, z.r),
      c: Math.min(a.c, z.c),
      bottom: Math.max(a.r, z.r),
      right: Math.max(a.c, z.c),
    };
    if (a.r === z.r && a.c === z.c && b.rows[a.r][a.c]) {
      const cell = b.rows[a.r][a.c];
      rect.bottom += (cell.rs || 1) - 1;
      rect.right += (cell.cs || 1) - 1;
      return { ...rect, cells: [{ ...rect, cell }] };
    }
    const cells = entries(b);
    let changed;
    do {
      changed = false;
      for (const p of cells) {
        if (!intersects(rect, p)) continue;
        if (p.r < rect.r || p.c < rect.c || p.bottom > rect.bottom || p.right > rect.right) {
          rect.r = Math.min(rect.r, p.r);
          rect.c = Math.min(rect.c, p.c);
          rect.bottom = Math.max(rect.bottom, p.bottom);
          rect.right = Math.max(rect.right, p.right);
          changed = true;
        }
      }
    } while (changed);
    return { ...rect, cells: cells.filter((p) => intersects(p, rect)) };
  }
  function merge(b, rect) {
    if (rect.cells.length < 2) return;
    const { r, c, bottom, right } = rect,
      head = blank();
    head.rs = bottom - r + 1;
    head.cs = right - c + 1;
    // The top-left cell sets the merged alignment. Preserve mixed layouts on split,
    // including empty cells which have no entries in the text offsets below.
    const layout = [];
    const parts = [];
    for (const p of rect.cells) {
      for (let y = p.r; y <= p.bottom; y++)
        for (let x = p.c; x <= p.right; x++) {
          const i = (y - p.r) * (p.cell.cs || 1) + x - p.c;
          layout[(y - r) * head.cs + x - c] = p.cell.splitAlign?.[i] ?? alignment(p.cell);
        }
      b.rows[p.r][p.c] = null;
      if (!p.cell.v) continue;
      if (head.v) head.v += '\n';
      const start = head.v.length;
      rich.replace(head, start, start, p.cell);
      const pieces = p.cell.pieces || [[0, 0, 0, p.cell.v.length]];
      for (const [y, x, from, to] of pieces) parts.push([p.r - r + y, p.c - c + x, start + from, start + to]);
    }
    head.pieces = parts;
    if (layout[0] !== 'general') head.align = layout[0];
    if (layout.some((value) => value !== layout[0])) head.splitAlign = layout;
    b.rows[r][c] = head;
  }
  // Preserve original text and marks on split until the merged text itself is edited.
  function split(b, rect) {
    for (const { r, c, bottom, right, cell } of rect.cells) {
      if (r === bottom && c === right) continue;
      for (let y = r; y <= bottom; y++)
        for (let x = c; x <= right; x++) {
          const value = cell.splitAlign?.[(y - r) * (cell.cs || 1) + x - c] ?? alignment(cell);
          b.rows[y][x] = blank();
          if (value !== 'general') b.rows[y][x].align = value;
        }
      for (const [y, x, from, to] of cell.pieces || [[0, 0, 0, cell.v.length]])
        Object.assign(b.rows[r + y][c + x], rich.part(cell, from, to));
    }
  }
  // Insert before index or remove index. Rebuild coverage so a deleted anchor
  // transfers its contents to the surviving portion of the merged cell.
  function change(b, axis, index, delta) {
    const row = axis === 'row',
      size = row ? b.rows.length : b.widths.length;
    if (
      ![1, -1].includes(delta) ||
      index < 0 ||
      index > size ||
      (delta < 0 && (index === size || size === 1)) ||
      (delta > 0 && size >= (row ? maxRows : maxCols))
    )
      return false;
    const slots = entries(b);
    if (!row) {
      if (delta > 0) b.widths.splice(index, 0, b.widths.reduce((a, x) => a + x, 0) / size);
      else b.widths.splice(index, 1);
    }
    const rows = Array.from({ length: b.rows.length + (row ? delta : 0) }, () => Array(b.widths.length));
    for (const p of slots) {
      const start = row ? 'r' : 'c',
        end = row ? 'bottom' : 'right',
        cell = p.cell;
      if (delta < 0 && p[start] === index && p[end] === index) continue;
      if (index < p[start] || (index === p[start] && delta > 0)) {
        p[start] += delta;
        p[end] += delta;
      } else if (index <= p[end]) {
        p[end] += delta;
        delete cell.pieces;
        delete cell.splitAlign;
        cell.rs = p.bottom - p.r + 1;
        cell.cs = p.right - p.c + 1;
      }
      for (let y = p.r; y <= p.bottom; y++) for (let x = p.c; x <= p.right; x++) rows[y][x] = null;
      rows[p.r][p.c] = cell;
    }
    b.rows = rows.map((line) => Array.from(line, (cell) => (cell === undefined ? blank() : cell)));
    return true;
  }
  function distribute(b, from = 0, to = b.widths.length - 1) {
    const mean = b.widths.slice(from, to + 1).reduce((a, x) => a + x, 0) / (to - from + 1);
    b.widths.fill(mean, from, to + 1);
  }
  function resize(widths, left, dx, pixels) {
    const next = widths.slice(),
      unit = pixels / widths.reduce((a, x) => a + x, 0);
    const pair = widths[left] + widths[left + 1],
      minPixels = Math.min(64, Math.max(30, (pixels / widths.length) * 0.6)),
      min = Math.min(minPixels / unit, pair / 2);
    next[left] = Math.max(min, Math.min(widths[left] + dx / unit, pair - min));
    next[left + 1] = pair - next[left];
    return next;
  }
  function text(b, rect) {
    return b.rows
      .slice(rect?.r || 0, rect ? rect.bottom + 1 : undefined)
      .map((row) =>
        row
          .slice(rect?.c || 0, rect ? rect.right + 1 : undefined)
          .map((cell) => cell?.v.replace(/[\n\t]/g, ' ') || '')
          .join('\t'),
      )
      .join('\n');
  }
  function markdown(b, escape) {
    // Pipe tables can only express one alignment per column.
    const columns = b.rows[0].map(alignment);
    const needsHTML = b.rows.some((row) => row.some((cell, c) => !cell || alignment(cell) !== columns[c]));
    if (needsHTML || !b.header) {
      const tags = { bold: 'strong', italic: 'em', code: 'code', strike: 's', underline: 'u', highlight: 'mark' };
      const html = (s, types) =>
        types.reduce((v, t) => `<${tags[t]}>${v}</${tags[t]}>`, escape(s).replace(/\n/g, '<br>'));
      const rows = b.rows.map((line, r) => {
        const tag = !r && b.header ? 'th' : 'td';
        const cells = line.map((cell) => {
          if (!cell) return '';
          const rs = cell.rs > 1 ? ` rowspan="${cell.rs}"` : '';
          const cs = cell.cs > 1 ? ` colspan="${cell.cs}"` : '';
          const attr = alignment(cell) === 'general' ? '' : ` align="${alignment(cell)}"`;
          return `<${tag}${rs}${cs}${attr}>${rich.runs(cell, html)}</${tag}>`;
        });
        return `<tr>${cells.join('')}</tr>`;
      });
      return '<table>\n' + rows.join('\n') + '\n</table>';
    }
    const lines = b.rows.map(
      (row) =>
        '| ' +
        row.map((cell) => rich.markdown(cell).replace(/\|/g, '\\|').replace(/\n/g, '<br>')).join(' | ') +
        ' |',
    );
    const markers = { general: '---', left: ':---', center: ':---:', right: '---:' };
    lines.splice(1, 0, '| ' + columns.map((a) => markers[a]).join(' | ') + ' |');
    return lines.join('\n');
  }
  return {
    create,
    valid,
    alignments,
    alignment,
    align,
    entries,
    range,
    merge,
    split,
    change,
    resize,
    distribute,
    text,
    markdown,
    maxRows,
    maxCols,
  };
})(typeof module === 'undefined' ? Rich : require('./format.js'));
if (typeof module !== 'undefined') module.exports = TableGrid;
