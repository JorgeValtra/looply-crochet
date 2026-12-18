'use strict'
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pct=(a,b)=>b?Math.min(100,Math.round(100*a/b)):0
const labels={ch:"Chain",sc:"Single crochet",hdc:"Half double crochet",dc:"Double crochet",tr:"Treble crochet",inc:"Increase",dec:"Decrease",slst:"Slip stitch",scblo:"Single crochet, back loop only",hdcblo:"Half double, back loop only",sc2tog:"Single crochet two together"}
const hints={ch:'Yarn over and pull through the loop on the hook.',sc:'Insert the hook, pull up a loop, then yarn over and pull through both loops.',hdc:'Yarn over, insert the hook and pull up a loop. Yarn over and pull through all three loops.',dc:'Yarn over, insert the hook and pull up a loop. Yarn over and pull through two loops twice.',tr:'Yarn over twice, insert the hook and pull up a loop. Yarn over and pull through two loops three times.',inc:'Work two single crochets into the same stitch. Count the pair as one step.',dec:'Pick up the front loops of the next two stitches, yarn over and pull through both front loops. Yarn over and pull through both remaining loops.',slst:'Insert the hook, catch the yarn and pull it through the stitch and the loop on the hook.',scblo:'Single crochet under only the back strand of the next V.',hdcblo:'Half double crochet under only the back strand of the next V.',sc2tog:'Pull up a loop in each of the next two stitches. Yarn over and pull through all three loops.'}
const storageKey='looply.studio.v1'
const initial=()=>({name:(location.hash.startsWith('#hello/') && /^[A-Za-z]{1,20}$/.test(location.hash.slice(7)) ? location.hash.slice(7) : 'friend'),left:false,fav:[],progress:{},mine:[],counter:{row:1,n:0,history:[]}})
let state=initial(),storageOK=true
try{const old=JSON.parse(localStorage.getItem(storageKey)); if(old)state={...state,...old}}catch{storageOK=false}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(state));storageOK=true}catch{storageOK=false; if(typeof toast==='function')toast('Storage unavailable. Export your progress from your profile.')}}
function parseSeq(seq){
 let parts=[],steps=[],s=seq.toLowerCase().replace(/[×*]/g,'x').replace(/\[/g,'(').replace(/\]/g,')').replace(/\bsl\s+st\b/g,'slst').replace(/\b(hdc|sc)\s+blo\b/g,'$1blo').trim()
 const invalid=()=>{throw Error('Use simple US stitch codes, counts, commas and repeats.')}
 function unit(str){
  const m=str.trim().match(/^(\d+)?\s*(sc2tog|[a-z]+)\s*(\d+)?$/)
  if(!m||m[1]&&m[3])invalid()
  const n=Number(m[1]||m[3]||1)
  if(!Object.hasOwn(labels,m[2])||n<1||n>999)invalid()
  return {key:m[2],n}
 }
 while(s.length){
  const g=s.match(/^\(([^()]+)\)\s*x\s*(\d+)\s*(,|$)/),u=s.match(/^([^,()]+)(,|$)/)
  if(!g&&!u)invalid()
  const units=(g?g[1]:u[1]).split(',').map(unit), rep=g?+g[2]:1
  if(rep<1||rep>999||rep*units.reduce((n,k)=>n+k.n,0)+steps.length>1500)invalid()
  const part=parts.length
  parts.push({units,rep})
  for(let r=1;r<=rep;r++)for(const [index,v] of units.entries())for(let j=1;j<=v.n;j++)steps.push({key:v.key,of:v.n,j,part,index,r,rep})
  s=s.slice((g||u)[0].length).trim()
 }
 if(!steps.length)invalid()
 return steps
}
function parseRows(str){
 const lines=str.split('\n').map(s=>s.trim()).filter(Boolean)
 if(!lines.length||lines.length>300)throw Error('Enter between 1 and 300 rows.')
 let sum=0
 return lines.map((line,i)=>{
  let [seq,...tip]=line.split('|'),label='Row '+(i+1)
  if(seq.includes(':')){let split=seq.split(':');label=split.shift().trim()||label;seq=split.join(':')}
  seq=seq.trim();let steps
  try{steps=parseSeq(seq)}catch{throw Error('Check line '+(i+1)+' — '+seq.slice(0,56)+'. Use codes such as “sc 6” or “(sc 2, inc) x6”.')}
  sum+=steps.length
  if(sum>60000)throw Error('Split this pattern into smaller projects of up to 60,000 steps.')
  return {label,seq,tip:tip.join(' ').trim()}
 })
}
function metrics(p,s){
 const row=p.rows[s.row],steps=parseSeq(row.seq),i=s.n,step=steps[i],finished=i>=steps.length
 let countable=steps.every(x=>x.key==='ch')||!steps.some(x=>['ch','slst'].includes(x.key))
 const count=a=>a.reduce((sum,x)=>sum+(x.key==='inc'?2:1),0)
 let expected=countable?count(steps):0,done=countable?count(steps.slice(0,i)):0
 if(['scarf','cloth'].includes(p.id)&&s.row>0){
   expected=count(steps.filter(x=>x.key!=='ch'));done=count(steps.slice(0,i).filter(x=>x.key!=='ch'))
 }
 return {row,steps,i,step,finished,expected,done}
}
const images={Plushies:'teddy',Squares:'square',Wearables:'sweater',Blankets:'blanket',Bags:'bag',Accessories:'hat',Home:'home',Guides:'hook',Other:'yarn'}
const pics=['bee','ball','heart','square','cloth','whale','scarf','coaster','teddy','bag','blanket','hat','sweater','hook','home','yarn']
const picture=p=>pics.includes(p.id)?p.id:pics.includes(p.pic)?p.pic:images[p.category]||'yarn'
const all=()=>[...PROJECTS,...state.mine]
const byId=id=>all().find(p=>p.id===id)
const suffix={bee:' plushie',square:' square',ball:' plushie'}
const nameOf=p=>p.title+(suffix[p.id]||'')
const running=()=>Object.entries(state.progress).filter(([id,s])=>byId(id)&&!s.complete).sort((a,b)=>b[1].when-a[1].when).map(([id])=>byId(id))
const fresh=()=>({row:0,n:0,when:Date.now(),note:'',history:[],complete:false})
function moved(s,p,action){
 if(action==='undo'){
  if(s.n>0)s.n--
  else if(s.row>0){s.row--;s.n=p.manual?s.history.pop()||0:parseSeq(p.rows[s.row].seq).length}
 }else if(action==='nextrow'){
  if(p.manual)s.history.push(s.n)
  if(p.manual||s.row+1<p.rows.length){s.row++;s.n=0}
 }else if(action==='add'){
  if(p.manual||s.n<parseSeq(p.rows[s.row].seq).length)s.n++
 }
 s.when=Date.now()
}
function makeFriend(shape,size,color,face){
 const max=+size,rows=[]
 const add=(seq,tip,label='Round '+(rows.length+1))=>rows.push({label,seq,tip})
 add('sc 6','Work all 6 stitches in the ring. Tighten the tail and mark the first stitch.')
 add('inc 6','Work two single crochets per stitch. Tap once per pair. You now have 12 stitches.')
 const seq=(i,k)=>i===0?k+' 6':'(sc '+i+', '+k+') x6'
 for(let i=1;i<=max-2;i++)add(seq(i,'inc'),'Add six evenly spaced increases. Count '+((i+2)*6)+' stitches before moving on.')
 for(let i=1;i<=max;i++)add('sc '+(6*max),i===max?'Hold your loop with a marker. Embroider '+face+' on the middle two rounds of the straight section, about '+(max-1)+' stitches apart. Add a tiny smile beneath them and secure all ends inside.':'Keep the same stitch count. Mark the first stitch and work once into every stitch.')
 for(let i=max-2;i>=0;i--)add(seq(i,'dec'),'Decrease six times to reach '+((i+1)*6)+' stitches. '+(i===1?'Stuff gently, keeping the opening clear.':i===0?'Top up the stuffing. Draw the cut yarn through the last loop. Sew through the front loops of the last six stitches, tighten and hide the end.':'Work through the front loops for a tidy decrease.'))
 if(shape!=='Pebble'){
  for(let ear=1;ear<=2;ear++){
   const l='Ear '+ear+' · '
   add('sc 6','Use a new magic ring of '+color+' yarn. Work six single crochets into the ring, tighten, and mark the first.',l+'Round 1')
   add('(sc, inc) x3','Work around in a spiral. Count nine stitches.',l+'Round 2')
   const length=shape==='Bunny'?max+3:3
   for(let i=3;i<=length;i++)add('sc 9',i===length?'Leave the ear unstuffed. Cut a long sewing tail, draw it through the last loop and flatten the opening.':'Keep nine stitches and move the marker.',l+'Round '+i)
  }
 }
 return {title:color+' '+shape.toLowerCase(),id:newID(),category:'Plushies',pic:shape==='Bear'?'teddy':'ball',level:'Easy',summary:'A custom '+shape.toLowerCase()+' with '+face+' and a '+(max*6)+'-stitch widest round.',materials:[color+' worsted (#4) yarn and contrasting embroidery yarn','3.5 mm hook, stuffing, stitch marker, yarn needle and scissors'],start:'Begin at the crown. Make a magic ring, chain one to secure it and work continuous rounds without turning. Mark the first stitch each time.',rows,finish:(shape==='Pebble'?'Check the closing seam.':'Pin each ear to the crown, one on each side of the starting ring, about '+max+' stitches apart. Sew both layers of each opening firmly to the body. Remove pins.')+' Secure and hide all yarn tails inside. Roll gently between your palms to shape.'}
}
function newID(){return 'mine'+Date.now().toString(36)}
function keyOf(url){let n=2166136261;for(let c of url)n=Math.imul(n^c.charCodeAt(0),16777619);return 'web'+(n>>>0).toString(36)}
const lists=[window.PLUSH||[],window.PATTERNS||[],window.GUIDES||[]],web=[],seen=new Set()
for(let i=0;i<Math.max(...lists.map(l=>l.length));i++)for(const l of lists){
 const v=l[i];if(!v)continue
 let [title,source,url,category,tags,level]=v
 if(!/^https?:\/\//i.test(url)||seen.has(url.replace(/\/$/,'')))continue
 seen.add(url.replace(/\/$/,''));web.push({id:keyOf(url),title,source,url,category,tags,level})
}
const linkByID=id=>web.find(p=>p.id===id)
const validLink=url=>/^https?:\/\/[^ ]+$/i.test(url||'')
const isFav=p=>state.fav.includes(p.id)
const findPattern=id=>byId(id)||linkByID(id)
function matches(p,q){const str=[nameOf(p),p.category,p.tags,p.source,p.level,p.summary,p.category==='Plushies'?'amigurumi plush toy':''].join(' ').toLowerCase();return q.trim().toLowerCase().split(/\s+/).every(t=>str.includes(t))}
function validState(st){
 if(!st||!Array.isArray(st.mine)||!Array.isArray(st.fav)||typeof st.name!=='string'||!st.counter||!Array.isArray(st.counter.history)||!st.progress)throw Error()
 for(let p of st.mine){
  if(!p||!/^mine[a-z0-9]+$/.test(p.id)||typeof p.title!=='string'||!Array.isArray(p.rows)||!Array.isArray(p.materials)||p.rows.length>300||(!p.manual&&!p.rows.length))throw Error()
  for(let row of p.rows)parseSeq(row.seq)
 }
 for(const [id,s] of Object.entries(st.progress)){
  let p=[...PROJECTS,...st.mine].find(item=>item.id===id)
  if(!p||!Array.isArray(s.history)||![s.row,s.n,...s.history].every(k=>Number.isSafeInteger(k)&&k>=0)||(!p.manual&&(!p.rows[s.row]||s.n>parseSeq(p.rows[s.row].seq).length)))throw Error()
 }
 if(![st.counter.row,st.counter.n,...st.counter.history].every(k=>Number.isSafeInteger(k)&&k>=0))throw Error()
 return st
}
