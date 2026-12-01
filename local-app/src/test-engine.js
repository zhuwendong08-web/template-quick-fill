const E = require('./engine.js');

let pass = 0, fail = 0;
function check(name, actual, expected) {
  const ok = String(actual) === String(expected);
  if (ok) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}\n      期望: ${expected}\n      实际: ${actual}`); }
}
function checkTruthy(name, cond, actual) {
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}  实际: ${actual}`); }
}
function vals(fields, results) {
  const o = {};
  fields.forEach(f => { o[f.name] = results[f.id] ? results[f.id].value : '(空)'; });
  return o;
}

/* ---------------- 用例 1：多语法混排模板 ---------------- */
console.log('\n[用例1] 多语法混排：{{}} 【】 [] ____ （邮箱）');
const t1 = '尊敬的{{姓名}}先生/女士：\n您好！我是【公司】的[职位]，联系电话：____，邮箱：（邮箱）。\n特此函告。\n{{日期}}';
const f1 = E.extractFields(t1);
console.log('  识别字段:', f1.map(f => `${f.name}(${f.type}/${f.confidence}/${f.kind})`).join(' | '));
check('字段数', f1.length, 6);
check('字段名集合', f1.map(f => f.name).sort().join(','), ['公司', '姓名', '日期', '职位', '邮箱', '联系电话'].sort().join(','));
check('姓名类型', E.inferType('姓名'), 'name');
check('联系电话类型', E.inferType('联系电话'), 'phone');
check('多次出现的字段合并', (() => {
  const t = '{{姓名}}你好，再次问候{{姓名}}。';
  const f = E.extractFields(t);
  return f.length === 1 && f[0].occurrences.length === 2;
})(), true);

const in1 = '我叫李小明，在杭州云启科技有限公司做产品经理，手机号13912345678，邮箱 liming@yunqi.com，入职时间2026年3月1日';
const r1 = E.autoFill(f1, in1);
console.log('  匹配结果:', vals(f1, r1));
check('姓名', vals(f1, r1)['姓名'], '李小明');
check('公司', vals(f1, r1)['公司'], '杭州云启科技有限公司');
check('职位', vals(f1, r1)['职位'], '产品经理');
check('联系电话', vals(f1, r1)['联系电话'], '13912345678');
check('邮箱', vals(f1, r1)['邮箱'], 'liming@yunqi.com');
checkTruthy('日期字段取到输入中的日期（已知行为：取第一个日期，用户可改）', /^\d{4}年\d{1,2}月\d{1,2}日$/.test(vals(f1, r1)['日期']), vals(f1, r1)['日期']);

/* ---------------- 用例 2：纯表单模板（标签后为空） ---------------- */
console.log('\n[用例2] 表单模板：标签冒号后为空');
const t2 = '姓名：\n性别：\n出生日期：\n身份证号：\n联系电话：\n通讯地址：';
const f2 = E.extractFields(t2);
console.log('  识别字段:', f2.map(f => `${f.name}(${f.type})`).join(' | '));
check('字段数', f2.length, 6);
const in2 = '姓名：王芳\n性别：女\n出生日期：1995-08-12\n身份证号：330102199508120012\n联系电话：13800138000\n通讯地址：浙江省杭州市西湖区文三路100号';
const r2 = E.autoFill(f2, in2);
console.log('  匹配结果:', vals(f2, r2));
check('姓名', vals(f2, r2)['姓名'], '王芳');
check('性别', vals(f2, r2)['性别'], '女');
check('出生日期', vals(f2, r2)['出生日期'], '1995-08-12');
check('身份证号', vals(f2, r2)['身份证号'], '330102199508120012');
check('联系电话', vals(f2, r2)['联系电话'], '13800138000');
check('通讯地址', vals(f2, r2)['通讯地址'], '浙江省杭州市西湖区文三路100号');

/* ---------------- 用例 3：无标签自由文本 ---------------- */
console.log('\n[用例3] 自由文本（无标签）');
const t3 = '甲方：【甲方】  乙方：{{乙方}}\n合同编号：____\n合同金额：____元\n签订日期：____';
const f3 = E.extractFields(t3);
console.log('  识别字段:', f3.map(f => `${f.name}(${f.type})`).join(' | '));
checkTruthy('识别出合同编号/金额/日期', f3.length >= 4, f3.length);
const in3 = '这次和北京华信科技有限公司签的，合同号 HT-2026-0912，合同金额 128000元，2026年5月20日签的';
const r3 = E.autoFill(f3, in3);
console.log('  匹配结果:', vals(f3, r3));
check('甲方/乙方取到企业名', vals(f3, r3)['甲方'] === '(空)' ? vals(f3, r3)['乙方'] : vals(f3, r3)['甲方'], '北京华信科技有限公司');
check('合同编号', vals(f3, r3)['合同编号'], 'HT-2026-0912');
check('合同金额', vals(f3, r3)['合同金额'], '128000元');
check('签订日期', vals(f3, r3)['签订日期'], '2026年5月20日');

/* ---------------- 用例 4：误识别防护 ---------------- */
console.log('\n[用例4] 误识别防护');
const t4 = '任务清单：\n- [x] 已完成项\n- [ ] 待办项\n详见[文档](https://example.com/a)\n价格区间 100-200 元\nJSON: {"a":1,"b":2}';
const f4 = E.extractFields(t4);
console.log('  识别字段:', f4.map(f => f.name).join(' | ') || '(无)');
checkTruthy('不把复选框/链接/数字当成字段', f4.length === 0, JSON.stringify(f4.map(f => f.name)));

/* ---------------- 用例 5：渲染与未填提示 ---------------- */
console.log('\n[用例5] 渲染');
const t5 = '尊敬的{{姓名}}：您好！{{日期}}';
const f5 = E.extractFields(t5);
const r5 = E.autoFill(f5, '姓名：李小明');
const plain = E.renderPlain(t5, f5, r5);
checkTruthy('纯文本渲染包含填充值', plain.indexOf('李小明') >= 0, plain);
checkTruthy('未填位置保留原占位符', plain.indexOf('{{日期}}') >= 0, plain);
const h = E.renderHtml(t5, f5, r5);
checkTruthy('HTML 渲染含高亮标记', h.html.indexOf('tk-fill') >= 0, h.html.slice(0, 80));
check('未填计数', E.renderHtml(t5, f5, r5).unfilled, 1);
check('模板错位时不会渲染出脏数据', E.renderPlain('完全不同的模板内容', f1, r1), '完全不同的模板内容');

/* ---------------- 用例 6：特殊语法 ---------------- */
console.log('\n[用例6] 特殊语法与边界');
const f6 = E.extractFields('{{ user_name }} / ${订单号} / <<备注>> / 【金额】');
console.log('  识别字段:', f6.map(f => f.name).join(' | '));
checkTruthy('四种语法均识别', f6.length === 4, f6.length);
check('去空格字段名', f6[0].name, 'user_name');
const r6 = E.autoFill(f6, '订单号：SO2026001，金额 3500元，用户名字：张三，备注：尽快处理');
console.log('  匹配结果:', vals(f6, r6));
check('订单号', vals(f6, r6)['订单号'], 'SO2026001');

/* ---------------- 用例 7：相似度 ---------------- */
console.log('\n[用例7] 名称相似度');
checkTruthy('姓名 vs 名字', E.nameScore('姓名', '名字') >= 0.9, E.nameScore('姓名', '名字'));
checkTruthy('联系电话 vs 手机号', E.nameScore('联系电话', '手机号') >= 0.9, E.nameScore('联系电话', '手机号'));
checkTruthy('公司名称 vs 单位名称', E.nameScore('公司名称', '单位名称') >= 0.85, E.nameScore('公司名称', '单位名称'));
checkTruthy('不相关字段低分', E.nameScore('姓名', '合同金额') < 0.4, E.nameScore('姓名', '合同金额'));

/* ---------------- 用例 8：真实长模板 ---------------- */
console.log('\n[用例8] 真实通知模板');
const t8 = `关于【项目名称】上线的通知

各位同事：

经研究决定，{{项目名称}} 将于 ____ 正式上线，负责人为【负责人】，\n联系电话：____，邮箱：（邮箱）。\n\n特此通知。\n\n${'运营中心'}\n____年__月__日`;
const f8 = E.extractFields(t8);
console.log('  识别字段:', f8.map(f => `${f.name}(${f.type})`).join(' | '));
const in8 = '负责「星火计划」这个项目，负责人是我，我叫陈思远，分机电话 0571-88886666，邮箱 chensy@corp.cn，2026年6月1日上线';
const r8 = E.autoFill(f8, in8);
console.log('  匹配结果:', vals(f8, r8));
checkTruthy('负责人识别为陈思远', vals(f8, r8)['负责人'] === '陈思远', vals(f8, r8)['负责人']);


/* ---------------- 用例 9：空白标签不被占位符/虚词污染 ---------------- */
console.log('\n[用例9] 空白处标签推断');
const t9 = '尊敬的{{姓名}}：\n贵司【公司】拟于____年__月__日签署，金额：____元，联系人：（姓名）。';
const f9 = E.extractFields(t9);
console.log('  识别字段:', f9.map(f => `${f.name}(${f.type})`).join(' | '));
check('无“贵司【公司】拟于”这类脏字段', f9.filter(f => /贵司|拟于/.test(f.name)).length, 0);
checkTruthy('日期空被识别为 date 类型', f9.some(f => f.type === 'date'), f9.map(f => f.type).join(','));
const r9 = E.autoFill(f9, '姓名：张伟，公司：上海云知网络科技有限公司，2026年2月10日签署，金额 98000元');
console.log('  匹配结果:', vals(f9, r9));
check('日期填充', f9.filter(f => f.type === 'date').map(f => vals(f9, r9)[f.name]).join(''), '2026年2月10日');

/* ---------------- 用例 10：单位重复 ---------------- */
console.log('\n[用例10] 模板自带单位时不重复');
const t10 = '合同金额：____元，签署日期：____年__月__日';
const f10 = E.extractFields(t10);
const r10 = E.autoFill(f10, '金额 98000元，2026年2月10日');
const out10 = E.renderPlain(t10, f10, r10);
console.log('  渲染:', out10);
checkTruthy('不出现「元元」', out10.indexOf('元元') < 0, out10);
checkTruthy('不出现「日日」', out10.indexOf('日日') < 0, out10);

console.log(`\n=== 结果：通过 ${pass}，失败 ${fail} ===`);
process.exit(fail ? 1 : 0);