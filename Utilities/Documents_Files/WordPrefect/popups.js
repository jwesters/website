'use strict'
/* Shared controls for WordPrefect's in-page dialogs. Native file access remains user initiated. */
let popupSequence=0
function popupButton(text,cls=''){
 const b=document.createElement('button')
 b.type='button';b.textContent=text;b.className=cls;return b
}
function popupTitle(root,title,close){
 const h=document.createElement('h3')
 h.className='popup-title';h.id='wp-popup-'+(++popupSequence)
 const t=document.createElement('span');t.textContent=title;h.append(t)
 const x=popupButton('×','popup-x');x.setAttribute('aria-label','Close '+title);x.title='Close (Esc / F1)';x.onclick=close;h.append(x)
 root.setAttribute('aria-labelledby',h.id)
 return h
}
function popupCaption(text='Esc / F1  Cancel'){
 const p=document.createElement('div');p.className='popup-hint';p.textContent=text;return p
}
function popupFocusFirst(root){
 const f=root.querySelector('.popup-body input:not([hidden]):not([type=checkbox]),.popup-body textarea,.popup-body .wp-select-button,.popup-body input[type=checkbox]')
 if(f){f.focus();if(f.tagName==='INPUT'&&f.type==='text')f.select()}
 else root.querySelector('.popup-actions button:not(:disabled)')?.focus()
}
function popupCloseLists(root){
 let closed=false
 for(let wrap of root.querySelectorAll('.wp-select.expanded')){wrap.closeList();closed=true}
 return closed
}
function enhancePopup(root){
 for(let s of root.querySelectorAll('select:not([data-enhanced])')){
  s.dataset.enhanced='true';s.hidden=true;s.tabIndex=-1
  const wrap=document.createElement('div');wrap.className='wp-select'
  const trigger=popupButton('','wp-select-button')
  const name=s.parentElement?.firstChild?.textContent?.trim()||s.name
  trigger.setAttribute('role','combobox');trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-label',name)
  const list=document.createElement('div');list.className='wp-select-list';list.id='wp-choices-'+(++popupSequence);list.hidden=true;list.setAttribute('role','listbox');list.setAttribute('aria-label',name)
  trigger.setAttribute('aria-controls',list.id)
  const options=[...s.options]
  let active=s.selectedIndex,typed='',typedAt=0
  const items=options.map((o,i)=>{
   let b=popupButton(o.textContent,'wp-option');b.id=list.id+'-'+i;b.tabIndex=-1;b.setAttribute('role','option');b.disabled=o.disabled
   b.onpointerdown=e=>e.preventDefault()
   b.onclick=e=>{e.stopPropagation();choose(i)}
   list.append(b);return b
  })
  function sync(){
   trigger.textContent=options[s.selectedIndex]?.textContent||'Choose…'
   items.forEach((b,i)=>b.setAttribute('aria-selected',String(i===s.selectedIndex)))
  }
  function highlight(i){
   if(!items.length)return
   active=Math.max(0,Math.min(items.length-1,i))
   for(let [j,b] of items.entries())b.classList.toggle('highlight',j===active)
   trigger.setAttribute('aria-activedescendant',items[active].id)
   if(!list.hidden)items[active].scrollIntoView({block:'nearest'})
  }
  function choose(i){
   if(options[i]&&!options[i].disabled){s.selectedIndex=i;sync();s.dispatchEvent(new Event('change',{bubbles:true}))}
   wrap.closeList();trigger.focus()
  }
  wrap.closeList=()=>{wrap.classList.remove('expanded');list.hidden=true;trigger.setAttribute('aria-expanded','false');trigger.removeAttribute('aria-activedescendant');typed=''}
  function open(){popupCloseLists(root);wrap.classList.add('expanded');list.hidden=false;trigger.setAttribute('aria-expanded','true');highlight(Math.max(0,s.selectedIndex))}
  trigger.onclick=e=>{e.preventDefault();e.stopPropagation();list.hidden?open():wrap.closeList()}
  trigger.onkeydown=e=>{
   const k=e.key
   if(k==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();wrap.closeList();return}
   if(k==='Tab'){wrap.closeList();return}
   if(k==='Enter'||k===' '){e.preventDefault();e.stopPropagation();if(list.hidden)open();else choose(active);return}
   if(['ArrowDown','ArrowUp','Home','End','PageDown','PageUp'].includes(k)){
    e.preventDefault();e.stopPropagation()
    const wasHidden=list.hidden;if(wasHidden)open()
    highlight(k==='Home'?0:k==='End'?items.length-1:active+(wasHidden?0:k==='ArrowDown'?1:k==='ArrowUp'?-1:k==='PageDown'?5:-5));return
   }
   if(k.length===1&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&k!==' '){
    e.preventDefault();if(list.hidden)open()
    if(Date.now()-typedAt>700)typed='';typed+=k.toLowerCase();typedAt=Date.now()
    let i=options.findIndex(o=>o.textContent.trim().toLowerCase().startsWith(typed))
    if(i<0){typed=k.toLowerCase();i=options.findIndex(o=>o.textContent.trim().toLowerCase().startsWith(typed))}
    if(i>=0)highlight(i)
   }
  }
  trigger.onblur=()=>setTimeout(()=>{if(!wrap.contains(document.activeElement))wrap.closeList()},0)
  wrap.append(trigger,list);s.after(wrap);s.addEventListener('change',sync);sync()
 }
 for(let input of root.querySelectorAll('input[data-color]')){
  const wrap=document.createElement('div');wrap.className='wp-colors'
  const preview=document.createElement('span');preview.className='wp-color-preview';preview.setAttribute('aria-hidden','true')
  const colours=['#000000','#0000a8','#008000','#008080','#800000','#800080','#808000','#c0c0c0','#808080','#5555ff','#55ff55','#55ffff','#ff5555','#ff55ff','#ffff55','#ffffff']
  function update(){let valid=/^#[0-9a-f]{6}$/i.test(input.value);preview.style.background=valid?input.value:'transparent';input.setAttribute('aria-invalid',String(!valid));for(const b of wrap.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.color===input.value.toLowerCase()))}
  for(let c of colours){
   const b=popupButton('','wp-swatch');b.dataset.color=c;b.style.background=c;b.title=c;b.setAttribute('aria-label','Set '+c);b.onclick=()=>{input.value=c;update()};wrap.append(b)
  }
  input.after(preview,wrap);input.addEventListener('input',update);update()
 }
 root.onclick=e=>{if(!e.target.closest('.wp-select'))popupCloseLists(root)}
}
function validPopupFields(root){
 for(let input of root.querySelectorAll('input[data-color]')){
  if(!/^#[0-9a-f]{6}$/i.test(input.value)){const msg=root.querySelector('.popup-error');if(msg){msg.textContent='Enter a colour as #RRGGBB or select a swatch.';msg.hidden=false}input.focus();return false}
 }
 return true
}
function themedDecision(title,message,onYes,yes='Discard changes',no='Keep editing'){
 const root=$('#decision')
 if(root.open)return
 const previous=document.activeElement
 function dismiss(){root.close();previous?.focus()}
 root.replaceChildren(popupTitle(root,title,dismiss))
 const body=document.createElement('div');body.className='popup-body';body.textContent=message;root.append(body)
 const actions=document.createElement('div');actions.className='popup-actions'
 const keep=popupButton(no,'popup-primary'),discard=popupButton(yes,'popup-danger')
 keep.onclick=dismiss;discard.onclick=()=>{root.close();onYes()}
 actions.append(keep,discard);root.append(actions,popupCaption('Esc / F1  '+no));root.showModal();keep.focus()
 root.oncancel=e=>{e.preventDefault();dismiss()}
 root.onkeydown=e=>{if(e.key==='F1'){e.preventDefault();e.stopPropagation();dismiss()}}
}
function fileDropDialog(title,description,inputId,handle){
 modal(title,'<p>'+esc(description)+'</p><div class="wp-drop" tabindex="0" role="button" aria-label="Browse files">Drop a file here<br><span>or choose Browse…</span></div>',{Browse:()=>$('#'+inputId).click()})
 const box=dlg.querySelector('.wp-drop')
 const browse=()=>{dlg.close();focusEd();$('#'+inputId).click()}
 box.onclick=browse;box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();browse()}}
 box.ondragover=e=>{e.preventDefault();box.classList.add('dragging')}
 box.ondragleave=()=>box.classList.remove('dragging')
 box.ondrop=e=>{e.preventDefault();const file=e.dataTransfer.files[0];if(!file)return;dlg.close();focusEd();handle(file)}
}
