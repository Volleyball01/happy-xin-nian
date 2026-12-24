// 匿名访问统计（Vercel Web Analytics）：只数打开次数和设备类型，不上传游戏进度。
// 只在线上加载；本地双击打开、开发服务器和测试环境都不加载。加载失败不影响游戏
if (typeof location !== 'undefined' && location.protocol === 'https:') {
  const s = document.createElement('script');
  s.defer = true;
  s.src = '/_vercel/insights/script.js';
  document.head.append(s);
}
