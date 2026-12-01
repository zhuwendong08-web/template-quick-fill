# 线上版说明（秒哒托管）

本目录**不含线上版源码**，原因见下文。这里记录线上版的访问方式、功能范围、版本与发布记录，便于追溯。

## 访问地址

**https://app-g3rnk1vmncap.miaoda.online**

手机与电脑浏览器均可直接打开，无需安装或登录；模板库、批量结果、图片库与草稿保存在各自浏览器本地（`localStorage` + `IndexedDB`），不上传服务器。

## 线上版比本地版多的能力

| 能力 | 说明 |
| --- | --- |
| 批量套用 | 一个模板 + 多组内容一次生成；支持表格录入、文本快贴（`字段：值` 用 `|` 或制表符分隔）、CSV/Excel 导入；结果可逐组查看与编辑；导出 zip（逐份 TXT/Word）或合并为一个带分页的 Word |
| 图片占位识别与自动填入 | 模板中的图片位置识别为「图片」类字段；图片库支持多图上传、备注、手动替换；导出 Word 时真实嵌入并按栏宽等比缩放，尺寸预设含一寸/二寸/原图/小图标 |
| 图片 OCR | 前端 tesseract（chi_sim+eng）；逐行切分放大（PSM 7）+ 双参数评优；术语表自动纠偏形近字；识别结果可放入「模板文本」或「输入内容」 |
| 文档识别 | `.docx`（mammoth 类解析）、文本型 `.pdf`、`.txt/.md/.csv`；扫描版 PDF 明确提示「无文字层，请改用图片识别」 |

## 版本与发布记录

| 轮次 | 迭代内容 | 版本 / 发布 |
| --- | --- | --- |
| 1 | 初始应用：模板识别、字段校正、两层匹配、预览与导出、模板库 | `app_version-g3rsw3jxcnpc` / `app_release_record-g3rt66llzlds` |
| 2 | 新增批量套用、图片 OCR、文档识别 | `app_version-g3sw0vmclu68` / `app_release_record-g3swbega4idc` |
| 3 | 新增图片占位识别与自动配图 | `app_version-g3t77tpkj9q8` / `app_release_record-g3t7cnca92ps` |
| 4 | 修复 OCR/文档识别（由 UI 壳改为真实实现） | `app_version-g3uooob0aakg` / `app_release_record-g3up0y9xdbeo` |
| 5 | 修复 OCR 结果重复、中文多余空格、docx 段落多余空行 | `app_version-g3uwq2672gow` / `app_release_record-g3ux1gkmdnuo` |
| 6 | OCR 预处理增强：逐行切分放大、双参数评优、术语表纠偏 | `app_version-g46v674l4su8` / `app_release_record-g46ve391ccn4` |

## 为什么没有源码

线上版由秒哒（Miaoda）平台生成并托管，源码在平台项目内，平台对外接口只提供建应用、对话迭代、生成、发布与状态查询，**不提供源码导出**。因此本仓库无法收录线上版的可编辑源码。

线上经过压缩构建的前端产物可通过页面引用的 CDN 地址查看（`index-*.js` / `index-*.css`，位于 `op-sourcecode.cdn.bcebos.com`），但那是 minified 构建结果，不适合作为源码维护，故未收录。

## 如何继续迭代线上版

- 在秒哒工作台打开该项目直接修改；
- 或使用 DuMate 的 `miaoda-app-builder` 插件，以对话方式迭代后重新发布；
- 若要把功能迁回可自维护的代码仓库，建议以 `local-app/src/engine.js` 为基础，逐个移植线上增强能力（批量、图片字段、OCR、文档解析）。

## 重新部署一份自己的线上版（可选路线）

若不想依赖秒哒，可以把 `local-app/模板快捷套用工具.html` 直接托管到 GitHub Pages / Vercel / 任意静态空间，得到自有域名下的同款工具（功能为本地版范围）。步骤见仓库根目录 `README.md` 的「本地版怎么用」。