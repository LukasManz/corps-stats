const metrics={overall:'Overall',general_effect:'General Effect',visual:'Visual',music:'Music',brass:'Brass',color_guard:'Color Guard',percussion:'Percussion',visual_proficiency:'Visual Proficiency',visual_analysis:'Visual Analysis',music_analysis:'Music Analysis',ge1:'General Effect 1',ge2:'General Effect 2',music_ensemble:'Music Ensemble',visual_performance:'Visual Performance',visual_ensemble:'Visual Ensemble'};
const node=id=>document.getElementById(id);
const [season,division,caption,from,to,add,chips,plot,readout,play,timeline]=['season','division','caption','start','end','add','chips','plot','readout','play','timeline'].map(node);
const palette=['var(--plot0,#2356db)','var(--plot1,#0b8377)','var(--plot2,#c03958)','var(--plot3,#8650c8)','var(--plot4,#b86706)','var(--plot5,#327636)','var(--plot6,#aa3195)','var(--plot7,#40516c)'];
const colors=new Map(),hidden=new Set();
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=n=>n.toFixed(3),short=d=>new Date(d+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
const url=r=>'scores.html?year='+season.value+'&show='+encodeURIComponent(r.id)+(caption.value==='overall'?'':'&caption='+caption.value);
const initial=new URLSearchParams(location.search);
let rows=[],names=[],dates=[],series=[],frame,timer,token=0,inspect=0;
const group=r=>!r.division||r.division==='Historical'?'Unclassified':r.division;
function choices(el,list,preferred){
 el.replaceChildren(...list.map(([k,v])=>new Option(v,k)));
 if(list.some(([k])=>k===preferred))el.value=preferred
}
function writeURL(){
 const p=new URLSearchParams({year:season.value,division:division.value,caption:caption.value,from:from.value,to:to.value});
 for(const n of colors.keys()){p.append('corps',n);if(hidden.has(n))p.append('hidden',n)}
 history.replaceState(null,'','?'+p)
}
function stop(){
 clearInterval(timer);timer=null;play.textContent=dates.length>1&&+timeline.value===dates.length-1?'Replay':'Play'
}
async function load(p){
 stop();const id=++token,y=season.value;
 node('status').hidden=false;node('status').textContent='Loading '+y+' scores…';node('dashboard').hidden=true;
 try{
 const archive=fetch('years/'+y+'.json').then(r=>r.json()).then(events=>events.flatMap(e=>e.results.map(r=>({id:e.id,name:e.name,date:e.date,location:e.location,division:e.division,...r})))).catch(()=>[]);
 const remote=requestData('scores/'+y).then(data=>data.scores).catch(()=>[]);
 const [local,api]=await Promise.all([archive,remote]);if(id!==token)return;
 const lookup=new Map(local.map(r=>[r.id+'|'+r.corps,r]));
 for(const r of api||[]){
  const key=r.id+'|'+r.corps,old=lookup.get(key);
  if(old)Object.assign(old,r);else local.push(r)
 }
 rows=local.sort((a,b)=>a.date.localeCompare(b.date));
 if(!rows.length)throw Error('No scores');
 archiveNotice(!api?.length);
 const divs=[...new Set(rows.map(group))].sort();
 choices(division,[['all','All divisions'],...divs.map(d=>[d,d])],p?.get('division'));
 from.min=to.min=rows[0].date;from.max=to.max=rows.at(-1).date;
 from.value=p?.get('from')||from.min;to.value=p?.get('to')||to.max;
 if(!from.value||!to.value||!from.validity.valid||!to.validity.valid||from.value>to.value){from.value=from.min;to.value=to.max}
 node('dashboard').hidden=false;node('status').hidden=true;configure(p)
 }catch(e){if(id===token){node('status').textContent='Could not load this season. Reset filters to try again.';console.error(e)}}
}
function configure(p){
 const eligible=new Set(rows.filter(r=>division.value==='all'||group(r)===division.value).map(r=>r.corps));
 names=[...eligible].sort((a,b)=>a.localeCompare(b));
 const selected=rows.filter(r=>eligible.has(r.corps));
 choices(caption,Object.entries(metrics).filter(([k])=>k==='overall'||selected.some(r=>Number.isFinite(r.captions?.[k]))),p?.get('caption')||caption.value);
 const seeded=[...new Set([...selected.filter(r=>r.name==='Finals').sort((a,b)=>a.place-b.place),...selected.slice().sort((a,b)=>b.score-a.score)].map(r=>r.corps))];
 const wanted=p?.getAll('corps').filter(n=>eligible.has(n))||[];
 colors.clear();hidden.clear();
 for(const n of (wanted.length?wanted:seeded.slice(0,4)).slice(0,8)){
  colors.set(n,palette[colors.size]);if(p?.getAll('hidden').includes(n))hidden.add(n)
 }
 legend();build(false)
}
const dot=n=>'<i class="swatch" style="--tone:'+colors.get(n)+'"></i>';
function legend(){
 chips.replaceChildren();
 for(const [n,color] of colors){
  const pair=document.createElement('div');pair.className='chip';
  const toggle=document.createElement('button');toggle.innerHTML=dot(n)+esc(n);toggle.setAttribute('aria-pressed',!hidden.has(n));toggle.title='Show or hide '+n;
  toggle.onclick=()=>{if(hidden.has(n))hidden.delete(n);else hidden.add(n);toggle.setAttribute('aria-pressed',!hidden.has(n));build()};
  const remove=document.createElement('button');remove.textContent='×';remove.setAttribute('aria-label','Remove '+n);
  remove.onclick=()=>{hidden.delete(n);colors.delete(n);legend();build();add.focus()};
  pair.append(toggle,remove);chips.append(pair)
 }
 const available=names.filter(n=>!colors.has(n));
 add.disabled=colors.size>=8||!available.length;
 choices(add,[['',colors.size>=8?'8 selected':available.length?'+ Add corps':'All selected'],...available.map(n=>[n,n])],'')
}
function build(preserve=true){
 const paused=preserve && +timeline.value<dates.length-1 ? dates[+timeline.value] : null;
 stop();const k=caption.value;
 series=[...colors.keys()].filter(n=>!hidden.has(n)).map(n=>({n,points:rows.filter(r=>r.corps===n&&r.date>=from.value&&r.date<=to.value).map(r=>({...r,v:k==='overall'?r.score:r.captions?.[k]})).filter(r=>Number.isFinite(r.v))}));
 dates=[...new Set(series.flatMap(s=>s.points.map(r=>r.date)))].sort();
 timeline.max=Math.max(0,dates.length-1);timeline.value=paused?Math.max(0,dates.filter(d=>d<=paused).length-1):timeline.max;play.disabled=timeline.disabled=dates.length<2;
 stop();writeURL();paint()
}
function paint(){
 const cutoff=dates[+timeline.value],all=series.flatMap(s=>s.points),visible=series.map(s=>({...s,points:s.points.filter(r=>r.date<=cutoff)}));
 node('asof').textContent=cutoff?short(cutoff):'—';
 timeline.setAttribute('aria-valuetext',node('asof').textContent);
 node('summary').textContent=cutoff?metrics[caption.value]+' · Through '+short(cutoff):'';
 visible.sort((a,b)=>(b.points.at(-1)?.v??-1)-(a.points.at(-1)?.v??-1));
 node('rows').innerHTML=visible.map(({n,points})=>{
  const last=points.at(-1),vals=points.map(r=>r.v),delta=vals.length>1?Math.round((last.v-vals.at(-2))*1000)/1000:null;
  return '<tr><td>'+dot(n)+profileLink(n,season.value)+'</td>'+(last?'<td><a href="'+url(last)+'">'+fmt(last.v)+'</a><small>'+short(last.date)+'</small></td><td>'+fmt(Math.max(...vals))+'</td><td>'+fmt(vals.reduce((a,b)=>a+b,0)/vals.length)+'</td><td class="'+(delta>0?'up':delta<0?'down':'')+'">'+(delta===null?'—':(delta>0?'+':'')+fmt(delta))+'</td><td>'+vals.length+'</td>':'<td colspan="5">No scores in this period</td>')+'</tr>'
 }).join('');
 if(!dates.length){
  plot.innerHTML='<p>'+(series.length?'No recorded scores for this selection. Try another caption or date range.':'Add a corps or turn a line back on to see scores.')+'</p>';
  plot.onpointermove=plot.onpointerdown=plot.onkeydown=null;plot.removeAttribute('role');readout.replaceChildren();return
 }
 const w=Math.max(240,plot.clientWidth),h=280,left=49,right=w-12;
 const vals=all.map(r=>r.v),lo=Math.min(...vals),hi=Math.max(...vals);
 const step=[.05,.1,.2,.25,.5,1,2,2.5,5,10,20,25,30].find(t=>Math.ceil(hi/t)-Math.floor(lo/t)<=5)||30;
 const divisions=Math.max(3,Math.ceil(hi/step)-Math.floor(lo/step));
 const interval=228/divisions;
 const ceiling=Math.max(divisions*step,Math.ceil(hi/step)*step);
 const y=v=>18+(ceiling-v)*interval/step;
 const first=Date.parse(dates[0]),span=Date.parse(dates.at(-1))-first;
 const x=d=>span?left+(right-left)*(Date.parse(d)-first)/span:(right+left)/2;
 let svg='<svg viewBox="0 0 '+w+' '+h+'" aria-hidden="true">';
 for(let i=0;i<=divisions;i++)svg+='<path stroke="#dce1f0" d="M'+left+' '+(18+i*interval)+'H'+right+'"/><text x="0" y="'+(22+i*interval)+'">'+Number((ceiling-step*i).toFixed(2))+'</text>';
 const ticks=span?Math.min(span/86400000,Math.max(1,Math.floor((right-left)/95))):0;
 for(let i=0;i<=ticks;i++){
  const day=new Date(first+Math.round(span/86400000*i/(ticks||1))*86400000).toISOString().slice(0,10);
  svg+='<text x="'+x(day)+'" y="270" text-anchor="'+(!ticks?'middle':!i?'start':i===ticks?'end':'middle')+'">'+short(day)+'</text>'
 }
 for(const {n,points} of visible){
  const color=colors.get(n);
  if(!points.length)continue;
  svg+='<polyline fill="none" stroke="'+color+'" stroke-width="2.5" stroke-linejoin="round" points="'+points.map(r=>x(r.date)+','+y(r.v)).join(' ')+'"/>';
  for(const r of points)svg+='<circle cx="'+x(r.date)+'" cy="'+y(r.v)+'" r="3.4" fill="'+color+'" stroke="white" stroke-width="1.1"/>'
 }
 plot.innerHTML=svg+'<g id="cursor"></g></svg>';
 plot.setAttribute('role','slider');plot.setAttribute('aria-valuemin','1');plot.setAttribute('aria-valuemax',+timeline.value+1);
 const shown=dates.slice(0,+timeline.value+1);
 function point(i){
  inspect=Math.max(0,Math.min(i,shown.length-1));
  const day=shown[inspect],matches=visible.flatMap(s=>s.points.filter(r=>r.date===day));
  node('cursor').innerHTML='<path stroke="#747c98" stroke-dasharray="4 4" d="M'+x(day)+' 12V248"/>'+matches.map(r=>'<circle cx="'+x(day)+'" cy="'+y(r.v)+'" r="5" fill="'+colors.get(r.corps)+'" stroke="white" stroke-width="1.5"/>').join('');
  readout.innerHTML='<strong>'+short(day)+'</strong>'+matches.map(r=>'<a href="'+url(r)+'">'+dot(r.corps)+esc(r.corps)+' · '+esc(r.name)+' · '+fmt(r.v)+'</a>').join('');
  plot.setAttribute('aria-valuenow',inspect+1);plot.setAttribute('aria-valuetext',readout.innerText)
 }
 plot.onpointermove=plot.onpointerdown=e=>{
  const px=(e.clientX-plot.getBoundingClientRect().left)*w/plot.clientWidth;
  point(shown.reduce((best,d,i)=>Math.abs(x(d)-px)<Math.abs(x(shown[best])-px)?i:best,0))
 };
 plot.onkeydown=e=>{const next={ArrowLeft:inspect-1,ArrowDown:inspect-1,ArrowRight:inspect+1,ArrowUp:inspect+1,Home:0,End:shown.length-1}[e.key];if(next!==undefined){e.preventDefault();point(next)}};
 point(shown.length-1)
}
play.onclick=()=>{
 if(timer){stop();return}
 if(+timeline.value===dates.length-1)timeline.value=0;
 paint();play.textContent='Pause';
 timer=setInterval(()=>{timeline.value=+timeline.value+1;paint();if(+timeline.value>=dates.length-1)stop()},700)
};
timeline.oninput=()=>{stop();paint()};
add.onchange=()=>{if(!add.value||colors.size>=8)return;colors.set(add.value,palette.find(c=>![...colors.values()].includes(c)));legend();build()};
division.onchange=()=>configure();
caption.onchange=()=>build();
from.onchange=to.onchange=e=>{
 for(const field of [from,to])field.value=!field.value?(field===from?field.min:field.max):field.value<field.min?field.min:field.value>field.max?field.max:field.value;
 if(from.value>to.value){if(e.target===from)to.value=from.value;else from.value=to.value}
 build()
};
season.onchange=()=>load();
node('reset').onclick=()=>{caption.value='overall';load()};
window.addEventListener('resize',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(!node('dashboard').hidden)paint()})});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
choices(season,seasons.map(y=>[y,y]),initial.get('year'));load(initial);
