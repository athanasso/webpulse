package expo.modules.webappbuilder

import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.charset.StandardCharsets

object AxmlAndArscPatcher {
  private const val CHUNK_AXML_FILE = 0x0003
  private const val CHUNK_STRING_POOL = 0x0001
  private const val CHUNK_RES_TABLE = 0x0002
  private const val CHUNK_RES_PACKAGE = 0x0200
  private const val FLAG_SORTED = 0x00000001
  private const val FLAG_UTF8 = 0x00000100

  fun patchManifest(axmlBytes: ByteArray, replacements: Map<String, String>): ByteArray {
    if (axmlBytes.size < 16) throw IllegalArgumentException("Invalid AXML: too small")
    val buf = ByteBuffer.wrap(axmlBytes).order(ByteOrder.LITTLE_ENDIAN)

    val fileType = buf.getShort(0).toInt() and 0xFFFF
    val fileHeaderSize = buf.getShort(2).toInt() and 0xFFFF
    if (fileType != CHUNK_AXML_FILE) {
      throw IllegalArgumentException("Invalid AXML magic: 0x${fileType.toString(16)}")
    }

    val poolStart = fileHeaderSize
    val poolType = buf.getShort(poolStart).toInt() and 0xFFFF
    val poolHeaderSize = buf.getShort(poolStart + 2).toInt() and 0xFFFF
    val poolChunkSize = buf.getInt(poolStart + 4)
    if (poolType != CHUNK_STRING_POOL) {
      throw IllegalArgumentException("Expected string pool chunk, got 0x${poolType.toString(16)}")
    }

    val stringCount = buf.getInt(poolStart + 8)
    val styleCount = buf.getInt(poolStart + 12)
    val flags = buf.getInt(poolStart + 16)
    val stringsStart = buf.getInt(poolStart + 20)
    val stylesStart = buf.getInt(poolStart + 24)
    val isUtf8 = (flags and FLAG_UTF8) != 0

    val stringsAbsStart = poolStart + stringsStart
    val updatedStrings = ArrayList<String>(stringCount)
    for (i in 0 until stringCount) {
      val relOff = buf.getInt(poolStart + poolHeaderSize + i * 4)
      val decoded = decodeString(axmlBytes, stringsAbsStart + relOff, isUtf8)
      updatedStrings.add(replacements[decoded] ?: decoded)
    }

    val newOffsets = IntArray(stringCount)
    val strDataOut = ByteArrayOutputStream()
    for (i in 0 until stringCount) {
      newOffsets[i] = strDataOut.size()
      encodeString(strDataOut, updatedStrings[i], isUtf8)
    }
    while (strDataOut.size() % 4 != 0) {
      strDataOut.write(0)
    }
    val paddedStrData = strDataOut.toByteArray()

    val styleOffsetsBytes = if (styleCount > 0) {
      val start = poolStart + poolHeaderSize + stringCount * 4
      axmlBytes.copyOfRange(start, start + styleCount * 4)
    } else {
      ByteArray(0)
    }

    val styleDataBytes = if (styleCount > 0 && stylesStart > 0) {
      axmlBytes.copyOfRange(poolStart + stylesStart, poolStart + poolChunkSize)
    } else {
      ByteArray(0)
    }

    val newStringsStart = poolHeaderSize + stringCount * 4 + styleCount * 4
    val newStylesStart = if (styleCount > 0 && stylesStart > 0) newStringsStart + paddedStrData.size else 0
    val newPoolChunkSize = newStringsStart + paddedStrData.size + styleDataBytes.size
    val tailBytes = axmlBytes.copyOfRange(poolStart + poolChunkSize, axmlBytes.size)
    val newFileSize = fileHeaderSize + newPoolChunkSize + tailBytes.size

    val out = ByteBuffer.allocate(newFileSize).order(ByteOrder.LITTLE_ENDIAN)
    // Copy AXML file header (usually 8 bytes), then patch fileSize
    out.put(axmlBytes, 0, fileHeaderSize)
    out.putInt(4, newFileSize)

    // String pool header
    out.putShort(CHUNK_STRING_POOL.toShort())
    out.putShort(poolHeaderSize.toShort())
    out.putInt(newPoolChunkSize)
    out.putInt(stringCount)
    out.putInt(styleCount)
    out.putInt(flags and FLAG_SORTED.inv())
    out.putInt(newStringsStart)
    out.putInt(newStylesStart)
    if (poolHeaderSize > 28) {
      out.put(axmlBytes, poolStart + 28, poolHeaderSize - 28)
    }

    for (off in newOffsets) {
      out.putInt(off)
    }
    if (styleOffsetsBytes.isNotEmpty()) {
      out.put(styleOffsetsBytes)
    }
    out.put(paddedStrData)
    if (styleDataBytes.isNotEmpty()) {
      out.put(styleDataBytes)
    }
    out.put(tailBytes)
    return out.array()
  }

  fun patchResourcesArsc(arscBytes: ByteArray, oldPackage: String, newPackage: String): ByteArray {
    if (newPackage.length >= 128) {
      throw IllegalArgumentException("Package name too long for resources.arsc: ${newPackage.length}")
    }
    val copy = arscBytes.copyOf()
    val buf = ByteBuffer.wrap(copy).order(ByteOrder.LITTLE_ENDIAN)
    if (copy.size < 12) return copy

    val rootType = buf.getShort(0).toInt() and 0xFFFF
    val rootHeaderSize = buf.getShort(2).toInt() and 0xFFFF
    if (rootType != CHUNK_RES_TABLE) return copy

    var pos = rootHeaderSize
    while (pos + 8 <= copy.size) {
      val type = buf.getShort(pos).toInt() and 0xFFFF
      val chunkSize = buf.getInt(pos + 4)
      if (chunkSize <= 0 || pos + chunkSize > copy.size) break

      if (type == CHUNK_RES_PACKAGE && pos + 12 + 256 <= copy.size) {
        val nameOffset = pos + 12
        val existingBytes = copy.copyOfRange(nameOffset, nameOffset + 256)
        val existingName = String(existingBytes, StandardCharsets.UTF_16LE).trimEnd('\u0000')
        if (existingName == oldPackage) {
          val newUtf16 = newPackage.toByteArray(StandardCharsets.UTF_16LE)
          java.util.Arrays.fill(copy, nameOffset, nameOffset + 256, 0.toByte())
          System.arraycopy(newUtf16, 0, copy, nameOffset, newUtf16.size)
          break
        }
      }
      pos += chunkSize
    }
    return copy
  }

  private fun decodeString(data: ByteArray, start: Int, isUtf8: Boolean): String {
    var p = start
    if (isUtf8) {
      // Skip UTF-16 char length varint
      val c1 = data[p++].toInt() and 0xFF
      if ((c1 and 0x80) != 0) p++
      // Read UTF-8 byte length varint
      var bLen = data[p++].toInt() and 0xFF
      if ((bLen and 0x80) != 0) {
        val b2 = data[p++].toInt() and 0xFF
        bLen = ((bLen and 0x7F) shl 8) or b2
      }
      return String(data, p, bLen, StandardCharsets.UTF_8)
    } else {
      val u1 = ((data[p + 1].toInt() and 0xFF) shl 8) or (data[p].toInt() and 0xFF)
      p += 2
      val charLen = if ((u1 and 0x8000) != 0) {
        val u2 = ((data[p + 1].toInt() and 0xFF) shl 8) or (data[p].toInt() and 0xFF)
        p += 2
        ((u1 and 0x7FFF) shl 16) or u2
      } else {
        u1
      }
      return String(data, p, charLen * 2, StandardCharsets.UTF_16LE)
    }
  }

  private fun encodeString(out: ByteArrayOutputStream, value: String, isUtf8: Boolean) {
    if (isUtf8) {
      val utf8 = value.toByteArray(StandardCharsets.UTF_8)
      val charLen = value.length
      if (charLen >= 0x80) {
        out.write(((charLen ushr 8) and 0x7F) or 0x80)
        out.write(charLen and 0xFF)
      } else {
        out.write(charLen)
      }
      val byteLen = utf8.size
      if (byteLen >= 0x80) {
        out.write(((byteLen ushr 8) and 0x7F) or 0x80)
        out.write(byteLen and 0xFF)
      } else {
        out.write(byteLen)
      }
      out.write(utf8)
      out.write(0)
    } else {
      val utf16 = value.toByteArray(StandardCharsets.UTF_16LE)
      val charLen = value.length
      if (charLen >= 0x8000) {
        val high = ((charLen ushr 16) and 0x7FFF) or 0x8000
        val low = charLen and 0xFFFF
        out.write(high and 0xFF)
        out.write((high ushr 8) and 0xFF)
        out.write(low and 0xFF)
        out.write((low ushr 8) and 0xFF)
      } else {
        out.write(charLen and 0xFF)
        out.write((charLen ushr 8) and 0xFF)
      }
      out.write(utf16)
      out.write(0)
      out.write(0)
    }
  }
}
