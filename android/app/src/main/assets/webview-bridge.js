// 注入到每个页面的补丁：WebView 里 blob:/data: 下载不会触发系统下载器，
// 这里把它们转成 base64 交给原生侧写入「下载」目录。
// 主要服务于：设置里的备份导出、应用市场导出 zip 等。
(function () {
  if (window.__avpBridgeInstalled) return;
  window.__avpBridgeInstalled = true;

  function save(name, mime, base64) {
    try {
      if (window.AVP && window.AVP.saveBase64Data) {
        window.AVP.saveBase64Data(name, mime, base64);
      }
    } catch (e) {
      // 忽略：原生侧不可用时退回浏览器默认行为
    }
  }

  function saveBlobUrl(url, name) {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", url, true);
    xhr.responseType = "blob";
    xhr.onload = function () {
      var blob = xhr.response;
      if (!blob) return;
      var reader = new FileReader();
      reader.onload = function () {
        var result = String(reader.result || "");
        var idx = result.indexOf(",");
        save(name, blob.type || "application/octet-stream", idx >= 0 ? result.slice(idx + 1) : "");
      };
      reader.readAsDataURL(blob);
    };
    xhr.send();
  }

  document.addEventListener(
    "click",
    function (event) {
      var node = event.target;
      var anchor = node && node.closest ? node.closest("a[download]") : null;
      if (!anchor) return;
      var href = anchor.getAttribute("href") || "";
      var name = anchor.getAttribute("download") || "download";

      if (href.indexOf("blob:") === 0) {
        event.preventDefault();
        event.stopPropagation();
        saveBlobUrl(href, name);
        return;
      }

      if (href.indexOf("data:") === 0) {
        var match = /^data:([^;,]*)(;base64)?,([\s\S]*)$/.exec(href);
        if (!match || !match[2]) return;
        event.preventDefault();
        event.stopPropagation();
        save(name, match[1] || "application/octet-stream", match[3]);
      }
    },
    true
  );

  // 有些导出走 window.open(blobUrl)
  var originalOpen = window.open;
  window.open = function (url) {
    if (typeof url === "string" && url.indexOf("blob:") === 0) {
      saveBlobUrl(url, "download");
      return null;
    }
    return originalOpen.apply(window, arguments);
  };
})();
