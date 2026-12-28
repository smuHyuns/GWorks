'use strict';

// Plain text stays in v. Marks use the same UTF-16 offsets as a browser selection.
// Neither clipboard HTML nor DOM fragments are persisted.
const Rich = (() => {
  const types = ['bold', 'italic', 'underline', 'strike', 'code', 'highlight'];
  const styles = ['callout', 'quote', 'check', 'bullet', 'number', 'toggle', 'divider'];
  const names = {
    text: '글',
    h1: '제목 1',
    h2: '제목 2',
    h3: '제목 3',
    callout: '콜아웃',
    quote: '인용',
    check: '체크리스트',
    bullet: '글머리 기호',
    number: '번호 목록',
    toggle: '토글',
    divider: '구분선',
    code: '코드',
    table: '표',
    img: '이미지',
    file: '파일',
    date: '날짜',
  };
  const kind = (b) =>
    b.t === 'h'
      ? 'h' + ([1, 2, 3].includes(b.level) ? b.level : 3)
      : b.t !== 't'
        ? b.t
        : styles.includes(b.style)
          ? b.style
          : 'text';
  const editable = (b) => b && (b.t === 't' || b.t === 'h') && kind(b) !== 'divider';
  const listStyles = ['bullet', 'number', 'check'];
  const isList = (b) => b?.t === 't' && listStyles.includes(b.style);
  const maxDepth = 8;
  const depth = (b) => (isList(b) && Number.isInteger(b.indent) ? Math.max(0, Math.min(maxDepth, b.indent)) : 0);

  // Blocks stay in document order. An item's children are the deeper rows that follow it.
  function shiftList(blocks, first, last, delta) {
    if (!isList(blocks[first]) || !isList(blocks[last]) || first > last) return false;
    const level = depth(blocks[last]);
    while (depth(blocks[last + 1]) > level) last++;
    for (let i = first; i <= last; i++) {
      const next = depth(blocks[i]) + delta;
      if (!isList(blocks[i]) || next < 0 || next > maxDepth) return false;
    }
    for (let i = first; i <= last; i++) {
      const next = depth(blocks[i]) + delta;
      if (next) blocks[i].indent = next;
      else delete blocks[i].indent;
    }
    return true;
  }

  function numbering() {
    const counts = [];
    return (b) => {
      const level = depth(b);
      counts.length = level + 1;
      counts[level] = kind(b) === 'number' ? (counts[level] || 0) + 1 : 0;
      return counts[level];
    };
  }

  function normalize(list, len) {
    const out = [];
    if (!list.length) return out;
    for (const type of types) {
      const group = list
        .filter(
          (m) =>
            m?.type === type &&
            Number.isInteger(m.from) &&
            Number.isInteger(m.to) &&
            m.from >= 0 &&
            m.from < m.to &&
            m.to <= len,
        )
        .sort((a, b) => a.from - b.from);
      for (const { from, to } of group) {
        const prev = out.at(-1);
        if (prev?.type === type && from <= prev.to) prev.to = Math.max(prev.to, to);
        else out.push({ type, from, to });
      }
    }
    return out;
  }
  function marks(b) {
    return Array.isArray(b.marks) ? b.marks.filter((m) => m && types.includes(m.type)) : [];
  }
  function setMarks(b, list) {
    const sorted = normalize(list, b.v.length);
    if (sorted.length) b.marks = sorted;
    else delete b.marks;
    return b;
  }
  function active(b, from, to = from) {
    return new Set(
      marks(b)
        .filter((m) => m.from <= from && to <= m.to && (to > from || from > m.from || from === 0))
        .map((m) => m.type),
    );
  }
  function format(b, type, from, to, enable = !active(b, from, to).has(type)) {
    if (from >= to || !editable(b)) return;
    const out = [];
    for (const m of marks(b)) {
      if ((type !== 'clear' && type !== m.type) || m.to <= from || m.from >= to) out.push(m);
      else {
        if (m.from < from) out.push({ ...m, to: from });
        if (m.to > to) out.push({ ...m, from: to });
      }
    }
    if (enable && types.includes(type)) out.push({ type, from, to });
    setMarks(b, out);
  }
  function part(b, start, end = b.v.length) {
    const v = b.v.slice(start, end);
    const list = marks(b)
      .filter((m) => m.to > start && m.from < end)
      .map((m) => ({
        type: m.type,
        from: Math.max(0, m.from - start),
        to: Math.min(v.length, m.to - start),
      }));
    return setMarks({ v }, list);
  }
  function replace(b, from, to, fragment) {
    if (b.pieces && b.v.slice(from, to) !== fragment.v) delete b.pieces;
    if (!marks(b).length && !marks(fragment).length) {
      b.v = b.v.slice(0, from) + fragment.v + b.v.slice(to);
      delete b.marks;
      return b;
    }
    const left = part(b, 0, from);
    const right = part(b, to);
    b.v = left.v + fragment.v + right.v;
    const shift = (a, n) => marks(a).map((m) => ({ type: m.type, from: m.from + n, to: m.to + n }));
    return setMarks(b, [...marks(left), ...shift(fragment, from), ...shift(right, from + fragment.v.length)]);
  }
  function text(v, enabled = []) {
    return setMarks(
      { v },
      Array.from(enabled, (type) => ({ type, from: 0, to: v.length })),
    );
  }
  // Anchor the diff at the cursor to distinguish equal characters on opposite sides of a mark.
  function change(before, after, caret) {
    let a = 0,
      oldEnd = before.length,
      end = after.length;
    while (end > caret && oldEnd && before[oldEnd - 1] === after[end - 1]) {
      oldEnd--;
      end--;
    }
    while (a < oldEnd && a < end && before[a] === after[a]) a++;
    return { from: a, to: oldEnd, v: after.slice(a, end) };
  }
  function runs(b, fn) {
    if (!marks(b).length) return fn(b.v, []);
    const events = [];
    for (const m of normalize(marks(b), b.v.length)) {
      events.push([m.from, m.type, true], [m.to, m.type, false]);
    }
    events.sort((a, b) => a[0] - b[0]);
    let prev = 0,
      out = '';
    const on = new Set();
    for (const [at, type, start] of events) {
      if (prev < at) out += fn(b.v.slice(prev, at), [...on]);
      if (start) on.add(type);
      else on.delete(type);
      prev = at;
    }
    return out + fn(b.v.slice(prev), []);
  }
  function asBlock(b, style) {
    if (!listStyles.includes(style)) delete b.indent;
    if (kind(b) === 'toggle' && style !== 'toggle' && b.v.endsWith('\n'))
      replace(b, b.v.length - 1, b.v.length, { v: '' });
    if (style === 'toggle' && !b.v.includes('\n')) b.v += '\n';
    delete b.style;
    delete b.level;
    delete b.checked;
    delete b.collapsed;
    b.t = 't';
    if (/^h[123]$/.test(style)) {
      b.t = 'h';
      b.level = +style[1];
    }
    if (styles.includes(style)) b.style = style;
    if (style === 'divider') {
      b.v = '---';
      delete b.marks;
    }
    if (style === 'check') b.checked = false;
    return b;
  }
  const shortcuts = new Map([
    ['#', 'h1'],
    ['##', 'h2'],
    ['###', 'h3'],
    ['-', 'bullet'],
    ['*', 'bullet'],
    ['1.', 'number'],
    ['[]', 'check'],
    ['[ ]', 'check'],
    ['[x]', 'check'],
    ['>', 'quote'],
    ['---', 'divider'],
    ['```', 'code'],
  ]);
  const delimiters = [
    ['**', 'bold'],
    ['==', 'highlight'],
    ['~~', 'strike'],
    ['`', 'code'],
  ];
  function inline(b, caret) {
    for (const [token, type] of delimiters) {
      const end = caret - token.length;
      if (end <= token.length || b.v.slice(end, caret) !== token) continue;
      const start = b.v.lastIndexOf(token, end - token.length - 1);
      if (start < 0 || b.v[start - 1] === '\\' || b.v[start - 1] === token[0]) continue;
      const value = part(b, start + token.length, end);
      if (
        !value.v.trim() ||
        value.v.includes('\n') ||
        value.v.includes(token) ||
        active(b, start, caret).has('code')
      )
        continue;
      const styled = { ...value, t: 't' };
      format(styled, type, 0, value.v.length, true);
      replace(b, start, caret, styled);
      return start + value.v.length;
    }
    return null;
  }
  const tags = { bold: '**', italic: '*', underline: '<u>', strike: '~~', code: '`', highlight: '==' };
  function markdown(b, fallbackLevel = 3, ordinal = 1, plain = false) {
    const render = (part) =>
      plain
        ? part.v
        : runs(part, (v, enabled) =>
            enabled.reduce((s, k) => tags[k] + s + (k === 'underline' ? '</u>' : tags[k]), v),
          );
    if (kind(b) === 'toggle') {
      if (plain) return b.v;
      const split = b.v.indexOf('\n'),
        at = split < 0 ? b.v.length : split;
      return (
        '<details>\n<summary>' +
        render(part(b, 0, at)) +
        '</summary>\n\n' +
        render(part(b, at + 1)) +
        '\n\n</details>'
      );
    }
    const str = render(b);
    if (isList(b)) {
      const prefix =
        b.style === 'number'
          ? ordinal + '. '
          : b.style === 'check'
            ? '- [' + (b.checked ? 'x' : ' ') + '] '
            : '- ';
      const pad = '    '.repeat(depth(b));
      return pad + prefix + str.replace(/\n/g, '\n' + pad + ' '.repeat(prefix.length));
    }
    if (b.t === 'h') return '#'.repeat([1, 2, 3].includes(b.level) ? b.level : fallbackLevel) + ' ' + str;
    switch (kind(b)) {
      case 'quote':
        return str.replace(/^/gm, '> ');
      case 'callout':
        return ('💡 ' + str).replace(/^/gm, '> ');
      case 'divider':
        return '---';
      default:
        return str;
    }
  }
  return {
    types,
    styles,
    names,
    kind,
    editable,
    isList,
    depth,
    shiftList,
    numbering,
    normalize,
    active,
    format,
    part,
    replace,
    text,
    change,
    runs,
    asBlock,
    shortcuts,
    inline,
    markdown,
  };
})();
if (typeof module !== 'undefined') module.exports = Rich;
