;(()=>{
  const standalone=matchMedia('(display-mode: standalone)')
  const menu=document.getElementById('navigation')
  const toggle=document.getElementById('hamburger')
  const buttons=[]
  let promptEvent,installed=false
  function update(){
    const hide=installed||standalone.matches||navigator.standalone
    for(const b of buttons)b.hidden=!!hide
  }
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault()
    promptEvent=event
    if(dialog.open)dialog.querySelector('button').textContent='Install app'
  })
  window.addEventListener('appinstalled',()=>{installed=true;promptEvent=null;update()})
  standalone.addEventListener?.('change',update)

  const dialog=document.createElement('dialog')
  dialog.id='installHelp'
  dialog.setAttribute('aria-labelledby','installTitle')
  dialog.innerHTML='<img src="/icon.svg" width="48" height="48" alt=""><h2 id="installTitle">Install CorpsStats</h2>'+
    '<p><strong>iPhone or iPad</strong><br>Open this site in Safari and tap Share. Choose Add to Home Screen, enable Open as Web App if shown, then tap Add.</p>'+
    '<p><strong>Android</strong><br>Open the Chrome menu and choose Install app or Add to Home screen.</p>'+
    '<p><strong>Computer</strong><br>Look for the install icon in the address bar in Chrome or Edge. In Safari on Mac, choose File → Add to Dock.</p>'+
    '<button type="button">Done</button>'
  document.body.append(dialog)
  dialog.querySelector('button').onclick=()=>{dialog.close();if(promptEvent)install()}
  async function install(){
    if(toggle.getAttribute('aria-expanded')==='true'){
      toggle.setAttribute('aria-expanded','false')
      toggle.focus()
    }
    if(promptEvent){
      const event=promptEvent
      promptEvent=null
      try{
        await event.prompt()
        if((await event.userChoice).outcome==='accepted'){installed=true;update()}
        return
      }catch{ /* Browser instructions remain available if the prompt expired. */ }
    }
    dialog.querySelector('button').textContent='Done'
    dialog.showModal()
  }
  for(const parent of [menu,document.querySelector('footer .wrap'),document.querySelector('.index .hero .actions')]){
    if(!parent)continue
    const button=document.createElement('button')
    button.type='button'
    button.className='installApp'
    button.innerHTML='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>Install app'
    button.onclick=install
    parent.append(button)
    buttons.push(button)
  }
  update()
  const notice=document.createElement('div')
  notice.id='offlineNotice'
  notice.setAttribute('role','status')
  notice.textContent='Offline · Showing saved data. Some seasons may be unavailable.'
  document.querySelector('.top')?.after(notice)
  function connection(){notice.hidden=navigator.onLine}
  connection()
  window.addEventListener('online',connection)
  window.addEventListener('offline',connection)
  if(!('serviceWorker' in navigator))return
  navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).then(reg=>{
    const year=new URLSearchParams(location.search).get('year')
    if(year&&/^\d{4}$/.test(year))reg.active?.postMessage({year})
  }).catch(error=>console.warn('Offline support unavailable',error))
})()
