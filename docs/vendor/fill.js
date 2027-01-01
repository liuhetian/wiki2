// 填空和分支，只有带输入框的页面才引入本文件（见 overrides/main.html）。
// 填空：正文里手写的 <input>、<textarea>、<select>，读者在网页上就地填；点「Copy as Markdown」时，
//   把填的值换进这一页的 Markdown 副本再复制。空着的保持副本里原有的【placeholder】（pre.py 写进去的）。
//   同名（name 相同）的框一起变；写了 required 的没填不让复制。
// 分支：<div data-when="名=值">（那个控件选了这个值）或 <div data-when="名">（那个框填了）包住的一段，
//   条件不成立时网页上变淡，复制时整段不带；成立时只去掉副本里前后那两行说明（也是 pre.py 写进去的）。
//   不嵌套，条件里用到的控件要写 name。
(function () {
  const SEL = "input:not([type=radio]):not([type=checkbox]):not([type=hidden]), textarea, select";

  // 副本里每个填空是一个【标记】，按出现顺序对上页面里的框；fields: [{ marker, value }]
  function fillIn(md, fields) {
    let at = 0, out = "";
    for (const f of fields) {
      const i = md.indexOf(f.marker, at);
      if (i < 0) continue;                                 // 这个框在副本里没有对应的标记，跳过
      out += md.slice(at, i) + (f.value && f.value.trim() ? f.value : f.marker);
      at = i + f.marker.length;
    }
    return out + md.slice(at);
  }
  // 和 pre.py 的 when_label 写法一致
  function whenLabel(cond) {
    const i = cond.indexOf("=");
    return i < 0 ? `填了「${cond.trim()}」` : `「${cond.slice(0, i).trim()}」=「${cond.slice(i + 1).trim()}」`;
  }

  // whens: [{ cond, on }]，按页面里出现的顺序
  function applyWhens(md, whens) {
    let at = 0, out = "";
    for (const w of whens) {
      const start = `〔以下仅当${whenLabel(w.cond)}〕`, end = `〔以上仅当${whenLabel(w.cond)}〕`;
      const i = md.indexOf(start, at), j = i < 0 ? -1 : md.indexOf(end, i);
      if (j < 0) continue;
      out += md.slice(at, i);
      if (w.on) out += md.slice(i + start.length, j).trim() + "\n\n";
      at = j + end.length;
      while (md[at] === "\n") at++;
    }
    return out + md.slice(at);
  }
  if (typeof module !== "undefined") { module.exports = { fillIn, applyWhens, whenLabel }; return; }

  const marker = el => `【${(el.tagName === "SELECT" ? el.options[0] && el.options[0].text : el.placeholder) || ""}】`;
  const value = el => (el.tagName === "SELECT" ? (el.value ? el.selectedOptions[0].text : "") : el.value);

  async function write(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    const ta = document.createElement("textarea");         // 非 HTTPS 的预览地址没有剪贴板接口
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    if (!ok) throw new Error("浏览器拒绝了复制");
  }

  function init() {
    const inner = document.querySelector(".md-content__inner");
    const fields = inner ? [...inner.querySelectorAll(SEL)] : [];
    if (!fields.length) return;

    const style = document.createElement("style");
    style.textContent = `
      .md-typeset input:not([type=radio]):not([type=checkbox]), .md-typeset select {
        font: inherit; color: inherit; background: transparent; border: 0; border-bottom: 1.5px solid currentColor; padding: 0 .3em; min-width: 6em; }
      .md-typeset textarea { font: inherit; color: inherit; background: transparent; border: 1px solid currentColor; border-radius: .2rem; padding: .4em .6em; width: 100%; box-sizing: border-box; }
      .md-typeset :is(input, select, textarea):focus { outline: 2px solid var(--md-accent-fg-color); outline-offset: 1px; }`;
    document.head.appendChild(style);

    // 分支的条件成不成立：名=值 看同名控件现在的值（下拉框的值或选中项的文字），只写名看它填了没有
    const blocks = [...inner.querySelectorAll("div[data-when]")];
    const isOn = cond => {
      const i = cond.indexOf("="), name = (i < 0 ? cond : cond.slice(0, i)).trim();
      const el = fields.find(f => f.name === name);
      if (!el) return false;
      if (i < 0) return !!value(el).trim();
      const want = cond.slice(i + 1).trim();
      return el.value === want || value(el) === want;
    };
    const dim = () => { for (const b of blocks) b.style.opacity = isOn(b.dataset.when) ? "" : ".4"; };
    dim();

    inner.addEventListener("input", e => {
      const el = e.target;
      if (el.name && el.matches(SEL)) for (const other of fields) if (other !== el && other.name === el.name) other.value = el.value;
      dim();
    });

    // 抢在主题自己的复制之前：先取副本，换进填的值，再写剪贴板
    document.addEventListener("click", async e => {
      const btn = e.target.closest && e.target.closest("[data-md-copy-url]");
      if (!btn) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const empty = fields.find(f => f.required && !value(f).trim());
      if (empty) { empty.reportValidity(); return; }
      const old = btn.title;
      try {
        const res = await fetch(new URL(btn.dataset.mdCopyUrl, location.href));
        if (!res.ok) throw new Error("取不到这一页的 Markdown（" + res.status + "）");
        // 先删掉不成立的分支，再填空；被删掉的那一支里的框不参与填空
        const off = blocks.filter(b => !isOn(b.dataset.when));
        const md = applyWhens(await res.text(), blocks.map(b => ({ cond: b.dataset.when, on: !off.includes(b) })));
        // 贴出去以后相对链接就没有落脚点了，换成完整地址
        const abs = md.replace(/\]\(<?((?!#|[a-z][a-z0-9+.-]*:)[^)>\s]+)>?\)/gi, (_, href) => "](" + new URL(href, res.url).href + ")");
        const live = fields.filter(f => !off.some(b => b.contains(f)));
        await write(fillIn(abs, live.map(f => ({ marker: marker(f), value: value(f) }))));
        btn.title = "已复制，填的内容已换进去";
      } catch (err) {
        btn.title = "复制失败：" + err.message;
        alert(btn.title);
      }
      setTimeout(() => (btn.title = old), 3000);
    }, true);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
