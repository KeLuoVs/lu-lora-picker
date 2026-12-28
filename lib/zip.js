/** Minimal store-only ZIP writer (PNG/JPEG payloads are already compressed). */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
    table[n] = c >>> 0
  }
  return table
})()

export function crc32(buffer) {
  let crc = 0xFFFFFFFF
  for (let i = 0; i < buffer.length; i += 1) crc = CRC_TABLE[(crc ^ buffer[i]) & 0xFF] ^ (crc >>> 8)
  return (crc ^ 0xFFFFFFFF) >>> 0
}

function dosDateTime(dateValue) {
  const date = dateValue ? new Date(dateValue) : new Date()
  const valid = Number.isNaN(date.getTime()) ? new Date() : date
  const year = Math.max(1980, valid.getFullYear())
  const time = ((valid.getHours() & 0x1F) << 11) | ((valid.getMinutes() & 0x3F) << 5) | ((Math.floor(valid.getSeconds() / 2)) & 0x1F)
  const day = (((year - 1980) & 0x7F) << 9) | (((valid.getMonth() + 1) & 0x0F) << 5) | (valid.getDate() & 0x1F)
  return { time, day }
}

/**
 * Build a ZIP archive using the STORE method.
 * @param {{ name: string, data: Buffer, date?: string|Date }[]} files
 * @returns {Buffer}
 */
export function buildZip(files) {
  const locals = []
  const centrals = []
  let offset = 0
  for (const file of files) {
    const name = Buffer.from(file.name, 'utf8')
    const data = Buffer.isBuffer(file.data) ? file.data : Buffer.from(file.data)
    const crc = crc32(data)
    const { time, day } = dosDateTime(file.date)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034B50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0x0800, 6)
    local.writeUInt16LE(0, 8)
    local.writeUInt16LE(time, 10)
    local.writeUInt16LE(day, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(data.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(name.length, 26)
    local.writeUInt16LE(0, 28)
    locals.push(local, name, data)
    centrals.push({ name, crc, size: data.length, offset, time, day })
    offset += local.length + name.length + data.length
  }
  const centralStart = offset
  const centralBuffers = []
  for (const entry of centrals) {
    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014B50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(0x0800, 8)
    central.writeUInt16LE(0, 10)
    central.writeUInt16LE(entry.time, 12)
    central.writeUInt16LE(entry.day, 14)
    central.writeUInt32LE(entry.crc, 16)
    central.writeUInt32LE(entry.size, 20)
    central.writeUInt32LE(entry.size, 24)
    central.writeUInt16LE(entry.name.length, 28)
    central.writeUInt16LE(0, 30)
    central.writeUInt16LE(0, 32)
    central.writeUInt16LE(0, 34)
    central.writeUInt16LE(0, 36)
    central.writeUInt32LE(0, 38)
    central.writeUInt32LE(entry.offset, 42)
    centralBuffers.push(central, entry.name)
    offset += central.length + entry.name.length
  }
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054B50, 0)
  end.writeUInt16LE(0, 4)
  end.writeUInt16LE(0, 6)
  end.writeUInt16LE(centrals.length, 8)
  end.writeUInt16LE(centrals.length, 10)
  end.writeUInt32LE(offset - centralStart, 12)
  end.writeUInt32LE(centralStart, 16)
  end.writeUInt16LE(0, 20)
  return Buffer.concat([...locals, ...centralBuffers, end])
}
