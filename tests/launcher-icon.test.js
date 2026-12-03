'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const iconPath = process.env.LAUNCHER_ICON_PATH || path.join(__dirname, '..', 'resources', 'images', 'menu-icon.png');

function pngChunks(image) {
  assert.deepEqual(image.subarray(0, 8), PNG_SIGNATURE, 'icon must be a PNG');
  const chunks = new Map();
  for (let offset = PNG_SIGNATURE.length; offset < image.length;) {
    const size = image.readUInt32BE(offset);
    const type = image.toString('ascii', offset + 4, offset + 8);
    chunks.set(type, image.subarray(offset + 8, offset + 8 + size));
    offset += size + 12;
  }
  return chunks;
}

function unfilteredRows(compressed, width, height) {
  const bytesPerRow = Math.ceil(width / 8);
  const input = zlib.inflateSync(compressed);
  const rows = [];
  let offset = 0;
  for (let y = 0; y < height; y++) {
    const filter = input[offset++];
    const row = Buffer.from(input.subarray(offset, offset + bytesPerRow));
    offset += bytesPerRow;
    const previous = rows[y - 1] || Buffer.alloc(bytesPerRow);
    for (let x = 0; x < bytesPerRow; x++) {
      const left = x ? row[x - 1] : 0;
      const above = previous[x];
      const upperLeft = x ? previous[x - 1] : 0;
      if (filter === 1) row[x] = (row[x] + left) & 0xff;
      else if (filter === 2) row[x] = (row[x] + above) & 0xff;
      else if (filter === 3) row[x] = (row[x] + Math.floor((left + above) / 2)) & 0xff;
      else if (filter === 4) {
        const estimate = left + above - upperLeft;
        const distances = [Math.abs(estimate - left), Math.abs(estimate - above), Math.abs(estimate - upperLeft)];
        const predictor = distances[0] <= distances[1] && distances[0] <= distances[2] ? left :
          distances[1] <= distances[2] ? above : upperLeft;
        row[x] = (row[x] + predictor) & 0xff;
      } else assert.equal(filter, 0, 'icon must use a valid PNG scanline filter');
    }
    rows.push(row);
  }
  assert.equal(offset, input.length, 'icon PNG must contain exactly 24 indexed pixels per row');
  return rows;
}

test('launcher icon is a nonempty 1-bit black mask that Pebble can invert', () => {
  const chunks = pngChunks(fs.readFileSync(iconPath));
  const header = chunks.get('IHDR');
  const palette = chunks.get('PLTE');
  const transparency = chunks.get('tRNS');
  const idat = chunks.get('IDAT');

  assert.deepEqual([...header], [0, 0, 0, 24, 0, 0, 0, 24, 1, 3, 0, 0, 0]);
  assert.deepEqual([...palette], [0, 0, 0, 0, 0, 0], 'both palette entries must be black');
  assert.deepEqual([...transparency], [0, 255], 'index 0 is transparent and index 1 is the opaque glyph');
  assert.ok(idat, 'icon must have image data');
  assert.ok(unfilteredRows(idat, 24, 24).some(row => row.some(pixel => pixel !== 0)),
    'icon must contain at least one opaque foreground pixel');
});
