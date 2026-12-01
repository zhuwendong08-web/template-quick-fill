# -*- coding: utf-8 -*-
"""把引擎内联进 UI 外壳，产出单文件应用。

可在任意工作目录运行：python3 local-app/src/build.py
"""
import io
import os

here = os.path.dirname(os.path.abspath(__file__))
shell = os.path.join(here, 'app_shell.html')
engine = os.path.join(here, 'engine.js')
out = os.path.join(os.path.dirname(here), '模板快捷套用工具.html')

# 用二进制读写，避免 Windows 下文本模式把 \n 转成 \r\n，保证跨平台构建结果逐字节一致
html = io.open(shell, 'rb').read().decode('utf-8')
js = io.open(engine, 'rb').read().decode('utf-8')

marker = '/*__ENGINE__*/'
assert marker in html, 'app_shell.html 缺少引擎占位标记'
final = html.replace(marker, js)
assert marker not in final

io.open(out, 'wb').write(final.encode('utf-8'))
print('已生成 %s（%.1f KB）' % (out, os.path.getsize(out) / 1024.0))
