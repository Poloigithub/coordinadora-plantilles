// Copia Archivo (600/800/900) des de @fontsource/archivo a public/fonts.
// - .woff2 per a la interfície web
// - .ttf (convertit des de .woff) per a opentype.js i per a incrustar-lo en PDF (jsPDF no llig woff2)
// Execució: npm run fonts
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'node_modules/@fontsource/archivo/files');
const out = join(root, 'public/fonts');
mkdirSync(out, { recursive: true });

function woffToTtf(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (v.getUint32(0) !== 0x774f4646) throw new Error('No és un fitxer WOFF');
  const flavor = v.getUint32(4);
  const numTables = v.getUint16(12);
  const tables = [];
  for (let i = 0; i < numTables; i++) {
    const o = 44 + i * 20;
    const tag = v.getUint32(o);
    const offset = v.getUint32(o + 4);
    const compLength = v.getUint32(o + 8);
    const origLength = v.getUint32(o + 12);
    const checksum = v.getUint32(o + 16);
    let data = buf.subarray(offset, offset + compLength);
    if (compLength < origLength) data = inflateSync(data);
    tables.push({ tag, checksum, data });
  }
  let entrySelector = 0;
  while (1 << (entrySelector + 1) <= numTables) entrySelector++;
  const searchRange = (1 << entrySelector) * 16;
  const headerSize = 12 + numTables * 16;
  let size = headerSize;
  for (const t of tables) size += (t.data.length + 3) & ~3;
  const outBuf = new Uint8Array(size);
  const w = new DataView(outBuf.buffer);
  w.setUint32(0, flavor);
  w.setUint16(4, numTables);
  w.setUint16(6, searchRange);
  w.setUint16(8, entrySelector);
  w.setUint16(10, numTables * 16 - searchRange);
  let offset = headerSize;
  tables.forEach((t, i) => {
    const o = 12 + i * 16;
    w.setUint32(o, t.tag);
    w.setUint32(o + 4, t.checksum);
    w.setUint32(o + 8, offset);
    w.setUint32(o + 12, t.data.length);
    outBuf.set(t.data, offset);
    offset += (t.data.length + 3) & ~3;
  });
  return outBuf;
}

for (const weight of [600, 800, 900]) {
  const base = `archivo-latin-${weight}-normal`;
  copyFileSync(join(src, `${base}.woff2`), join(out, `archivo-${weight}.woff2`));
  const ttf = woffToTtf(readFileSync(join(src, `${base}.woff`)));
  writeFileSync(join(out, `archivo-${weight}.ttf`), ttf);
  console.log(`archivo-${weight}: woff2 + ttf (${ttf.length} bytes)`);
}
copyFileSync(join(root, 'node_modules/@fontsource/archivo/LICENSE'), join(out, 'LICENSE-OFL.txt'));
