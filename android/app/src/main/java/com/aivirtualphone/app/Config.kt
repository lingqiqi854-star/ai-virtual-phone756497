package com.aivirtualphone.app

/**
 * 只改这里就行。
 */
object Config {

    /**
     * 你部署好的实例地址。必须是 https（除非愿意改 debug 包的明文开关）。
     * 例：https://my-phone.vercel.app
     */
    const val APP_URL = "https://your-domain.com"

    /**
     * true = 沉浸式全屏，隐藏真实状态栏 / 导航栏（更像一台独立手机）。
     * false = 保留系统状态栏和导航栏，比较安全。
     * 沉浸式模式下，从屏幕边缘滑动可以临时唤出系统栏。
     */
    const val HIDE_SYSTEM_BARS = false

    /** 允许在壳内跳转的域名；留空则从 APP_URL 自动推导 */
    val extraAllowedHosts: Set<String> = emptySet()
}
