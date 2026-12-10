# WebView 里的 JS 接口通过反射调用，别被混淆掉
-keepclassmembers class com.aivirtualphone.app.AndroidBridge {
    public *;
}
-keepattributes JavascriptInterface
