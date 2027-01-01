// 私密内容，两种写法，网页上都是一把锁，点开输口令，就地显示内容：
//   行内：反引号里写 `age:…`（scripts/seal.sh 生成的一整串），用于句子里的账号、密码、地址这类短的。
//         给 AI 的副本里 pre.py 把它换成【已加密】，AI 读不到密文。
//   文件：正文里链到一个 .age 文件，用于多行的内容。写成 文件.age#名字 时只取文件里「名字：值」那一行的值。
//         给 AI 的副本里只有那个链接。
// 两种都没有的页面不引入本文件（见 overrides/main.html）。
// 解锁框认两种输入：AGE-SECRET-KEY-1… 开头的当私钥直接用；其他当口令，先解开下面那把用口令锁住的私钥。
// 解开的私钥记在 sessionStorage：同一个标签页里翻到别的页面自动解开，关掉标签页就忘。
// 解密核心 age-core.js 点了解锁才加载。加密用 scripts/seal.sh，公钥在那里。
(function () {
  const STORE = "age-wiki-identity";
  const CORE = new URL("age-core.js", document.currentScript.src).href;
  // 用口令锁住的私钥（age -p -a）。换钥匙对时整段替换，同时改 scripts/seal.sh 里的公钥
  const WIKI_KEY_AGE = `-----BEGIN AGE ENCRYPTED FILE-----
YWdlLWVuY3J5cHRpb24ub3JnL3YxCi0+IHNjcnlwdCBaSGpYY21jQUpIaTgvczJz
UzJ1RkRBIDE4ClNRaGdOVEszTVk0bVRkdVBiRmF2cnIyVmMwS2NlMjdSTlk0bXBK
N20vUFEKLS0tIHJIU1ZZZ0l5RnZLNFZTWW5ZM2FWQmJqL1FCeDNFUVk0d1p6Tm1U
OG13UzgKFkIXemS07QhXSJjqXQ4E5d+A6jq0rCIZrdk7bjGHEZ66NLNq1Ey6rA4v
R/odlXlx/piSQFxdFvi7obZe8Wkx4IeoiK4NQqPVlMvoUDUhe7sn3WQjsU8Xxva7
t9bv/SyWYfWjvJLnzJBPP4vXJmt9vB/iGszFYKNByWwqNsdK4sLgs7fJg76YLMb7
pw0glpBLtnv1PHQt20HEreCWRSzNYaROwcnNt4BmLDv+xYoNEGWdfBmjrXjFPLYS
1mb9Gb5L8GZEAo6Gj4RdAZns0RBgW6iLOmfVKYiPdx9xX7o=
-----END AGE ENCRYPTED FILE-----`;
  // 行内密文：前缀是「age-encryption.org/v1」的 base64，普通文字里的 usage: 之类不会误伤
  const TOKEN = /^age:YWdlLWVuY3J5cHRpb24ub3JnL3Yx[A-Za-z0-9+/]*={0,2}$/;
  const items = [];                                       // { el, token } 或 { el, url, field }，解开后加 done
  const files = new Map();                                // 文件地址 → 解开的全文，一个文件只取一次、解一次
  let dialog = null;

  function loadCore() {
    if (globalThis.AgeCore) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = CORE;
      s.onload = resolve;
      s.onerror = () => reject(new Error("age-core.js 加载失败"));
      document.head.appendChild(s);
    });
  }

  // 输入 → 私钥字符串
  async function toIdentity(input, onProgress) {
    if (AgeCore.isIdentity(input)) { AgeCore.parseIdentity(input); return input.trim(); }
    const { plaintext } = await AgeCore.ageDecrypt(AgeCore.dearmor(WIKI_KEY_AGE), { passphrase: input }, undefined, onProgress);
    return AgeCore.findIdentity(new TextDecoder().decode(plaintext));
  }

  async function revealAll(identityStr) {
    const identity = AgeCore.parseIdentity(identityStr);
    const open = async url => {
      const res = await fetch(url);
      if (!res.ok) throw new Error("取不到密文文件（" + res.status + "）");
      const { plaintext } = await AgeCore.ageDecrypt(AgeCore.dearmor(await res.text()), { identity });
      return new TextDecoder("utf-8", { fatal: true }).decode(plaintext).replace(/\n$/, "");
    };
    for (const it of items) {
      if (it.done) continue;
      try {
        let text;
        if (it.token) {
          const { plaintext } = await AgeCore.ageDecrypt(AgeCore.decodeToken(it.token), { identity });
          text = new TextDecoder("utf-8", { fatal: true }).decode(plaintext).replace(/\n$/, "");
        } else {
          if (!files.has(it.url)) files.set(it.url, open(it.url));
          text = await files.get(it.url);
        }
        if (it.field) {
          const line = text.split("\n").find(l => l.startsWith(it.field + "：") || l.startsWith(it.field + ":"));
          if (line === undefined) throw new Error("文件里没有「" + it.field + "」这一项");
          text = line.slice(it.field.length + 1).trim();
        }
        const out = document.createElement("code");
        out.className = "age-open" + (text.includes("\n") ? " age-open--block" : "");
        out.textContent = text;
        it.el.replaceWith(out);
        it.done = true;
      } catch (e) {
        it.el.classList.add("age-lock--error");
        it.el.title = "解不开：" + e.message;
      }
    }
  }

  function ask() {
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "age-unlock";
      dialog.innerHTML = `<form method="dialog">
        <p><strong>解锁私密内容</strong></p>
        <input type="password" autocomplete="off" placeholder="口令，或 AGE-SECRET-KEY-1…">
        <p class="age-unlock__status"></p>
        <p class="age-unlock__buttons"><button type="button">取消</button> <button type="submit">解锁</button></p>
      </form>`;
      const input = dialog.querySelector("input"), status = dialog.querySelector(".age-unlock__status");
      const [cancel, ok] = dialog.querySelectorAll("button");
      cancel.onclick = () => dialog.close();
      dialog.querySelector("form").onsubmit = async e => {
        e.preventDefault();
        if (!input.value) return;
        ok.disabled = true;
        status.textContent = "解锁中…";
        try {
          // 解密要用浏览器的 crypto.subtle，它只在 HTTPS 或 localhost 下才有；内网用 http://IP 预览时没有
          if (!globalThis.crypto || !crypto.subtle) throw new Error("这个地址不是 HTTPS，浏览器不提供解密接口。线上是 HTTPS 没有这个问题；本地预览请用 http://localhost 打开");
          await loadCore();
          const id = await toIdentity(input.value, f => (status.textContent = `计算中… ${Math.round(f * 100)}%`));
          sessionStorage.setItem(STORE, id);
          input.value = "";
          status.textContent = "";
          dialog.close();
          await revealAll(id);
        } catch (err) {
          status.textContent = "✗ " + (err instanceof RangeError ? "浏览器内存不够，换个浏览器试试" : err.message);
        } finally {
          ok.disabled = false;
        }
      };
      document.body.appendChild(dialog);
    }
    dialog.showModal();
  }

  function lock(label) {
    const el = document.createElement("span");
    el.className = "age-lock";
    el.textContent = label;
    el.title = "加密内容，点击解锁";
    el.setAttribute("role", "button");
    el.tabIndex = 0;
    el.addEventListener("click", ask);
    el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ask(); } });
    return el;
  }

  function init() {
    document.querySelectorAll(".md-typeset code").forEach(code => {
      const token = code.textContent.trim();
      if (!TOKEN.test(token)) return;
      const el = lock("🔒 ••••••");
      items.push({ el, token });
      code.replaceWith(el);
    });
    document.querySelectorAll('.md-typeset a[href*=".age"]').forEach(a => {
      const u = new URL(a.href);
      if (!u.pathname.endsWith(".age")) return;
      const field = decodeURIComponent(u.hash.slice(1));
      u.hash = "";
      const el = lock("🔒 " + a.textContent.trim());
      items.push({ el, url: u.href, field });
      a.replaceWith(el);
    });
    if (!items.length) return;
    const style = document.createElement("style");
    style.textContent = `
      .age-lock { cursor: pointer; padding: .05em .5em; border-radius: .3em; border: 1px dashed currentColor; opacity: .75; white-space: nowrap; }
      .age-lock:hover, .age-lock:focus-visible { opacity: 1; outline: 2px solid var(--md-accent-fg-color); outline-offset: 1px; }
      .age-lock--error { color: #c0392b; }
      .md-typeset code.age-open--block { display: block; white-space: pre-wrap; padding: .6em .8em; margin: .4em 0; }
      .age-unlock { border: 1px solid var(--md-default-fg-color--lighter); border-radius: .5rem; padding: 1.2rem 1.4rem; min-width: min(22rem, 90vw);
        background: var(--md-default-bg-color); color: var(--md-default-fg-color); font-size: .8rem; }
      .age-unlock::backdrop { background: rgba(0, 0, 0, .35); }
      .age-unlock p { margin: 0 0 .6rem; }
      .age-unlock input { width: 100%; box-sizing: border-box; padding: .45rem .6rem; font: inherit; border: 1px solid var(--md-default-fg-color--lighter); border-radius: .3rem; background: transparent; color: inherit; }
      .age-unlock__status { min-height: 1.2em; opacity: .8; }
      .age-unlock__buttons { text-align: right; margin: 0; }
      .age-unlock button { font: inherit; padding: .35rem .9rem; border-radius: .3rem; border: 1px solid var(--md-default-fg-color--lighter); background: transparent; color: inherit; cursor: pointer; }
      .age-unlock button[type=submit] { background: var(--md-primary-fg-color); color: var(--md-primary-bg-color); border-color: transparent; }
      .age-unlock button:disabled { opacity: .4; cursor: wait; }`;
    document.head.appendChild(style);
    const saved = sessionStorage.getItem(STORE);
    if (saved) loadCore().then(() => revealAll(saved)).catch(() => sessionStorage.removeItem(STORE));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
