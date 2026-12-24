/** Lee tipo y medidas desde los bytes de un WebP o JPEG, sin confiar en lo que declara el navegador. */
export function readImageSize(bytes: Buffer): { extension: "webp" | "jpg"; width: number; height: number } | undefined {
  if (bytes.length > 30 && bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") {
    const kind = bytes.toString("latin1", 12, 16)
    if (kind === "VP8X") return { extension: "webp", width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 }
    if (kind === "VP8L") {
      const size = bytes.readUInt32LE(21)
      return { extension: "webp", width: (size & 0x3fff) + 1, height: ((size >>> 14) & 0x3fff) + 1 }
    }
    if (kind === "VP8 ") return { extension: "webp", width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff }
    return
  }
  if (bytes.length < 4 || bytes.readUInt16BE(0) !== 0xffd8) return
  let offset = 2
  while (offset + 9 <= bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[offset + 1]
    // SOF0–SOF15, salvo DHT (C4), JPG (C8) y DAC (CC).
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { extension: "jpg", height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) }
    }
    offset += 2 + bytes.readUInt16BE(offset + 2)
  }
}
