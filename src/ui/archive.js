'use strict';
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
const crc32 = (u) => {
  let c = ~0;
  for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
};
function zip(files) {
  if (files.length >= 65535 || files.reduce((n, f) => n + f.data.length + 512, 0) >= 4294967295)
    throw new Error('ZIP 한도를 넘었습니다. 앱을 종료하고 gworks.sqlite 파일을 복사하세요.');
  const te = new TextEncoder(),
    parts = [],
    cen = [];
  let off = 0;
  for (const { name, data } of files) {
    const n = te.encode(name),
      crc = crc32(data);
    const head = (sig, extra) => {
      const b = new DataView(new ArrayBuffer(extra ? 46 : 30));
      let p = 0;
      const w = (v, s) => {
        s === 4 ? b.setUint32(p, v, true) : b.setUint16(p, v, true);
        p += s;
      };
      w(sig, 4);
      if (extra) w(20, 2);
      w(20, 2);
      w(0x800, 2);
      w(0, 2);
      w(0, 2);
      w(0x21, 2);
      w(crc, 4);
      w(data.length, 4);
      w(data.length, 4);
      w(n.length, 2);
      w(0, 2);
      if (extra) {
        w(0, 2);
        w(0, 2);
        w(0, 2);
        w(0, 4);
        w(off, 4);
      }
      return new Uint8Array(b.buffer);
    };
    cen.push(head(0x02014b50, true), n);
    const h = head(0x04034b50);
    parts.push(h, n, data);
    off += h.length + n.length + data.length;
  }
  const size = cen.reduce((a, b) => a + b.length, 0),
    e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, files.length, true);
  e.setUint16(10, files.length, true);
  e.setUint32(12, size, true);
  e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: 'application/zip' });
}
async function unzip(blob, namesOnly) {
  const u = new Uint8Array(await blob.arrayBuffer()),
    v = new DataView(u.buffer),
    td = new TextDecoder();
  let e = u.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('ZIP 파일이 아니거나 파일 끝이 잘렸습니다.');
  const n = v.getUint16(e + 10, true);
  let p = v.getUint32(e + 16, true);
  const out = new Map();
  for (let i = 0; i < n; i++) {
    if (p + 46 > u.length || v.getUint32(p, true) !== 0x02014b50)
      throw new Error('ZIP의 파일 목록이 손상됐습니다.');
    const m = v.getUint16(p + 10, true),
      crc = v.getUint32(p + 16, true),
      cs = v.getUint32(p + 20, true),
      us = v.getUint32(p + 24, true),
      nl = v.getUint16(p + 28, true),
      xl = v.getUint16(p + 30, true),
      cl = v.getUint16(p + 32, true),
      lo = v.getUint32(p + 42, true);
    const name = td.decode(u.subarray(p + 46, p + 46 + nl));
    p += 46 + nl + xl + cl;
    if (namesOnly) {
      out.set(name, us);
      continue;
    }
    const at = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true);
    let d = u.subarray(at, at + cs);
    if (m === 8)
      d = new Uint8Array(
        await new Response(
          new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw')),
        ).arrayBuffer(),
      );
    else if (m) throw new Error(`‘${name}’의 압축 방식을 읽을 수 없습니다.`);
    if (out.has(name) || d.length !== us || crc32(d) !== crc) throw new Error(`‘${name}’ 파일이 손상됐습니다.`);
    out.set(name, d);
  }
  return out;
}
const blobRefs = (items) =>
  items.flatMap((i) => [
    ...(i.body || []).filter((b) => b.blob).map((b) => b.blob),
    ...(i.files || []).map((f) => f.blob),
  ]);
async function writeBackup(items, getBlob) {
  const files = [];
  files.push({
    name: 'moa.json',
    data: new TextEncoder().encode(
      JSON.stringify({ app: 'moa', version: 1, exportedAt: new Date().toISOString(), items }, null, 1),
    ),
  });
  for (const id of new Set(blobRefs(items))) {
    const b = await getBlob(id);
    if (!b) throw new Error('첨부파일을 읽지 못했습니다.');
    files.push(
      { name: `files/${id}`, data: new Uint8Array(await b.arrayBuffer()) },
      { name: `files/${id}.type`, data: new TextEncoder().encode(b.type) },
    );
  }
  return zip(files);
}
async function unpackBackup(file, { mkProject, mkDoc, mkTask }) {
  const z = await unzip(file),
    j = z.get('moa.json');
  if (!j) throw new Error('GWorks 백업이 아닙니다. 압축 안에 moa.json이 없습니다.');
  let o;
  try {
    o = JSON.parse(new TextDecoder().decode(j));
  } catch {
    throw new Error('moa.json의 내용이 손상됐습니다.');
  }
  if (o.app !== 'moa' || !Array.isArray(o.items)) throw new Error('GWorks 백업의 형식이 아닙니다.');
  if (
    o.items.some(
      (i) =>
        !i ||
        typeof i.id !== 'string' ||
        !['task', 'project', 'doc'].includes(i.type) ||
        !/^[a-z0-9]+$/i.test(i.id),
    )
  )
    throw new Error('백업에 잘못된 항목이 있습니다.');
  const items = o.items.map((i) =>
    i.type === 'project'
      ? { ...mkProject(), ...i }
      : i.type === 'doc'
        ? { ...mkDoc(i.taskId), ...i }
        : { ...mkTask(i.kind === 'todo' ? 'todo' : 'work'), ...i },
  );
  const blobs = new Map();
  for (const [n, d] of z)
    if (n.startsWith('files/') && !n.endsWith('.type'))
      blobs.set(
        n.slice(6),
        new Blob([d], { type: new TextDecoder().decode(z.get(n + '.type') || new Uint8Array()) }),
      );
  return { items, blobs, at: o.exportedAt };
}

if (typeof module !== 'undefined') module.exports = { writeBackup, unpackBackup, zip, unzip };
