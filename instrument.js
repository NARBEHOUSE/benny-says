// Benny's colour sampler. Project the raised key edges into each fixed touch
// rectangle. The z movement, lighting and face labels never move the hit area.
(() => {
  'use strict';
  const keys=[
    ['#ffbf60','#ff882e','#ac3811','#6e230e'],
    ['#83e6ff','#31baff','#155eb9','#143d79'],
    ['#b4ff8e','#47df8c','#128566','#125447'],
    ['#f1bfff','#bd8bff','#7644c4','#432b87']
  ];
  function layout(w,h) {
    const edge=Math.max(16,Math.min(40,w*.027));
    const gap=Math.max(16,Math.min(30,Math.min(w,h)*.038));
    const top=w<=600?100:104, bottom=52;
    const columns=colorCount===4?2:w<h?1:colorCount;
    const rows=Math.ceil(colorCount/columns);
    const width=(w-2*edge-(columns-1)*gap)/columns;
    const height=(h-top-bottom-(rows-1)*gap)/rows;
    return Array.from({length:colorCount},(_,i)=>({
      x:edge+i%columns*(width+gap),y:top+Math.floor(i/columns)*(height+gap),
      w:Math.max(1,width),h:Math.max(1,height)
    }));
  }
  function shade(y,h,...colours) {
    const fill=ctx.createLinearGradient(0,y,0,y+h);
    colours.forEach((c,i)=>fill.addColorStop(i/(colours.length-1),c));
    return fill;
  }
  function box(q,r,fill,stroke,width=1) {
    ctx.beginPath();ctx.roundRect(q.x,q.y,q.w,q.h,Math.max(0,r));
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
  }
  function inset(q,d) {return {x:q.x+d,y:q.y+d,w:Math.max(1,q.w-2*d),h:Math.max(1,q.h-2*d)}}
  function disk(x,y,r,fill) {
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
  }
  function shape(i,x,y,r,fill) {
    if(i===1)return disk(x,y,r*.88,fill);
    ctx.beginPath();
    const n=[10,0,3,4][i];
    for(let j=0;j<n;j++) {
      const a=j/n*Math.PI*2,d=(i===0 && j%2) ? .49*r : r;
      const u=x+d*Math.sin(a),v=y-d*Math.cos(a)+(i===2?r*.18:0);
      if(!j)ctx.moveTo(u,v);else ctx.lineTo(u,v);
    }
    ctx.closePath();ctx.lineJoin='round';ctx.lineWidth=r*.10;
    ctx.strokeStyle=ctx.fillStyle=fill;ctx.stroke();ctx.fill();
  }
  function legend(i,q,raised) {
    const ink='#12132d', side=Math.min(q.w,q.h);
    const stacked=q.w<q.h*1.76;
    let size=Math.min(86,side*(stacked ? .235 : .27),q.w*.22);
    size=Math.max(17,size);
    ctx.font='bold '+size+'px "Atkinson Hyperlegible", Arial, sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    const width=Math.min(q.w*.8,ctx.measureText(NAMES[i]).width);
    const radius=Math.min(95,side*(stacked ? .231 : .194));
    let x=q.x+q.w/2, y=q.y+q.h/2;
    const sx=stacked?x:x-width/2-size*.24;
    const sy=stacked?y-size*.81:y;
    if(stacked)y+=radius*.92;
    else x+=radius+size*.24;
    if(raised) {
      shape(i,sx,sy+side*.021,radius,'#ffffffa0');
      shape(i,sx,sy-side*.017,radius,'#00002952');
    }
    shape(i,sx,sy,radius,ink);
    if(raised) {
      ctx.fillStyle='#ffffff7a';
      ctx.fillText(NAMES[i],x,y+2,q.w*.82);
    }
    ctx.fillStyle=ink;ctx.fillText(NAMES[i],x,y,q.w*.82);
  }
  function key(i,q,w,h,now) {
    const [light,base,side,deep]=keys[i],size=Math.min(q.w,q.h);
    const r=Math.min(46,size*.16), cue=i===flashingIndex;
    const focus=phase===Phase.PLAYER && highlightIndex===i;
    const raised=!prefs.contrast;
    let face=q;
    if(raised) {
      const depth=Math.min(24,size*.103);
      const press=cue && !still() ? .68 : 0;
      // A shallow perspective frustum, with fixed projections of each
      // horizontal section to produce the curved, bevelled side walls.
      const baseKey=inset(q,5);
      const project=z=>{
        const lift=depth*z, k=1+lift/(h*1.6);
        return {
          x:w/2+(baseKey.x-w/2)*k, y:baseKey.y+depth-lift,
          w:baseKey.w*k,h:Math.max(4,baseKey.h-depth)
        };
      };
      box(inset(q,-4),r+4,'#050821','#8274a4',2);
      box(baseKey,r,deep);
      const layers=Math.ceil(depth*(1-press));
      for(let j=0;j<=layers;j++){
        const plane=project(j/depth);
        box(plane,r,j<3?deep:j===4?base:side);
      }
      face=project(1-press);
      const shine=cue&&!still();
      box(face,r,shade(face.y,face.h,shine?'white':light,shine?'#fffde6':base,shine?light:base),'#ffffffba',2);
      box(inset(face,5),r-4,null,'#ffffff55',2);
      box(inset(face,9),r-7,null,'#1110301f',2);
      const rad=Math.min(5,size*.016);
      for(const edge of [0,1]) {
        const x=face.x+(edge?face.w-1:1)+(edge?-1:1)*Math.min(size*.14,42);
        const y=face.y+Math.min(size*.14,41);
        disk(x,y,rad*1.4,'#15143149');disk(x,y,rad,edge||cue?'#ffffe8':'#221840');
      }
      const strips=Math.floor(Math.min(12,face.w*.024));
      const gap=Math.min(12,size*.05);
      for(let k=0;k<strips;k++){
        box({x:face.x+face.w*.5+(k-strips*.5)*gap,y:face.y+face.h-Math.min(size*.10,28),w:gap*.67,h:gap*.32},2,cue?'#fff':'#100d3438');
      }
    }else{
      box(q,r,prefs.contrast?light:base,prefs.contrast?'white':null,3);
    }
    legend(i,face,raised);
    // The white inset always indicates playback. A separate yellow ring
    // marks the switch choice, even with colour or motion cues turned down.
    if(cue) {
      const stripe=Math.min(size*.064,16);
      box(inset(face,stripe*.85),r*.75,null,'#131431',stripe+5);
      box(inset(face,stripe*.85),r*.75,null,'#fff',stripe);
    }
    if(focus) {
      ctx.save();
      box(inset(q,-3),r+3,null,'#121223',11);
      if(window.classicChoice?.paused(i)){ctx.lineCap='round';ctx.setLineDash([1,15])}
      box(inset(q,-3),r+3,null,'#ffe553',7);
      ctx.restore();
    }
  }
  function casing(w,h) {
    ctx.fillStyle=shade(0,h,'#343055','#242242','#17142e');ctx.fillRect(0,0,w,h);
    const deck={x:7,y:86,w:w-14,h:h-123};
    box(deck,24,'#0e0e25','#5d587f',2);
    for(const x of [19,w-19])for(const y of [100,h-50]){
      disk(x,y,4,'#79748c');ctx.fillStyle='#0d0f20';ctx.fillRect(x-3,y-1,6,2);
    }
  }
  let previous='',width=0,height=0,scale=0;
  function frame() {
    const now=performance.now();
    if(now>=flashUntil)flashingIndex=-1;
    const menu=window.BennySaysView.render();
    if(menu){previous='';requestAnimationFrame(frame);return}
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.max(1,Math.min(2,devicePixelRatio||1));
    if(w!==width||h!==height||scale!==dpr) {
      width=w;height=h;scale=dpr;canvas.width=w*dpr;canvas.height=h*dpr;
      ctx.setTransform(scale,0,0,scale,0,0);previous='';
    }
    const keyId=[phase,highlightIndex,flashingIndex,colorCount,prefs.contrast,still(),window.classicChoice?.paused(highlightIndex)].join(':');
    if(previous!==keyId) {
      previous=keyId;
      tileBounds=layout(w,h);
      window.BennySaysView.placePads();
      if(!prefs.contrast)casing(w,h);
      else {ctx.fillStyle=prefs.contrast?'black':'#121329';ctx.fillRect(0,0,w,h)}
      tileBounds.forEach((q,i)=>key(i,q,w,h,now));
    }
    requestAnimationFrame(frame);
  }
  document.fonts.ready.then(()=>{previous=''});
  requestAnimationFrame(frame);
})();
