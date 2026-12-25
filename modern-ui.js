window.BennySaysView=(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const text=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value};
  const icons={
    'Play Game':'M7 4L20 12 7 20Z',
    'Continue':'M7 4L20 12 7 20Z',
    'Settings':'M3 6H12M17 6H21M3 18H7M12 18H21M17 6a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M12 18a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0',
    'Exit Game':'M10 3H4V21H10M10 12H21M16 7L21 12 16 17',
    'Main Menu':'M3 10L12 3 21 10V21H15V14H9V21H3Z',
    'Back':'M20 12H4M11 5L4 12 11 19'
  };
  function addIcon(button,label) {
    if(!icons[label])return;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    const line=document.createElementNS(svg.namespaceURI,'path');
    line.setAttribute('d',icons[label]);
    svg.append(line);button.append(svg);
  }
  let lastKey='',lastPhase='',lastFocus=-1,buttons=[],pads=[];
  NarbeScanManager.subscribe(()=>{ lastKey=''; });
  const menuTitle={
    main:'Benny Says',difficulty:'Choose a level',settings:'Settings',pause:'Paused',gameover:'Game over'
  };
  const descriptions={
    main:'Watch the lights. Play the pattern back.',
    difficulty:'Each round adds one more sound.',
    settings:'Choose how to see, hear and follow the pattern.'
  };
  function buildMenu() {
    const title=$('menu-title');
    title.textContent=menuTitle[phase];
    if(phase===Phase.MAIN)title.innerHTML='Benny <em>Says</em>';
    const description=descriptions[phase]||(phase===Phase.PAUSE
      ?'Round '+round+' · '+playerProgress+' of '+sequence.length+' chosen'
      :'You completed '+Math.max(0,round-1)+(round===2?' round.':' rounds.'));
    text('menu-description',description);
    $('menu-preview').hidden=phase!==Phase.MAIN;
    const host=$('menu-choices');
    host.replaceChildren();buttons=[];
    const items=({main:MAIN_MENU_ITEMS,difficulty:DIFFICULTY_ITEMS,settings:settingsItems,pause:PAUSE_ITEMS})[phase]||[];
    const order=phase===Phase.SETTINGS?settingOrder:items.map((_,i)=>i);
    for(const i of order) {
      const label=items[i].split(': ')[0];
      const button=document.createElement('button');
      button.className='choice';
      button.dataset.choiceIndex=i;
      button.dataset.phase=phase;
      button.classList.toggle('primary',['Play Game','Continue'].includes(label));
      button.classList.toggle('back',label==='Back');
      addIcon(button,label);
      const heading=document.createElement('span');
      heading.className='choice-label';heading.textContent=label;
      button.append(heading);
      if(phase===Phase.DIFFICULTY && i<3) {
        const sub=document.createElement('span');
        sub.className='choice-description';sub.textContent=(i+2)+' colours';
        const shapes=document.createElement('span');
        shapes.className='samples';shapes.setAttribute('aria-hidden','true');
        ['★','●','▲','◆'].slice(0,i+2).forEach((shape,index)=>{
          const sample=document.createElement('span');
          sample.textContent=shape;
          sample.style.color=['#ffad60','#6fd4ff','#74f8a9','#d2a8ff'][index];
          shapes.append(sample);
        });
        button.prepend(shapes);button.append(sub);
      } else if(phase===Phase.SETTINGS && i!==4) {
        const value=document.createElement('span');value.className='choice-value';button.append(value);
      }
      buttons[i]=button;host.append(button);
    }
  }
  function focus(button,i,index) {
    const active=i===index;
    button.classList.toggle('scan-current',active);
    button.classList.toggle('scan-paused',active&&!!window.classicChoice?.paused(i));
    if(active && lastFocus!==index)button.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function render() {
    const menu=Object.hasOwn(menuTitle,phase),completing=performance.now()<roundCompleteUntil;
    const selected=({main:mainHighlight,difficulty:diffHighlight,settings:settingsHighlight,pause:pauseHighlight,player:highlightIndex})[phase]??-1;
    const auto=NarbeScanManager.getSettings().autoScan;
    const key=[phase,selected,round,playerProgress,colorCount,flashingIndex,completing,settingsItems.join('|'),auto,still(),window.classicChoice?.paused(selected)].join(':');
    if(lastKey===key)return menu;
    lastKey=key;
    document.body.dataset.screen=phase;
    document.body.classList.toggle('contrast',prefs.contrast);
    document.body.classList.toggle('still',still());
    $('menu-ui').hidden=!menu;$('play-hud').hidden=menu;
    $('pads').hidden=phase!==Phase.PLAYER;
    const {scan,select}=window.NarbeSwitchInput.hints();
    text('control-hint',(auto?'':scan+' to move · ')+select+' to choose · Tap to select');
    if(lastPhase!==phase) {
      lastFocus=-1;
      if(menu) {buildMenu();$('menu-ui').scrollTop=0}
      lastPhase=phase;
    }
    if(menu) {
      buttons.forEach((button,i)=>{
        const value=button.querySelector('.choice-value');
        if(value)value.textContent=settingsItems[i].split(': ')[1];
        button.setAttribute('aria-label',[...button.querySelectorAll('.choice-label,.choice-description,.choice-value')].map(x=>x.textContent).join(', '));
        focus(button,i,selected);
      });
    } else {
      text('level-label',DIFFICULTY_ITEMS[colorCount-2]+' · '+colorCount+' colours');
      text('round-label','Round '+round);
      const title=completing?'Round complete!':phase===Phase.SHOWING?'Listen':'Your turn';
      const detail=completing?'Well done!':phase===Phase.SHOWING?(flashingIndex>=0?NAMES[flashingIndex]+' '+SHAPES[flashingIndex]:'Follow the colours'):playerProgress+' of '+sequence.length+' chosen';
      text('turn-title',title);text('turn-detail',detail);
      text('game-status',title+'. '+detail);
      if(pads.length!==colorCount) {
        $('pads').replaceChildren();
        pads=NAMES.slice(0,colorCount).map((name,i)=>{
          const pad=document.createElement('button');
          pad.setAttribute('aria-label',name+' '+SHAPES[i]);
          pad.dataset.choiceIndex=i;pad.dataset.phase=Phase.PLAYER;
          $('pads').append(pad);return pad;
        });
      }
      $('pause').disabled=phase!==Phase.PLAYER;
      $('pause').dataset.choiceIndex=colorCount;
      $('pause').dataset.phase=Phase.PLAYER;
      focus($('pause'),colorCount,selected);
    }
    lastFocus=selected;
    return menu;
  }
  const host=$('wrap');
  host.addEventListener('pointerdown',()=>{void unlockAudio()});
  host.addEventListener('click',e=>{
    const button=e.target.closest('[data-choice-index]');
    if(!button || phase!==button.dataset.phase)return;
    void unlockAudio();
    classicChoice.activate(Number(button.dataset.choiceIndex),phase);
  });
  host.addEventListener('focusin',e=>{
    const button=e.target.closest('[data-choice-index]');
    if(button && button.dataset.phase===phase)window.classicChoice?.align(Number(button.dataset.choiceIndex),phase);
  });
  function placePads() {
    tileBounds.forEach(({x,y,w,h},i)=>{
      Object.assign(pads[i].style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    });
  }
  return {render,placePads,getElement:(screen,i)=>screen!==phase?null:phase===Phase.PLAYER?(i===colorCount?$('pause'):pads[i]):buttons[i]};
})();
