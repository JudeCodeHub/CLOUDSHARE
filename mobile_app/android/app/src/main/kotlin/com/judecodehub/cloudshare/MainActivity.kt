package com.judecodehub.cloudshare

import android.Manifest
import android.app.DownloadManager
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.OpenableColumns
import androidx.core.content.FileProvider
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.MethodChannel
import java.io.File
import java.util.UUID
import kotlin.concurrent.thread

// Takes files shared by other apps, and saves downloads to the phone
class MainActivity : FlutterActivity() {
    private var channel: MethodChannel? = null
    private var pending: Intent? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Not again after a restart or when reopened from the recent apps
        val isOld = intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0
        if (savedInstanceState == null && !isOld) keep(intent)
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        channel = MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "cloudshare/shared")
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "cloudshare/downloads")
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "download" -> download(call, result)
                    "open" -> open(call, result)
                    "send" -> send(call, result)
                    else -> result.notImplemented()
                }
            }
        channel?.setMethodCallHandler { call, result ->
            if (call.method != "take") {
                result.notImplemented()
                return@setMethodCallHandler
            }
            val share = pending
            pending = null
            if (share == null) {
                result.success(null)
            } else {
                // Copying a big file would freeze the screen on the main thread
                thread {
                    val copied = copy(share)
                    runOnUiThread { result.success(copied) }
                }
            }
        }
    }

    private fun download(call: MethodCall, result: MethodChannel.Result) {
        // Only Android 9 and older ask before saving to Downloads
        val permission = Manifest.permission.WRITE_EXTERNAL_STORAGE
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q &&
            checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED
        ) {
            requestPermissions(arrayOf(permission), 1)
            result.error("permission", "Storage access is needed", null)
            return
        }
        try {
            val name = File(call.argument<String>("name")!!).name
            val request = DownloadManager.Request(Uri.parse(call.argument<String>("url")!!))
                .setTitle(name)
                .setMimeType(call.argument<String>("type"))
                .setNotificationVisibility(
                    DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED,
                )
                .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name)
            // Only the ZIP needs the login
            call.argument<String>("cookie")?.let { request.addRequestHeader("Cookie", it) }
            getSystemService(DownloadManager::class.java).enqueue(request)
            result.success(null)
        } catch (error: Exception) {
            result.error("download", error.message, null)
        }
    }

    // Text such as a shared link, to whichever app the person picks
    private fun send(call: MethodCall, result: MethodChannel.Result) {
        val intent = Intent(Intent.ACTION_SEND)
            .setType("text/plain")
            .putExtra(Intent.EXTRA_TEXT, call.argument<String>("text"))
        startActivity(Intent.createChooser(intent, null))
        result.success(null)
    }

    private fun open(call: MethodCall, result: MethodChannel.Result) {
        try {
            val file = File(call.argument<String>("path")!!)
            val uri = FileProvider.getUriForFile(this, "$packageName.open", file)
            val view = Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, call.argument<String>("type"))
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            startActivity(Intent.createChooser(view, null))
            result.success(null)
        } catch (error: Exception) {
            result.error("open", error.message, null)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (keep(intent)) channel?.invokeMethod("arrived", null)
    }

    private fun keep(intent: Intent): Boolean {
        val isShare = intent.action == Intent.ACTION_SEND ||
            intent.action == Intent.ACTION_SEND_MULTIPLE
        if (isShare) pending = intent
        return isShare
    }

    @Suppress("DEPRECATION")
    private fun urisOf(share: Intent): List<Uri> =
        if (share.action == Intent.ACTION_SEND_MULTIPLE) {
            share.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM).orEmpty()
        } else {
            listOfNotNull(share.getParcelableExtra<Uri>(Intent.EXTRA_STREAM))
        }

    private fun copy(share: Intent): Map<String, Any> {
        val files = urisOf(share).mapNotNull { copyOne(it) }
        return mapOf("files" to files)
    }

    private fun copyOne(uri: Uri): Map<String, Any>? {
        // Never a path into this app's own private files
        val isOurs = uri.authority?.startsWith(packageName) == true
        if (uri.scheme != "content" || isOurs) return null
        return try {
            // Only the last part, so a name can't point outside the folder
            val name = File(nameOf(uri)).name
            val folder = File(cacheDir, "shared/${UUID.randomUUID()}").apply { mkdirs() }
            val target = File(folder, name)
            contentResolver.openInputStream(uri)!!.use { input ->
                target.outputStream().use { input.copyTo(it) }
            }
            mapOf("name" to name, "path" to target.path, "size" to target.length())
        } catch (error: Exception) {
            null
        }
    }

    private fun nameOf(uri: Uri): String {
        val columns = arrayOf(OpenableColumns.DISPLAY_NAME)
        contentResolver.query(uri, columns, null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) cursor.getString(0)?.let { return it }
        }
        return "Shared file"
    }
}
