# 新会话交接提示词（直接粘贴给下一个 Agent）

你是接手这个项目的 Agent。先读这份交接，再动手：

**必读**：`E:\Misc\DSH-Plugin-Coding\GitRepo-AcidSkin\docs\HANDOVER-20261201.md`（未提交，就在工作区里）——至少读第 0、3、4、9 节。

---

## 一、事实基线（不要自己重新推断）

- 用户环境：**DSH Desktop 0.2.2-rc.5**，profile = `desktop`，Windows 11。用户常在深夜开发，回复要简洁。
- 仓库：`E:\Misc\DSH-Plugin-Coding\GitRepo-AcidSkin`（用户自己的 fork，源作者是 `yasneg616`，别推错仓库）。
- 当前分支 `fr0z3/perf-motion-and-model-slot`，4 个提交（性能 / 图标选择器 / 插件页配置 / 翻牌防重播），**141/142 测试全绿，未 push**。
- profile 里现在跑的是**官方 v3.2.0**，不是 fork 版；另有一个 `link:` 安装的 `dsh-question-acid` 正在给提问卡片换皮。
- 用户未要求 push，**不要推**。

## 二、当前唯一目标（先只做这件事）

修提问卡片的两个问题，且**必须先取证**：

1. **空白行**：DOM 里 `textContent` 有内容（例如 `2乙`），屏幕上却是空白 + 蓝色 1px 边框。
2. **选中不反白**：`aria-checked="true"` 的行没有变成主色底，用户描述"反白之后被遮盖"。

**取证命令在交接文档第 4 节**（三条 `getComputedStyle` / `elementFromPoint`）。判读表也在那一节。

> 硬性要求：**没有 computedStyle 结果之前，不要改任何 CSS 选择器。** 前一个 Agent 因为"猜结构"浪费了三轮。

### 复现与取证流程（照这个走）

1. **先确认皮肤是开的**：`document.documentElement.hasAttribute('data-industrial-acid')` 必须为 `true`；否则先让用户切换画布/重启，别改 CSS。
2. **发一道最小题撑开卡片**：`ask_user_question`，单选，三个短选项 `甲 / 乙 / 丙`。这个配方已经稳定复现"第 2 行空白"两次。
   - 注意：只发工具调用；说明写进 `question` 正文，别写在正文外。
3. **让用户取证**：右键点空白行 → 检查（`$0` 指向该行），依次跑文档第 4 节三条命令。
4. 用户若不便操作，退而求其次：对每一行同时取 `textContent` 和 `getBoundingClientRect()`，
   空白行会表现为"有文字但 rect 里没有文字层高度"，或"文字层 color 等于底色"。
5. 拿到数据再改**一条**规则，然后让用户重启 DSH 复看。

### 已经对的部分（不要重做）

当前 `client.js` 里这几条**已生效并已确认**（卡片变成直角 + 细边、行间细线可见）：

- `[data-question-key] > section`（卡片就是 `<section class="wnLwla_card">`）
- `[data-option-row]` 的细线、`[role=radio] > span:first-child` 的方形序号格
- `footer` 上边线、按钮直角

所以问题只在两处：**空白行** 与 **选中态背景**。

## 三、硬约束（违反会直接惹麻烦）

- ❌ 不 push、不开 PR、不改远端。
- ❌ 不把 fork 皮肤装进 profile（会失去 v3.2.0 对照组，用户要求先做完 D 归因）。
- ❌ 不动用户的其他插件与配置（`dsh-surcharge-guard`、`dsh-cost-meter` 等都在跑）。
- ❌ 不重写整份 CSS。一次只改一条规则/一个变量，改完让用户看一眼再继续。
- ⚠️ `dsh-question-acid` 是 **`link:` 安装**：改它的 `client.js` 后，**必须让用户重启 DSH** 才生效（改前端刷新不够，原因见交接文档第 3 节"rev 404"）。

## 四、完成标准（三个都能验证）

1. `[...document.querySelectorAll('style')].filter(s=>s.textContent.includes('data-question-key')).length === 1`
2. 卡片打开时不再出现空白行（任意选项都能看到文字）
3. 选中行：背景 = 当前工作区色，文字可读（对比度 ≥ 4.5:1）

## 五、之后的队列（每项开工前先问用户）

1. 题面颜色改为跟随工作区：`--q-acid: var(--acid-ws-context)` / `--q-ink: var(--acid-ws-context-fore)`（用户自己提的，方向已定）。
2. **串行门**：侧栏浮层退场动画没播完就不开下一个；默认档位也生效（用户已确认方案，不新增档位）。
3. **高级动效覆盖区**：放插件页配置，三态 override（跟随档位/强制开/强制关）+ 倍速 0.7×/1×。
4. 把 `dsh-question-acid` 的 CSS 并入皮肤 `src`（视觉确认后再并）。
5. 装 fork 版到 profile（**必须在 D 归因之后**）。

## 六、沟通协议

- 中文，直接给结论，少铺垫。
- 需要用户做 DevTools 操作时：**先发一条普通消息讲步骤，再单独发工具调用**。不要把 `<ask_user_question>` 之类的标记写进正文——会被当成纯文本显示（前一个 Agent 犯过三次，另一个 Agent 也犯过，与插件无关）。
- 任何要求重启的操作，先说清：为什么必须重启、这次之后能不能不再重启。用户已经重启了三四次。

## 七、环境命令（Windows，DSH 自带 Electron 当 node）

```powershell
$dst = 'E:\Misc\DSH-Plugin-Coding\GitRepo-AcidSkin'
$node = $env:DSH_NODE_EXECUTABLE

# 构建
$s=[System.Diagnostics.ProcessStartInfo]::new($node)
$s.ArgumentList.Add('tools/build.cjs')
$s.WorkingDirectory=$dst
$s.Environment['ELECTRON_RUN_AS_NODE']='1'
$s.UseShellExecute=$false
[System.Diagnostics.Process]::Start($s).WaitForExit()

# 测试（逐个文件传参；不要用 --test tests/ 目录形式，Node 24 会报 Cannot find module）
$files = Get-ChildItem "$dst\tests" -Filter '*.test.cjs' | ForEach-Object { 'tests/'+$_.Name }
$s=[System.Diagnostics.ProcessStartInfo]::new($node)
foreach($a in @('--test') + $files){ $s.ArgumentList.Add($a) }
$s.WorkingDirectory=$dst
$s.Environment['ELECTRON_RUN_AS_NODE']='1'
$s.UseShellExecute=$false
[System.Diagnostics.Process]::Start($s).WaitForExit()
```

## 八、故障速查

| 现象 | 原因 | 处理 |
|---|---|---|
| 改了 `question-acid` 的 CSS 没反应 | client 模块 rev 过期（运行中改了 link 包） | 让用户**重启 DSH**，不是刷新 |
| 卡片完全不出现 | 工具调用被写成正文文本 | 只发调用，或把说明塞进 `question` 正文 |
| `style[...data-question-key]` 数量为 0 | 模块没执行（404）或皮肤未激活 | 先查 `document.documentElement.hasAttribute('data-industrial-acid')`，再查 Network |
| 切工作区"播一半被掐" | `calibrateWorkspace` 被重渲染打断 | fork 版已修（`cc7610a`），但**尚未安装** |

## 九、不要做的事

- 不要重新分析 PR #18/#20/#24——交接文档第 2 节已有结论。
- 不要动 `cordis.patch.yml` 里的 Host 配置。
- 不要为了让测试变绿去改断言（除非行为是有意变更，且要在提交信息里写明）。
- 不要假设"未验证项"已经验证过——文档第 10 节列了清单。
