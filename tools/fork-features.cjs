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
// - `restore` names a reachable commit with the same code marker (`git show <sha>:<file>`).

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
    marker: "hold=kind==='workspace'?workspaceHold(acceptedDuration('workspace',motion))",
    upstream: 'no',
    restore: 'a68b5c3',
    summary: '工作区遮罩的 hold 与卡片 hold 同步缩放',
  },
  {
    id: 'frame-pacing-bound',
    file: 'src/accepted-motion.js',
    marker: 'const WORKSPACE_MAX_LAG = 0.80;',
    upstream: 'no',
    restore: 'c48fe4c',
    summary: '帧步进上限：长任务最多把翻转延后 80%，避免 800ms 变成数秒',
  },
  {
    id: 'workspace-ordinal-guard',
    file: 'src/accepted-motion.js',
    marker: 'if(index.dataset.ordinal===String(ordinal)&&label.textContent===name){cancelPendingWorkspace();return;}',
    upstream: 'no',
    restore: '051026e',
    summary: '序数/名字未变时不重启翻转（masthead 因活动、配色、会话列表重渲会打断正在播的动画）',
  },
  {
    id: 'workspace-ticket',
    file: 'src/accepted-motion.js',
    marker: 'pendingWorkspace={button,index,label,ordinal,name};',
    upstream: 'no',
    restore: '051026e',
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
    restore: '99717ee',
    summary: '装饰批次只写 class，不读样式；普通按钮按下才建层，关键按钮首次悬停或聚焦即建层',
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
    marker: 'if (aOwn !== bOwn) return aOwn ? -1 : 1;',
    upstream: 'no',
    restore: '051026e',
    summary: '当前模型置顶 + 按 provider 聚簇 + 右侧徽标 + 左侧色条',
  },
  {
    id: 'core-cluster',
    file: 'src/model-core.js',
    marker: 'if (aOwn !== bOwn) return aOwn ? -1 : 1;',
    upstream: 'no',
    restore: '051026e',
    summary: 'CORE 面板同样应用聚簇/置顶/徽标/色条（合并时曾漏掉）',
  },
  {
    id: 'panel-dispatch',
    file: 'src/client.js',
    marker: "installModelControls(ctx, useAppearance, ModelPanelHost)",
    upstream: 'no',
    restore: '0490857',
    summary: '一次注册覆盖经典拆分 / CORE 拆分与合并 / 战地终端，设置变化时即时切换；原生三合一仍是启动选项',
  },
  {
    id: 'optional-terminal', file: 'src/model-core.js', marker: "panelMode = layoutMode ?? appearance.effortPanel", upstream: 'partial', restore: '0490857',
    summary: '上游战地终端改为可选，不替换经典和 CORE，不受 CORE 故障开关影响',
  },
  {
    id: 'shared-model-slot', file: 'src/model-core.js', marker: 'installModelControls(ctx, useAppearance, CorePanel);', upstream: 'no', restore: '3ffb98a',
    summary: '所有面板复用同一注册器，避免 CORE 漏掉注册修复',
  },
  {
    id: 'panel-switcher', file: 'src/model-core.js', marker: 'function ModelPanelHost(props) {', upstream: 'no', restore: '0490857',
    summary: '单一模型槽注册内按设置即时切换皮肤布局；切到宿主原生三合一时保留上一个皮肤布局直到重启',
  },
  {
    id: 'model-options-owner', file: 'src/model-controls.js', marker: "slots.inject('conversation.input.right', () => slots.register({", upstream: 'no', restore: '3ffb98a',
    summary: '宿主或插件已声明 options/pane 子槽时，皮肤仍在模型槽位注册面板，只把自己的子槽声明为可枚举，宿主已声明的以只读 getter 借给 renderSlot',
  },
  {
    id: 'terminal-trigger',
    file: 'src/model-core.js',
    marker: "'data-terminal':'', 'data-max':snapshot.max?'':undefined, disabled,",
    upstream: 'no',
    restore: '47101fa',
    summary: '战地终端单触发器显示 [终端图标] 模型 / [推理强度]，MAX 时强度用工作区色',
  },
  {
    id: 'model-pane',
    file: 'src/model-core.js',
    marker: 'const [pane, setPane] = React.useState(null);',
    upstream: 'no',
    restore: '16af09c',
    summary: '皮肤模型面板向选项行提供 openPane 并渲染 keyed pane 子槽，让智能体协作设置可点开',
  },
  {
    id: 'provider-list-write',
    file: 'src/model-core.js',
    marker: "localStorage.setItem('dsh-industrial-acid-skin:providers'",
    upstream: 'no',
    restore: '9259f7d',
    summary: 'CORE 面板同样回写 provider 列表，否则设置页的提供方配色列表恒为空',
  },
  {
    id: 'model-empty-store',
    file: 'src/model-controls.js',
    marker: 'getSnapshot: () => EMPTY_MODEL_SNAPSHOT',
    upstream: 'no',
    restore: 'a042841',
    summary: '目录未就绪时返回稳定快照并保留 failures，避免循环重绘或弹层报错',
  },

  // ── settings ─────────────────────────────────────────────────────────────────────────────────
  {
    id: 'fork-settings-group',
    file: 'src/client.js',
    marker: "t('forkGroup')",
    upstream: 'no',
    restore: '93a057c',
    summary: 'Fork 专属设置组（模型列表/色条/配色/斜纹/思考面板/CORE 故障）',
  },
  {
    id: 'prefs-reader',
    file: 'src/client.js',
    marker: 'function loadPreferences(config = {}, base = null)',
    upstream: 'no',
    restore: '051026e',
    summary: '统一偏好读取；storage 事件不再用局部字面量重建导致字段丢失',
  },
  {
    id: 'prefs-keep',
    file: 'src/client.js',
    marker: 'localStorage.setItem(preferenceKeys[field],',
    upstream: 'no',
    restore: '051026e',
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
    marker: "await hostRpc('industrial-acid/subagents',{workspaces:ids})",
    upstream: 'no',
    restore: 'eaf160b',
    summary: '运行中子智能体计数，工作区仍在跑时不判 done',
  },
  {
    id: 'subagent-per-workspace',
    file: 'src/subagents-host.js',
    marker: 'entry.running += result.running;',
    upstream: 'no',
    restore: 'eaf160b',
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
    marker: "if(reduced?.matches||globalThis.document?.documentElement?.getAttribute?.('data-industrial-motion')==='off')",
    upstream: 'no',
    restore: 'a68b5c3',
    summary: '等待用户干预的会话灯闪烁；用属性切换而不是 CSS 动画（皮肤重解析样式表会重启动画）',
  },
  {
    id: 'flyout-status-dots',
    file: 'src/sidebar-next.css',
    marker: '.acid-ws-flyout[data-acid-attn="1"] .acid-ws-fly-dot[data-status=attention]{opacity:.3!important}',
    upstream: 'no',
    restore: '53df133',
    summary: '会话状态灯：attention 用待办色（可全局覆盖），working 蓝、done 绿；marathon 变方块',
  },
  {
    id: 'flyout-paging',
    file: 'src/sidebar-next.js',
    marker: "event.key==='PageDown'||event.key==='PageUp'",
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
    marker: 'if(!frame)frame=schedule(read);',
    upstream: 'no',
    restore: 'a68b5c3',
    summary: '悬停卡行读取合帧，避免每次 token 重建列表',
  },

  {
    id: 'classic-team-fallback',
    file: 'src/model-controls.js',
    marker: '...(targetEffort || snapshot.effortLabel === undefined ? [',
    upstream: 'no',
    restore: '051026e',
    summary: '无思考按钮时，经典面板将团队行移回模型目录',
  },
  {
    id: 'core-team-fallback',
    file: 'src/model-core.js',
    marker: 'showEffort || snapshot.effortLabel === undefined ? optionsRow() : null',
    upstream: 'no',
    restore: '051026e',
    summary: 'CORE 拆分面板没有思考按钮时保留协作入口',
  },
  {
    id: 'core-rollback',
    file: 'src/model-core.js',
    marker: 'submittedCore.land(Math.max(0, saved), { quiet: true });',
    upstream: 'partial',
    restore: '051026e',
    summary: '思考等级保存失败，CORE 安静回滚到宿主快照',
  },
  {
    id: 'core-glitch-off',
    file: 'src/model-controls.css',
    marker: 'html[data-acid-core-glitch=off] .acid-core-stripe',
    upstream: 'no',
    restore: '051026e',
    summary: 'CORE 故障动效关闭时停用 MAX 斜纹',
  },
  {
    id: 'workspace-direction',
    file: 'src/shell.js',
    marker: "workspace.index>(last.index??0)?'left-right':'right-left'",
    upstream: 'partial',
    restore: 'a68b5c3',
    summary: '按工作区序号传入有效遮罩方向',
  },
  {
    id: 'workspace-return',
    file: 'src/workspaces.js',
    marker: 'activeAcceptedMotion?.cancelPendingWorkspace();',
    upstream: 'no',
    restore: '051026e',
    summary: '快速切回时丢弃过期的两帧翻转请求',
  },
  {
    id: 'running-light-controls',
    file: 'src/client.js',
    marker: "value:state.workingPace,disabled:state.workingPulse==='steady'",
    upstream: 'no',
    restore: 'a2f3549',
    summary: '会话运行灯样式和节奏独立设置；常亮时保留节奏但禁用选择器',
  },
  {
    id: 'running-light-motion',
    file: 'src/chrome.css',
    marker: '[data-acid-working-pulse=breathe] .acid-ws-fly-dot[data-status=working]',
    upstream: 'no',
    restore: 'a2f3549',
    summary: '平滑呼吸只作用于运行会话，不改变待确认慢闪',
  },
  {
    id: 'working-dot',
    file: 'src/chrome.css',
    marker: 'html[data-acid-chrome=marathon][data-industrial-motion=off] .acid-ws-fly-dot',
    upstream: 'partial',
    restore: 'a68b5c3',
    summary: '运行灯跟随动效开关，不以强制透明度覆盖动画',
  },
  {
    id: 'flyout-header',
    file: 'src/sidebar-next.js',
    marker: 'number:formatWorkspaceIndex(ordinal),path:entry.item.path',
    upstream: 'partial',
    restore: 'a68b5c3',
    summary: '悬停卡标题、编号与位置跟随重排和重命名',
  },
  {
    id: 'flyout-row-identity',
    file: 'src/sidebar-next.js',
    marker: 'before.row!==after.row||before.draggable!==after.draggable',
    upstream: 'partial',
    restore: 'a68b5c3',
    summary: '刷新原生节点和 draggable 快照，不能只比较可见文本',
  },
  {
    id: 'live-roots',
    file: 'src/subagents-host.js',
    marker: 'sessions.filter(key => !live || live.has(key))',
    upstream: 'no',
    restore: 'eaf160b',
    summary: '按在线根会话过滤目录，不再截断前 12 条',
  },
  {
    id: 'catalog-errors',
    file: 'src/subagents-host.js',
    marker: "if (row.kind === 'diagnostic') errors.push",
    upstream: 'no',
    restore: 'eaf160b',
    summary: '子目录诊断导致部分计数，不得缓存为成功结果',
  },
  {
    id: 'focus-corners',
    file: 'src/accepted-motion.js',
    marker: "keyButton(button)&&decorateButton(button))button.dataset.acidKey=''",
    upstream: 'partial',
    restore: '99717ee',
    summary: '首次 Tab 进入关键按钮时也启用角标',
  },

  // ── fork appearance experiments ────────────────────────────────────────────────────────────────
  {
    id: 'material-lab-mode', file: 'src/material-lab.js', marker: 'function activeMaterial(state,field)', upstream: 'no', restore: 'ebc7e1f',
    summary: '默认皮肤的素材拼搭层；合约生效时暂停并在解约后恢复',
  },
  {
    id: 'material-lab-options', file: 'src/material-lab.js', marker: 'function labSettings(state,prefix,t,update)', upstream: 'no', restore: 'ebc7e1f',
    summary: 'Fork 专属设置中的素材拼搭选材与合约禁用状态',
  },
  {
    id: 'cyac-attention-option', file: 'src/material-lab.js', marker: "cyacAttention: ['blink','steady']", upstream: 'no', restore: 'ebc7e1f',
    summary: 'CyAc 合约待干预框独立闪烁/常亮，不改变状态优先级',
  },
  {
    id: 'cyac-attention-steady', file: 'src/faction-house.css', marker: 'box-shadow:inset 0 0 0 1px var(--mf-ground)', upstream: 'no', restore: 'ebc7e1f',
    summary: 'CyAc 待干预边框的常亮样式，保留动效停止语义',
  },
  {
    id: 'material-lab-sync', file: 'src/client.js', marker: 'syncLab(document.documentElement,preferences)', upstream: 'no', restore: 'ebc7e1f',
    summary: '逐项素材偏好只写对应根属性，合约时暂停并恢复',
  },
  {
    id: 'material-lab-controls', file: 'src/client.js', marker: 'labSettings(state,prefix,t,updateAppearance)', upstream: 'no', restore: 'ebc7e1f',
    summary: 'Fork settings group: the material lab controls',
  },
  {
    id: 'material-lab-css', file: 'tools/build.cjs', marker: "fs.readFileSync(path.join(root, 'src/material-lab.css'), 'utf8')", upstream: 'no', restore: 'ebc7e1f',
    summary: 'the lab layout sheet is concatenated into the built CSS',
  },
  {
    id: 'material-lab-layout', file: 'src/material-lab.css', marker: '.acid-lab-parts .acid-setting-row{flex-wrap:wrap', upstream: 'no', restore: '8520108',
    summary: 'layout rules for the material lab list; the study preview is gone',
  },

  {
    id: 'material-shutter', file: 'src/accepted-motion.js', marker: "const house=cols>1&&!quiet?houseShutter(direction,houseKey(kind==='workspace'?'transition':null)):null", upstream: 'no', restore: 'ebc7e1f',
    summary: '只让工作区多列遮罩借用拼搭的锯齿切口，弹层与悬停不误借',
  },
  {
    id: 'hud-state-count', file: 'src/shell.js', marker: 'function workspaceSessionCounts(items,statuses)', upstream: 'no', restore: 'ebc7e1f',
    summary: 'HUD 数字只计入当前 NEEDS YOU / RUNNING / UNREAD 状态',
  },
  {
    id: 'material-auto-marks', file: 'src/sidebar-next.js', marker: 'const keepOriginal=plain || (mark.manual && !houseKey())', upstream: 'no', restore: 'ebc7e1f',
    summary: '手选工作区图标优先，只有 AUTO 才借用素材拼搭图案',
  },
  {
    id: 'material-flyout', file: 'src/faction-house.css', marker: 'html[data-acid-chrome=marathon]:is([data-acid-faction],[data-acid-lab-flyout]) .acid-ws-fly-head', upstream: 'no', restore: 'ebc7e1f',
    summary: '悬停卡只借用选定抬头和入场素材，淡入时跳过逐行动效',
  },
  {
    id: 'material-mask', file: 'src/faction-house.css', marker: 'repeating-linear-gradient(180deg,#0C1AB4 0 10px', upstream: 'no', restore: 'ebc7e1f',
    summary: '工作区遮罩按拼搭选材换材质，合约选择仍优先',
  },
  {
    id: 'material-lab-build', file: 'tools/build.cjs', marker: "fs.readFileSync(path.join(root,'src/material-lab.js'),'utf8')", upstream: 'no', restore: 'ebc7e1f',
    summary: '构建时将素材拼搭逻辑插入客户端占位符',
  },
  // ── DpSk contract and the shared return to Custom ────────────────────────────────────────────
  {
    id: 'dpsk-identity', file: 'src/dpsk.js', marker: 'const DPSK = {', upstream: 'no', restore: '44e136c',
    summary: 'DpSk 身份、原像素鲸、双语文案和日夜色板的共同来源',
  },
  {
    id: 'dpsk-board', file: 'src/faction.js', marker: 'FACTION_ORDER.concat(FACTION_FORK).map', upstream: 'no', restore: '44e136c',
    summary: '六张原卡下方独立展示 DpSk，不改变 UESC 解锁条件',
  },
  {
    id: 'dpsk-canvas', file: 'src/client.js', marker: "preferences.faction==='dpsk' ? preferences.dpskCanvas", upstream: 'no', restore: '44e136c',
    summary: '合约单独解析白天、黑天或跟随系统，不写入自订画布',
  },
  {
    id: 'echo-picker', file: 'src/shell.js', marker: 'dpskModePicker(props.t,appearance.dpskCanvas,props.updateAppearance)', upstream: 'no', restore: '44e136c',
    summary: '配色盘两页都能切换 DpSk 明暗，无需解约',
  },
  {
    id: 'dpsk-chrome', file: 'src/dpsk.css', marker: 'html[data-acid-chrome=marathon][data-acid-faction=dpsk][data-industrial-mode=day]', upstream: 'no', restore: '44e136c',
    summary: '横卡及 DpSk 明暗主题，只覆盖对应合约',
  },
  {
    id: 'dpsk-send-key', file: 'src/dpsk.css', marker: 'background:var(--line)!important;color:var(--line-ink)!important', upstream: 'no', restore: '68979cf',
    summary: 'DpSk 的提交/停止键用合约自己的线色（夜间青、纸面蓝），不再沿用 Marathon 绿',
  },
  {
    id: 'contract-greetings', file: 'src/faction.js', marker: 'FACTION_SUBTITLES[key][lang]', upstream: 'no', restore: 'fa2bfbb',
    summary: '八份合约的中英文首页短句，独立于签入台词',
  },
  {
    id: 'contract-hero', file: 'src/shell.js', marker: "style.setProperty('--acid-faction-subtitle',JSON.stringify(subtitle))", upstream: 'no', restore: 'fa2bfbb',
    summary: '随合约和界面语言更新首页副标题，退出时清理',
  },
  {
    id: 'contract-subtitle', file: 'src/faction-house.css', marker: 'content:var(--acid-faction-subtitle,none)', upstream: 'no', restore: 'fa2bfbb',
    summary: '合约副标题放在主标题下方的单独一行，窄栏截断',
  },
  {
    id: 'dpsk-activity', file: 'src/dpsk.js', marker: 'activityColors:[', upstream: 'no', restore: 'fa2bfbb',
    summary: 'DpSk 日间蓝色底上的独立四色用量标尺',
  },
  {
    id: 'activity-ramp', file: 'src/token-activity.js', marker: 'palette.activityColors ??', upstream: 'no', restore: 'fa2bfbb',
    summary: '日历、图例和折叠栏共用当前色板的用量标尺',
  },
  {
    id: 'dpsk-activity-ground', file: 'src/dpsk.css', marker: '.acid-token-activity{background:var(--acid-sidebar-bg)}', upstream: 'no', restore: 'fa2bfbb',
    summary: 'DpSk 白天经典侧栏与折叠栏日历使用与 SYS 一致的底色',
  },
  {
    id: 'terminal-ink', file: 'src/skin.css', marker: '[data-terminal]{--dsw-alias-markdown-code-block:#121711', upstream: 'no', restore: '7eb4d75',
    summary: 'run-command terminal keeps dark surface and light ink in day mode',
  },
  {
    id: 'sidebar-ink', file: 'src/chrome.css', marker: '--acid-sidebar-fore:var(--mf-text);', upstream: 'no', restore: '199c733',
    summary: '经典侧栏的墨色跟着它被画在上面的 mf-panel 走，深色日间强调色不再把会话文字冲成浅色',
  },
  {
    id: 'dpsk-zone', file: 'src/zone-intro.js', marker: "const ink=mode==='day'?f.paper.surface:f.palette.accent;", upstream: 'no', restore: '3ffb98a',
    summary: '开场地图按 DpSk 独立日夜显示高对比度字卡和原像素鲸',
  },
  {
    id: 'dpsk-echo', file: 'src/dpsk-echo.js', marker: 'echoReceiver(c,S,t,left,bottom,width,H-bottom)', upstream: 'no', restore: '093dab7',
    summary: '03H 签入专片 ECHO、RX 波形、等深线和原像素鲸',
  },
  {
    id: 'material-house-key', file: 'src/faction-house.js', marker: 'FACTION_ORDER.includes(key)||FACTION_FORK.includes(key)', upstream: 'no', restore: '44e136c',
    summary: '按部件解析借用素材；包括 DpSk，真实合约始终优先',
  },
  {
    id: 'echo-ops', file: 'src/faction-house.js', marker: 'dpsk:DPSK.ops', upstream: 'no', restore: '44e136c',
    summary: '将 DpSk 专属词接到 OPS 与转场确认字样',
  },
  {
    id: 'echo-pipe', file: 'src/house-line.js', marker: 'speed:260,pulses:2,gap:.16', upstream: 'no', restore: '44e136c',
    summary: 'DpSk 环形合约线与双脉冲，不改变其他合约走线',
  },
  {
    id: 'echo-lab', file: 'src/material-lab.js', marker: '...FACTION_ORDER, ...FACTION_FORK', upstream: 'no', restore: '44e136c',
    summary: '拼搭的六类选材允许借用 DpSk，不把隐藏合约加入选项',
  },
  {
    id: 'echo-spectrum', file: 'src/dpsk-echo.js', marker: 'class="mk-echo-bin"', upstream: 'no', restore: '3e43340',
    summary: 'DpSk 雷达下方按工作区生成五、六或八柱回波图',
  },
  {
    id: 'echo-phase', file: 'src/dpsk.css', marker: 'animation-delay:calc(var(--echo-phase) * var(--echo-period))', upstream: 'no', restore: '3e43340',
    summary: '回波柱和指针共用周期，按指针初始角度校准峰值',
  },
  {
    id: 'echo-workspace-seed', file: 'src/sidebar-next.js', marker: 'workspaceSeed:markSeed(id)', upstream: 'no', restore: '3e43340',
    summary: '手选同款自订图标的工作区在 DpSk 下仍有各自的雷达图',
  },
  {
    id: 'active-waiting-mark', file: 'src/faction-house.css', marker: '.acid-ws-mark-body{animation:acid-mk-invert', upstream: 'no', restore: '3e43340',
    summary: '待干预的激活色卡仅反色图标，保留常亮和减少动效设置',
  },
  {
    id: 'echo-waiting', file: 'src/dpsk.css', marker: '[data-acid-ws-status=attention]:not([data-acid-ws-active])', upstream: 'no', restore: '3e43340',
    summary: 'DpSk 未激活色卡闪边框，日间图标加深',
  },
  {
    id: 'dpsk-credit', file: 'src/faction.js', marker: 'FORK (FR0Z3)', upstream: 'no', restore: '3e43340',
    summary: 'DpSk 合约卡署名，保留日夜标签',
  },
  {
    id: 'dialog-portal', file: 'src/shell.js', marker: "createPortal(h('dialog',", upstream: 'no', restore: 'cea5614',
    summary: 'palette/workspace/token dialogs render through a portal outside the masthead drag region',
  },
  {
    id: 'dialog-nodrag', file: 'src/planar.css', marker: '.acid-dialog{-webkit-app-region:no-drag}', upstream: 'no', restore: 'cea5614',
    summary: 'a dialog box is never a window drag region, so its close key always clicks',
  },
  {
    id: 'echo-materials', file: 'src/dpsk-echo.js', marker: 'GROUND_SCENES.dpsk=c=>', upstream: 'no', restore: '44e136c',
    summary: '借用现有控制器绘制等深线、工作区标记、点阵、速率表和转场切口',
  },
  {
    id: 'dpsk-materials', file: 'src/dpsk.css', marker: 'animation:acid-hf-dpsk ', upstream: 'no', restore: '44e136c',
    summary: 'DpSk 局部素材样式；淡入模式不播放悬停卡逐行动效',
  },
  {
    id: 'return-film', file: 'src/return-film.js', marker: 'function returnEcho(t)', upstream: 'no', restore: '093dab7',
    summary: '03H 通用归还、HOME 回波与信号收束和 READY 奇上偶下四片退场',
  },
  {
    id: 'link-player', file: 'src/house-link.js', marker: 'const draw=returning?returnFrame:linkFrame;', upstream: 'partial', restore: '44e136c',
    summary: '签入和归还共用单一可取消播放器，停止时完成切换，卸载时撤回',
  },
  {
    id: 'release-handoff', file: 'src/client.js', marker: 'playFactionLink(null,{getMotion,lang,sound:skinSound,onSwap:()=>commitAppearance(next)})', upstream: 'no', restore: '2f2b1be',
    summary: '只有本地主动解约走归还片，改签和跨窗口同步不插播',
  },
  {
    id: 'release-surface', file: 'src/shell.js', marker: 'setPaletteOpen(false);setPicker(false);setColorTarget(null);setContractPick(null);', upstream: 'no', restore: '44e136c',
    summary: '解约先关配色盘和浮层，归还后露出原工作台',
  },
  {
    id: 'ops-session-target', file: 'src/shell.js', marker: 'function opsSessionTargets(item,statuses,byId,projections,hasChildren)', upstream: 'no', restore: '2f2b1be',
    summary: 'BGD OPS 单一活跃会话直达，多会话进入选择框',
  },
  {
    id: 'ops-session-picker', file: 'src/shell.js', marker: "className:'acid-workspace-option acid-ops-session'", upstream: 'no', restore: '2f2b1be',
    summary: '在工作区包含多个活跃会话时显示可访问的会话选择框',
  },
  {
    id: 'ops-session-open', file: 'src/client.js', marker: 'id=>ctx.uiWorkspace.openSession(id)', upstream: 'no', restore: '2f2b1be',
    summary: 'OPS 打开已有会话，不调用可能新建空白对话的工作区接口',
  },
  {
    id: 'ops-session-style', file: 'src/planar.css', marker: '.acid-ops-session:focus-visible{outline:', upstream: 'no', restore: '2f2b1be',
    summary: '会话列表复用工作区对话框，支持键盘焦点和工作区色标',
  },
  {
    id: 'return-score-clock', file: 'src/house-link.js', marker: 'returning?returnScore(sound,timeline,calm)', upstream: 'no', restore: '2f2b1be',
    summary: '归还声按实际动画帧推进，跳过、替换和撤销时淡出',
  },
  {
    id: 'release-return-sound', file: 'src/sound.js', marker: "bank.play('return',{bus,options:{part},throttle:0})", upstream: 'no', restore: '49d5f81',
    summary: '解约归还动画的原创返回音效与泄压下的滑轨尾音，跟随静音和动效跳过',
  },
  {
    id: 'echo-build', file: 'tools/build.cjs', marker: "'ground-scenes', 'dpsk-echo', 'return-film'", upstream: 'no', restore: '44e136c',
    summary: '按依赖顺序内嵌 DpSk、ECHO、通用归还和配套样式',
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
  // ---- 2026-12-15: 启动动画配色 / 提交键配色 / 设置页闪动 / 色条冷启动 ----
  {
    id: 'intro-send-prefs', file: 'src/client.js',
    marker: "document.documentElement.setAttribute('data-acid-send-tone', preferences.sendTone);", upstream: 'no', restore: 'd6a89ce',
    summary: '启动动画配色与提交键配色的根属性，并在卸载时随其它根属性复原',
  },
  {
    id: 'intro-send-rows', file: 'src/client.js',
    marker: 'value:state.sendTone,onChange', upstream: 'no', restore: 'd6a89ce',
    summary: '皮肤外观里的两个下拉：启动动画配色、提交/停止键配色',
  },
  {
    id: 'intro-palette-boot', file: 'src/client.js',
    marker: 'getPalette:()=>preferences.introPalette', upstream: 'no', restore: '49d5f81',
    summary: '启动动画按设置取色：跟随合约或固定经典 ultramarine',
  },
  {
    id: 'intro-palette-zone', file: 'src/zone-intro.js',
    marker: 'const readIntro=()=>', upstream: 'no', restore: 'd6a89ce',
    summary: '经典模式下启动动画丢弃合约，保留 ultramarine 底与黄绿卡片',
  },
  {
    id: 'send-tone-css', file: 'src/chrome.css',
    marker: '[data-acid-send-tone=paper] .GRgSLq_card .GRgSLq_primary{background:var(--mf-paper)!important', upstream: 'no', restore: 'd6a89ce',
    summary: '提交/停止键的固定色调（Marathon 绿 / 纸白）压过各合约规则',
  },
  {
    id: 'send-color-pref', file: 'src/client.js', marker: "const SEND_COLOR_PREF = 'dsh-industrial-acid-skin:send-color';", upstream: 'no', restore: '1ef1165',
    summary: 'fork-only custom confirm-key colour: its storage key and default',
  },
  {
    id: 'send-color-row', file: 'src/client.js', marker: "state.sendTone==='custom'&&h('div',{className:'acid-setting-row acid-send-tone-color'", upstream: 'no', restore: '1ef1165',
    summary: 'the picker row, shown only while the custom tone is selected',
  },
  {
    id: 'send-color-css', file: 'src/chrome.css', marker: '[data-acid-send-tone=custom] .GRgSLq_card .GRgSLq_primary{background:var(--acid-send-color', upstream: 'no', restore: '1ef1165',
    summary: 'custom tone paints from --acid-send-color and its computed ink',
  },
  {
    id: 'settings-flash', file: 'src/accepted-motion.js',
    marker: 'const settingsSurfaceSelector=', upstream: 'no', restore: 'd6a89ce',
    summary: '设置页内的分组切换不再整页盖遮罩，读不到整页闪烁',
  },
  {
    id: 'sidebar-cold-start', file: 'src/sidebar-next.js',
    marker: 'const groupsPresent=node=>', upstream: 'no', restore: 'd6a89ce',
    summary: '色条等待原生工作区树就绪并重试，暴露 data-acid-sidebar-ready',
  },
  {
    id: 'native-hover-card-suppress', file: 'src/sidebar-next.css', marker: 'html[data-acid-sidebar=next] .KGxpjW_portal:has(> .KGxpjW_card .wnFoaW_hoverContent){display:none!important}', upstream: 'no', restore: 'a800b38',
    summary: 'strips mode hides the host workspace hover card that peeked beside the skin flyout',
  },
  {
    id: 'menu-glyph-option', file: 'src/menus.css', marker: 'html[data-acid-chrome=marathon][data-acid-menu-glyph=off]', upstream: 'no', restore: '09f0722',
    summary: 'menu decoration can follow the host icon, always show, or be off',
  },
  // ---- Relay / 01B ----
  {
    id: 'relay-prefs', file: 'src/client.js', marker: "const INTRO_STYLE_PREF = 'dsh-industrial-acid-skin:intro-style';", upstream: 'no', restore: '49d5f81',
    summary: '启动样式单独持久化、跨窗口同步，未设置和无效值都回退 ZONE',
  },
  {
    id: 'relay-row', file: 'src/client.js', marker: 'value:state.introStyle,onChange', upstream: 'no', restore: '49d5f81',
    summary: '通用设置的启动动画样式、动效与静音提示',
  },
  {
    id: 'relay-boot', file: 'src/client.js', marker: 'return playRelayIntro({...opening,style:preferences.introStyle', upstream: 'no', restore: '49d5f81',
    summary: '启动时只播放一次选中的 ZONE 或 Relay，切换选项不打断会话',
  },
  {
    id: 'relay-common', file: 'src/zone-intro.js', marker: 'function readIntroIdentity(){', upstream: 'no', restore: '49d5f81',
    summary: '两套开场共享工作区编号、合约和标题栏取色逻辑',
  },
  {
    id: 'relay-film', file: 'src/relay-intro.js', marker: 'function playRelayIntro({', upstream: 'no', restore: '49d5f81',
    summary: 'Relay 01B 三层标志、64 地址寻址、像素鲸及展开至真实工作台',
  },
  {
    id: 'relay-sound', file: 'src/sound.js', marker: "'relay-b5':relayScore('__RELAY_B5_OGG__')", upstream: 'no', restore: '49d5f81',
    summary: 'B5 与 B3 单独解码，按开场时钟追帧并取消迟到的声轨',
  },
  {
    id: 'relay-build', file: 'tools/build.cjs', marker: ".replace('__RELAY_B3_OGG__'", upstream: 'no', restore: '49d5f81',
    summary: '构建时嵌入 Relay 画面及两版立体声母带',
  },
  {
    id: 'agent-sound-events', file: 'src/sound.js', marker: 'function statusSoundEvents(previous,next,ignore,allowChildDone=false,isAgentDone=()=>false)', upstream: 'no', restore: '71aff95',
    summary: '子智能体完成音效可选放行，启动和等待提示仍不打扰主会话',
  },
  {
    id: 'agent-sound-goal', file: 'src/sound.js', marker: 'function installGoalSounds(bank,list,getAgentSound=()=> \'off\',isAgentDone=summary=>summary?.origin===\'subagent\')', upstream: 'no', restore: '71aff95',
    summary: '目标完成路径同样按子智能体完成音效开关决定是否播放',
  },
  {
    id: 'agent-sound-pref', file: 'src/client.js', marker: "const AGENT_SOUND_PREF = 'dsh-industrial-acid-skin:agent-sound';", upstream: 'no', restore: '71aff95',
    summary: 'Fork 专属子智能体完成音效开关，默认关闭并跨窗口同步',
  },
  {
    id: 'agent-sound-row', file: 'src/client.js', marker: 'id:`${prefix}-agent-sound`', upstream: 'no', restore: '71aff95',
    summary: '设置页 Fork 专属组中的子智能体完成音效选择器',
  },
  {
    id: 'sound-style-cues', file: 'src/sound.js', marker: "const table=getStyle?.()==='3.5.1'?SFX_351:SFX;", upstream: 'no', restore: '61319fb',
    summary: '3.5.1 补齐五个合成交互提示，ZONE 跟随上游版本，Relay 和归还动画音效共用',
  },
];

// Files scanned for @fork/@endfork markers. Kept here so the tool and the test agree on the list.
const FORK_MARKER_FILES = [...new Set([...FORK_FEATURES.map(feature => feature.file), 'src/question-acid.css'])];

module.exports = { FORK_FEATURES, FORK_MARKER_FILES };
