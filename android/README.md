# Android WebView 壳（打 APK 用）

给 AI 虚拟手机套一个安卓外壳：桌面上一个图标，点开全屏进入你的实例，没有地址栏、不需要装浏览器。

## 先说清楚一件事

这个壳**不是把源码打进 APK**。它内部是一个 WebView，加载你自己部署的实例地址。所以：

- 需要你先把实例部署好，拿到 https 地址；
- 手机需要联网；
- `app/api/**` 那些服务端接口（生图代理、网易云代理、Tripo、账号、便签墙、游戏大厅、应用市场、黑市……）仍然跑在你的服务器上，不在 APK 里；
- **不需要装 Chrome 或任何浏览器**——WebView 用的是系统自带渲染组件，用户看不到浏览器界面。

想完全离线自带后端，得把项目改成静态导出并砍掉全部 API 路由，那是另一件事。

## 前置：先部署实例

1. 把仓库部署到 Netlify / Vercel（选 main 分支，构建设置默认）；
2. 平台后台加环境变量 `NEXT_PUBLIC_SELF_HOSTED_MODE=true`；
3. 确认部署后的 https 地址能在手机上打开。

## 目录结构

```
android/
├── settings.gradle.kts
├── build.gradle.kts
├── gradle.properties
├── gradle/wrapper/gradle-wrapper.properties
└── app/
    ├── build.gradle.kts
    ├── proguard-rules.pro
    └── src/
        ├── main/
        │   ├── AndroidManifest.xml
        │   ├── assets/
        │   │   ├── offline.html          # 加载失败时的兜底页
        │   │   └── webview-bridge.js     # blob 下载补丁
        │   ├── java/com/aivirtualphone/app/
        │   │   ├── App.kt
        │   │   ├── Config.kt             # ← 改这里
        │   │   ├── AndroidBridge.kt      # 网页 ↔ 原生的 JS 接口
        │   │   └── MainActivity.kt       # 壳主体
        │   └── res/...
        └── debug/                        # debug 包专用配置（放开 http）
```

## 第一步：改地址

打开 `app/src/main/java/com/aivirtualphone/app/Config.kt`：

```kotlin
const val APP_URL = "https://your-domain.com"   // 换成你的实例地址
const val HIDE_SYSTEM_BARS = false              // true = 沉浸式全屏
```

- `APP_URL` 必须填完整地址，带 `https://`。填了之后，同域名的跳转留在壳内，跳到别的域名会自动交给系统浏览器。
- `HIDE_SYSTEM_BARS`：`false` 时保留真实状态栏和导航栏（安全）；`true` 时全屏沉浸，从屏幕边缘滑动可临时唤出系统栏。想更像一台独立手机就用 `true`。

想改 App 名字：`app/src/main/res/values/strings.xml` 里的 `app_name`。
想改包名：`app/build.gradle.kts` 里的 `namespace` / `applicationId`，同时改 Kotlin 目录名和 `package` 声明。

## 第二步：编译

### 用 Android Studio（推荐）

1. 装 Android Studio（Hedgehog 或更新）+ Android SDK 34；
2. `File → Open`，选 `android/` 这个目录（不是仓库根目录）；
3. 等 Gradle Sync 完；
4. 手机开 USB 调试连上，点 ▶ Run 直接装到手机；
5. 要出正式包：`Build → Generate Signed Bundle / APK → APK`，第一次需要新建密钥库（keystore），记住密码和别名，之后升级还得用同一个。

Android Studio 会自动补齐 Gradle Wrapper，仓库里没提交 `gradle-wrapper.jar`（二进制文件不便走文本提交）。

### 命令行

需要 JDK 17 + Android SDK 34，并且 `ANDROID_HOME` 已配置。

```bash
cd android
gradle wrapper            # 第一次：生成 gradle wrapper（本机装了 gradle 才行）
./gradlew assembleDebug   # 产物 app/build/outputs/apk/debug/app-debug.apk
./gradlew assembleRelease # 正式包，需要先配签名
```

正式包签名：在 `app/build.gradle.kts` 的 `android {}` 里加 `signingConfigs`，或者用 Android Studio 的向导生成，别把 keystore 和密码提交进仓库。

## 第三步：装到手机

1. `adb install -r app-debug.apk`，或把 apk 传到手机点开安装（需允许「安装未知来源应用」）；
2. 打开 App → 应该直接进入你的实例；
3. 先做数据迁移，见下。

**调试阶段一定先装 debug 包**：它允许明文 http（能连本地 dev server），并且可以用电脑 Chrome 打开 `chrome://inspect` 远程调试 WebView 里的页面。

## 数据迁移（最容易出事的一步）

WebView 的存储和手机浏览器**完全隔离**。你原来在浏览器 / PWA 里的角色卡、聊天记录、世界书一个字都不会跟过来。

正确顺序：

1. 在**旧环境**（浏览器/PWA）里打开「设置」→ 导出备份，把文件存到手机；
2. 装好壳，进「设置」→ 导入备份；
3. 以后备份/换机都以壳内为准。

壳里做了 blob 下载补丁（`assets/webview-bridge.js`）：导出时生成的文件会走原生侧写进系统「下载」目录，而不是静默失败。如果导出没反应，看一眼「下载」文件夹，或者装 debug 包接 `chrome://inspect` 看控制台。

## 已知限制（别踩）

- **没有 Service Worker**：PWA 的离线缓存、加入桌面、后台推送在 WebView 里都不工作，等同于普通网页。
- **必须联网**：断网就是兜底页（可以点「重试」）。
- **语音消息需要麦克风权限**：第一次用会弹权限请求，拒绝后语音功能不可用。
- **文件上传**走系统文件选择器，正常可用。
- **下载**：`http(s)` 链接交给 DownloadManager 存到「下载」目录；`blob:` / `data:` 走补丁转存。
- **minSdk 29**：Android 10 以下装不了（为了用 MediaStore 干净地写文件）。
- **竖屏锁定**：manifest 里 `screenOrientation="portrait"`，要横屏删掉这行。
- **系统字体缩放不生效**：代码里 `textZoom = 100` 锁死了，否则虚拟手机的排版会被撑坏。
- **登录态**：Cookie 和 IndexedDB 都独立于浏览器，等于一个全新设备。

## 之后可以加的

- **系统级悬浮窗**（浮在微信/抖音上面）：需要 `SYSTEM_ALERT_WINDOW` 权限 + 前台 Service + `TYPE_APPLICATION_OVERLAY`，跟现在这个 Activity 壳是两套东西，得单独加。先把这里的壳跑通再动。
- **PWA 捷径 / 深链**：给 Activity 加 `intent-filter`，让外部链接能直接唤起壳。

（本目录只是把外壳工程放好，产物 APK 需要你在本地用 Android Studio 或 gradle 编译，CI 和构建都发生在你本机。）
