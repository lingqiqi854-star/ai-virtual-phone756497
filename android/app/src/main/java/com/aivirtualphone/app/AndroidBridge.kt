package com.aivirtualphone.app

import android.webkit.JavascriptInterface

/**
 * 暴露给网页的 JS 接口，挂在 window.AVP 上。
 * 用途：WebView 里浏览器原生的 blob 下载不可用，备份导出这类操作必须走这里落盘。
 */
class AndroidBridge(private val activity: MainActivity) {

    @JavascriptInterface
    fun saveBase64Data(fileName: String?, mimeType: String?, base64: String?): Boolean {
        if (base64.isNullOrEmpty()) return false
        return activity.storeDownload(
            fileName = fileName?.takeIf { it.isNotBlank() } ?: "download",
            mimeType = mimeType?.takeIf { it.isNotBlank() } ?: "application/octet-stream",
            base64 = base64,
        )
    }

    @JavascriptInterface
    fun reloadApp() {
        activity.runOnUiThread { activity.reloadApp() }
    }

    @JavascriptInterface
    fun toast(message: String?) {
        if (!message.isNullOrBlank()) activity.showToast(message)
    }
}
