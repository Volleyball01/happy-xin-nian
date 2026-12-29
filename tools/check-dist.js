// 检查：构建后真正发布的 dist/ 齐不齐。首页要和根目录 index.html 一样，web/ 里的文件一个不少、内容一致
const fs = require('fs'),
  path = require('path');
const root = path.join(__dirname, '..'),
  read = (...p) => fs.readFileSync(path.join(root, ...p));
const bad = [];
const same = (a, b) => {
  try {
    if (!read(...a).equals(read(...b))) bad.push(b.join('/') + ' 和 ' + a.join('/') + ' 不一样');
  } catch {
    bad.push('缺 ' + b.join('/'));
  }
};
same(['index.html'], ['dist', 'index.html']);
const web = fs.readdirSync(path.join(root, 'web'));
for (const f of web) same(['web', f], ['dist', f]);
for (const i of JSON.parse(read('web', 'manifest.webmanifest')).icons) if (!web.includes(i.src.replace(/^\.?\//, ''))) bad.push('manifest 引用的 ' + i.src + ' 不在 web/');
if (bad.length) {
  console.error('dist/ 不对：\n' + bad.join('\n'));
  process.exit(1);
}
console.log(`dist/ 齐全：首页和 ${web.length} 个附加文件`);
