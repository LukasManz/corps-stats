
if(!Element.prototype.replaceChildren)Element.prototype.replaceChildren=function(...nodes){this.textContent="";this.append(...nodes)};
const $=id=>document.getElementById(id);let events=[];
const labels={visual_performance:'Visual Performance',visual_ensemble:'Visual Ensemble',music_ensemble:'Music Ensemble',ge1:'General Effect 1',ge2:'General Effect 2',overall:'Overall',general_effect:'General Effect',visual:'Visual',music:'Music',percussion:'Percussion',brass:'Brass',color_guard:'Color Guard',visual_proficiency:'Visual Proficiency',visual_analysis:'Visual Analysis',music_analysis:'Music Analysis'};
const titles={Finals:'World Championship Finals',Prelims:'World Championship Prelims',Semifinals:'World Championship Semifinals',Atlanta:'Southeastern Championship','San Antonio':'Southwestern Championship'};
const dates=new Map();const date=e=>dates.get(e.date)||dates.set(e.date,new Date(e.date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})).get(e.date);
const year=$('year'),show=$('show'),caption=$('caption');
let lookup=new Map();const current=()=>lookup.get(show.value);
const panel=$('panel'), table=$('table'), groups=['general_effect','visual','music'];
let recap=false, sort='overall';
const esc=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function toggleSearch(open){
 $('searchBox').hidden=!open;
 $('searchButton').setAttribute('aria-expanded',String(open));
 if(open){$('find').value='';menu();$('find').focus()}
}
$('searchButton').onclick=()=>toggleSearch($('searchBox').hidden);
if(typeof window!=='undefined'){
 window.addEventListener('click',ev=>{if(!ev.target.closest('#searchButton,#searchBox'))toggleSearch(false)});
 window.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!$('searchBox').hidden){toggleSearch(false);$('searchButton').focus()}});
}
$('shows').onclick=ev=>{
 const item=ev.target.closest('button[data-date]');
 if(!item)return;
 show.value=item.dataset.date;show.onchange();toggleSearch(false);show.focus()
}

const seasonList=()=>events.filter(e=>e.date.startsWith(year.value)).reverse().sort((a,b)=>Number(b.name==='Finals')-Number(a.name==='Finals'));
function menu(){
 const list=seasonList(), q=$('find').value.trim().toLowerCase();
 const shown=list.filter(e=>[e.name,e.location,e.division,date(e)].join(' ').toLowerCase().includes(q));
 $('count').textContent=new Set(shown.map(e=>e.slug||e.url||e.id)).size+' shows';
 $('shows').innerHTML=shown.map(e=>'<button data-date="'+e.id+'" aria-current="'+(e.id===show.value)+'">'+esc(e.name)+'<span>'+date(e)+' · '+esc(e.location)+(e.division?' · '+esc(e.division):'')+'</span></button>').join('')||'No matches';
 $('shows').scrollTop=0
}
$('find').oninput=menu;
function season(){
 const list=seasonList();
 show.replaceChildren(...list.map(e=>new Option(e.name+' · '+date(e)+(e.division&&e.division!=='Historical'?' · '+e.division:''),e.id)));
 show.value=list[0].id;$('find').value='';menu();
 recap=false;panel.value='all'
}
function selectShow(k){
 for(const b of Array.from($('shows').children||[]))b.setAttribute('aria-current',b.dataset.date===show.value);
 const e=current(), keys=['overall',...Object.keys(e.results[0].captions||{})];
 caption.replaceChildren(...keys.map(key=>new Option(labels[key],key)));
 caption.disabled=keys.length===1;caption.value=keys.includes(k)?k:'overall';
 refresh()
}
function refresh(){sort=recap?(panel.value==='all'?'overall':panel.value):caption.value;render();$('scroller').scrollLeft=0}
const code={ge1:'GE1',ge2:'GE2',visual_proficiency:'VP',visual_analysis:'VA',color_guard:'CG',brass:'MB',music_analysis:'MA',percussion:'MP'};
const sections={general_effect:['ge1','ge2'],visual:['visual_proficiency','visual_analysis','color_guard'],music:['brass','music_analysis','percussion']};
function columns(e){
 if(e.historicalCaptions){
  const sets={general_effect:[],visual:['visual_analysis','visual_ensemble','visual_performance','visual_proficiency','color_guard'],music:['brass','music_analysis','music_ensemble','percussion']};
  const cols=[];
  for(const g of groups)if(panel.value==='all'||panel.value===g){
   for(const key of sets[g])if(key in e.results[0].captions)cols.push([key,labels[key]]);
   cols.push([g,labels[g]])
  }
  return [...cols,['overall','Overall']]
 }
 if(e.assignments){
 const out=[];
 for(const g of groups)if(panel.value==='all'||panel.value===g){
 for(const key of sections[g])out.push([key,labels[key],columnsFor(key,e).join(' / ')||'Unlisted']);
 out.push([g,labels[g]])
 }
 return [...out,['overall','Overall']]
 }
 const few=e.judges.length===8;
 let i=0,cols=[];
 const parts=[few?['GE 1','GE 2']:['GE 1','GE 1','GE 2','GE 2'],['Vis. prof.','Vis. analysis','Guard'],few?['Brass','Analysis','Percussion']:['Brass','Analysis','Analysis','Percussion']];
 groups.forEach((g,j)=>{
 const active=panel.value==='all'||panel.value===g;
 for(const name of parts[j]){if(active)cols.push(['j'+i,name,e.judges[i]]);i++}
 if(active)cols.push([g,labels[g]])
 });
 return [...cols,['overall','Overall']]
}
function judgeLinks(text){
 return text.split(' / ').map(n=>['Unlisted','UNKNOWN. Unknown','J. Missing'].includes(n)?'Unlisted':'<a class="judgeLink" href="judges.html?judge='+encodeURIComponent(n)+'">'+esc(n)+'</a>').join(' / ')
}
let splits={}, showSplits=true;
const splitLabels={
 CA:['Comp + Achv','Composition + Achievement'],
 TA:['Cont + Achv','Content + Achievement'],
 RP:['Rep + Perf','Repertoire + Performance'],
 CP:['Comp + Perf','Composition + Performance']
};
async function loadSplits(y){
 if(+y<2013)return;
 try{
  const response=await fetch('subscores/'+y+'.json');
  if(response.ok)splits=await response.json();
 }catch{ /* The base archive works independently of the optional marks. */ }
}
$('splitToggle').onclick=()=>{
 showSplits=!showSplits;
 $('splitToggle').setAttribute('aria-pressed',String(showSplits));
 render()
};
function splitHeading(field){
 if(!showSplits||!field)return '';
 const [short,full]=splitLabels[field[0].slice(0,2)];
 const prefix=field[0].endsWith('*')?'Avg. ':'';
 return '<small class="split" title="'+prefix+full+'" aria-label="'+prefix+full+'">'+prefix+short+'</small>'
}
function splitMarks(field,corps,total){
 if(!showSplits||!field)return '';
 const pair=field[1][corps];
 if(!pair||pair[0]+pair[1]!==total)return '';
 const [a,b]=pair.map(n=>(n/1000).toFixed(3));
 const [left,right]=splitLabels[field[0].slice(0,2)][1].split(' + ');
 const title=left+' '+a+' + '+right+' '+b;
 return '<small class="split" title="'+title+'" aria-label="'+title+'">'+a+' + '+b+'</small>'
}
function render(){
 remember();
 const e=current(), k=caption.value, has=!!(e.judges||e.assignments||e.historicalCaptions);
 $('tag').textContent=year.value+'  /  DCI scores';
 $('title').textContent=e.historic&&e.name!=='Finals'?e.name:(titles[e.name]||e.name);
 $('missing').textContent=e.historic?'View archive':'View DCI results';
 panel.options && (panel.options[0].textContent=e.historicalCaptions?'All captions':'All judges');
 $('detail').textContent=[date(e)+', '+year.value,e.name.startsWith(e.location)?'':e.location,e.division==='Historical'?'':e.division,e.results.length+' entries'].filter(Boolean).join(' · ');
 $('leader').setAttribute('aria-pressed',!recap);$('recap').setAttribute('aria-pressed',recap);
 $('group').hidden=!recap||!has;$('filter').hidden=recap;
 $('empty').hidden=!recap||has;$('scroller').hidden=recap&&!has;$('missing').href=e.url;
 const source=$('source'),detail=has&&(recap||k!=='overall');
 source.href=e.assignments?'https://github.com/doeixd/dci-score-predictor/tree/main/kaggle/dataset':(detail?e.recap:e.url);
 source.textContent=e.historic?'Archive source':e.assignments?'Data source':detail?(e.recap.includes('drumcorps.app')?'DrumCorps.app':e.recap.includes('competitionsuite')?'CompetitionSuite':'DCI')+' recap':'DCI results';
 $('splitTools').hidden=true;
 $('hint').textContent='';table.innerHTML='';if(recap&&!has){return;}
 let cols=recap?columns(e):[...(has&&k==='overall'?groups.map(g=>[g,labels[g]]):[]),[k,'Score'],['gap','Gap to 1st']];
 const fields=splits[e.id]||{};
 const visible=cols.map(([id])=>fields[id]).filter(Boolean);
 if(visible.length){
  $('splitTools').hidden=false;
  $('splitSource').href='https://www.dci.org/scores/recap/'+encodeURIComponent(e.slug)+'/';
  $('splitInfo').textContent=showSplits?[...new Set(visible.map(([type])=>splitLabels[type.slice(0,2)][1]))].join(' · '):'Totals only';
 }
 let value=(r,id)=>Math.round(1000*(id==='overall'?r.score:id.startsWith('j')?r.marks[+id.slice(1)]:r.captions[id]));
 let rows=e.results.slice().sort((a,b)=>value(b,sort)-value(a,sort));
 const rank=(r,id)=>1+rows.filter(other=>value(other,id)>value(r,id)).length;
 $('tag').textContent=year.value+(e.historic&&e.name!=='Finals'?'  /  Archive':'  /  DCI');
 let info=[];
 if(e.historic)info.push(e.historicalCaptions?'Historical captions · Individual judge names unavailable.':'Historical scores · Some meets are listed by city and field.');
 if(e.historic&&e.date==='1977-08-19'&&e.name==='Finals')info.push('Bridgemen performed but were disqualified.');
 if(e.assignments)info.push('Archive subset. Caption scores are combined where multiple judges are listed. Names use archived initials and surnames.');
 if(recap&&!visible.length)info.push('Sub-scores unavailable for this panel.');
 if(recap){
 info.push('Select a heading to rank by score. Superscripts show placement.');
 if(e.chief)info.push('Chief judge · '+e.chief);
 if(e.penaltyJudge)info.push('Penalties · '+e.penaltyJudge)
 }else if(!has)info.push('Only overall scores are available for this show.');
 else if(k!=='overall'){
 let names=columnsFor(k,e);
 if(names.length)info.push(labels[k]+' · '+names.join(', '));
 if(!e.assignments&&k==='music_analysis'&&names.length===2)info.push('Average of both judges')
 }
 $('hint').textContent=info.join('   /   ');
 table.className=recap?'recap':'';
 const optional=id=>!recap&&k==='overall'&&groups.includes(id)?'optional':'';
 const head=cols.map(([id,name,judge])=>'<th scope="col" class="'+optional(id)+'" '+(id===sort?'aria-sort="descending"':'')+'>'+(recap?'<button data-key="'+id+'">'+esc(name)+(id===sort?' ↓':'')+'</button>'+(judge?'<em>'+judgeLinks(judge)+'</em>':''):esc(name))+splitHeading(fields[id])+'</th>').join('');
 const body=rows.map(r=>{
 let pos=rank(r,sort);
 return '<tr'+(pos===1?' data-top':'')+'><td><span data-r="'+pos+'">'+pos+'</span>'+profileLink(r.corps,year.value)+'</td>'+cols.map(([id])=>{
 if(id==='gap'){let gap=value(rows[0],sort)-value(r,sort);return '<td class="gap">'+(gap?(gap/1000).toFixed(3):'—')+'</td>'}
 let v=value(r,id),p=rank(r,id);
 return '<td class="'+optional(id)+(id===sort?' score':p===1?' best':'')+'">'+(v/1000).toFixed(3)+(recap?'<sup aria-label="place '+p+'">'+p+'</sup>':'')+splitMarks(fields[id],r.corps,v)+'</td>'
 }).join('')+'</tr>'
 }).join('');
 table.innerHTML='<thead><tr><th scope="col"><span>Rank</span>Corps</th>'+head+'</tr></thead><tbody>'+body+'</tbody>';
 $('scroller').scrollTop=0
}
function columnsFor(k,e){
 if(e.historicalCaptions)return [];
 if(e.assignments)return (sections[k]||[k]).flatMap(id=>e.assignments.filter(x=>x.key===code[id]).map(x=>x.judge));
 let m=e.judges.length===8?2:4,j=e.judges;
 return ({general_effect:j.slice(0,m),visual:j.slice(m,m+3),music:j.slice(m+3),visual_proficiency:[j[m]],visual_analysis:[j[m+1]],color_guard:[j[m+2]],brass:[j[m+3]],music_analysis:j.slice(m+4,-1),percussion:j.slice(-1)})[k]||[]
}
table.onclick=ev=>{let b=ev.target.closest('button[data-key]');if(b){sort=b.dataset.key;render();table.querySelector('th[aria-sort] button').focus({preventScroll:true})}};
$('leader').onclick=()=>{recap=false;refresh()};
$('recap').onclick=()=>{recap=true;panel.value=({visual_ensemble:'visual',visual_performance:'visual',music_ensemble:'music',ge1:'general_effect',ge2:'general_effect',percussion:'music',brass:'music',music_analysis:'music',color_guard:'visual',visual_analysis:'visual',visual_proficiency:'visual',overall:'all'})[caption.value]||caption.value;refresh()};

let loading=true;
function remember(){
 if(loading)return;
 const p=new URLSearchParams({year:year.value});
 if(current().name!=='Finals')p.set('show',show.value);
 if(recap){p.set('view','recap');p.set('panel',panel.value);p.set('sort',sort)}
 else if(caption.value!=='overall')p.set('caption',caption.value);
 history.replaceState(null,'','?'+p.toString());
 document.title=current().name+' '+year.value+' | CorpsStats'
}

year.onchange=()=>location.assign('scores.html?year='+year.value);
let backup, offline=false,active=0,lastId;
function saved(){
 return backup??=fetch('years/'+year.value+'.json').then(r=>r.json())
}
async function loadSelected(){
 const id=show.value;
 let e=current();
 if(!e.results){
  try{
   const full=await getShow(year.value,e.name==='Finals'?null:id);
   if(full.id!==id)throw Error();
   e=full
  }catch{
   e=(await saved()).find(row=>row.id===id);
   if(!e)throw Error('Missing show');
   e.saved=true
  }
  lookup.set(id,e)
 }
 if(id===show.value){archiveNotice(offline||e.saved);lastId=id}
}
show.onchange=async()=>{
 const token=++active;
 const body=$('archiveBody').querySelector('section');
 body.inert=true;body.style.opacity='.55';
 try{
  await loadSelected();
  if(token===active)selectShow(caption.value)
 }catch{
  if(token===active){show.value=lastId;$('hint').textContent='Could not load that show. Please try again.'}
 }finally{if(token===active){body.inert=false;body.style.opacity=''}}
};
caption.onchange=panel.onchange=refresh;
async function start(){
 const p=new URLSearchParams(location.search);
 offline=!(await catalog());
 year.replaceChildren(...seasons.map(y=>new Option(y,y)));
 year.value=seasons.includes(p.get('year'))?p.get('year'):seasons[0];
 const details=loadSplits(year.value);
 try{
  try{
   if(offline)throw Error();
   events=(await requestData('shows/'+year.value)).shows;
   if(!events?.length||events.some(e=>!e.id||!e.date.startsWith(year.value)))throw Error();
  }catch{offline=true;events=await saved()}
  lookup=new Map(events.map(e=>[e.id,e]));season();
  if(lookup.has(p.get('show')))show.value=p.get('show');
  await Promise.all([loadSelected(),details]);
  selectShow(p.get('caption')||'overall');
  if(p.get('view')==='recap'){
   recap=true;panel.value=groups.includes(p.get('panel'))?p.get('panel'):'all';refresh();
   if(!$('scroller').hidden&&columns(current()).some(c=>c[0]===p.get('sort')))sort=p.get('sort')
  }
  loading=false;render();$('loading').hidden=true;$('archiveBody').hidden=false;
 }catch(error){console.error(error);$('loading').innerHTML='This season could not be loaded. <a href="scores.html">Return to the latest season</a>'}
}
start()
