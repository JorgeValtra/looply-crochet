/* Looply • US crochet techniques. Each instruction moves the same hook, yarn
   and live loops between two poses. Right-hand coordinates mirror as a unit. */
(function () {
  'use strict';
  const labels = window.lessonNames = {
    slipknot: 'Slip knot', ch: 'Chain', magic: 'Magic ring',
    sc: 'Single crochet', inc: 'Single crochet increase',
    dec: 'Invisible decrease', slst: 'Slip stitch', hdc: 'Half double crochet',
    dc: 'Double crochet', tr: 'Treble crochet', scblo: 'Single crochet in the back loop',
    hdcblo: 'Half double crochet in the back loop', sc2tog: 'Single crochet two together'
  };
  const aliases = {mr:'magic',ring:'magic',magicring:'magic',knot:'slipknot',blo:'scblo',invdec:'dec',slipstitch:'slst'};
  const mix = (a,b,t) => a + t*(b-a);
  const clamp = x => Math.max(0,Math.min(1,x));
  const ease = x => (x=clamp(x),x*x*(3-2*x));
  const group = (x,y,body,extra='') => `<g transform="translate(${x} ${y}) ${extra}">${body}</g>`;
  const fade = (amount,body) => amount<=0 ? '' : `<g opacity="${clamp(amount)}">${body}</g>`;
  const rose=['#9d3555','#db6b87','#ffaac0'], dark=['#852d51','#bd506f','#ed92a6'];
  const mint=['#477875','#7db4ac','#b3d9ce'], pale=['#7ea9a1','#b1d7cf','#d7ede6'], green=['#105b54','#27978a','#82d8c5'];
  function yarn(d,colors=rose,w=10) {
    return `<path d="${d}" stroke="${colors[0]}" stroke-width="${w+2}"/>
      <path d="${d}" stroke="${colors[1]}" stroke-width="${w}"/>
      <path d="${d}" stroke="${colors[2]}" stroke-width="${w*.51}" stroke-dasharray="1.8 6" transform="translate(-.5 -1.1)" opacity=".68"/>`;
  }
  function hook(x,y,uid) {
    return group(x,y,`
      <path d="M 3 -1 C 8 -9 19 -10 30 -8 Q 37 -7 48 -7 L 185 -7 L 185 7 L 50 7 Q 36 7 24 1 C 18 -2 16 2 13 6 C 9 12 -5 10 3 -1Z" fill="url(#${uid}s)" stroke="#716064" stroke-width="1.5"/>
      <path d="M7 .5 Q 14 -5 24 -4 L174 -4" stroke="#fff" opacity=".87" stroke-width="2"/>
      <g transform="translate(28 0)">
      <path d="M144 -7 Q151 -14 163 -14 H368 V14 H163 Q151 14 144 7Z" fill="url(#${uid}h)" stroke="#9e6c49" stroke-width="1.5"/>
      <path d="M165 -9H358 M179 5H253" stroke="#fff4d9" stroke-width="2" opacity=".55"/>
      <rect x="145" y="-10" width="10" height="20" rx="3" fill="url(#${uid}s)" stroke="#80694c" stroke-width="1.3"/></g>`);
  }
  const definitions = uid => `<defs>
    <linearGradient id="${uid}s" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="#aaa2a4"/><stop offset=".27" stop-color="#fffbf7"/><stop offset=".70" stop-color="#bfb5bb"/><stop offset="1" stop-color="#857a82"/>
    </linearGradient>
    <linearGradient id="${uid}h" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="#d59859"/><stop offset=".33" stop-color="#fdd7a4"/><stop offset=".82" stop-color="#ecab70"/><stop offset="1" stop-color="#b97747"/>
    </linearGradient></defs>`;
  function arrow(x,y,r=0) {
    return group(x,y,'<path d="M-5 -28Q4 -19 0 -2 M-6 -10L0 0L8 -8" stroke="#913450" stroke-width="3.2"/>',`rotate(${r})`);
  }
  function v(x,y,color,side='both',size=1,over=0) {
    if (side==='none') return '';
    return group(x,y,
      (side==='front'?'':yarn(`M-31 4 Q0 ${-32-over} 31 -3`,color))+
      (side==='back'?'':yarn(`M-31 4 Q-5 ${27-over} 31 -3`,color)),`scale(${size})`);
  }
  function legs(x,y,color) {
    return group(x,y,
      yarn('M-18 0 Q-27 19 0 42 Q20 16 18 0',color,12)+
      yarn('M-7 2 Q-6 28 20 36 M-18 35 Q8 24 11 1',color,10));
  }
  const fabric=(()=>{
    let row='';
    for(const x of [80,140,200,260,320]) row+=legs(x,144,pale);
    for(const x of [80,140,200,260,320]) row+=v(x,187,pale);
    return row;
  })();
  function post(x,top,base,height,links=1,stretch=false) {
    let body=yarn(`M${base-8} 145 Q${x-25} ${top+height*.6} ${x-13} ${top} M${base+8} 145 Q${x+25} ${top+height*.5} ${x+12} ${top}`,dark);
    if(stretch) body+=yarn(`M140 145 Q137 ${top+18} ${x-9} ${top} M200 145 Q202 ${top+17} ${x+9} ${top}`);
    for(let j=1;j<=links;j++){
      const y=top+height*j/(links+1);
      const cx=mix(x,base,j/(links+1));
      body+=group(cx,y,yarn('M-14 7 Q-1 4 14 -8',rose,9));
    }
    return body+v(x,top,rose,'both',.78);
  }
  const create=(key)=>{
    const steps=[];
    let id=0;
    const loop=(x,y=144)=>({id:id++,x,y});
    let state={x:161,y:65,loops:[loop(260)],target:200,through:[],catch:false,posts:[],focus:'both'};
    function add(type,title,text,values={}) {
      const prev=state;
      state={...state,...values};
      steps.push({type,title,text,prev,state});
    }
    const catchYarn=(text='Sweep the hook under the working yarn. Catch the strand from back to front.')=>
      add('catch','Yarn over',text,{catch:true});
    function insert(x=200,side='both',again=false,second=false) {
      const back=side==='back';
      add('insert',again?'Return to the same opening':second?'Enter the next stitch':back?'Find the back loop':'Insert your hook',
        again?'Go under the same two strands again. Keep the first single crochet in place.':
        second?'Keep both loops on your hook and insert it under the next V.':
        back?'Find the V on top. Slide the hook under the strand farther from you. Leave the near strand free.':
        'Slide the hook under both strands of the next V. For a ring or chain space, insert it into the opening instead.',
        {x:x-61,y:back?119:126,through:[x],target:x,focus:side});
    }
    function lift(x=200) {
      const loops=[loop(x),...state.loops];
      add('lift','Pull up a loop',`Draw the caught yarn back through the opening. You now have ${loops.length} loops on the hook.`,
        {x:x-60,y:77,loops,catch:false,through:[]});
    }
    function finish(count,base=200,top=109,center=base,links=1,desc,spread=false) {
      add('finish',`Pull through ${count===2?'both':'all three'} loops`,desc||'Turn the hook tip down a little and pull the yarn through. One loop stays on your hook.',
        {x:center-48,y:top-46,loops:[loop(center,top)],posts:state.posts.concat([{x:center,base,top,links,spread}]),through:[],catch:false,focus:''});
    }
    if(key==='slipknot'||key==='magic'){
      (key==='magic'?[
        ['Cross the yarn','Leave a 6-inch tail. Make a loose ring with the short tail crossing over the strand leading to the ball. Pinch the crossing.'],
        ['Reach inside the ring','Put the hook through the center. Catch the yarn leading to the ball, keeping the short tail free.'],
        ['Pull up a loop','Bring that strand back through the ring. Hold the crossing so the ring stays open.'],
        ['Secure the loop','Yarn over and pull through once for single crochet. If your pattern starts with chains, use those instead.'],
        ['Work around both strands','Work the first round into the ring, enclosing the tail with each stitch. Six single crochets are shown here.'],
        ['Close the center','Hold the stitches and gently pull the short tail until the hole closes. Follow your pattern for the next round.']
      ]:[
        ['Make a loop','Leave a 6-inch tail. Cross the short end over the yarn leading to the ball to make a loose circle.'],
        ['Catch the working yarn','Put the hook through the circle and catch the strand leading back to the ball. Keep the tail free.'],
        ['Pull a loop through','Draw a small loop of the working yarn through the circle. Keep this new loop on your hook.'],
        ['Snug the knot','Pull the tail to close the circle. Adjust with the working yarn until the loop slides easily along the hook.']
      ]).forEach(([title,text],n)=>add('ring',title,text,{stage:n}));
    } else if(key==='ch') {
      state={...state,x:146,y:76,loops:[loop(200,129)],focus:'',chain:0};
      add('show','Start with one loop','Begin with a slip knot or the loop already on your hook. Hold the yarn gently so it can slide.');
      catchYarn('Pass the hook under the yarn leading to the ball. Rotate the hook to catch the strand.');
      add('finish','Draw through once','Pull the caught strand through the loop. The new V below your hook is one chain. The loop on the hook does not count.',
        {x:146,y:48,loops:[loop(200,96)],chain:1,catch:false});
    } else if(key==='dec') {
      state.focus='front';
      add('insert','Pick up the front loop','Find the closer strand of the next V. Slide the hook under just that strand. Do not yarn over yet.',
        {x:142,y:123,through:[200]});
      add('insert','Pick up the next front loop','Keep the first strand on the hook. Scoop up the near strand of the following V too. Three loops now sit on the hook.',
        {x:81,y:123,through:[200,140],target:140});
      catchYarn('Catch the working yarn while keeping both front strands on the hook.');
      add('lift','Draw through the two front loops','Pull through the two green strands only. Leave two pink loops on the hook.',
        {x:117,y:73,through:[],loops:[loop(156),...state.loops],catch:false,focus:''});
      catchYarn();
      finish(2,170,107,170,1,'Pull through the two remaining loops. Two neighboring stitches now share a single top.',true);
    } else if(key==='sc2tog') {
      insert();catchYarn();lift();
      insert(140,'both',false,true);catchYarn();lift(140);catchYarn();
      finish(3,170,102,170,1,'Draw through all three loops together. This joins two stitches into one single crochet.',true);
    } else if(key==='inc'){
      insert();catchYarn();lift();catchYarn();
      finish(2,200,105,228,1,'Complete the first single crochet. Keep track of the opening you just used.');
      insert(200,'both',true);catchYarn();lift();catchYarn();
      finish(2,200,105,174,1,'Two separate V shapes sit above the same opening. Count two completed stitches.');
    } else {
      const half=key.startsWith('hdc'), tall=key==='dc'||key==='tr',back=key.endsWith('blo');
      state.focus=back?'back':'both';
      if(half||tall) add('wrap','Yarn over','With one loop on the hook, wrap the working yarn over the shaft from back to front.',
        {x:136,loops:[loop(242),...state.loops]});
      if(key==='tr') add('wrap','Yarn over again','Wrap a second time in the same direction. Keep both wraps and the original loop on the hook.',
        {x:106,loops:[loop(219),...state.loops]});
      insert(200,state.focus);catchYarn();
      if(key==='slst'){
        add('finish','Pull straight through','In one motion, draw the yarn through the stitch and the loop on your hook. Keep the join loose enough to work into.',
          {x:155,y:82,loops:[loop(200,131)],posts:[{x:200,top:131,base:200,links:0}],through:[],catch:false,focus:''});
      } else {
        lift();catchYarn();
        if(tall){
          const rounds=key==='tr'?2:1;
          for(let i=1;i<=rounds;i++) {
            const loops=[loop(200,144-i*21),...state.loops.slice(2)];
            add('finish','Pull through two',`Draw the strand through just the two loops nearest the tip. Leave ${loops.length} loops on your hook.`,
              {x:137+i*6,y:74-i*14,loops,catch:false,partial:i,focus:''});
            catchYarn();
          }
        }
        finish(half?3:2,200,key==='tr'?78:tall?88:half?99:107,200,key==='tr'?3:tall?2:1,
          half?'Draw the yarn through all three loops in one motion. Leave one loop on your hook.':
          tall?'Draw through the last pair. The tall post below the hook is one finished stitch.':undefined);
      }
    }
    return steps;
  };
  // Loops have persistent IDs. A pull brings a new loop through the existing
  // ones. Split the back and front portions so the shaft passes between them.
  function arms(x,y,ax,ay,col=rose,w=10) {
    return [
      yarn(`M${ax+6} ${ay} Q${x+17} ${(y+ay)/2} ${x+7} ${y-9} Q${x+2} ${y-15} ${x-2} ${y-10}`,col,w),
      yarn(`M${x+4} ${y-11} C${x-4} ${y-14} ${x-7} ${y-4} ${x-5} ${y+10} Q${x-4} ${(y+ay)/2} ${ax-6} ${ay}`,col,w)
    ];
  }
  function ring(step,t,uid,magic) {
    const n=step.state.stage;
    const q=n? n-1+t : 0;
    const reach=clamp(q), rise=clamp(q-1), fasten=clamp(q-2);
    const close=magic?clamp(q-4):fasten;
    const x=198, rad=mix(46-10*clamp(q-3),magic?7:3,close), y=magic?133-7*clamp(q-3)-18*close:139-close*53;
    const hX=mix(293,130,reach)+23*rise, hY=119-rise*62-(magic?fasten*20:0);
    const tx=x-rad*.48, top=y-rad;
    const pull=magic && n>=4;
    const u=magic?clamp(q-3):0;
    let s='';
    // The tail crosses over a single working strand.
    s+=yarn(`M${tx-7} ${top+1} C${x+rad} ${y-rad*1.7} ${x+rad*1.65} ${y+rad} ${x} ${y+rad} C${x-rad*1.5} ${y+rad} ${x-rad} ${top-2} ${x+rad*.29} ${top+4} Q${x+rad*.4} ${top+10} ${x+rad*.7} ${y-rad*.55}`,mint);
    const tX=x+rad*.7, tY=y-rad*.55;
    const cross=n===0?1-t:0;
    const tail=yarn(`M${tX} ${tY} Q${x-6+70*cross} ${top-5-14*cross} ${tx-11+146*cross} ${top+6-25*cross} S${111-48*close+211*cross} ${123+36*close-73*cross} ${68-47*close+300*cross} ${137+29*close-65*cross}`,green);

    // Form a securing chain around the actual ring, without a foundation row.
    if(magic&&n===3){
      const stages=create('ch');
      stages[0].state.loops[0].y=87;
      stages[2].state.loops[0].y=65;
      const take=t<.4;
      return s+tail+scene(stages[take?1:2],take?t/.4:(t-.4)/.6,uid,'ch','secure');
    }
    const ax=mix(hX+27,200,rise), ay=115-58*rise-(magic?fasten*20:0);
    const [back,front]=arms(ax,ay,x,top,rose);
    s+=fade(ease((reach-.55)/.45),back);
    s+=yarn(`M-5 35 C42 19 114 51 ${mix(tx-7,ax,ease((reach-.55)/.45))} ${mix(top+1,ay-10,ease((reach-.55)/.45))}`);
    s+=fade(1-reach,tail);
    s+=fade(ease(reach*3),group(hX,hY,hook(0,0,uid),`rotate(${-8*(reach-rise)})`));
    s+=fade(ease((reach-.55)/.45),front)+fade(reach,tail);
    if (magic && fasten>0) s+=fade(fasten,group(x,70,yarn('M-9 -9 Q-19 5 0 16 Q20 5 9 -9',rose,9)));
    if (!magic && close>0) s+=fade(close,group(x,top,yarn('M-10 2 Q-10 -8 2 -3 Q11 2 7 9',dark,9)));
    if (q<1.3) s+=fade(1-clamp(q-.3),arrow(tx,top-11));
    if(pull){
      for(let i=0;i<6;i++){
        const rad2=rad+6+8*close;
        const a=(i*Math.PI/3-.09)*180/Math.PI;
        const st=yarn('M-8 8 Q-16 -5 -8 -15 M8 8 Q17 -6 7 -16',dark,9)+v(0,-15,rose,'both',.53);
        s+=fade(1+u*5-i,group(x,y,group(0,-rad2,st),`rotate(${-a})`));
      }
      if(q>4) s+=arrow(62-40*close,118+29*close,67);
    }
    return s;
  }
  // Coordinates describe a right hand. Mirror only the completed scene.
  function scene(step,t,uid,key,context='row') {
    if(step.type==='ring') return ring(step,t,uid,key==='magic');
    const {prev:a,state:b,type}=step;
    const insert=type==='insert', grab=type==='catch', wrap=type==='wrap';
    const finish=type==='finish', lift=type==='lift', pull=finish||lift, chain=key==='ch';
    const ringBase=context==='ring', space=context==='space',foundation=context==='chain';
    const side=b.focus||a.focus||'both';
    const phase=(start,end)=>ease((t-start)/(end-start));
    const pose=s=>{
      if(context==='secure')return s.chain?[153,37,0]:[153,57,0];
      if(s.through.length&&ringBase)return [s.target-78,114,15];
      if(s.through.length) return [s.target-(space?88:71), s.focus==='back'?138:152,-10];
      if(!s.posts.length&&!s.partial&&s.loops.length===1&&!chain) return [201,72,-5];
      return [s.x,s.y+4,-3];
    };
    const [x0,y0,r0]=pose(a),[x1,y1,r1]=pose(b);
    const slot=(s,j)=>s.through.length?s.target+46+60*(s.through.length-1)+j*24:pose(s)[0]+51+j*27;
    const gone=a.loops.filter(l=>!b.loops.includes(l));
    let x=mix(x0,x1,t),y=mix(y0,y1,t),angle=mix(r0,r1,t);
    const down=phase(0,.44),through=phase(.36,1),draw=phase(.04,.68),reset=phase(.67,1);
    if(insert) {
      // Approach from the worked side. First come down to the opening,
      // then move through it toward the yarn held behind the fabric.
      x=mix(mix(x0,b.target+8,down),x1,through);
      y=mix(mix(y0,b.focus==='back'?144:166,down),y1,through);
      angle=mix(mix(r0,-22,down),r1,through);
    }
    if(grab||wrap){
      x-=9*Math.sin(Math.PI*t);
      y+=11*Math.sin(Math.PI*t);
      angle-=(ringBase&&a.through.length?3:9)*Math.sin(Math.PI*t);
    }
    if(pull){
      // Travel beyond the final loop being removed, then return to a
      // neutral grip. A lift only passes through the opening below.
      const last=finish?slot(a,gone.length-1):Math.max(...a.through);
      x=mix(mix(x0,last+12,draw),x1,reset);
      y=mix(mix(y0,y0+(a.through.length?(ringBase?51:9):1),draw),y1,phase(.57,1));
      angle=mix(mix(r0,-5,draw),r1,reset);
    }
    const shaft=px=>y+(px-x)*Math.tan(angle*Math.PI/180);
    const sweepX=pull?mix(x0,(finish?slot(a,gone.length-1):Math.max(...a.through))+12,draw):x;
    const touching=cx=>{
      if(a.through.includes(cx)&&b.through.includes(cx))return 1;
      if(b.through.includes(cx))return through;
      if(a.through.includes(cx))return 1-ease((sweepX-cx+25)/34);
      return 0;
    };
    let base='',over='',back='',front='';
    const pick=touching(200);
    if(context==='secure'){
      if(b.chain)base+=fade(phase(.34,.66),group(198,70,yarn('M-9 -9 Q-19 5 0 16 Q20 5 9 -9',rose,9)));
    } else if(chain) {
      for(let j=0;j<3;j++)base+=group(200,136+28*j,yarn('M-9 -17 Q-19 1 0 15 Q20 2 9 -17',mint,11));
      if(b.chain)base+=fade(phase(.34,.63),group(200,107,yarn('M-9 -11 Q-19 5 0 22 Q20 5 9 -11',rose,11)));
    } else if(ringBase) {
      base+=yarn('M110 164 C105 207 292 207 290 164',mint,10);
      const arc=yarn('M110 164 C119 117 281 117 290 164',mint,10)
        +yarn('M56 184 C92 176 117 136 193 139 Q262 141 285 161',green,9);
      base+=arc; over+=fade(pick,arc);
    } else if(space){
      base+=yarn('M110 180 Q200 210 290 180',pale,10);
      for(const cx of [80,133,267,320])base+=legs(cx,144,pale)+v(cx,144,mint);
      const bridge=group(175,136,v(0,0,green,'both',.84),'rotate(-13)')+
        group(225,131,v(0,0,green,'both',.84),'rotate(13)');
      base+=bridge;over+=fade(pick,bridge);
    } else {
      if(!foundation)base+=fabric;
      for(const cx of [80,140,200,260,320]){
        const contact=touching(cx);
        const selected=b.target===cx||contact>0;
        if(!selected) {base+=v(cx,144,mint);continue;}
        const mode=foundation?'back':side;
        if(mode!=='both')base+=v(cx,144,mint,mode==='front'?'back':'front');
        const target=v(cx,144,green,mode,1,contact*(mode==='front'?53:mode==='back'?15:18));
        base+=target;over+=fade(contact,target);
      }
    }
    if(insert)over+=fade(1-through,arrow(b.target,111));
    if(a.partial&&!a.posts.length||b.partial&&!b.posts.length){
      for(let i=1;i<=Math.max(a.partial||0,b.partial||0);i++){
        const shown=i<=(a.partial||0)?1:phase(.38,.63);
        base+=fade(shown,group(200,144-(i-1)*21,yarn('M-12 -1L14 -19',rose)));
      }
    }
    b.posts.forEach(({x:cx,top,base:from,links,spread},i)=>{
      base+=fade(i<a.posts.length?1:phase(.37,.65),post(cx,top,from,145-top,links,spread));
    });
    // Reuse the steel shaft and handle. The bowl turns up to capture
    // the strand, then turns down to lead it safely through the loops.
    const roll=grab?phase(.04,.77):wrap?Math.sin(Math.PI*t):pull?1-phase(.04,.47):b.catch?1:0;
    const bowl=1-2*roll;
    const tool=hook(0,0,uid).replace(/M 3 -1 C [^"]+Z/,
      `M3 -5 Q10 -13 15 -7 Q18 ${-7+roll*12} 24 ${-7+roll*9} Q32 -7 48 -7 L185 -7 L185 7 L50 7 Q32 7 24 ${-2+roll*9} Q18 ${-5+roll*12} 15 7 Q10 13 3 6 Q-2 0 3 -5Z`)
      .replace('M7 .5 Q 14 -5 24 -4 L174 -4','M31 -4 L174 -4');
    const position=[];
    for(let j=b.loops.length-1;j>=0;j--){
      const l=b.loops[j],i=a.loops.indexOf(l),born=i<0;
      const px=born?x+mix(18,51,pull?reset:phase(.46,1)):
        Math.max(x+36+(born?0:j*24),mix(slot(a,i),slot(b,j),pull?reset:t));
      const py=shaft(px);
      const visible=born?(pull?phase(.48,.73):phase(.29,.76)):1;
      const [p,q]=arms(px,py,l.x,l.y,j===0?rose:dark,10);
      back+=fade(visible,p);front+=fade(visible,q);
      position[j]=[px,py];
    }
    for(let j=0;j<gone.length;j++){
      const l=gone[j],cx=slot(a,j),u=ease((sweepX-cx+17)/28);
      const px=mix(cx,b.loops[0].x,u),py=mix(shaft(cx),b.loops[0].y,u);
      const [p,q]=arms(px,py,l.x,l.y,dark);
      back+=fade(1-u*u,p);
      front+=fade(1-u*u,q);
    }
    const [ax,ay]=position[0];
    const caught=grab?phase(.08,.91):pull?1-phase(.6,.89):0;
    const notch=x+18,neck=shaft(notch)+bowl*5;
    const tx=mix(ax,notch,caught),ty=mix(ay-11,neck,caught);
    back+=yarn(`M-8 34 C49 14 ${tx-55} ${ty-36} ${tx} ${ty}`);
    if(caught>0) {
      const endX=pull?mix(slot(a,0),b.loops[0].x,draw):ax;
      const endY=pull?mix(shaft(slot(a,0))-10,b.loops[0].y,draw):ay-10;
      front+=fade(Math.min(1,caught*3),yarn(`M${tx} ${ty} Q${tx-2} ${ty+25} ${endX} ${endY}`,rose,9));
    }
    return base+back+group(x,y,tool,`rotate(${angle})`)+front+over;
  }
  // Interactive controls
  let sequence=0;
  const icons={
    play:'<path d="M6 4L19 12L6 20Z" fill="currentColor"/>',
    pause:'<path d="M8 5V19 M16 5V19" stroke-width="4"/>',
    prev:'<path d="M15 5L8 12L15 19"/>', next:'<path d="M9 5L16 12L9 19"/>',
    repeat:'<path d="M4 10A8 8 0 1 1 6 18 M4 4V10H10"/>',
    flip:'<path d="M12 3V6 M12 10V14 M12 18V21 M8 5V19H2Z M16 5V19H22Z"/>'
  };
  function icon(k){
    return `<svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]}</svg>`;
  }

  function lessonPlan(key,context){
    const steps=create(key);
    if(key==='magic'){
      const demo=lessonPlan('sc','ring');
      for(const step of demo)step.demo=true;
      demo[0].title='First stitch · Enter the ring';
      demo[4].text='Draw through both pink loops. Mark the V of this first single crochet. The securing chain does not count.';
      steps[4].title='Repeat into the same ring';
      steps[4].text='This example uses six single crochets. Make five more around the ring and tail. Use the count in your own pattern.';
      steps.splice(4,0,...demo);
    }
    for(const step of steps){
      if(step.type!=='insert'||step.demo)continue;
      if(context==='ring'){
        step.title='Insert into the ring';
        step.text='Go through the open center from front to back, under the ring and the green tail. Keep the tail alongside the ring.';
      }else if(context==='chain'){
        step.title='Enter the foundation chain';
        step.text='Find the next chain V. Slide your hook under its top strand, shown in green. Keep the lower strand free.';
      }else if(context==='space'){
        step.title='Work into the space';
        step.text='Pass your hook through the gap under the entire green chain arch. Leave the individual chain stitches intact.';
      }else if(step.title==='Insert your hook'){
        step.text='Find the green V on top of the next stitch. Insert the hook from front to back under both strands.';
      }
    }
    return steps;
  }
  window.mountLesson=function(el,key,leftHanded=false,context='row') {
    const normalized=String(key).toLowerCase().replace(/[^a-z0-9]/g,'');
    key=aliases[normalized]||normalized;
    if(!Object.prototype.hasOwnProperty.call(labels,key)) key='sc';
    const steps=lessonPlan(key,context),uid='lpStitch'+(++sequence);
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let left=!!leftHanded,current=0,playing=!reduced,auto=playing,slow=false,removed=false;
    let frame=0,timeout=0,progress=reduced?1:0;
    el.innerHTML=`<section class="lesson-tool" aria-label="${labels[key]} tutorial">
    <style>
      .lesson-tool {color:#432c31;line-height:1.45;width:100%;max-width:100%;text-align:left}
      .lesson-tool .lt-box{background:#fff6f1;border-radius:19px;overflow:hidden;border:1px solid #f1dedb}
      .lesson-tool .lt-top,.lesson-tool .lt-controls{display:flex;align-items:center;justify-content:space-between;gap:6px}
      .lesson-tool .lt-top{padding:7px 10px 0 16px;font-size:.89rem;font-weight:650;color:#8c3652}
      .lesson-tool button{display:inline-flex;text-align:center;justify-content:center;gap:5px;align-items:center;font:inherit;font-weight:650;border-radius:30px;min-height:42px;padding:7px 11px;background:#fff;border:1px solid #e8d4d6;color:#81314b;cursor:pointer}
      .lesson-tool button:is(:hover,:focus-visible):enabled{background:#fff1f3}
      .lesson-tool button:focus-visible{outline:3px solid #216d6b;outline-offset:1px}
      .lesson-tool button:disabled{opacity:.38;cursor:default}
      .lesson-tool button.lt-hand{font-size:.88rem;background:transparent;border-color:transparent;min-height:39px;padding:6px 8px}
      .lesson-tool .lt-image{display:block;width:100%;max-height:240px}
      .lesson-tool .lt-track{display:flex;gap:4px;height:4px;margin:0 16px 12px}
      .lesson-tool .lt-track i{background:#ecdcd9;flex:1;border-radius:9px}
      .lesson-tool .lt-track .lt-seen{background:#d894a6}
      .lesson-tool .lt-track .lt-current{background:#a33957}
      .lesson-tool .lt-copy{margin:14px 0;min-height:6.7em;font-size:1rem}
      .lesson-tool .lt-copy strong{font-weight:700;font-size:1.08rem;display:block;margin-bottom:4px}
      .lesson-tool .lt-copy span{color:#674d51;display:block}
      .lesson-tool .lt-controls{font-size:.91rem;flex-wrap:wrap}
      .lesson-tool .lt-controls button{min-width:0;flex:1 1 auto}
      .lesson-tool .lt-controls button.lt-main{background:#a63f5e;color:white;border-color:transparent}
      .lesson-tool .lt-controls button.lt-main:is(:hover,:focus-visible){background:#8f314e}
      .lesson-tool .lt-controls svg{flex:none}
      .lesson-tool .lt-hint{font-size:.81rem;font-weight:600;color:#336862;text-align:center;padding:2px 4px 0}
      .lesson-tool .lt-tools{display:flex;gap:9px;align-items:center;padding:6px 11px 9px}
      .lesson-tool .lt-tools button{padding:3px 7px;min-width:43px;min-height:38px;font-size:.85rem;font-weight:700}
      .lesson-tool .lt-tools button[aria-pressed="true"]{background:#e0f0e9;color:#245e59;border-color:#9ccdc3}
      .lesson-tool .lt-tools input.lt-range{flex:1 1 auto;width:0;min-width:35px;padding:0;margin:0;height:36px;accent-color:#a63f5e;cursor:pointer;background:transparent;border:none;box-shadow:none}
      .lesson-tool .lt-external{color:#396760;text-decoration:underline;text-underline-offset:3px;font-size:.88rem;font-weight:600;margin:14px auto 4px;display:block;width:fit-content}
      .lesson-tool .lt-external[hidden]{display:none}
      @media(max-width:420px){.lesson-tool .lt-controls button{padding:8px 6px;font-size:.86rem;gap:3px}.lesson-tool .lt-copy{min-height:8em}.lesson-tool .lt-top{padding-left:11px}.lesson-tool .lt-hint{font-size:.76rem}}
    </style>
    <div class="lt-box">
      <div class="lt-top"><span class="lt-number"></span><button type="button" class="lt-hand"></button></div>
      <svg class="lt-image" viewBox="0 0 400 210" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${labels[key]} animated diagram">
        ${definitions(uid)}<g class="lt-scene"></g>
      </svg>
      <div class="lt-hint"></div>
      <div class="lt-tools">
        <button class="lt-repeat" type="button" title="Replay this step" aria-label="Replay this step">${icon('repeat')}</button>
        <input type="range" class="lt-range" min="0" max="1000" step="1" value="0" aria-label="Move through this step">
        <button class="lt-speed" type="button" title="Switch between normal speed and half speed"></button>
      </div>
      <div class="lt-track" aria-hidden="true">${'<i></i>'.repeat(steps.length)}</div>
    </div>
    <div class="lt-copy" aria-atomic="true"><strong></strong><span></span></div>
    <div class="lt-controls">
      <button type="button" class="lt-prev" aria-label="Previous step">${icon('prev')} Back</button>
      <button type="button" class="lt-main"></button>
      <button type="button" class="lt-next" aria-label="Next step">Next ${icon('next')}</button>
    </div><a class="lt-external" target="_blank" rel="noreferrer noopener" hidden></a></section>`;
    const get=className=>el.querySelector('.lesson-tool .lt-'+className);
    const graphic=get('scene'),copy=get('copy'),prev=get('prev'),next=get('next'),play=get('main'),hand=get('hand');

    const range=get('range'),rate=get('speed'),repeat=get('repeat'),external=get('external');
    const done=()=>current===steps.length-1&&progress===1;
    function mirror(){
      graphic.setAttribute('transform',left?'translate(400 0) scale(-1 1)':'translate(0 0)');
      hand.innerHTML=icon('flip')+(left?'Left hand':'Right hand');
      hand.setAttribute('aria-label',`Using ${left?'left':'right'} hand. Switch to ${left?'right':'left'} hand`);
      const info={slipknot:14,ch:16,magic:23,sc:17,inc:26,dec:63,slst:18,hdc:21,dc:22,tr:156,scblo:30,hdcblo:30,sc2tog:27}[key];
      const tutorial=window.GUIDES?.[left&&info<60?info+176:info];
      external.hidden=!tutorial;
      if(tutorial){
        external.href=tutorial[2];
        external.textContent=(key==='hdcblo'?'Back loops':key==='sc2tog'?'Decreases':'See the tutorial')+' at '+tutorial[1]+' ↗';
      }
      const hold=key==='magic'||key==='slipknot'||key==='ch'||context==='ring';
      get('hint').textContent=hold?(left?'Hook in left hand · Yarn in right':'Hook in right hand · Yarn in left'):
        (left?'Hook on left · Work left to right →':'← Work right to left · Hook on right');
    }
    function control(){
      copy.setAttribute('aria-live',playing?'off':'polite');
      play.innerHTML=playing?icon('pause')+'Pause':done()?icon('repeat')+'Replay':icon('play')+'Play';
      prev.disabled=current===0;
      next.disabled=current===steps.length-1;
      rate.textContent=slow?'0.5×':'1×';
      rate.setAttribute('aria-pressed',String(slow));
      rate.setAttribute('aria-label',slow?'Return to normal speed':'Play at half speed');
    }
    function cancel(){
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
    }
    function label(){
      const step=steps[current];
      get('number').textContent=`Step ${current+1} of ${steps.length}`;
      get('track').querySelectorAll('i').forEach((dot,j)=>dot.className=j===current?'lt-current':j<current?'lt-seen':'');
      copy.querySelector('strong').textContent=step.title;
      copy.querySelector('span').textContent=step.text;
      mirror();control();
    }
    function draw(){
      const step=steps[current];
      graphic.innerHTML=scene(step,ease(progress),uid,step.demo?'sc':key,step.demo?'ring':context);
      range.value=Math.round(progress*1000);
      range.setAttribute('aria-valuetext',Math.round(progress*100)+'% of '+step.title);
    }
    function settle(){
      if(!auto||done()){playing=false;control();return}
      timeout=setTimeout(()=>{
        if(!playing||removed||el.isConnected===false)return;
        current++;progress=0;label();run();
      },Math.max(2300,steps[current].text.length*28)*(slow?1.35:1));
    }
    function run(){
      cancel();
      const started=performance.now(),from=progress,duration=slow?3800:1900;
      let last=started;
      function tick(now){
        if(removed||!playing)return;
        if(now-last>=30){
          progress=Math.min(1,from+Math.max(0,now-started)/duration);
          draw();last=now;
        }
        if(progress<1)frame=requestAnimationFrame(tick);
        else settle();
      }
      draw();control();
      if(playing)frame=requestAnimationFrame(tick);
    }
    function syncHand(e){
      left=e.detail;mirror();
      if(el.dataset?.key)el.dataset.key=el.dataset.key.replace(/(true|false)$/,String(left));
    }
    hand.onclick=()=>{
      left=!left;mirror();
      if(typeof state!=='undefined'&&typeof save==='function'){
        state.left=left;save();
      }
      if(typeof window.dispatchEvent==='function')window.dispatchEvent(new CustomEvent('looply-hand',{detail:left}));
    };
    window.addEventListener?.('looply-hand',syncHand);
    function seek(delta,animate=!reduced){
      current=Math.min(steps.length-1,Math.max(0,current+delta));
      playing=animate;auto=false;progress=animate?0:1;
      label();run();
    }
    prev.onclick=()=>seek(-1);
    next.onclick=()=>seek(1);
    repeat.onclick=()=>seek(0,true);
    rate.onclick=()=>{slow=!slow;control();if(playing&&progress<1)run()};
    range.oninput=()=>{
      cancel();playing=auto=false;
      progress=clamp(Number(range.value)/1000);draw();control();
    };
    play.onclick=()=>{
      if(playing){cancel();playing=auto=false;control();return;}
      if(done()){current=0;progress=0}
      else if(progress===1){current++;progress=0}
      auto=playing=true;label();run();
    };
    label();run();
    return ()=>{
      removed=true;cancel();
      window.removeEventListener?.('looply-hand',syncHand);
      hand.onclick=prev.onclick=next.onclick=play.onclick=repeat.onclick=rate.onclick=range.oninput=null;
    };
  };
})();
