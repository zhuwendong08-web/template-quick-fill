# 导出 Word 格式规范

本文件记录本工具「导出 Word」的排版规格，以及按规格生成的效果示例（`导出Word格式示例.docx`）的构成。用于核对导出结果是否符合预期，或把它作为其他模板输出的基线。

## 1. 页面

| 项目 | 设定 |
| --- | --- |
| 纸张 | A4（21.0 × 29.7 cm） |
| 页边距 | 上下 2.2 cm，左右 2.4 cm |
| 页码 / 页眉页脚 | 不生成 |

## 2. 字体与段落

| 项目 | 设定 |
| --- | --- |
| 中文 | 宋体 12pt（小四） |
| 西文与数字 | Times New Roman 12pt |
| 颜色 | 纯黑（`#000000`） |
| 行距 | 1.85 倍（Word 中 `w:line="444" lineRule="auto"`） |
| 段前 / 段后 | 0 / 0 |
| 对齐 | 左对齐 |
| 首行缩进 | 无 |
| 加粗 / 居中 | 不额外添加（保持模板原样） |

## 3. 换行与结构

- 模板中的**每一行对应导出后的一个段落**，行内不自动折行。
- 模板中的空行原样保留为一个空段落（空段落沿用同段段落属性，保持行距一致）。
- 不自动生成标题样式、目录、编号；条款编号（`一、` `1、`）按模板原文保留为普通文本。

## 4. 效果示例的构成

`导出Word格式示例.docx` 依次包含：说明段 → 示例一（通知：标题、称谓、正文两段、落款、日期）→ 示例二（技术服务合同：标题、甲乙方与编号、四条条款、签字栏、日期）→ 格式参数一览。

## 5. 生成方式（如需重新生成示例）

用 `docx` 技能的 profile 覆盖机制即可精确复刻本规范：

```yaml
name: export-spec
docx:
  page:
    size: A4
    margin: {top: 2.2cm, bottom: 2.2cm, left: 2.4cm, right: 2.4cm}
  font:
    body: {eastAsia: 宋体, latin: Times New Roman, size: 12pt, color: "000000"}
  paragraph: {lineSpacing: 1.85, firstLineIndent: 0em, leftIndent: 0em, align: left, spaceBefore: 0pt, spaceAfter: 0pt}
  pageNumbers: {enabled: false}
```

Markdown 正文按「每行一段」书写，段落之间用空行分隔；生成后如需保留模板中的空行，需在对应块边界补回空段落（Markdown 的空行只作为段落分隔符，不会产生空段落）。

## 6. 已核实的数值（XML 级）

在生成件上直接读回校验过：页面 21.00×29.70cm；页边距 2.20/2.20/2.40/2.40cm；`w:spacing w:line="444" lineRule="auto"`（444÷240 = 1.85 倍）、`w:before="0" w:after="0"`；`w:ind w:firstLine="0" w:left="0"`；`w:jc="left"`；`w:rFonts ascii="Times New Roman" eastAsia=宋体`；`w:sz=24`（12pt）。