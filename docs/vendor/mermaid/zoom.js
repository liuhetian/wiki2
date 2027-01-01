// 点 mermaid 图放大：图画在 closed shadow root 里，点图放大的灯箱够不着，这里自己做。
// 点一下把整张图挪进一层铺满屏幕、能横竖滚动的遮罩，图按它原本的尺寸显示；再点一下或按 Esc 放回原处。
// 只给有 mermaid 的页面引入（见 overrides/main.html），样式在同目录的 mermaid.css。
(function () {
  let open = null;                                        // { host, mark, overlay }

  function close() {
    if (!open) return;
    open.mark.replaceWith(open.host);
    open.overlay.remove();
    open = null;
  }

  document.addEventListener("click", e => {
    if (open) { close(); return; }
    const host = e.target.closest && e.target.closest(".md-typeset .mermaid");
    if (!host) return;
    const mark = document.createComment("mermaid");
    const overlay = document.createElement("div");
    overlay.className = "mermaid-zoom md-typeset";
    host.replaceWith(mark);
    overlay.appendChild(host);
    document.body.appendChild(overlay);
    open = { host, mark, overlay };
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
})();
