package expo.modules.webappbuilder

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.io.FilterOutputStream
import java.io.InputStream
import java.io.OutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.nio.charset.StandardCharsets
import java.security.MessageDigest
import java.util.Locale
import java.util.concurrent.Executors
import java.util.zip.CRC32
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

class WebAppBuilderModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exception("React context not available")

  private val executor = Executors.newSingleThreadExecutor()

  override fun definition() = ModuleDefinition {
    Name("WebAppBuilder")

    Events("onBuildProgress")

    Function("canRequestPackageInstalls") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.packageManager.canRequestPackageInstalls()
      } else {
        true
      }
    }

    Function("openInstallPermissionSettings") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val intent = Intent(
          Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
          Uri.parse("package:${context.packageName}")
        ).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        true
      } else {
        false
      }
    }

    Function("computePackageName") { seed: String ->
      computePackageName(seed)
    }

    Function("getInstalledPackages") { packageNames: List<String> ->
      val visibleStandalone = getVisibleStandalonePackages()
      val result = HashMap<String, Boolean>(packageNames.size)
      for (pkg in packageNames) {
        result[pkg] = visibleStandalone.contains(pkg) || isPackageInstalled(pkg)
      }
      result
    }

    Function("getInstalledStandaloneConfigs") {
      readInstalledStandaloneConfigs()
    }

    Function("launchInstalledApp") { packageName: String ->
      val intent = context.packageManager.getLaunchIntentForPackage(packageName)
        ?: return@Function false
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
      true
    }

    AsyncFunction("buildAndInstallStandaloneApp") { config: Map<String, Any?>, promise: Promise ->
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !context.packageManager.canRequestPackageInstalls()) {
        promise.resolve(mapOf("status" to "needs_permission"))
        return@AsyncFunction
      }

      executor.execute {
        try {
          val result = buildSignAndLaunch(config)
          promise.resolve(result)
        } catch (e: Throwable) {
          val detail = generateSequence(e) { it.cause }
            .mapNotNull { it.message }
            .distinct()
            .joinToString(" -> ")
          promise.reject("BUILD_APK_ERROR", detail.ifEmpty { "Failed to build standalone APK" }, e)
        }
      }
    }
  }

  private fun readInstalledStandaloneConfigs(): List<Map<String, Any?>> {
    val result = ArrayList<Map<String, Any?>>()
    try {
      val intent = Intent("com.webpulse.action.STANDALONE_WEBAPP")
      val matches = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        context.packageManager.queryIntentActivities(intent, PackageManager.ResolveInfoFlags.of(0))
      } else {
        @Suppress("DEPRECATION")
        context.packageManager.queryIntentActivities(intent, 0)
      }
      val seen = HashSet<String>()
      for (info in matches) {
        val actInfo = info.activityInfo ?: continue
        val pkg = actInfo.packageName ?: continue
        if (!seen.add(pkg)) continue
        val apkPath = actInfo.applicationInfo?.sourceDir ?: continue
        try {
          java.util.zip.ZipFile(apkPath).use { zip ->
            val entry = zip.getEntry("assets/webapp_config.json") ?: return@use
            val raw = zip.getInputStream(entry).use { String(readAllBytes(it), StandardCharsets.UTF_8) }
            val json = JSONObject(raw)
            val url = json.optString("url", "")
            if (url.isNotEmpty()) {
              result.add(
                mapOf(
                  "packageName" to pkg,
                  "name" to json.optString("name", pkg),
                  "url" to url,
                  "iconUrl" to json.optString("iconUrl", ""),
                  "accentColor" to json.optString("accentColor", "#06B6D4"),
                  "desktopMode" to json.optBoolean("desktopMode", false),
                  "forceDarkMode" to json.optBoolean("forceDarkMode", false),
                  "shieldEnabled" to json.optBoolean("shieldEnabled", true),
                  "incognito" to json.optBoolean("incognito", false),
                  "pullToRefresh" to json.optBoolean("pullToRefresh", true),
                  "customUserAgent" to json.optString("customUserAgent", "")
                )
              )
            }
          }
        } catch (_: Throwable) {}
      }
    } catch (_: Throwable) {}
    return result
  }

  private fun getVisibleStandalonePackages(): Set<String> {
    return try {
      val intent = Intent("com.webpulse.action.STANDALONE_WEBAPP")
      val matches = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        context.packageManager.queryIntentActivities(intent, PackageManager.ResolveInfoFlags.of(0))
      } else {
        @Suppress("DEPRECATION")
        context.packageManager.queryIntentActivities(intent, 0)
      }
      matches.mapNotNull { it.activityInfo?.packageName }.toSet()
    } catch (_: Throwable) {
      emptySet()
    }
  }

  private fun isPackageInstalled(packageName: String): Boolean {
    return try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        context.packageManager.getPackageInfo(packageName, PackageManager.PackageInfoFlags.of(0))
      } else {
        @Suppress("DEPRECATION")
        context.packageManager.getPackageInfo(packageName, 0)
      }
      true
    } catch (_: Throwable) {
      false
    }
  }

  private fun buildSignAndLaunch(config: Map<String, Any?>): Map<String, Any?> {
    val name = (config["name"] as? String)?.trim().takeUnless { it.isNullOrEmpty() } ?: "WebApp"
    val url = (config["url"] as? String)?.trim().takeUnless { it.isNullOrEmpty() }
      ?: throw IllegalArgumentException("Website URL is required")
    val appId = (config["id"] as? String)?.trim().takeUnless { it.isNullOrEmpty() } ?: url
    val explicitPkg = (config["packageName"] as? String)?.trim()
    val packageName = if (!explicitPkg.isNullOrEmpty()) explicitPkg else computePackageName(appId)
    val iconUrl = (config["iconUrl"] as? String)?.trim()
    val accentColor = (config["accentColor"] as? String)?.trim().takeUnless { it.isNullOrEmpty() } ?: "#06B6D4"

    emitProgress(packageName, "Fetching app icon...", 0.2)
    val iconPngBytes = buildLauncherIconPng(name, iconUrl, accentColor)

    emitProgress(packageName, "Packaging standalone APK...", 0.5)
    val webConfigJson = JSONObject().apply {
      put("name", name)
      put("url", url)
      put("iconUrl", iconUrl ?: "")
      put("accentColor", accentColor)
      put("desktopMode", config["desktopMode"] as? Boolean ?: false)
      put("forceDarkMode", config["forceDarkMode"] as? Boolean ?: false)
      put("shieldEnabled", config["shieldEnabled"] as? Boolean ?: true)
      put("incognito", config["incognito"] as? Boolean ?: false)
      put("pullToRefresh", config["pullToRefresh"] as? Boolean ?: true)
      put("customUserAgent", (config["customUserAgent"] as? String) ?: "")
    }.toString().toByteArray(StandardCharsets.UTF_8)

    val outDir = File(context.cacheDir, "built_apks").apply { mkdirs() }
    outDir.listFiles()?.forEach { file ->
      if (file.name.endsWith(".apk")) file.delete()
    }

    val unsignedApk = File(outDir, "$packageName.unsigned.apk")
    val signedApk = File(outDir, "$packageName.apk")

    try {
      patchTemplateApk(
        outputFile = unsignedApk,
        packageName = packageName,
        appName = name,
        configJsonBytes = webConfigJson,
        iconPngBytes = iconPngBytes
      )

      emitProgress(packageName, "Signing APK...", 0.8)
      ApkSigningHelper.signApk(context, unsignedApk, signedApk)
    } finally {
      if (unsignedApk.exists()) unsignedApk.delete()
    }

    emitProgress(packageName, "Launching Android installer...", 1.0)
    launchInstaller(signedApk)

    return mapOf(
      "status" to "launched",
      "packageName" to packageName,
      "apkPath" to signedApk.absolutePath
    )
  }

  private fun patchTemplateApk(
    outputFile: File,
    packageName: String,
    appName: String,
    configJsonBytes: ByteArray,
    iconPngBytes: ByteArray
  ) {
    val placeholderPkg = "com.webpulse.template.placeholder"
    val placeholderLabel = "WebPulse Template App"

    val countingOut = CountingOutputStream(FileOutputStream(outputFile))
    ZipOutputStream(countingOut).use { zos ->
      context.assets.open("webapp_template.apk").use { tplIn ->
        ZipInputStream(tplIn).use { zis ->
          var entry: ZipEntry? = zis.nextEntry
          while (entry != null) {
            val entryName = entry.name
            val rawBytes = readAllBytes(zis)
            zis.closeEntry()

            val patchedBytes = when {
              entryName == "AndroidManifest.xml" -> AxmlAndArscPatcher.patchManifest(
                rawBytes,
                mapOf(
                  placeholderPkg to packageName,
                  placeholderLabel to appName
                )
              )
              entryName == "resources.arsc" -> AxmlAndArscPatcher.patchResourcesArsc(
                rawBytes,
                placeholderPkg,
                packageName
              )
              entryName == "assets/webapp_config.json" -> configJsonBytes
              entryName.endsWith("ic_launcher.png") -> iconPngBytes
              else -> rawBytes
            }

            val shouldStore = entry.method == ZipEntry.STORED ||
              entryName == "resources.arsc" ||
              entryName.endsWith(".png")

            writeZipEntry(zos, countingOut, entryName, patchedBytes, shouldStore)
            entry = zis.nextEntry
          }
        }
      }
    }
  }

  private fun writeZipEntry(
    zos: ZipOutputStream,
    countingOut: CountingOutputStream,
    name: String,
    data: ByteArray,
    stored: Boolean
  ) {
    val outEntry = ZipEntry(name)
    if (stored) {
      zos.flush()
      val nameLen = name.toByteArray(StandardCharsets.UTF_8).size
      val currentOffset = countingOut.bytesWritten
      val headerEnd = currentOffset + 30L + nameLen
      val padLen = ((4L - (headerEnd % 4L)) % 4L).toInt()
      if (padLen > 0) {
        // Valid 4-byte+ ZIP TLV extra record (header ID 0xD935) so apksig parses cleanly and data starts 4-byte aligned
        val extra = ByteArray(4 + padLen)
        extra[0] = 0x35
        extra[1] = 0xD9.toByte()
        extra[2] = padLen.toByte()
        extra[3] = 0x00
        outEntry.extra = extra
      }
      outEntry.method = ZipEntry.STORED
      outEntry.size = data.size.toLong()
      outEntry.compressedSize = data.size.toLong()
      val crc = CRC32()
      crc.update(data)
      outEntry.crc = crc.value
    } else {
      outEntry.method = ZipEntry.DEFLATED
    }
    zos.putNextEntry(outEntry)
    zos.write(data)
    zos.closeEntry()
  }

  private fun buildLauncherIconPng(appName: String, iconUrl: String?, accentColorHex: String): ByteArray {
    val size = 192
    val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bmp)

    val parsedAccent = try {
      Color.parseColor(accentColorHex)
    } catch (_: Throwable) {
      Color.parseColor("#06B6D4")
    }

    val downloaded = if (!iconUrl.isNullOrEmpty()) fetchBitmap(iconUrl) else null
    val cornerRadius = size * 0.22f
    val clipPath = Path().apply {
      addRoundRect(RectF(0f, 0f, size.toFloat(), size.toFloat()), cornerRadius, cornerRadius, Path.Direction.CW)
    }
    canvas.save()
    canvas.clipPath(clipPath)

    if (downloaded != null) {
      // Soft dark slate / accent backdrop so transparent PNG favicons look sharp
      val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#0F172A") }
      canvas.drawRect(0f, 0f, size.toFloat(), size.toFloat(), bgPaint)

      val pad = (size * 0.14f).toInt()
      val dst = RectF(pad.toFloat(), pad.toFloat(), (size - pad).toFloat(), (size - pad).toFloat())
      val iconPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
      canvas.drawBitmap(downloaded, null, dst, iconPaint)
      downloaded.recycle()
    } else {
      val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = parsedAccent }
      canvas.drawRect(0f, 0f, size.toFloat(), size.toFloat(), bgPaint)

      val letters = extractMonogram(appName)
      val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        textSize = if (letters.length > 1) size * 0.40f else size * 0.48f
        typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        textAlign = Paint.Align.CENTER
      }
      val fm = textPaint.fontMetrics
      val y = size / 2f - (fm.ascent + fm.descent) / 2f
      canvas.drawText(letters, size / 2f, y, textPaint)
    }
    canvas.restore()

    val out = ByteArrayOutputStream()
    bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
    bmp.recycle()
    return out.toByteArray()
  }

  private fun fetchBitmap(rawUrl: String): Bitmap? {
    var currentUrl = rawUrl
    for (hop in 0 until 3) {
      var conn: HttpURLConnection? = null
      try {
        conn = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
          instanceFollowRedirects = false
          connectTimeout = 5000
          readTimeout = 5000
          setRequestProperty("User-Agent", "WebPulse/1.0")
        }
        val code = conn.responseCode
        if (code in 300..399) {
          val loc = conn.getHeaderField("Location") ?: return null
          currentUrl = URL(URL(currentUrl), loc).toString()
          continue
        }
        if (code !in 200..299) return null
        val bytes = conn.inputStream.use { readAllBytes(it) }
        return BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
      } catch (_: Throwable) {
        return null
      } finally {
        conn?.disconnect()
      }
    }
    return null
  }

  private fun extractMonogram(name: String): String {
    val words = name.trim().split(Regex("\\s+")).filter { it.isNotEmpty() }
    if (words.isEmpty()) return "W"
    if (words.size >= 2) {
      return "${words[0][0].uppercaseChar()}${words[1][0].uppercaseChar()}"
    }
    val clean = words[0].replace(Regex("[^\\p{L}\\p{N}]"), "")
    return (if (clean.isNotEmpty()) clean else words[0]).take(2).uppercase(Locale.ROOT)
  }

  private fun launchInstaller(apkFile: File) {
    val authority = "${context.packageName}.webappbuilder.fileprovider"
    val contentUri = FileProvider.getUriForFile(context, authority, apkFile)
    val intent = Intent(Intent.ACTION_VIEW).apply {
      setDataAndType(contentUri, "application/vnd.android.package-archive")
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    context.startActivity(intent)
  }

  private fun emitProgress(packageName: String, step: String, progress: Double) {
    try {
      sendEvent(
        "onBuildProgress",
        mapOf(
          "packageName" to packageName,
          "step" to step,
          "progress" to progress
        )
      )
    } catch (_: Throwable) {}
  }

  private fun readAllBytes(input: InputStream): ByteArray {
    val baos = ByteArrayOutputStream()
    val buf = ByteArray(8192)
    while (true) {
      val n = input.read(buf)
      if (n < 0) break
      baos.write(buf, 0, n)
    }
    return baos.toByteArray()
  }

  companion object {
    fun computePackageName(seed: String): String {
      val digest = MessageDigest.getInstance("SHA-256")
        .digest(seed.toByteArray(StandardCharsets.UTF_8))
      val hex = digest.take(5).joinToString("") { "%02x".format(it) }
      return "com.webpulse.site.app_$hex"
    }
  }

  private class CountingOutputStream(out: OutputStream) : FilterOutputStream(out) {
    var bytesWritten: Long = 0L
      private set

    override fun write(b: Int) {
      out.write(b)
      bytesWritten++
    }

    override fun write(b: ByteArray, off: Int, len: Int) {
      out.write(b, off, len)
      bytesWritten += len.toLong()
    }
  }
}
