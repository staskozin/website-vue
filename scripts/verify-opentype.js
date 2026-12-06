import assert from 'node:assert/strict'

export function readTables(font) {
  assert.equal(font.readUInt32BE(0), 0x00010000, 'Expected a TrueType font')
  const count = font.readUInt16BE(4)
  const tables = new Map()
  for (let index = 0; index < count; index++) {
    const record = 12 + index * 16
    const tag = font.toString('ascii', record, record + 4)
    const start = font.readUInt32BE(record + 8)
    const size = font.readUInt32BE(record + 12)
    assert.ok(start + size <= font.length && !tables.has(tag), 'Invalid OpenType table: ' + tag)
    tables.set(tag, font.subarray(start, start + size))
  }
  return tables
}

function normalizedHead(table) {
  // WOFF2 recalculates checkSumAdjustment and sets bit 11 in the flags.
  const header = Buffer.from(table)
  header.writeUInt32BE(0, 8)
  header.writeUInt16BE(header.readUInt16BE(16) & ~(1 << 11), 16)
  return header
}

function glyphOffsets(tables) {
  const indexFormat = tables.get('head').readInt16BE(50)
  assert.ok(indexFormat === 0 || indexFormat === 1, 'Invalid loca format')
  const glyphCount = tables.get('maxp').readUInt16BE(4)
  const loca = tables.get('loca')
  const glyf = tables.get('glyf')
  assert.equal(loca.length, (glyphCount + 1) * (indexFormat === 0 ? 2 : 4), 'Invalid loca length')
  const offsets = Array.from({ length: glyphCount + 1 }, (_, index) =>
    indexFormat === 0 ? loca.readUInt16BE(index * 2) * 2 : loca.readUInt32BE(index * 4)
  )
  assert.equal(offsets[0], 0, 'Invalid first loca offset')
  assert.ok(offsets.every((offset, index) => offset <= glyf.length && (index === 0 || offset >= offsets[index - 1])),
    'Invalid glyph offsets')
  return offsets
}

function readDeltas(glyph, flags, offset, shortBit, sameOrPositiveBit) {
  const deltas = new Int16Array(flags.length)
  for (let index = 0; index < flags.length; index++) {
    const flag = flags[index]
    const sameOrPositive = flag & sameOrPositiveBit
    if (flag & shortBit) {
      const magnitude = glyph.readUInt8(offset++)
      deltas[index] = sameOrPositive ? magnitude : -magnitude
    } else if (!sameOrPositive) {
      deltas[index] = glyph.readInt16BE(offset)
      offset += 2
    }
  }
  return { deltas, offset }
}

function simpleGlyph(glyph, contourCount) {
  const instructions = 10 + contourCount * 2
  const pointCount = contourCount === 0 ? 0 : glyph.readUInt16BE(instructions - 2) + 1
  let offset = instructions + 2 + glyph.readUInt16BE(instructions)
  const headerAndHints = glyph.subarray(0, offset)
  const flags = Buffer.alloc(pointCount)
  for (let index = 0; index < pointCount;) {
    const flag = glyph.readUInt8(offset++)
    const runLength = flag & 0x08 ? glyph.readUInt8(offset++) + 1 : 1
    assert.ok(index + runLength <= pointCount, 'Invalid glyph point flag run')
    flags.fill(flag, index, index + runLength)
    index += runLength
  }

  const x = readDeltas(glyph, flags, offset, 0x02, 0x10)
  const y = readDeltas(glyph, flags, x.offset, 0x04, 0x20)
  assert.ok(y.offset <= glyph.length, 'Invalid glyph length')
  return {
    headerAndHints,
    pointFlags: flags.map(flag => flag & 0xc1), // Keep point attributes and discard encoding bits.
    x: x.deltas,
    y: y.deltas
  }
}

function compositeGlyph(glyph) {
  const ARG_WORDS = 0x0001
  const ONE_SCALE = 0x0008
  const MORE_COMPONENTS = 0x0020
  const TWO_SCALES = 0x0040
  const TRANSFORM_MATRIX = 0x0080
  const HAS_INSTRUCTIONS = 0x0100

  let offset = 10
  let flags
  let hasInstructions = false
  do {
    flags = glyph.readUInt16BE(offset)
    offset += 4 // Component flags and glyph ID.
    offset += flags & ARG_WORDS ? 4 : 2
    if (flags & ONE_SCALE) offset += 2
    else if (flags & TWO_SCALES) offset += 4
    else if (flags & TRANSFORM_MATRIX) offset += 8
    hasInstructions ||= Boolean(flags & HAS_INSTRUCTIONS)
  } while (flags & MORE_COMPONENTS)
  if (hasInstructions) offset += 2 + glyph.readUInt16BE(offset)
  assert.ok(offset <= glyph.length, 'Invalid composite glyph length')
  return glyph.subarray(0, offset)
}

function glyphData(glyph) {
  if (glyph.length === 0) return null
  const contourCount = glyph.readInt16BE(0)
  return contourCount < 0 ? compositeGlyph(glyph) : simpleGlyph(glyph, contourCount)
}

function verifyGlyphs(original, decoded) {
  // The decoder can re-encode point flags and coordinate deltas and align glyphs
  // differently. Compare their contents by glyph ID, using each font's own loca.
  const originalOffsets = glyphOffsets(original)
  const decodedOffsets = glyphOffsets(decoded)
  assert.equal(originalOffsets.length, decodedOffsets.length, 'Conversion changed the glyph count')
  const originalGlyf = original.get('glyf')
  const decodedGlyf = decoded.get('glyf')
  for (let index = 0; index < originalOffsets.length - 1; index++) {
    const source = originalGlyf.subarray(originalOffsets[index], originalOffsets[index + 1])
    const restored = decodedGlyf.subarray(decodedOffsets[index], decodedOffsets[index + 1])
    if (!source.equals(restored)) {
      assert.deepEqual(glyphData(restored), glyphData(source), 'Conversion changed glyph ' + index)
    }
  }
}

export function verifyTables(original, decoded) {
  assert.deepEqual([...decoded.keys()].sort(), [...original.keys()].sort(), 'Conversion changed the set of OpenType tables')
  for (const [tag, expected] of original) {
    const actual = decoded.get(tag)
    if (tag === 'head') {
      assert.ok(normalizedHead(expected).equals(normalizedHead(actual)), 'Conversion changed the head table')
    } else if (tag !== 'glyf' && tag !== 'loca') {
      assert.ok(expected.equals(actual), 'Conversion changed the ' + tag + ' table')
    }
  }
  verifyGlyphs(original, decoded)
}
