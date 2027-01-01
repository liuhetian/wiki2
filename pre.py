"""给 AI 的 Markdown 副本在转换前过一遍这里：html 是这一页的网页内容，output 是副本的输出路径。
网页本身不受影响。要控制 AI 读到什么，就在 preprocess 里改 html。"""
import html as htmllib
import re

# 点图放大给每张图套了一层指向图片自己的链接，副本里会变成 [![说明](图)](图)，去掉这层
LIGHTBOX = re.compile(r'<a class="?glightbox"?[^>]*>(\s*<img[^>]*>\s*)</a>')
# mermaid 块转换后会丢掉语言名，变成不带类型的代码块，补回来
MERMAID = re.compile(r'<pre class="?mermaid"?>\s*<code>')
# 填空：输入框转换后会整个消失，换成【placeholder】；下拉框取第一项的文字。
# 网页上的复制按钮（vendor/fill.js）再按这些标记把读者填的值换进去，两边的标记要一致
FIELD = re.compile(r"<textarea\b[^>]*>.*?</textarea>|<select\b[^>]*>.*?</select>|<input\b[^>]*>", re.S | re.I)
NOT_FIELD = re.compile(r"""^<input\b[^>]*\btype=["']?(?:radio|checkbox|hidden)\b""", re.I)
PLACEHOLDER = re.compile(r"""\bplaceholder=(?:"([^"]*)"|'([^']*)'|([^\s>]+))""", re.I)
OPTION = re.compile(r"<option\b[^>]*>(.*?)</option>", re.S | re.I)


def field(m):
    tag = m.group(0)
    if NOT_FIELD.match(tag):
        return tag
    if tag[:7].lower() == "<select":
        o = OPTION.search(tag)
        text = htmllib.unescape(o.group(1)).strip() if o else ""
    else:
        p = PLACEHOLDER.search(tag)
        text = htmllib.unescape(next((g for g in p.groups() if g is not None), "")) if p else ""
    return htmllib.escape(f"【{text}】")


# 分支：<div data-when="名=值"> 或 <div data-when="名"> 包住的一段，只在读者那样选了、或那个空填了时才用。
# 副本里没有读者的选择，两支都留着，前后各加一行说明；fill.js 复制时按选择删掉不成立的那一支。
# 说明文字两边要一致（见 fill.js 的 whenLabel）
WHEN = re.compile(r"""<div\b[^>]*\bdata-when=(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>""", re.I)
DIV = re.compile(r"<(/?)div\b[^>]*>", re.I)


def when_label(cond):
    name, eq, value = cond.partition("=")
    return f"「{name.strip()}」=「{value.strip()}」" if eq else f"填了「{cond.strip()}」"


def whens(html):
    out, at = [], 0
    while m := WHEN.search(html, at):
        depth, end = 1, None
        for d in DIV.finditer(html, m.end()):          # 找和它配对的 </div>，里面可以有别的 div
            depth += -1 if d.group(1) else 1
            if depth == 0:
                end = d
                break
        if end is None:
            break
        label = htmllib.escape(when_label(htmllib.unescape(next(g for g in m.groups() if g is not None))))
        out += [html[at:m.start()], f"<p>〔以下仅当{label}〕</p>", html[m.end():end.start()], f"<p>〔以上仅当{label}〕</p>"]
        at = end.end()
    return "".join(out) + html[at:]


# 行内密文：<code>age:…</code> 是给人在网页上解锁的，AI 读不了，副本里换成【已加密】
SEALED = re.compile(r"<code>\s*age:YWdlLWVuY3J5cHRpb24ub3JnL3Yx[A-Za-z0-9+/=]*\s*</code>")


def preprocess(html, output):
    html = LIGHTBOX.sub(r"\1", html)
    html = MERMAID.sub('<pre><code class="language-mermaid">', html)
    html = SEALED.sub("【已加密】", html)
    return FIELD.sub(field, whens(html))
