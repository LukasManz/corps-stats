const favorites=(()=>{
  const key='corpsstats-favorites'
  function read(){
    try{
      const saved=JSON.parse(localStorage.getItem(key)||'[]')
      return new Set(Array.isArray(saved)?saved.filter(n=>typeof n==='string'):[])
    }catch{return new Set()}
  }
  let names=read()
  function sync(){
    document.querySelectorAll('[data-favorite]').forEach(button=>{
      const name=button.dataset.favorite,selected=names.has(name)
      button.setAttribute('aria-pressed',String(selected))
      button.title=(selected?'Remove ':'Add ')+name+(selected?' from':' to')+' My Corps'
    })
  }
  function button(name,label=false){
    const b=document.createElement('button')
    b.type='button'
    b.dataset.favorite=name
    b.className='favorite'
    b.setAttribute('aria-label','Favorite '+name)
    b.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none"><path d="m12 2 3.1 6.45 7.1 1.02-5.14 5.01L18.27 22 12 18.55 5.73 22l1.21-7.52L1.8 9.47l7.1-1.02Z"/></svg>'
    if(label)b.append(name)
    return b
  }
  function refresh(){
    names=read()
    sync()
    window.dispatchEvent(new Event('favoriteschange'))
  }
  document.addEventListener('click',event=>{
    const b=event.target.closest('[data-favorite]')
    if(!b)return
    const name=b.dataset.favorite,next=read()
    if(next.has(name))next.delete(name)
    else next.add(name)
    try{localStorage.setItem(key,JSON.stringify([...next]))}
    catch{alert('Could not save favorites. Allow site storage in this browser and try again.');return}
    refresh()
  })
  window.addEventListener('storage',e=>{if(!e.key||e.key===key)refresh()})
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh()})
  return {button,sync,list:()=>[...names]}
})()
