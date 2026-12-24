const toggle=document.getElementById('hamburger');
toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){toggle.click();toggle.focus()}});

// Keep the indicator aligned with the selected button as fonts and layouts change.
function slidingSelection(group) {
  let selected, frame;
  function position() {
    const next = group.querySelector('button[aria-pressed="true"]');
    if (!next || !next.offsetWidth) return;
    const moving = selected && selected !== next;
    if (!moving) group.classList.remove('sliding');
    else group.classList.add('sliding');
    const style = group.style;
    style.setProperty('--pill-x', next.offsetLeft + 'px');
    style.setProperty('--pill-y', next.offsetTop + 'px');
    style.setProperty('--pill-width', next.offsetWidth + 'px');
    style.setProperty('--pill-height', next.offsetHeight + 'px');
    group.classList.add('has-pill');
    selected = next;
  }
  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(position);
  }
  new MutationObserver(records => {
    if (records.some(r => r.type === 'childList' || r.oldValue !== r.target.getAttribute('aria-pressed'))) schedule();
  }).observe(group, {childList:true,subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['aria-pressed']});
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(group);
  window.addEventListener('resize',schedule);
  document.fonts?.ready.then(schedule);
  schedule();
}
document.querySelectorAll('.tools nav, #decades').forEach(slidingSelection);

// Archive search is scoped so it can coexist with each page's own filters.
;(()=>{
  const theme=document.getElementById('theme')
  const icon='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/></svg>'
  const trigger=document.createElement('button')
  trigger.id='archiveSearch'
  trigger.type='button'
  trigger.setAttribute('aria-label','Search archive')
  trigger.setAttribute('aria-haspopup','dialog')
  trigger.setAttribute('aria-keyshortcuts','Control+k Meta+k')
  trigger.title='Search archive ('+(/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl+')+'K)'
  trigger.innerHTML=icon
  theme.before(trigger)

  const dialog=document.createElement('dialog')
  dialog.id='archiveFinder'
  dialog.setAttribute('aria-label','Search the archive')
  dialog.innerHTML='<div class="finderBar">'+icon+
    '<input autofocus type="search" role="combobox" aria-label="Search corps, seasons, shows and judges" placeholder="Corps, seasons, shows, judges…" autocomplete="off" aria-autocomplete="list" aria-expanded="true" aria-controls="finderList">'+
    '<button type="button" aria-label="Close search">×</button></div>'+
    '<div class="finderStatus" role="status"></div><div id="finderList" role="listbox" aria-label="Search results"></div>'+
    '<div class="finderHelp">↑ ↓ Navigate &nbsp; · &nbsp; Enter to open &nbsp; · &nbsp; Esc to close</div>'
  document.body.append(dialog)
  const input=dialog.querySelector('input'),list=dialog.querySelector('#finderList')
  const status=dialog.querySelector('.finderStatus')
  const normalize=s=>s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f.'’]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
  const titles={Finals:'DCI World Championship Finals',Prelims:'DCI World Championship Prelims',Semifinals:'DCI World Championship Semifinals','San Antonio':'DCI Southwestern Championship',Atlanta:'DCI Southeastern Championship'}
  const url=(page,params)=>page+'.html?'+new URLSearchParams(params)
  function prepare({seasons,corps,judges,shows}){
    const rows=[]
    function add(type,title,years,extra,link,priority=0,detail=''){
      rows.push({type,title,years,link,priority,detail,key:normalize(title),text:normalize(title+' '+extra)})
    }
    for(const year of seasons)add('Season',year+' season',[year],'',()=>url('scores',{year}),100,'Finals standings')
    for(const [name,years,aliases,count] of corps)
      add('Corps',name,years,aliases.join(' '),y=>url('corps',{name,...y}),Math.min(count,999)/1000)
    for(const [judge,years] of judges)
      add('Judge',judge,years,'',y=>url('judges',{judge,...y}))
    for(const [show,date,name,city,division] of shows){
      const year=date.slice(0,4)
      add('Show',titles[name]||name,[year],[name,city,division,date].join(' '),
        ()=>url('scores',{year,show}),name==='Finals'?2:0,
        [date,city!==name?city:'',division==='Historical'?'':division].filter(Boolean).join(' · '))
    }
    return rows
  }
  let index,loading,results=[],active=-1
  function search(){
    if(!index)return
    const q=normalize(input.value)
    const year=q.match(/\b(?:19|20)\d{2}\b/)?.[0]
    const phrase=year?q.replace(year,'').replace(/ +/g,' ').trim():q
    const tokens=phrase.split(' ')
    const matches=[]
    for(const row of index){
      if(year&&!row.years.includes(year))continue
      if(!phrase&&row.type!=='Season'&&(!year||row.type!=='Show'))continue
      if(!tokens.every(t=>row.text.includes(t)))continue
      const rank=row.type==='Show'?row.priority:(row.key===phrase?10:row.key.startsWith(phrase)?5:row.key.includes(phrase)?3:0)+row.priority
      matches.push({row,rank})
    }
    matches.sort((a,b)=>b.rank-a.rank)
    results=matches.map(m=>m.row)
    list.replaceChildren()
    list.scrollTop=0
    active=-1
    input.removeAttribute('aria-activedescendant')
    status.textContent=!q?'Browse seasons · Try “2014 Blue Devils”':!results.length?'No matches. Try a different name, city or season.':results.length+' result'+(results.length===1?'':'s')
    appendResults()
    if(results.length)select(0)
  }
  function appendResults(){
    const end=Math.min(results.length,list.children.length+40)
    for(let i=list.children.length;i<end;i++){
      const {type,title,years,detail,link}=results[i]
      const year=normalize(input.value).match(/\b(?:19|20)\d{2}\b/)?.[0]
      const a=document.createElement('a')
      a.id='finderItem'+i
      a.href=link(year?{year}:{})
      a.tabIndex=-1
      a.setAttribute('role','option')
      a.setAttribute('aria-selected','false')
      const label=document.createElement('span'),meta=document.createElement('small'),tag=document.createElement('b')
      label.textContent=title
      meta.textContent=detail||year||[...new Set([years[0],years.at(-1)])].join(' – ')
      label.append(meta)
      tag.textContent=type
      a.append(label,tag)
      list.append(a)
    }
  }
  function select(i){
    if(i<0||i>=results.length)return
    if(i>=list.children.length)appendResults()
    list.children[active]?.setAttribute('aria-selected','false')
    const item=list.children[i]
    item.setAttribute('aria-selected','true')
    input.setAttribute('aria-activedescendant',item.id)
    item.scrollIntoView({block:'nearest'})
    active=i
  }
  list.onscroll=()=>{
    if(list.scrollTop+list.clientHeight>=list.scrollHeight-90)appendResults()
  }
  input.oninput=search
  input.onkeydown=e=>{
    if(e.isComposing)return
    if(e.key==='Escape'){e.preventDefault();dialog.close();return}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault()
      select(active+(e.key==='ArrowDown'?1:-1))
    }else if(e.key==='Enter'&&active>=0){
      e.preventDefault()
      list.children[active].click()
    }
  }
  async function open(){
    toggle.setAttribute('aria-expanded','false')
    if(!dialog.open)dialog.showModal()
    input.focus()
    input.select()
    if(index)return search()
    if(loading)return
    loading=true
    status.textContent='Loading archive…'
    try{
      const response=await fetch('search-index.json')
      if(!response.ok)throw Error()
      index=prepare(await response.json())
      search()
    }catch{
      status.textContent='Search unavailable. Close and reopen to retry.'
    }finally{loading=false}
  }
  trigger.onclick=open
  dialog.querySelector('button').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
      e.preventDefault()
      open()
    }
  })
})()
