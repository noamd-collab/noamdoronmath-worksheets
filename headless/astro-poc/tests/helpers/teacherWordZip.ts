import assert from 'node:assert/strict';

/** Read the stored (uncompressed) ZIP entries emitted by the teacher Word exporter. */
export function unzipStored(bytes: Uint8Array) {
  const zip = Buffer.from(bytes);
  const files: Record<string, string> = {};
  let offset = 0;
  while (zip.readUInt32LE(offset) === 0x04034b50) {
    assert.equal(zip.readUInt16LE(offset + 8), 0);
    const size = zip.readUInt32LE(offset + 18);
    const nameLength = zip.readUInt16LE(offset + 26);
    const extraLength = zip.readUInt16LE(offset + 28);
    const name = zip.subarray(offset + 30, offset + 30 + nameLength).toString();
    const start = offset + 30 + nameLength + extraLength;
    files[name] = zip.subarray(start, start + size).toString();
    offset = start + size;
  }
  assert.equal(zip.readUInt32LE(offset), 0x02014b50);
  return files;
}
