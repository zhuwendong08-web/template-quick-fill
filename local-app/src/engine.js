/* ===========================================================
 * 模板快捷套用工具 · 核心引擎（纯函数，可在浏览器与 Node 中运行）
 * 职责：① 解析模板结构、识别待填位置  ② 解析用户输入并匹配到字段
 * =========================================================== */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.TplEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ---------- 常用姓氏（用于人名识别校验） ---------- */
  var SURNAMES =
    '赵钱孙李周吴郑王冯陈褚蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏水窦章云苏潘葛奚范彭郎鲁韦昌马苗凤花方俞任袁柳鲍史唐费廉岑薛雷贺倪汤滕殷罗毕郝邬安常乐于时傅皮卞齐康伍余元卜顾孟平黄和穆萧尹姚邵湛汪祁毛禹狄米贝明臧计伏成戴谈宋茅庞熊纪舒屈项祝董梁杜阮蓝闵席季麻强贾路娄危江童颜郭梅盛林刁钟徐邱骆高夏蔡田樊胡凌霍虞万支柯管卢莫房裘缪干解应宗丁宣邓郁单杭洪包诸左石崔吉龚程邢滑裴陆荣翁荀羊惠甄曲封芮羿储靳汲松井段富巫乌焦巴弓牧隗山谷车侯全班仰秋仲伊宫宁仇栾暴甘厉戎祖武符刘景詹束龙叶幸司韶黎蓟薄印宿白怀蒲邰从鄂索咸籍赖卓蔺屠蒙池乔阴胥能苍双闻莘党翟谭贡劳逮姬申扶堵冉宰郦雍桑桂濮牛寿通边扈燕冀郑浦尚农温别庄晏柴瞿阎充慕连茹习宦艾鱼容向古易慎戈廖庾终暨居衡步都耿满弘匡国文寇广禄阙东欧殳沃利蔚越隆师巩聂晁勾敖融冷訾辛阚那简饶空曾毋沙养鞠须丰巢关蒯相查后荆红游竺权逮盖益桓公';
  var SURNAME_SET = {};
  for (var i = 0; i < SURNAMES.length; i++) SURNAME_SET[SURNAMES.charAt(i)] = true;

  /* ---------- 字段语义类型 ---------- */
  var TYPES = {
    text:     { label: '文本', color: '#64748b' },
    name:     { label: '人名', color: '#7c3aed' },
    entity:   { label: '单位', color: '#0891b2' },
    phone:    { label: '电话', color: '#0d9488' },
    email:    { label: '邮箱', color: '#2563eb' },
    idcard:   { label: '证件号', color: '#b45309' },
    date:     { label: '日期', color: '#c026d3' },
    money:    { label: '金额', color: '#ca8a04' },
    gender:   { label: '性别', color: '#db2777' },
    age:      { label: '年龄', color: '#ea580c' },
    address:  { label: '地址', color: '#16a34a' },
    school:   { label: '学校', color: '#4338ca' },
    major:    { label: '专业', color: '#9333ea' },
    degree:   { label: '学历', color: '#0e7490' },
    position: { label: '职位', color: '#be123c' },
    account:  { label: '账号', color: '#166534' },
    code:     { label: '编号', color: '#57534e' },
    quantity: { label: '数量', color: '#a16207' },
    url:      { label: '网址', color: '#1d4ed8' },
    remark:   { label: '备注', color: '#6b7280' }
  };

  /* 字段名关键词 → 语义类型（按优先级从上到下） */
  var TYPE_KEYWORDS = [
    ['phone',    ['电话', '手机', '手机号', '联系电话', '联系方式', '座机', '联系电话号码', '电话号码', 'tel', 'phone', 'mobile']],
    ['email',    ['邮箱', '电子邮件', '电子信箱', '邮件地址', 'email', 'mail', 'e-mail']],
    ['idcard',   ['身份证', '身份证号', '身份证号码', '证件号', '证件号码', '护照号', '统一社会信用代码', '税号']],
    ['date',     ['日期', '时间', '年月日', '签署日', '签订日', '生效日', '到期日', '出生日期', '生日', 'date', 'deadline', '期限']],
    ['money',    ['金额', '价格', '总价', '单价', '费用', '款项', '价款', '报酬', '工资', '薪水', '预算', '合计', '小写金额', '大写金额', 'amount', 'price']],
    ['gender',   ['性别', 'gender', 'sex']],
    ['age',      ['年龄', '年纪', 'age']],
    ['address',  ['地址', '住址', '所在地', '通讯地址', '联系地址', '收货地址', '办公地址', '户籍地', '籍贯', 'address']],
    ['school',   ['学校', '院校', '毕业院校', '母校', '就读学校', 'school', 'university']],
    ['major',    ['专业', '所学专业', 'major']],
    ['degree',   ['学历', '学位', '最高学历', 'degree', 'education']],
    ['position', ['职位', '职务', '岗位', '职称', '头衔', 'position', 'title']],
    ['account',  ['账号', '帐号', '账户', '卡号', '银行卡', '开户行', '开户银行', '收款账户', 'account']],
    ['url',      ['网址', '网站', '链接', '主页', 'url', 'website', 'link']],
    ['code',     ['编号', '序号', '单号', '合同号', '订单号', '工号', '批次号', '流水号', 'code', 'no', 'number']],
    ['quantity', ['数量', '件数', '个数', '份数', '人数', '台数', '数量合计', 'quantity', 'qty']],
    ['name',     ['姓名', '名字', '真实姓名', '申请人', '本人', '法定代表人', '法人代表', '联系人', '经办人', '代理人', '收款人', '收件人', '签署人', '签字', '签名', '开户人', '户名', '负责人', '学生姓名', '客户姓名', 'name']],
    ['entity',   ['公司', '单位', '企业', '机构', '组织', '主体', '甲方', '乙方', '丙方', '买方', '卖方', '供方', '需方', '委托方', '受托方', '学校名称', '店铺', '部门', 'company']],
    ['remark',   ['备注', '说明', '其他', '补充', '事由', '原因', '内容', '摘要', 'remark', 'note', 'memo']]
  ];

  /* 同义词组：用于字段名与用户输入标签的模糊对应 */
  var SYNONYMS = [
    ['姓名', '名字', '真名', '称呼', '人名', 'name', '名称'],
    ['电话', '手机', '手机号', '联系电话', '联系方式', '号码', 'tel', 'phone', 'mobile'],
    ['邮箱', '邮件', 'email', 'mail', '电子邮箱', '电子信箱'],
    ['公司', '单位', '企业', '机构', '公司名称', '单位名称', '甲方', '乙方', 'company'],
    ['地址', '住址', '所在地', '详细地址', '通讯地址', '联系地址', 'address'],
    ['日期', '时间', '年月日', 'date', '日期时间'],
    ['金额', '价格', '总价', '费用', '款项', '价款', 'amount', 'price', '钱'],
    ['性别', 'gender', 'sex'],
    ['年龄', '年纪', 'age', '岁数'],
    ['身份证', '身份证号', '身份证号码', '证件号', '证件号码', 'idcard', 'id'],
    ['职位', '职务', '岗位', '头衔', 'position', 'title'],
    ['学历', '学位', 'degree', 'education'],
    ['学校', '院校', '毕业院校', 'school', '大学'],
    ['专业', '所学专业', 'major'],
    ['账号', '账户', '卡号', 'account'],
    ['编号', '序号', '单号', 'code', 'no'],
    ['数量', '件数', '个数', 'quantity', 'qty'],
    ['网址', '网站', '链接', 'url', 'website'],
    ['备注', '说明', '补充', 'remark', 'note']
  ];
  var SYN_MAP = {}; // 词 -> 组内所有词
  SYNONYMS.forEach(function (group) {
    group.forEach(function (w) {
      SYN_MAP[w] = SYN_MAP[w] || [];
      group.forEach(function (w2) { if (w2 !== w && SYN_MAP[w].indexOf(w2) < 0) SYN_MAP[w].push(w2); });
    });
  });

  /* 不应当被当作「待填字段」的词 */
  var NON_FIELD = ['盖章', '公章', '签字', '签名', '手印', '必填', '选填', '可选', '示例', '样例', '说明仅作参考', '略', '此处', '如有', '注'];

  /* 识别人名时的停用词 */
  var NAME_STOP = ['公司', '单位', '电话', '邮箱', '地址', '日期', '金额', '备注', '姓名', '性别', '年龄', '你好', '谢谢',
    '我们', '你们', '他们', '自己', '今天', '明天', '现在', '然后', '可以', '已经', '北京', '上海', '广州', '深圳',
    '杭州', '大学', '学院', '中学', '先生', '女士', '小姐', '经理', '主管', '总监', '工程', '项目', '产品', '服务',
    '合同', '协议', '通知', '内容', '以上', '如下', '以下', '合作', '欢迎', '联系', '微信', '工作', '时间', '问题',
    '需要', '进行', '通过', '因为', '所以', '如果', '但是', '而且', '这里', '那里', '什么', '怎么', '姓名是'];

  /* ============ 工具函数 ============ */
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\s\u3000]+/g, '')
      .replace(/[：:；;，,。\.、\/\\|]+$/g, '')
      .replace(/^[：:；;，,。\.、\/\\|]+/g, '')
      .toLowerCase();
  }

  function stripHint(rawName) {
    var name = String(rawName || '');
    var hint = '';
    var m = name.match(/[（(]([^（()）]{1,30})[)）]\s*$/);
    if (m) { hint = m[1].trim(); name = name.slice(0, m.index); }
    name = name.replace(/^(请填写|请填|填写|请输入|输入|此处填写|此处|待填|填空|填写内容)[:：\s]*/, '');
    name = name.replace(/^(以下|下列)?\s*/, '');
    name = name.replace(/[\s\u3000]+/g, '');
    name = name.replace(/[：:；;，,。\.、\/\\]+$/g, '');
    name = name.replace(/^[【\[{(（<]+/, '').replace(/[】\]})）>]+$/, '');
    return { name: name.trim(), hint: hint };
  }

  function isNonField(name) {
    var n = norm(name);
    if (!n) return true;
    for (var i = 0; i < NON_FIELD.length; i++) {
      if (n === norm(NON_FIELD[i])) return true;
    }
    return false;
  }

  /* ============ ① 模板解析：识别待填位置 ============ */
  function extractFields(template, options) {
    var opt = Object.assign({
      mustache: true,
      dollar: true,
      angle: true,
      cjkBracket: true,      // 【】
      squareBracket: true,   // []
      blank: true,           // ____ / ＿＿＿
      colonEmpty: true,      // 姓名：
      parenKeyword: true,    // （姓名）此类只在内部为已知字段词时识别
      singleBrace: false     // {字段} 默认关闭（易与代码/JSON 冲突）
    }, options || {});

    var text = String(template || '');
    var cands = [];
    var m;

    function pushCand(start, end, raw, inner, kind, priority, conf) {
      var info = stripHint(inner);
      var name = info.name || inner;
      if (isNonField(name)) return;
      if (!name || name.length > 40) return;
      cands.push({
        start: start, end: end, raw: raw, name: name, hint: info.hint,
        kind: kind, priority: priority, conf: conf
      });
    }

    // 1) {{字段}}
    if (opt.mustache) {
      var re = /\{\{([^{}\n]{1,40})\}\}/g;
      while ((m = re.exec(text))) pushCand(m.index, m.index + m[0].length, m[0], m[1], 'mustache', 100, 'high');
    }
    // 2) ${字段}
    if (opt.dollar) {
      var re2 = /\$\{([^{}\n]{1,40})\}/g;
      while ((m = re2.exec(text))) pushCand(m.index, m.index + m[0].length, m[0], m[1], 'dollar', 96, 'high');
    }
    // 3) <<字段>>
    if (opt.angle) {
      var re3 = /<<([^<>\n]{1,40})>>/g;
      while ((m = re3.exec(text))) pushCand(m.index, m.index + m[0].length, m[0], m[1], 'angle', 92, 'high');
    }
    // 4) 【字段】
    if (opt.cjkBracket) {
      var re4 = /【([^【】\n]{1,30})】/g;
      while ((m = re4.exec(text))) pushCand(m.index, m.index + m[0].length, m[0], m[1], 'cjkBracket', 86, 'high');
    }
    // 5) [字段]
    if (opt.squareBracket) {
      var re5 = /\[([^\[\]\n]{1,40})\]/g;
      while ((m = re5.exec(text))) {
        var inner = m[1];
        var after = text.charAt(m.index + m[0].length);
        if (after === '(' || after === '[') continue;             // markdown 链接 / 图片
        if (/^(\s*[xX✓✔]?\s*|\d+|https?:\/\/.*|url|link)$/.test(inner)) continue; // 复选框 / 序号 / 链接
        if (/^[\d\s\-\.,:]+$/.test(inner)) continue;              // 纯数字与符号
        if (/https?:\/\//.test(inner)) continue;
        pushCand(m.index, m.index + m[0].length, m[0], inner, 'squareBracket', 70, 'medium');
      }
    }
    // 6) 单个 {字段}
    if (opt.singleBrace) {
      var re6 = /(?<!\{)\{([^{}\n]{1,30})\}(?!\})/g;
      while ((m = re6.exec(text))) {
        var inn = m[1];
        if (/^[\d\s\-+|&*\/\\]+$/.test(inn)) continue;
        if (/^[a-z_][a-z0-9_]*$/i.test(inn) && !/[\u4e00-\u9fa5]/.test(inn) && text.length < 40) continue;
        pushCand(m.index, m.index + m[0].length, m[0], inn, 'singleBrace', 60, 'low');
      }
    }
    // 7) 填空横线 ____ ＿＿＿（含 ____年__月__日 组合式日期空）
    if (opt.blank) {
      var re7 = /(_{2,}|＿{2,}|﹍{2,}|—{3,}|–{3,})/g;
      while ((m = re7.exec(text))) {
        var bStart = m.index, bEnd = m.index + m[0].length;
        var dateM = text.slice(bStart).match(/^(_{2,}|＿{2,})\s*年\s*(_{1,}|＿{1,})?\s*月\s*(_{1,}|＿{1,})?\s*日/);
        if (dateM) {
          bEnd = bStart + dateM[0].length;
          var dateLabel = labelBefore(text, bStart);
          cands.push({
            start: bStart, end: bEnd, raw: text.slice(bStart, bEnd),
            name: dateLabel.name || '日期', hint: '日期格式', kind: 'blank-date', priority: 62, conf: 'medium'
          });
          re7.lastIndex = bEnd;
          continue;
        }
        var labelInfo = labelBefore(text, bStart);
        var bname = labelInfo.name, bhint = labelInfo.hint;
        if (!bname) {
          bname = '空白处' + (countKind(cands, 'blank') + 1);
          bhint = contextHint(text, bStart, bEnd);
        }
        if (bname.length > 40) continue;
        cands.push({
          start: bStart, end: bEnd, raw: text.slice(bStart, bEnd),
          name: bname, hint: bhint || '', kind: 'blank', priority: 58, conf: 'medium'
        });
      }
    }
    // 8) 标签后为空（姓名：/ 甲方（盖章）：）
    if (opt.colonEmpty) {
      var re8 = /([^\s\u3000：:【】\[\]{}<>\/\\\n]{1,20})[：:][ \t\u3000]*(?=\n|$)/g;
      var colonHits = [];
      while ((m = re8.exec(text))) {
        var label = m[1];
        if (/^[\d\s\-\.,]+$/.test(label)) continue;
        if (/先生|女士|小姐|亲爱的|大家|各位|同志/.test(label)) continue; // 称谓不是字段
        colonHits.push({ label: label, pos: m.index + m[1].length + 1, at: m.index });
      }
      var formLike = colonHits.length >= 3; // 表单类文档可放宽
      colonHits.forEach(function (hit) {
        var info = stripHint(hit.label);
        var lname = info.name || hit.label;
        if (isNonField(lname)) return;
        var prevNL = text.lastIndexOf('\n', hit.at - 1);
        var lineHead = text.slice(prevNL + 1, hit.at).trim();
        var afterLine = text.slice(hit.at + 1).replace(/^[^\n]*\n/, '');
        var nextLine = (afterLine.split('\n')[0] || '').trim();
        if (/^([-*+•·>]|\d+[.、)])\s+/.test(nextLine)) return; // 后面是列表 → 判定为标题
        if (/^#{1,6}\s/.test(text.slice(prevNL + 1).split('\n')[0])) return;
        if (inferType(lname) === 'text') {
          var limit = formLike ? 10 : 6;
          if (lname.length > limit) return;
          if (/各位|大家|亲爱的|尊敬|关于|如下|以下|注意|事项|清单|目录|通知|总结|要求|原则|说明如下|附件|议程|参会|会议纪要|背景|目标|范围|流程|目录/.test(lname)) return;
          if (hit.pos >= text.length && lineHead === lname + '：') { /* 文档末尾空标签，保留 */ }
        }
        pushCand(hit.pos, hit.pos, '', lname, 'colon', 50, inferType(lname) === 'text' ? 'low' : 'medium');
      });
    }
    // 9) （字段）—— 仅当内部是已知字段词
    if (opt.parenKeyword) {
      var re9 = /[（(]([^（()）\n]{1,12})[)）]/g;
      while ((m = re9.exec(text))) {
        var kw = norm(m[1]);
        if (isKnownFieldWord(kw) && !isNonField(kw)) {
          pushCand(m.index, m.index + m[0].length, m[0], m[1], 'paren', 45, 'low');
        }
      }
    }

    cands.sort(function (a, b) {
      if (b.priority !== a.priority) return b.priority - a.priority;
      if (a.start !== b.start) return a.start - b.start;
      return (b.end - b.start) - (a.end - a.start);
    });

    // 去重叠
    var accepted = [];
    cands.forEach(function (c) {
      for (var i = 0; i < accepted.length; i++) {
        var a = accepted[i];
        if (c.start === c.end) { // 插入型
          if (c.start > a.start && c.start < a.end) return;
          if (c.start === a.start) return;
        } else if (a.start === a.end) {
          if (a.start > c.start && a.start < c.end) return;
          if (a.start === c.start) return;
        } else if (c.start < a.end && a.start < c.end) {
          return;
        }
      }
      accepted.push(c);
    });
    accepted.sort(function (a, b) { return a.start - b.start; });

    // 按字段名归组
    var fields = [];
    var byKey = {};
    accepted.forEach(function (c) {
      var key = norm(c.name) || ('__anon' + c.start);
      var f = byKey[key];
      if (!f) {
        f = byKey[key] = {
          id: 'f' + (fields.length + 1),
          name: c.name,
          hint: c.hint || '',
          type: inferType(c.name),
          confidence: c.conf,
          kind: c.kind,
          occurrences: []
        };
        fields.push(f);
      }
      if (!f.hint && c.hint) f.hint = c.hint;
      if (confRank(c.conf) > confRank(f.confidence)) f.confidence = c.conf;
      f.occurrences.push({ start: c.start, end: c.end, raw: c.raw });
    });

    return fields;
  }

  function confRank(c) { return c === 'high' ? 3 : c === 'medium' ? 2 : 1; }

  function countKind(cands, kind) {
    var n = 0;
    for (var i = 0; i < cands.length; i++) if (cands[i].kind === kind) n++;
    return n;
  }

  /* 无标签空白处：取上下文作为填写提示 */
  function contextHint(text, s, e) {
    var before = String(text).slice(Math.max(0, s - 14), s).replace(/[\n\r]+/g, ' ').trim();
    var after = String(text).slice(e, e + 14).replace(/[\n\r]+/g, ' ').trim();
    var h = (before ? before + ' …… ' : '') + (after || '');
    return h.trim().slice(0, 40);
  }

  /* 取横线/空白前方的标签文字（不吞掉占位符和虚词前的正文） */
  var LABEL_VERBS = '于为是在由向从给和及与拟将了';

  function labelBefore(text, pos) {
    var head = text.slice(Math.max(0, pos - 26), pos);
    // 在最近的换行/句末标点/空格之后截断
    var cut = Math.max(
      head.lastIndexOf('\n'), head.lastIndexOf('\t'),
      head.lastIndexOf('。'), head.lastIndexOf('；'), head.lastIndexOf('！'),
      head.lastIndexOf('？'), head.lastIndexOf('，'), head.lastIndexOf(' ')
    );
    var seg = head.slice(cut + 1);
    // 去掉紧邻的占位符写法，避免把占位符当成标签的一部分
    seg = seg.replace(/\{\{[^{}]*\}\}|\$\{[^{}]*\}|<<[^<>]*>>|【[^【】]*】|\[[^\[\]]*\]/g, '');
    seg = seg.replace(/[\s\u3000]+$/, '').replace(/[：:]+$/, '');
    seg = seg.replace(/^.*[，,。；;！!？?、]/, '');
    var info = stripHint(seg);
    var name = info.name || '';
    // 只保留最后一个虚词/介词之后的部分（「贵司拟于」→ 空，「所在城市」→「城市」）
    var lastVb = -1;
    for (var i = 0; i < name.length; i++) {
      if (LABEL_VERBS.indexOf(name.charAt(i)) >= 0) lastVb = i;
    }
    if (lastVb >= 0) name = name.slice(lastVb + 1);
    if (name.length > 8) name = name.slice(-8);
    if (/^(的|了|是|在|和|与|及|或|共|为|每个|各)$/.test(name)) name = '';
    if (/^[于为是在由向从给和及与拟将了的]+$/.test(name)) name = '';
    return { name: name || '', hint: info.hint || '' };
  }

  function isKnownFieldWord(word) {
    for (var i = 0; i < TYPE_KEYWORDS.length; i++) {
      var kws = TYPE_KEYWORDS[i][1];
      for (var j = 0; j < kws.length; j++) {
        if (kws[j] === word) return true;
      }
    }
    return false;
  }

  function inferType(name) {
    var n = norm(name);
    if (!n) return 'text';
    for (var i = 0; i < TYPE_KEYWORDS.length; i++) {
      var type = TYPE_KEYWORDS[i][0], kws = TYPE_KEYWORDS[i][1];
      for (var j = 0; j < kws.length; j++) {
        var kw = kws[j];
        if (n === kw) return type;
        if (kw.length >= 2 && n.indexOf(kw) >= 0) return type;
      }
    }
    return 'text';
  }

  /* ============ ② 用户输入解析：键值对 ============ */
  function parseKeyValues(input) {
    var text = String(input || '');
    var pairs = [];
    // 逐行「标签：值」
    var lineRe = /^[ \t\u3000>*\-•·]*([^：:=\n]{1,30}?)[ \t]*[：:=][ \t]*([^\n]+)$/gm;
    var m;
    while ((m = lineRe.exec(text))) {
      var key = m[1].replace(/^[>*\-•·\s]+/, '').trim();
      var val = m[2].trim();
      if (!key || !val) continue;
      // 截断：值后面又出现「另一个字段名 / 标签：」时只取前面部分
      var chunks = val.split(/[，,；;]/);
      var kept = [chunks[0]];
      for (var ci = 1; ci < chunks.length; ci++) {
        var chunk = chunks[ci].trim();
        if (!chunk) continue;
        var head = chunk.split(/[：:\s]/)[0];
        if (/[：:]/.test(chunk.slice(0, 16)) || inferType(head) !== 'text') break;
        kept.push(chunk);
      }
      val = kept.join('，').replace(/[，,；;]+$/, '').trim();
      if (!val) continue;
      pairs.push({ key: key, value: val, index: m.index, source: 'labeled-line' });
    }
    return pairs;
  }

  /* 中文片段切分（用于无标签自由文本） */
  function tokenize(text) {
    var parts = String(text || '')
      .replace(/(姓名|名字|电话|手机号?|邮箱|地址|公司|单位|日期|金额|性别|年龄|身份证号?|职位|职务|岗位|学校|学历|专业|账号|账号|编号|数量|备注)[：:]/g, '｜$1：')
      .split(/[｜\n\r,，。;；!！?？、\t\u3000]+/)
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 0; });
    return parts;
  }

  /* ============ ③ 字段匹配：名称相似度 ============ */
  function editDistance(a, b) {
    a = a || ''; b = b || '';
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(
          prev[j] + 1,
          cur[j - 1] + 1,
          prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)
        );
      }
      for (j = 0; j <= b.length; j++) prev[j] = cur[j];
    }
    return prev[b.length];
  }

  function nameScore(a, b) {
    var x = norm(a), y = norm(b);
    if (!x || !y) return 0;
    if (x === y) return 1;
    var best = 0;
    // 同义词
    var syn = SYN_MAP[x] || [];
    for (var i = 0; i < syn.length; i++) {
      if (norm(syn[i]) === y) { best = Math.max(best, 0.92); }
    }
    var synY = SYN_MAP[y] || [];
    for (var k = 0; k < synY.length; k++) {
      if (norm(synY[k]) === x) { best = Math.max(best, 0.92); }
    }
    // 包含关系
    if (x.length >= 2 && y.length >= 2 && (x.indexOf(y) >= 0 || y.indexOf(x) >= 0)) {
      var ratio = Math.min(x.length, y.length) / Math.max(x.length, y.length);
      best = Math.max(best, 0.7 + 0.2 * ratio);
    }
    // 编辑距离
    var dist = editDistance(x, y);
    var sim = 1 - dist / Math.max(x.length, y.length);
    best = Math.max(best, sim * 0.9);
    return Math.min(best, 0.99);
  }

  /* ============ ④ 按语义类型从自由文本抽取 ============ */
  var EXTRACTORS = {
    phone: function (t) {
      var m = t.match(/1[3-9]\d{9}/);
      if (m) return { value: m[0], evidence: '按手机号格式识别', conf: 'high' };
      m = t.match(/0\d{2,3}[- ]?\d{7,8}(?!\d)/);
      if (m) return { value: m[0], evidence: '按固定电话格式识别', conf: 'medium' };
      return null;
    },
    email: function (t) {
      var m = t.match(/[\w.+\-]+@[\w\-]+(\.[\w\-]+)+/);
      if (m) return { value: m[0], evidence: '按邮箱格式识别', conf: 'high' };
      return null;
    },
    idcard: function (t) {
      var m = t.match(/[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx]/);
      if (m) return { value: m[0].toUpperCase(), evidence: '按 18 位身份证号格式识别', conf: 'high' };
      m = t.match(/[A-Za-z]\d{7,17}/);
      if (m) return { value: m[0], evidence: '按护照号格式识别', conf: 'low' };
      return null;
    },
    date: function (t) {
      var m = t.match(/(\d{4})\s*[年\-\/\.]\s*(\d{1,2})\s*[月\-\/\.]\s*(\d{1,2})\s*日?/);
      if (m) {
        var mm = ('0' + m[2]).slice(-2), dd = ('0' + m[3]).slice(-2);
        return { value: m[0].trim(), norm: m[1] + '-' + mm + '-' + dd, evidence: '按日期格式识别', conf: 'high' };
      }
      m = t.match(/(\d{4})\s*年\s*(\d{1,2})\s*月/);
      if (m) return { value: m[0].replace(/\s/g, ''), evidence: '按年月格式识别', conf: 'medium' };
      return null;
    },
    money: function (t) {
      var m = t.match(/[¥￥]\s*\d[\d,]*(?:\.\d{1,2})?/);
      if (m) return { value: m[0].replace(/\s/g, ''), evidence: '按金额符号识别', conf: 'high' };
      m = t.match(/\d[\d,]*(?:\.\d{1,2})?\s*(?:万元|元|块|人民币)/);
      if (m) return { value: m[0].trim(), evidence: '按金额格式识别', conf: 'high' };
      return null;
    },
    gender: function (t) {
      var m = t.match(/(?:性别|gender)[：:\s]*([男女])/i);
      if (m) return { value: m[1], evidence: '按「性别：」标签识别', conf: 'high' };
      m = t.match(/(?:^|[^\u4e00-\u9fa5])([男女])(?:性|生|士|，|,|。|\s|$)/);
      if (m) return { value: m[1], evidence: '按上下文性别词识别', conf: 'medium' };
      return null;
    },
    age: function (t) {
      var m = t.match(/(?:年龄|年纪)[：:\s]*(\d{1,3})/);
      if (m) return { value: m[1], evidence: '按「年龄」标签识别', conf: 'high' };
      m = t.match(/(\d{1,3})\s*岁/);
      if (m) return { value: m[1], evidence: '按「N岁」识别', conf: 'medium' };
      return null;
    },
    address: function (t) {
      var m = t.match(/[\u4e00-\u9fa5]{2,10}(?:省|自治区|特别行政区)?[\u4e00-\u9fa5]{0,10}(?:市|自治州)[\u4e00-\u9fa5]{0,10}(?:区|县|市)[\u4e00-\u9fa50-9\-]{0,30}(?:路|街|道|巷|号|弄|楼|室|栋|村|镇)[\u4e00-\u9fa50-9\-号栋室楼层]{0,20}/);
      if (m) return { value: m[0], evidence: '按省市区+门牌格式识别', conf: 'high' };
      m = t.match(/(?:地址|住址|所在地)[：:\s]*([^\n，,。；;]{3,40})/);
      if (m) return { value: m[1].trim(), evidence: '按「地址」标签识别', conf: 'high' };
      return null;
    },
    school: function (t) {
      var m = t.match(/[\u4e00-\u9fa5]{2,15}(?:大学|学院|中学|小学|职业技术学校|职业学院)/);
      if (m) return { value: m[0], evidence: '按院校名称格式识别', conf: 'high' };
      return null;
    },
    degree: function (t) {
      var m = t.match(/(博士研究生|硕士研究生|博士|硕士|研究生|本科|大专|专科|中专|高中|初中|学士)/);
      if (m) return { value: m[0], evidence: '按学历词识别', conf: 'medium' };
      return null;
    },
    position: function (t) {
      var m = t.match(/(?:职位|职务|岗位|职称)[：:\s]*([^\n，,。；;]{1,20})/);
      if (m) return { value: m[1].trim(), evidence: '按「职位」标签识别', conf: 'high' };
      var TITLE = '(?:经理|主管|总监|工程师|专员|主任|总裁|董事长|设计师|顾问|会计|出纳|老师|教师|医生|护士|律师|助理|分析师|架构师|组长|部长|科长|处长|校长)';
      // 先按标点/连接词切段，避免把前文吞进职衔
      var segs = String(t).split(/[，,。；;、\n\r\t\u3000：:！!？?]+|做|干|担任|作为|现任|从事|负责|在|是|当/);
      for (var i = 0; i < segs.length; i++) {
        var seg = segs[i].trim();
        if (!seg) continue;
        var mm = seg.match(new RegExp('([\\u4e00-\\u9fa5]{1,6}' + TITLE + ')$'));
        if (mm) return { value: mm[1], evidence: '按职务词识别', conf: 'medium' };
        mm = seg.match(new RegExp('([\\u4e00-\\u9fa5]{1,6}' + TITLE + ')'));
        if (mm) return { value: mm[1], evidence: '按职务词识别', conf: 'medium' };
      }
      return null;
    },
    entity: function (t) {
      var SUF = '(?:股份有限公司|有限责任公司|有限公司|集团公司|集团|公司|工作室|事务所|研究院|研究所|中心|协会|学校|医院|银行|酒店|工厂|厂)';
      var segs = String(t).split(/[，,。；;、\n\r\t\u3000：:！!？?]+/);
      for (var i = 0; i < segs.length; i++) {
        var seg = segs[i].trim();
        var mm = seg.match(new RegExp('([\\u4e00-\\u9fa5A-Za-z0-9（）()·]{2,30}' + SUF + ')'));
        if (!mm) continue;
        var nameStr = mm[1];
        // 去掉粘连的引导词（每次去掉后仍需保留足够长度）
        var prev;
        do {
          prev = nameStr;
          var stripped = nameStr.replace(/^(这次|那次|这个|那个|这家|那家|一家|我们|他们|她们|你们|以及|和|与|跟|是|在|由|对|向|从|到|给|叫|签|的|了)+/, '');
          if (stripped !== nameStr && stripped.length >= 4) nameStr = stripped;
        } while (nameStr !== prev);
        return { value: nameStr, evidence: '按企业/机构名称格式识别', conf: 'high' };
      }
      return null;
    },
    name: function (t) {
      var m = t.match(/(?:姓名|名字|我叫|本人|申请人|联系人|签署人|姓名是)[：:是为\s]*([\u4e00-\u9fa5·]{2,6})/);
      if (m) return { value: m[1], evidence: '按「姓名」标签识别', conf: 'high' };
      // 自由文本：找姓氏开头、2-4 字的片段
      var parts = tokenize(t);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i].replace(/^(我是|我叫|本人|姓名)/, '').replace(/[。，,；;]$/, '');
        if (/^[\u4e00-\u9fa5·]{2,4}$/.test(p)) {
          if (SURNAME_SET[p.charAt(0)] && NAME_STOP.indexOf(p) < 0) {
            return { value: p, evidence: '按姓氏+自由文本识别', conf: 'low' };
          }
        }
      }
      return null;
    },
    account: function (t) {
      var m = t.match(/(?:账号|帐号|账户|卡号|开户行|开户银行|收款账户)[：:\s]*([^\n，,。；;]{3,40})/);
      if (m) return { value: m[1].trim(), evidence: '按账户标签识别', conf: 'high' };
      m = t.match(/\b\d{10,25}\b/);
      if (m) return { value: m[0], evidence: '按长数字串识别', conf: 'low' };
      return null;
    },
    code: function (t) {
      var m = t.match(/(?:编号|序号|单号|合同号|订单号|工号)[：:\s]*([A-Za-z0-9\-#]{2,30})/);
      if (m) return { value: m[1], evidence: '按编号标签识别', conf: 'high' };
      return null;
    },
    quantity: function (t) {
      var m = t.match(/(\d{1,6})\s*(个|件|份|台|人|套|张|只|箱|本|次)/);
      if (m) return { value: m[1], evidence: '按数量词识别', conf: 'medium' };
      return null;
    },
    url: function (t) {
      var m = t.match(/https?:\/\/[^\s，,。；;""'']+/);
      if (m) return { value: m[0], evidence: '按网址格式识别', conf: 'high' };
      return null;
    },
    remark: function (t) {
      var m = t.match(/(?:备注|说明|补充)[：:\s]*([^\n]{1,60})/);
      if (m) return { value: m[1].trim(), evidence: '按「备注」标签识别', conf: 'high' };
      return null;
    }
  };

  /* ============ ⑤ 主流程：把用户输入匹配到字段 ============ */
  function autoFill(fields, input, preset) {
    var text = String(input || '');
    var pairs = parseKeyValues(text);
    var usedPairIdx = {};
    var results = {};

    function assign(field, value, conf, evidence, source) {
      results[field.id] = {
        fieldId: field.id, value: String(value).trim(), confidence: conf,
        evidence: evidence, source: source
      };
    }

    // 1) 预设值优先
    (fields || []).forEach(function (f) {
      if (preset && preset[f.id] != null && String(preset[f.id]).trim() !== '') {
        assign(f, preset[f.id], 'manual', '手动填写', 'manual');
      }
    });

    // 2) 标签键值对匹配
    (fields || []).forEach(function (f) {
      if (results[f.id]) return;
      var best = null, bestScore = 0, bestIdx = -1;
      pairs.forEach(function (p, idx) {
        if (usedPairIdx[idx]) return;
        var sc = nameScore(f.name, p.key);
        if (sc > bestScore) { bestScore = sc; best = p; bestIdx = idx; }
      });
      if (best && bestScore >= 0.75) {
        usedPairIdx[bestIdx] = true;
        assign(f, best.value, bestScore >= 0.92 ? 'high' : 'medium',
          '与输入中的「' + best.key + '」对应', 'pair');
      }
    });

    // 3) 同类型多字段时，先按输入顺序分配剩余键值对（宽松匹配）
    (fields || []).forEach(function (f) {
      if (results[f.id]) return;
      if (f.type === 'text') return;
      var bestIdx = -1, bestScore = 0;
      pairs.forEach(function (p, idx) {
        if (usedPairIdx[idx]) return;
        var kt = inferType(p.key);
        if (kt === f.type) { bestIdx = idx; bestScore = 0.8; }
      });
      if (bestIdx >= 0) {
        usedPairIdx[bestIdx] = true;
        assign(f, pairs[bestIdx].value, 'medium', '按字段类型与「' + pairs[bestIdx].key + '」对应', 'pair-type');
      }
    });

    // 4) 按语义类型从整段文本抽取
    (fields || []).forEach(function (f) {
      if (results[f.id]) return;
      var ex = EXTRACTORS[f.type];
      if (!ex) return;
      // 优先在未被键值对消费的文本里找
      var candText = text;
      var hit = ex(candText);
      if (hit && hit.value) {
        assign(f, hit.value, hit.conf, hit.evidence, 'extract');
      }
    });

    // 4.5) 名称类文本字段：从引号/书名号内容中取（如「星火计划」）
    (fields || []).forEach(function (f) {
      if (results[f.id]) return;
      if (!/名称|项目|主题|标题|品牌|产品|课程|活动|事由/.test(f.name)) return;
      var qm = text.match(/[「『“"《]([^」』”"》\n]{2,40})[」』”"》]/);
      if (qm) assign(f, qm[1], 'medium', '取输入中引号内的名称', 'quoted');
    });

    // 5) 文本型字段：剩余语义域兜底 —— 若字段名本身在输入中出现
    (fields || []).forEach(function (f) {
      if (results[f.id]) return;
      var n = norm(f.name);
      if (n.length < 2) return;
      var idx = text.indexOf(f.name);
      if (idx >= 0) {
        var after = text.slice(idx + f.name.length).replace(/^[\s：:]+/, '');
        var val = after.split(/[\n，,。；;]/)[0].trim();
        if (val && val.length <= 40) {
          assign(f, val, 'medium', '字段名在输入中出现，取其后内容', 'label-inline');
        }
      }
    });

    return results;
  }

  /* ============ ⑥ 渲染 ============ */
  /* 模板本身已带单位时，避免出现「98000元元」 */
  var UNITS = ['万元', '元', '年', '月', '日', '号', '岁', '个', '件', '份', '人', '天', '次', '张', '台', '公斤', '米', '万', '%'];

  function trimUnitDup(value, nextChunk) {
    if (!nextChunk) return value;
    for (var i = 0; i < UNITS.length; i++) {
      var u = UNITS[i];
      if (nextChunk.indexOf(u) === 0 && value.slice(-u.length) === u && value.length > u.length) {
        return value.slice(0, -u.length);
      }
    }
    return value;
  }

  function collectSpans(template, fields, values) {
    var text = String(template || '');
    var spans = [];
    (fields || []).forEach(function (f) {
      (f.occurrences || []).forEach(function (o) {
        // 完整性校验：占位位置必须与模板原文一致，避免模板被改动后错位渲染
        if (o.start > text.length) return;
        if (o.raw && text.slice(o.start, o.end) !== o.raw) return;
        var v = values ? values[f.id] : null;
        if (v && typeof v === 'object') v = v.value;   // 兼容 autoFill 的结果对象
        var hasVal = v != null && String(v).trim() !== '';
        if (hasVal) v = trimUnitDup(String(v), text.slice(o.end, o.end + 3));
        spans.push({
          start: o.start, end: o.end, raw: o.raw || '',
          field: f, value: hasVal ? String(v) : '', filled: hasVal
        });
      });
    });
    spans.sort(function (a, b) { return a.start - b.start; });
    return spans;
  }

  function renderPlain(template, fields, values) {
    var text = String(template || '');
    var spans = collectSpans(template, fields, values);
    var out = '', cursor = 0;
    spans.forEach(function (s) {
      if (s.start < cursor) return;
      out += text.slice(cursor, s.start);
      if (s.filled) out += s.value;
      else out += s.raw || ('（' + s.field.name + '）');
      cursor = s.end;
    });
    out += text.slice(cursor);
    return out;
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function renderHtml(template, fields, values) {
    var text = String(template || '');
    var spans = collectSpans(template, fields, values);
    var out = '', cursor = 0, unfilled = 0;
    spans.forEach(function (s) {
      if (s.start < cursor) return;
      out += esc(text.slice(cursor, s.start));
      if (s.filled) {
        out += '<mark class="tk-fill" title="' + esc(s.field.name) + '">' + esc(s.value) + '</mark>';
      } else {
        unfilled++;
        var label = s.raw && s.raw.length <= 24 ? s.raw : ('〔' + s.field.name + '〕');
        out += '<mark class="tk-empty" title="待填写：' + esc(s.field.name) + '">' + esc(label) + '</mark>';
      }
      cursor = s.end;
    });
    out += esc(text.slice(cursor));
    return { html: out, unfilled: unfilled };
  }

  /* ============ ⑦ 统计与校验 ============ */
  function pickValue(r) {
    if (r == null) return '';
    if (typeof r === 'object') return String(r.value == null ? '' : r.value);
    return String(r);
  }

  function matchStats(fields, results) {
    var total = (fields || []).length, filled = 0;
    (fields || []).forEach(function (f) {
      var r = results ? results[f.id] : null;
      if (pickValue(r).trim() !== '') filled++;
    });
    return {
      total: total, filled: filled, missing: total - filled,
      rate: total ? Math.round((filled / total) * 100) : 0
    };
  }

  /* 冲突检测：同一值被多个字段使用（提示用户确认） */
  function conflicts(fields, results) {
    var map = {};
    (fields || []).forEach(function (f) {
      var r = results ? results[f.id] : null;
      var pv = pickValue(r);
      if (!pv) return;
      var v = norm(pv);
      if (!map[v]) map[v] = [];
      map[v].push(f.name);
    });
    var out = [];
    Object.keys(map).forEach(function (v) {
      if (map[v].length > 1) out.push({ value: v, fields: map[v] });
    });
    return out;
  }

  return {
    TYPES: TYPES,
    extractFields: extractFields,
    parseKeyValues: parseKeyValues,
    autoFill: autoFill,
    inferType: inferType,
    nameScore: nameScore,
    renderPlain: renderPlain,
    renderHtml: renderHtml,
    matchStats: matchStats,
    conflicts: conflicts,
    stripHint: stripHint,
    norm: norm
  };
});