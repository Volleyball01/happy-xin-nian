// 添加到主屏幕、安装为应用：只在线上（http/https）挂 manifest 和 iPhone 主屏幕图标。
// 双击打开（file://）时不挂，控制台不会因为取不到文件报错；文件缺了游戏也照常运行。
// 不注册 Service Worker，免得玩家卡在旧版本。
if (typeof location !== 'undefined' && /^https?:$/.test(location.protocol)) {
  for (const [rel, href] of [
    ['manifest', './manifest.webmanifest'],
    ['apple-touch-icon', './icon-180.png'],
  ]) {
    const l = document.createElement('link');
    l.rel = rel;
    l.href = href;
    document.head.append(l);
  }
}
