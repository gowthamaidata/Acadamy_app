const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const form = document.querySelector('#form');
const storeKey = 'chanakya-campus-demo-v1';
const roles = ['Office Admin', 'Faculty', 'Student'];
const types = ['Notes', 'Question papers', 'Test materials', 'Videos'];
const course = 'TNPSC Group IV';
let seed, data, role, person, view, selectedBatch, page, query, status, batchFilter, typeFilter;
let noticeTimer;

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button = (label, action, value='', primary=false) => `<button type="button" data-action="${action}" data-id="${esc(value)}" class="${primary?'primary':''}">${esc(label)}</button>`;
const options = (pairs, selected) => pairs.map(([id,label]) => `<option value="${esc(id)}" ${id===selected?'selected':''}>${esc(label)}</option>`).join('');
const batchName = id => data.batches.find(b => b.id===id)?.name || 'Awaiting admission';
const findStudent = id => data.students.find(s => s.id===id);
const batchOptions = selected => options(data.batches.map(b=>[b.id,b.name]),selected);
const empty = msg => `<p class="empty">${esc(msg)}</p>`;
function loadData() {
  const raw = localStorage.getItem(storeKey);
  const saved = raw ? JSON.parse(raw) : structuredClone(seed);
  for (const item of saved.materials) {
    if (item.url === 'assets/percentage-lesson.mp4') {
      const replacement = seed.materials.find(sample => sample.id === item.id);
      if (replacement) Object.assign(item, {url:replacement.url, title:replacement.title});
    }
  }
  return saved;
}
function save(change) {
  const next = loadData();
  change(next);
  localStorage.setItem(storeKey, JSON.stringify(next));
  data = next;
}
function tell(message) {
  const notice = document.querySelector('#notice');
  notice.textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(()=>notice.textContent='',3000);
}
function enter(nextRole, id='') {
  role=nextRole; person=id; selectedBatch=''; page=0; query=''; status=''; batchFilter=''; typeFilter='';
  view=role==='Office Admin'?'Students':role==='Faculty'?'Batches':'Materials';
  sessionStorage.setItem(storeKey,JSON.stringify({role,person}));
  render();
}
function render() {
  document.querySelector('#account').innerHTML = role ? button('Switch role','switch') : '<span class="badge">Demo campus</span>';
  if (!role) {
    const desc=['Register enquiries, admit students and manage batches.','Share notes, practice papers and video lessons with your batches.','Find and download study materials for your batch.'];
    app.innerHTML = `<div class="wrap"><section class="welcome"><div class="eyebrow">Faculty &amp; student portal</div><h1>Welcome to campus.</h1><p>Explore a TNPSC Group IV batch at Chanakya’s IAS Academy.</p></section><div class="heading"><h2>Choose your demo role</h2></div><div class="grid">${roles.map((r,i)=>`<section class="card"><h2>${r}</h2><p class="muted">${desc[i]}</p>${button('Enter as '+r,'role',r,true)}</section>`).join('')}</div></div>`;
    return;
  }
  const tabs=role==='Office Admin'?['Students','Batches','Materials']:role==='Faculty'?['Batches']:[];
  const title=role==='Student'?'My materials':view==='Batches'&&role==='Faculty'?'My batches':view;
  app.innerHTML=`<div class="wrap">${tabs.length>1?`<nav class="tabs" aria-label="Office navigation">${tabs.map(t=>`<button data-action="nav" data-id="${t}" ${view===t?'aria-current="page"':''}>${t}</button>`).join('')}</nav>`:''}<div class="heading"><div><div class="eyebrow">${esc(role)} · Demo campus</div><h1>${title}</h1><p class="muted">${role==='Student'?esc(findStudent(person)?.name)+' · '+course+' · '+esc(batchName(findStudent(person)?.batch)):view==='Batches'?course:view==='Students'?'Enquiries, admissions and student records.':'Notes, question papers and video links by batch.'}</p></div>${view==='Students'?button('Register student','edit','',true):view==='Batches'&&role==='Office Admin'?button('Create batch','newBatch','',true):view==='Materials'&&role==='Office Admin'?button('Add material','publish','',true):''}</div><section id="content"></section></div>`;
  if(view==='Students') studentsScreen(); else if(view==='Batches') batchesScreen(); else materialsScreen();
}
function studentsScreen() {
  const admitted=data.students.filter(s=>s.batch).length;
  document.querySelector('#content').innerHTML=`<div class="statline"><span>${data.students.length} records</span><span>${admitted} admitted</span><span>${data.students.length-admitted} enquiries</span></div><div class="panel"><div class="controls"><input id="search" aria-label="Search students" placeholder="Search name, mobile or ID" value="${esc(query)}"><select id="status" aria-label="Admission status">${options([['','All statuses'],['Admitted','Admitted'],['Enquiry','Enquiry']],status)}</select><select id="batchFilter" aria-label="Batch"><option value="">All batches</option>${batchOptions(batchFilter)}</select></div><div id="results"></div></div>`;
  studentResults();
}
function studentResults() {
  const matches=data.students.filter(s=>(!status || status===(s.batch?'Admitted':'Enquiry'))&&(!batchFilter || s.batch===batchFilter)&&[s.id,s.name,s.phone].some(v=>v.toLowerCase().includes(query.trim().toLowerCase())));
  page=Math.min(page,Math.max(0,Math.ceil(matches.length/12)-1));
  document.querySelector('#results').innerHTML=matches.length?`<div class="scroll"><table><thead><tr><th>Student</th><th>Batch</th><th>Status</th><th>Action</th></tr></thead><tbody>${matches.slice(page*12,page*12+12).map(s=>`<tr><td><strong>${esc(s.name)}</strong><br><small>${esc(s.id)} · ${esc(s.phone)}</small></td><td>${esc(batchName(s.batch))}</td><td><span class="badge ${s.batch?'':'pending'}">${s.batch?'Admitted':'Enquiry'}</span></td><td>${button(s.batch?'Edit':'Review / admit','edit',s.id)}</td></tr>`).join('')}</tbody></table></div><div class="pager"><button data-action="prev" ${page===0?'disabled':''}>Previous</button><span>${page*12+1}–${Math.min(page*12+12,matches.length)} of ${matches.length}</span><button data-action="next" ${(page+1)*12>=matches.length?'disabled':''}>Next</button></div>`:empty('No matching students. Try another name or filter.');
}
function batchesScreen() {
  const batch=data.batches.find(b=>b.id===selectedBatch);
  const list=data.batches.filter(b=>role==='Office Admin'||b.faculty==='Faculty');
  const content=document.querySelector('#content');
  if(!batch){
    content.innerHTML=`<div class="grid">${list.map(b=>`<article class="card"><small class="tag">${course}</small><h2>${esc(b.name)}</h2><p class="muted">${data.students.filter(s=>s.batch===b.id).length} students · ${data.materials.filter(m=>m.batch===b.id).length} materials</p>${button('View batch','batch',b.id)}</article>`).join('')}</div>`;return;
  }
  const students=data.students.filter(s=>s.batch===batch.id);
  content.innerHTML=`${button('← All batches','batch','')}<div class="panel" style="margin-top:16px"><div class="heading"><div><small class="tag">Batch workspace</small><h2>${esc(batch.name)}</h2><p class="muted">${students.length} enrolled · ${esc(batch.faculty)}</p></div>${button('Add material','publish',batch.id,true)}</div><h3>Study materials</h3>${materialRows(data.materials.filter(m=>m.batch===batch.id))}${role==='Office Admin'?`<details><summary>Student roster (${students.length})</summary>${students.map(s=>`<div class="row"><span>${esc(s.name)} · ${esc(s.id)}</span>${button('Edit','edit',s.id)}</div>`).join('')}</details>`:''}</div>`;
}
function youtubeLink(value) {
  let url;
  try { url = new URL(value); } catch { return ''; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
  const parts = url.pathname.split('/').filter(Boolean);
  let id;
  if (url.hostname === 'youtu.be' && parts.length === 1) id = parts[0];
  if (['www.youtube.com','youtube.com','m.youtube.com'].includes(url.hostname)) {
    if (url.pathname === '/watch') id = url.searchParams.get('v');
    if (parts.length === 2 && ['shorts','live','embed'].includes(parts[0])) id = parts[1];
  }
  return /^[A-Za-z0-9_-]{11}$/.test(id || '') ? url.href : '';
}
function materialRows(items) {
  return items.length?[...items].sort((a,b)=>b.date.localeCompare(a.date)).map(m=>{
    const video=m.type==='Videos';
    const valid=video ? youtubeLink(m.url) : seed.materials.some(item=>item.type !== 'Videos' && item.url===m.url) || ( /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/.test(m.url));
    return `<article class="row"><div><small class="tag">${esc(m.type)} · ${esc(m.subject)}</small><h3>${esc(m.title)}</h3><p class="meta">${esc(batchName(m.batch))} · ${esc(m.date.slice(0,10))}${video?'':' · '+Math.max(1,Math.ceil(m.size/1024))+' KB'}</p></div>${valid?`<a class="button" href="${esc(m.url)}" ${video?'target="_blank" rel="noopener noreferrer"':`download="${esc('Group-IV-'+m.title.replace(/[^\p{L}\p{N}-]+/gu,'-')+'.pdf')}"`}>${video?'Watch on YouTube ↗':'Download PDF ↓'}</a>`:video?'<small class="meta">YouTube link required</small>':''}</article>`;
  }).join(''):empty('No materials here yet.');
}
function materialsScreen() {
  document.querySelector('#content').innerHTML=`<div class="panel"><div class="controls"><input id="search" aria-label="Search materials" placeholder="Search title or subject" value="${esc(query)}"><select id="typeFilter" aria-label="Material type"><option value="">All material types</option>${options(types.map(t=>[t,t]),typeFilter)}</select>${role==='Office Admin'?`<select id="batchFilter" aria-label="Batch"><option value="">All batches</option>${batchOptions(batchFilter)}</select>`:''}</div><div id="results"></div></div>`;
  materialResults();
}
function materialResults() {
  const batch=role==='Student'?findStudent(person)?.batch:batchFilter;
  document.querySelector('#results').innerHTML=materialRows(data.materials.filter(m=>(role==='Student'?Boolean(batch) && m.batch===batch:!batch||m.batch===batch)&&(!typeFilter||m.type===typeFilter)&&(m.title+' '+m.subject).toLowerCase().includes(query.trim().toLowerCase())));
}
function modal(title, fields, action, submit) {
  form.innerHTML=`<h2>${esc(title)}</h2>${fields}<p class="error" role="alert"></p><div class="buttons" style="margin-top:18px"><button class="primary" type="submit">${esc(action)}</button>${button('Cancel','cancel')}</div>`;
  form.onsubmit=async event=>{
    event.preventDefault();const submitBtn=form.querySelector('[type=submit]');submitBtn.disabled=true;
    try {await submit(new FormData(form));dialog.close();render();}
    catch(error){form.querySelector('.error').textContent=error.name==='QuotaExceededError'?'Browser storage is full. Try a smaller PDF.':error.message;}
    finally{submitBtn.disabled=false;}
  };
  dialog.showModal();
}
function textField(label,name,value='',extra='') {
  return `<label>${label}<input name="${name}" value="${esc(value)}" required maxlength="100" ${extra}></label>`;
}
function requiredText(fd,key) {
  const value=String(fd.get(key)||'').trim();
  if(!value)throw Error('Please complete all required fields.');
  return value;
}
function editStudent(id){
  const s=findStudent(id);
  modal(s?'Student record':'Register student',`${textField('Full name','name',s?.name)}${textField('Mobile number','phone',s?.phone,'type="tel" pattern="[0-9]{10}" title="Enter 10 digits"')}<label>Course<input value="${course}" readonly></label><label>Admission / batch<select name="batch"><option value="">Enquiry · awaiting admission</option>${batchOptions(s?.batch)}</select></label>`,'Save record',fd=>{
    const values={name:requiredText(fd,'name'),phone:requiredText(fd,'phone'),batch:fd.get('batch'),course};
    save(next=>{const existing=next.students.find(x=>x.id===id);if(existing)Object.assign(existing,values);else next.students.unshift({...values,id:'CA-'+String(Math.max(...next.students.map(x=>Number(x.id.slice(3))))+1).padStart(3,'0')});});tell('Student record saved');
  });
}
function newBatch(){
  modal('Create batch',`<p class="meta">${course} · Assigned to demo faculty</p>${textField('Batch name','name')}`,'Create batch',fd=>{
    const name=requiredText(fd,'name');
    save(next=>{if(next.batches.some(b=>b.name.toLowerCase()===name.toLowerCase()))throw Error('A batch with this name already exists.');next.batches.push({id:crypto.randomUUID(),name,course,faculty:'Faculty'});});tell('Batch created');
  });
}
function publish(id){
  modal('Add study material',`<label>Publish to batch<select name="batch">${batchOptions(id)}</select></label>${textField('Title','title')}${textField('Subject','subject')}<label>Material type<select name="type">${options(types.map(t=>[t,t]),'Notes')}</select></label><div id="source"></div>`,'Publish material',async fd=>{
    const material={id:crypto.randomUUID(),date:new Date().toISOString(),title:requiredText(fd,'title'),subject:requiredText(fd,'subject'),batch:fd.get('batch'),type:fd.get('type')};
    if(material.type==='Videos'){
      material.url=youtubeLink(requiredText(fd,'url'));
      if (!material.url) throw Error('Paste a YouTube video link, for example https://youtu.be/VIDEO_ID.');
    }else{
      const file=fd.get('file');if(file.size>1.5*1024*1024)throw Error('Choose a PDF under 1.5 MB.');
      if(!(await file.slice(0,5).text()).startsWith('%PDF-'))throw Error('Please choose a valid PDF file.');
      material.url=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve('data:application/pdf;base64,'+reader.result.split(',')[1]);reader.onerror=()=>reject(Error('Could not read the PDF. Try again.'));reader.readAsDataURL(file);});
      material.size=file.size;
    }
    save(next=>next.materials.unshift(material));tell('Published to '+batchName(material.batch));
  });
  const source=()=>{form.querySelector('#source').innerHTML=form.elements.type.value==='Videos'?'<label>YouTube video link<input type="url" name="url" placeholder="https://youtu.be/…" required maxlength="2048"></label>':'<label>PDF file (up to 1.5 MB)<input required type="file" name="file" accept=".pdf,application/pdf"></label>';};source();form.elements.type.onchange=source;
}
document.addEventListener('click',e=>{
  const target=e.target.closest('[data-action]');if(!target)return;
  const id=target.dataset.id||'';
  switch(target.dataset.action){
    case 'cancel':dialog.close();break;
    case 'switch':enter('');break;
    case 'role':
      if(id!=='Student'){enter(id);break;}
      modal('Choose a demo student',`<label>Student and batch<select name="person">${options(data.students.filter(s=>s.batch).map(s=>[s.id,s.name+' · '+batchName(s.batch)+' · '+s.id]))}</select></label>`,'View my materials',fd=>enter('Student',fd.get('person')));break;
    case 'nav':view=id;query='';selectedBatch='';status='';batchFilter='';typeFilter='';page=0;render();break;
    case 'batch':selectedBatch=id;render();break;
    case 'edit':editStudent(id);break;
    case 'newBatch':newBatch();break;
    case 'publish':publish(id);break;
    case 'next':page++;studentResults();break;
    case 'prev':page--;studentResults();break;
  }
});
app.addEventListener('input',e=>{
  switch(e.target.id){case 'search':query=e.target.value;break;case 'status':status=e.target.value;break;case 'batchFilter':batchFilter=e.target.value;break;case 'typeFilter':typeFilter=e.target.value;break;default:return;}
  page=0;if(view==='Students')studentResults();else materialResults();
});
window.addEventListener('storage',e=>{if(e.key===storeKey){data=loadData();render();}});
try{
  const response=await fetch('./data/academy.json');
  if(!response.ok)throw Error('Campus data unavailable');
  seed=await response.json();data=loadData();
  const saved=JSON.parse(sessionStorage.getItem(storeKey)||'{}');
  enter(roles.includes(saved.role)?saved.role:'',saved.person);
}catch{app.textContent='Campus could not load. Check your connection, enable browser storage and reload.';}
