// @fork manifest — every fork-only behaviour, with the marker text that must exist in the source.
//
// Why this file exists: merging upstream is done by taking upstream's version of a file wholesale
// (accepted-motion.js and model-controls.js were both replaced during the 3.3.0 merge), which
// silently drops fork-only code. Source comments alone do not survive that. This manifest is
// checked by tools/verify-fork.cjs, so a lost feature fails a test instead of being noticed by the
// user weeks later.
//
// Rules for adding an entry:
// - `marker` must be a string that appears verbatim in the source, inside an `@fork ... @endfork`
//   block. Keep it short and unique.
// - `file` is relative to the repo root.
// - `upstream` says whether upstream implements the same behaviour already: 'no' means the feature
//   exists only in this fork and must never be dropped; 'partial' means upstream has a different
//   implementation and the fork version adds something on top.
// - `restore` is the commit that introduced it, so `git show <sha>` recovers the original code.

const FORK_FEATURES = [
  // ── motion ────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'hold-presets',
    file: 'src/accepted-motion.js',
    marker: 'const LED_WORKSPACE_HOLD = 1600;',
    upstream: 'no',
    restore: '8cdb5ab',
    summary: '工作区卡片翻转后停留，按 转场停留 设置缩放（fast .56 / standard 1 / slow 1.6875）',
  },
  {
    id: 'hold-presets-mask',
    file: 'src/accepted-motion.js',
    marker: "hold=kind==='workspace'?Math.round(LED_WORKSPACE_HOLD*workspaceHoldScale()*scale)",
    upstream: 'no',
    restore: '8cdb5ab',
    summary: '工作区遮罩的 hold 与卡片 hold 同步缩放',
  },
  {
    id: 'frame-pacing-bound',
    file: 'src/accepted-motion.js',
    marker: 'const WORKSPACE_MAX_LAG = 0.80;',
    upstream: 'no',
    restore: '8cdb5ab',
    summary: '帧步进上限：长任务最多把翻转延后 80%，避免 560ms 变成数秒',
  },
  {
    id: 'workspace-ordinal-guard',
    file: 'src/accepted-motion.js',
    marker: "if(index.dataset.ordinal===String(ordinal)&&label.textContent===name)return;",
    upstream: 'no',
    restore: 'cc7610a',
    summary: '序数/名字未变时不重启翻转（masthead 因活动、配色、会话列表重渲会打断正在播的动画）',
  },
  {
    id: 'workspace-ticket',
    file: 'src/accepted-motion.js',
    marker: 'const ticket=++workspaceTicket;',
    upstream: 'no',
    restore: 'c1ac440',
    summary: '翻转延后两帧启动，避开同一 tick 的主题/表头重渲；新切换用 ticket 作废未启动的那次',
  },
  {
    id: 'motion-timing-profile',
    file: 'src/accepted-motion.js',
    marker: 'workspace:800,menu:500,dialog:600,composer:360',
    upstream: 'no',
    restore: '8cdb5ab',
    summary: 'fork 的动效时序：工作区翻转 800ms、3 列遮罩 150/90/180、解码窗口 .28-.80、LED 半径 .80',
  },
  {
    id: 'lazy-button-layers',
    file: 'src/accepted-motion.js',
    marker: 'function markButton(button) {',
    upstream: 'partial',
    restore: '8cdb5ab',
    summary: '装饰批次只写 class，不读样式；.acid-fx 图层与那次 getComputedStyle 推迟到首次 hover/press',
  },
  {
    id: 'composer-blur',
    file: 'src/accepted-motion.js',
    marker: 'function blurComposer(node) {',
    upstream: 'no',
    restore: '61b93c5',
    summary: '输入框失焦时四角/横线/指示灯反向收回，动画结束才移除 focused 类',
  },
  {
    id: 'close-persist',
    file: 'src/accepted-motion.js',
    marker: "if(mode==='close'&&!persist)",
    upstream: 'partial',
    restore: '98da71a',
    summary: '关闭后保持裁剪+隐藏（防闪帧），持久节点（SYS 抽屉）传 persist 恢复',
  },
  {
    id: 'cancel-fade',
    file: 'src/accepted-motion.js',
    marker: 'let pendingCancelFinish = null;',
    upstream: 'partial',
    restore: '175632c',
    summary: '取消转场 120ms 淡出，下一次翻转立刻接管，避免图层重叠',
  },

  // ── model panels ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'mark-fill-handback',
    file: 'src/accepted-motion.js',
    marker: "easing=ease, fill='both')",
    upstream: 'no',
    restore: '36bc699',
    summary: '图标露出动画用 backwards 收尾，动画结束后把属性交还给 CSS 的 working 闪动（否则图标冻结）',
  },
  {
    id: 'hold-handback-clone',
    file: 'src/accepted-motion.js',
    marker: 'for(const node of [old,edge,detailCopy,scan])node?.remove();',
    upstream: 'no',
    restore: 'c1ac440',
    summary: '停留开始时的交接把解码副本一起移除，避免名字/路径双份显示',
  },

  // ── model panels ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'classic-panel',
    file: 'src/model-controls.js',
    marker: 'function IndustrialModelControls(',
    upstream: 'no',
    restore: 'e51b9ef',
    summary: 'classic 拆分面板（模型目录 / 思考强度 + 团队行），CORE 为可选项',
  },
  {
    id: 'classic-cluster',
    file: 'src/model-controls.js',
    marker: 'const currentKey = [state.current?.provider, state.current?.model]',
    upstream: 'no',
    restore: '9436902',
    summary: '当前模型置顶 + 按 provider 聚簇 + 右侧徽标 + 左侧色条',
  },
  {
    id: 'core-cluster',
    file: 'src/model-core.js',
    marker: 'function coreProviderHue(value)',
    upstream: 'no',
    restore: '612372c',
    summary: 'CORE 面板同样应用聚簇/置顶/徽标/色条（合并时曾漏掉）',
  },
  {
    id: 'panel-dispatch',
    file: 'src/client.js',
    marker: "installCoreControls(ctx, useAppearance)",
    upstream: 'no',
    restore: 'e51b9ef',
    summary: '安装期按 localStorage 偏好选择 classic / CORE 实现',
  },
  {
    id: 'provider-list-write',
    file: 'src/model-core.js',
    marker: "localStorage.setItem('dsh-industrial-acid-skin:providers'",
    upstream: 'no',
    restore: 'e51b9ef',
    summary: 'CORE 面板同样回写 provider 列表，否则设置页的提供方配色列表恒为空',
  },
  {
    id: 'model-empty-store',
    file: 'src/model-controls.js',
    marker: 'failures: Object.freeze([])',
    upstream: 'no',
    restore: '8eb196a',
    summary: '目录未就绪的兜底 store 必须含 failures，否则打开弹层抛错回退原生',
  },

  // ── settings ─────────────────────────────────────────────────────────────────────────────────
  {
    id: 'fork-settings-group',
    file: 'src/client.js',
    marker: "'forkGroup'",
    upstream: 'no',
    restore: '93a057c',
    summary: 'Fork 专属设置组（模型列表/色条/配色/斜纹/思考面板/CORE 故障）',
  },
  {
    id: 'prefs-reader',
    file: 'src/client.js',
    marker: 'function loadPreferences(config = {}, base = null)',
    upstream: 'no',
    restore: 'c177b19',
    summary: '统一偏好读取；storage 事件不再用局部字面量重建导致字段丢失',
  },
  {
    id: 'prefs-keep',
    file: 'src/client.js',
    marker: 'effortPanel: [\'classic\',\'core\',\'core-split\'].includes(next.effortPanel) ? next.effortPanel : preferences.effortPanel,',
    upstream: 'no',
    restore: 'd8ca0a8',
    summary: '局部更新保留未传字段，避免切换一个设置重置另一个',
  },

  // ── shell / sidebar ──────────────────────────────────────────────────────────────────────────
  {
    id: 'hud-stacked-label',
    file: 'src/shell.js',
    marker: 'acid-hud-label',
    upstream: 'no',
    restore: 'a31ca8b',
    summary: 'BGD / OPS 堆叠标签与 RUNNING·N 会话计数',
  },
  {
    id: 'hud-subagent-counts',
    file: 'src/shell.js',
    marker: 'industrial-acid/subagents',
    upstream: 'no',
    restore: '61b93c5',
    summary: '运行中子智能体计数，工作区仍在跑时不判 done',
  },
  {
    id: 'subagent-per-workspace',
    file: 'src/subagents-host.js',
    marker: 'readable',
    upstream: 'no',
    restore: 'd5f0532',
    summary: '按工作区独立判断完整性，一个失败不截断其它工作区的计数',
  },
  {
    id: 'flyout-scroll',
    file: 'src/sidebar-next.js',
    marker: 'acid-ws-fly-more',
    upstream: 'no',
    restore: '95a8dfe',
    summary: '悬停卡 ↓ N MORE、PageUp/PageDown、hover 高亮滚动条',
  },
  {
    id: 'flyout-blink',
    file: 'src/sidebar-next.js',
    marker: "node.dataset.acidAttn=on?'1':'0'",
    upstream: 'no',
    restore: '53df133',
    summary: '等待用户干预的会话灯闪烁；用属性切换而不是 CSS 动画（皮肤重解析样式表会重启动画）',
  },
  {
    id: 'flyout-status-dots',
    file: 'src/sidebar-next.css',
    marker: '.acid-ws-fly-dot[data-status=attention]{',
    upstream: 'no',
    restore: '53df133',
    summary: '会话状态灯：attention 用待办色（可全局覆盖），working 蓝、done 绿；marathon 变方块',
  },
  {
    id: 'flyout-paging',
    file: 'src/sidebar-next.js',
    marker: "'PageDown'",
    upstream: 'no',
    restore: '95a8dfe',
    summary: '悬停卡 PageUp/PageDown 翻页，列表获取焦点后键盘可滚动',
  },
  {
    id: 'flyout-new-chat',
    file: 'src/sidebar-next.js',
    marker: "className:'acid-ws-fly-new'",
    upstream: 'no',
    restore: '95a8dfe',
    summary: '卡片头部镜像原生的“新建会话”按钮',
  },
  {
    id: 'flyout-drop-marker',
    file: 'src/sidebar-next.js',
    marker: "'data-drop-side'",
    upstream: 'no',
    restore: '95a8dfe',
    summary: '会话行拖拽换序，落点用 data-drop-side 画前后分隔线',
  },
  {
    id: 'flyout-overflow-mirror',
    file: 'src/sidebar-next.js',
    marker: "className:'acid-ws-fly-overflow'",
    upstream: 'no',
    restore: '95a8dfe',
    summary: '镜像原生「展开更多会话」，展开后列表跟着变长',
  },
  {
    id: 'flyout-colour-bar',
    file: 'src/sidebar-next.js',
    marker: "className:'acid-ws-color-bar'",
    upstream: 'no',
    restore: '95a8dfe',
    summary: '卡片底部工作区配色条与调色入口',
  },
  {
    id: 'flyout-empty',
    file: 'src/sidebar-next.js',
    marker: "className:'acid-ws-fly-empty'",
    upstream: 'no',
    restore: '95a8dfe',
    summary: '无会话时的空态提示',
  },
  {
    id: 'flyout-coalesce',
    file: 'src/sidebar-next.js',
    marker: 'coalesce',
    upstream: 'no',
    restore: '746247e',
    summary: '悬停卡行读取合帧，避免每次 token 重建列表',
  },

  // ── build ────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'atomic-bundle',
    file: 'tools/build.cjs',
    marker: 'fs.renameSync(tempPath, bundlePath);',
    upstream: 'no',
    restore: '00f5583',
    summary: '构建产物原子写（.tmp + rename），避免宿主读到半个文件回退原生',
  },
];

// Files scanned for @fork/@endfork markers. Kept here so the tool and the test agree on the list.
const FORK_MARKER_FILES = [
  'src/accepted-motion.js',
  'src/model-controls.js',
  'src/model-core.js',
  'src/client.js',
  'src/shell.js',
  'src/sidebar-next.js',
  'src/subagents-host.js',
  'src/question-acid.css',
  'tools/build.cjs',
];

module.exports = { FORK_FEATURES, FORK_MARKER_FILES };
