const get=id=>document.getElementById(id),era=get('era'),record=get('record'),caption=get('caption');
const types={
 scores:{finals:'Finals only',all:'All shows'},
 finals:{close:'Closest finishes',wide:'Largest victories',other:'Highest non-winning scores',jump:'Biggest placement gains',titles:'Most championships',medals:'Most medals',appearances:'Most Finals appearances'},
 runs:{run:'Consecutive championships',streak:'Consecutive Finals appearances',perfect:'Most unbeaten seasons',unbeaten:'Unbeaten seasons by contest count'}
};
const notes={
 close:'First and second scores, including shared titles.',wide:'Winning margin over the runner-up. Tied titles are excluded.',
 other:'Top-division Finals scores by corps that finished below first place.',
 jump:'Places gained by corps that appeared in consecutive editions of Finals.',
 titles:'Each co-champion receives one title.',medals:'Finishes in the top three, including ties.',appearances:'Number of top-division Finals appearances.',
 run:'Consecutive editions of Finals won, including shared titles.',streak:'Consecutive appearances in top-division Finals.',
 perfect:'Championship seasons with no recorded loss in at least ten contested fields.',
 unbeaten:'Champions with at least ten contested fields and no recorded losses. Coverage may be incomplete.'
};
const metrics={overall:'Overall',general_effect:'General Effect',visual:'Visual',music:'Music',brass:'Brass',color_guard:'Color Guard',percussion:'Percussion',visual_proficiency:'Visual Proficiency',visual_analysis:'Visual Analysis',music_analysis:'Music Analysis',ge1:'General Effect 1',ge2:'General Effect 2',music_ensemble:'Music Ensemble',visual_performance:'Visual Performance',visual_ensemble:'Visual Ensemble'};
const params=new URLSearchParams(location.search),buttons=[...document.querySelectorAll('[data-group]')];
let group='scores',data={},limit=10,version=0;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const score=n=>(n/1000).toFixed(3);
const eventLink=(y,label=y,id='',key='overall')=>'<a href="scores.html?year='+y+(id?'&amp;show='+encodeURIComponent(id):'')+(key==='overall'?'':'&amp;caption='+key)+'">'+esc(label)+'</a>';
function setGroup(g,k){
 group=g;
 buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===g)));
 record.replaceChildren(...Object.entries(types[g]).map(([v,n])=>new Option(n,v)));
 if(Object.hasOwn(types[g],k))record.value=k;
 caption.hidden=g!=='scores';
}
function setupMetrics(preferred){
 const list=Object.entries(metrics).filter(([k])=>data[record.value+'/'+k]);
 caption.replaceChildren(...list.map(([k,label])=>new Option(label,k)));
 if(list.some(([k])=>k===preferred))caption.value=preferred
}
function cards(){
 const [best,corps,y]=data['finals/overall'].rows[0], [count,champ]=data.titles.rows[0];
 const tight=data.close.rows.find(r=>r[0]>0);
 const highlights=[['Finals high',score(best),corps+' · '+y,'scores','finals'],['Closest outright win',score(tight[0]),tight[1]+' · '+tight[2],'finals','close'],['Most titles',count,data.titles.rows.filter(r=>r[0]===count).map(r=>r[1]).join(' & '),'finals','titles']];
 get('highlights').replaceChildren(...highlights.map(([label,value,info,g,k])=>{
 const b=document.createElement('button');
 b.innerHTML='<span>'+label+'</span><strong>'+value+'</strong><span>'+esc(info)+'</span>';
 b.onclick=()=>{setGroup(g,k);setupMetrics('overall');reset();get('title').focus({preventScroll:true})};
 return b
 }))
}
function render(){
 const k=record.value,isScore=group==='scores',metric=isScore?caption.value:'overall';
 const table=data[isScore?k+'/'+metric:k],rows=table?.rows||[];
 const url=new URLSearchParams({era:era.value,group,record:k});
 if(isScore)url.set('caption',metric);
 history.replaceState(null,'','?'+url);
 get('title').textContent=isScore?(metric==='overall'?'Highest scores':'Highest scores in '+metrics[metric]):types[group][k];
 get('note').textContent=isScore?table.total.toLocaleString('en-US')+' recorded scores · '+(k==='finals'?'Top-division Finals':'All archived divisions and circuits')+(caption.options.length===1?'. Only overall scores are available for this selection.':metric==='overall'?'':'. Only reported captions are included. Scales vary by year.'):notes[k]+(['run','streak','jump'].includes(k)?' Years without Finals are skipped.':'');
 const margin=['close','wide'].includes(k),aggregate=['titles','medals','appearances','perfect'].includes(k),run=['run','streak'].includes(k);
 const headings=margin?['Finalists','Year','Scores','Margin']:aggregate?['Corps','Most recent','Seasons','Total']:run?['Corps','Start','End','Finals']:k==='jump'?['Corps','Years','Placement','Gain']:k==='unbeaten'?['Corps','Year','Finals result','Contests']:['Corps','Year','Show','Score'];
 let rank=0;
 const shown=rows.filter((r,i)=>i<limit||r[0]===rows[limit-1][0]);
 const body=shown.map(([v,n,y,a,b,c,d,p],i)=>{
 if(!i||rows[i-1][0]!==v)rank=i+1;
 let name=profileLink(n,y),year=eventLink(y),detail='',value=v;
 if(margin){name+='<small>'+profileLink(a,y)+'</small>';detail=b.toFixed(3)+' / '+c.toFixed(3);value=v?score(v):'Tie'}
 else if(aggregate){detail=a.length>4?'<details><summary>View years</summary>'+a.map(x=>eventLink(x)).join(', ')+'</details>':a.map(x=>eventLink(x)).join(', ')}
 else if(run){year=eventLink(a);detail=eventLink(y)}
 else if(k==='jump'){year=eventLink(a)+' – '+year;detail=b+' to '+c;value='+'+v}
 else if(k==='unbeaten'){detail='Champion'}
 else{detail=eventLink(y,a==='Finals'?'Finals':a,c,metric)+'<small>'+new Date(b+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})+(d&&d!=='Historical'?' · '+esc(d):'')+'</small>';value=score(v);year=eventLink(y,y,c,metric)}
 return '<tr><td>'+rank+'</td><th scope="row">'+name+'</th><td>'+year+'</td><td>'+detail+'</td><td data-label="'+headings[3]+'">'+value+'</td></tr>'
 }).join('');
 get('results').innerHTML=rows.length?'<table aria-labelledby="title"><thead><tr><th>Rank</th>'+headings.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>':'<p>No qualifying results for this era. Try all years.</p>';
 const more=get('more');more.hidden=shown.length>=rows.length;more.textContent='Show all '+rows.length+' ranked entries';
}
function reset(){limit=10;render()}
async function load(preferred){
 const token=++version;
 get('content').setAttribute('aria-busy','true');get('content').querySelector('.tools').inert=true;
 try{
 const r=await fetch('records-'+era.value+'.json');if(!r.ok)throw Error();
 const next=await r.json();if(token!==version)return;
 data=next;cards();setupMetrics(preferred);reset()
 }catch(e){if(token===version){get('results').replaceChildren();get('highlights').replaceChildren();get('more').hidden=true;get('note').textContent='Could not load records. Refresh to try again.';console.error(e)}}
 finally{if(token===version){get('content').removeAttribute('aria-busy');get('content').querySelector('.tools').inert=false}}
}
buttons.forEach(b=>b.onclick=()=>{if(b.dataset.group!==group){setGroup(b.dataset.group);setupMetrics('overall');reset()}});
era.onchange=()=>load(caption.value);
record.onchange=()=>{setupMetrics(caption.value);reset()};
caption.onchange=reset;
get('more').onclick=()=>{limit=Infinity;render()};
if([...era.options].some(o=>o.value===params.get('era')))era.value=params.get('era');
setGroup(Object.hasOwn(types,params.get('group'))?params.get('group'):'scores',params.get('record'));
load(params.get('caption'));
