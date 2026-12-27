// 检查：毛笔字体内嵌在网页里（vite.config.mjs 的 brushFont），断网也能显示
const { readFileSync } = require('node:fs');
module.exports = ({ ok, eq }) => [
  [
    '字体：毛笔字内嵌在网页里，不从外面加载样式或脚本',
    () => {
      const html = readFileSync(process.argv[2] || 'index.html', 'utf8');
      const head = html.slice(0, html.indexOf('</head>'));
      const m = head.match(/@font-face\{font-family:'Ma Shan Zheng'[^}]*url\(data:font\/woff2;base64,([A-Za-z0-9+/=]+)\)/);
      ok(m, '有内嵌字体');
      eq(Buffer.from(m[1], 'base64').toString('latin1', 0, 4), 'wOF2', '字体格式');
      ok(m[1].length > 3e5, '字没收全');
      ok(!/<(link|script)[^>]+(href|src)=["']?(https?:)?\/\//i.test(html), '有外部资源');
      ok(!html.includes('fonts.googleapis.com'), '还在用 Google Fonts');
    },
  ],
];
