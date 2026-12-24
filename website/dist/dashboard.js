const dash=id=>document.getElementById(id)
const yearPicker=dash('dashYear'),query=dash('pick'),grid=dash('favoritesGrid')
const fmt=n=>n.toFixed(3)
const day=date=>new Date(date+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})
const clean=s=>s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'')
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let profiles,stats,request=0
function seasonStats(profiles,events,year){
  const aliases=new Map(),rows=new Map()
  for(const p of profiles){
    for(const name of p.years[year]||[])aliases.set(name,p.name)
  }
  for(const event of events.slice().sort((a,b)=>a.date.localeCompare(b.date))){
    for(const result of event.results){
      const name=aliases.get(result.corps)||result.corps
      if(!Number.isFinite(result.score))continue
      if(!rows.has(name))rows.set(name,{shows:[],best:-Infinity})
      const entry=rows.get(name)
      entry.shows.push({event,score:result.score})
      entry.best=Math.max(entry.best,result.score)
    }
  }
  const highs=[...rows.values()].map(r=>r.best).sort((a,b)=>b-a)
  for(const entry of rows.values())entry.rank=highs.indexOf(entry.best)+1
  return rows
}
function chart(shows,i){
  if(shows.length<2)return '<p>One result so far</p>'
  const scores=shows.map(r=>r.score),min=Math.min(...scores),max=Math.max(...scores)
  const points=scores.map((v,j)=>[5+j*390/(scores.length-1),max===min?45:84-76*(v-min)/(max-min)])
  const last=points.at(-1)
  return '<svg class="spark" role="img" aria-label="Score progression from '+fmt(scores[0])+' to '+fmt(scores.at(-1))+' over '+scores.length+' shows" viewBox="0 0 400 96" preserveAspectRatio="none">'+
    '<defs><linearGradient id="wash'+i+'" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>'+
    '<path d="M5 46H395" stroke="currentColor" stroke-dasharray="4 4" opacity=".18"/>'+
    '<polygon fill="url(#wash'+i+')" points="5,96 '+points.join(' ')+' 395,96"/>'+
    '<polyline points="'+points.join(' ')+'" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" fill="none" vector-effect="non-scaling-stroke"/>'+
    '<circle cx="'+last[0]+'" cy="'+last[1]+'" r="4" fill="currentColor"/></svg>'+
    '<div class="range"><span>'+day(shows[0].event.date)+'</span>'+shows.length+' shows<span>'+day(shows.at(-1).event.date)+'</span></div>'
}
function card(p,i){
  const name=p.name,year=yearPicker.value,row=stats.get(name),article=document.createElement('article')
  const href='corps.html?name='+encodeURIComponent(name)+'&year='
  const lastYear=Object.keys(p.years).at(-1)
  article.innerHTML='<div class="cardTitle"><h2><a href="'+href+(row?year:lastYear)+'">'+escapeText(name)+'</a> <span class="seasonBadge">'+year+'</span></h2></div>'
  article.firstChild.append(favorites.button(name))
  if(!row){
    article.insertAdjacentHTML('beforeend','<p>No archived results for '+year+'.</p><a href="'+href+lastYear+'">View '+lastYear+' season →</a>')
    return article
  }
  const {shows,best,rank}=row,latest=shows.at(-1),prev=shows.at(-2)
  const delta=prev?Math.round((latest.score-prev.score)*1000)/1000:0
  const change=prev?'<span class="'+(delta>0?'up':delta<0?'down':'')+'">'+(delta>0?'+':'')+fmt(delta)+' vs. previous</span>':'First result'
  const links=shows.slice(-3).reverse().map(({event:e,score})=>{
    const recap=!!(e.judges||e.assignments||e.historicalCaptions)
    const url='scores.html?year='+year+'&show='+encodeURIComponent(e.id)+(recap?'&view=recap':'')
    return '<a class="recent" href="'+url+'"><time>'+day(e.date)+'</time><span>'+escapeText(e.name)+'</span><b>'+fmt(score)+'</b><span>'+(recap?'Recap':'Scores')+' ↗</span></a>'
  }).join('')
  article.insertAdjacentHTML('beforeend','<div class="numbers"><div>Latest score<strong>'+fmt(latest.score)+'</strong>'+change+'</div>'+
    '<div>Season high<strong>'+fmt(best)+'</strong>Rank #'+rank+' of '+stats.size+'</div></div>'+
    chart(shows,i)+'<h3>Recent shows</h3>'+links)
  return article
}
function suggest(){
  const term=clean(query.value),container=dash('choices')
  container.replaceChildren()
  const results=profiles.filter(p=>term?p.search.some(s=>s.includes(term)):stats.has(p.name))
    .sort((a,b)=>(clean(b.name)===term)-(clean(a.name)===term)||(stats.get(b.name)?.best??-1)-(stats.get(a.name)?.best??-1))
  const limit=term?12:grid.children.length?0:8
  for(const p of results.slice(0,limit))container.append(favorites.button(p.name,true))
  if(!results.length)container.textContent='No matches. Try another name.'
  favorites.sync()
}
function render(){
  if(!stats)return
  const saved=favorites.list().map(name=>profiles.find(p=>p.name===name)).filter(Boolean)
  grid.replaceChildren(...saved.map(card))
  dash('rankNote').hidden=!saved.length
  dash('dashStatus').textContent=saved.length?'':'Choose a favorite to get started'
  dash('picker').hidden=false
  suggest()
}
async function read(file){
  const r=await fetch(file+'.json')
  if(!r.ok)throw Error()
  return r.json()
}
async function load(){
  const id=++request,year=yearPicker.value
  dash('seasonHeading').textContent=year+' SEASON'
  stats=null
  dash('dashStatus').textContent='Loading '+year+' scores…'
  dash('picker').hidden=dash('rankNote').hidden=true
  grid.replaceChildren()
  try{
    const [people,events]=await Promise.all([profiles||read('profiles'),read('years/'+year)])
    if(id!==request)return
    profiles=profiles||people.map(p=>({...p,search:[p.name,...Object.values(p.years).flat()].map(clean)}))
    stats=seasonStats(profiles,events,year)
    render()
  }catch{
    if(id===request)dash('dashStatus').innerHTML='Could not load this season. <a href="?year='+year+'">Retry</a>'
  }
}
yearPicker.replaceChildren(...seasons.map(y=>new Option(y,y)))
const initialYear=new URLSearchParams(location.search).get('year')
if(seasons.includes(initialYear))yearPicker.value=initialYear
yearPicker.onchange=()=>{
  history.replaceState(null,'','?year='+yearPicker.value)
  load()
}
query.oninput=suggest
window.addEventListener('favoriteschange',()=>{
  if(query.value){query.value='';query.focus()}
  render()
})
load()
