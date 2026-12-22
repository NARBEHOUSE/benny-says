// Keep Hub speech, parking and one-switch braking on the shared choice adapter.
(() => {
  'use strict';
  const status=document.createElement('div');
  status.id='classic-scan-status';
  status.hidden=true;
  document.getElementById('wrap').prepend(status);
  let heldSpace=false, heldEnter=false, braking=false, cancelled=false, reverse=false;
  let holdTimer, reverseTimer, downContext='', lastAuto=NarbeScanManager.getSettings().autoScan;
  const contextKey=()=>phase===Phase.PLAYER?phase+':'+round:phase;
  const views=window.BennySaysView;
  function choices() {
    switch(phase) {
      case Phase.MAIN:return MAIN_MENU_ITEMS;
      case Phase.DIFFICULTY:return DIFFICULTY_ITEMS;
      case Phase.SETTINGS:return settingsItems;
      case Phase.PAUSE:return PAUSE_ITEMS;
      case Phase.PLAYER:return [...NAMES.slice(0,colorCount),'Pause'];
      default:return null;
    }
  }
  function action({index}) {
    switch(phase) {
      case Phase.MAIN:
        if(index===0){beep(0,60,.5);showMenu(Phase.DIFFICULTY,'Select difficulty')}
        else if(index===1)showMenu(Phase.SETTINGS,'Settings');
        else exitApp();
        break;
      case Phase.DIFFICULTY:
        if(index===3)showMenu(Phase.MAIN,'Main menu');
        else {colorCount=index+2;startNewGame();speak('Round 1')}
        break;
      case Phase.SETTINGS:handleSettingsAction(index);break;
      case Phase.PLAYER:
        if(index===colorCount)showMenu(Phase.PAUSE,'Paused');
        else handlePlayerPick(index);
        break;
      case Phase.PAUSE:
        if(index===0){highlightIndex=-1;phase=Phase.PLAYER;sync();speak('Your turn')}
        else if(index===1)showMenu(Phase.SETTINGS,'Settings');
        else if(index===2)showMenu(Phase.MAIN,'Main menu');
        else exitApp();
        break;
    }
  }
  const adapter=NarbeChoiceScanAdapter.create({
    holdThreshold:BACK_HOLD_THRESHOLD,stateHost:document.body,
    speak:text=>NarbeVoiceManager.speak(text),
    onSelect:action,
    onHighlight(item,state) {
      const i=item?.index??-1;
      if(phase===Phase.MAIN)mainHighlight=i;
      else if(phase===Phase.DIFFICULTY)diffHighlight=i;
      else if(phase===Phase.SETTINGS)settingsHighlight=i;
      else if(phase===Phase.PAUSE)pauseHighlight=i;
      else if(phase===Phase.PLAYER)highlightIndex=i;
      status.hidden=!state.parked;
      views.render();
    }
  });
  function sync() {
    views.render();
    const items=choices();
    if(!items) {
      adapter.sync(null);
      status.hidden=true;
      stopReverse();
      return;
    }
    const order=phase===Phase.SETTINGS?settingOrder:items.map((_,i)=>i);
    adapter.setInputHeld(heldEnter||heldSpace&&!braking);
    adapter.sync({
      key:contextKey(),statusHost:status,
      items:order.map(index=>({id:phase+':'+index,label:items[index],index,element:views.getElement(phase,index)}))
    });
  }
  function stopReverse() {
    clearTimeout(holdTimer);clearInterval(reverseTimer);reverse=false;
  }
  function cancel() {
    stopReverse();
    heldSpace=heldEnter=braking=cancelled=false;
    adapter.cancelInput();
  }
  function moveBack() {
    if(heldSpace && downContext===contextKey() && adapter.active)adapter.step(-1);
  }
  const valid=e=>['Space','Enter','NumpadEnter'].includes(e.code);
  window.addEventListener('keydown',e=>{
    if(!valid(e))return;
    e.preventDefault();
    if(e.repeat||!adapter.active)return;
    void unlockAudio();
    sync();
    downContext=contextKey();
    if(e.code==='Space'){
      heldSpace=true;
      braking=!!adapter.brakePress();
      if(!braking) {
        stopReverse();
        holdTimer=setTimeout(()=>{
          if(!heldSpace)return;
          reverse=true;
          moveBack();
          reverseTimer=setInterval(moveBack,NarbeScanManager.getScanInterval());
        },BACK_HOLD_THRESHOLD);
      }
    }else heldEnter=true;
    adapter.setInputHeld(heldEnter||heldSpace&&!braking);
  });
  window.addEventListener('keyup',e=>{
    if(!valid(e))return;
    e.preventDefault();
    if(e.code==='Space') {
      if(!heldSpace)return;
      heldSpace=false;
      if(braking)adapter.brakeRelease();
      else if(!reverse && !cancelled && adapter.active && downContext===contextKey())adapter.step(1);
      braking=cancelled=false;
      stopReverse();
    } else {
      if(!heldEnter)return;
      heldEnter=false;
      if(adapter.active && downContext===contextKey())adapter.select();
    }
    sync();
  });
  NarbeScanManager.subscribe(next=>{
    if(next.autoScan!==lastAuto&&heldSpace&&!braking){cancelled=true;stopReverse()}
    lastAuto=next.autoScan;
    updateSettingsItems();sync();
  });
  window.addEventListener('blur',cancel);
  document.addEventListener('narbe-input-cancelled',cancel);
  window.classicChoice={
    getState:()=>adapter.getState(),getItems:()=>adapter.active?adapter.context?.items||[]:[],sync,
    paused:index=>adapter.active&&adapter.getState().braked&&adapter.getState().id===phase+':'+index,
    announce:text=>adapter.announce(text),
    align(index,screen){if(screen===phase&&adapter.active)adapter.align(phase+':'+index)},
    activate(index,screen) {
      if(screen!==phase||!adapter.active||!Number.isInteger(index)||index<0||index>=choices().length)return;
      adapter.align(phase+':'+index);adapter.select();sync();
    }
  };
  sync();
})();
