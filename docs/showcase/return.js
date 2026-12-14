(() => {
  const stage=document.querySelector('.return-stage');
  const options=[...document.querySelectorAll('nav button[data-concept]')];
  const replay=document.getElementById('replay');
  const status=document.querySelector('[role=status]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let selected=options.find(button=>button.dataset.concept===location.hash.slice(1))??options.find(button=>button.dataset.concept==='decode');
  let take=0,timer;
  function play(button){
    clearTimeout(timer);
    selected=button;
    const key=button.dataset.concept;
    for(const item of options)item.setAttribute('aria-pressed',String(item===button));
    for(const card of document.querySelectorAll('[data-study]'))card.toggleAttribute('data-current',card.dataset.study===key);
    while(stage.children.length>1)stage.lastElementChild.remove();
    replay.disabled=reduced.matches;
    if(reduced.matches){status.textContent='系统已减少动态效果，仅显示 HOME 终帧。';return;}
    const frame=new Image();frame.alt='';frame.className=key;
    const animated=key==='collapse'||key==='decode';
    // A new image + a distinct fragment replays a finite WebP even on a local file URL.
    frame.onload=()=>{
      if(!frame.isConnected)return;
      status.textContent=button.textContent+'　/　播放中';
      const duration=key==='decode'?1800:1360;
      timer=setTimeout(()=>{status.textContent=button.textContent+'　/　'+(duration/1000).toFixed(2)+' s　/　已结束';},duration);
    };
    frame.onerror=()=>{if(frame.isConnected)status.textContent='加载失败，请保留同目录的 WebP 试片。';};
    frame.src=`return-${animated?key:'link'}.webp#${++take}`;
    stage.append(frame);
    if(key==='quiet')stage.append(Object.assign(document.createElement('i'),{className:'scan-line'}));
  }
  for(const button of options)button.addEventListener('click',()=>play(button));
  replay.addEventListener('click',()=>play(selected));
  reduced.addEventListener('change',()=>play(selected));
  play(selected);
})();
