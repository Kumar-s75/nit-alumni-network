const $=selector=>document.querySelector(selector)
const samples=[
 ['Ananya Rao','Product Designer','Figma','Rourkela',true],
 ['Kabir Sharma','Software Engineer','Google','Tiruchirappalli (Trichy)',true],
 ['Meera Nair','Data Scientist','Microsoft','Calicut',false],
 ['Rohan Das','Product Manager','Swiggy','Warangal',true],
 ['Isha Kapoor','UX Researcher','Adobe','Delhi',false],
 ['Dev Kumar','Backend Engineer','Atlassian','Silchar',true]
].map(([name,role,company,campus,open])=>({name,role,company,campus,open}))
const form=$('#profile'), modal=$('#modal')
let mine=JSON.parse(localStorage.getItem('nit-profile')||'null')
function append(parent,tag,text){
 const el=document.createElement(tag)
 el.textContent=text
 parent.append(el)
 return el
}
function show(title,edit){
 $('#heading').textContent=title
 form.hidden=!edit
 $('#draft').hidden=edit
 modal.showModal()
}
function render(){
 const cards=$('#cards')
 cards.replaceChildren()
 const q=$('#search').value.trim().toLowerCase()
 for(const p of mine?[mine,...samples]:samples){
  if($('#campus').value && p.campus!==$('#campus').value)continue
  if($('#available').checked&&!p.open)continue
  if(![p.name,p.company,p.role,p.campus].join(' ').toLowerCase().includes(q))continue
  const card=append(cards,'article','')
  append(card,'b',p.name.split(/\s+/).map(v=>v[0]).slice(0,2).join('').toUpperCase())
  append(card,'small',p===mine?'MY PROFILE':'SAMPLE')
  append(card,'h3',p.name)
  append(card,'p',p.role+' at '+p.company)
  append(card,'p','NIT '+p.campus)
  append(card,'strong',p.open?'Open to referrals':'Career advice')
  if(p===mine){
   if(valid(p.url))external(card,'View LinkedIn',p.url)
  }else append(card,'button','Draft '+(p.open?'referral request':'introduction')).onclick=()=>{
   $('#copy').textContent='Copy draft'
   $('textarea').value='Hi '+p.name.split(' ')[0]+', I’m [name] from NIT [campus]. '+(p.open?'I’m applying for [role] at '+p.company+' ([job link]). My experience in [skill] matches the role. Would you be comfortable referring me?':'Could I ask you about your experience as a '+p.role+' at '+p.company+'?')+' Thank you!'
   show('Message '+p.name,false)
  }
 }
 if(!cards.children.length)append(cards,'p','No matches. Try another campus or clear your search.')
 $('#join').textContent=mine?'Edit my profile':'Add my profile'
}
function valid(url){return /^https:\/\/(www\.)?linkedin\.com\/in\/[\w-]+\/?$/i.test(url)}
function external(parent,label,url){
 const a=append(parent,'a',label)
 a.href=url;a.target='_blank';a.rel='noopener noreferrer'
}
$('#join').onclick=()=>{
 form.reset()
 if(mine)for(const k of ['name','role','company','campus','url'])form.elements.namedItem(k).value=mine[k]
 form.elements.namedItem('open').checked=!!mine?.open
 $('#remove').hidden=!mine
 show($('#join').textContent,true)
}
$('#close').onclick=()=>modal.close()
$('#remove').onclick=()=>{
 if(!confirm('Remove your local profile?'))return
 localStorage.removeItem('nit-profile');mine=null;modal.close();render()
}
form.onsubmit=e=>{
 e.preventDefault()
 const data=Object.fromEntries(new FormData(form))
 if(!valid(data.url))return alert('Enter a LinkedIn profile URL ending in /in/your-name')
 mine={...data,open:!!data.open}
 localStorage.setItem('nit-profile',JSON.stringify(mine))
 $('#search').value=$('#campus').value=''
 $('#available').checked=false
 modal.close();render()
}
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('textarea').value);$('#copy').textContent='Copied'}
 catch{$('textarea').select();$('#copy').textContent='Use ⌘C or Ctrl+C'}
}
$('.filters').oninput=render
fetch('/api/campuses').then(r=>r.json()).then(({campuses,resources})=>{
 for(const c of campuses)for(const s of document.querySelectorAll('select'))s.add(new Option(c,c))
 for(const r of resources)external($('#links'),'NIT '+r.campus+' · '+r.title,r.url)
 render()
}).catch(()=>$('#cards').textContent='Unable to load campuses. Restart the local server and refresh.')
