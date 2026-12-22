const el=id=>document.getElementById(id),pick=el('pick');
const escapeHTML=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const scores=y=>'scores.html?year='+y;
async function browse(){
const online=await catalog();
let revision=0;
async function update(y){
 try{
  if(!online)throw Error();
  const e=await getShow(y);
  if(e.results.length<2)throw Error();
  finals[y]=[e.location,e.results.map(r=>[r.place,r.corps,r.score]).sort((a,b)=>b[2]-a[2])];
  return true
 }catch{return false}
}
const decades=[...new Set(seasons.map(y=>y.slice(0,3)+'0s'))];
async function leaders(){
 const y=pick.value,token=++revision;
 el('full').href=scores(y);
 function draw(){
 if(!finals[y]){el('venue').textContent='Finals unavailable';el('results').replaceChildren();return}
 const [venue,rows]=finals[y];
 el('venue').textContent=venue+' · '+y+' World Championship Finals';
 el('results').innerHTML=rows.slice(0,5).map(([rank,name,score])=>'<div class="standing"><span>'+rank+'</span><strong>'+profileLink(name,y)+'</strong><b>'+score.toFixed(3)+'</b></div>').join('');
 }
 draw();
 const ok=await update(y);
 if(token===revision){draw();archiveNotice(!ok)}
}
async function display(d){
 for(const btn of el('decades').children)btn.setAttribute('aria-pressed',btn.textContent===d);
 const list=seasons.filter(y=>y.startsWith(d.slice(0,3)));
 if(pick){
 el('years').innerHTML=list.map(y=>'<a href="'+scores(y)+'">'+y+'</a>').join('');
 }else{
 const token=++revision;
 function draw(){
 el('champions').innerHTML='<div class="champ headrow"><span>Year</span><span>Champion</span><span class="runner">Runner-up</span><span>Score</span><span>Margin</span></div>'+list.map(y=>{
 if(!finals[y])return '<a class="champ" href="'+scores(y)+'">'+y+' · Browse shows</a>';
 const [,rows]=finals[y],names=rows.filter(r=>r[0]===1).map(r=>profileLink(r[1],y)).join(' &amp; ');
 const tied=rows[1][0]===1;
 const margin=tied?'Tie':((Math.round(rows[0][2]*1000)-Math.round(rows[1][2]*1000))/1000).toFixed(3);
 return '<div class="champ"><b><a href="'+scores(y)+'">'+y+'</a></b><strong>'+names+'</strong><span class="runner">'+(tied?'—':profileLink(rows[1][1],y))+'</span><b><a href="'+scores(y)+'">'+rows[0][2].toFixed(3)+'</a></b><a href="'+scores(y)+'" class="margin">'+margin+'</a></div>'
 }).join('')
 }
 draw();
 const ok=await Promise.all(list.map(update));
 if(token===revision){draw();archiveNotice(ok.includes(false))}
 }
}
for(const d of decades){
 const btn=document.createElement('button');btn.textContent=d;
 btn.onclick=()=>{display(d);if(!pick)history.replaceState(null,'','?decade='+d)};
 el('decades').append(btn)
}
if(pick){pick.replaceChildren(...seasons.map(y=>new Option(y,y)));pick.onchange=leaders;leaders()}
const selected=new URLSearchParams(location.search).get('decade');
display(decades.includes(selected)?selected:decades[0])

}
browse()
