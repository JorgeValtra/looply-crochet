
'use strict'
const $=s=>document.querySelector(s),main=$('#main'),dlg=$('#dialog')
const nav=[['home','Home','home'],['projects','My projects','projects'],['library','Pattern library','book'],['learn','Stitch school','learn']]
let modalClean,pageClean,toastTimer,route,id,selection,previewId,readAloud=false
function go(dest){closeBox();if(location.hash==='#'+dest)render();else location.hash=dest}
function toast(msg){$('#toast').textContent=msg;$('#toast').className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').className='',3000)}
function closeBox(){modalClean?.();modalClean=null;if(dlg.open)dlg.close();dlg.innerHTML=''}
function box(title,body){modalClean?.();modalClean=null;dlg.innerHTML=`<div class="dhead"><h2 id="dialogTitle">${esc(title)}</h2>${ib('dismiss','close','Close')}</div><div class="dbody">${body}</div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
dlg.addEventListener('cancel',e=>{e.preventDefault();closeBox()})
dlg.addEventListener('click',e=>{if(e.target===dlg&&e.clientX!==0){const b=dlg.getBoundingClientRect();if(e.clientX<b.x||e.clientX>b.right||e.clientY<b.y||e.clientY>b.bottom)closeBox()}})
const btn=(act,title,ic='',cls='')=>`<button type="button" class="btn ${cls}" data-a="${esc(act)}">${ic?icon(ic,19,ic==='play'):''}${esc(title)}</button>`
const ib=(act,ic,title,active=false)=>`<button type="button" aria-label="${esc(title)}" title="${esc(title)}" class="ib ${active?'selected':''}" data-a="${esc(act)}">${icon(ic,21,active)}</button>`
const link=(title,url,cls='btn light')=>validLink(url)?`<a href="${esc(url)}" class="${cls}" target="_blank" rel="noopener noreferrer">${esc(title)} ${icon('external',17)}</a>`:''
const bookmark=p=>`<span class="fav">${ib('fav:'+p.id,'heart',isFav(p)?'Remove from saved':'Save '+nameOf(p),isFav(p))}</span>`
const photo=(p,cl='')=>`<img class="${cl}" alt="" src="${picture(p)}.webp">`
const badge=(title,ic)=>`<span class="tag">${ic?icon(ic,16):''}${esc(title)}</span>`
const subhead=(title,act='',label='')=>`<div class="sectionhead"><h2>${esc(title)}</h2>${act?`<button class="textbtn" data-a="${act}">${esc(label)}${icon('next',16)}</button>`:''}</div>`
const pageHeading=(text,aside='')=>`<div class="pagehead"><h1>${esc(text)}</h1>${aside}</div>`
const prog=pr=>`<div class="progress"><i style="width:${Math.min(100,pr)}%"></i></div>`
function header(){
 let current=route==='track'?'projects':['plush','saved','guides'].includes(route)?'library':route
 $('#header').innerHTML=`<div class="wrap topbar"><a class="brand" href="#home">${brand}Looply</a><nav aria-label="Main">${nav.map(([ref,label,ic])=>`<a class="${ref===current?'active':''}" ${ref===current?'aria-current="page"':''} href="#${ref}">${icon(ic)}<span>${label}</span></a>`).join('')}</nav><div class="account">${ib('go:saved','heart','Saved patterns',route==='saved')}<button class="avatar" aria-label="Profile and settings" data-a="profile">${esc(Array.from(state.name||'B')[0].toUpperCase())}</button></div></div>`
}
function statusLine(p){
 const s=state.progress[p.id];if(!s)return ''
 if(s.complete)return 'Finished'
 if(p.manual)return `Row ${s.row+1} · ${s.n} stitches`
 return `${esc(p.rows[s.row].label)} · ${s.n} of ${parseSeq(p.rows[s.row].seq).length} steps`
}
function donePct(p){let s=state.progress[p.id];return !s?0:s.complete?100:p.manual?0:pct(s.row+s.n/parseSeq(p.rows[s.row].seq).length,p.rows.length)}
function card(p){
 const st=state.progress[p.id]
 return `<article class="card"><button class="openCard" data-a="${st&&!st.complete?'go:track/'+p.id:'details:'+p.id}"><div class="tile">${photo(p)}</div><div class="tilelabel"><h3>${esc(nameOf(p))}</h3><p>${st?statusLine(p):esc(p.level+'  ·  '+p.category)}</p>${st&&!p.manual?prog(donePct(p)):''}</div></button>${bookmark(p)}</article>`
}
const grid=ps=>`<div class="grid">${ps.map(card).join('')}</div>`
const toolsHTML=()=>`<div class="tools">${[['counter','Stitch counter','Count stitches & rows'],['photo','Photo check','Check your work'],['go:plush','Plushie studio','Design a little friend']].map(([a,h,b],i)=>`<button class="tool tool${i}" data-a="${a}"><span class="illustration">${art(i)}</span><span><strong>${h}</strong><small>${b}</small></span>${icon('next',18)}</button>`).join('')}</div>`
function home(){
 const p=running()[0]||PROJECTS[0],s=state.progress[p.id],active=s&&!s.complete,isBee=p.id==='bee'
 const hero=`<section class="hero ${isBee?'beehero':'resume'}"><div class="visual"><img alt="${esc(nameOf(p))}" src="${isBee?'honey':picture(p)}.webp">${isBee?doodles:''}</div><div class="herotext"><span class="eyebrow">${icon(active?'clock':'spark',19)}${active?'Continue your project':'Featured pattern'}</span><h2>${esc(nameOf(p))}</h2>${active?`<div class="resumeStats">${statusLine(p)}${!p.manual?prog(donePct(p)):''}</div>`:`<div class="meta"><span>${icon('level',17)}Easy</span><b></b><span>${icon('round',18)}14 rounds</span><b></b><span>${icon('hook',18)}3.5 mm hook</span></div>`}<div class="actions">${btn(active?'go:track/'+p.id:'begin:'+p.id,active?'Continue':'Start project','play')}${btn('details:'+p.id,p.manual?'Project info':'View pattern','','glass')}</div></div></section>`
 const rec=['whale','square','scarf','coaster','heart','ball','cloth'].filter(k=>k!==p.id).slice(0,4).map(byId)
 return `<div class="pagehead greet"><h1>Hi, ${esc(state.name)}! ${love}</h1>${btn('new','New project','plus','newProject')}</div>${hero}${toolsHTML()}${subhead('Patterns for you','go:library','View all patterns')}${grid(rec)}${subhead('Learn a new stitch','go:learn','Stitch school')}${lessonsList(['magic','sc','inc','dec'])}`
}
function projects(){
 const current=running(),complete=all().filter(p=>state.progress[p.id]?.complete),notStarted=state.mine.filter(p=>!state.progress[p.id])
 return pageHeading('My projects',btn('new','New project','plus'))+(current.length?grid(current):`<div class="panel empty"><img src="yarn.webp" alt=""><h2>What shall we make?</h2><p>Start a guided pattern or bring your own. Your place saves here on this device.</p>${btn('browse:guided','Choose a pattern','book')}</div>`)+(notStarted.length?subhead('My patterns')+grid(notStarted):'')+(complete.length?subhead('Finished projects')+grid(complete):'')+toolsHTML()
}
function rowLink(p){
 return `<article class="result"><div class="resultDetail"><span class="small">${esc(p.category)}${p.level?' · '+esc(p.level):''}</span><h3><button data-a="details:${p.id}">${esc(p.title)}</button></h3><span class="source">${esc(p.source)}</span></div>${bookmark(p)}${link('Open',p.url,'btn light smallBtn')}</article>`
}
const cats=['All','Guided','Plushies','Squares','Blankets','Accessories','Wearables','Bags','Home','Other','Guides']
function library(){
 const saved=route==='saved',g=route==='guides'
 selection={cat:g?'Guides':cats.includes(id)?id:'All',q:'',level:'',limit:20,saved}
 return `${pageHeading(saved?'Saved patterns':g?'Tutorial library':'Pattern library',saved?btn('go:library','Browse all','book','light'):btn('go:saved','Saved','heart','light'))}<div class="filters"><label class="search">${icon('search')}<input id="query" aria-label="Search library" placeholder="Search by pattern, stitch or designer" type="search"></label><label class="dropdown"><select aria-label="Skill level" id="difficulty"><option value="">All levels</option><option>Beginner</option><option>Easy</option><option>Intermediate</option><option>Advanced</option></select>${icon('down',16)}</label></div><div id="categories" class="chips"></div><div id="results"></div>`
}
function listResults(){
 const {q,cat,level,limit,saved}=selection
 const allowed=p=>(!saved||isFav(p))&&(!level||level===p.level)&&matches(p,q)&&(cat==='All'||cat==='Guided'&&!p.url||p.category===cat)
 const native=all().filter(p=>(!p.manual||saved&&cat!=='Guided')&&allowed(p)),sites=web.filter(allowed),total=native.length+sites.length
 $('#categories').innerHTML=cats.map(c=>`<button class="chip${cat===c?' chosen':''}" data-a="filter:${c}" aria-pressed="${cat===c}">${c}</button>`).join('')
 const guidedCount=native.filter(p=>!p.manual).length
 $('#results').innerHTML=`<div class="summary" role="status">${total.toLocaleString('en-US')} ${total===1?'result':'results'}${guidedCount?' · '+guidedCount+' with step-by-step tracking':''}</div>`+
 (!total?`<div class="panel empty"><h2>${saved&&!state.fav.length?'Save your favorites':'No matches yet'}</h2><p>${saved&&!state.fav.length?'Tap the heart on a project or guide to keep it here.':'Try a different search or clear your filters.'}</p>${btn(saved?'go:library':'clearfilters',saved?'Browse library':'Clear filters')}</div>`:'')+
 (native.length?grid(native):'')+(sites.length?`${subhead(cat==='Guides'?'Tutorials from the web':'From crochet designers')}<p class="muted">Open the designer’s original instructions, or tap a title for tracking options. Skill levels are estimates. Some sites also sell PDFs.</p><div class="results">${sites.slice(0,limit).map(rowLink).join('')}</div>${limit<sites.length?`<div class="center">${btn('more','Show more ('+(sites.length-limit).toLocaleString('en-US')+' left)','plus','light')}</div>`:''}`:'')
}
function lessonsList(keys){return `<div class="lessons">${keys.map(k=>`<button data-a="lesson:${k}"><span class="lplay">${icon('play',16,true)}</span><span>${esc(window.lessonNames?.[k]||labels[k]||k)}<small>${k==='slipknot'?'Getting started':k==='magic'?'MR':k.toUpperCase()}</small></span></button>`).join('')}</div>`}
function school(){
 return pageHeading('Stitch school',btn('go:guides','All tutorials','book','light'))+`<p class="muted">Drag to rotate a stitch in 3D. Tap Follow hook for a close-up, or switch to a 2D diagram. Each lesson works for either hand and uses US terms.</p>`+subhead('First stitches')+lessonsList(['slipknot','ch','sc','slst'])+subhead('Shaping plushies')+lessonsList(['magic','inc','dec','sc2tog'])+subhead('Height and texture')+lessonsList(['hdc','dc','tr','scblo','hdcblo'])+subhead('How to read a repeat')+`<div class="panel repeat"><h3>(sc 2, inc) ×6</h3><div class="strip"><b>sc</b><b>sc</b><b>inc</b><span>× 6 repeats</span></div><p>Single crochet in each of the next two stitches. Make two single crochets in the third stitch. That’s one repeat. After six repeats you’ve used 18 stitches and made 24.</p>${btn('details:bee','Try it in round 4','book','light')}</div>`+subhead('Counting and fixing mistakes','go:guides','All tutorials')+`<div class="results">${web.filter(p=>p.category==='Guides').slice(0,8).map(rowLink).join('')}</div>`
}
function plush(){
 return pageHeading('Plushie studio',btn('go:library/Plushies','Browse plushies','book','light'))+`<div class="panel builder"><img src="teddy.webp" alt="Crochet bear for inspiration"><div><h2>Make a pocket pal</h2><p>Choose a round body, ears and an embroidered face. We’ll write a custom amigurumi pattern, one round at a time.</p><form id="builder"><div class="formgrid">${[['shape','Friend',['Pebble','Bear','Bunny']],['size','Widest round',['18 stitches','24 stitches','30 stitches']],['color','Yarn',['Mint','Honey','Peach','Lavender','Blue','Cream','Rose']],['face','Expression',['sleepy eyes','round eyes','winking eyes']]].map(([key,label,options])=>`<label>${label}<select name="${key}">${options.map(s=>`<option>${s}</option>`).join('')}</select></label>`).join('')}</div><button class="btn">${icon('spark')}Create my pattern</button></form></div></div>${subhead('Start with a guided plushie')}${grid(['ball','bee','whale'].map(byId))}${subhead('Amigurumi basics')}${lessonsList(['magic','sc','inc','dec'])}${subhead('Tips and techniques','find:amigurumi','More guides')}<div class="results">${web.filter(p=>p.category==='Guides'&&matches(p,'amigurumi')).slice(0,6).map(rowLink).join('')}</div>`
}

function details(p){
 if(!p)return
 previewId=p.id
 if(p.url){
  box(p.title,`<div class="stack"><span>${badge(p.category)} ${p.level?badge(p.level,'level'):''}</span><p>By ${esc(p.source)}. Open the original ${p.category==='Guides'?'tutorial':'pattern'} for the complete instructions.</p><div class="actions">${link('Open original',p.url,'btn')}${btn('fav:'+p.id,isFav(p)?'Saved':'Save','heart','light')}</div>${p.category==='Guides'?'':`<hr><h3>Work alongside this pattern</h3><p>Keep the designer’s page open and count along, or enter simple rows using US abbreviations for step-by-step guidance.</p>${btn('manual:'+p.id,'Use row & stitch counter','counts','light')}${btn('custom:'+p.id,'Enter pattern rows','edit','light')}`}</div>`)
  return
 }
 const s=state.progress[p.id],finished=s?.complete
 const info=`<div class="detailIntro">${photo(p)}<div><p>${esc(p.summary)}</p><div class="actions">${badge(p.level||'My project')}${p.rows.length?badge(p.rows.length+' sections','list'):''}</div></div></div>`
 box(nameOf(p),`<div class="stack">${info}<div class="actions">${btn(finished?'restart:'+p.id:'begin:'+p.id,finished?'Start again':s?'Continue project':'Start project',finished?'undo':'play')}${p.urlSource?link('Original',p.urlSource):''}${btn('fav:'+p.id,isFav(p)?'Saved':'Save','heart','light')}</div>${p.manual?'':`<h3>Gather your supplies</h3><ul>${p.materials.map(v=>`<li>${esc(v)}</li>`).join('')}</ul><h3>Before you start</h3><p>${esc(p.start)}</p><div class="actions">${prepLesson(p)}</div><h3>Pattern · US terms</h3><div class="rowlist">${p.rows.map((r,i)=>`<details><summary>${esc(r.label)} <span>${esc(r.seq)}</span></summary><p>${esc(r.tip||'Work through the sequence in order.')}</p>${btn('jump:'+p.id+','+i,'Work this section','play','light')}</details>`).join('')}</div><h3>Finishing</h3><p>${esc(p.finish)}</p><p class="small">The image is an illustration. Yarn and tension affect the result.</p>`}${(s||p.id.startsWith('mine'))?btn('remove:'+p.id,'Remove from my projects','trash','quiet'):''}</div>`)
}
function ringSetup(row){
 return /^ch\b/i.test(row?.seq?.trim()||'')?'open-ring':'secure-ring'
}
function prepLesson(p){
 return p.start.toLowerCase().includes('magic ring')?btn('prep:magic','Magic ring','play','light'):btn('prep:slipknot','Slip knot','play','light')
}
function begin(p){
 const isNew=!state.progress[p.id]
 if(isNew)state.progress[p.id]=fresh()
 state.progress[p.id].when=Date.now()
 save();go('track/'+p.id+(isNew&&!p.manual?'/setup':''))
}
function setup(p){
 const key=p.start.toLowerCase().includes('magic ring')?'magic':'slipknot'
 box('Before your first stitch',`<div class="stack"><div class="detailIntro">${photo(p)}<div><h3>${esc(nameOf(p))}</h3><p>${esc(p.summary)}</p></div></div><h3>Gather your supplies</h3><ul>${p.materials.map(v=>`<li>${esc(v)}</li>`).join('')}</ul><h3>Set up your hook</h3><p>${esc(p.start)}</p><details id="firstLesson"><summary>Watch the ${key==='magic'?'magic ring':'slip knot'} lesson</summary><div id="setupDemo"></div></details><div class="actions">${btn('dismiss','I’m ready','check')}</div></div>`)
 $('#firstLesson').ontoggle=()=>{
   modalClean?.();modalClean=null
   if($('#firstLesson')?.open)modalClean=window.mountLesson($('#setupDemo'),key,state.left,key==='magic'?ringSetup(p.rows[0]):'row')
 }
}
function change(p,s){s.when=Date.now();state.progress[p.id]=s;save()}
function nextText(p,s){
 if(p.manual)return 'Follow the next instruction in your pattern.'
 const {step}=metrics(p,s)
 if(!step)return s.row<p.rows.length-1?'Check your count, then move to '+p.rows[s.row+1].label+'.':p.finish
 return labels[step.key]+'. '+hints[step.key]
}
function tracker(p){
 const s=state.progress[p.id]
 return `<div class="trackhead"><button class="textbtn" data-a="go:projects">${icon('back',16)}My projects</button><div class="actions">${ib('notes','edit','Project notes')}${ib('details:'+p.id,'book','Pattern & supplies')}${btn('photo','Photo check','camera','light')}</div></div><div class="trackTitle">${photo(p)}<div><h1>${esc(nameOf(p))}</h1><div class="small">${s.complete?'Finished project':storageOK?'Progress saved on this device':'Changes are temporary'}</div></div></div><div id="workbench"></div>`
}
function paintTrack(){
 const p=byId(id),s=state.progress[id],area=$('#workbench')
 if(s.complete){
  pageClean?.();pageClean=null
  area.innerHTML=`<div class="panel empty">${love}<h2>You did it, ${esc(state.name)}!</h2><p>${esc(nameOf(p))} is in your finished projects.</p><div class="actions">${btn('go:library','Choose another pattern','book')}${btn('unfinish','Reopen project','undo','light')}</div></div>`;return
 }
 if(p.manual){
  area.innerHTML=`<div class="columns"><div class="panel">${counterBody(s,true)}<div class="actions">${btn('complete','Finish project','check','quiet')}${btn('details:'+p.id,'Project info','book','quiet')}</div></div><aside class="panel stack"><h2>My pattern</h2><p>${esc(p.summary)}</p>${link('Open original pattern',p.urlSource)}<h3>Project notes</h3><p class="notes">${esc(s.note||'Keep track of color changes, hook size and repeats.')}</p>${btn('notes','Edit notes','edit','light')}${btn('go:learn','Stitch school','learn','light')}</aside></div>`;return
 }
 const m=metrics(p,s),{steps,step,finished,row,i,expected,done}=m
 const last=s.row===p.rows.length-1,active=step?.key||steps.at(-1).key
 const list=steps.map((st,j)=>`<span class="${j===i?'now':j<i?'taken':''}">${j<i?icon('check',15):st.key}</span>`).join('')
 const curr=finished?'Section complete':labels[step.key]
 const repeat=step?.rep>1?`Repeat ${step.r} of ${step.rep}`:step?.of>1?`${step.j} of ${step.of} ${step.key}`:''
 const base=`<div class="rowtop"><button class="textbtn" data-a="sections">${esc(row.label)} ${icon('down',17)}</button><span class="small">Section ${s.row+1} of ${p.rows.length}</span></div>${prog(donePct(p))}<div class="seq">${esc(row.seq)}${repeat?`<span>${esc(repeat)}</span>`:''}</div><div class="current"><div class="numbers"><span>${i}</span> / ${steps.length}</div><div><strong>Steps done</strong><p class="small">${expected?`${done} of ${expected} ${steps.every(st=>st.key==='ch')?'chains':'stitches'}`:'Includes chains & joins'}</p></div>${ib('read','volume','Read next move aloud')}</div><div class="strip scrollstrip">${list}</div><div class="actionLine"><button class="btn light" aria-label="Undo last step" data-a="undo" ${!i&&!s.row?'disabled':''}>${icon('undo')}</button>${finished?btn(last?'complete':'nextrow',last?'Finish project':'Next section','check'):btn('add',step.key==='inc'?'Increase done':'Step done','plus')}</div><div aria-live="polite"><h2 class="nextLabel">${esc(curr)}</h2><p>${esc(finished?(last?p.finish:nextText(p,s)):hints[step.key])}</p></div><div class="guideTip"><strong>${esc(row.label)} instructions</strong><p>${esc(row.tip||'Follow the sequence above, one step at a time.')}</p></div>${s.row===0?`<details class="setup" ${!i?'open':''}><summary>Getting started</summary><p>${esc(p.start)}</p>${prepLesson(p)}</details>`:''}
 <div class="actions">${btn('sections','All sections','list','quiet')}${btn('notes','Notes','edit','quiet')}${btn('resetrow','Reset','undo','quiet')}</div>`
 if(!$('#trackerPanel')){
 area.innerHTML=`<div class="columns"><section class="panel trackpanel" id="trackerPanel"></section><aside class="panel watch"><div class="rowtop"><h2>Watch the stitch</h2>${badge('US terms')}</div><div class="chips" id="switcher"></div><div id="watch"></div></aside></div>`
 }
 $('#trackerPanel').innerHTML=base
 const strip=$('.scrollstrip'),now=strip.querySelector('.now')||strip.lastElementChild
 strip.scrollLeft=now.offsetLeft-strip.clientWidth/2+now.offsetWidth/2
 const keys=[...new Set(steps.map(st=>st.key))]
 if(s.row===0)keys.push(p.start.toLowerCase().includes('magic ring')?'magic':'slipknot')
 if(/new .*ring|fresh .*ring/i.test(row.tip))keys.push('magic')
 $('#switcher').innerHTML=keys.map(k=>`<button data-a="switch:${k}" class="chip">${esc(window.lessonNames?.[k]||k)}</button>`).join('')
 watch(active)
 if(readAloud&&!finished)speak(nextText(p,s))
}

function watch(k){
 const el=$('#watch')
 if(!el)return
 document.querySelectorAll('#switcher button').forEach(b=>b.classList.toggle('chosen',b.dataset.a==='switch:'+k))
 const p=byId(id),s=state.progress[id],row=p?.rows?.[s?.row]
 let context='row'
 if(row){
  const firstRing=(s.row===0&&/magic ring/i.test(p.start))||/magic ring|into (?:the |a |the same )?ring/i.test(row.tip)
  if(k==='magic'&&firstRing&&ringSetup(row)==='open-ring')context='open-ring'
  else if(firstRing&&(['sc','hdc','dc','tr'].includes(k)||k==='slst'&&['whale','heart'].includes(p.id)))context='ring'
  else if(k==='dc'&&p.id==='square'&&s.row>0)context='space'
  else if(['sc','hdc'].includes(k)&&s.row===1&&p.rows[0].label==='Foundation')context='chain'
 }
 const mode=[k,context,state.left].join('/')
 if(el.dataset.key===mode)return
 pageClean?.();el.dataset.key=mode
 pageClean=window.mountLesson?.(el,k,state.left,context)
}


function speak(t){
 if(!('speechSynthesis' in window)){toast('Speech isn’t available in this browser.');return}
 speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.9;speechSynthesis.speak(u)
}
function sectionList(p){
 const s=state.progress[p.id]
 box('Pattern sections',`<p>Choose a section to start there. The current section keeps its place.</p><div class="rowlist">${p.rows.map((r,i)=>`<button class="rowpick${s.row===i?' chosen':''}" data-a="jump:${p.id},${i}"><strong>${esc(r.label)}</strong><span>${esc(r.seq)}</span>${s.row>i?icon('check'):icon('next')}</button>`).join('')}</div>`)
 dlg.querySelector('.rowpick.chosen')?.scrollIntoView({block:'center'})
}
function lesson(k,back=false,context='row'){
 box(window.lessonNames[k],`<div id="lessonArea"></div>${back?btn('details:'+previewId,'Back to pattern','book','light'):''}`)
 modalClean=window.mountLesson($('#lessonArea'),k,state.left,context)
}
function relocate(p,s,count){
 const m=metrics(p,s)
 if(!m.expected||count>m.expected||count<0)return ''
 if(count===m.expected)return ' If the stitches are in the right places, finish this section. '+(s.row+1<p.rows.length?'Next is '+p.rows[s.row+1].label+' ('+p.rows[s.row+1].seq+').':p.finish)
 const skipChains=['cloth','scarf'].includes(p.id)&&s.row>0
 let tops=0,base=0
 for(const step of m.steps){
   if(skipChains&&step.key==='ch')continue
   if(tops===count){
     const inRing=/into the ring|stitches in the ring|into magic ring/i.test(m.row.tip)
     const where=step.key==='ch'?'':inRing?' into the ring':step.key==='dec'||step.key==='sc2tog'?' across base stitches '+(base+1)+' and '+(base+2):' in base stitch '+(base+1)
     return ' If you’re partway through and followed the sequence from the start, your next move is '+labels[step.key].toLowerCase()+where+'.'+(step.rep>1?' Repeat '+step.r+' of '+step.rep+'.':'')
   }
   if(step.key==='inc'&&count===tops+1)return ' If you’re partway through, this count lands halfway through an increase. Work the second single crochet into the same base stitch ('+(base+1)+') before moving on.'
   tops+=step.key==='inc'?2:1
   base+=step.key==='dec'||step.key==='sc2tog'?2:1
 }
 return ''
}
function openPhoto(){
 const p=route==='track'?byId(id):running()[0],s=p&&state.progress[p.id]
 let context=null
 if(p&&s&&!s.complete){
  const m=p.manual?null:metrics(p,s)
  context={title:nameOf(p),row:m?.row.label||'Row '+(s.row+1),seq:m?.row.seq||'',tip:m?.row.tip||'',next:nextText(p,s),expected:m?.expected||0,done:m?.done??s.n,relocate:m?(count=>relocate(p,s,count)):null}
 }
 box('Photo check','<div id="camera"></div>')
 modalClean=window.mountPhoto($('#camera'),context)
}
function counterBody(s,manual=false){
 const x=manual?'':'free',row=manual?s.row+1:s.row
 return `<div class="counter"><div class="rowtop"><h2>Row ${row}</h2>${btn(x+'nextrow','Next row','check','light')}</div><div class="bigcount" aria-live="polite">${s.n}</div><p>Stitches this row</p><div class="actionLine"><button class="btn light" data-a="${x}undo" aria-label="Undo last count" ${!s.n&&row===1?'disabled':''}>${icon('undo')}</button>${btn(x+'add','Add stitch','plus')}</div><p class="small">Undo at zero to return to the previous row.</p>${s.history.length?`<details><summary>Previous rows</summary>${s.history.map((n,i)=>`<p>Row ${i+1} · ${n} stitches</p>`).reverse().join('')}</details>`:''}</div>`
}
function counter(){
 box('Stitch counter',counterBody(state.counter)+`<div class="rowtop">${btn('freeclear','Reset counter','undo','quiet')}${btn('keep','Save as project','projects','light')}</div>`)
}
function newProject(){
 const opts=[['browse:guided','book','Choose a guided pattern','Follow illustrated steps from the library.'],['go:plush','spark','Design a plushie','Choose a body size, color and face.'],['custom','edit','Enter my own pattern','Turn simple US stitch codes into steps.'],['manual','counts','Just count','Track rows and stitches for any pattern.']]
 box('New project',`<div class="options">${opts.map(([a,ic,h,d])=>`<button data-a="${a}">${icon(ic,24)}<span><strong>${h}</strong><small>${d}</small></span>${icon('next')}</button>`).join('')}</div>`)
}
function createForm(mode,ref){
 const p=linkByID(ref),guided=mode==='custom'
 box(guided?'Enter my pattern':'Name your project',`<form class="stack" id="create" data-mode="${mode}" data-ref="${esc(ref)}"><label>Project name<input name="title" required maxlength="90" value="${esc(p?.title||'')}" placeholder="My first crochet project"></label>${link('View original',p?.url)}${guided?`<label>Pattern rows · US terms<textarea required id="rowEntry" name="rows" rows="6" maxlength="24000" placeholder="Round 1: sc 6 | Work into magic ring&#10;Round 2: inc 6&#10;Round 3: (sc, inc) x6"></textarea></label><p class="small">One row per line. Separate stitches with commas and add a tip after |. Use parentheses and x for repeats. Include all chains and joins. Check your steps against the original.</p><details><summary>Supported codes & example</summary><p>${Object.keys(labels).map(k=>k+' = '+labels[k]).join(' · ')}</p>${btn('example','Insert example','','light')}</details><div id="preview" class="small"></div>`:''}<label>${guided?'Setup and supplies':'Notes'}<textarea name="note" rows="2" maxlength="4000" placeholder="Yarn, hook size, where to start…"></textarea></label><button class="btn">Start project</button></form>`)
}
function profile(){
 box('Your studio',`<form id="profile" class="stack"><label>First name<input name="name" maxlength="20" required value="${esc(state.name)}"></label><label class="check"><input type="checkbox" name="left" ${state.left?'checked':''}> Mirror lessons for my left hand</label><button class="btn">Save preferences</button></form><hr><div class="stack"><h3>My data</h3><p>Projects, notes and favorites save in this browser. Use a backup to move between devices. Photos stay on your device and are discarded when you close the photo check.</p><div class="actions">${btn('export','Export backup','file','light')}${btn('import','Restore backup','undo','light')}</div><input type="file" id="loadBackup" hidden accept=".json,application/json"><p class="small">Looply uses US crochet terms. Pattern images are illustrations. Original designs have been checked for stitch counts but haven’t been physically tested.</p></div>`)
 $('#loadBackup').onchange=async e=>{
  const f=e.target.files[0];if(!f)return
  try{
   if(f.size>4000000)throw Error()
   const newState=validState(JSON.parse(await f.text()))
   if(confirm('Replace current projects, counters and preferences with this backup?')){state=newState;save();go('home')}
  }catch{toast('Couldn’t read this Looply backup.')}
 }
}

function render(){
 pageClean?.();pageClean=null;closeBox()
 if('speechSynthesis' in window)speechSynthesis.cancel()
 ;[route,id]=location.hash.slice(1).split('/')
 if(!['library','saved','guides','home','track','projects','plush','learn'].includes(route))route='home'
 if(route==='track'&&(!byId(id)||!state.progress[id]))route='projects'
 header()
 main.innerHTML=({home,library,saved:library,guides:library,learn:school,plush,projects,track:()=>tracker(byId(id))})[route]()
 if($('#results')){
  if(id==='amigurumi')selection.q=$('#query').value='amigurumi'
  $('#query').oninput=e=>{selection.q=e.target.value;selection.limit=20;listResults()}
  $('#difficulty').onchange=e=>{selection.level=e.target.value;selection.limit=20;listResults()}
  listResults();$('#categories .chosen')?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 if(route==='track'){
  paintTrack()
  if(location.hash.endsWith('/setup')){
   try{history.replaceState(null,'','#track/'+id)}catch{}
   setup(byId(id))
  }
 }
 if(!storageOK)main.insertAdjacentHTML('afterbegin','<p class="warning">Changes are temporary in this browser. Export a backup before closing.</p>')
 document.title='Looply · '+(route==='track'?nameOf(byId(id)):'Crochet Studio')
 window.scrollTo(0,0)
}
function updateFav(key){
 const p=findPattern(key)
 if(!p)return
 if(isFav(p))state.fav=state.fav.filter(k=>k!==key);else state.fav.push(key)
 save()
 document.querySelectorAll('.fav [data-a="fav:'+key+'"]').forEach(b=>b.parentElement.outerHTML=bookmark(p))
 if(route==='saved')listResults()
 if(dlg.open){const b=dlg.querySelector('[data-a="fav:'+key+'"]');if(b)b.outerHTML=btn('fav:'+key,isFav(p)?'Saved':'Save','heart','light')}
 toast(isFav(p)?'Added to saved':'Removed from saved')
}
function perform(code){
 let [act,k]=code.split(':'),p=byId(id),s=state.progress[id]
 switch(act){
 case 'go':go(k);break
 case 'browse':go('library/Guided');break
 case 'find':go('guides/'+k);break
 case 'filter':selection.cat=k;selection.limit=20;listResults();break
 case 'clearfilters':go('library');break
 case 'more':selection.limit+=30;listResults();break
 case 'dismiss':closeBox();break
 case 'profile':profile();break
 case 'new':newProject();break
 case 'custom':case 'manual':case 'keep':createForm(act,k);break
 case 'example':
  if(!$('#rowEntry').value||confirm('Replace these rows with the example?')){$('#rowEntry').value='Round 1: sc 6 | Work into the magic ring and pull it closed.\nRound 2: inc 6\nRound 3: (sc, inc) x6';$('#rowEntry').dispatchEvent(new Event('input',{bubbles:true}))}
  break
 case 'details':details(findPattern(k));break
 case 'lesson':lesson(k);break
 case 'prep':lesson(k,dlg.open,k==='magic'?ringSetup(byId(dlg.open?previewId:id)?.rows?.[0]):'row');break
 case 'switch':watch(k);break
 case 'photo':openPhoto();break
 case 'counter':counter();break
 case 'freeadd':state.counter.n++;save();counter();break
 case 'freeundo':{
  const f=state.counter
  if(f.n)f.n--;else if(f.row>1){f.row--;f.n=f.history.pop()||0}
  save();counter();break
 }
 case 'freenextrow':state.counter.history.push(state.counter.n);state.counter.row++;state.counter.n=0;save();counter();break
 case 'freeclear':if(confirm('Clear all rows and stitches in this counter?')){state.counter=initial().counter;save();counter()}break
 case 'begin':begin(byId(k));break
 case 'fav':updateFav(k);break
 case 'jump':{
  let [key,num]=k.split(',');let proj=byId(key),old=state.progress[key]||fresh()
  if(old.row!==+num||old.complete){
   if(old.n&&!old.complete&&!confirm('Move your tracker to '+proj.rows[num].label+' and reset the step count?'))return
   old.row=+num;old.n=0;old.complete=false
  }
  change(proj,old);go('track/'+key);break
 }
 case 'notes':box('Project notes',`<form id="notes" class="stack"><textarea name="note" rows="7" maxlength="12000" placeholder="Hook size, color changes, where I stopped…">${esc(s.note)}</textarea><button class="btn">Save notes</button></form>`);break
 case 'sections':sectionList(p);break
 case 'read':speak(nextText(p,s));break
 case 'add':case 'undo':case 'nextrow':
  moved(s,p,act);change(p,s);paintTrack();break
 case 'resetrow':if(confirm('Start this section again at step zero?')){s.n=0;change(p,s);paintTrack()}break
 case 'complete':case 'unfinish':s.complete=act==='complete';change(p,s);render();break
 case 'remove':
  if(confirm('Remove this project, including its notes and progress?')){
   delete state.progress[k];state.mine=state.mine.filter(t=>t.id!==k)
   if(k.startsWith('mine'))state.fav=state.fav.filter(v=>v!==k)
   save();go('projects')
  }break
 case 'restart':if(confirm('Start a new copy and clear this project’s previous progress?')){state.progress[k]=fresh();begin(byId(k))}break
 case 'export':{
  let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));a.download='Looply-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);break
 }
 case 'import':$('#loadBackup').click();break
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]')
 if(b&&!b.disabled){e.preventDefault();perform(b.dataset.a)}
})
document.addEventListener('input',e=>{
 if(e.target.id==='rowEntry'){
  try{const r=parseRows(e.target.value);$('#preview').textContent=r.length+' sections · '+r.reduce((n,row)=>n+parseSeq(row.seq).length,0)+' steps';e.target.setCustomValidity('')}
  catch(err){$('#preview').textContent=err.message;e.target.setCustomValidity(err.message)}
 }
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 const f=e.target,v=Object.fromEntries(new FormData(f))
 if(f.id==='profile'){
  state.name=v.name.trim()||'friend';state.left=!!v.left;save();render()
 }else if(f.id==='notes'){
  state.progress[id].note=v.note;save();closeBox();paintTrack();toast('Notes saved')
 }else if(f.id==='builder'){
  const p=makeFriend(v.shape,parseInt(v.size)/6,v.color,v.face)
  state.mine.unshift(p);save();details(p)
 }else if(f.id==='create'){
  const t=f.dataset.mode,source=linkByID(f.dataset.ref),manual=t!=='custom'
  try{
   const p={id:newID(),title:v.title.trim()||'Untitled project',level:manual?'Counter':'Guided',category:source?.category||'Other',summary:source?'Pattern by '+source.source:'My own pattern',manual,rows:manual?[]:parseRows(v.rows),start:v.note||'Follow your pattern’s setup before working the first line.',materials:['Use the supplies listed in your original pattern.'],finish:'Check the last row and follow the finishing instructions for your pattern.',urlSource:source?.url||''}
   state.mine.unshift(p)
   let s=fresh();s.note=v.note
   if(t==='keep'){s.row=state.counter.row-1;s.n=state.counter.n;s.history=state.counter.history;state.counter=initial().counter}
   change(p,s);begin(p)
  }catch(err){toast(err.message)}
 }
})
window.addEventListener('hashchange',render)
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&dlg.open)return
 if(e.target.matches('input, select, textarea, button, a, summary')||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
 if(route==='track'&&!dlg.open&&!state.progress[id].complete&&e.code==='Space'){e.preventDefault();perform('add')}
})
render()

