package com.example

import android.annotation.SuppressLint
import android.content.res.AssetManager
import android.os.Bundle
import android.view.ViewGroup
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.enableEdgeToEdge
import java.io.InputStream

class MainActivity : ComponentActivity() {
  private var webView: WebView? = null

  @SuppressLint("SetJavaScriptEnabled")
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()

    try {
      java.io.File(cacheDir, "WebView/Default/HTTP Cache/Code Cache/wasm").mkdirs()
      java.io.File(cacheDir, "WebView/Default/HTTP Cache/Code Cache/js").mkdirs()
    } catch (_: Exception) {
    }

    val view = WebView(this).apply {
      layoutParams = ViewGroup.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
      setLayerType(android.view.View.LAYER_TYPE_SOFTWARE, null)
      settings.javaScriptEnabled = true
      settings.domStorageEnabled = true
      settings.loadWithOverviewMode = true
      settings.useWideViewPort = true
      settings.allowFileAccess = true
      settings.allowContentAccess = true
      settings.cacheMode = android.webkit.WebSettings.LOAD_DEFAULT

      webViewClient = object : WebViewClient() {
        override fun shouldInterceptRequest(
          view: WebView?,
          request: WebResourceRequest?
        ): WebResourceResponse? {
          val url = request?.url ?: return null
          val path = url.path ?: "/"
          return getAssetResponse(assets, path)
        }
      }

      webChromeClient = WebChromeClient()
      loadUrl("http://localhost:3000/dashboard")
    }

    webView = view
    setContentView(view)
  }

  override fun onDestroy() {
    webView?.destroy()
    webView = null
    super.onDestroy()
  }

  private fun getAssetResponse(assets: AssetManager, path: String): WebResourceResponse? {
    var cleanPath = path.removePrefix("/")
    if (cleanPath.isEmpty() || cleanPath == "/") {
      cleanPath = "dashboard.html"
    }

    val candidates = mutableListOf<String>()

    // Direct path
    candidates.add(cleanPath)

    // Map _next/ to next_assets/ for AAPT underscore compatibility
    if (cleanPath.startsWith("_next/")) {
      candidates.add(cleanPath.replaceFirst("_next/", "next_assets/"))
    }

    if (!cleanPath.contains(".")) {
      candidates.add("$cleanPath.html")
      candidates.add("$cleanPath/index.html")
    }

    for (candidate in candidates) {
      try {
        val stream: InputStream = assets.open(candidate)
        val mime = getMimeType(candidate)
        val response = WebResourceResponse(mime, "UTF-8", stream)
        response.responseHeaders = mapOf(
          "Access-Control-Allow-Origin" to "*",
          "Cache-Control" to "no-cache"
        )
        return response
      } catch (_: Exception) {
      }
    }

    if (!cleanPath.startsWith("_next/") && !cleanPath.startsWith("next_assets/")) {
      try {
        val stream: InputStream = assets.open("dashboard.html")
        return WebResourceResponse("text/html", "UTF-8", stream)
      } catch (_: Exception) {
      }
    }

    return null
  }

  private fun getMimeType(path: String): String {
    return when {
      path.endsWith(".html") -> "text/html"
      path.endsWith(".css") -> "text/css"
      path.endsWith(".js") || path.endsWith(".mjs") -> "application/javascript"
      path.endsWith(".json") -> "application/json"
      path.endsWith(".svg") -> "image/svg+xml"
      path.endsWith(".png") -> "image/png"
      path.endsWith(".jpg") || path.endsWith(".jpeg") -> "image/jpeg"
      path.endsWith(".ico") -> "image/x-icon"
      path.endsWith(".woff") -> "font/woff"
      path.endsWith(".woff2") -> "font/woff2"
      path.endsWith(".ttf") -> "font/ttf"
      path.endsWith(".txt") -> "text/plain"
      else -> "application/octet-stream"
    }
  }
}



