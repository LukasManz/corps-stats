const el=id=>document.getElementById(id),root=el('content'),params=new URLSearchParams(location.search);
const labels={MP:'Percussion',MB:'Brass',MA:'Music Analysis',GE1:'General Effect 1',GE2:'General Effect 2',CG:'Color Guard',VP:'Visual Proficiency',VA:'Visual Analysis'};
const sources={direct:'Individual marks',solo:'Solo caption',shared:'Assignment only'};
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const norm=n=>n.trim().toLowerCase().replace(/^greg llacer$/,'g. llacer');
const unique=a=>[...new Set(a)],avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const fmt=v=>v==null?'—':v.toFixed(3),pct=v=>v==null?'—':Math.round(v*100)+'%';
const rank=(a,v)=>1+a.filter(x=>x>v).length;
const day=d=>new Date(d+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
const options=obj=>Object.entries(obj).map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('');
const link=r=>'scores.html?year='+r.year+'&show='+encodeURIComponent(r.id)+'&view=recap&panel=all&sort='+r.sort;
const help='<details class="guide"><summary>How to interpret these numbers</summary><p>Names are archived initials and surnames. Names with different spelling may have separate profiles, and identical initials can refer to different people. Shows count once across divisions. Each row represents one caption assignment in one division. Finals counts top-division Finals.</p><p>Individual marks come from judge columns. Solo caption means just one name was listed for that caption, so the published total is a proxy. Shared captions appear as assignments only. Choose Individual marks to exclude proxies.</p><p>Mean score averages marks across corps. Spread is the highest minus the lowest score in a field with at least two entrants. Agreement is the percentage of identical corps ranks between two judges scoring the same caption in the same field, including ties. Comparisons require individual marks.</p><p>Scores depend on the lineup, season date and scoring system. These figures describe the available archive and cannot establish favoritism. <a href="about.html#sources">Archive coverage</a></p></details>';
let names,entries,current;
function flatten(events){
 return events.flatMap(([id,slug,date,title,city,division,corps,panel])=>panel.flatMap(([name,key,sort,source,marks,peer])=>{
  if(!name)return [];
  const other=peer==null?null:panel[peer],paired=other?.[0]&&other[0]!==name&&marks.length>1;
  return [{id,slug,date,title,city,division,corps,name,key,sort,source,marks,year:date.slice(0,4),
   peer:paired?other[0]:null,peerMarks:paired?other[4]:[],spread:marks.length>1?Math.max(...marks)-Math.min(...marks):null}]
 })).sort((a,b)=>b.date.localeCompare(a.date))
}
function stats(rows,corps){
 const values=[],places=[],matches=[],spreads=[],shows=new Set(),finals=new Set(),years=new Set();
 for(const r of rows){
  shows.add(r.slug);years.add(r.year);if(r.title==='Finals')finals.add(r.slug);
  if(r.spread!=null)spreads.push(r.spread);
  r.marks.forEach((v,i)=>{
   if(corps&&r.corps[i]!==corps)return;
   values.push(v);const pos=rank(r.marks,v);places.push(pos);
   if(r.peer)matches.push(+(pos===rank(r.peerMarks,r.peerMarks[i])))
  })
 }
 return {shows:shows.size,years:years.size,finals:finals.size,mean:avg(values),spread:avg(spreads),agreement:avg(matches),comparisons:matches.length,count:values.length,place:avg(places),first:places.filter(x=>x===1).length}
}
function profileURL(n,retain=true){
 const p=retain?new URLSearchParams(location.search):new URLSearchParams();
 p.set('judge',names[n]);p.delete('q');p.delete('order');return 'judges.html?'+p
}
function person(n,retain=true){return '<a href="'+esc(profileURL(n,retain))+'">'+esc(names[n])+'</a>'}
function setup(data){
 names=data.names;entries=flatten(data.events);
 const key=norm(params.get('judge')||'');current=Object.hasOwn(names,key)?key:null;
 const base=current?entries.filter(r=>r.name===current):entries;
 const years=unique(base.map(r=>r.year)),captions=unique(base.map(r=>r.key)),groups=unique(base.map(r=>r.source));
 document.title=(current?names[current]+' · ':'')+'Judge Explorer | CorpsStats';
 root.innerHTML=(current?'<a class="back" href="judges.html">All judges</a>':'<div class="kicker">Judging archive</div>')+
 '<div class="row"><h1>'+esc(current?names[current]:'Judge Explorer')+'</h1><button id="clear">Reset filters</button></div><p>'+
 (current?years.at(-1)+' – '+years[0]+' · '+captions.map(k=>labels[k]).join(' · '):Object.keys(names).length+' archived judge names · '+years.at(-1)+' – '+years[0]+' · Select a judge to explore their recaps.')+'</p>'+
 (!current?'<input type="search" id="q" autocomplete="off" aria-label="Find a judge" placeholder="Search by name or surname">':'')+
 '<div class="filters"><label>Season<select id="year"><option value="">All seasons</option>'+years.map(y=>'<option>'+y+'</option>').join('')+'</select></label>'+
 '<label>Caption<select id="key"><option value="">All captions</option>'+options(Object.fromEntries(Object.entries(labels).filter(([k])=>captions.includes(k))))+'</select></label>'+
 '<label>Score source<select id="source"><option value="">All assignments</option>'+options(Object.fromEntries(Object.entries(sources).filter(([k])=>groups.includes(k))))+'</select></label>'+
 '<label>Corps<select id="corps"><option value="">All corps</option>'+options(Object.fromEntries(unique(base.flatMap(r=>r.corps)).sort().map(n=>[n,n])))+'</select></label>'+
 (!current?'<label>Sort by<select id="order">'+options({shows:'Most shows',finals:'Most Finals',name:'Name A–Z',spread:'Widest spread',agreement:'Rank agreement',place:'Best average rank'})+'</select></label>':'')+'</div>'+
 '<p class="judge-note">Names can overlap. Rank agreement does not establish bias or judge quality. <a href="legal.html#contact">Request a correction</a></p>'+
 '<div id="stats"></div><div id="scope"></div><div id="trend"></div><div class="row"><h2>'+(current?'Assignment history':'Judges')+'</h2><span id="total" role="status"></span></div><div id="list"></div><button id="more" hidden>Show more</button>'+help;
 const controls=[...root.querySelectorAll('.filters select,#q')];
 for(const c of controls){
  if(params.has(c.id))c.value=params.get(c.id);
  if(c.tagName==='SELECT'&&c.selectedIndex<0)c.selectedIndex=0;
  c.oninput=refresh
 }
 el('clear').onclick=()=>{for(const c of controls)if(c.tagName==='SELECT')c.selectedIndex=0;else c.value='';refresh()};
 let limit;
 function refresh(){
  limit=25;
  if(!current){
   const hasCorps=!!el('corps').value;
   if(!hasCorps&&el('order').value==='place')el('order').value='shows';
   el('order').querySelector('[value=spread]').disabled=hasCorps;
   if(hasCorps&&el('order').value==='spread')el('order').value='place'
  }
  const p=new URLSearchParams();if(current)p.set('judge',names[current]);
  for(const c of controls)if(c.value&&!(c.id==='order'&&c.value==='shows'))p.set(c.id,c.value);
  history.replaceState(null,'','judges.html'+(p.size?'?'+p:''));
  const query=(p.get('q')||'').toLowerCase().replace(/[^a-z0-9]/g,''),corps=p.get('corps');
  const rows=base.filter(r=>r.name.replace(/[^a-z0-9]/g,'').includes(query)&&['year','key','source'].every(k=>!p.has(k)||p.get(k)===r[k])&&(!corps||r.corps.includes(corps)));
  const st=stats(rows,corps),solo=rows.filter(r=>r.source==='solo').length,direct=rows.filter(r=>r.source==='direct').length;
  const info=current?[['Shows',st.shows],['Seasons',st.years],['Finals',st.finals],['Mean score',fmt(st.mean)],corps?['Avg. rank',st.place?.toFixed(2)??'—']:['Avg. spread',fmt(st.spread)],['Agreement',pct(st.agreement)]]:[['Judge names',unique(rows.map(r=>r.name)).length],['Shows',st.shows],['Individual assignments',direct],['Solo captions',solo]];
  el('stats').innerHTML=info.map(([a,b])=>'<div><small>'+a+'</small><strong>'+b.toLocaleString('en-US')+'</strong></div>').join('');
  el('scope').textContent=(current?direct+' individual assignments · '+solo+' solo captions · '+(rows.length-direct-solo)+' assignment only · '+st.comparisons+' paired ranks. ':'')+(solo?'Solo caption totals are proxies. ':'')+'Shared marks are excluded. '+(corps?'Rank and mean refer to '+corps+'. ':'')+'Agreement uses paired individual marks only.';
  el('order') && (el('order').querySelector('[value=place]').disabled=!corps);
  const order=p.get('order')||'shows';
  const items=current?rows:directory(rows,corps,order);
  if(current)trend(rows,corps);
  function show(){
   el('total').textContent=Math.min(limit,items.length)+' of '+items.length;
   const part=items.slice(0,limit);
   const headers=current?['Show','Caption','Source',corps?'Score':'Mean',corps?'Rank':'Spread','Paired judge']:['Judge','Shows','Finals','Mean',corps?'Avg. rank':'Spread','Agreement'];
   el('list').innerHTML=items.length?'<table><thead><tr>'+headers.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+part.map(r=>current?assignment(r,corps):summary(r,corps)).join('')+'</tbody></table>':'<p>No matches. Try another filter.</p>';
   for(const cell of el('list').querySelectorAll('tbody td:not(:first-child)'))cell.dataset.label=headers[cell.cellIndex];
   el('more').hidden=items.length<=limit
  }
  el('more').onclick=()=>{limit+=25;show()};show()
 }
 refresh()
}
function directory(rows,corps,order){
 const bucket=new Map();
 for(const r of rows){if(!bucket.has(r.name))bucket.set(r.name,[]);bucket.get(r.name).push(r)}
 const items=[...bucket].map(([name,list])=>({name,keys:unique(list.map(r=>labels[r.key])),...stats(list,corps)}));
 return items.sort((a,b)=>{
  const alpha=names[a.name].localeCompare(names[b.name]);
  if(order==='name')return alpha;
  if(order==='place'&&corps)return ((a.place??Infinity)-(b.place??Infinity))||alpha;
  return (b[order]??-1)-(a[order]??-1)||alpha
 })
}
function summary(s,corps){
 return '<tr><td>'+person(s.name)+'<small>'+s.keys.join(' · ')+'</small></td><td>'+s.shows+'</td><td>'+s.finals+'</td><td>'+fmt(s.mean)+'<small>'+s.count+' scores</small></td><td>'+(corps?s.place?.toFixed(2)??'—':fmt(s.spread))+'</td><td>'+pct(s.agreement)+(s.comparisons?'<small>'+s.comparisons+' ranks</small>':'')+'</td></tr>'
}
function assignment(r,corps){
 const stat=stats([r],corps);
 return '<tr><td><a href="'+link(r)+'">'+esc(r.title)+'</a><small>'+day(r.date)+' · '+esc(r.city)+(r.division?' · '+esc(r.division):'')+'</small></td><td>'+labels[r.key]+'</td><td>'+sources[r.source]+'</td><td>'+fmt(stat.mean)+'</td><td>'+(corps?stat.place??'—':fmt(r.spread))+'</td><td>'+(r.peer?person(r.peer,false)+'<small>'+pct(stat.agreement)+' match</small>':'—')+'</td></tr>'
}
function trend(rows,corps){
 const box=el('trend');box.innerHTML='';
 const scored=rows.filter(r=>r.marks.length);
 if(!scored.length)return;
 const y=scored[0].year,k=scored[0].key;
 const points=scored.filter(r=>r.year===y&&r.key===k).reverse().map(r=>({r,v:stats([r],corps).mean}));
 const vals=points.map(p=>p.v),lo=Math.floor(Math.min(...vals)-.01),hi=Math.ceil(Math.max(...vals)+.01);
 box.innerHTML='<div class="row"><h2>'+y+' · '+labels[k]+'</h2><span>'+(corps?esc(corps):'Field mean')+' · '+points.length+' assignments</span></div><div id="plot" tabindex="0" role="slider" aria-label="Explore assignment scores"></div><a id="point"></a><small>Latest matching season and caption with scores. Select a point to inspect a show. Lineups vary.</small>';
 const plot=el('plot'),w=Math.max(235,plot.clientWidth),last=points.length-1;
 const x=i=>last?38+(w-55)*i/last:w/2,ypos=v=>141-(v-lo)*125/(hi-lo);
 let svg='<svg aria-hidden="true" viewBox="0 0 '+w+' 162">';
 for(let t=0;t<=2;t++)svg+='<path d="M38 '+(16+62.5*t)+'H'+(w-10)+'" stroke="#dcdff0"/><text x="1" y="'+(21+62.5*t)+'">'+(hi-t*(hi-lo)/2)+'</text>';
 svg+='<polyline fill="none" stroke="#5146ca" stroke-width="2.5" points="'+vals.map((v,i)=>x(i)+','+ypos(v)).join(' ')+'"/>';
 plot.innerHTML=svg+vals.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+ypos(v)+'" r="4" fill="#5146ca"/>').join('')+'<circle id="active" r="7" stroke="white" stroke-width="2" fill="#312290"/></svg>';
 let i;
 function inspect(n){
  i=Math.min(last,Math.max(0,n));const {r,v}=points[i];
  el('active').setAttribute('cx',x(i));el('active').setAttribute('cy',ypos(v));
  el('point').textContent=day(r.date)+' · '+r.title+(r.division?' · '+r.division:'')+' · '+fmt(v);el('point').href=link(r);
  plot.setAttribute('aria-valuenow',i+1);plot.setAttribute('aria-valuetext',el('point').textContent)
 }
 plot.setAttribute('aria-valuemin',1);plot.setAttribute('aria-valuemax',points.length);
 plot.onpointermove=plot.onpointerdown=e=>inspect(Math.round(((e.clientX-plot.getBoundingClientRect().left)*w/plot.clientWidth-38)*last/(w-55)));
 plot.onkeydown=e=>{const n={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:last}[e.key];if(n!=null){e.preventDefault();inspect(n)}};
 inspect(last)
}
fetch('judges.json').then(r=>r.json()).then(setup).catch(err=>{console.error(err);root.innerHTML='<p>Judge data unavailable. <a href="judges.html">Retry</a></p>'})
