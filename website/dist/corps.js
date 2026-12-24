const by=id=>document.getElementById(id),main=by('content'),params=new URLSearchParams(location.search);
const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=x=>x.toLocaleString('en-US'),fmt=x=>x.toFixed(3),short=d=>new Date(d+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
const yearsOf=c=>Object.keys(c.years).reverse(),aliases=c=>[...new Set(Object.values(c.years).flat())];
const options=values=>values.map(v=>'<option>'+safe(v)+'</option>').join('');
const route=(name,y)=>'corps.html?name='+encodeURIComponent(name)+'&year='+y;
const normalize=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const titles=c=>c.finals.filter(f=>f[1]===1).length;
function directory(all){
 main.innerHTML='<div class="kicker">Score archive</div><h1>Corps</h1><p>Find a corps to explore its scores, captions and Finals history.</p><div class="filters"><input id="search" type="search" placeholder="Search by corps name" aria-label="Search by corps name"><select id="yearFilter" aria-label="Season"><option value="">All seasons</option>'+options(seasons)+'</select><select id="order" aria-label="Sort corps"><option>Most recent</option><option>Name A–Z</option><option>Most titles</option><option>Highest score</option></select></div><div class="summary" role="status" id="count"></div><div id="cards"></div><button id="more">Show more</button><p class="note">Profiles use archived names. Some former names are grouped together. Coverage includes historical circuits and may be incomplete.</p>';
 const q=by('search'),year=by('yearFilter'),order=by('order');
 const entries=all.map(c=>({...c,terms:[c.name,...aliases(c)].map(normalize),ys:yearsOf(c),wins:titles(c)}));
 const alpha=(a,b)=>a.name.localeCompare(b.name);
 const sorters=[(a,b)=>b.ys[0]-a.ys[0]||b.count-a.count,alpha,(a,b)=>b.wins-a.wins,(a,b)=>b.high-a.high];
 let limit=24;
 function draw(){
 const term=normalize(q.value);
 const list=entries.filter(c=>(!year.value||c.years[year.value])&&c.terms.some(n=>n.includes(term))).sort((a,b)=>sorters[order.selectedIndex](a,b)||alpha(a,b));
 by('count').textContent=num(list.length)+(list.length===1?' matching profile':' matching profiles');
 by('cards').innerHTML=list.slice(0,limit).map(c=>{
 const span=c.ys.length===1?c.ys[0]:c.ys.at(-1)+' – '+c.ys[0];
 return '<a class="card" href="'+route(c.name,year.value||c.ys[0])+'"><strong>'+safe(c.name)+(year.value?' <span class="seasonBadge">'+year.value+'</span>':'')+'</strong><small>'+span+' · '+num(c.count)+' result'+(c.count===1?'':'s')+'</small><div><span>Best score <b>'+fmt(c.high)+'</b></span>'+(c.wins?'<em>'+c.wins+(c.wins===1?' title':' titles')+'</em>':'')+'</div></a>'
 }).join('')||'<p>No matches. Try a different name or season.</p>';
 by('cards').querySelectorAll('.card').forEach((card,i)=>{
   const wrapper=document.createElement('div');
   wrapper.className='starCard';
   card.replaceWith(wrapper);
   wrapper.append(card,favorites.button(list[i].name))
 });
 favorites.sync();
 by('more').hidden=list.length<=limit;
 }
 q.oninput=year.onchange=order.onchange=()=>{limit=24;draw()};
 by('more').onclick=()=>{limit+=24;draw()};draw()
}
function profile(c){
 const ys=yearsOf(c),y=ys.includes(params.get('year'))?params.get('year'):ys[0];
 const stats=[['Championships',titles(c)],['Medals',c.finals.filter(f=>f[1]<=3).length],['Finals appearances',c.finals.length],['Highest score',fmt(c.high)]];
 document.title=c.name+' · '+y+' | CorpsStats';
 main.innerHTML='<a class="back" href="corps.html">All corps</a><div class="row"><h1>'+safe(c.name)+' <span class="seasonBadge">'+y+'</span></h1><label>Season <select id="year">'+options(ys)+'</select></label></div><p>Career · '+ys.length+' season'+(ys.length===1?'':'s')+' · '+num(c.count)+(c.count===1?' result':' results')+(aliases(c).length>1?' · Includes '+aliases(c).filter(n=>n!==c.name).map(safe).join(', '):'')+'</p><div class="stats">'+stats.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div><p class="note">Titles and medals include ties at top-division Finals. Highest score includes all archived shows.</p><div id="seasonView"><p role="status">Loading '+y+' scores…</p></div><h2>Finals history</h2><p>Top-division Finals across all archived seasons.</p><div id="past">'+(c.finals.slice().reverse().map(([yr,p,s])=>'<div class="past"><a href="'+route(c.name,yr)+'">'+yr+'</a><span>Place '+p+'</span><a href="scores.html?year='+yr+'">'+fmt(s)+'</a></div>').join('')||'<p>No top-division Finals results recorded.</p>')+'</div>';
 main.querySelector('h1').append(favorites.button(c.name));
 favorites.sync();
 by('year').value=y;by('year').onchange=()=>location.assign(route(c.name,by('year').value));
 loadSeason(c,y).catch(()=>{by('seasonView').innerHTML='<p>Could not load this season. <a href="scores.html?year='+y+'">Open the score archive</a></p>'})
}
async function loadSeason(c,y){
 const names=c.years[y],panel=by('seasonView');
 const local=fetch('years/'+y+'.json').then(r=>r.json()).then(events=>events.flatMap(e=>e.results.filter(r=>names.includes(r.corps)).map(r=>({id:e.id,name:e.name,location:e.location,date:e.date,division:e.division,...r})))).catch(()=>[]);
 const remote=Promise.all(names.map(n=>requestData('scores/'+y+'?corps='+encodeURIComponent(n)))).then(data=>data.flatMap(d=>d.scores).filter(r=>names.includes(r.corps))).catch(()=>[]);
 const [stored,live]=await Promise.all([local,remote]);
 const rows=stored.slice();
 for(const r of live){
 const i=rows.findIndex(s=>r.id===s.id&&r.corps===s.corps);
 if(i<0)rows.push(r);else rows[i]={...rows[i],...r}
 }
 if(!rows.length)throw Error();
 rows.sort((a,b)=>a.date.localeCompare(b.date));
 archiveNotice(!live.length);
 const labels={overall:'Overall',general_effect:'General Effect',visual:'Visual',music:'Music',color_guard:'Color Guard',visual_analysis:'Visual Analysis',visual_proficiency:'Visual Proficiency',visual_performance:'Visual Performance',visual_ensemble:'Visual Ensemble',brass:'Brass',music_analysis:'Music Analysis',music_ensemble:'Music Ensemble',percussion:'Percussion'};
 const keys=Object.keys(labels).filter(k=>k==='overall'||rows.some(r=>Number.isFinite(r.captions?.[k])));
 panel.innerHTML='<div class="trend"><div class="row"><h2>'+y+' progression</h2><select id="metric" aria-label="Score or caption">'+keys.map(k=>'<option value="'+k+'">'+labels[k]+'</option>').join('')+'</select></div><p id="overview"></p><div id="plot"></div><a id="focusPoint"></a></div><h2>'+y+' competition history</h2><p id="coverage"></p><div id="meets"></div>';
 const metric=by('metric');
 function draw(){
 const k=metric.value;
 const points=rows.map(r=>({...r,value:k==='overall'?r.score:r.captions?.[k],href:'scores.html?year='+y+'&show='+encodeURIComponent(r.id)+(k==='overall'?'':'&caption='+k)})).filter(r=>Number.isFinite(r.value));
 const delta=points.at(-1).value-points[0].value;
 by('overview').textContent='Season high '+fmt(Math.max(...points.map(r=>r.value)))+(points.length>1?' · First to last '+(delta>0?'+':'')+fmt(delta):'');
 by('coverage').textContent=points.length+' of '+rows.length+' results with '+labels[k].toLowerCase()+' scores. Select a show for full results.'+(k==='overall'?'':' Placements are overall.');
 by('meets').innerHTML='<div class="meet head"><span>Date</span><span>Show</span><span>Place</span><span>Score</span></div>'+points.slice().reverse().map(r=>'<a class="meet" href="'+r.href+'"><span>'+short(r.date)+'</span><strong>'+safe(r.name)+'<small>'+safe([r.location!==r.name?r.location:null,r.division].filter(Boolean).join(' · '))+'</small></strong><span>'+r.place+'</span><b>'+fmt(r.value)+'</b></a>').join('');
 chart(points,labels[k])
 }
 metric.onchange=draw;draw()
}
function chart(points,label){
 const plot=by('plot'),focus=by('focusPoint');
 const values=points.map(p=>p.value),low=Math.min(...values),high=Math.max(...values);
 const grid=[.05,.1,.2,.25,.5,1,2,2.5,5,10,20,25,30];
 const step=grid.find(n=>Math.ceil(high/n)-Math.floor(low/n)<=4)||30;
 const top=Math.max(4*step,Math.ceil(high/step)*step);
 const base=top-4*step;
 const w=Math.max(245,plot.clientWidth),left=52,right=w-14,last=points.length-1;
 const x=i=>last?left+i*(right-left)/last:(left+right)/2;
 const y=i=>211-46*(values[i]-base)/step;
 const line=values.map((v,i)=>x(i)+','+y(i)).join(' ');
 let svg='<svg viewBox="0 0 '+w+' 250" aria-hidden="true"><defs><linearGradient id="wash" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#6155e9" stop-opacity=".24"/><stop offset="1" stop-color="#6155e9" stop-opacity=".01"/></linearGradient></defs>';
 for(let i=0;i<5;i++)svg+='<path stroke="#dcdff0" d="M52 '+(211-i*46)+'H'+right+'"/><text x="0" y="'+(215-i*46)+'">'+(base+i*step).toFixed(2)+'</text>';
 if(last)svg+='<polygon fill="url(#wash)" points="'+left+',211 '+line+' '+right+',211"/><polyline points="'+line+'" stroke="#5145d4" stroke-width="2.8" stroke-linejoin="round" fill="none"/>';
 svg+=values.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(i)+'" r="3.7" stroke="#5145d4" stroke-width="2" fill="white"/>').join('');
 const ticks=last?Math.max(1,Math.floor(last/Math.ceil(84*last/(right-left)))):0;
 for(let t=0;t<=ticks;t++){const i=ticks?Math.round(last*t/ticks):0;svg+='<text x="'+x(i)+'" y="239" text-anchor="'+(!ticks?'middle':!t?'start':t===ticks?'end':'middle')+'">'+short(points[i].date)+'</text>'}
 plot.innerHTML=svg+'<circle id="dot" r="6" stroke="white" stroke-width="2" fill="#5145d4"/></svg>';
 plot.tabIndex=0;plot.setAttribute('role','slider');plot.setAttribute('aria-label',label+' by performance');plot.setAttribute('aria-valuemin',1);plot.setAttribute('aria-valuemax',last+1);
 let i;
 function select(n){
 i=Math.max(0,Math.min(n,last));const p=points[i];
 by('dot').setAttribute('cx',x(i));by('dot').setAttribute('cy',y(i));
 focus.textContent=short(p.date)+' · '+p.name+' · '+fmt(p.value);focus.href=p.href;
 plot.setAttribute('aria-valuenow',i+1);plot.setAttribute('aria-valuetext',focus.textContent)
 }
 plot.onpointermove=plot.onpointerdown=e=>select(Math.round(((e.clientX-plot.getBoundingClientRect().left)*w/plot.clientWidth-left)*last/(right-left)));
 plot.onkeydown=e=>{const n={ArrowRight:i+1,ArrowUp:i+1,ArrowLeft:i-1,ArrowDown:i-1,Home:0,End:last}[e.key];if(n!=null){e.preventDefault();select(n)}};
 select(last);
 window.onresize=()=>{if(Math.abs(plot.clientWidth-w)>1)chart(points,label)}
}
fetch('profiles.json').then(r=>r.json()).then(all=>{
 const name=params.get('name'),c=all.find(c=>c.name===name||aliases(c).includes(name));
 if(c)profile(c);else directory(all)
}).catch(()=>main.innerHTML='<p>Profiles unavailable. <a href="corps.html">Try again</a></p>')
