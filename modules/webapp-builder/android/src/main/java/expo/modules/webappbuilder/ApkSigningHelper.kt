package expo.modules.webappbuilder

import android.content.Context
import com.android.apksig.ApkSigner
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.math.BigInteger
import java.nio.charset.StandardCharsets
import java.security.KeyPairGenerator
import java.security.KeyStore
import java.security.PrivateKey
import java.security.SecureRandom
import java.security.Signature
import java.security.cert.CertificateFactory
import java.security.cert.X509Certificate

object ApkSigningHelper {
  private const val KEYSTORE_FILE = "webpulse_app_signing.p12"
  private const val KEY_ALIAS = "webpulse"
  private val STORE_PASS = "webpulse_keystore".toCharArray()

  fun signApk(context: Context, inputApk: File, outputApk: File) {
    val (privateKey, cert) = loadOrCreateSigningCredentials(context)
    val signerConfig = ApkSigner.SignerConfig.Builder(KEY_ALIAS, privateKey, listOf(cert)).build()
    ApkSigner.Builder(listOf(signerConfig))
      .setInputApk(inputApk)
      .setOutputApk(outputApk)
      .setV1SigningEnabled(true)
      .setV2SigningEnabled(true)
      .setV3SigningEnabled(true)
      .setAlignmentPreserved(true)
      .setMinSdkVersion(24)
      .build()
      .sign()
  }

  @Synchronized
  private fun loadOrCreateSigningCredentials(context: Context): Pair<PrivateKey, X509Certificate> {
    val ksFile = File(context.filesDir, KEYSTORE_FILE)
    val ks = KeyStore.getInstance("PKCS12")
    if (ksFile.exists()) {
      try {
        FileInputStream(ksFile).use { ks.load(it, STORE_PASS) }
        val key = ks.getKey(KEY_ALIAS, STORE_PASS) as? PrivateKey
        val cert = ks.getCertificate(KEY_ALIAS) as? X509Certificate
        if (key != null && cert != null) {
          return Pair(key, cert)
        }
      } catch (_: Throwable) {
        ksFile.delete()
      }
    }

    val kpg = KeyPairGenerator.getInstance("RSA")
    kpg.initialize(2048, SecureRandom())
    val keyPair = kpg.generateKeyPair()
    val cert = createSelfSignedCertificate(keyPair.private, keyPair.public.encoded)

    ks.load(null, null)
    ks.setKeyEntry(KEY_ALIAS, keyPair.private, STORE_PASS, arrayOf(cert))
    FileOutputStream(ksFile).use { ks.store(it, STORE_PASS) }
    return Pair(keyPair.private, cert)
  }

  private fun createSelfSignedCertificate(privateKey: PrivateKey, spkiDer: ByteArray): X509Certificate {
    val serial = BigInteger(63, SecureRandom()).add(BigInteger.ONE)
    // OID 1.2.840.113549.1.1.11 (sha256WithRSAEncryption) + NULL
    val sha256WithRsaAlgId = derSeq(
      derOid(byteArrayOf(0x2A, 0x86.toByte(), 0x48, 0x86.toByte(), 0xF7.toByte(), 0x0D, 0x01, 0x01, 0x0B)),
      byteArrayOf(0x05, 0x00)
    )
    // CN=WebPulse App Builder
    val name = derSeq(
      derSet(
        derSeq(
          derOid(byteArrayOf(0x55, 0x04, 0x03)),
          derUtf8("WebPulse App Builder")
        )
      )
    )
    val validity = derSeq(
      derUtcTime("250101000000Z"),
      derUtcTime("491231235959Z")
    )

    val tbsCert = derSeq(
      derExplicit(0, derInteger(BigInteger.valueOf(2))), // v3
      derInteger(serial),
      sha256WithRsaAlgId,
      name,
      validity,
      name,
      spkiDer
    )

    val sig = Signature.getInstance("SHA256withRSA")
    sig.initSign(privateKey)
    sig.update(tbsCert)
    val signatureBytes = sig.sign()

    val certDer = derSeq(
      tbsCert,
      sha256WithRsaAlgId,
      derBitString(signatureBytes)
    )

    val cf = CertificateFactory.getInstance("X.509")
    return cf.generateCertificate(ByteArrayInputStream(certDer)) as X509Certificate
  }

  private fun derTag(tag: Int, content: ByteArray): ByteArray {
    val out = ByteArrayOutputStream()
    out.write(tag)
    writeLength(out, content.size)
    out.write(content)
    return out.toByteArray()
  }

  private fun derSeq(vararg items: ByteArray): ByteArray {
    val body = ByteArrayOutputStream()
    for (item in items) body.write(item)
    return derTag(0x30, body.toByteArray())
  }

  private fun derSet(vararg items: ByteArray): ByteArray {
    val body = ByteArrayOutputStream()
    for (item in items) body.write(item)
    return derTag(0x31, body.toByteArray())
  }

  private fun derExplicit(tagNumber: Int, inner: ByteArray): ByteArray =
    derTag(0xA0 or tagNumber, inner)

  private fun derInteger(value: BigInteger): ByteArray =
    derTag(0x02, value.toByteArray())

  private fun derOid(encodedOid: ByteArray): ByteArray =
    derTag(0x06, encodedOid)

  private fun derUtf8(value: String): ByteArray =
    derTag(0x0C, value.toByteArray(StandardCharsets.UTF_8))

  private fun derUtcTime(value: String): ByteArray =
    derTag(0x17, value.toByteArray(StandardCharsets.US_ASCII))

  private fun derBitString(bytes: ByteArray): ByteArray {
    val out = ByteArray(bytes.size + 1)
    out[0] = 0
    System.arraycopy(bytes, 0, out, 1, bytes.size)
    return derTag(0x03, out)
  }

  private fun writeLength(out: ByteArrayOutputStream, len: Int) {
    if (len < 128) {
      out.write(len)
    } else if (len <= 0xFF) {
      out.write(0x81)
      out.write(len)
    } else if (len <= 0xFFFF) {
      out.write(0x82)
      out.write((len ushr 8) and 0xFF)
      out.write(len and 0xFF)
    } else {
      out.write(0x83)
      out.write((len ushr 16) and 0xFF)
      out.write((len ushr 8) and 0xFF)
      out.write(len and 0xFF)
    }
  }
}
