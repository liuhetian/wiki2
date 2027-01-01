# 分支演示

演示页，看完删。改下拉框和输入框，没选中的那段会变淡；点标题右边的复制按钮，贴出来看。

帮我拆解<input name="项目" placeholder="项目名" required>这个项目。

关键机制要不要实际跑一遍：<select name="实跑"><option>是</option><option>否</option></select>

<div data-when="实跑=是" markdown>

## 实跑

- 拆出要演示的关键片段单独跑
- 每一步贴运行结果，跑在<input placeholder="哪台机器">上

</div>

<div data-when="实跑=否" markdown>

不实跑：每节只贴模版，效果块省掉。

</div>

<div data-when="原以为" markdown>

我原来以为它是<input name="原以为" placeholder="可选：你原来的理解">，请指出哪里不对。

</div>

最后用三句话总结。
