window.__ModuleLoader__.load({
  id: 'marathon-like-dsh-skin-fr0z3',
  factory: (require) => {
    const React = require('react');
    const { createPortal, flushSync } = require('react-dom');
    const h = React.createElement;
    const ID = 'marathon-like-dsh-skin-fr0z3';
    const CSS = "__SKIN_CSS__";
    const MASTHEAD = "__MASTHEAD_SVG__";
    const SYMBOL = "__SYMBOL_SVG__";
    /*__MODULE_MAP__*/
    // The skin's stylesheet is authored against one build's module hashes. They differ between
    // DSH builds, so every token is rewritten to the hashes of the running build. Resolution
    // reads the live DOM: a selector can only match something already mounted, so the real class
    // names are guaranteed to be present by the time a query runs. When a module cannot be
    // identified the token is left alone, which looks exactly like the unpatched skin.
    // Only these decide the first paint. Every other module the skin touches belongs to a panel
    // that loads on demand (settings, plugin manager, deliverables), so waiting for it would
    // delay the skin indefinitely. Resolution is atomic per module, so a module that has not
    // loaded yet simply stays at its authored name and cannot half-apply.
    const authored = __AUTHORED_MODULES__;
    const structural = __STRUCTURAL_MODULES__;
    let cssCache = null;
    // A partial mapping is the dangerous state, not an empty one: the grid could reflow around
    // components that are not yet styled. Painting waits for the structural modules, which is
    // the point where the layout is finally coherent. The wait is bounded: if one of them is
    // never published (a build that does not use that module at all), the skin would otherwise
    // never appear, so after a short grace period the best mapping available is used instead.
    let started = Date.now();
    const resolveStyles = () => {
      let mapping = new Map();
      let complete = false;
      try {
        const inventory = modulesFromDocument(document, ID);
        mapping = mapSignatures(authored, inventory);
        complete = structural.every(prefix => mapping.has(prefix));
        if (!complete && mapping.size && Date.now() - started > 4000) complete = true;
      } catch { mapping = new Map(); }
      // The grace period can change readiness even if no host hash changed. Compare both
      // before replacing the large CSS string or touching any of the live styles.
      if (cssCache && complete === cssCache.complete && mapping.size === cssCache.mapping.size &&
          [...mapping].every(([key, value]) => cssCache.mapping.get(key) === value)) return cssCache;
      cssCache = { css: complete ? rewrite(CSS, mapping) : '', mapping, complete };
      return cssCache;
    };
    // Empty is a legitimate intermediate answer: the tree may not be mounted yet. It is cached
    // like any other result and refreshed once new class names appear (see the observer below).
    const currentMapping = () => cssCache ?? resolveStyles();
    // Inline query selectors such as `.wnFoaW_projectRow` use the same resolution. Rewriting a
    // selector with a partial mapping would point it at the wrong module, so it waits for the
    // complete set and otherwise falls back to the authored name.
    const moduleSelector = selector => {
      const { mapping, complete } = currentMapping();
      return complete && mapping.size ? rewrite(selector, mapping) : selector;
    };
    // classList checks take a bare class name rather than a selector, so they need their own
    // resolution. Without it the sidebar state machine never sees the classes it looks for, the
    // colour-strip layout never activates, and only the classic layout survives.
    const moduleClass = name => {
      const { mapping, complete } = currentMapping();
      const split = name.lastIndexOf('_');
      if (!complete || !mapping.size || split < 1) return name;
      const next = mapping.get(name.slice(0, split));
      return next ? next + name.slice(split) : name;
    };
    // Two style elements: the resolved stylesheet and the palette variables. Replacing the whole
    // text of a stylesheet restarts every CSS animation in it, so palette / accent updates (which
    // happen whenever the workspace colour changes) must not touch the rules themselves. The
    // stylesheet is rewritten only when a module mapping actually moved.
    const paintStyle = (style, css) => {
      if (!style) return;
      if (style.textContent === css) return;
      style.textContent = css;
    };
    const paintPalette = (style, palette) => {
      if (!style) return;
      if (style.textContent === palette) return;
      style.textContent = palette;
    };

    /*__WORKSPACE_CORE__*/
    /*__MOTION_CORE__*/
    /*__SHELL_CORE__*/
    /*__SIDEBAR_CORE__*/
    /*__MODEL_CORE__*/
    // Storage keys keep the skin's original name on purpose: the fork renamed the bundle, but
    // renaming these would orphan every existing palette / canvas / workspace-identity setting.
    const PREF = 'dsh-industrial-acid-skin:canvas';
    const PALETTE_PREF = 'dsh-industrial-acid-skin:palettes';
    const MOTION_PREF = 'dsh-industrial-acid-skin:motion';
    const SOUND_PREF = 'dsh-industrial-acid-skin:sound';
    const SOUND_STYLE_PREF = 'dsh-industrial-acid-skin:sound-style';
    // @fork agent-sound-pref
    const AGENT_SOUND_PREF = 'dsh-industrial-acid-skin:agent-sound';
    const normalizeAgentSound = value => value === 'on' ? 'on' : 'off';
    // @endfork
    const SIDEBAR_PREF = 'dsh-industrial-acid-skin:sidebar-style';
    const WORKSPACE_ACCENT_PREF = 'dsh-industrial-acid-skin:workspace-accent';
    const COLOR_SET_PREF = 'dsh-industrial-acid-skin:workspace-color-set';
    const FACTION_PREF = 'dsh-industrial-acid-skin:faction';
    // Whether the skin redraws the question panel. On by default; off hands the panel back to the
    // host's own styling, which is what a user wants when a DSH update changes its markup.
    const QUESTION_PREF = 'dsh-industrial-acid-skin:question';
    // The daily token meter keeps its top-level hazard stripe either way; this only decides whether
    // the stripe marches. Off is for people who want the warning without the motion.
    const TOKENS_ALERT_PREF = 'dsh-industrial-acid-skin:tokens-alert';
    // Boot sequence palette. 'contract' (default) lends the active contract's colours, which is what
    // the intro always did; 'classic' pins the ultramarine field and yellow-green card instead.
    const INTRO_PALETTE_PREF = 'dsh-industrial-acid-skin:intro-palette';
    // @fork relay-prefs
    const INTRO_STYLE_PREF = 'dsh-industrial-acid-skin:intro-style';
    const INTRO_STYLES = ['zone','relay-b5','relay-b3'];
    // @endfork
    // Composer primary key colour. 'contract' (default) keeps the contract's own send key; 'marathon'
    // pins the Marathon green even under a contract; 'paper' restores the pre-3.5.1 inverted block.
    const SEND_TONE_PREF = 'dsh-industrial-acid-skin:send-tone';
    // @fork send-color-pref
    // A colour picked by hand for the submit/stop key. It only applies while the tone above is
    // 'custom'; the palette stylesheet carries it as --acid-send-color with its own computed ink.
    const SEND_COLOR_PREF = 'dsh-industrial-acid-skin:send-color';
    // @endfork
    // How the workspace mark animates while a session works: shell = compositor heartbeat,
    // stall = the same heartbeat but only after the main thread was blocked, svg = the skin's
    // original SVG-child animation only.
    const MARK_MOTION_PREF = 'dsh-industrial-acid-skin:mark-motion';
    const WORKING_PULSES = ['steps','breathe','steady'];
    const WORKING_PACES = ['slow','standard','fast'];
    // How the workspace flyout card appears: wipe (one horizontal shutter)
    // or fade (a compositor-only fade that never clones).
    const FLYOUT_PREF = 'dsh-industrial-acid-skin:flyout';
    // How long the workspace transition card stays put: fast / standard / slow.
    const HOLD_PREF = 'dsh-industrial-acid-skin:transition-hold';
    const MODEL_LIST_PREF = 'dsh-industrial-acid-skin:model-list';
    const PROVIDER_STRIPE_PREF = 'dsh-industrial-acid-skin:provider-stripe';
    // Menu decoration: 'auto' hides the geometric glyph on rows that carry a host icon, 'on' keeps
    // the double mark, 'off' paints the sheet without decorative glyphs.
    const MENU_GLYPH_PREF = 'dsh-industrial-acid-skin:menu-glyph';
    const PROVIDER_COLORS_PREF = 'dsh-industrial-acid-skin:provider-colors';
    const PROVIDER_LIST_PREF = 'dsh-industrial-acid-skin:providers';
    const EFFORT_PANEL_PREF = 'dsh-industrial-acid-skin:effort-panel';
    const CORE_GLITCH_PREF = 'dsh-industrial-acid-skin:core-glitch';
    const normalizeWorkspaceAccent = value => value === 'off' ? 'off' : 'on';
    const normalizeSidebar = value => value === 'classic' ? 'classic' : 'next';
    const NS = 'industrial.acid';
    /*__PALETTE_CORE__*/
    /*__TOKEN_ACTIVITY_CORE__*/
    /*__MARATHON_CORE__*/
    const dictionaries = {
      zh: { 'workspace': '工作区', 'none': '未选择工作区', 'plugins': '插件', 'settings': '设置', 'canvas': '皮肤外观', 'canvas.description': '白天与黑天切换整套皮肤；跟随应用使用原有外观设置。', 'paper': '白天', 'night': '黑天', 'adaptive': '跟随应用', 'local': '本地工作区', 'palette': '调色盘', 'palette.description': '调整即生效，白天与黑天分别保存。', 'accent': '待机色', 'signal': '交互色', 'surface': '阅读背景', 'text': '正文色', 'acid': '经典酸性', 'orange': '工业橙', 'polar': '极地信号', 'reset': '恢复默认', 'contrast': '正文对比度', 'adjusted': '已增强正文对比度，实际颜色', 'hex': 'HEX 色值', 'attention': '等待确认色', 'attention.description': '小卡片里等待你处理的会话会用它慢闪', 'attention.auto': '点这里恢复跟随工作区', 'question': '题面卡片', 'question.description': '关闭后提问面板回到 DSH 原生样式', 'question.on': '皮肤重绘', 'question.off': '宿主原样', 'markMotion': '图标动画', 'markMotion.description': '控制忙碌图标的外壳心跳，保留图标内部的 SVG 动画。', 'markMotion.shell': '外壳心跳', 'markMotion.stall': '仅卡顿时', 'markMotion.svg': 'SVG 原样', 'flyout': '卡片打开', 'flyout.description': '擦除使用单列横向遮罩，淡入只改变透明度和位置', 'flyout.wipe': '单列擦除', 'flyout.fade': '淡入（轻）', 'transitionHold': '转场停留', 'transitionHold.description': '工作区转场卡片停在屏幕上的时长', 'transitionHold.fast': '快', 'transitionHold.standard': '标准', 'transitionHold.slow': '慢', 'effortPanel': '思考面板', 'effortPanel.description': '默认经典拆分。也可选 CORE 拆分、CORE 合并、3.5 战地终端或宿主三合一。经典、CORE 拆分、CORE 合并和战地终端之间切换即时生效；切到或切离宿主三合一需重启 DSH 后生效。宿主三合一是宿主自带的模型菜单，外观仍由皮肤接管', 'effortPanel.classic': '经典拆分', 'effortPanel.core-split': 'CORE 拆分', 'effortPanel.core': 'CORE 合并', 'effortPanel.terminal': '战地终端', 'effortPanel.native': '宿主三合一（皮肤菜单样式）', 'coreGlitch': 'CORE 故障动效', 'coreGlitch.description': '仅在 CORE 面板生效；关闭后 CORE 保持静止', 'coreGlitch.on': '开启', 'coreGlitch.off': '关闭', 'modelList': '模型列表', 'modelList.description': '聚簇按提供方归类同名模型，平铺只把当前模型置顶', 'modelList.clustered': '聚簇', 'modelList.flat': '平铺', 'providerStripe': '提供方色条', 'providerStripe.description': '左侧 3px 标记，用来区分模型来自哪个提供方', 'providerStripe.auto': '自动色相', 'providerStripe.off': '关闭', 'providerStripe.accent': '强调色', 'providerColors': '提供方配色', 'providerColors.description': '按提供方 id 保存，未设置的沿用自动色相', 'providerColors.edit': '编辑', 'tokensAlertGlobal': '高用量斜纹', 'tokensAlertGlobal.description': '超过第三个界限后，抽屉把手的警示条是否滚动；对所有工作区生效', 'tokensAlertGlobal.on': '滚动', 'tokensAlertGlobal.off': '静止', 'providerColors.empty': '打开一次模型面板后，提供方列表会出现在这里。', 'forkGroup': 'Fork 专属', 'forkGroup.description': '以下所有开关都仅存在于这个 fork，不会流入上游。', 'motion': '动效', 'full': '完整', 'quiet': '克制', 'off': '停止' },
      en: { 'workspace': 'WORKSPACE', 'none': 'No workspace selected', 'plugins': 'Plugins', 'settings': 'Settings', 'canvas': 'Skin appearance', 'canvas.description': 'Day and night switch the entire skin. Follow app uses the existing appearance setting.', 'paper': 'Day', 'night': 'Night', 'adaptive': 'Follow app', 'local': 'LOCAL WORKSPACE', 'palette': 'Palette', 'palette.description': 'Updates immediately. Day and night palettes are saved separately.', 'accent': 'Standby color', 'signal': 'Interaction', 'surface': 'Reading canvas', 'text': 'Text', 'acid': 'Classic acid', 'orange': 'Industrial orange', 'polar': 'Polar signal', 'reset': 'Reset palette', 'contrast': 'Text contrast', 'adjusted': 'Text contrast enhanced; effective color', 'hex': 'HEX color', 'attention': 'Needs-input color', 'attention.description': 'Sessions waiting for you in a workspace card blink in this colour', 'attention.auto': 'Click to follow the workspace', 'question': 'Question panel', 'question.description': 'Off hands the panel back to the host’s own styling', 'question.on': 'Restyled', 'question.off': 'Host', 'markMotion': 'Mark motion', 'markMotion.description': 'Controls the wrapper heartbeat without changing the SVG animation inside the mark.', 'markMotion.shell': 'Wrapper heartbeat', 'markMotion.stall': 'Only when stalled', 'markMotion.svg': 'SVG only', 'flyout': 'Card reveal', 'flyout.description': 'Wipe uses one horizontal shutter; fade changes only opacity and position', 'flyout.wipe': 'Single-column wipe', 'flyout.fade': 'Fade (light)', 'transitionHold': 'Transition hold', 'transitionHold.description': 'How long the workspace transition card stays on screen', 'transitionHold.fast': 'Fast', 'transitionHold.standard': 'Standard', 'transitionHold.slow': 'Slow', 'effortPanel': 'Reasoning panel', 'effortPanel.description': 'Classic split (default), CORE split or merged, the 3.5 field terminal, or the host 3-in-1. Switching among classic, CORE split, CORE merged and the field terminal is immediate; switching to or from the host 3-in-1 takes effect after a DSH restart. The host 3-in-1 is the host own model menu; its look is still taken over by the skin', 'effortPanel.classic': 'Classic split', 'effortPanel.core-split': 'CORE split', 'effortPanel.core': 'CORE merged', 'effortPanel.terminal': 'Field terminal', 'effortPanel.native': 'Host 3-in-1 (skin menu style)', 'coreGlitch': 'CORE glitch motion', 'coreGlitch.description': 'CORE only; off keeps the panel still', 'coreGlitch.on': 'On', 'coreGlitch.off': 'Off', 'modelList': 'Model list', 'modelList.description': 'Clustered groups identical names by provider; flat only pins the current model', 'modelList.clustered': 'Clustered', 'modelList.flat': 'Flat', 'providerStripe': 'Provider stripe', 'providerStripe.description': 'The 3px left marker that tells providers apart', 'providerStripe.auto': 'Auto hue', 'providerStripe.off': 'Off', 'providerStripe.accent': 'Accent', 'providerColors': 'Provider colours', 'providerColors.description': 'Saved per provider id; unset providers keep the auto hue', 'providerColors.edit': 'Edit', 'tokensAlertGlobal': 'Top-tier stripe', 'tokensAlertGlobal.description': 'Whether the drawer warning stripe marches past the third threshold; applies to every workspace', 'tokensAlertGlobal.on': 'Marching', 'tokensAlertGlobal.off': 'Still', 'providerColors.empty': 'Open the model panel once and the provider list appears here.', 'forkGroup': 'Fork extras', 'forkGroup.description': 'These switches live only in this fork; they are not upstreamed.', 'motion': 'Motion', 'full': 'Full', 'quiet': 'Quiet', 'off': 'Off' }
    };

    Object.assign(dictionaries.zh, { 'sound': '音效', 'sound.full': '开启', 'sound.quiet': '轻声', 'sound.off': '关闭' });
          // @fork agent-sound-row
    Object.assign(dictionaries.zh, { agentSound:'子智能体完成音效', 'agentSound.description':'是否为子智能体完成单独播放完成提示；主会话完成仍按全局音效设置播放。', 'agentSound.on':'开启', 'agentSound.off':'关闭' });
    // @endfork
    Object.assign(dictionaries.zh, { 'wsAccent': '工作区配色', 'wsAccent.description': '整套皮肤跟随当前工作区的颜色；悬停其他色条时只点亮那一条。关闭后固定使用待机色。', 'wsAccent.on': '跟随工作区', 'wsAccent.off': '固定调色盘', 'ws.collapse': '收起为色线', 'ws.expand': '展开工作区' });
    Object.assign(dictionaries.en, { 'sound': 'Sound', 'sound.full': 'On', 'sound.quiet': 'Quiet', 'sound.off': 'Off' });
    // @fork agent-sound-row
    Object.assign(dictionaries.en, { agentSound:'Subagent completion sound', 'agentSound.description':'Play the completion cue for subagents. Main-session completion still follows the global sound setting.', 'agentSound.on':'On', 'agentSound.off':'Off' });
    // @endfork
    Object.assign(dictionaries.en, { 'wsAccent': 'Workspace colors', 'wsAccent.description': 'The whole skin follows the current workspace color; hovering another strip lights only that strip. Off keeps the standby color.', 'wsAccent.on': 'Follow workspace', 'wsAccent.off': 'Fixed palette', 'ws.collapse': 'Collapse to lines', 'ws.expand': 'Expand workspaces' });
    Object.assign(dictionaries.zh, { 'cs.title': '配色盘', 'cs.key': '配色盘', 'cs.workspaces': '工作区色票', 'cs.sets': '色票组 · 新工作区自动分到的颜色', 'cs.neon': '霓虹', 'cs.industrial': '工业', 'cs.polar': '极地', 'cs.resetAuto': '恢复自动', 'cs.canvas': '阅读画布', 'cs.signal': '互动与待机', 'signal.description': '按钮、链接、焦点框', 'standby.description': '没有选任何工作区时（首页、设置）使用', 'cs.followNote': '固定＝全局使用待机色', 'cs.live': '改动即时生效', 'sys.label': '系统抽屉' });
    Object.assign(dictionaries.zh, { ...FACTION_SLOGANS.zh, 'contract': '合约', 'contract.pick': '选择合约', 'cs.custom': '自订', 'contract.paused': '合约生效中：自订配色和工作区图标已暂停，解约后恢复。', 'contract.title': '合约 · 选择雇主', 'contract.note': '与「自订」二选一：签下合约后由公司决定整套外观与明暗，工作区配色暂停。DpSk 可单独切换明暗；解约回到自订。', 'contract.release': '解约 · 回到自订', 'contract.current': '当前合约', 'contract.custom': '自订' });
    Object.assign(dictionaries.en, { 'cs.title': 'Palette', 'cs.key': 'Palette', 'cs.workspaces': 'Workspace colors', 'cs.sets': 'Color set · colors new workspaces are dealt', 'cs.neon': 'Neon', 'cs.industrial': 'Industrial', 'cs.polar': 'Polar', 'cs.resetAuto': 'Back to auto', 'cs.canvas': 'Reading canvas', 'cs.signal': 'Signal & standby', 'signal.description': 'Buttons, links, focus rings', 'standby.description': 'Used when no workspace is open (home, settings)', 'cs.followNote': 'Fixed = the standby color everywhere', 'cs.live': 'Changes apply immediately', 'sys.label': 'System drawer' });
    Object.assign(dictionaries.en, { ...FACTION_SLOGANS.en, 'contract': 'Contract', 'contract.pick': 'Choose contract', 'cs.custom': 'Custom', 'contract.paused': 'Under contract: custom colours and workspace icons are paused until you release it.', 'contract.title': 'Contract · choose an employer', 'contract.note': 'The alternative to Custom: under contract the faction decides the whole look and its own day or night; workspace colours pause. DpSk has its own day/night switch. Release to return to Custom.', 'contract.release': 'Release · back to Custom', 'contract.current': 'Current contract', 'contract.custom': 'Custom' });
    Object.assign(dictionaries.zh, { 'ws.color': '工作区颜色', 'ws.color.reset': '恢复默认', 'ws.working': '工作中', 'ws.done': '完成未读', 'ws.attention': '等待确认', 'sidebarStyle': '工作区样式', 'sidebarStyle.description': '切换后立即生效，并保留现有工作区和会话。', 'sidebarStyle.next': '新版色条', 'sidebarStyle.classic': '经典工作区' });
    Object.assign(dictionaries.en, { 'ws.color': 'Workspace color', 'ws.color.reset': 'Reset color', 'ws.working': 'Working', 'ws.done': 'Unread completion', 'ws.attention': 'Needs input', 'sidebarStyle': 'Workspace style', 'sidebarStyle.description': 'Applies immediately and keeps existing workspaces and conversations.', 'sidebarStyle.next': 'Color strips', 'sidebarStyle.classic': 'Classic workspaces' });
    // @fork ops-session-open
    Object.assign(dictionaries.zh,{'ops.unread':'未读'});
    Object.assign(dictionaries.en,{'ops.unread':'Unread'});
    Object.assign(dictionaries.zh, {'ops.open':'打开会话','ops.pick':'选择会话','ops.close':'关闭','ops.untitled':'未命名会话','ops.agents':'子智能体工作中','ops.empty':'这个工作区已没有待处理的会话。','ops.subagent':'个子智能体正在运行','ops.subagents':'个子智能体正在运行'});
    Object.assign(dictionaries.en, {'ops.open':'Open session','ops.pick':'Choose session','ops.close':'Close','ops.untitled':'Untitled session','ops.agents':'Subagents running','ops.empty':'No sessions need attention in this workspace.','ops.subagent':'subagent running','ops.subagents':'subagents running'});
    // @endfork

    Object.assign(dictionaries.zh, { 'cs.marks': '工作区图标', 'cs.markAuto': '按工作区编号生成' });
    Object.assign(dictionaries.en, { 'cs.marks': 'Workspace icon', 'cs.markAuto': 'Generated from the workspace id' });
    Object.assign(dictionaries.zh, {
      'menuGlyph': '菜单装饰符号', 'menuGlyph.description': 'DSH 0.3 菜单自带图标；装饰符号可跟随图标隐藏，或始终显示 / 关闭。',
      'menuGlyph.auto': '跟随图标', 'menuGlyph.on': '始终显示', 'menuGlyph.off': '关闭'
    });
    Object.assign(dictionaries.en, {
      'menuGlyph': 'Menu glyph', 'menuGlyph.description': 'DSH 0.3 menus carry their own icon; the decorative glyph can hide with it, always show, or be off.',
      'menuGlyph.auto': 'Follow icon', 'menuGlyph.on': 'Always show', 'menuGlyph.off': 'Off'
    });
    // @fork relay-prefs
    Object.assign(dictionaries.zh, {
      introStyle:'启动动画样式', 'introStyle.zone':'ZONE · 区域部署', 'introStyle.relay-b5':'Relay B5 · 冷触点', 'introStyle.relay-b3':'Relay B3 · 原版三音',
      'introStyle.description':'下次启动生效。ZONE 为地图进场（11 秒）；两版 Relay 画面相同（5.5 秒），B5 偏机械，B3 更柔和。',
      'introStyle.quiet':'下次启动生效。动效为「克制」时，两版 Relay 都只短暂显示静音定格画面。',
      'introStyle.muted':'下次启动生效。两版 Relay 画面相同，开启音效才能听到 B5 和 B3 的区别。',
      'introStyle.off':'动效已关闭或系统已启用减少动态效果。选择会保存，恢复动效后下次启动播放。',
      'introStyle.skip':'点击或按任意键跳过',
      forkTag:'Fork 专属',
      soundStyle:'音效方案', 'soundStyle.description':'版本专属：界面交互、请求提示和上游 ZONE 开场。两版共用：Relay B5、B3 各自的原声和解约归还动画音效。',
      'soundStyle.36':'3.6 录制音效（默认）', 'soundStyle.351':'3.5.1 合成音效'
    });
    Object.assign(dictionaries.en, {
      introStyle:'Opening sequence', 'introStyle.zone':'ZONE · Deployment', 'introStyle.relay-b5':'Relay B5 · Cold contacts', 'introStyle.relay-b3':'Relay B3 · Original tones',
      'introStyle.description':'Next launch: ZONE opens on the map (11 s). Both Relay cuts share the same visuals (5.5 s), with a mechanical B5 or softer B3 score.',
      'introStyle.quiet':'Applies on next launch. With quiet motion, both Relay cuts show a brief, silent still.',
      'introStyle.muted':'Applies on next launch. Both Relay cuts look the same. Turn sound on to hear the difference.',
      'introStyle.off':'Motion is off or reduced by the system. Your choice is saved for the next launch with motion enabled.',
      'introStyle.skip':'CLICK OR PRESS ANY KEY TO SKIP',
      forkTag:'Fork only',
      soundStyle:'Sound bank', 'soundStyle.description':'Version-specific: interface cues, request alerts and the upstream ZONE opening. Shared across versions: each Relay cut’s own score and the contract return animation sounds.',
      'soundStyle.36':'3.6 recorded cues (default)', 'soundStyle.351':'3.5.1 synth cues'
    });
    // @endfork
    Object.assign(dictionaries.zh, {
      'introPalette': '启动动画配色', 'introPalette.description': '启动 DSH 时那段终端动画使用哪套颜色。',
      'introPalette.contract': '跟随合约', 'introPalette.classic': '保留经典',
      'sendTone': '提交键配色', 'sendTone.description': '输入框右下角提交 / 停止按钮的颜色。',
      'sendTone.contract': '跟随合约', 'sendTone.marathon': 'Marathon 绿', 'sendTone.paper': '纸白',
      'sendTone.custom': '自定义', 'sendTone.color': '提交键颜色', 'sendTone.color.description': '自定义提交 / 停止按钮的颜色。'
    });
    Object.assign(dictionaries.en, {
      'introPalette': 'Opening animation palette', 'introPalette.description': 'Which colours the boot terminal sequence uses.',
      'introPalette.contract': 'Follow contract', 'introPalette.classic': 'Keep classic',
      'sendTone': 'Submit key colour', 'sendTone.description': 'Colour of the submit / stop key at the composer corner.',
      'sendTone.contract': 'Follow contract', 'sendTone.marathon': 'Marathon green', 'sendTone.paper': 'Paper',
      'sendTone.custom': 'Custom', 'sendTone.color': 'Confirm key colour',
      'sendTone.color.description': 'The colour of the submit / stop key when Custom is chosen.'
    });

    Object.assign(dictionaries.zh, {
      workingPulse:'会话运行灯', 'workingPulse.description':'只调整新版色条悬停卡片里会话名前的小方块，不影响工作区图标和等待确认灯。',
      'workingPace.description':'慢、标准、快分别为 2、1.1、0.8 秒一轮。',
      'workingPace.steady':'常亮时停用节奏，切回闪烁或呼吸后恢复上次选择。',
      'workingPace.off':'动效已停止或系统已启用减少动态效果，运行灯保持常亮。',
      'workingPulse.steps':'分段闪烁', 'workingPulse.breathe':'平滑呼吸', 'workingPulse.steady':'常亮',
      workingPace:'运行灯节奏', 'workingPace.slow':'慢', 'workingPace.standard':'标准', 'workingPace.fast':'快'
    });
    Object.assign(dictionaries.en, {
      workingPulse:'Running light', 'workingPulse.description':'Only the square before a session name in a color strip’s hover card. Workspace marks and needs-input lights are unchanged.',
      'workingPace.description':'Slow, standard and fast take 2, 1.1 and 0.8 seconds per cycle.',
      'workingPace.steady':'Steady keeps your speed for the next time you choose Stepped or Breathe.',
      'workingPace.off':'Motion is off or reduced by the system. The running light stays steady.',
      'workingPulse.steps':'Stepped', 'workingPulse.breathe':'Breathe', 'workingPulse.steady':'Steady',
      workingPace:'Running light speed', 'workingPace.slow':'Slow', 'workingPace.standard':'Standard', 'workingPace.fast':'Fast'
    });

    /*__MATERIAL_LAB__*/
    // @fork prefs-reader — one key map for storage notifications and sparse writes.
    const preferenceKeys = {
      canvas:PREF, dpskCanvas:'dsh-industrial-acid-skin:dpsk-canvas', palettes:PALETTE_PREF, motion:MOTION_PREF, sound:SOUND_PREF, soundStyle:SOUND_STYLE_PREF, agentSound:AGENT_SOUND_PREF, sidebarStyle:SIDEBAR_PREF,
      workspaceColors:WORKSPACE_COLORS_PREF, workspaceMarks:WORKSPACE_MARKS_PREF,
      workspaceAccent:WORKSPACE_ACCENT_PREF, colorSet:COLOR_SET_PREF, faction:FACTION_PREF,
      question:QUESTION_PREF, tokensAlert:TOKENS_ALERT_PREF, markMotion:MARK_MOTION_PREF,
      workingPulse:'dsh-industrial-acid-skin:working-pulse', workingPace:'dsh-industrial-acid-skin:working-pace',
      flyout:FLYOUT_PREF, transitionHold:HOLD_PREF, modelList:MODEL_LIST_PREF,
      providerStripe:PROVIDER_STRIPE_PREF, providerColors:PROVIDER_COLORS_PREF, menuGlyph:MENU_GLYPH_PREF,
      introStyle:INTRO_STYLE_PREF,
      effortPanel:EFFORT_PANEL_PREF, coreGlitch:CORE_GLITCH_PREF, introPalette:INTRO_PALETTE_PREF, sendTone:SEND_TONE_PREF, sendColor:SEND_COLOR_PREF, ...labKeys
    };
    const appearanceKeys = new Set(Object.values(preferenceKeys));
    // @endfork

    // Semantic statuses are intentionally owned by the original application.
    function tokenOverrides(canvas, inputPalettes) {
      const palettes = normalizePalettes(inputPalettes);
      const day = makeScheme('day', palettes.day), night = makeScheme('night', palettes.night);
      const pair = (light, dark = light) => canvas === 'night' ? { light: dark, dark } : { light, dark: canvas === 'adaptive' ? dark : light };
      const result = {};
      for (const [name, light] of Object.entries(day.tokens)) result[name] = pair(light, night.tokens[name]);
      result['--dsw-radius-xs'] = pair('1px');
      for (const key of ['sm', 'md', 'lg', 'xl', 'panel']) result[`--dsw-radius-${key}`] = pair('2px');
      result['--dsw-elevation-prominent'] = pair('4px 4px 0 #121711');
      result['--dsw-specific-input-major-shadow'] = pair('none');
      return result;
    }

    function workspaceContext(items, current, numbers) {
      const index = items.findIndex(item => item.sessionIds?.includes(current));
      return index < 0 ? null : { index: numbers?.[String(items[index].workspaceId)] ?? index + 1, workspaceId: items[index].workspaceId, title: items[index].title || items[index].name || items[index].path?.split(/[\\/]/).filter(Boolean).at(-1) || '' };
    }

    // @fork prefs-reader
    // Single reader for both the first paint and cross-window storage events: the old handler
    // rebuilt a partial object, which silently dropped every preference added after it was written
    // (effortPanel, tokensAlert, the model list settings...).
    function loadPreferences(config = {}, base = null) {
      const preferences = { canvas: normalizeCanvas(config.canvas), dpskCanvas:'night', palettes: normalizePalettes(), motion: 'full', sound: 'full', soundStyle: '3.6', agentSound: 'off', sidebarStyle: 'next', workspaceColors: {}, workspaceMarks: {}, workspaceAccent: 'on', colorSet: 'neon', faction: null, question: 'on', tokensAlert: 'on', markMotion: 'shell', workingPulse: 'steps', workingPace: 'standard', introStyle: 'zone', flyout: 'wipe', transitionHold: 'standard', modelList: 'clustered', providerStripe: 'auto', providerColors: {}, menuGlyph: 'auto', effortPanel: 'classic', coreGlitch: 'off', introPalette: 'contract', sendTone: 'contract', sendColor: '#C1FE04', ...readLab() };

      try {
        const stored = localStorage.getItem(PREF);
        if (['paper', 'night', 'adaptive'].includes(stored)) preferences.canvas = stored;
      } catch { /* Storage can be unavailable in a private browser context. */ }
      try { preferences.dpskCanvas=dpskCanvas(localStorage.getItem(preferenceKeys.dpskCanvas)); } catch {}
      try { preferences.palettes = storedPalettes(JSON.parse(localStorage.getItem(PALETTE_PREF))); } catch { if (base?.palettes) preferences.palettes = base.palettes; /* A malformed palette keeps the last good one. */ }
      try { const storedMotion=localStorage.getItem(MOTION_PREF);if(['full','quiet','off'].includes(storedMotion))preferences.motion=storedMotion; } catch {}
      try { preferences.sound = normalizeSound(localStorage.getItem(SOUND_PREF)); } catch {}
      try { preferences.soundStyle = normalizeSoundStyle(localStorage.getItem(SOUND_STYLE_PREF)); } catch {}
      try { preferences.agentSound = normalizeAgentSound(localStorage.getItem(AGENT_SOUND_PREF)); } catch {}
      try { preferences.sidebarStyle = normalizeSidebar(localStorage.getItem(SIDEBAR_PREF)); } catch {}
      try { preferences.workspaceColors = normalizeWorkspaceColors(JSON.parse(localStorage.getItem(WORKSPACE_COLORS_PREF))); } catch {}
      try { preferences.workspaceMarks = normalizeWorkspaceMarks(JSON.parse(localStorage.getItem(WORKSPACE_MARKS_PREF))); } catch {}
      try { preferences.workspaceAccent = normalizeWorkspaceAccent(localStorage.getItem(WORKSPACE_ACCENT_PREF)); } catch {}
      try { preferences.colorSet = normalizeColorSet(localStorage.getItem(COLOR_SET_PREF)); } catch {}
      try { preferences.faction = normalizeFaction(localStorage.getItem(FACTION_PREF)); } catch {}
      try { preferences.question = localStorage.getItem(QUESTION_PREF) === 'off' ? 'off' : 'on'; } catch {}
      try { preferences.tokensAlert = localStorage.getItem(TOKENS_ALERT_PREF) === 'off' ? 'off' : 'on'; } catch {}
      try { const storedMark = localStorage.getItem(MARK_MOTION_PREF); if (['shell','stall','svg'].includes(storedMark)) preferences.markMotion = storedMark; } catch {}
      try { const pulse=localStorage.getItem(preferenceKeys.workingPulse); if(WORKING_PULSES.includes(pulse))preferences.workingPulse=pulse; } catch {}
      try { const pace=localStorage.getItem(preferenceKeys.workingPace); if(WORKING_PACES.includes(pace))preferences.workingPace=pace; } catch {}
      try { preferences.flyout = localStorage.getItem(FLYOUT_PREF) === 'fade' ? 'fade' : 'wipe'; } catch {}
      try { const hold = localStorage.getItem(HOLD_PREF); preferences.transitionHold = ['fast','standard','slow'].includes(hold) ? hold : preferences.transitionHold; } catch {}
      try { const list = localStorage.getItem(MODEL_LIST_PREF); preferences.modelList = ['clustered','flat'].includes(list) ? list : preferences.modelList; } catch {}
      try { const stripe = localStorage.getItem(PROVIDER_STRIPE_PREF); preferences.providerStripe = ['auto','off','accent'].includes(stripe) ? stripe : preferences.providerStripe; } catch {}
      try { const glyph = localStorage.getItem(MENU_GLYPH_PREF); if (['auto','on','off'].includes(glyph)) preferences.menuGlyph = glyph; } catch {}
      try { const raw = localStorage.getItem(PROVIDER_COLORS_PREF); const parsed = raw ? JSON.parse(raw) : {}; if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) preferences.providerColors = parsed; } catch {}
      try { const raw = localStorage.getItem(EFFORT_PANEL_PREF); preferences.effortPanel = ['core','core-split','terminal','native'].includes(raw) ? raw : 'classic'; } catch {}
      try { const raw = localStorage.getItem(CORE_GLITCH_PREF); preferences.coreGlitch = raw === 'on' ? 'on' : 'off'; } catch {}
      try { const raw=localStorage.getItem(INTRO_STYLE_PREF); if(INTRO_STYLES.includes(raw))preferences.introStyle=raw; } catch {}
      try { const raw = localStorage.getItem(INTRO_PALETTE_PREF); if (raw === 'classic' || raw === 'contract') preferences.introPalette = raw; } catch {}
      try { const raw = localStorage.getItem(SEND_TONE_PREF); if (['contract','marathon','paper','custom'].includes(raw)) preferences.sendTone = raw; } catch {}
      try { const raw = localStorage.getItem(SEND_COLOR_PREF); const hex = normalizeHex(raw, null); if (hex) preferences.sendColor = hex; } catch {}
      return preferences;
    }
    // @endfork

    function apply(ctx, config = {}) {
      let preferences = loadPreferences(config);
      setIdentitySet(preferences.colorSet, factionRamp(preferences.faction), preferences.faction);
      // Runtime only: the colour of the current workspace, or of the strip being hovered. It never
      // reaches storage, so the saved palette stays the user's acid default.
      let workspaceAccent = null;
      // Memoised so subscribers only re-render when the palette or the accent actually changed.
      let accentMemo = { palettes: null, accent: null, value: null };
      const effectivePalettes = () => {
        if (preferences.faction) return factionPalettes(preferences.faction);
        if (preferences.workspaceAccent !== 'on' || !workspaceAccent) return preferences.palettes;
        if (accentMemo.palettes !== preferences.palettes || accentMemo.accent !== workspaceAccent) accentMemo = { palettes: preferences.palettes, accent: workspaceAccent, value: accentPalettes(preferences.palettes, workspaceAccent) };
        return accentMemo.value;
      };
      // Strips need the native workspace rows; classic lists may have selected flat grouping.
      // Returns whether the host view accepted the grouping. It is undefined until the workspace
      // view mounts, which a cold start routinely outruns; the mount effect retries instead of
      // silently leaving the sidebar on the native grouping.
      const activateSidebar=style=>{
        if(style!=='next')return true;
        const view=ctx.uiWorkspace?.view;
        if(!view?.setGroupBy)return false;
        try{view.setGroupBy('workspace');return true;}catch{return false;}
      };
      ctx.effect(()=>{
        if(!activateSidebar(preferences.sidebarStyle)){
          let cancelled=false,tries=0;
          const attempt=()=>{
            if(cancelled)return;
            if(activateSidebar(preferences.sidebarStyle))return;
            if(++tries<=8)setTimeout(attempt,250*tries);
          };
          attempt();
          return()=>{cancelled=true;};
        }
      },`${ID}: workspace grouping`);
      const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)');
      const getMotion=()=>reduce?.matches?'off':preferences.motion;
      // Interface sounds: one bank for the skin, opened by the effect below; anything may ask it for a cue.
      let skinSound=null,linkBus=null;
      const cueSound=name=>{
        // A skipped contract reaches the seal while the scanner can still be running.
        if(name==='seal'){linkBus?.fade();linkBus=null;}
        if(name==='link')linkBus=skinSound?.bus();
        skinSound?.play(name,{bus:name==='link'?linkBus:null});
      };
      let motionController;
      const height = Number.isFinite(config.mastheadHeight) ? Math.max(96, Math.min(260, config.mastheadHeight)) : 128;
      let refreshTokens, ownedStyle, ownedPaletteStyle;
      const listeners = new Set();
      const themeSnapshot = () => ctx.theme.getTheme();
      // A contract fixes its own canvas without replacing the saved custom choice.
      // @fork dpsk-canvas — the contract never writes the custom canvas key.
      const tokenCanvas = () => preferences.faction==='dpsk' ? preferences.dpskCanvas : preferences.faction ? (factionMode(preferences.faction) === 'day' ? 'paper' : 'night') : preferences.canvas;
      const currentMode = (snapshot = themeSnapshot()) => resolveMode(tokenCanvas(), snapshot.active.colorScheme);
      // @endfork
      let view = { ...preferences, effectiveMotion: getMotion(), mode: currentMode(), effectivePalettes: effectivePalettes() };
      const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
      const getSnapshot = () => view;
      const useAppearance = () => React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

      // Host stylesheet changes do not change the user's palette, sound or motion settings.
      const refreshStyles = () => {
        if (!ownedStyle) return;
        const previous = cssCache, next = resolveStyles();
        if (next !== previous) paintStyle(ownedStyle, next.css);
      };
      function syncAppearance(snapshot = themeSnapshot()) {
        // @fork release-handoff
        if(view.sound!==preferences.sound)skinSound?.syncLevel();
        // @endfork
        const mode = currentMode(snapshot);
        const palettes = effectivePalettes();
        // The needs-input signal is a user preference, not part of the company palette.
        const attention = preferences.faction && preferences.palettes[mode].attention;
        const scheme = makeScheme(mode, attention ? { ...palettes[mode], attention } : palettes[mode]);
        if (ownedStyle) {
          paintStyle(ownedStyle, currentMapping().css);
          paintPalette(ownedPaletteStyle, 'html[data-industrial-acid]{' + Object.entries(scheme.variables).map(([key, value]) => `${key}:${value}`).join(';') + ';--acid-send-color:' + preferences.sendColor + ';--acid-send-ink:' + foreground(preferences.sendColor) + '}');
          document.documentElement.setAttribute('data-industrial-canvas', preferences.faction==='dpsk'?preferences.dpskCanvas:preferences.canvas);
          document.documentElement.setAttribute('data-industrial-mode', mode);
          if (preferences.faction) document.documentElement.setAttribute('data-acid-faction', preferences.faction);
          else document.documentElement.removeAttribute('data-acid-faction');
          document.documentElement.setAttribute('data-industrial-motion',getMotion());
          document.documentElement.setAttribute('data-acid-question', preferences.question);
          document.documentElement.setAttribute('data-acid-tokens-alert', preferences.tokensAlert);
          document.documentElement.setAttribute('data-acid-mark-motion', preferences.markMotion);
          document.documentElement.setAttribute('data-acid-working-pulse', preferences.workingPulse);
          document.documentElement.setAttribute('data-acid-working-pace', preferences.workingPace);
          document.documentElement.setAttribute('data-acid-flyout', preferences.flyout);
          document.documentElement.setAttribute('data-acid-transition-hold', preferences.transitionHold);
          document.documentElement.setAttribute('data-acid-model-list', preferences.modelList);
          document.documentElement.setAttribute('data-acid-provider-stripe', preferences.providerStripe);
          document.documentElement.setAttribute('data-acid-menu-glyph', preferences.menuGlyph);
          document.documentElement.setAttribute('data-acid-sound-style', normalizeSoundStyle(preferences.soundStyle));
          document.documentElement.setAttribute('data-acid-agent-sound', preferences.agentSound);
          document.documentElement.setAttribute('data-acid-provider-colors', JSON.stringify(preferences.providerColors || {}));
          document.documentElement.setAttribute('data-acid-effort-panel', preferences.effortPanel);
          document.documentElement.setAttribute('data-acid-core-glitch', preferences.coreGlitch);
          // @fork intro-send-prefs — the appearance choices the stylesheet and the intro read.
          document.documentElement.setAttribute('data-acid-intro-style', preferences.introStyle);
          document.documentElement.setAttribute('data-acid-intro-palette', preferences.introPalette);
          document.documentElement.setAttribute('data-acid-send-tone', preferences.sendTone);
          // @endfork
          // @fork material-lab-sync
          syncLab(document.documentElement,preferences);
          // @endfork
          if(getMotion()==='off')motionController?.cancel();
        }
        // Compare the complete preference map: a new setting must not depend on an unrelated
        // palette or workspace object changing identity before its control re-renders.
        if (view.mode !== mode || view.effectiveMotion !== getMotion() || view.effectivePalettes !== palettes ||
            Object.keys(preferenceKeys).some(key=>view[key]!==preferences[key])) {
          view = { ...preferences, mode, effectiveMotion: getMotion(), effectivePalettes: palettes };
          for (const listener of listeners) listener();
        }
      }
      // @fork release-handoff — only explicit local releases play. Do not re-enter on swap.
      function updateAppearance(next) {
        if(next.faction===null && preferences.faction){
          const lang=document.documentElement.lang?.startsWith('en')?'en':'zh';
          if(getMotion()==='off')cueSound('release');
          playFactionLink(null,{getMotion,lang,sound:skinSound,onSwap:()=>commitAppearance(next)});
        }else commitAppearance(next);
      }
      ctx.effect(()=>()=>stopLink(),`${ID}: contract films`);
      // @endfork
      // @fork prefs-keep — preserve untouched options in memory and in storage.
      function commitAppearance(next) {
        const updated = { canvas: normalizeCanvas(next.canvas ?? preferences.canvas), dpskCanvas:dpskCanvas(next.dpskCanvas??preferences.dpskCanvas), palettes: normalizePalettes(next.palettes ?? preferences.palettes), motion: ['full','quiet','off'].includes(next.motion)?next.motion:preferences.motion, sound: normalizeSound(next.sound ?? preferences.sound), soundStyle: normalizeSoundStyle(next.soundStyle ?? preferences.soundStyle), agentSound: normalizeAgentSound(next.agentSound ?? preferences.agentSound), sidebarStyle: normalizeSidebar(next.sidebarStyle ?? preferences.sidebarStyle), workspaceColors: normalizeWorkspaceColors(next.workspaceColors ?? preferences.workspaceColors), workspaceMarks: normalizeWorkspaceMarks(next.workspaceMarks ?? preferences.workspaceMarks), workspaceAccent: normalizeWorkspaceAccent(next.workspaceAccent ?? preferences.workspaceAccent), colorSet: normalizeColorSet(next.colorSet ?? preferences.colorSet), faction: next.faction === undefined ? preferences.faction : normalizeFaction(next.faction), question: next.question === 'off' ? 'off' : next.question === 'on' ? 'on' : preferences.question, tokensAlert: next.tokensAlert === 'off' ? 'off' : next.tokensAlert === 'on' ? 'on' : preferences.tokensAlert, markMotion: ['shell','stall','svg'].includes(next.markMotion) ? next.markMotion : preferences.markMotion,
          workingPulse: WORKING_PULSES.includes(next.workingPulse) ? next.workingPulse : preferences.workingPulse,
          workingPace: WORKING_PACES.includes(next.workingPace) ? next.workingPace : preferences.workingPace,
          introStyle: INTRO_STYLES.includes(next.introStyle) ? next.introStyle : preferences.introStyle,
          flyout: next.flyout === 'fade' ? 'fade' : next.flyout === 'wipe' ? 'wipe' : preferences.flyout, transitionHold: ['fast','standard','slow'].includes(next.transitionHold) ? next.transitionHold : preferences.transitionHold, modelList: ['clustered','flat'].includes(next.modelList) ? next.modelList : preferences.modelList, providerStripe: ['auto','off','accent'].includes(next.providerStripe) ? next.providerStripe : preferences.providerStripe, menuGlyph: ['auto','on','off'].includes(next.menuGlyph) ? next.menuGlyph : preferences.menuGlyph, providerColors: next.providerColors && typeof next.providerColors === 'object' ? next.providerColors : preferences.providerColors, effortPanel: ['classic','core','core-split','terminal','native'].includes(next.effortPanel) ? next.effortPanel : preferences.effortPanel, coreGlitch: next.coreGlitch === 'on' ? 'on' : next.coreGlitch === 'off' ? 'off' : preferences.coreGlitch, introPalette: ['contract','classic'].includes(next.introPalette) ? next.introPalette : preferences.introPalette, sendTone: ['contract','marathon','paper','custom'].includes(next.sendTone) ? next.sendTone : preferences.sendTone, sendColor: normalizeHex(next.sendColor, preferences.sendColor), ...labValues(next,preferences) };
        if(next.sidebarStyle==='next')activateSidebar('next');
        if (JSON.stringify(updated) === JSON.stringify(preferences)) return;
        // Write only changed fields. Another window may have saved an unrelated
        // preference whose storage event is still waiting in this window's queue.
        const previous = preferences;
        preferences = updated;setIdentitySet(preferences.colorSet, factionRamp(preferences.faction), preferences.faction);
        for (const field of Object.keys(next)) {
          if (!Object.hasOwn(preferenceKeys, field)) continue;
          const value = updated[field];
          if (JSON.stringify(value) === JSON.stringify(previous[field])) continue;
          try {
            if (field === 'faction' && value === null) localStorage.removeItem(FACTION_PREF);
            else localStorage.setItem(preferenceKeys[field], typeof value === 'string' ? value : JSON.stringify(value));
          }
          catch { /* Remain usable in this session if storage is blocked. */ }
        }
        refreshTokens?.();
      }
      // @endfork
      const setWorkspaceColor=(id,color)=>{
        const colors={...preferences.workspaceColors};
        if(color===null)delete colors[id];else{const hex=normalizeHex(color,null);if(!hex)return;colors[id]=hex;}
        updateAppearance({workspaceColors:colors});
      };
      // The user's own choice replaces the id-derived mark; null hands the workspace back to AUTO.
      const setWorkspaceMark=(id,choice)=>{
        const marks={...preferences.workspaceMarks};
        if(choice===null)delete marks[id];else if(MARK_CANDIDATE_BY_ID.has(choice))marks[id]=choice;else return;
        updateAppearance({workspaceMarks:marks});
      };
      // The masthead reports the current workspace (or hover preview) colour; null returns to the palette.
      const setWorkspaceAccent=color=>{
        const hex=normalizeHex(color,null);
        if(hex===workspaceAccent)return;
        workspaceAccent=hex;
        if(preferences.workspaceAccent==='on')(refreshTokens??syncAppearance)();
      };

      const activityStore = createTokenActivityStore(ctx);
      // Secret terminal progress holds egg IDs and timestamps only; composer text never reaches it.
      const marathonStore = createMarathonStore();
      const useMarathon = () => React.useSyncExternalStore(marathonStore.subscribe, marathonStore.get, marathonStore.get);
      let marathonDirector;
      const playMarathon = (id, info) => marathonDirector?.play(id, info);
      // Workspace strips loop while a session works or has an unread completion. uiSession is a deferred
      // inject: without it the skin still loads and the strips stay static.
      const workspaceStatus = createStatusRelay();
      ctx.inject(['uiSession','uiSession.sessionStatus'], child => child.effect(() => { workspaceStatus.attach(child.uiSession?.sessionStatus); return () => workspaceStatus.attach(null); }, `${ID}: workspace activity`));
      ctx.effect(() => ctx.locale.register(NS, { zh:{...dictionaries.zh,...CORE_MODEL_DICTIONARIES.zh,...MODEL_DICTIONARIES.zh,...ACTIVITY_DICTIONARIES.zh,...MARATHON_DICTIONARIES.zh}, en:{...dictionaries.en,...CORE_MODEL_DICTIONARIES.en,...MODEL_DICTIONARIES.en,...ACTIVITY_DICTIONARIES.en,...MARATHON_DICTIONARIES.en} }), `${ID}: locale`);
      ctx.effect(() => {
        const root = document.documentElement;
        const previous = { height: root.style.getPropertyValue('--acid-header-max'), priority: root.style.getPropertyPriority('--acid-header-max') };
        const previousAttributes = [
          'data-industrial-acid','data-industrial-canvas','data-industrial-mode','data-industrial-shell',
          'data-industrial-motion','data-industrial-motion-set','data-acid-chrome','data-platform',
          'data-acid-question','data-acid-tokens-alert','data-acid-mark-motion','data-acid-flyout',
          'data-acid-transition-hold','data-acid-model-list','data-acid-provider-stripe','data-acid-menu-glyph','data-acid-sound-style','data-acid-agent-sound',
          'data-acid-provider-colors','data-acid-effort-panel','data-acid-core-glitch',
          'data-acid-working-pulse','data-acid-working-pace',...labAttributes,
          // @fork intro-send-prefs — restore appearance choices with every other root attribute.
          'data-acid-intro-style','data-acid-intro-palette','data-acid-send-tone',
          // @endfork
          'data-acid-faction','data-acid-busy','data-acid-ground'
        ].map(key => [key, root.getAttribute(key)]);
        const style = document.createElement('style');
        style.dataset.pluginCss = `${ID}/skin.css`;
        style.dataset.plugin = ID;
        ownedStyle = style;
        // Palette variables live in their own element so a colour change never re-parses the rules.
        const paletteStyle = document.createElement('style');
        paletteStyle.dataset.pluginCss = `${ID}/palette.css`;
        paletteStyle.dataset.plugin = ID;
        ownedPaletteStyle = paletteStyle;
        root.setAttribute('data-industrial-acid', '');root.setAttribute('data-industrial-shell','planar-v2');root.setAttribute('data-industrial-motion-set','accepted-r3');
        // Marathon chrome: graphite surfaces with colour as a signal, filled empty space, inverted
        // selection and tag-style labels (src/chrome.css). Keyed on its own attribute so it can
        // become a user choice without touching the rest of the stylesheet.
        root.setAttribute('data-acid-chrome','marathon');
        // The stylesheet keys the traffic-light band on the platform, so the attribute has to be
        // present before the first paint. The desktop host publishes one of its own; only fill the
        // gap. `navigator` is absent in the test sandbox, which mounts this effect without a page.
        if (root.getAttribute('data-platform') == null) {
          const platform = typeof navigator === 'undefined' ? '' : navigator.userAgentData?.platform || navigator.platform || '';
          root.setAttribute('data-platform', /Mac/i.test(platform) ? 'darwin' : 'other');
        }
        syncAppearance();
        root.style.setProperty('--acid-header-max', `${height}px`);
        document.head.appendChild(style);
        document.head.appendChild(paletteStyle);
        // Harness's home whale letters its code once, on the first click, using whatever font has
        // loaded by then; a canvas never triggers a web-font load itself. Load the cipher up front.
        document.fonts?.load?.('7px "Acid Cipher"').catch(() => {});
        // Host stylesheets are injected around the same time and carry each module's complete
        // class list, so the first resolution can already be correct. They may arrive slightly
        // after this plugin, so newly added <style> elements are watched too; a resolution that
        // gains modules triggers one repaint. Token streaming only adds text nodes and elements,
        // which are ignored here, so the expensive path is not taken on every keystroke.
        // A sweep is coalesced to one animation frame, and a rewrite re-parses the whole injected
        // stylesheet, so a burst of late bundles is throttled to one rewrite per second. The
        // trailing timer preserves the final insertion even after the startup retry has fired.
        let sweep = 0, trailing = 0, lastSweep = -Infinity;
        const queueSweep = () => {
          sweep = requestAnimationFrame(() => { sweep = 0; lastSweep = Date.now(); refreshStyles(); });
        };
        const hostStyle = node => node?.nodeType === 1 && node.tagName === 'STYLE' && node !== style && node !== paletteStyle;
        const observer = new MutationObserver(records => {
          if (sweep || trailing) return;
          const relevant = records.some(record => {
            const target = record.target?.nodeType === 3 ? record.target.parentNode : record.target;
            if (target === style || target === paletteStyle) return false;
            return hostStyle(target) || [...record.addedNodes || [], ...record.removedNodes || []]
              .some(node => hostStyle(node) || [...node.querySelectorAll?.('style') || []].some(hostStyle));
          });
          if (!relevant) return;
          const delay = 1000 - (Date.now() - lastSweep);
          if (delay > 0) trailing = setTimeout(() => { trailing = 0; queueSweep(); }, delay);
          else queueSweep();
        });
        // characterData is not watched: token streaming rewrites text nodes several times a second
        // and never inserts a stylesheet, so those records were pure observer traffic.
        observer.observe(document.head, { childList: true, subtree: true });
        // Some bundles append their stylesheet to <body> instead of <head>.
        observer.observe(document.body, { childList: true, subtree: true });
        // A missing structural module must not leave the initial stylesheet blank indefinitely.
        // Explicitly retry once after the bounded four-second grace period.
        const settleTimer = setTimeout(() => { if (!cssCache?.complete) refreshStyles(); }, 4100);
        return () => {
          observer.disconnect();
          clearTimeout(settleTimer);
          if (trailing) clearTimeout(trailing);
          if (sweep) cancelAnimationFrame(sweep);
          style.remove();
          paletteStyle.remove();
          ownedStyle = undefined;
          ownedPaletteStyle = undefined;
          cssCache = null;
          started = Date.now();
          for (const [key, value] of previousAttributes) {
            if (value === null) root.removeAttribute(key); else root.setAttribute(key, value);
          }
          if (previous.height) root.style.setProperty('--acid-header-max', previous.height, previous.priority); else root.style.removeProperty('--acid-header-max');
        };
      }, `${ID}: owned stylesheet and root attributes`);
      ctx.on('theme/change', syncAppearance);
      ctx.effect(() => {
        const onStorage = event => {
          if (event.key !== null && !appearanceKeys.has(event.key)) return;
          try {
            const incoming = event.key === null ? loadPreferences(config) : loadPreferences(config, { palettes: preferences.palettes });
            if (event.key === null || event.key === FACTION_PREF || incoming.faction !== preferences.faction) stopLink();
            preferences = incoming;
            setIdentitySet(preferences.colorSet, factionRamp(preferences.faction), preferences.faction);
            if(event.key===SIDEBAR_PREF||event.key===null)activateSidebar(preferences.sidebarStyle);
            refreshTokens?.();
          } catch { /* Keep the last usable colors after malformed external data. */ }
        };
        window.addEventListener('storage', onStorage);
        return () => { window.removeEventListener('storage', onStorage); listeners.clear(); };
      }, `${ID}: palette storage subscription`);
      ctx.effect(() => {
        let dispose = ctx.theme.overrideTokens(ID, tokenOverrides(tokenCanvas(), effectivePalettes()));
        refreshTokens = () => {
          const next = ctx.theme.overrideTokens(ID, tokenOverrides(tokenCanvas(), effectivePalettes()));
          dispose();
          dispose = next;
          syncAppearance();
          // overrideTokens can emit theme/change synchronously. Finish a pending swap only
          // after installing its disposer, never from inside that event.
          if(getMotion()==='off')stopLink(true);
        };
        return () => { refreshTokens = undefined; dispose(); };
      }, `${ID}: theme layer`);

      function ModeIcon({ value }) {
        const paths = { paper: 'M8 1v2m0 10v2M1 8h2m10 0h2M3 3l1.4 1.4m7.2 7.2L13 13M3 13l1.4-1.4M11.6 4.4 13 3', night: 'M12.8 10.5A5.7 5.7 0 0 1 5.5 3.2 5.7 5.7 0 1 0 12.8 10.5Z', adaptive: 'M2 2h12v9H2ZM5 14h6m-3-3v3' };
        return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, 'aria-hidden': true }, value === 'paper' ? h('circle', { cx: 8, cy: 8, r: 3 }) : null, h('path', { d: paths[value] }));
      }
      // The footer remounts when the host swaps sessions, and a fresh node restarts the marching
      // stripe from frame 0. Keep the start time at module scope and hand the animation a negative
      // delay, so a remount resumes where the last node left off.
      let sysAlertSince = null;
      const alertAge = alert => {
        if(!alert){sysAlertSince=null;return 0;}
        if(sysAlertSince===null)sysAlertSince=performance.now();
        return ((performance.now()-sysAlertSince)/1000).toFixed(3);
      };
      function AppearanceFooter({ wide, t }) {
        const state = useAppearance();const [paletteOpen,setPaletteOpen]=React.useState(false);
        const tokens=React.useSyncExternalStore(activityStore.subscribe,activityStore.getSnapshot,activityStore.getSnapshot),sys=sysStatus(tokens);
        const [pinned,setPinned]=React.useState(false),drawer=React.useRef(null),bodyId=React.useId();
        const [rail,setRail]=React.useState(document.documentElement.getAttribute('data-acid-sidebar')==='next'),transition=React.useRef(null);
        React.useLayoutEffect(()=>{const root=document.documentElement,sync=()=>setRail(root.getAttribute('data-acid-sidebar')==='next');const observer=new MutationObserver(sync);observer.observe(root,{attributes:true,attributeFilter:['data-acid-sidebar']});sync();return()=>observer.disconnect();},[]);
        React.useEffect(()=>()=>transition.current?.finish(false),[]);
        // The toggle is global, but the footer remounts on every session swap; re-assert the root
        // attribute from the stored preference so the stripe keeps the user's choice everywhere.
        React.useEffect(()=>{document.documentElement.setAttribute('data-acid-tokens-alert', state.tokensAlert === 'off' ? 'off' : 'on');},[state.tokensAlert]);
        const changeDrawer=open=>{const area=drawer.current?.closest(moduleSelector('.wtg9ga_footArea'));if(open){if(area?.dataset.acidClosing)transition.current=activeAcceptedMotion?.reopenSurface(area);setPinned(true);}else if(area&&activeAcceptedMotion)transition.current=activeAcceptedMotion.closeSurface(area,()=>setPinned(false),'menu',true);else setPinned(false);};
        // NEXT: palette, day/night and the native "More" live in a bottom drawer.
        React.useLayoutEffect(()=>{const area=drawer.current?.closest(moduleSelector('.wtg9ga_footArea'));if(!area||state.sidebarStyle!=='next'||!rail)return;area.setAttribute('data-acid-drawer',pinned?'open':'closed');if(pinned)transition.current=activeAcceptedMotion?.mask(area,{kind:'menu'});return()=>{transition.current?.finish(false);area.removeAttribute('data-acid-drawer');};},[pinned,wide,state.sidebarStyle,rail]);
        const modes=h('div', { className: `acid-mode-switch${wide ? '' : ' acid-mode-switch-rail'}`, role: 'group', 'aria-label': t('canvas') },
            ...['paper', 'night', 'adaptive'].map(value => h('button', { key: value, type: 'button', 'data-appearance-option': value, title: t(value), 'aria-label': t(value), 'aria-pressed': state.faction==='dpsk' ? state.dpskCanvas===value : !state.faction && state.canvas === value, onClick: () => updateAppearance(state.faction==='dpsk'?{dpskCanvas:value}:{ canvas: value, faction: null }) }, h(ModeIcon, { value }), wide ? h('span', null, t(value)) : null)),
            h('button', { key: 'contract', type: 'button', 'data-appearance-option': 'contract', title: t('contract'), 'aria-label': t('contract'), 'aria-pressed': !!state.faction, 'aria-haspopup': 'dialog', onClick: () => window.dispatchEvent(new CustomEvent('acid-contract-open')) }, state.faction ? h(FactionLogo, { id: state.faction }) : h(ModeIcon, { value: 'adaptive' }), wide ? h('span', null, state.faction ? FACTIONS[state.faction].short : t('contract')) : null));
        const palette=h('button',{type:'button',className:'acid-palette-shortcut',onClick:()=>setPaletteOpen(true),'aria-label':t('palette')},h('span',{className:'acid-palette-swatch','aria-hidden':true}),wide?t('palette'):null,wide?h('span',{'aria-hidden':true},'↗'):null);
        const dialog=paletteOpen?h(NativeDialog,{title:t('palette'),onClose:()=>setPaletteOpen(false)},h(CanvasRow,{t,prefix:'acid-dialog',onRelease:()=>setPaletteOpen(false)})):null;
        if(!wide||state.sidebarStyle==='classic'||!rail)return h('div', { className: 'acid-footer' }, h(TokenActivity, { wide, t, store: activityStore, useAppearance, updateAppearance }),modes,palette,dialog);
        return h('div', { className: 'acid-footer' }, h(TokenActivity, { wide, t, store: activityStore, useAppearance, updateAppearance }),
          h('div',{ref:drawer,className:'acid-drawer',onKeyDown:event=>{if(event.key==='Escape'){changeDrawer(false);event.currentTarget.querySelector('.acid-drawer-handle')?.focus();}}},
            h('button',{type:'button',className:'acid-drawer-handle','data-state':pinned?'open':sys.alert?'alert':'idle',style:sys.alert?{animationDelay:`-${alertAge(true)}s`}:undefined,'aria-label':`SYS — ${t('sys.label')}${sys.alert?` · ${sys.alertText}`:''}`,'aria-expanded':pinned,'aria-controls':bodyId,onClick:()=>changeDrawer(!!drawer.current?.closest(moduleSelector('.wtg9ga_footArea'))?.dataset.acidClosing||!pinned)},
              h('span',{className:'acid-drawer-label'},!pinned&&sys.alert?`SYS ! ${sys.alertText}`:'SYS'),
              h('span',{className:'acid-drawer-grip','aria-hidden':true}),
              pinned?null:h('span',{className:'acid-drawer-meter','aria-hidden':true},...[0,1,2].map(k=>h('i',{key:k,'data-on':k<sys.level?'':undefined}))),
              h('span',{className:'acid-drawer-chevron','aria-hidden':true},pinned?'⌄ CLOSE':'⌃')),
            // Colours moved to the masthead's 01 COLOR SYSTEM; the drawer keeps system things.
            h('div',{id:bodyId,className:'acid-drawer-body'},h(DrawerTools),modes)),dialog);
      }
      function CanvasRow({ t, prefix='acid', onRelease }) {
        const state = useAppearance(), palette = state.palettes[state.mode], scheme = makeScheme(state.mode, palette);
        const introHelp=state.effectiveMotion==='off'?'introStyle.off':state.introStyle==='zone'?'introStyle.description':
          state.effectiveMotion==='quiet'?'introStyle.quiet':state.sound==='off'?'introStyle.muted':'introStyle.description';
        const presets = useMarathon().unlocked ? { ...PALETTE_PRESETS, rampancy: MARATHON_THEME } : PALETTE_PRESETS;
        const setPalette = colors => updateAppearance({ palettes: { ...state.palettes, [state.mode]: colors } });
        const [providerColorsOpen, setProviderColorsOpen] = React.useState(false);
        // Read once per render: the settings body runs under test harnesses whose React stub has
        // no useMemo, and the list is tiny.
        const providerList = (() => {
          try { const raw = localStorage.getItem(PROVIDER_LIST_PREF), parsed = raw ? JSON.parse(raw) : []; return Array.isArray(parsed) ? parsed.filter(entry => entry && entry.id) : []; } catch { return []; }
        })();
        const hueFor = value => { let hash = 0; for (const ch of String(value ?? '')) hash = (hash * 31 + ch.charCodeAt(0)) % 360; return `hsl(${hash} 65% 52%)`; };
        return h('section', { className: 'acid-appearance-settings', 'aria-label': t('palette') },
          state.faction ? h(ContractPaused, { faction: state.faction, t, onRelease: () => {onRelease?.();updateAppearance({ faction: null });} }) : null,
          (!state.faction || state.faction==='dpsk') &&
          h('div', { className: 'acid-setting-row' },
            h('div', null, h('label', { htmlFor: `${prefix}-canvas` }, t('canvas')), h('p', null, t('canvas.description'))),
            h('select', { id: `${prefix}-canvas`, value: state.faction==='dpsk'?state.dpskCanvas:state.canvas, onChange: event => updateAppearance({[state.faction==='dpsk'?'dpskCanvas':'canvas']:event.target.value}) }, ...['paper', 'night', 'adaptive'].map(value => h('option', { key: value, value }, t(value))))),
          h('div', { className: 'acid-setting-row' },h('label',{htmlFor:`${prefix}-motion`},t('motion')),h('select',{id:`${prefix}-motion`,value:state.motion,onChange:event=>updateAppearance({motion:event.target.value})},...['full','quiet','off'].map(value=>h('option',{key:value,value},t(value))))),
          h('div', { className: 'acid-setting-row' },h('label',{htmlFor:`${prefix}-sound`},t('sound')),h('select',{id:`${prefix}-sound`,value:state.sound,onChange:event=>{updateAppearance({sound:event.target.value});cueSound('lock');}},...['full','quiet','off'].map(value=>h('option',{key:value,value},t(`sound.${value}`))))),
          !state.faction && h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-ws-accent`},t('wsAccent')),h('p',null,t('wsAccent.description'))),h('select',{id:`${prefix}-ws-accent`,value:state.workspaceAccent,onChange:event=>updateAppearance({workspaceAccent:event.target.value})},...['on','off'].map(value=>h('option',{key:value,value},t(`wsAccent.${value}`))))),
          h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-sidebar-style`},t('sidebarStyle')),h('p',null,t('sidebarStyle.description'))),h('select',{id:`${prefix}-sidebar-style`,value:state.sidebarStyle,onChange:event=>updateAppearance({sidebarStyle:event.target.value})},...['next','classic'].map(value=>h('option',{key:value,value},t(`sidebarStyle.${value}`))))),
          !state.faction && h(React.Fragment, null,
          h('div', { className: 'acid-palette-head' }, h('div', null, h('strong', null, `${t(state.mode === 'day' ? 'paper' : 'night')} / ${t('palette')}`), h('p', null, t('palette.description'))), h('button', { type: 'button', 'data-palette-reset': true, onClick: () => setPalette(DEFAULT_PALETTES[state.mode]) }, t('reset'))),
          h('div', { className: 'acid-palette-presets', role: 'group', 'aria-label': t('palette') }, ...Object.entries(presets).map(([key, colors]) => h('button', { key, type: 'button', 'data-palette-preset': key, 'aria-pressed': JSON.stringify(palette) === JSON.stringify(colors[state.mode]), onClick: () => setPalette(colors[state.mode]) }, h('span', { className: 'acid-preset-dot', style: { background: colors[state.mode].accent }, 'aria-hidden': true }), t(key)))),
          h('div', { className: 'acid-palette-fields' }, ...['accent', 'signal', 'surface', 'text'].map(field => h(ColorField, { key: field, field, prefix, value: palette[field], t, onColor: color => setPalette({ ...palette, [field]: color }) }))),
          h('div', { className: 'acid-palette-preview', style: { background: palette.surface, color: scheme.text }, 'aria-hidden': true }, h('strong', null, 'Aa / 0123'), h('span', { style: { background: palette.accent, color: scheme.variables['--acid-accent-fore'] } }, 'DS'), h('span', { style: { background: palette.signal, color: scheme.variables['--acid-blue-fore'] } }, '01')),
          h('p', { className: 'acid-contrast-note', role: 'status', 'aria-live': 'polite' }, `${t('contrast')} ${scheme.contrast.toFixed(1)}:1`, scheme.adjusted ? ` · ${t('adjusted')} ${scheme.text}` : '')),
      // @fork fork-settings-group + running-light-controls — keep the fork controls together.
      h('div', { className: 'acid-setting-group' },
        h('p', { className: 'acid-setting-group-title' }, t('forkGroup')),
        h('p', { className: 'acid-setting-group-note' }, t('forkGroup.description')),
          // @fork relay-row
          h('div',{className:'acid-setting-row',style:{flexWrap:'wrap',gap:'8px 20px'}},
            h('div',null,h('label',{htmlFor:`${prefix}-intro-style`},t('introStyle'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),
              h('p',{id:`${prefix}-intro-help`},t(introHelp))),
            h('select',{id:`${prefix}-intro-style`,'aria-describedby':`${prefix}-intro-help`,value:state.introStyle,onChange:event=>updateAppearance({introStyle:event.target.value})},
              ...INTRO_STYLES.map(value=>h('option',{key:value,value},t(`introStyle.${value}`))))),
          // @endfork
          // @fork intro-send-rows — two selects next to sound.
          h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-intro-palette`},t('introPalette'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),h('p',null,t('introPalette.description'))),h('select',{id:`${prefix}-intro-palette`,value:state.introPalette,onChange:event=>updateAppearance({introPalette:event.target.value})},...['contract','classic'].map(value=>h('option',{key:value,value},t(`introPalette.${value}`))))),
          h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-send-tone`},t('sendTone'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),h('p',null,t('sendTone.description'))),h('select',{id:`${prefix}-send-tone`,value:state.sendTone,onChange:event=>updateAppearance({sendTone:event.target.value})},...['contract','marathon','paper','custom'].map(value=>h('option',{key:value,value},t(`sendTone.${value}`))))),
          // @fork send-color-row
          state.sendTone==='custom'&&h('div',{className:'acid-setting-row acid-send-tone-color'},h('div',null,h('p',null,t('sendTone.color.description'))),h(ColorField,{field:'sendTone.color',prefix:`${prefix}-send`,value:state.sendColor,t,onColor:color=>updateAppearance({sendColor:color})})),
          // @endfork
          // @endfork
          h('div',{className:'acid-setting-row',style:{flexWrap:'wrap',gap:'8px 20px'}},
            h('div',null,h('label',{htmlFor:`${prefix}-sound-style`},t('soundStyle'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),
              h('p',{id:`${prefix}-sound-help`},t('soundStyle.description'))),
            h('select',{id:`${prefix}-sound-style`,'aria-describedby':`${prefix}-sound-help`,value:state.soundStyle||'3.6',onChange:event=>{updateAppearance({soundStyle:event.target.value});cueSound('lock');}},
              ...SOUND_STYLES.map(value=>h('option',{key:value,value},t(`soundStyle.${value.replaceAll('.','')}`))))),
           // @fork agent-sound-row
           h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-agent-sound`},t('agentSound'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),h('p',null,t('agentSound.description'))),h('select',{id:`${prefix}-agent-sound`,value:state.agentSound||'off',onChange:event=>{updateAppearance({agentSound:event.target.value});cueSound('lock');}},...['off','on'].map(value=>h('option',{key:value,value},t(`agentSound.${value}`))))),
           // @endfork
          // @fork material-lab-controls
          labSettings(state,prefix,t,updateAppearance),
          // @endfork
          h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-question`},t('question'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),h('p',null,t('question.description'))),h('select',{id:`${prefix}-question`,value:state.question||'on',onChange:event=>updateAppearance({question:event.target.value})},...['on','off'].map(value=>h('option',{key:value,value},t(`question.${value}`))))),
          h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-mark-motion`},t('markMotion'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),h('p',null,t('markMotion.description'))),h('select',{id:`${prefix}-mark-motion`,value:state.markMotion||'shell',onChange:event=>updateAppearance({markMotion:event.target.value})},...['shell','stall','svg'].map(value=>h('option',{key:value,value},t(`markMotion.${value}`))))),
          h('div', { className: 'acid-setting-row' },
            h('div',null,h('label',{htmlFor:`${prefix}-working-pulse`},t('workingPulse'),' ',h('span',{className:'acid-fork-tag'},t('forkTag')),
              h('span',{key:`${state.workingPulse}-${state.workingPace}`,className:'acid-ws-fly-dot acid-working-preview','data-status':'working','aria-hidden':true})),
              h('p',null,t('workingPulse.description'))),
            h('select',{id:`${prefix}-working-pulse`,value:state.workingPulse,onChange:event=>updateAppearance({workingPulse:event.target.value})},
              ...WORKING_PULSES.map(value=>h('option',{key:value,value},t(`workingPulse.${value}`))))),
          h('div', { className: 'acid-setting-row' },
            h('div',null,h('label',{htmlFor:`${prefix}-working-pace`},t('workingPace'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),
              h('p',null,t(state.effectiveMotion==='off'?'workingPace.off':state.workingPulse==='steady'?'workingPace.steady':'workingPace.description'))),
            h('select',{id:`${prefix}-working-pace`,value:state.workingPace,disabled:state.workingPulse==='steady',onChange:event=>updateAppearance({workingPace:event.target.value})},
              ...WORKING_PACES.map(value=>h('option',{key:value,value},t(`workingPace.${value}`))))),
          h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-tokens-alert-global`},t('tokensAlertGlobal'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),h('p',null,t('tokensAlertGlobal.description'))),h('select',{id:`${prefix}-tokens-alert-global`,value:state.tokensAlert||'on',onChange:event=>updateAppearance({tokensAlert:event.target.value})},...['on','off'].map(value=>h('option',{key:value,value},t(`tokensAlertGlobal.${value}`))))),
          h('div', { className: 'acid-setting-row' },h('div',null,h('label',null,t('providerColors'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),h('p',null,t('providerColors.description'))),h('button',{type:'button',className:'acid-provider-colors-open',onClick:()=>setProviderColorsOpen(open=>!open)},t('providerColors.edit'))),
          providerColorsOpen ? h('div', { className: 'acid-provider-colors' },
            ...(providerList.length ? providerList.map(entry => h('label', { key: entry.id, className: 'acid-provider-color-row' },
              h('span', { className: 'acid-provider-color-name' }, entry.name || entry.id),
              h('input', { type: 'color', value: (state.providerColors && state.providerColors[entry.id]) || hueFor(entry.id),
                onChange: event => updateAppearance({ providerColors: { ...(state.providerColors || {}), [entry.id]: event.target.value } }) })
            )) : [h('p', { key: 'empty', className: 'acid-provider-colors-empty' }, t('providerColors.empty'))])
          ) : null,
          h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-effort-panel`},t('effortPanel'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),h('p',null,t('effortPanel.description'))),h('select',{id:`${prefix}-effort-panel`,value:state.effortPanel||'classic',onChange:event=>updateAppearance({effortPanel:event.target.value})},...['classic','core-split','core','terminal','native'].map(value=>h('option',{key:value,value},t(`effortPanel.${value}`))))),
          h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-core-glitch`},t('coreGlitch'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),h('p',null,t('coreGlitch.description'))),h('select',{id:`${prefix}-core-glitch`,value:state.coreGlitch||'off',onChange:event=>updateAppearance({coreGlitch:event.target.value})},...['on','off'].map(value=>h('option',{key:value,value},t(`coreGlitch.${value}`))))),
          h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-model-list`},t('modelList'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),h('p',null,t('modelList.description'))),h('select',{id:`${prefix}-model-list`,value:state.modelList||'clustered',onChange:event=>updateAppearance({modelList:event.target.value})},...['clustered','flat'].map(value=>h('option',{key:value,value},t(`modelList.${value}`))))),
          h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-provider-stripe`},t('providerStripe'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),h('p',null,t('providerStripe.description'))),h('select',{id:`${prefix}-provider-stripe`,value:state.providerStripe||'auto',onChange:event=>updateAppearance({providerStripe:event.target.value})},...['auto','off','accent'].map(value=>h('option',{key:value,value},t(`providerStripe.${value}`))))),
          h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-menu-glyph`},t('menuGlyph'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),h('p',null,t('menuGlyph.description'))),h('select',{id:`${prefix}-menu-glyph`,value:state.menuGlyph||'auto',onChange:event=>updateAppearance({menuGlyph:event.target.value})},...['auto','on','off'].map(value=>h('option',{key:value,value},t(`menuGlyph.${value}`))))),
          h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-hold`},t('transitionHold'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),h('p',null,t('transitionHold.description'))),h('select',{id:`${prefix}-hold`,value:state.transitionHold||'standard',onChange:event=>updateAppearance({transitionHold:event.target.value})},...['fast','standard','slow'].map(value=>h('option',{key:value,value},t(`transitionHold.${value}`))))),
          h('div', { className: 'acid-setting-row' },h('div',null,h('label',{htmlFor:`${prefix}-flyout`},t('flyout'),' ',h('span',{className:'acid-fork-tag'},t('forkTag'))),h('p',null,t('flyout.description'))),h('select',{id:`${prefix}-flyout`,value:state.flyout||'wipe',onChange:event=>updateAppearance({flyout:event.target.value})},...['wipe','fade'].map(value=>h('option',{key:value,value},t(`flyout.${value}`))))),
      ),
      // @endfork
          h(TokenActivitySettings, { t, store: activityStore, prefix, useAppearance, updateAppearance }));
      }

      ctx.effect(installComposerMenuClearance,`${ID}: native composer menu clearance`);
      ctx.effect(installWorkBuddyCreditsLabel,`${ID}: WorkBuddy credit label`);
      // Cheap stall probe for the "only while stalled" mark motion: a 250 ms interval that
      // arrives more than 120 ms late means the main thread was blocked, which is exactly what
      // freezes animation on SVG children.
      ctx.effect(()=>{
        if(typeof setInterval!=='function')return;
        const root=document.documentElement;
        let last=Date.now();
        const probe=()=>{const now=Date.now(),gap=now-last;last=now;
          // The probe only matters while the setting asks for the stalled-only heartbeat; in the
          // other modes it must not touch the root at all.
          if(root.getAttribute('data-acid-mark-motion')!=='stall'){
            if(root.hasAttribute('data-acid-stall'))root.removeAttribute('data-acid-stall');
            return;
          }
          const stalled=gap>370;
          if(stalled!==root.hasAttribute('data-acid-stall'))root.toggleAttribute('data-acid-stall',stalled);};
        const id=setInterval(probe,250);
        return()=>{clearInterval(id);root.removeAttribute('data-acid-stall');};
      },`${ID}: stall probe`);
      ctx.effect(()=>{motionController=installSkinMotion(getMotion);const onReduce=()=>{if(reduce.matches)stopLink(true);syncAppearance();};reduce?.addEventListener('change',onReduce);return()=>{reduce?.removeEventListener('change',onReduce);motionController.dispose();motionController=undefined;for(const row of document.querySelectorAll('[data-acid-ordinal],[data-acid-ws-color]')){row.removeAttribute('data-acid-ordinal');row.removeAttribute('data-acid-ws-color');row.style.removeProperty('--acid-ws-id');}};},`${ID}: retractable motion`);
      // Dot-matrix motion belongs to the Marathon chrome: event-driven, idle when nothing happens.
      ctx.effect(()=>{const ground=createFactionGround({getMotion});return()=>ground.dispose();},`${ID}: contract ground`);
      ctx.effect(()=>{const line=createHouseLine({getMotion});return()=>line.dispose();},`${ID}: contract line`);
      ctx.effect(()=>installHouseClearance(),`${ID}: contract layer clears the session panel`);
      // DSH 0.3's native model menu keeps the terminal's sounds: a tick for a cell, a blip for a choice.
      ctx.effect(()=>{const onClick=event=>{const item=event.target?.closest?.('[data-model-menu] :is([role=menuitem],[role=menuitemradio])');if(!item||item.matches(':disabled,[aria-disabled=true]'))return;try{window.dispatchEvent?.(new CustomEvent('acid-sound',{detail:{name:item.getAttribute('role')==='menuitemradio'?'blip':'tick'}}));}catch{}};document.addEventListener?.('click',onClick,true);return()=>document.removeEventListener?.('click',onClick,true);},`${ID}: model menu sounds`);
      let dotMotion;
      ctx.effect(()=>{dotMotion=createDotMotion({getMotion,statusSource:workspaceStatus});return()=>{dotMotion.dispose();dotMotion=undefined;};},`${ID}: dot-matrix motion`);
      ctx.effect(()=>{marathonDirector=createMarathonDirector({getMotion,getScope:()=>marathonStore.get().scope});const dispose=installMarathonProtocol({store:marathonStore,director:marathonDirector});return()=>{dispose();marathonDirector=undefined;};},`${ID}: secret terminal protocol`);
      // Both openings use the same level, limiter and mute policy as the interface.
      let sessionList=null;
      const sessionSummary=id=>sessionList?.getSnapshot?.().byId?.[id];
      const isChildSession=id=>{const summary=sessionSummary(id);return summary?.origin==='subagent'||summary?.origin==='side'||!!summary?.parentSessionId;};
      const isAgentSession=id=>sessionSummary(id)?.origin==='subagent';
      ctx.effect(()=>{skinSound=createSoundBank({getLevel:()=>preferences.sound,getStyle:()=>preferences.soundStyle});const stop=installStatusSounds({bank:skinSound,statusSource:workspaceStatus,isChild:isChildSession,isAgentDone:isAgentSession,getAgentSound:()=>preferences.agentSound});
        // Other parts of the skin (the field terminal) ask for a sound by event.
        const onCue=event=>{const detail=event.detail,name=typeof detail==='string'?detail:detail?.name;if(name)skinSound?.play(name,{variation:detail?.variation});};
        window.addEventListener?.('acid-sound',onCue);
        return()=>{window.removeEventListener?.('acid-sound',onCue);stop();linkBus=null;skinSound?.dispose();skinSound=null;};},`${ID}: interface sounds`);
      ctx.inject(['sessions'], child=>child.effect(()=>{sessionList=child.sessions?.list??null;const stop=installGoalSounds(skinSound,sessionList,()=>preferences.agentSound,summary=>summary?.origin==='subagent');return()=>{stop?.();if(sessionList===child.sessions?.list)sessionList=null;};},`${ID}: goal sounds`));
      // @fork intro-palette-boot + relay-boot — choose once; changing the preference never interrupts a session.
      ctx.effect(()=>{
        const opening={getMotion,sound:skinSound,getPalette:()=>preferences.introPalette};
        opening.getSoundStyle=()=>preferences.soundStyle;
        if(preferences.introStyle==='zone')return playZoneIntro(opening);
        const skipLabel=ctx.locale.bind?.(NS)('introStyle.skip');
        return playRelayIntro({...opening,style:preferences.introStyle,skipLabel});
      },`${ID}: opening sequence`);
      // @endfork
      const register = (name, id, Component, extra = {}) => ctx.slots.inject(name, () => ctx.slots.register({ name, id, locale: NS, ...extra }, Component));
      // @fork ops-session-open — opening a workspace would create or reuse a blank instead.
      register('shell.overlay', 'industrial.masthead', props=>h(Masthead,{...props,tokenStore:activityStore,updateAppearance,hostRpc:(method,payload)=>ctx.connection.rpc.call('/api',method,payload),statusSource:workspaceStatus,sound:cueSound,dots:()=>dotMotion,useAppearance,setWorkspaceColor,setWorkspaceMark,setWorkspaceAccent,getMotion,paletteSettings:CanvasRow,setSidebarStyle:sidebarStyle=>updateAppearance({sidebarStyle}),motion:()=>motionController,toggleSidebar:()=>ctx.layout.toggleSidebar(),goHome:()=>ctx.layout.selectPanel(null),pickWorkspace:id=>ctx.uiWorkspace.openWorkspace(id).catch(()=>{}),
        openSession:typeof ctx.uiWorkspace.openSession==='function'?id=>ctx.uiWorkspace.openSession(id):null}), { order: -1000 });
      // @endfork
      register('conversation.hero.brand.mark', 'industrial.hero', props=>h(HeroMark,{...props,useAppearance}), { priority: -50 });
      register('sidebar.footer.action', 'industrial.signature', AppearanceFooter, { order: 1000 });
      register('settings.header', 'industrial.settings-header', SettingsHeader, { priority: -50 });
      // The bundle's row on the Plugins page. Motion and canvas are client state, so the page
      // writes them straight through the appearance store; host flags stay in the bundle config.
      register('plugins.row.config', 'industrial.acid.config', props => h(PluginConfigPage, { ...props, useAppearance, updateAppearance }), { key: 'marathon-like-dsh-skin-fr0z3#acid-skin-fr0z3' });
      register('settings.general.item', 'industrial.canvas', CanvasRow, { order: 12 });
      register('settings.general.item', 'industrial.marathon', props=>h(MarathonSettings,{...props,useMarathon,store:marathonStore,play:playMarathon,applyTheme:()=>updateAppearance({palettes:MARATHON_THEME})}), { order: 13 });
      // @fork panel-dispatch
      // One registration for every skin layout: ModelPanelHost follows the appearance store, so a
      // setting change swaps the mounted panel without a reload. Native stays a startup choice.
      if (preferences.effortPanel !== 'native') installModelControls(ctx, useAppearance, ModelPanelHost);
      // @endfork
    }

    return { inject: ['slots', 'locale', 'theme', 'layout', 'uiWorkspace', 'connection'], apply, ZONE, zoneIntroSet, zoneIntroFrame, zoneBreak, zoneTalk, zoneCaptionColor, zoneMap, playZoneIntro, installHouseClearance, SOUND_LEVEL, SOUND_STYLES, SFX_NAMES, normalizeSound, normalizeSoundStyle, zoneSoundCues, statusSoundEvents, createSoundBank, installStatusSounds, MARATHON_GREEN, FACTIONS, FACTION_ORDER, FACTION_HIDDEN, FACTION_FORK, LINK, HOUSE_FILMS, HOUSE_CARDS, linkSet, linkFrame, playFactionLink, houseRoute, lineKeyframes, hudOpLabel, normalizeFaction, factionPalettes, factionMode, factionRamp, syncCaptionProbe, createDotMotion, dotRateLevel, dotRingEnergy, tokenOverrides, workspaceContext, formatWorkspaceIndex, normalizePalettes, normalizeCanvas, resolveMode, makeScheme, contrast, DEFAULT_PALETTES, PALETTE_PRESETS, installModelControls, installCoreControls, modelControlSnapshot, effortSelection, modelPopoverPlacement, effortVisual, selectionIdentity, createMaxEpisode, acceptedDuration, ACCEPTED_MOTION, rankWorkspaces, moveInOrder, workspaceNumbers, markWorkspaceReorder, migrateIdentity, MARATHON_EGGS, MARATHON_FINALE, MARATHON_SEQUENCE, MARATHON_SEQUENCE_WINDOW, MARATHON_THEME, MARATHON_PREF, MARATHON_SCENES, normalizeMarathonText, matchMarathonKeyword, normalizeMarathonState, advanceMarathonSequence, createMarathonGate, createMarathonStore, recordMarathonTrigger, installMarathonProtocol, workBuddyCreditsLabel, installWorkBuddyCreditsLabel, workspaceActivity, createStatusRelay };
  }
});
