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
