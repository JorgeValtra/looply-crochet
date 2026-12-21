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
  const create=(key)=>{
    const steps=[];
    let id=0;
    const loop=(x,y=144,kind='start')=>({id:id++,x,y,kind});
    let state={x:161,y:65,loops:[loop(260)],target:200,through:[],catch:false,posts:[],focus:'both'};
    function add(type,title,text,values={}) {
      const prev=state;
      state={...state,...values};
      steps.push({type,title,text,prev,state});
    }
    const catchYarn=(text='Sweep the hook under the working yarn so the strand comes over the hook from back to front. Seat it in the groove.')=>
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
      const loops=[loop(x,144,'pickup'),...state.loops];
      add('lift','Pull up a loop',`Draw the caught yarn back through the opening. You now have ${loops.length} loops on the hook.`,
        {x:x-60,y:77,loops,catch:false,through:[]});
    }
    function finish(count,base=200,top=109,center=base,links=1,desc,spread=false) {
      add('finish',`Pull through ${count===2?'both':'all three'} loops`,desc||'Turn the hook tip down a little and pull the yarn through. One loop stays on your hook.',
        {x:center-48,y:top-46,loops:[loop(center,top,'done')],posts:state.posts.concat([{x:center,base,top,links,spread}]),through:[],catch:false,focus:''});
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
        {x:146,y:48,loops:[loop(200,96,'done')],chain:1,catch:false});
    } else if(key==='dec') {
      state.focus='front';
      add('insert','Pick up the front loop','Find the closer strand of the next V. Slide the hook under just that strand. Do not yarn over yet.',
        {x:142,y:123,through:[200]});
      add('insert','Pick up the next front loop','Keep the first green strand on the hook. Scoop up the next near strand. Two green strands and one pink loop are now on your hook.',
        {x:81,y:123,through:[200,140],target:140});
      catchYarn('Catch the working yarn while keeping both front strands on the hook.');
      add('lift','Draw through the two front loops','Pull through the two green strands only. Leave two pink loops on the hook.',
        {x:117,y:73,through:[],loops:[loop(156,144,'pickup'),...state.loops],catch:false,focus:''});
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
        {x:136,loops:[loop(242,0,'wrap'),...state.loops]});
      if(key==='tr') add('wrap','Yarn over again','Wrap a second time in the same direction. Keep both wraps and the original loop on the hook.',
        {x:106,loops:[loop(219,0,'wrap'),...state.loops]});
      insert(200,state.focus);catchYarn();
      if(key==='slst'){
        add('finish','Pull straight through','In one motion, draw the yarn through the stitch and the loop on your hook. Keep the join loose enough to work into.',
          {x:155,y:82,loops:[loop(200,131,'done')],posts:[{x:200,top:131,base:200,links:0}],through:[],catch:false,focus:''});
      } else {
        lift();catchYarn();
        if(tall){
          const rounds=key==='tr'?2:1;
          for(let i=1;i<=rounds;i++) {
            const loops=[loop(200,144-i*21,'partial'),...state.loops.slice(2)];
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
  // A continuous strand runs from the ball to the short end. The colours
  // distinguish the working section, the adjustable circle and its free end.
  function ring(step,t,uid,magic) {
    const n=step.state.stage;
    const span=(lo,hi)=>ease((t-lo)/(hi-lo));
    const band=(name,s)=>'<g data-yarn="'+name+'">'+s+'</g>';
    const tool=(x,y,angle=0)=>band('hook',group(x,y,hook(0,0,uid),'rotate('+angle+')'));
    const cord=(name,d,color=rose,w=9)=>band(name,yarn(d,color,w));
    const feed=(x,y)=>cord('feed',`M-10 34 C47 16 ${x-62} ${y-21} ${x} ${y}`);
    // The summary looks down at the round after the magnified first sc.
    // Only the adjustable core shrinks. All six V tops remain on the outside.
    if(magic && n>=4){
      const close=n===5?t:0,r=mix(37,4,close),cx=198,cy=127;
      const top=r+29,base=cy-top,hy=base-33,hx=cx-53;
      const radius=r+10;
      const endX=mix(86,22,close),endY=mix(112,141,close);
      const circle=R=>`M0 ${-R} A${R} ${R} 0 1 1 0 ${R} A${R} ${R} 0 1 1 0 ${-R}`;
      let behind='',front='';
      const crown=top*Math.sqrt(3)/2;
      const focus=n===4?Math.min(5,Math.floor(6*t)):5;
      for(let i=0;i<6;i++){
        const rotate='rotate('+((i+1)*60)+')';
        const root=-r+Math.min(7,r);
        const w=mix(9,3.5,close);
        const shade=i===focus?dark:rose;
        const back=cord('under-core',`M-10 ${-top} Q-20 ${root-4} ${-w} ${root} Q0 ${root+3} ${w} ${root} Q20 ${root-4} 10 ${-top}`,dark,8);
        const wrap=cord('over-core',`M${-w} ${root} Q-19 ${-r-8} -9 ${-top} M${w} ${root} Q17 ${-r-10} 10 ${-top}`,shade,8);
        const cap=cord('stitch-top',`M${-top/2} ${-crown} Q0 ${-top-21} ${top/2} ${-crown} Q0 ${-top+7} ${-top/2} ${-crown}`,shade,8);
        behind+=group(0,0,back,rotate);
        front+=group(0,0,wrap+cap,rotate);
      }
      const core=cord('core',circle(r),mint,8);
      const tail=cord('tail',circle(radius)+` Q-67 ${-radius} ${endX-cx} ${endY-cy}`,green,8);
      const round=group(cx,cy,behind+core+tail+front);
      const rear=cord('live-back',`M${cx-5} ${base} Q${cx-13} ${hy-12} ${cx} ${hy-12}`);
      const near=cord('live-front',`M${cx} ${hy-12} Q${cx+13} ${hy-12} ${cx+5} ${base}`);
      return round+feed(cx-5,base)+rear+tool(hx,hy)+near+
        (n===5?arrow(endX+9,endY-17,70):'');
    }
    const cross=n===0?t:1;
    const reach=n===1?t:n>1?1:0;
    const pull=n===2?t:n>2?1:0;
    const tighten=!magic&&n===3?t:0;
    const scale=mix(1,.12,tighten);
    const center=mix(194,198,tighten),cy=mix(137,78,tighten);
    // A right shoulder, upper arc and left shoulder share explicit end
    // points. Keep the shoulder in front of the working strand at the X.
    const pt=(x,y)=>[center+(x-194)*scale,cy+(y-137)*scale];
    const point=(x,y)=>pt(x,y).join(' ');
    const entry=point(209,92), shoulder=point(249,110);
    const rim=cord('rim',`M${entry} C${point(201,111)} ${point(139,87)} ${point(131,132)}`,mint);
    const base=cord('circle',`M${point(131,132)} C${point(116,212)} ${point(259,215)} ${point(257,138)} Q${point(257,122)} ${shoulder}`,mint);
    const endX=mix(353,63,cross)-38*tighten,endY=mix(83,138,cross)+31*tighten;
    const bend=mix(318,159,cross)-11*tighten;
    const tail=cord('tail',`M${shoulder} C${point(215+75*(1-cross),61)} ${bend} ${mix(32,50,cross)-29*Math.sin(cross*Math.PI)} ${endX} ${endY}`,green);
    const pinch=n===0&&t>.76?arrow(178,63):'';
    const seat=pt(186,99);
    const oldX=198;
    // Stage 3 of a magic ring makes one securing chain. Keep the old
    // loop visible while the new bight passes through it and onto the shaft.
    if(magic&&n===3){
      const catchYarn=span(0,.31),pass=span(.31,.74),settle=span(.74,1);
      const hx=145-12*catchYarn+83*pass-71*settle,hy=49+5*catchYarn-8*pass-7*settle;
      const down=span(.58,.83);
      const bridgeY=hy-12+down*(64-hy+12);
      const leadX=mix(seat[0],oldX-8,catchYarn);
      const leadY=mix(seat[1],bridgeY+3,catchYarn);
      const nearTipX=mix(leadX,hx+19,catchYarn);
      const tipX=mix(nearTipX,oldX,settle),tipY=mix(mix(leadY,hy+5,catchYarn),hy-12,settle);
      const footX=mix(tipX,188,settle),footY=mix(tipY,68,settle);
      const strand=feed(footX,footY);
      const hookLeg=cord('live-back',`M${footX} ${footY} Q${mix(tipX,183,settle)} ${tipY} ${tipX} ${tipY}`);
      const hooked=cord('live-front',`M${tipX} ${tipY} Q${mix(tipX+5,212,settle)} ${tipY+6} ${mix(leadX,206,settle)} ${leadY}`);
      const oldBack=cord('old-back',`M${leadX} ${leadY} Q${oldX-14} ${bridgeY} ${oldX} ${bridgeY}`,dark);
      const oldFront=cord('old-front',`M${oldX} ${bridgeY} Q${oldX+14} ${bridgeY} ${entry}`,rose);
      // Trace the strand all the way from the moving bight back into the first loop.
      const oldBase=cord('chain-base',`M${mix(leadX,206,settle)} ${leadY} Q${seat[0]+17*catchYarn} ${seat[1]} ${seat.join(' ')} Q${mix(seat[0],176,catchYarn)} ${mix(seat[1],bridgeY+9,catchYarn)} ${leadX} ${leadY}`,dark);
      return base+rim+tail+strand+hookLeg+oldBase+oldBack+tool(hx,hy)+hooked+oldFront;
    }
    const approach=ease(reach/.47),inside=ease((reach-.47)/.53);
    const emerge=ease(pull/.47),raise=ease((pull-.47)/.53);
    const hx=412-208*approach-86*inside+69*emerge-42*raise;
    const hy=117+20*approach-81*inside+80*emerge-87*raise;
    const angle=-6*approach+30*inside-24*emerge;
    const rad=angle*Math.PI/180;
    const notchX=hx+19*Math.cos(rad)-5*Math.sin(rad);
    const notchY=hy+19*Math.sin(rad)+5*Math.cos(rad);
    const bendX=mix(notchX,oldX,raise),bendY=mix(notchY,hy-12,raise);
    // Put the head through the empty center. The upper rim is in front
    // only while the tip is actually on the far side of the circle.
    const behind=inside>.08 && emerge<.93;
    const shaft=tool(hx,hy,angle);
    const body=base+(behind?'':rim);
    const top=behind?rim+tail:'';
    const [ax,ay]=seat;
    const lock=n===3?arrow(endX+7,endY-30,65):pinch;
    if(n<2){
      const grip=ease((inside-.74)/.26);
      const x=mix(133,notchX,grip),y=mix(68,notchY,grip);
      const work=feed(x,y);
      const leg=cord('caught',`M${x} ${y} Q216 79 ${entry}`);
      return body+work+shaft+leg+(behind?top:tail)+lock;
    }
    // Two faces of the same bight ride opposite sides of the shaft.
    // The leg in front stays connected to the ring throughout the lift.
    const drag=ease(emerge*.94+raise*.06);
    const anchorX=mix(bendX,ax,drag),anchorY=mix(bendY,ay,drag);
    const work=feed(anchorX,anchorY);
    const rear=cord('live-back',`M${anchorX} ${anchorY} Q${bendX-14*raise} ${bendY} ${bendX} ${bendY}`);
    const near=cord('live-front',`M${bendX} ${bendY} Q${mix(216,bendX+14,drag)} ${mix(79,bendY,drag)} ${entry}`);
    const snug=ease((tighten-.65)/.35);
    const knot=snug>0?cord('collar',`M${point(198,189)} Q${point(198-snug*42,189-snug*88)} ${point(198+snug*38,189-snug*64)}`,mint,8):'';
    return body+work+(behind?'':tail)+rear+shaft+near+top+knot+lock;
  }

  // Side view. The hook travels left from the worked side. Screen y increases
  // toward the near edge of a stitch. A wrap has no attachment to the fabric.
  const point=(x,y)=>[x,y], lerpPt=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
  const pt=a=>`${a[0]} ${a[1]}`;
  function shaftTool(p,roll,uid){
    // Roll the lip around the long axis. Keep a solid neck between tip and shaft.
    const h=5-10*roll;
    const head=`M1 0 Q3 -8 10 -9 Q15 -9 16 ${-5+h} Q19 ${-4+h} 27 ${-4+h*.54}
      Q36 -7 49 -7 H216 V7 H49 Q35 7 27 ${4+h*.54} Q18 ${4+h} 16 ${5+h}
      C13 13 0 10 1 0Z`;
    const image=`<path d="${head}" fill="url(#${uid}s)" stroke="#75646a" stroke-width="1.5"/>
      <path d="M4 -2 Q8 -7 12 -6 M34 -3.5 H198" stroke="#fff" stroke-width="2.1" opacity=".85"/>
      <path d="M194 -7 Q200 -14 213 -14 H405 V14 H213 Q201 14 194 7Z" fill="url(#${uid}h)" stroke="#9e6c49" stroke-width="1.5"/>
      <path d="M215 -9H390 M224 5H353" stroke="#fff4d9" stroke-width="2" opacity=".55"/>
      <rect x="194" y="-10" width="10" height="20" rx="3" fill="url(#${uid}s)" stroke="#80694c" stroke-width="1.3"/>`;
    return group(p[0],p[1],image,`rotate(${p[2]})`);
  }
  // Geometry shared by the last frame of a move and the first frame of the next.

  function foundationSite(opts){
    if(opts.chain)return [200,124];
    if(opts.ring)return [258,opts.key==='slst'?138:114];
    if(opts.space)return [268,111];
    if(opts.key==='slst')return [260,129];
    const level=opts.tall?(opts.key==='tr'?81:91):opts.key.startsWith('hdc')?100:109;
    return [260,level];
  }
  // Give the incoming loop an actual root. A starting chain is kept separate
  // from the raised loop being demonstrated, even when the two cross.
  function priorYarn(opts,step,m){
    const [x,y]=foundationSite(opts),a=step.prev,b=step.state;
    const quiet=['#a05b6a','#e59eaa','#ffdbdf'];
    if(opts.chain)return '';
    if(opts.key==='slst')return yarn(`M${x+14} ${y+8} Q${x-12} ${y-10} ${x-6} ${y+10} Q${x} ${y+19} ${x+13} ${y+5}`,quiet,8);
    const atStart=opts.ring||opts.foundation||opts.space;
    let art=atStart?yarn(`M${x-6} ${y} Q${x-16} ${y+15} ${x} 146 Q${x+17} ${y+15} ${x+6} ${y} Q${x} ${y-6} ${x-6} ${y}`,quiet,8):
      yarn(`M${x-8} 152 Q${x-23} ${y+28} ${x-11} ${y} M${x+8} 152 Q${x+20} ${y+18} ${x+12} ${y}`,quiet,9)+
      yarn(`M${x-14} ${y+26} Q${x} ${y+22} ${x+13} ${y+11}`,quiet,8)+v(x,y,quiet,'both',.75);
    for(let i=0;i<b.posts.length;i++){
      const dest=b.posts[i],old=b.posts[i-1];
      const origin=old?[old.x-13,old.top]:[x-(atStart?3:14),y];
      const amount=a.posts[i]?1:ease((m.travel-.5)/.5);
      const tail=lerpPt(origin,[dest.x+11,dest.top+1],amount);
      if(amount)art+=yarn(`M${pt(origin)} Q${mix(origin[0],tail[0],.5)} ${mix(origin[1],tail[1],.5)+6} ${pt(tail)}`,dark,8);
    }
    return art;
  }
  function stitchPose(s,opts){
    if(s.through.length){
      const x=s.target;
      if(opts.ring||opts.space)return [x-79,107,14];
      if(s.focus==='front')return [x-61,146,0];
      if(s.focus==='back'||opts.foundation)return [x-65,106,10];
      return [x-67,111,14];
    }
    if(opts.chain)return [146,s.chain?48:80,-4];
    if(s.loops[0].kind==='start')return [195,69,-4];
    if(s.loops[0].kind==='wrap')return [195-(s.loops.length-1)*31,69,-4];
    if(s.loops[0].kind==='pickup'){
      const left=s.target===140;
      return [left?(opts.key==='dec'?104:88):140,opts.tall?60:73,-4];
    }
    return [s.loops[0].x-52,Math.max(34,s.loops[0].y-50),-3];
  }
  function stitchMotion(step,t,opts){
    const {prev:a,state:b,type}=step;
    const start=stitchPose(a,opts),end=stitchPose(b,opts);
    const insert=type==='insert',pull=type==='lift'||type==='finish';
    const phase=(u,v)=>ease((t-u)/(v-u));
    const seat=(s,i)=>s.through.length?Math.max(...s.through)+43+i*25:
      stitchPose(s,opts)[0]+52+i*31;
    const gone=a.loops.filter(l=>!b.loops.includes(l));
    const last=pull?(gone.length?seat(a,gone.length-1):Math.max(...a.through)):0;
    let p=lerpPt(start,end,t),travel=0;
    const lift=phase(.52,.83),settle=phase(.69,1);
    if(insert){
      const isBack=b.focus==='back'||opts.foundation;
      const held=a.through.length>0;
      const enter=[b.target+(held?3:7),isBack?143:opts.ring||opts.space?172:168,held?-13:-18];
      p=lerpPt(lerpPt(start,enter,phase(0,.39)),end,phase(.36,1));
    }else if(type==='catch'||type==='wrap'){
      const sw=Math.sin(Math.PI*t);
      // Rock into the strand, then turn the groove back toward the viewer.
      p[0]-=(a.through.length?6:12)*sw;
      p[1]+=sw*(a.through.length?5:14);
      p[2]-=sw*(a.through.length?3:10);
    }else if(pull){
      travel=phase(.03,.70);
      const peak=last+11;
      const exit=a.through.length?(a.focus==='back'||opts.foundation?143:169):start[1]+3;
      const height=a.through.length?phase(.10,.64):travel;
      p=[mix(mix(start[0],peak,travel),end[0],settle),
         mix(mix(start[1],exit,height),end[1],lift),
         mix(mix(start[2],a.through.length?-12:-3,height),end[2],lift)];
    }
    const sweep=pull?mix(start[0],last+11,travel):p[0];
    const shaft=x=>p[1]+(x-p[0])*Math.tan(p[2]*Math.PI/180);
    const roll=type==='catch'?phase(.04,.8):type==='wrap'?Math.sin(Math.PI*t):pull?1-phase(.02,.34):0;
    const seats=[];
    for(const l of a.loops){
      const old=a.loops.indexOf(l),j=b.loops.indexOf(l),cx=seat(a,old);
      if(j<0){
        // The notch, head and then lip pass through each loop in that order.
        const off=ease((sweep-cx+9)/20);
        seats.push({l,x:cx,y:shaft(cx),off,old});
      }else{
        const u=pull?settle:t;
        const spacing=40+mix(old,j,u)*27;
        const x=Math.max(p[0]+spacing,mix(cx,seat(b,j),u));
        seats.push({l,x,y:shaft(x),old,off:0});
      }
    }
    // There is always a single path from the working yarn to the last stitch.
    // A new winding sits in the groove until it can slide onto the wider shaft.
    if(type==='catch'||type==='wrap'||pull){
      const wound=type==='catch'||type==='wrap'?phase(.07,.73):1;
      const slide=type==='wrap'?phase(.52,1):pull?settle:0;
      const x=p[0]+mix(20,52,slide);
      const l=b.catch?{kind:'hook',id:-1}:b.loops[0];
      seats.unshift({l,x,y:shaft(x),off:0,wound,slide,lead:true,old:-1});
    }
    return {sample:u=>stitchMotion(step,u,opts),p,shaft,roll,seats,sweep,settle,phase,travel,insert,pull,seat,startX:start[0],startY:start[1],startSlope:Math.tan(start[2]*Math.PI/180)};
  }
  // Two anchored curves form a stitch V. Raise the captured bar only over
  // the part of the hook inside it. No translucent overlays swap depth.
  function stitchGround(step,m,opts){
    const {prev:a,state:b}=step;
    const {p,shaft,insert,sweep,phase,pull}=m;
    let under='',cover='',ridge='',hint='';
    const contacts=[];
    const gather=opts.key==='dec'?(step.type==='lift'?phase(.55,.96):a.loops.some(l=>l.kind==='pickup'||l.kind==='done')?1:0):0;
    const side=opts.foundation?'back':opts.side;
    const contact=x=>{
      const inA=a.through.includes(x),inB=b.through.includes(x);
      if(inA&&inB)return 1;
      if(inB)return phase(.4,.85);
      if(inA)return 1-ease((sweep-x+18)/30);
      return 0;
    };
    const covers=x=>(a.through.includes(x)||b.through.includes(x))&&
      (a.through.includes(x)&&b.through.includes(x)||insert&&phase(.36,1)>0&&p[0]<x+6||pull&&sweep<x+10);
    if(opts.chain){
      for(let j=0;j<3;j++)under+=group(200,136+28*j,yarn('M-10 -16 Q-18 -1 0 15 Q21 0 10 -16',mint,10));
    }else if(opts.ring||opts.space){
      let arch='';
      if(opts.ring){
        under+=yarn('M107 166 C109 208 288 208 293 165',mint);
        arch=yarn('M107 166 C112 110 280 110 293 165',mint)+yarn('M51 184 C97 177 120 134 193 137 Q263 138 291 166',green,9);
      }else{
        under+=yarn('M91 177 Q197 211 313 177',pale);
        for(const cx of [80,132,268,320])under+=legs(cx,144,pale)+v(cx,144,mint);
        arch=group(174,134,v(0,0,green,'both',.87),'rotate(-17)')+group(226,130,v(0,0,green,'both',.87),'rotate(17)');
      }
      if(covers(200)){cover+=arch;contacts.push([200,opts.ring?'ring':'space'])}
      else under+=arch;
    }else{
      if(!opts.foundation)under+=fabric;
      for(const x of [80,140,200,260,320]){
        const c=contact(x);
        const marked=x===b.target||a.through.includes(x)||b.through.includes(x)||opts.key==='dec'&&gather>0&&x===200;
        for(const which of ['back','front']){
          const near=which==='front',selected=side==='both'||side===which;
          const peak=near?157:(side==='front'?121:128);
          const held=shaft(x)+(side==='both'?(near?3:-13):side==='front'?-13:-7);
          const pinch=near&&[140,200].includes(x)?gather:0;
          const crest=mix(mix(peak,Math.min(peak,held),selected?c:0),138,pinch);
          const adjust=c*5*(near?1:-1)*(selected?1:0);
          const vx=mix(x+adjust,x<170?161:179,pinch);
          const saddle=near&&side==='front'?c*(1-pinch):0;
          const halfWidth=15-6*saddle;
          const path=`M${x-30} 146 C${x-19} ${143+18*saddle} ${vx-halfWidth} ${crest} ${vx} ${crest} S${x+20} ${145+16*saddle} ${x+30} 146`;
          const arc=yarn(path,marked&&selected?green:mint,9);
          if(selected&&covers(x)){cover+=arc;contacts.push([x,which])}
          else if(near&&(marked&&!selected||pinch))ridge+=arc;
          else under+=arc;
        }
      }
    }
    if(insert)hint+=fade((1-phase(.05,.52)),arrow(b.target,side==='front'?134:106));
    under+=priorYarn(opts,step,m);
    return {under,cover,ridge,hint,contacts};
  }

  // A completed stitch has a top V and one or more distinct insertion points.
  // Keep the two bases of a traditional decrease separate. The invisible
  // decrease instead has one stem around a pair of gathered near strands.
  function stitchBody(step,m,opts){
    const {prev:a,state:b}=step;
    let body='',edge='';
    const progress=step.type==='finish'?ease((m.travel-.43)/.57):0;
    const gathered=opts.key==='dec';
    if(opts.chain){
      if(b.chain&&progress){
        const h=31*progress;
        body+=yarn(`M191 127 Q${180+6*progress} ${126-h/2} 200 ${127-h} Q${222-6*progress} ${126-h/2} 209 127`,dark,9);
      }
      return {body,edge,gathered};
    }
    if(opts.key==='slst'){
      if(progress>0){
        const [start,level]=foundationSite(opts);
        const x=mix(start,200,progress);
        body+=yarn(`M${start} ${level} Q${x+16} ${level-18*progress} ${x} 133 Q${x+18} 148 ${start} ${level+6}`,dark,9);
      }
      return {body,edge,gathered};
    }
    function column(cx,top,feet,count,cap,scale=1){
      if(scale<=0)return '';
      const base=opts.side==='back'||opts.foundation?142:opts.ring||opts.space?146:opts.key==='dec'?139:153;
      top=mix(base,top,scale);
      let image='';
      for(const foot of feet){
        const tip=mix(foot,cx,scale);
        const width=feet.length===2?7:12;
        image+=yarn(`M${foot-7} ${base} Q${mix(foot,tip,.55)-16} ${mix(top,base,.5)} ${tip-width} ${top}
          Q${tip} ${top-7} ${tip+width} ${top} Q${mix(foot,tip,.55)+16} ${mix(top,base,.53)} ${foot+7} ${base}`,dark,9);
      }
      for(let j=0;j<count;j++){
        const y=mix(base,top,(j+.57)/(count+.25));
        const mid=mix(feet.reduce((v,n)=>v+n,0)/feet.length,cx,(j+1)/(count+1));
        image+=yarn(`M${mid-13} ${y+6*scale} Q${mid+2} ${y+5*scale} ${mid+14} ${y-7*scale}`,rose,9);
      }
      if(cap)image+=v(cx,top,rose,'both',.76*scale);
      return image;
    }
    if(b.partial&&!b.posts.length&&progress===1){
      body+=column(200,b.loops[0].y,[200],b.partial,false);
    }else if(!a.posts.length&&a.partial&&progress<1){
      body+=column(200,mix(144-21*a.partial,b.loops[0].y,progress),[200],a.partial,false);
    }else if(b.partial&&!a.partial&&!b.posts.length&&progress){
      body+=column(200,b.loops[0].y,[200],b.partial,false,progress);
    }
    for(let j=0;j<b.posts.length;j++){
      const p=b.posts[j],u=j<a.posts.length?1:progress;
      const feet=opts.key==='sc2tog'?[140,200]:opts.key==='dec'?[170]:opts.key==='inc'?[j?192:208]:[p.base];
      body+=column(p.x,p.top,feet,p.links,true,u);
    }
    return {body,edge,gathered};
  }
  // Follow the working strand from the ball to the last stitch. Each winding
  // climbs behind the hook, turns over the top and crosses down the front.
  // The short diagonal between two wraps goes underneath the shaft.
  function winding(step,m,opts){
    const {prev:a,state:b,type}=step;
    const {seats,shaft,travel,phase,pull}=m;
    const isFinish=type==='finish',catching=type==='catch'||type==='wrap';
    let far='',near='',leading='';
    const released=[];
    const original=foundationSite(opts);
    const work=point(-12,37);
    const feed=(from,to,ball=false)=>ball?
      `M${pt(from)} C50 19 ${to[0]-64} ${to[1]-30} ${pt(to)}`:
      `M${pt(from)} C${from[0]+4} ${from[1]+7} ${to[0]-8} ${to[1]+6} ${pt(to)}`;
    function gate(s){
      const l=s.l;
      if(l.kind==='start'||l.kind==='wrap'||l.kind==='hook')return null;
      if(l.kind==='pickup'){
        const y=opts.side==='back'||opts.foundation?141:opts.key==='dec'?140:opts.ring||opts.space?147:154;
        return [opts.key==='dec'?170:opts.key==='inc'?(a.posts.length?192:208):l.x,y];
      }
      return [l.x,l.y];
    }
    const previous=seats.filter(s=>!s.lead);
    const firstOff=previous[0]?.off||0;
    const finishBase=gate(previous[0])||original;
    const landing=gate(seats[0]);
    const held=[];
    for(const seat of seats){
      const {l,x,y,off,lead}=seat;
      let route=gate(seat);
      const old=seat.old;
      const hidden=isFinish&&!lead&&!b.loops.includes(l);
      const onLip=lead?1-seat.slide:0;
      const roll=onLip*m.roll;
      const u=lead&&catching?seat.wound:1;
      const wave=onLip*(1-2*roll);
      const apex=[x-4,y-12+wave*6+onLip*6];
      const low=[x+6,y+12+wave*3-onLip*4];
      const inlet=[x-9,y+10-onLip*4];
      // After the head has passed, the old crown slips down around the
      // new bight. It is never removed before the lip clears its center.
      if(hidden&&off){
        released.push(old);
        if(off===1)continue;
      }
      if(lead&&pull){
        const k=type==='lift'?phase(.47,.80):firstOff;
        // As the first loop clears the head, its two legs tighten into the
        // emerging post. Transfer the throat to it before the next release.
        if(type==='finish'&&route){
          const foot=opts.key==='slst'?[200,144]:finishBase;
          const top=lerpPt(foot,route,ease((travel-.43)/.57));
          route=k?lerpPt(low,top,k):null;
        }else route=k&&route?lerpPt(low,route,k):null;
      }
      if(lead&&catching&&u===0)continue;
      held.push({l,x,y,apex,low,inlet,route,off,hidden,lead,u,onLip,old});
    }
    let from=work,ball=true;
    for(let j=0;j<held.length;j++){
      const s=held[j],{u,lead,onLip,route,x,y,hidden,off}=s;
      const lit=j===0||s.l.kind==='wrap'||catching&&j===1&&held[0]?.u<.45;
      const color=lit?rose:dark;
      let inlet=s.inlet,low=s.low,apex=s.apex;
      if(lead&&catching&&u<1){
        const next=held[j+1];
        const into=next.route?[next.route[0]-7,next.route[1]]:next.inlet;
        // Start on the existing feed rather than spawning a second strand.
        const before=into;
        inlet=lerpPt(before,inlet,u);apex=lerpPt(before,apex,u);low=lerpPt(before,low,u);
      }
      if(hidden&&off){
        const end=landing||original;
        const settle=[end[0]+s.old*5,end[1]+5];
        low=lerpPt(low,settle,off);
        inlet=lerpPt(inlet,settle,off);
        apex=lerpPt(apex,settle,off);
      }
      const bury=route;
      const spread=lead&&pull?(type==='lift'?phase(.47,.8):firstOff):1;
      if(bury){
        const entry=[route[0]-7*spread,route[1]];
        far+=yarn(feed(from,entry,ball),color,9);
        far+=yarn(`M${pt(entry)} Q${inlet[0]-5} ${mix(inlet[1],entry[1],.48)} ${pt(inlet)}`,color,9);
      }else far+=yarn(feed(from,inlet,ball),color,9);
      const extent=u*(1-off);
      far+=yarn(`M${pt(inlet)} Q${apex[0]-10*extent} ${apex[1]} ${pt(apex)}`,color,9);
      let d=`M${pt(apex)} C${apex[0]+11*extent} ${apex[1]-extent} ${low[0]-3*extent} ${low[1]-9*extent} ${pt(low)}`;
      if(bury){
        const out=[route[0]+7*spread,route[1]];
        d+=` Q${low[0]+6} ${mix(low[1],out[1],.5)} ${pt(out)}`;
        from=out;
      }else from=low;
      if(j===held.length-1&&!bury){
        d+=` Q${low[0]+5} ${mix(low[1],original[1],.5)} ${pt(original)}`;
      }
      if(lead&&onLip>.4)leading+=yarn(d,color,9);
      else near=yarn(d,color,9)+near;
      ball=false;
    }
    return {far,near,leading,released};
  }
  function motionOptions(key,context){
    return {key,ring:context==='ring',space:context==='space',foundation:context==='chain',
      chain:key==='ch',tall:key==='dc'||key==='tr',side:key.endsWith('blo')?'back':key==='dec'?'front':'both'};
  }
  function scene(step,t,uid,key,context='row'){
    if(step.type==='ring')return ring(step,t,uid,key==='magic');
    const opts=motionOptions(key,context);
    const motion=stitchMotion(step,t,opts);
    const ground=stitchGround(step,motion,opts);
    const stitch=stitchBody(step,motion,opts);
    const yarnPath=winding(step,motion,opts);
    const hookImage=shaftTool(motion.p,motion.roll,uid);
    const layer=(key,content)=>content?`<g data-layer="${key}">${content}</g>`:'';
    return layer('base',ground.under)+layer('far',yarnPath.far)+layer('stitch',stitch.body)+
      layer('steel',hookImage)+layer('caught',yarnPath.leading)+layer('over',ground.cover)+
      layer('front',yarnPath.near)+layer('ridge',ground.ridge+stitch.edge)+ground.hint;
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
      if(context==='open-ring'){
        steps[2].text='Bring the loop through and keep the ring open. Continue with the starting chains in your pattern. Do not add an extra chain.';
        return steps.slice(0,3);
      }
      if(context==='secure-ring'){
        steps[3].text='Yarn over and draw through once. This securing chain does not count. Leave the ring open for your first stitch.';
        return steps.slice(0,4);
      }
      const demo=lessonPlan('sc','ring');
      for(const step of demo)step.demo=true;
      demo[0].title='Close-up · Enter the ring';
      demo[4].text='Draw through both pink loops. Mark the V of this first single crochet. The securing chain does not count.';
      steps[4].title='Top view · Six stitches';
      steps[4].text='Make five more single crochets around both strands for six in total. The view from above shows where to count each V.';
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
    let frame=0,timeout=0,progress=reduced?1:0,changingShot=false;
    el.innerHTML=`<section class="lesson-tool" aria-label="${labels[key]} tutorial">
    <style>
      .lesson-tool {color:#432c31;line-height:1.45;width:100%;max-width:100%;text-align:left}
      .lesson-tool .lt-box{background:#fff6f1;border-radius:19px;overflow:hidden;border:1px solid #f1dedb}
      .lesson-tool .lt-titlebar,.lesson-tool .lt-controls{display:flex;align-items:center;justify-content:space-between;gap:6px}
      .lesson-tool .lt-titlebar{padding:7px 10px 0 16px;font-size:.89rem;font-weight:650;color:#8c3652}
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
      @media(max-width:420px){.lesson-tool .lt-controls button{padding:8px 6px;font-size:.86rem;gap:3px}.lesson-tool .lt-copy{min-height:8em}.lesson-tool .lt-titlebar{padding-left:11px}.lesson-tool .lt-hint{font-size:.76rem}}
      .lesson-tool [hidden]{display:none!important}
      .lesson-tool .lt-mode{display:flex;align-items:center;background:#f4dfde;border-radius:30px;padding:3px}
      .lesson-tool .lt-mode button{border:none;background:transparent;padding:4px 11px;min-height:30px;font-size:.84rem}
      .lesson-tool .lt-mode button[aria-pressed=true]{background:#963b56;color:white}
      .lesson-tool .lt-view{position:relative}
      .lesson-tool .lt-canvas{width:100%;display:block;height:clamp(205px,32dvh,320px);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
      .lesson-tool .lt-canvas.lt-grab{cursor:grabbing}
      .lesson-tool .lt-flat .lt-canvas{cursor:default;touch-action:auto;pointer-events:none}
      .lesson-tool .lt-canvas:focus-visible{outline:2px solid #216d6b;outline-offset:-3px}
      .lesson-tool .lt-follow{position:absolute;top:8px;left:9px;min-height:34px;padding:4px 10px;background:#fffffff2;font-size:.79rem;box-shadow:0 2px 5px #52243a0b}
      .lesson-tool button.lt-follow[aria-pressed=true]:enabled{background:#215f59;color:white;border-color:#215f59}
      .lesson-tool .lt-zoom{position:absolute;top:8px;right:9px;display:grid;gap:5px}
      .lesson-tool .lt-zoom button{background:#fffffff5;min-height:34px;width:34px;line-height:1;font-size:1.26rem;padding:0;box-shadow:0 2px 5px #52243a0b}
      .lesson-tool .lt-angles{display:flex;align-items:center;gap:4px;justify-content:center;font-size:.84rem;margin:0 7px 3px}
      .lesson-tool .lt-angles button{min-height:35px;padding:4px 12px;min-width:0;white-space:nowrap}
      .lesson-tool .lt-angles button[aria-pressed=true]{background:#d2ebe4;color:#1d5b54;border-color:#86bfb4}
      .lesson-tool .lt-angles .lt-home{background:transparent;border-color:transparent}
      .lesson-tool .lt-number,.lesson-tool .lt-hand{white-space:nowrap}
      @media(max-width:460px){
        .lesson-tool .lt-angles button{padding:4px 3px;flex:1 1 0;font-size:.8rem}
        .lesson-tool .lt-angles .lt-home{flex:1.15 1 0}
        .lesson-tool .lt-mode button{padding:4px 8px}
        .lesson-tool button.lt-hand{padding:4px 1px;font-size:.8rem}
        .lesson-tool .lt-titlebar{gap:2px;font-size:.8rem;padding-right:9px}
        .lesson-tool .lt-canvas{height:clamp(190px,26dvh,254px)}
      }
      @media(max-width:370px){
        .lesson-tool .lt-hand svg{display:none}
        .lesson-tool .lt-mode button{padding:4px 6px;font-size:.78rem}
        .lesson-tool .lt-angles{gap:2px;margin-inline:3px}
        .lesson-tool .lt-angles button{font-size:.75rem}
      }
      @media(max-height:810px){
        dialog:has(#lessonArea) .dhead{padding:8px 13px 8px 19px}
        dialog:has(#lessonArea) .dbody{padding:12px 16px 14px}
        .lesson-tool .lt-canvas{height:clamp(170px,26dvh,242px)}
        .lesson-tool .lt-tools{padding:2px 10px 4px}
        .lesson-tool .lt-track{margin-bottom:9px}
        .lesson-tool .lt-copy{margin:10px 0;min-height:6.5em;font-size:.97rem}
        .lesson-tool .lt-copy strong{font-size:1.02rem}
        .lesson-tool .lt-external{margin:10px auto 0}
      }
      @media(max-height:700px){
        dialog:has(#lessonArea){max-height:96dvh}
        dialog:has(#lessonArea) .dhead{padding:5px 10px 5px 16px}
        dialog:has(#lessonArea) .dbody{padding:9px 12px 12px}
        .lesson-tool .lt-titlebar{padding-top:4px}
        .lesson-tool .lt-canvas{height:clamp(150px,25dvh,175px)}
        .lesson-tool .lt-copy{min-height:5.4em;font-size:.92rem;margin:8px 0;line-height:1.38}
        .lesson-tool .lt-angles{margin-bottom:1px}
        .lesson-tool .lt-hint{font-size:.75rem}
        .lesson-tool .lt-external{margin-top:8px}
      }
    </style>
    <div class="lt-box">
      <div class="lt-titlebar"><span class="lt-number"></span><div class="lt-mode" role="group" aria-label="Lesson view" hidden>
        <button type="button" class="lt-three" aria-label="3D model" aria-pressed="true">3D</button>
        <button type="button" class="lt-two" aria-label="2D diagram" aria-pressed="false">2D</button>
      </div><button type="button" class="lt-hand"></button></div>
      <div class="lt-stage">
      <div class="lt-orbit" hidden>
        <div class="lt-view">
          <canvas class="lt-canvas" tabindex="0" role="img" aria-label="${labels[key]} in 3D. Drag or use arrow keys to rotate. Pinch or use plus and minus to zoom. Home resets the view."></canvas>
          <button type="button" class="lt-follow" aria-pressed="false" title="Keep the hook tip centered as the stitch plays"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"><circle cx="10" cy="10" r="6.6"/><path d="M10 1v4M10 15v4M1 10h4M15 10h4"/><circle cx="10" cy="10" r="1" fill="currentColor"/></svg>Follow hook</button>
          <div class="lt-zoom">
            <button class="lt-closer" type="button" title="Zoom in" aria-label="Zoom in">+</button>
            <button class="lt-further" type="button" title="Zoom out" aria-label="Zoom out">−</button>
          </div>
        </div>
        <div class="lt-angles" role="group" aria-label="Camera angle">
          ${['Front','Top','Side','Back'].map(title=>`<button type="button" aria-label="${title} view" aria-pressed="false" class="lt-${title.toLowerCase()}">${title}</button>`).join('')}
          <button type="button" class="lt-home" aria-label="Reset 3D view" title="Reset rotation and zoom">Reset</button>
        </div>
      </div>
      <svg class="lt-image" viewBox="0 0 400 210" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${labels[key]} animated diagram">
        ${definitions(uid)}<g class="lt-scene"></g>
      </svg>
      </div>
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

    let orbit=null,three=false;
    const mode=get('mode'),model=get('orbit'),diagram=get('image'),stage=get('stage');
    const angles=['front','top','side','back'];
    function inspect(){
      if(playing){cancel();playing=auto=false;control()}
    }
    function view3d(){
      if(!orbit)return;
      // Both views use the same solved strand positions at the same time.
      const shared=typeof orbit.flat==='function';
      const flat=shared&&!three;
      model.hidden=!(three||shared);
      diagram.toggleAttribute('hidden',!model.hidden);
      model.classList.toggle('lt-flat',flat);
      for(const control of ['follow','zoom','angles'])get(control).hidden=flat;
      const canvas=get('canvas');
      canvas.tabIndex=flat?-1:0;
      canvas.setAttribute('aria-label',flat?labels[key]+' animated diagram':labels[key]+' in 3D. Drag or use arrow keys to rotate. Pinch or use plus and minus to zoom. Home resets the view.');
      if(shared)orbit.flat(flat);
      get('three').setAttribute('aria-pressed',String(three));
      get('two').setAttribute('aria-pressed',String(!three));
    }
    function fallback(){
      if(removed)return;
      three=false;orbit?.dispose();orbit=null;
      if(mode)mode.hidden=true;
      if(model)model.hidden=true;
      diagram?.removeAttribute('hidden');
      mirror();draw();
    }
    function camera(name,scale,tracking){
      get('follow').setAttribute('aria-pressed',String(tracking));
      for(const a of angles)get(a).setAttribute('aria-pressed',String(a===name));
      get('closer').disabled=scale>=4;
      get('further').disabled=scale<=.7;
    }
    if(typeof window.createLoopOrbit==='function'&&get('canvas')?.getContext){
      try{
        orbit=window.createLoopOrbit(get('canvas'),inspect,camera,fallback);
        mode.hidden=false;three=true;
        try{three=localStorage.getItem('looply.lesson.view')!=='2d'}catch{}
        for(const a of [...angles,'home'])get(a).onclick=()=>{inspect();orbit.preset(a)};
        get('follow').onclick=()=>orbit.follow();
        get('closer').onclick=()=>{inspect();orbit.zoomBy(1.25)};
        get('further').onclick=()=>{inspect();orbit.zoomBy(.8)};
        for(const a of ['three','two'])get(a).onclick=()=>{
          three=a==='three';view3d();mirror();draw();
          try{localStorage.setItem('looply.lesson.view',three?'3d':'2d')}catch{}
        };
        view3d();
      }catch{fallback()}
    }

    const done=()=>current===steps.length-1&&progress===1;
    function mirror(){
      graphic.setAttribute('transform',left?'translate(400 0) scale(-1 1)':'translate(0 0)');
      hand.innerHTML=icon('flip')+(left?'Left hand':'Right hand');
      hand.setAttribute('aria-label',`Using ${left?'left':'right'} hand. Switch to ${left?'right':'left'} hand`);
      const info={slipknot:14,ch:16,magic:23,sc:17,inc:26,dec:63,slst:18,hdc:21,dc:22,tr:156,scblo:30,hdcblo:30,sc2tog:27}[key];
      const tutorial=window.GUIDES?.[key==='hdcblo'&&!left?149:left&&info<60?info+176:info];
      external.hidden=!tutorial;
      if(tutorial){
        external.href=tutorial[2];
        external.textContent=(key==='hdcblo'?'Back loops':key==='sc2tog'?'Decreases':'See the tutorial')+' at '+tutorial[1]+' ↗';
      }
      const hold=key==='magic'||key==='slipknot'||key==='ch'||context==='ring';
      orbit?.hand(left);
      get('hint').textContent=three?'Drag to rotate · Pinch or scroll to zoom':hold?(left?'Hook in left hand · Yarn in right':'Hook in right hand · Yarn in left'):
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
      if(changingShot){
        changingShot=false;
        stage.style.opacity='';
        if(!removed)draw();
      }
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
      const k=step.demo?'sc':key,c=step.demo?'ring':context,t=ease(progress);
      if(orbit&&(three||typeof orbit.flat==='function')){
        try{
          const m=step.type==='ring'?null:stitchMotion(step,t,motionOptions(k,c));
          orbit.set(step,t,k,c,m,left);
        }catch{fallback();return}
      }else graphic.innerHTML=scene(step,t,uid,k,c);
      range.value=Math.round(progress*1000);
      range.setAttribute('aria-valuetext',Math.round(progress*100)+'% of '+step.title);
    }
    function settle(){
      if(!auto||done()){playing=false;control();return}
      const hold=Math.max(2300,steps[current].text.length*28)*(slow?1.35:1);
      function advance(){
        if(!playing||removed||el.isConnected===false)return;
        if(window.document?.hidden){timeout=setTimeout(advance,hold);return}
        moveTo(current+1,true,true);
      }
      timeout=setTimeout(advance,hold);
    }
    function moveTo(index,animate,continuous){
      cancel();
      const cut=!reduced&&key==='magic'&&!!steps[current].demo!==!!steps[index].demo;
      current=index;progress=animate?0:1;playing=animate;auto=continuous;
      label();run(cut);
    }
    function duration(step){
      if(step.type==='ring')return [2900,3200,3600,4350,6800,3650][step.state.stage];
      if(step.type==='finish')return key==='slst'||step.prev.loops.length>2?3800:3400;
      if(step.type==='lift')return key==='dec'?5800:3800;
      if(step.type==='catch'||step.type==='wrap')return 3200;
      return 3000;
    }
    function run(cut=false){
      cancel();
      const length=duration(steps[current]);
      let last=performance.now();
      // Advance only by time the player can display. A late frame or a
      // suspended tab must not skip the instant that a loop clears the tip.
      function tick(now){
        if(removed||!playing)return;
        const elapsed=now-last;
        if(elapsed>=11){
          last=now;
          if(!window.document?.hidden){
            progress=Math.min(1,progress+Math.min(1000/60,elapsed)/(length*(slow?2:1)));
            draw();
          }
        }
        if(progress<1)frame=requestAnimationFrame(tick);
        else settle();
      }
      control();
      if(!cut){
        draw();
        if(playing)frame=requestAnimationFrame(tick);
        return;
      }
      // A close-up and an overhead view have different yarn layouts.
      // Change the model only while the outgoing shot is fully faded.
      changingShot=true;
      let elapsed=0;
      function dissolve(now){
        if(removed||!changingShot)return;
        const previous=elapsed;
        if(!window.document?.hidden)elapsed+=Math.min(36,Math.max(0,now-last));
        last=now;
        if(elapsed<150)stage.style.opacity=String(1-ease(elapsed/150));
        else if(previous<150){
          stage.style.opacity='0';
          draw();
        }else if(elapsed<330)stage.style.opacity=String(ease((elapsed-150)/180));
        else{
          stage.style.opacity='';
          changingShot=false;
          if(playing)frame=requestAnimationFrame(tick);
          return;
        }
        frame=requestAnimationFrame(dissolve);
      }
      frame=requestAnimationFrame(dissolve);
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
      moveTo(Math.min(steps.length-1,Math.max(0,current+delta)),animate,false);
    }
    prev.onclick=()=>seek(-1);
    next.onclick=()=>seek(1);
    repeat.onclick=()=>seek(0,true);
    rate.onclick=()=>{slow=!slow;control()};
    range.oninput=()=>{
      const requested=clamp(Number(range.value)/1000);
      cancel();playing=auto=false;
      progress=requested;draw();control();
    };
    play.onclick=()=>{
      if(playing){cancel();playing=auto=false;control();return;}
      if(done())return moveTo(0,true,true);
      if(progress===1)return moveTo(current+1,true,true);
      auto=playing=true;label();run();
    };
    label();run();
    return ()=>{
      removed=true;cancel();orbit?.dispose();
      window.removeEventListener?.('looply-hand',syncHand);
      hand.onclick=prev.onclick=next.onclick=play.onclick=repeat.onclick=rate.onclick=range.oninput=null;
    };
  };
})();
