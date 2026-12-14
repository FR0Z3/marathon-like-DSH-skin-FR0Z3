// @fork material-lab-mode
// One key per part: two windows can adjust different parts before storage events arrive.
// Defaults are deliberately neutral except for the requested CyAc waiting edge.
// @fork echo-lab
const LAB_HOUSES = ['default', ...FACTION_ORDER, ...FACTION_FORK];
// @endfork
const LAB_FIELDS = {
  materialLab: ['off','on'],
  labFrame: ['blink','steady','default'],
  labMark: LAB_HOUSES,
  labHud: LAB_HOUSES,
  labFlyout: LAB_HOUSES,
  labTransition: [...LAB_HOUSES,'down-up','left-right','right-left'],
  labDots: LAB_HOUSES,
  labGround: LAB_HOUSES,
// @fork cyac-attention-option
  cyacAttention: ['blink','steady']
  // @endfork
};
const labSuffix = field => field.replace(/[A-Z]/g, ch => '-'+ch.toLowerCase());
const labKeys = Object.fromEntries(Object.keys(LAB_FIELDS).map(field => [field,`dsh-industrial-acid-skin:${labSuffix(field)}`]));
const labAttributes = Object.keys(LAB_FIELDS).map(field => `data-acid-${labSuffix(field)}`);
function labValues(input={},base={}) {
  return Object.fromEntries(Object.entries(LAB_FIELDS).map(([field,choices]) =>
    [field,choices.includes(input[field]) ? input[field] : base[field] ?? choices[0]]));
}
function readLab() {
  const stored={};
  for(const [field,key] of Object.entries(labKeys)) {
    try { stored[field]=localStorage.getItem(key); } catch { /* Keep defaults without storage. */ }
  }
  return labValues(stored);
}
function activeMaterial(state,field) {
  return !state.faction && state.materialLab==='on' && state[field]!=='default' ? state[field] : null;
}
function materialDirection(state,direction) {
  const choice=activeMaterial(state,'labTransition');
  // The company's existing serrated edge is defined for a falling shutter only.
  return choice && LAB_HOUSES.includes(choice) ? 'down-up' : choice || direction;
}
function syncLab(root,state) {
  const enabled=!state.faction && state.materialLab==='on';
  for(const field of Object.keys(LAB_FIELDS)) {
    const attr=`data-acid-${labSuffix(field)}`;
    const next=field==='cyacAttention' ? state.cyacAttention : enabled ? activeMaterial(state,field) : null;
    if(root.getAttribute(attr)===next)continue;
    if(next)root.setAttribute(attr,next);else root.removeAttribute(attr);
  }
}
// @endfork

// @fork material-lab-options
Object.assign(dictionaries.zh, {
  materialLab:'素材拼搭', 'lab.on':'开启', 'lab.off':'关闭', 'lab.default':'沿用自订',
  'lab.description':'在自订外观上自由搭配六家及 DpSk 素材。初次开启只借用 CyAc 待干预框，不更改配色。',
  'lab.paused':'合约生效中，拼搭已暂停。选材已保留，解约后可用。',
  labFrame:'待干预框 · CyAc', 'lab.blink':'闪烁', 'lab.steady':'常亮',
  'lab.frameHint':'待干预时，当前工作区图标反色，其他工作区显示外框。不改变会话灯。',
  'lab.classic':'请切换到「新版色条」并展开侧栏查看。', 'lab.still':'动效已停止或系统减少动态效果，干预提示保持静止。',
  labMark:'自动工作区图标', 'lab.markHint':'手选图标优先。选择 AUTO 后使用这里的图案。',
  labHud:'顶部 OPS 状态词', labFlyout:'悬停卡片抬头与入场', 'lab.fade':'已选淡入，只借用抬头，不叠加逐行入场。',
  labTransition:'工作区转场', 'lab.down-up':'纵向落幕', 'lab.left-right':'从左向右', 'lab.right-left':'从右向左',
  labDots:'点阵波纹与速率表', labGround:'画布背景', 'lab.groundHint':'低透明度叠加现有场景。动态背景会额外占用渲染资源。',
  cyacAttention:'CyAc 合约 · 待干预框', 'lab.contractHint':'待干预时，当前工作区图标反色，其他工作区显示外框。与自订拼搭分开保存。',
  'lab.reset':'重置拼搭选材', 'return.title':'回到自订 · 转场试片', 'return.note':'点选重播。仅在下方预览，不签约、不解约。',
  'return.collapse':'02 四柱收束', 'return.decode':'03 通用解码归还', 'return.decodeHint':'LNK_RESTORE → WELCOME HOME, USER → HOME；不绑定任一 faction。', 'return.off':'动效已停止或系统减少动态效果，仅显示结束画面。'
});
Object.assign(dictionaries.en, {
  materialLab:'Material Lab', 'lab.on':'On', 'lab.off':'Off', 'lab.default':'Use custom',
  'lab.description':'Mix six houses and DpSk into Custom. Starts with only the CyAc needs-input frame. Your colors stay yours.',
  'lab.paused':'A contract is active. Your selections are paused and will resume on release.',
  labFrame:'Needs-input frame · CyAc', 'lab.blink':'Blink', 'lab.steady':'Steady',
  'lab.frameHint':'Inverts the active mark and frames other waiting strips. Session lights stay unchanged.',
  'lab.classic':'Choose Color strips and expand the sidebar to see this.', 'lab.still':'Motion is off or reduced. The indicator stays still.',
  labMark:'Automatic workspace marks', 'lab.markHint':'Hand-picked marks win. Select AUTO to use this pattern.',
  labHud:'OPS status wording', labFlyout:'Card header and entrance', 'lab.fade':'Fade keeps the header but skips the row entrance.',
  labTransition:'Workspace transition', 'lab.down-up':'Vertical shutter', 'lab.left-right':'Left to right', 'lab.right-left':'Right to left',
  labDots:'Dot waves and rate meter', labGround:'Canvas background', 'lab.groundHint':'Layers a scene at low opacity. Animated backgrounds use extra rendering resources.',
  cyacAttention:'CyAc contract · Needs-input frame', 'lab.contractHint':'Inverts the active mark and frames other waiting strips. Saved separately from Custom.',
  'lab.reset':'Reset materials', 'return.title':'Back to Custom · Motion studies', 'return.note':'Choose either to replay below. Does not sign or release a contract.',
  'return.collapse':'02 Collapse', 'return.decode':'03 Universal decode return', 'return.decodeHint':'LNK_RESTORE → WELCOME HOME, USER → HOME; neutral to every faction.', 'return.off':'Motion is off or reduced. Showing the final frame only.'
});
function labSettings(state,prefix,t,update) {
  const paused=!!state.faction,classic=state.sidebarStyle==='classic';
  const row=(field,note,sample)=>{
    const id=`${prefix}-${labSuffix(field)}`,disabled=paused && field!=='cyacAttention';
    return h('div',{key:field,className:'acid-setting-row'},
      h('div',null,h('label',{htmlFor:id},t(field),sample),note&&h('p',{id:id+'-hint'},t(note))),
      h('select',{id,disabled,value:state[field],'aria-describedby':note?id+'-hint':undefined,onChange:e=>update({[field]:e.target.value})},
        ...LAB_FIELDS[field].map(value=>h('option',{key:value,value},value==='dpsk'?DPSK.short:FACTIONS[value]?.name??t(`lab.${value}`)))));
  };
  const frame=(field)=>row(field,classic?'lab.classic':state.effectiveMotion==='off'?'lab.still':field==='cyacAttention'?'lab.contractHint':'lab.frameHint',
    h('span',{key:state[field],className:'acid-lab-frame','aria-hidden':true,'data-frame':paused&&field==='labFrame'?'default':state[field]}));
  const reset=()=>{
    const {materialLab,cyacAttention,...parts}=labValues();
    update(parts);
  };
  return h('div',{className:'acid-lab',role:'group','aria-label':t('materialLab')},
    row('materialLab',paused?'lab.paused':'lab.description'),
    state.materialLab==='on'&&h('div',{className:'acid-lab-parts'},
      frame('labFrame'),row('labMark','lab.markHint'),row('labHud'),
      row('labFlyout',classic?'lab.classic':state.flyout==='fade'?'lab.fade':null),
      row('labTransition'),row('labDots'),row('labGround','lab.groundHint'),
      h('button',{type:'button',className:'acid-lab-reset',disabled:paused,onClick:reset},t('lab.reset'))),
    state.faction==='cyac'&&frame('cyacAttention'));
}
// @endfork

// @fork return-studies — generic faction-neutral return film; a new key replays one finite run.
function ReturnStudies({t,motion}) {
  const [take,setTake]=React.useState(null);
  const off=motion==='off';
  React.useEffect(()=>{if(off)setTake(null);},[off]);
  const play=key=>setTake(last=>({key,id:(last?.id??0)+1}));
  return h('div',{className:'acid-return',role:'group','aria-label':t('return.title'),'data-acid-motion-owned':'return-study'},
    h('div',{className:'acid-setting-row'},
      h('div',null,h('strong',null,t('return.title')),h('p',null,t(off?'return.off':'return.note')),h('p',{className:'acid-return-hint'},t('return.decodeHint'))),
      h('div',{className:'acid-return-actions'},...['collapse','decode'].map(key=>
        h('button',{key,type:'button',disabled:off,'aria-pressed':take?.key===key,onClick:()=>play(key)},t('return.'+key))))),
    (take||off)&&h('div',{key:take?.id??0,className:'acid-return-film','aria-hidden':true,'data-study':off?'still':take.key},
      ...[0,1,2,3].map(i=>h('span',{key:i,style:{'--part':i,'--origin':`${100*i/3}%`}},
        h('i',null),h('b',null,'8/4#0%?X369+'.slice(i,i+8))))));
}
// @endfork
