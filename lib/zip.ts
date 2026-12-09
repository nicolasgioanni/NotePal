// A minimal .zip writer for text files (stored, not compressed), so exporting
// notes doesn't need a zip library. Markdown is small enough that skipping
// compression doesn't matter.

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

const crc32 = (bytes: Uint8Array) => {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

/** Little-endian fields, given as [value, size in bytes] pairs. */
const record = (...fields: [number, 2 | 4][]) => {
  const size = fields.reduce((sum, [, bytes]) => sum + bytes, 0);
  const view = new DataView(new ArrayBuffer(size));
  let offset = 0;
  for (const [value, bytes] of fields) {
    if (bytes === 2) view.setUint16(offset, value, true);
    else view.setUint32(offset, value, true);
    offset += bytes;
  }
  return new Uint8Array(view.buffer);
};

export function createZip(files: { path: string; content: string }[]) {
  const encoder = new TextEncoder();
  const now = new Date();
  const time =
    (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date =
    ((now.getFullYear() - 1980) << 9) |
    ((now.getMonth() + 1) << 5) |
    now.getDate();

  const body: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const name = encoder.encode(file.path);
    const data = encoder.encode(file.content);
    // Shared by the local header and the central directory entry:
    // version 2.0, UTF-8 names (flag bit 11), method 0 (stored).
    const common: [number, 2 | 4][] = [
      [20, 2],
      [0x0800, 2],
      [0, 2],
      [time, 2],
      [date, 2],
      [crc32(data), 4],
      [data.length, 4],
      [data.length, 4],
      [name.length, 2],
      [0, 2],
    ];

    const local = record([0x04034b50, 4], ...common);
    body.push(local, name, data);
    directory.push(
      record(
        [0x02014b50, 4],
        [20, 2],
        ...common,
        [0, 2], // comment length
        [0, 2], // disk number
        [0, 2], // internal attributes
        [0, 4], // external attributes
        [offset, 4]
      ),
      name
    );
    offset += local.length + name.length + data.length;
  }

  const directorySize = directory.reduce((sum, part) => sum + part.length, 0);
  const end = record(
    [0x06054b50, 4],
    [0, 2],
    [0, 2],
    [files.length, 2],
    [files.length, 2],
    [directorySize, 4],
    [offset, 4],
    [0, 2]
  );

  return new Blob([...body, ...directory, end] as BlobPart[], {
    type: "application/zip",
  });
}
