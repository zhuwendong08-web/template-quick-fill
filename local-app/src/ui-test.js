/* UI 集成测试：用 jsdom 真实执行页面脚本，模拟用户操作链路 */
const fs = require('fs');
const { JSDOM, VirtualConsole } = require('jsdom');

const FILE = process.argv[2] || '模板快捷套用工具.html';
const html = fs.readFileSync(FILE, 'utf8');

const errors = [];
const jsdomErr = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => jsdomErr.push(e.message.split('\n')[0]));
vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));

const dom = new JSDOM(html, {
  runScripts: 'dangerously',
  url: 'http://localhost/',
  virtualConsole: vc,
  pretendToBeVisual: true
});
const { window } = dom;
const doc = window.document;
window.addEventListener('error', e => errors.push('window.error: ' + e.message + ' @ ' + e.lineno));
window.URL.createObjectURL = () => 'blob:stub';
window.URL.revokeObjectURL = () => {};

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra !== undefined ? '  → ' + extra : '')); }
}
const $ = id => doc.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
function type(el, value) {
  el.value = value;
  el.dispatchEvent(new window.Event('input', { bubbles: true }));
}
function click(el) {
  el.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
}

(async function run() {
  console.log('[1] 首屏加载');
  ok('页面无 JS 异常', errors.length === 0, JSON.stringify(errors));
  ok('默认示例已识别出字段', doc.querySelectorAll('#fieldList .frow').length > 0,
    doc.querySelectorAll('#fieldList .frow').length);
  ok('初始预览按设计全部标为待填（无已填高亮）',
    $('preview').innerHTML.indexOf('tk-empty') >= 0 && $('preview').innerHTML.indexOf('tk-fill') < 0,
    $('preview').innerHTML.slice(0, 60));
  ok('填充率初始为 0%', $('rateNum').textContent === '0', $('rateNum').textContent);

  console.log('[2] 粘贴自定义模板 → 自动识别字段');
  const tpl = '尊敬的{{姓名}}：\n贵司【公司】拟于____年__月__日与我方签署服务协议。\n合同金额：____元，联系人：（姓名），电话____，邮箱____。';
  type($('tpl'), tpl);
  await sleep(500);
  const names = [...doc.querySelectorAll('#fieldList .fname')].map(i => i.value);
  ok('识别字段数量合理', names.length >= 4 && names.length <= 7, names.join(','));
  ok('识别出「姓名」', names.includes('姓名'), names.join(','));
  ok('识别出日期字段', [...doc.querySelectorAll('#fieldList select')].some(s => s.value === 'date'),
    [...doc.querySelectorAll('#fieldList select')].map(s => s.value).join(','));
  ok('无脏字段（贵司/拟于）', !names.some(n => /贵司|拟于/.test(n)), names.join(','));
  ok('字符计数更新', $('charCnt').textContent === tpl.length + ' 字', $('charCnt').textContent);

  console.log('[3] 输入一段话 → 智能匹配');
  type($('source'), '我叫陈静，在杭州云启科技有限公司工作，2026年4月8日签约，合同金额 128000元，电话 13712345678，邮箱 chenjing@yunqi.com');
  click($('btnMatch'));
  await sleep(200);
  const fillVals = [...doc.querySelectorAll('#fillList .fl-in')].map(i => i.value);
  ok('多个字段已自动填入', fillVals.filter(v => v.trim()).length >= 4, JSON.stringify(fillVals));
  ok('人名匹配正确', fillVals.includes('陈静'), JSON.stringify(fillVals));
  ok('公司匹配正确', fillVals.includes('杭州云启科技有限公司'), JSON.stringify(fillVals));
  ok('金额已匹配到（输入框保留原始写法）', fillVals.some(v => v === '128000元'), JSON.stringify(fillVals));
  ok('渲染时未出现「元元」重复', $('preview').textContent.indexOf('元元') < 0, $('preview').textContent.slice(0, 120));
  ok('结果区有高亮填充标记', $('preview').innerHTML.indexOf('tk-fill') >= 0);
  ok('填充率已计算', parseInt($('rateNum').textContent, 10) > 0, $('rateNum').textContent);
  ok('结果文本包含填充值', $('preview').textContent.includes('陈静'), $('preview').textContent.slice(0, 80));
  ok('同一人名多处占位符都填上', ($('preview').innerHTML.match(/tk-fill/g) || []).length >= 2,
    ($('preview').innerHTML.match(/tk-fill/g) || []).length);

  console.log('[4] 逐项手动修改 / 清空单项');
  const firstIn = doc.querySelector('#fillList .fl-in');
  type(firstIn, '手动值ABC');
  await sleep(320);
  ok('手动改值进入预览', $('preview').textContent.includes('手动值ABC'), $('preview').textContent.slice(0, 60));
  type(doc.querySelectorAll('#fillList .fl-in')[1], '');
  await sleep(320);
  ok('清空后出现待补标红', $('preview').innerHTML.indexOf('tk-empty') >= 0);
  ok('未填字段有 missing 样式', [...doc.querySelectorAll('#fillList .fl-in')].some(i => i.className.indexOf('miss') >= 0));

  console.log('[5] 字段管理：改名 / 改类型 / 删除');
  const fnameInput = doc.querySelector('#fieldList .fname');
  type(fnameInput, '客户姓名');
  await sleep(360);
  ok('改名生效并同步到逐项区', [...doc.querySelectorAll('#fillList .fl-name')].some(n => n.textContent.includes('客户姓名')),
    [...doc.querySelectorAll('#fillList .fl-name')].map(n => n.firstChild.textContent).join(','));
  const sel = doc.querySelector('#fieldList select');
  sel.value = 'phone';
  sel.dispatchEvent(new window.Event('change', { bubbles: true }));
  ok('改类型无异常', errors.length === 0, JSON.stringify(errors));
  const before = doc.querySelectorAll('#fieldList .frow').length;
  click(doc.querySelector('#fieldList .del'));
  ok('删除字段生效', doc.querySelectorAll('#fieldList .frow').length === before - 1,
    `${before} → ${doc.querySelectorAll('#fieldList .frow').length}`);

  console.log('[6] 选中文字设为字段');
  type($('tpl'), '甲方：北京示例科技有限公司\n乙方：待定');
  await sleep(450);
  const ta = $('tpl');
  const start = ta.value.indexOf('北京示例科技有限公司');
  ta.setSelectionRange ? ta.setSelectionRange(start, start + 10) : (ta.selectionStart = start, ta.selectionEnd = start + 10);
  click($('btnSelToField'));
  await sleep(50);
  ok('弹出字段命名对话框', $('mask').classList.contains('on'));
  $('dlgName').value = '甲方全称';
  click($('dlgOk'));
  await sleep(450);
  ok('模板中已插入占位符', $('tpl').value.includes('{{甲方全称}}'), $('tpl').value.slice(0, 40));
  ok('新字段出现在字段列表', [...doc.querySelectorAll('#fieldList .fname')].some(i => i.value === '甲方全称'),
    [...doc.querySelectorAll('#fieldList .fname')].map(i => i.value).join(','));

  console.log('[7] 我的模板：保存 / 打开 / 载入');
  click($('btnSaveTpl'));
  await sleep(50);
  $('dlgName').value = '测试模板A';
  click($('dlgOk'));
  await sleep(80);
  const saved = JSON.parse(window.localStorage.getItem('tplquick.templates.v1') || '[]');
  ok('模板已写入本地存储', saved.length === 1 && saved[0].name === '测试模板A', JSON.stringify(saved.map(s => s.name)));
  type($('tpl'), '完全不同的模板{{X}}');
  await sleep(450);
  click($('btnOpenTpl'));
  await sleep(50);
  ok('模板列表非空', doc.querySelectorAll('.tpl-item').length === 1, doc.querySelectorAll('.tpl-item').length);
  click(doc.querySelector('.tpl-item'));
  await sleep(450);
  ok('载入后模板被替换', $('tpl').value.includes('{{甲方全称}}'), $('tpl').value.slice(0, 40));

  console.log('[8] 导出链路');
  let downloads = 0;
  const realCreate = doc.createElement.bind(doc);
  doc.createElement = function (tag) {
    const el = realCreate(tag);
    if (tag === 'a') { const c = el.click.bind(el); el.click = function () { downloads++; }; }
    return el;
  };
  click($('btnTxt'));
  await sleep(60);
  ok('TXT 触发下载', downloads === 1, downloads);
  click($('btnDoc'));
  await sleep(60);
  ok('Word 触发下载', downloads === 2, downloads);
  let printed = false;
  window.print = () => { printed = true; };
  click($('btnPdf'));
  await sleep(60);
  ok('打印/PDF 触发', printed === true);
  click($('btnCopy'));
  await sleep(120);
  ok('复制不抛异常', errors.length === 0, JSON.stringify(errors));
  doc.createElement = realCreate;

  console.log('[9] 示例按钮 / 清空');
  click(doc.querySelector('[data-example="contract"]'));
  await sleep(450);
  ok('合同示例已载入', $('tpl').value.includes('技术服务合同'), $('tpl').value.slice(0, 30));
  ok('示例模板也有字段', doc.querySelectorAll('#fieldList .frow').length > 3,
    doc.querySelectorAll('#fieldList .frow').length);
  click($('btnReset'));
  await sleep(50);
  click($('dlgOk'));
  await sleep(450);
  ok('清空后模板为空', $('tpl').value === '', JSON.stringify($('tpl').value));
  ok('清空后无字段', doc.querySelectorAll('#fieldList .frow').length === 0);

  console.log('[10] 草稿恢复');
  type($('tpl'), '草稿测试{{姓名}}');
  await sleep(500);
  ok('草稿已写入', (window.localStorage.getItem('tplquick.draft.v1') || '').includes('草稿测试'));

  console.log('\n运行时错误：', errors.length ? JSON.stringify(errors) : '无');
  console.log('jsdom 未实现提示（可忽略）：', jsdomErr.length ? JSON.stringify([...new Set(jsdomErr)]) : '无');
  console.log(`\n=== UI 结果：通过 ${pass}，失败 ${fail} ===`);
  process.exit(fail || errors.length ? 1 : 0);
})().catch(e => { console.error('测试脚本异常：', e); process.exit(2); });