// Bakes the head of FIG. 5 (Career) into public/models/eeg-head-mesh.bin, so the
// browser only reads it: the faceted mesh, the 10-20 electrodes, the straps of
// the cap and the nape. Finding those on the scan takes thousands of ray casts,
// which used to freeze the page for a moment when the figure came into view.
//
// Run after changing the scan, FACETS, the electrodes or the net in model.ts:
//   node scripts/bake-eeg-head.mjs
// (Node 23.6 or later reads the TypeScript module directly.)
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { adaptiveMesh, capNet, nape, parseHead } from '../src/components/art/head3d/model.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = await readFile(resolve(root, 'public/models/eeg-head.bin'));
const model = parseHead(source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength));
const mesh = adaptiveMesh(model);
const straps = capNet(model);
const back = nape(model);

const QUANT = 32767 / 1.25;
const header = {
  vertices: mesh.pos.length / 3,
  faces: mesh.tri.length / 3,
  electrodes: model.electrodes.map((e) => e.name),
  straps: straps.map((s) => s.length),
  nape: Boolean(back),
};
if (header.vertices > 65535) throw new Error('bake-eeg-head: too many vertices for 16-bit indices');

const chunks = [];
const align = () => {
  const size = chunks.reduce((n, c) => n + c.length, 0);
  if (size % 4) chunks.push(Buffer.alloc(4 - (size % 4)));
};
const int16 = (values, scale) => {
  const b = Buffer.alloc(values.length * 2);
  values.forEach((v, i) => b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * scale))), i * 2));
  chunks.push(b);
  align();
};
const points = (list) =>
  int16(
    list.flatMap((s) => [...s.p, ...s.n.map((v) => v / 1.25)]),
    QUANT,
  );

const json = Buffer.from(JSON.stringify(header));
const head = Buffer.alloc(8);
head.write('HEDB', 0, 'ascii');
head.writeUInt32LE(json.length, 4);
chunks.push(head, json);
align();
int16(Array.from(mesh.pos), QUANT);
const tri = Buffer.alloc(mesh.tri.length * 2);
mesh.tri.forEach((v, i) => tri.writeUInt16LE(v, i * 2));
chunks.push(tri);
align();
points(model.electrodes);
points(straps.flat());
if (back) points([back]);

const out = Buffer.concat(chunks);
await writeFile(resolve(root, 'public/models/eeg-head-mesh.bin'), out);
console.log(
  `eeg-head-mesh.bin: ${header.vertices} vertices, ${header.faces} faces, ${header.electrodes.length} electrodes, ${straps.length} straps, ${out.length} bytes`,
);
