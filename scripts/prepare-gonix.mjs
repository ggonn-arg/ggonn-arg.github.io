import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { cliFrames } from '../src/gonix-media.ts'

await mkdir('public/media/gonix', { recursive: true })
for (const asset of Object.values(cliFrames)) {
  const filename = basename(asset.src)
  const original = await readFile(`resources/gonix/${filename}`)
  if (original.toString('ascii', 0, 4) !== 'RIFF' || original.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error(`Not a WebP file: ${filename}`)
  }
  let image
  for (let offset = 12; offset + 8 <= original.length;) {
    const length = original.readUInt32LE(offset + 4)
    const end = offset + 8 + length + (length % 2)
    if (end > original.length) throw new Error(`Truncated WebP chunk: ${filename}`)
    if (original.toString('ascii', offset, offset + 4) === 'VP8 ') image = original.subarray(offset, end)
    offset = end
  }
  if (!image || (image.readUInt16LE(14) & 16383) !== asset.width || (image.readUInt16LE(16) & 16383) !== asset.height) {
    throw new Error(`Expected a single opaque VP8 image at the documented size: ${filename}`)
  }
  // Preserve the already-compressed console pixels and drop ancillary metadata.
  const header = Buffer.from('RIFF0000WEBP', 'ascii')
  header.writeUInt32LE(image.length + 4, 4)
  await writeFile(`public/media/gonix/${filename}`, Buffer.concat([header, image]))
}
