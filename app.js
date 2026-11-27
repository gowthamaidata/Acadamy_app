const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const form = document.querySelector('#form');
const storeKey = 'chanakya-campus-demo-v1';
const roles = ['Office Admin', 'Faculty', 'Student', 'Correspondent'];
const types = ['Notes', 'Question papers', 'Test materials', 'Videos'];
const course = 'TNPSC Group IV';
let seed, data, role, person, view, selectedBatch, page, query, status, batchFilter, typeFilter;
const menus = {
  'Office Admin':['Home','Students','Batches','Materials'],
  Faculty:['Home','Batches','Attendance','Materials'],
  Student:['Home','Materials','Attendance'],
  Correspondent:['Home','Attendance','Students','Batches','Materials']
};
const labels = {Home:'Home',Students:'Onboard students',Batches:'Batch management',Materials:'Material management',Attendance:'Attendance'};
const symbols = {Home:'⌂',Students:'♙',Batches:'▦',Materials:'▤',Attendance:'✓'};
const marks = ['Present','Absent','Late'];
const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date());
const canPublish = () => ['Office Admin','Faculty'].includes(role);
const scopedBatches = () => data.batches.filter(b=>role!=='Faculty'||b.faculty==='Faculty');
let registerDate=today(), attendanceFilter='';

let noticeTimer;

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button = (label, action, value='', primary=false) => `<button type="button" data-action="${action}" data-id="${esc(value)}" class="${primary?'primary':''}">${esc(label)}</button>`;
const options = (pairs, selected) => pairs.map(([id,label]) => `<option value="${esc(id)}" ${id===selected?'selected':''}>${esc(label)}</option>`).join('');
const batchName = id => data.batches.find(b => b.id===id)?.name || 'Awaiting admission';
const findStudent = id => data.students.find(s => s.id===id);
const batchOptions = selected => options(scopedBatches().map(b=>[b.id,b.name]),selected);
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
  view='Home';registerDate=today();attendanceFilter='';
  sessionStorage.setItem(storeKey,JSON.stringify({role,person}));
  render();
}
function pageTitle(id){
 if(id==='Students'&&role==='Correspondent')return 'Student records';
 if(id==='Materials'&&role==='Student')return 'My materials';
 if(id==='Batches'&&role==='Faculty')return 'My batches';
 if(id==='Attendance'&&role==='Student')return 'My attendance';
 return labels[id];
}
function academyHero(){
 return `<section class="welcome"><div class="eyebrow">Villupuram · விழுப்புரம்</div><h1>Chanakya’s IAS Academy</h1><p>TNPSC Group IV preparation, from the first class to the next practice paper.</p></section>`;
}
function homeScreen(){
 const stats=role==='Student'?[[batchName(findStudent(person)?.batch),'My batch'],[data.materials.filter(m=>m.batch===findStudent(person)?.batch).length,'Batch materials']]:[[data.students.filter(s=>s.batch).length,'Enrolled students'],[data.batches.length,'Active batches'],[data.materials.length,'Study materials']];
 const achievements=data.achievements||[];
 return `${academyHero()}<div class="tiles">${stats.map(([v,l])=>`<div><strong>${esc(v)}</strong><small>${l}</small></div>`).join('')}</div>
 ${role==='Correspondent'?`<section class="panel"><h2>Today’s attendance</h2>${countsMarkup(attendanceRows(today(),''))}${button('Open attendance register','nav','Attendance')}</section>`:''}
 <section class="grid"><article class="card"><h2>About us</h2><p>A campus workspace for aspirants and the team guiding their preparation in Villupuram.</p></article><article class="card"><h2>Our mission</h2><p>Make each week’s lessons, practice papers and faculty guidance easy for every batch to reach.</p></article><article class="card"><h2>Our vision</h2><p>Help local aspirants build the knowledge and confidence to pursue public service.</p></article></section>
 <section class="panel spotlight"><div class="heading"><h2>Academy achievements</h2>${role==='Office Admin'?button('Add achievement','achievement'):''}</div>${achievements.length?achievements.map(a=>`<div class="row"><strong>${esc(a.title)}</strong><span>${esc(a.detail)}</span></div>`).join(''):'<p class="muted">Academy milestones and student success stories will appear here.</p>'}</section>`;
}
function render(){
 document.querySelector('#account').innerHTML=role?button('Switch role','switch'):'<span class="badge">Campus demo</span>';
 if(!role){
 const descriptions=['Manage admissions, batch allocation and learning resources.','Take attendance and publish lessons for assigned batches.','Open batch resources and check your attendance.','Review attendance, admissions and learning activity across batches.'];
 app.innerHTML=`<div class="wrap">${academyHero()}<div class="heading"><h2>Choose your demo role</h2></div><div class="grid roles">${roles.map((r,i)=>`<article class="card"><span class="emblem" aria-hidden="true">${['♙','✎','▤','◉'][i]}</span><h2>${r}</h2><p class="muted">${descriptions[i]}</p>${button('Enter as '+r,'role',r,true)}</article>`).join('')}</div></div>`;return;
 }
 const actions=view==='Students'&&role==='Office Admin'?button('Onboard student','edit','',true):view==='Batches'&&role==='Office Admin'?button('Create batch','newBatch','',true):view==='Materials'&&canPublish()?button('Add material','publish','',true):'';
 app.innerHTML=`<div class="campus"><nav aria-label="Campus navigation"><small>${esc(role)}</small>${menus[role].map(k=>`<button data-action="nav" data-id="${k}" ${view===k?'aria-current="page"':''}><i aria-hidden="true">${symbols[k]}</i>${pageTitle(k)}</button>`).join('')}</nav><div class="workspace"><div class="heading"><div><div class="eyebrow">${role==='Student'?esc(findStudent(person)?.name):esc(role)} · TNPSC Group IV</div><h1>${pageTitle(view)}</h1></div>${actions}</div><section id="content"></section></div></div>`;
 const screens={Students:studentsScreen,Batches:batchesScreen,Materials:materialsScreen,Attendance:attendanceScreen};
 if(view==='Home')document.querySelector('#content').innerHTML=homeScreen();else screens[view]();
}
function attendanceRows(date,batch){
 const entries=data.attendance?.[date]||{};
 return data.students.filter(s=>s.batch||entries[s.id]).map(s=>({id:s.id,name:s.name,batch:entries[s.id]?.batch||s.batch,mark:entries[s.id]?.mark||'Unmarked'})).filter(s=>(!batch||s.batch===batch)&&(role!=='Student'||s.id===person)&&(role!=='Faculty'||scopedBatches().some(b=>b.id===s.batch)));
}
function countsMarkup(rows){
 return `<div class="tiles">${[...marks,'Unmarked'].map(label=>`<div><strong>${rows.filter(r=>r.mark===label).length}</strong><small>${label}</small></div>`).join('')}</div>`;
}
function attendanceScreen(){
 const faculty=role==='Faculty', batches=scopedBatches();
 if(faculty&&!selectedBatch)selectedBatch=batches[0]?.id||'';
 const rows=attendanceRows(registerDate,selectedBatch);
 const filtered=rows.filter(s=>!attendanceFilter||s.mark===attendanceFilter);
 const batchControl=role==='Student'?'':`<label>Batch<select id="registerBatch">${faculty?'':'<option value="">All batches</option>'}${options(batches.map(b=>[b.id,b.name]),selectedBatch)}</select></label>`;
 document.querySelector('#content').innerHTML=`<div class="panel"><div class="controls"><label>Register date<input type="date" id="registerDate" value="${esc(registerDate)}" max="${today()}"></label>${batchControl}<label>Show<select id="attendanceFilter">${options(['',...marks,'Unmarked'].map(x=>[x,x||'All statuses']),attendanceFilter)}</select></label></div>${countsMarkup(rows)}${role==='Correspondent'&&!selectedBatch?`<div class="batch-summary">${data.batches.map(b=>{const roster=rows.filter(s=>s.batch===b.id),marked=roster.filter(s=>s.mark!=='Unmarked').length;return `<div><strong>${esc(b.name)}</strong> · ${marked} of ${roster.length} marked <progress value="${marked}" max="${roster.length||1}"></progress></div>`;}).join('')}</div>`:''}${faculty&&rows.length?button('Mark all present','allPresent',selectedBatch):''}${filtered.length?filtered.map(s=>`<article class="row"><div><strong>${esc(s.name)}</strong><p class="meta">${esc(s.id)} · ${esc(batchName(s.batch))}</p></div>${faculty?`<label>Attendance<select data-student="${esc(s.id)}">${options(['Unmarked',...marks].map(m=>[m,m]),s.mark)}</select></label>`:`<span class="badge">${esc(s.mark)}</span>`}</article>`).join(''):empty('No students match this selection.')}</div>`;
}
function recordMarks(ids,mark){
 if(role!=='Faculty'||!scopedBatches().some(b=>b.id===selectedBatch))return;
 try{save(next=>{
 next.attendance??={};const entries=next.attendance[registerDate]??={};
 for(const id of ids){const student=next.students.find(s=>s.id===id);if(!student||(entries[id]?.batch||student.batch)!==selectedBatch)continue;
 if(mark==='Unmarked')delete entries[id];else entries[id]={batch:selectedBatch,mark};}
 });tell('Attendance saved');}catch{tell('Could not save attendance in this browser.');}attendanceScreen();
}
function studentsScreen() {
  const admitted=data.students.filter(s=>s.batch).length;
  document.querySelector('#content').innerHTML=`<div class="statline"><span>${data.students.length} records</span><span>${admitted} admitted</span><span>${data.students.length-admitted} enquiries</span></div><div class="panel"><div class="controls"><input id="search" aria-label="Search students" placeholder="Search name, mobile or ID" value="${esc(query)}"><select id="status" aria-label="Admission status">${options([['','All statuses'],['Admitted','Admitted'],['Enquiry','Enquiry']],status)}</select><select id="batchFilter" aria-label="Batch"><option value="">All batches</option>${batchOptions(batchFilter)}</select></div><div id="results"></div></div>`;
  studentResults();
}
function studentResults() {
  const matches=data.students.filter(s=>(!status || status===(s.batch?'Admitted':'Enquiry'))&&(!batchFilter || s.batch===batchFilter)&&[s.id,s.name,s.phone].some(v=>v.toLowerCase().includes(query.trim().toLowerCase())));
  page=Math.min(page,Math.max(0,Math.ceil(matches.length/12)-1));
  document.querySelector('#results').innerHTML=matches.length?`<div class="scroll"><table><thead><tr><th>Student</th><th>Batch</th><th>Status</th><th>Action</th></tr></thead><tbody>${matches.slice(page*12,page*12+12).map(s=>`<tr><td><strong>${esc(s.name)}</strong><br><small>${esc(s.id)} · ${esc(s.phone)}</small></td><td>${esc(batchName(s.batch))}</td><td><span class="badge ${s.batch?'':'pending'}">${s.batch?'Admitted':'Enquiry'}</span></td><td>${role==='Office Admin'?button(s.batch?'Edit':'Review / admit','edit',s.id):esc(s.id)}</td></tr>`).join('')}</tbody></table></div><div class="pager"><button data-action="prev" ${page===0?'disabled':''}>Previous</button><span>${page*12+1}–${Math.min(page*12+12,matches.length)} of ${matches.length}</span><button data-action="next" ${(page+1)*12>=matches.length?'disabled':''}>Next</button></div>`:empty('No matching students. Try another name or filter.');
}
function batchesScreen() {
  const batch=data.batches.find(b=>b.id===selectedBatch);
  const list=scopedBatches();
  const content=document.querySelector('#content');
  if(!batch){
    content.innerHTML=`<div class="grid">${list.map(b=>`<article class="card"><small class="tag">${course}</small><h2>${esc(b.name)}</h2><p class="muted">${data.students.filter(s=>s.batch===b.id).length} students · ${data.materials.filter(m=>m.batch===b.id).length} materials</p>${button('View batch','batch',b.id)}</article>`).join('')}</div>`;return;
  }
  const students=data.students.filter(s=>s.batch===batch.id);
  content.innerHTML=`${button('← All batches','batch','')}<div class="panel" style="margin-top:16px"><div class="heading"><div><small class="tag">Batch workspace</small><h2>${esc(batch.name)}</h2><p class="muted">${students.length} enrolled · ${esc(batch.faculty)}</p></div>${canPublish()?button('Add material','publish',batch.id,true):''}</div><h3>Study materials</h3>${materialRows(data.materials.filter(m=>m.batch===batch.id))}${role!=='Student'?`<details><summary>Student roster (${students.length})</summary>${students.map(s=>`<div class="row"><span>${esc(s.name)} · ${esc(s.id)}</span>${role==='Office Admin'?button('Edit','edit',s.id):''}</div>`).join('')}</details>`:''}</div>`;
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
  document.querySelector('#content').innerHTML=`<div class="panel"><div class="controls"><input id="search" aria-label="Search materials" placeholder="Search title or subject" value="${esc(query)}">${role!=='Student'?`<select id="batchFilter" aria-label="Batch"><option value="">All batches</option>${batchOptions(batchFilter)}</select>`:''}</div><div class="tabs" aria-label="Material categories">${['',...types].map(t=>`<button data-action="category" data-id="${t}" aria-pressed="${t===typeFilter}">${t||'All materials'}</button>`).join('')}</div><div id="results"></div></div>`;
  materialResults();
}
function materialResults() {
  const batch=role==='Student'?findStudent(person)?.batch:batchFilter;
  document.querySelector('#results').innerHTML=materialRows(data.materials.filter(m=>(role!=='Faculty'||scopedBatches().some(b=>b.id===m.batch))&&(role==='Student'?Boolean(batch) && m.batch===batch:!batch||m.batch===batch)&&(!typeFilter||m.type===typeFilter)&&(m.title+' '+m.subject).toLowerCase().includes(query.trim().toLowerCase())));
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
    case 'nav':if(!menus[role]?.includes(id))return;attendanceFilter='';view=id;query='';selectedBatch='';status='';batchFilter='';typeFilter='';page=0;render();break;
    case 'batch':selectedBatch=id;render();break;
    case 'edit':if(role==='Office Admin')editStudent(id);break;
    case 'newBatch':if(role==='Office Admin')newBatch();break;
    case 'category':typeFilter=id;materialsScreen();break;
    case 'allPresent':recordMarks(attendanceRows(registerDate,selectedBatch).map(s=>s.id),'Present');break;
    case 'achievement':if(role==='Office Admin')modal('Add achievement',textField('Achievement','title')+textField('Student or milestone details','detail'),'Publish achievement',fd=>save(next=>(next.achievements??=[]).unshift({title:requiredText(fd,'title'),detail:requiredText(fd,'detail')})));break;
    case 'publish':if(canPublish())publish(id);break;
    case 'next':page++;studentResults();break;
    case 'prev':page--;studentResults();break;
  }
});
app.addEventListener('change',e=>{
 const el=e.target;
 if(view!=='Attendance')return;
 if(el.dataset.student)recordMarks([el.dataset.student],el.value);
 if(el.id==='registerDate'){if(el.value&&el.value<=today())registerDate=el.value;attendanceScreen();}
 if(el.id==='registerBatch'){selectedBatch=el.value;attendanceScreen();}
 if(el.id==='attendanceFilter'){attendanceFilter=el.value;attendanceScreen();}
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
