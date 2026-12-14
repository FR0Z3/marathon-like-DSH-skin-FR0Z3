// @fork dpsk-identity — edit bilingual copy here; the card, film, hero and OPS share it.
const DPSK = {
  name:'DeepSeek', short:'DpSk', handler:'ECHO',
  slogan:{zh:'向深处，再问一次。',en:'Go deeper. Ask again.'},
  subtitle:{zh:'链路已建立。回声将为你标记来路。',en:'Link established. Echo will mark your way back.'},
  line:{zh:'你只管下潜。来时的路，我替你记着。',en:'Keep diving. I’ll remember the way back.'},
  ops:{attention:'INPUT',working:'SEEKING',done:'FOUND',quiet:'ON WATCH'},
  lock:'CONNECTED',
  // Same source as SkinSymbol. The 96-unit eye is a hole, not a second fill.
  view:'0 0 96 96', logo:Array.from(SYMBOL.matchAll(/<path d="([^"]+)"/g),m=>m[1]).join(' '),
  mode:'night',
  palette:{accent:'#78E4FF',signal:'#8DABFF',surface:'#070F22',text:'#EDF5FF'},
  // @fork dpsk-activity
  paper:{accent:'#304FCD',signal:'#3855D9',surface:'#F2F6FF',text:'#0B1A39',
    // The drawer is already accent blue. Reserve yellow for the top-tier SYS alert.
    activityColors:['#CDBDFF','#78E4FF','#7AF7B7','#FFF36B']},
  // @endfork
  ramp:['#94B4EA','#5FCFFF','#78E4FF','#5979FF','#B7BFFF','#87D7E2','#3C66E8','#A9D9FF','#649CF5','#C2E6F4']
};
function dpskCanvas(value){return ['paper','night','adaptive'].includes(value)?value:'night';}
function dpskModePicker(t,value,update){
  return h('div',{className:'acid-dpsk-mode'},h('b',null,`${DPSK.short} · ${t('canvas')}`),
    csSegmented(['paper','night','adaptive'].map(id=>[id,t(id)]),value,dpskCanvas=>update({dpskCanvas}),t('canvas')));
}
// @endfork
