import {ta} from './ta.js';
const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const form = document.querySelector('#form');
const storeKey = 'chanakya-campus-demo-v1';
const roles = ['Office Admin', 'Faculty', 'Student', 'Correspondent'];
const types = ['Notes', 'Question papers', 'Test materials', 'Videos', 'Study Material'];
const course = 'TNPSC Group IV';
let seed, data, role, person, view, selectedBatch, page, query, status, batchFilter, typeFilter;
const menus = {
  'Office Admin':['Home','Students','Batches','Attendance','Materials','Fees','Announcements'],
  Faculty:['Home','Batches','Attendance','Materials','Tests'],
  Student:['Home','Materials','Attendance','Tests','Fees'],
  Correspondent:['Home','Attendance','Students','Batches','Materials','Fees','Announcements']
};
const labels = {Home:'Home',Students:'Onboard students',Batches:'Batch management',Materials:'Material management',Attendance:'Attendance',Tests:'Tests',Fees:'Fees',Announcements:'Announcements'};
const symbols = {Home:'⌂',Students:'♙',Batches:'▦',Materials:'▤',Attendance:'✓'};
const marks = ['Present','Absent','Late'];
const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date());
const managesCampus = () => ['Office Admin', 'Correspondent'].includes(role);
const canPublish = () => role === 'Correspondent' || role === 'Faculty';
const canMark = () => role === 'Faculty' || role === 'Correspondent';
const mentors = ['Anitha R.', 'Saravanan K.'];
const facultyFor = batch => batch.mentor || (batch.id === 'evening' ? mentors[1] : mentors[0]);
const tamil = {Home:'முகப்பு', Students:'மாணவர் சேர்க்கை', Batches:'வகுப்புகள்', Materials:'பாட வளங்கள்', Attendance:'வருகைப் பதிவு', Tests:'தேர்வுகள்', Fees:'கட்டணம்', Announcements:'அறிவிப்புகள்'};
const roleInfo = {
  'Office Admin':['Admissions & records','Manage enquiries, onboard aspirants and organise batches.'],
  Faculty:['Teaching & attendance','Mark the register and share resources with your batch.'],
  Student:['My learning space','Find your study materials and follow your attendance.'],
  Correspondent:['Academy overview','Review every batch, student record and attendance register.']
};
let registerDrafts = new Map();
let editingRegister = false;
let rosterQuery = '';

const scopedBatches = () => data.batches.filter(b=>role!=='Faculty'||facultyFor(b)===person);
let registerDate=today(), attendanceFilter='';

let noticeTimer, previewUrl, releaseTimer;

dialog.addEventListener('close',()=>{
  if(previewUrl && !dialog.open){URL.revokeObjectURL(previewUrl);previewUrl=undefined;}
});

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button = (label, action, value='', primary=false) => `<button type="button" data-action="${action}" data-id="${esc(value)}" class="${primary?'primary':''}">${esc(translate(label))}</button>`;
const options = (pairs, selected) => pairs.map(([id,label]) => `<option value="${esc(id)}" ${id===selected?'selected':''}>${esc(translate(label))}</option>`).join('');
const batchName = id => data.batches.find(b => b.id===id)?.name || translate('Awaiting admission');
const findStudent = id => data.students.find(s => s.id===id);
const batchOptions = selected => options(scopedBatches().map(b=>[b.id,b.name]),selected);
const empty = msg => `<p class="empty">${esc(translate(msg))}</p>`;
function loadData() {
  const raw = localStorage.getItem(storeKey);
  const saved = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(seed));
  if (!saved.batches.some(batch=>batch.id==='weekend'||batch.name.trim().toLowerCase()==='weekend batch')) {
    saved.batches.push({id:'weekend',name:'Weekend Batch',course});
  }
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
  notice.textContent = (message === "Attendance register submitted" ? "✓ " : "") + translate(message);
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(()=>notice.textContent='',3000);
}
function enter(nextRole, id='') {
  role=nextRole; person=id; selectedBatch=''; page=0; query=''; status=''; batchFilter=''; typeFilter='';
  if(role==='Faculty' && !mentors.includes(person)) person=mentors[0];
  registerDrafts.clear(); editingRegister=false; rosterQuery='';
  view='Home';dashboardDay=today();registerDate=today();attendanceFilter='';
  sessionStorage.setItem(storeKey,JSON.stringify({role,person}));
  render();
  window.scrollTo(0,0);
}
function pageTitle(id){
 if(id==='Students'&&role==='Correspondent')return 'Student records';
 if(id==='Materials'&&role==='Student')return 'My materials';
 if(id==='Batches'&&role==='Faculty')return 'My batches';
 if(id==='Attendance'&&role==='Student')return 'My attendance';
 return labels[id];
}
const iconPaths = {
  Announcements:'M4 17h16l-2-3V9a6 6 0 0 0-12 0v5z M10 20h4',
  Fees:'M6 5h12 M6 9h12 M9 5c6 0 6 8 0 8H7l8 7',
  play:'M4 4h16v16H4z M10 8l6 4-6 4z',
  Tests:'M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4',
  book:'M3 5.5c3.4-1.2 6.4-.6 9 1.3 2.6-1.9 5.6-2.5 9-1.3v13c-3.2-.9-6.2-.5-9 1.3-2.8-1.8-5.8-2.2-9-1.3z M12 7v12',
  Home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  Attendance:'M3.5 6h17v15h-17z M7 3v5 M17 3v5 M4 11h16 M8.5 15.5l2 2 4.5-4.5',
  Materials:'M4 4h5v16H4z M9 4h5v16H9 M15 6l4-1 3 14-4 1z',
  Batches:'M2 8l10-5 10 5-10 5z M6 11v5q6 5 12 0v-5 M22 8v7',
  Students:'M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21v-2q0-5 6-5t6 5v2 M18 6v8 M14 10h8',
  Correspondent:'M4 21h16 M6 18v-7h3v7 M11 18V4h3v14 M16 18v-9h3v9',
  trend:'M3 17l6-6 4 4 8-10 M16 5h5v5', clock:'M12 3a9 9 0 1 0 .01 0 M12 7v5l3 2',
  arrow:'M5 12h14 M14 7l5 5-5 5', chevron:'M9 5l7 7-7 7', down:'M6 9l6 6 6-6',
  search:'M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15 M16 16l5 5',
  menu:'M4 6h16 M4 12h16 M4 18h16', more:'M4 12h.1 M12 12h.1 M20 12h.1',
  moon:'M19.5 15.5A8.5 8.5 0 0 1 8.5 4a8.5 8.5 0 1 0 11 11.5z',
  sun:'M12 8a4 4 0 1 0 .1 0 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5',
  check:'M4 12l5 5L20 6', logout:'M10 4H4v16h6 M9 12h12 M17 8l4 4-4 4',
  bell:'M4 17h16l-2-3V9a6 6 0 0 0-12 0v5z M10 20q2 2 4 0',
  spark:'M12 2l2.3 6.8L21 11l-6.7 2.2L12 20l-2.3-6.8L3 11l6.7-2.2z',
  flag:'M5 21V4 M5 5c5-5 9 4 15 0v9c-6 4-10-5-15 0',
  target:'M12 3a9 9 0 1 0 .1 0 M12 7a5 5 0 1 0 .1 0 M12 11a1 1 0 1 0 .1 0',
  calendar:'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16',
  person:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-2c0-7 16-7 16 0v2',
  settings:'M9.8 3h4.4l.6 2.3 2 .9 2.1-.9 2.1 3.6-1.6 1.7v2.8l1.6 1.7-2.1 3.6-2.1-.9-2 .9-.6 2.3H9.8l-.6-2.3-2-.9-2.1.9L3 15.5l1.6-1.7V11L3 9.3l2.1-3.6 2.1.9 2-.9z M12 9a3 3 0 1 0 .01 0',
  shield:'M12 2l8 4v6c0 4-4 8-8 10-4-2-8-6-8-10V6z M8.5 12l2.5 2.5 4.5-5'
};
function icon(name,size=20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name==='more'?3.8:1.7}" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPaths[name] || iconPaths.book}"/></svg>`;
}
const avatarIcon={'Office Admin':'Students',Correspondent:'Correspondent',Faculty:'Batches',Student:'book'};
const roleHints={Correspondent:'Academy oversight',Faculty:'Teaching & registers','Office Admin':'Admissions & records',Student:'My learning space'};
const navShort={Home:'Dashboard',Students:'Students',Batches:'Batches',Materials:'Library',Attendance:'Attendance',Tests:'Tests',Fees:'Fees',Announcements:'Announcements'};
const demoNames={Correspondent:'Revathi S.','Office Admin':'Priya K.'};
const accessRoles=['Correspondent','Office Admin','Faculty','Student'];
let loginChoice='Correspondent', dashboardDay='', theme=localStorage.getItem('academy-appearance')||'light';
let navLocale=localStorage.getItem('academy-menu-language')||'en';
const translate = key => navLocale==='ta' ? (ta[key] || key) : key;
const menuText=k=>navLocale==='ta'?tamil[k]:navShort[k];
const systemTheme=window.matchMedia('(prefers-color-scheme: dark)');
systemTheme.addListener(()=>{if(theme==='system')setChrome();});
function preferenceButton(action,value,label,current){
 return `<button type="button" class="pref-button" data-action="${action}" data-id="${value}" aria-pressed="${value===current}">${label}${value===current?icon('check',16):''}</button>`;
}
function showSettings(){
 sheet(translate('Settings'),`<div class="prefs" id="preferences"><section><h3>${translate('Language')}</h3><div class="pref-options">${preferenceButton('language','en','English',navLocale)}${preferenceButton('language','ta','தமிழ்',navLocale)}</div></section>
 <section><h3>${translate('Appearance')}</h3><div class="pref-options modes">${[['light','Light','sun'],['dark','Dark','moon'],['system','Device default','settings']].map(([v,l,i])=>preferenceButton('setTheme',v,icon(i,17)+translate(l),theme)).join('')}</div></section>
 <section class="pref-account"><h3>${translate('Demo workspace')}</h3><p>${translate('Profile')} <b>${role?esc(translate(role)):'—'}</b></p><p>${translate('Data storage')} <b>${translate('This browser')}</b></p></section>${role?button('Switch role','switch'):''}</div>`);
}
function setTheme(value){
 if(!['light','dark','system'].includes(value))return;
 theme=value;localStorage.setItem('academy-appearance',value);setChrome();
 if(dialog.open && form.querySelector('#preferences'))showSettings();
}
function setLanguage(value){
 if(!['en','ta'].includes(value))return;
 const preferences=dialog.open && form.querySelector('#preferences');
 const loginPerson=document.querySelector('#loginPerson')?.value;
 navLocale=value;localStorage.setItem('academy-menu-language',value);render();
 if(loginPerson && !role)document.querySelector('#loginPerson').value=loginPerson;
 if(preferences)showSettings();
}
const crest = '<img src="assets/chanakya.png" alt="" width="58" height="58">';
function brand(){
 return `<span class="brand-mark">${crest}</span><span class="brand-text">Chanakya’s <b>IAS Academy</b></span>`;
}
const campusClock = new Intl.DateTimeFormat('en-GB',{hour:'2-digit',timeZone:'Asia/Kolkata',hourCycle:'h23'});
function campusTime(){
 const hour=Number(campusClock.format(new Date()));
 const phase=hour<5||hour>=19?'night':hour<12?'morning':hour<17?'afternoon':'evening';
 const greeting=hour<12?'Good morning':hour<17?'Good afternoon':'Good evening';
 return {phase,greeting};
}
function refreshSky(){
 const {phase,greeting}=campusTime();
 if(app.dataset.sky===phase)return;
 app.dataset.sky=phase;
 const label=app.querySelector('.salutation');
 if(label)label.textContent=translate(greeting);
}
setInterval(refreshSky,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshSky()});

// Coordinates follow the painted windows and sun in the 3:1 campus panorama.
const campusLights=`<svg class="lights" viewBox="0 0 900 300" aria-hidden="true">
 <circle class="moon" cx="750" cy="93" r="21" fill="#fff3ca"/>
 <g fill="#ffcf79" class="lamps">
 ${[[483,221],[516,218],[551,215],[571,214],[699,204],[726,203],[753,201],[779,200],[630,153],[642,153],[658,208]].map(([x,y])=>`<path transform="translate(${x} ${y})" d="M-4 8V0q4-12 8 0v8Z"/>`).join('')}
 <path d="M616 233v-26q7-21 14 0v26Z"/>
 </g>
 <g class="stars" fill="#fff7da">${[[385,68],[440,40],[518,92],[596,32],[698,20],[738,49],[541,59],[473,86],[783,80],[674,13],[572,73],[505,22]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3===0?1.7:1}"/>`).join('')}</g>
</svg>`;
const allowDepth=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
function depthAt(x,y){
 const scene=app.querySelector('.access-art');
 if(!scene)return;
 scene.style.setProperty('--dx',x+'px');
 scene.style.setProperty('--dy',y+'px');
}
document.addEventListener('pointermove',e=>{
 if(!role && allowDepth.matches && e.pointerType==='mouse')
   depthAt((e.clientX/innerWidth-.5)*20,(e.clientY/innerHeight-.5)*14);
});
document.documentElement.addEventListener('pointerleave',()=>{if(!role)depthAt(0,0)});
function setChrome(){
 refreshSky();
 app.dataset.view=role?view:"Access";
 app.dataset.role=role || '';
 const actual=theme==='system'?(systemTheme.matches?'dark':'light'):theme;
 document.documentElement.lang=navLocale;
 document.documentElement.dataset.theme=actual;
 document.querySelector('meta[name=theme-color]').content=actual==='dark'?'#102722':'#fcf9f0';
 document.querySelector('header').innerHTML=`<div class="head-inner"><div class="brand">${role?`<button class="iconbtn mobile-only" data-action="drawer" aria-label="${translate("Open navigation")}">${icon('menu')}</button>`:''}${brand()}</div>
 <div class="head-tools">${role?`<button class="iconbtn" data-action="jump" aria-label="${translate("Search workspace")}">${icon('search')}</button>`:''}<button class="lang-quick" lang="${navLocale==='ta'?'en':'ta'}" data-action="language" data-id="${navLocale==='ta'?'en':'ta'}">${navLocale==='ta'?'EN':'தமிழ்'}</button><button class="iconbtn" data-action="theme" title="${translate('Appearance')}" aria-label="${translate(actual==='dark'?'Light':'Dark')}">${icon(actual==='dark'?'sun':'moon')}</button><button class="iconbtn" data-action="settings" title="${translate('Settings')}" aria-label="${translate('Open settings')}">${icon('settings')}</button>${role?`<span class="role-label">${icon(avatarIcon[role],18)} ${esc(translate(role))}</span>`:''}</div></div>`;
}
function loginScreen(){
 const chooser=loginChoice==='Faculty'?`<label>${translate("Faculty member")}<select id="loginPerson">${options(mentors.map(m=>[m,m+' · '+data.batches.filter(b=>facultyFor(b)===m).map(b=>b.name).join(', ')]))}</select></label>`:
 loginChoice==='Student'?`<label>${translate("Student")}<select id="loginPerson">${options(data.students.filter(s=>s.batch).map(s=>[s.id,s.name+' · '+s.id+' · '+batchName(s.batch)]))}</select></label>`:'';
 return `<div class="access-shell">
 <div class="access-art" aria-hidden="true"><div class="study-view"></div><div class="sunlight"></div><i class="leaf"></i><i class="leaf"></i><i class="leaf"></i></div>
 <section class="access-panel"><div class="location">Villupuram · <span lang="ta">விழுப்புரம்</span></div>
 <h1>${translate("Welcome back.")}</h1>
 <p class="sub">${translate("Choose a workspace to enter the academy demo.")}</p>
 <div class="role-choices" role="group" aria-label="${translate("Demo role")}">${accessRoles.map(r=>`<button class="role-choice" data-action="chooseRole" data-id="${r}" aria-pressed="${r===loginChoice}"><span class="role-icon">${icon(avatarIcon[r])}</span><span><strong>${translate(r)}</strong><small>${translate(roleHints[r])}</small></span><i>${r===loginChoice?icon('check',13):''}</i></button>`).join('')}</div>
 ${chooser || `<div class="demo-person">${icon('person',15)} ${esc(demoNames[loginChoice])} · ${translate('Demo account')}</div>`}<button class="enter-workspace" data-action="signin">${navLocale==='ta'?translate(loginChoice)+' · '+translate('Continue'):'Continue as '+loginChoice} ${icon('arrow',18)}</button><p class="access-course">${translate("TNPSC Group IV preparation")}</p><p class="device-note">${icon('shield',15)} ${translate("Demo records are saved in this browser.")}</p></section></div>`;
}
function dateShift(day,offset){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10);}
function dateText(day,long=false){return new Intl.DateTimeFormat(navLocale==='ta'?'ta-IN':'en-IN',{timeZone:'Asia/Kolkata',...(long?{weekday:'long',day:'numeric',month:'long'}:{day:'numeric',month:'short'})}).format(new Date(day+'T12:00:00Z'));}
function startDemoHistory(db) {
 if(db.demoHistoryVersion) return;
 const day=today(), isFresh=!localStorage.getItem(storeKey);
 db.attendance = db.attendance || {}; db.registers = db.registers || {};
 for(let offset=-6;offset<=(isFresh?0:-1);offset++){
  const date=dateShift(day,offset);
  if(db.attendance[date] || db.registers[date]) continue;
  const entries={}, registers={};
  for(const batch of seed.batches){
   if(!offset && batch.id==='morning')continue;
   for(const [i,s] of seed.students.filter(s=>s.batch===batch.id).entries()){
    const n=(i*7+offset+70)%17;
    const mark=(i%19===2 && offset%3!==0) || n===5?'Absent':n===8?'Late':'Present';
    entries[s.id]={batch:batch.id,mark};
   }
   registers[batch.id]={author:facultyFor(batch),time:date+'T03:30:00Z',sample:true};
  }
  db.attendance[date]=entries;db.registers[date]=registers;
 }
 db.demoHistoryVersion=1;
 localStorage.setItem(storeKey,JSON.stringify(db));
}
function scopeGroups(){return role==='Student'?data.batches.filter(b=>b.id===findStudent(person)?.batch):scopedBatches();}
function attendanceStats(rows){
 const present=rows.filter(s=>s.mark==='Present').length,late=rows.filter(s=>s.mark==='Late').length,absent=rows.filter(s=>s.mark==='Absent').length;
 const total=present+late+absent;
 return {present,late,absent,total,rate:total?Math.round(1000*(present+late)/total)/10:null};
}
function attendanceAlerts(day,groups){
 const ids=new Set(groups.map(b=>b.id)), people=new Map();
 for(let offset=-6;offset<=0;offset++){
  for(const [id,e] of Object.entries(data.attendance?.[dateShift(day,offset)]||{})){
   if(!ids.has(e.batch)||(role==='Student'&&id!==person)||!marks.includes(e.mark))continue;
   const a=people.get(id)||{id,attended:0,total:0};
   a.total++;if(e.mark!=='Absent')a.attended++;people.set(id,a);
  }
 }
 return [...people.values()].map(a=>({...a,student:findStudent(a.id),pct:Math.round(100*a.attended/a.total)})).filter(a=>a.student&&a.attended/a.total<.75).sort((a,b)=>a.pct-b.pct||a.id.localeCompare(b.id));
}
function panelTitle(name,title,detail=''){
 return `<div class="block-title"><span class="icon-tile">${icon(name)}</span><div><h2>${translate(title)}</h2>${detail?`<small>${translate(detail)}</small>`:''}</div></div>`;
}
function correspondentFollowUp(alerts){return `<section class="surface">${panelTitle('trend','Attendance follow-up','Below 75% of marked sessions · last 7 days')}${alerts.length?alerts.slice(0,3).map(a=>alertRow(a)).join('')+(alerts.length>3?`<button class="text-btn" data-action="allAlerts">${navLocale==='ta'?`அனைத்து ${alerts.length} மாணவர்களையும் பார்க்க`:`View all ${alerts.length} students`} ${icon('arrow',14)}</button>`:''):`<p class="empty">${translate("No students below 75% in the recorded sessions.")}</p>`}</section>`;}
function correspondentWeek(week){return `<section class="surface">${panelTitle('trend','Seven-day attendance','Select a day to explore its registers')}<div class="trend-week">${week}</div></section>`;}
function academyAboutCard(){return `<section class="surface academy-card">${panelTitle('flag','About the academy','Chanakya’s IAS Academy · Villupuram')}<div class="academy-intro"><h3>${translate("Preparing for public service")}</h3><p>${translate("Our mission is to connect every Group IV lesson with practice and revision. Our vision is to help local aspirants enter public service with confidence.")}</p></div><div class="academy-milestones"><h3>${translate("Achievements")}</h3>${(data.achievements||[]).length?data.achievements.map(a=>`<p><b>${esc(a.title)}</b> · ${esc(a.detail)}</p>`).join(''):`<p>${translate("Group IV study collection · Notes, practice papers, tests and video lessons.")}</p>`}${button('Add achievement','achievement')}</div></section>`;}
function noticeList(items,includeAchievements=false){
 return items.map(a=>`<article class="update-banner ${a.symbol}"><span class="issue-art" aria-hidden="true">${icon(a.symbol,28)}</span><div><small>${translate(a.label)}</small><h3>${esc(a.title)}</h3><p>${esc(a.detail)}</p></div></article>`).join('') || `<div class="quiet-board">${icon('bell',24)}<div><strong>${navLocale==='ta'?'புதிய அறிவிப்புகள் இல்லை':'No new announcements'}</strong><p>${translate(includeAchievements?'Class notices and academy achievements will appear here.':'Published notices will appear here and on every dashboard.')}</p></div></div>`;
}
function academyUpdates(){
 const announcements=data.announcements||[], achievements=data.achievements||[];
 const canAnnounce=managesCampus();

 const items=[
   ...announcements.map(a=>({...a,label:'Announcement',symbol:'bell'})),
   ...achievements.map(a=>({...a,label:'Achievement',symbol:'flag'}))
 ];
 return `<section class="academy-updates" aria-label="${translate('Academy updates')}">
   <div class="updates-heading"><h2>${translate('Announcements')}</h2>${canAnnounce?button('Publish announcement','announcement','',true):''}</div>
   ${noticeList(items,true)}
 </section>`;
}
function whatsappLink(student,message,label='Open WhatsApp draft'){
 const phone=student?.whatsapp;
 return /^[6-9][0-9]{9}$/.test(phone||'')?`<a class="button whatsapp-link" href="https://wa.me/91${phone}?text=${esc(encodeURIComponent(message))}" target="_blank" rel="noopener noreferrer">${translate(label)}</a>`:'';
}
function attendanceDraft(id,mark,day){
 const student=findStudent(id);
 return whatsappLink(student,`Hi ${student?.name}, your Chanakya’s IAS Academy attendance for ${dateText(day)} was marked ${mark.toLowerCase()}.`);
}
function infoTip(id,en,ta) {
 const tamil = navLocale === 'ta';
 return `<button type="button" class="info-tip" popovertarget="${id}" aria-label="${tamil?'விளக்கம்':'More information'}">ⓘ</button><div class="info-panel" id="${id}" popover><p>${tamil?ta:en}</p><button type="button" popovertarget="${id}" popovertargetaction="hide">${tamil?'சரி':'Got it'}</button></div>`;
}
function dashboard(){
 const day=dashboardDay||today(), groups=scopeGroups();
 const rows=attendanceRows(day,'').filter(row=>groups.some(group=>group.id===row.batch)),stats=attendanceStats(rows);
 const counted=groups.filter(b=>data.registers?.[day]?.[b.id]).length;
 const name=role==='Student'?findStudent(person)?.name.split(' ')[0]:role==='Faculty'?person.split(' ')[0]:demoNames[role].split(' ')[0];
 const {greeting:greetings}=campusTime();
 const alerts=attendanceAlerts(day,groups);
 const scope=new Set(groups.map(b=>b.id));
 function task(name,title,detail,action,id=''){return `<button class="task" data-action="${action}" data-id="${esc(id)}"><span class="task-icon ${name}">${icon(name)}</span><span><strong>${esc(translate(title))}</strong><small>${esc(detail)}</small></span>${icon('chevron',16)}</button>`;}
 const pending=groups.filter(b=>!data.registers?.[day]?.[b.id]);
 const tasks=[];
 if(pending.length && role==='Correspondent')tasks.push(task('clock','Complete attendance',pending.map(b=>b.name).join(', '),'openRegister',pending[0].id));
 if(managesCampus()){
 const n=data.students.filter(s=>!s.batch).length;
 if(n)tasks.unshift(task('Students','Review enquiries',navLocale==='ta'?n+' சேர்க்கைகள் நிலுவையில்':n+' awaiting admission','enquiries'));
 }
 if(role==='Student'||role==='Faculty')tasks.push(task('Materials','Open study materials',data.materials.filter(m=>scope.has(m.batch)).length+(navLocale==='ta'?' பாட வளங்கள்':' resources in your batches'),'nav','Materials'));
 if(role==='Student') {
   for(const test of visibleTests().slice(0,3)) {
     tasks.push(task('bell',test.title,test.teacher+' · '+testStartText(test.startsAt),'testNotice',test.id));
   }
 }

 const week=Array.from({length:7},(_,i)=>{
   const date=dateShift(today(),i-6);
   const values=role==='Student'?Object.entries(data.attendance?.[date]||{}).filter(([id])=>id===person).map(([,v])=>v):Object.values(data.attendance?.[date]||{}).filter(v=>scope.has(v.batch));
   const rate=attendanceStats(values).rate;
   const label=new Intl.DateTimeFormat(navLocale==='ta'?'ta-IN':'en-IN',{weekday:'short',timeZone:'Asia/Kolkata'}).format(new Date(date+'T12:00:00Z'));
   return `<button class="trend-day" data-action="pickDay" data-id="${date}" aria-pressed="${day===date}" aria-label="${dateText(date)} · ${rate===null?'No marks':rate+'% attendance'}"><small>${rate===null?'—':Math.round(rate)+'%'}</small><i><b style="height:${rate||0}%"></b></i><span>${label}</span></button>`;
 }).join('');
 const batch = pending[0] || groups[0];
 const ta = navLocale === 'ta';
 if(role==='Faculty' && batch) {
   tasks.push(task('Attendance',ta?'வருகை பதிவு செய்ய':'Take attendance',batch.name,'openRegister',batch.id));
 }
 if(role==='Office Admin') tasks.unshift(task('Students',ta?'மாணவரைச் சேர்க்க':'Add a student',ta?'மாணவர் சேர்க்கை':'Admissions','edit'));
 const taskTitle=role==='Student'?'Your studies':role==='Faculty'?'Your classes':role==='Office Admin'?'Admissions':'Needs your attention';
 return `<div class="dashboard">
 <section class="welcome"><div class="civic" aria-hidden="true">
 ${campusLights}<svg class="swifts" viewBox="0 0 100 54" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
 <path d="M8 18q8-2 13 3 4-7 11-8"/><path d="M46 11q5-1 9 3 2-5 8-6"/><path d="M34 37q6 0 10 4 2-5 8-6"/></svg></div>
 <div class="kicker"><span class="role-seal">${icon(avatarIcon[role],18)}</span>${esc(translate(role))} <span>·</span> ${course}</div>
 <h1><span class="salutation">${translate(greetings)}</span>, <span>${esc(name)}.</span></h1>
 <p>${icon('calendar',16)} ${dateText(today(),true)}</p></section>
 ${academyUpdates()}
 ${tasks.length || role==="Correspondent" ? `<section class="attention"><h2 class="section-cap">${translate(taskTitle)}</h2>${tasks.length?tasks.join(''):`<p class="task-clear">${translate("All registers are up to date.")}</p>`}</section>` : ""}
 <section class="summary-card">
 <div class="summary-top"><h2>${icon('Attendance',18)} ${translate('Attendance')}</h2><label class="day-pick"><span class="sr-only">${translate("Dashboard date")}</span><select id="dashboardDay">${options(Array.from({length:7},(_,i)=>{const d=dateShift(today(),-i);return [d,i?dateText(d):'Today'];}),day)}</select></label></div>
 <p class="summary-line">${!stats.total?translate('Attendance will appear here when the register is marked.'):
 role==='Student'?translate(rows[0].mark):
 ta?`வருகை ${stats.present+stats.late} / ${stats.total} மாணவர்கள்`:`${stats.present+stats.late} of ${stats.total} students in class`}</p>
 <div class="attendance-metric"><div class="donut" style="--percent:${stats.rate||0}%" aria-hidden="true"><span>${icon('Attendance',26)}</span></div><div><small class="kicker">${translate("ATTENDANCE RATE")}</small><div class="metric-value">${stats.rate??'—'}${stats.rate!==null?'<small>%</small>':''}</div><div class="pills"><span class="pill present">${stats.present} ${translate('present')}</span>${stats.late?`<span class="pill late">${stats.late} ${translate('late')}</span>`:''}<span class="pill absent">${stats.absent} ${translate('absent')}</span></div></div></div>
 <div class="progress-foot"><span>${translate("Batch registers")} ${infoTip("register-help","Batches with attendance submitted for the selected date.","தேர்ந்தெடுத்த தேதிக்கு வருகைப் பதிவு சமர்ப்பித்த வகுப்புகளின் எண்ணிக்கை.")}</span><progress aria-label="${translate("Submitted batch registers")}" value="${counted}" max="${groups.length||1}"></progress><b>${counted}/${groups.length} ${translate('submitted')}</b></div></section>
 <div class="dashboard-grid ${role==='Correspondent'?'':'single'}"><section class="surface">${panelTitle('Batches',role==='Student'?'My batch':'Batch overview',dateText(day))}<div class="heat-grid">${groups.map(b=>{
 const r=attendanceStats(rows.filter(s=>s.batch===b.id)),submitted=!!data.registers?.[day]?.[b.id];
 return `<button class="heat ${r.rate===null?'pending':r.rate>=90?'mint':'amber'}" data-action="batchInsight" data-id="${esc(b.id)}"><span><strong>${esc(b.name)}</strong><b>${r.rate===null?'—':r.rate+'%'}</b></span><small>${r.total?`${r.present+r.late}/${r.total} ${translate('in class')}`:translate('Awaiting register')} · ${translate(submitted?'Submitted':'Pending')}</small></button>`;
 }).join('')}</div></section>
 ${role==='Correspondent'?correspondentFollowUp(alerts):''}

 ${role==='Correspondent'?correspondentWeek(week):''}
 ${role==='Correspondent'?academyAboutCard():''}</div></div>`;
}
function alertRow(a){return `<button data-action="history" data-id="${esc(a.id)}" class="alert-row"><span><strong>${esc(a.student.name)}</strong><small>${esc(a.id)} · ${a.attended}/${a.total} ${navLocale==='ta'?'வருகை':'attended'}</small></span><span><b>${a.pct}%</b><progress value="${a.pct}" max="100" aria-label="${translate("Attendance rate")}"></progress></span>${icon('chevron',14)}</button>`;}
function sheet(title,body){
 if(dialog.open)dialog.close();
 form.onsubmit=e=>e.preventDefault();
 form.innerHTML=`<div class="sheet-title"><h2 id="dialog-title">${esc(translate(title))}</h2>${button('Close','cancel')}</div>${body}`;
 dialog.showModal();
 dialog.scrollTop=0;
}
let drawerTrigger;
function closeDrawer(){
 const drawer=document.querySelector('#campus-drawer');
 if(!drawer)return;
 drawer.remove();
 app.inert=false;
 document.querySelector('header').inert=false;
 drawerTrigger?.focus({preventScroll:true});
 drawerTrigger=undefined;
 document.body.classList.remove('drawer-open');
}
function groupedNavigation(items, renderItem){
 const groups=[['Every Day','தினசரி',['Home','Announcements','Attendance']],['Academics','கல்வி',['Batches','Materials','Tests']],['People','மாணவர்கள்',['Students']],['Office','அலுவலகம்',['Fees']]];
 return groups.map(([title,ta,keys])=>{const visible=keys.filter(k=>items.includes(k));return visible.length?`<section class="nav-group"><small class="drawer-section">${navLocale==='ta'?ta:title}</small>${visible.map(renderItem).join('')}</section>`:'';}).join('');
}
function openDrawer(){
 if(!role)return;
 closeDrawer();
 const items=groupedNavigation(menus[role],k=>`<button type="button" data-action="nav" data-id="${k}" ${view===k?'aria-current="page"':''}>${icon(k,21)}<span>${esc(menuText(k))}</span></button>`);
 document.body.insertAdjacentHTML('beforeend',`<div id="campus-drawer" class="drawer-shell" role="dialog" aria-modal="true" aria-label="${translate('Main navigation')}"><button tabindex="-1" class="drawer-backdrop" data-action="closeDrawer" aria-label="${translate('Close')}"></button><nav class="drawer-panel" aria-label="${translate('Main navigation')}"><div class="drawer-top"><span class="drawer-logo">${crest}</span><div><strong>Chanakya’s</strong><small>TNPSC Group IV</small></div><button class="drawer-close" data-action="closeDrawer" aria-label="${translate('Close')}">×</button></div><span class="drawer-demo">${translate('Demo workspace')}</span><div class="drawer-links">${items}</div><div class="drawer-bottom"><button data-action="settings">${icon('settings',20)}<span>${translate('Settings')}</span></button><button data-action="switch">${icon('logout',20)}<span>${translate('Switch role')}</span></button><div class="drawer-user"><span>${esc((person||demoNames[role]||role).slice(0,2).toUpperCase())}</span><div><strong>${esc(person||demoNames[role]||role)}</strong><small>${esc(translate(role))}</small></div></div></div></nav></div>`);
 drawerTrigger=document.activeElement;
 app.inert=true;
 document.querySelector('header').inert=true;
 document.body.classList.add('drawer-open');
 document.querySelector('.drawer-close')?.focus();
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('#campus-drawer'))closeDrawer();});
function navigate(pageName,batch='',day=''){
 if(!menus[role]?.includes(pageName))return;
 if(dialog.open)dialog.close();
 closeDrawer();
 app.dataset.direction=menus[role].indexOf(pageName)<menus[role].indexOf(view)?'back':'forward';
 view=pageName;editingRegister=false;page=0;query='';status='';typeFilter='';batchFilter='';attendanceFilter='';rosterQuery='';
 if(role==='Office Admin'&&pageName==='Batches'&&batch){view=pageName='Students';}
 selectedBatch=(pageName==='Batches'||pageName==='Attendance')?batch:'';
 registerDate=day||today();if(pageName==='Materials'||pageName==='Students')batchFilter=batch;
 render();window.scrollTo(0,0);
}
function render(){
 clearTimeout(releaseTimer);
 closeDrawer();
 app.classList.toggle('arrive',app.dataset.view!==(role?view:'Access'));
 setChrome();
 if(!role){app.innerHTML=loginScreen();return;}
 const active=menus[role];
 const item=(k,short=false)=>`<button data-action="nav" data-id="${k}" ${view===k?'aria-current="page"':''}>${icon(k)}<span>${esc(short&&k==='Announcements'&&navLocale!=='ta'?'Notices':menuText(k))}</span></button>`;
 const dock=managesCampus()?['Home','Announcements','Students','Attendance']:active.slice(0,4);
 const actions=view==='Announcements'&&managesCampus()?button('Publish announcement','announcement','',true):
  view==='Tests'&&role==='Faculty'&&scopedBatches().length?button('Schedule test','scheduleTest','',true):
  view==='Students'&&managesCampus()?button('Onboard student','edit','',true):view==='Batches'&&managesCampus()?button('Create batch','newBatch','',true):view==='Materials'&&canPublish()?button('Add material','publish','',true):'';
 app.innerHTML=`<div class="portal"><aside><nav aria-label="${translate("Main navigation")}">${groupedNavigation(active,k=>item(k))}</nav><button class="aside-switch" data-action="switch">${icon('logout',17)} ${translate('Switch role')}</button></aside>
 <div class="workarea">${view==='Home'?'':`<div class="heading"><div><small class="kicker">${icon(view,17)} TNPSC Group IV</small><h1>${esc(translate(pageTitle(view)))}</h1></div>${actions}</div>`}<section id="content"></section></div>
 <nav class="dock" aria-label="${translate("Mobile navigation")}">${dock.map(k=>item(k,true)).join('')}<button data-action="drawer">${icon('more')}<span>${navLocale==='ta'?'மேலும்':'More'}</span></button></nav></div>`;
 const screens={Students:studentsScreen,Batches:batchesScreen,Materials:materialsScreen,Attendance:attendanceScreen,Tests:testsScreen,Fees:feesScreen,Announcements:announcementsScreen};
 if(view==='Home')document.querySelector('#content').innerHTML=dashboard();else screens[view]();
}
function attendanceRows(date, batch, source=data) {
  const entries=source.attendance?.[date] || {};
  const submitted=source.registers?.[date] || {};
  return source.students.flatMap(student=>{
    const entry=entries[student.id];
    const group=entry?.batch || student.batch;
    if (!group || (batch && group!==batch)) return [];
    if (!entry && submitted[group] && date<today()) return [];
    if (role==='Student' && student.id!==person) return [];
    return [{id:student.id,name:student.name,batch:group,mark:entry?.mark || 'Unmarked'}];
  });
}
function countsMarkup(rows) {
  return `<div class="tiles counts">${[...marks,'Unmarked'].map(label=>`<div class="${label.toLowerCase()}"><strong>${rows.filter(r=>r.mark===label).length}</strong><small>${translate(label)}</small></div>`).join('')}</div>`;
}
const draftKey = () => registerDate+'/'+selectedBatch;
function editable() {
  return canMark() && selectedBatch && data.batches.some(b=>b.id===selectedBatch) &&
    (editingRegister || !data.registers?.[registerDate]?.[selectedBatch]);
}
function registerRows() {
  const changes=editable() && registerDrafts.get(draftKey())?.marks;
  return attendanceRows(registerDate,selectedBatch).map(row=>({...row,mark:changes?.[row.id] || row.mark}));
}
function attendanceScreen() {
  const faculty=role==='Faculty', batches=data.batches;
  if(faculty && !selectedBatch) selectedBatch=scopedBatches()[0]?.id || batches[0]?.id || '';
  const batchControl=role==='Student'?'':`<label>${translate("Batch")}<select id="registerBatch">${faculty?'':`<option value="">${translate("All batches")}</option>`}${options(batches.map(b=>[b.id,b.name]),selectedBatch)}</select></label>`;
  document.querySelector('#content').innerHTML=`<section class="panel register">
    <div class="controls"><label>${translate("Register date")}<input type="date" id="registerDate" value="${esc(registerDate)}" max="${today()}"></label>${batchControl}
    <label>${translate("Show")}<select id="attendanceFilter">${options(['',...marks,'Unmarked'].map(x=>[x,x||'All statuses']),attendanceFilter)}</select></label></div>
    <div id="registerSummary"></div>
    ${role==='Student'?'':`<label class="roster-search">${translate("Find a student")}<input type="search" id="rosterSearch" placeholder="${translate("Search name or student ID")}"></label>`}
    <div id="registerRoster"></div></section>`;
  const input=document.querySelector('#rosterSearch');
  if(input) input.value=rosterQuery;
  drawRoster();
}
function drawRoster() {
  const rows=registerRows();
  const open=editable();
  const done=rows.filter(r=>r.mark!=='Unmarked').length;
  const stamp=data.registers?.[registerDate]?.[selectedBatch];
  const attribution=register=>esc(translate('Last submitted by'))+': '+esc(translate(register.author))+
    (register.time?' · '+esc(testStartText(register.time)):'');
  const batches=managesCampus()&&!selectedBatch?data.batches.map(b=>{
    const list=rows.filter(r=>r.batch===b.id);
    const recorded=list.filter(r=>r.mark!=='Unmarked').length;
    const register=data.registers?.[registerDate]?.[b.id];
    return `<div><strong>${esc(b.name)}</strong><p>${register?attribution(register):esc(translate('Pending submission'))} · ${recorded}/${list.length} ${navLocale==='ta'?'பதிவானது':'marked'}</p><progress value="${recorded}" max="${list.length||1}" aria-label="${translate("Marked students")}"></progress></div>`;
  }).join(''):'';
  const actions=open && rows.length?`<div class="register-actions"><strong>${done} / ${rows.length} ${navLocale==='ta'?'பதிவானது':'marked'}</strong>
    <button data-action="fill" ${done===rows.length?'disabled':''}>${translate("Mark remaining present")}</button>${infoTip("remaining-help","Only unmarked students are marked present. Existing late and absent marks are kept.","இதுவரை பதிவு செய்யாத மாணவர்களுக்கு மட்டும் வருகை குறிக்கப்படும். ஏற்கெனவே குறித்த தாமதம், வராமை பதிவுகள் அப்படியே இருக்கும்.")}
    <button class="primary" data-action="submitRegister" ${done===rows.length?'':'disabled'}>${translate("Submit register")}</button></div>`:
    stamp?`<div class="register-actions">${canMark()?button('Correct register','editRegister'):''}</div>`:'';
  document.querySelector('#registerSummary').innerHTML=countsMarkup(rows)+(batches?`<div class="batch-summary">${batches}</div>`:'')+ (stamp&&role!=='Student'?'<p class="meta">'+attribution(stamp)+'</p>':'')+actions;
  const q=rosterQuery.trim().toLowerCase();
  const list=rows.filter(s=>(!attendanceFilter || s.mark===attendanceFilter) && (s.name+' '+s.id).toLowerCase().includes(q));
  document.querySelector('#registerRoster').innerHTML=list.length?list.map(s=>`<article class="roster-entry"><div><strong>${esc(s.name)}</strong><small>${esc(s.id)} · ${esc(batchName(s.batch))}</small></div>
    ${open?`<div class="segments" role="group" aria-label="Attendance for ${esc(s.name)}">${['Present','Late','Absent'].map(m=>`<button data-action="mark" data-student="${esc(s.id)}" data-id="${m}" class="${m.toLowerCase()}" aria-pressed="${s.mark===m}">${translate(m)}</button>`).join('')}</div>`:`<div class="row-actions"><span class="badge ${s.mark.toLowerCase()}">${esc(translate(s.mark))}</span>${stamp&&canMark()&&['Absent','Late'].includes(s.mark)?attendanceDraft(s.id,s.mark,registerDate):''}</div>`}</article>`).join(''):empty('No students match this selection.');
}
function registerSnapshot(date,batch,source) {
  return JSON.stringify([attendanceRows(date,batch,source),source.registers?.[date]?.[batch]]);
}
function startRegisterDraft() {
  const key=draftKey();
  if(!registerDrafts.has(key)) registerDrafts.set(key,{marks:{},base:registerSnapshot(registerDate,selectedBatch,data)});
  return registerDrafts.get(key).marks;
}
function updateDraft(id, mark) {
  if (!editable() || !marks.includes(mark) || !attendanceRows(registerDate,selectedBatch).some(s=>s.id===id)) return;
  startRegisterDraft()[id]=mark;
  const restore = document.activeElement?.dataset.action==='mark';
  drawRoster();
  if(restore) document.querySelector(`[data-student="${CSS.escape(id)}"][aria-pressed="true"]`)?.focus({preventScroll:true});
}
function fillRegister() {
  if (!editable()) return;
  const changes=startRegisterDraft();
  for (const row of registerRows()) if (row.mark==='Unmarked') changes[row.id]='Present';
  drawRoster();
}
async function submitRegister() {
  if (view!=='Attendance'||!editable()) return;
  const batch=selectedBatch, date=registerDate, key=draftKey(), actor=role==='Faculty'?person:demoNames[role];
  const rows=registerRows();
  if(!rows.length || rows.some(s=>!marks.includes(s.mark))) return;
  const previous=attendanceRows(registerDate,selectedBatch);
  const expectedMarks=new Set(previous.map(row=>row.id+':'+row.mark));
  const expected=registerDrafts.get(key)?.base??registerSnapshot(date,batch,data);
  try {
    const commit=()=>save(next=>{
      if (registerSnapshot(date,batch,next)!==expected) throw Error('The register changed in another tab. Review the latest marks and submit again.');
      next.attendance = next.attendance || {};
      const entries=next.attendance[date] = next.attendance[date] || {};
      for(const row of rows) entries[row.id]={batch,mark:row.mark};
      next.registers = next.registers || {};
      const submitted=next.registers[date] = next.registers[date] || {};
      submitted[batch]={author:actor,time:new Date().toISOString()};
    });
    if(globalThis.navigator?.locks) await navigator.locks.request(storeKey,commit); else commit();
    registerDrafts.delete(key);
    if(view!=='Attendance'||draftKey()!==key||!canMark()) return;
    editingRegister=false;
    tell('Attendance register submitted');
    const alerts=rows.filter(row=>['Late','Absent'].includes(row.mark)&&!expectedMarks.has(row.id+':'+row.mark))
      .map(row=>({row,link:attendanceDraft(row.id,row.mark,date)})).filter(item=>item.link);
    if(alerts.length)sheet('Attendance WhatsApp drafts',alerts.map(({row,link})=>`<div class="history-line"><span>${esc(row.name)} · ${translate(row.mark)}</span>${link}</div>`).join(''));
  } catch(error) {
    data=loadData();
    registerDrafts.delete(key);
    if(view!=='Attendance'||draftKey()!==key)return;
    editingRegister=false;
    tell(error.message);
  }
  attendanceScreen();
}
function studentsScreen() {
  const admitted=data.students.filter(s=>s.batch).length;
  document.querySelector('#content').innerHTML=`<div class="statline"><span>${data.students.length} ${navLocale==='ta'?'பதிவுகள்':'records'}</span><span>${admitted} ${navLocale==='ta'?'சேர்க்கைகள்':'admitted'}</span><span>${data.students.length-admitted} ${navLocale==='ta'?'விசாரணைகள்':'enquiries'}</span></div><div class="panel"><div class="controls"><input id="search" aria-label="${translate("Search students")}" placeholder="${translate("Search name, mobile or ID")}" value="${esc(query)}"><select id="status" aria-label="${translate("Admission status")}">${options([['','All statuses'],['Admitted','Admitted'],['Enquiry','Enquiry']],status)}</select><select id="batchFilter" aria-label="${translate("Batch")}"><option value="">${translate("All batches")}</option>${batchOptions(batchFilter)}</select></div><div id="results"></div></div>`;
  studentResults();
}
function studentResults() {
  const matches=data.students.filter(s=>(!status || status===(s.batch?'Admitted':'Enquiry'))&&(!batchFilter || s.batch===batchFilter)&&[s.id,s.name,s.phone].some(v=>v.toLowerCase().includes(query.trim().toLowerCase())));
  page=Math.min(page,Math.max(0,Math.ceil(matches.length/12)-1));
  document.querySelector('#results').innerHTML=matches.length?`<div class="scroll"><table><thead><tr><th>${translate("Student")}</th><th>${translate("Batch")}</th><th>${translate("Status")}</th><th>${translate("Action")}</th></tr></thead><tbody>${matches.slice(page*12,page*12+12).map(s=>`<tr><td><div class="record-person"><span aria-hidden="true">${esc(Array.from(s.name)[0])}</span><div><strong>${esc(s.name)}</strong><br><small>${esc(s.id)} · ${esc(s.phone)}</small></div></div></td><td>${esc(batchName(s.batch))}</td><td><span class="badge ${s.batch?'':'pending'}">${translate(s.batch?'Admitted':'Enquiry')}</span></td><td>${managesCampus()?button(s.batch?'Edit':'Review / admit','edit',s.id)+(!s.batch&&s.whatsapp?button('WhatsApp follow-up','enquiryDraft',s.id):''):esc(s.id)}</td></tr>`).join('')}</tbody></table></div><div class="pager"><button data-action="prev" ${page===0?'disabled':''}>${translate("Previous")}</button><span>${page*12+1}–${Math.min(page*12+12,matches.length)} of ${matches.length}</span><button data-action="next" ${(page+1)*12>=matches.length?'disabled':''}>${translate("Next")}</button></div>`:empty('No matching students. Try another name or filter.');
}
function batchesScreen() {
  const batch=data.batches.find(b=>b.id===selectedBatch);
  const list=scopedBatches();
  const content=document.querySelector('#content');
  if(!batch){
    content.innerHTML=`<div class="grid">${list.map(b=>`<article class="card"><small class="tag">${course}</small><h2>${esc(b.name)}</h2><p class="muted">${data.students.filter(s=>s.batch===b.id).length} ${navLocale==='ta'?'மாணவர்கள்':'students'} · ${data.materials.filter(m=>m.batch===b.id).length} ${navLocale==='ta'?'பாட வளங்கள்':'materials'}</p>${button('View batch','batch',b.id)}</article>`).join('')}</div>`;return;
  }
  const students=data.students.filter(s=>s.batch===batch.id);
  content.innerHTML=`${button('← All batches','batch','')}<div class="panel" style="margin-top:16px"><div class="heading"><div><small class="tag">${translate("Batch workspace")}</small><h2>${esc(batch.name)}</h2><p class="muted">${students.length} ${navLocale==='ta'?'மாணவர்கள்':'enrolled'} · ${esc(facultyFor(batch))}</p></div>${canPublish()?button('Add material','publish',batch.id,true):''}</div><h3>${translate("Study materials")}</h3>${materialRows(data.materials.filter(m=>m.batch===batch.id))}${role!=='Student'?`<details><summary>${translate('Student roster')} (${students.length})</summary>${students.map(s=>`<div class="row"><span>${esc(s.name)} · ${esc(s.id)}</span>${managesCampus()?button('Edit','edit',s.id):''}</div>`).join('')}</details>`:''}</div>`;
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
function isUploadedPdf(url){
 return /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/.test(url||'');
}
function isSamplePdf(url){
 return seed.materials.some(item=>item.type!=='Videos'&&item.url===url);
}
function previewMaterial(id){
 const item=data.materials.find(m=>m.id===id&&m.type!=='Videos'&&scopeGroups().some(b=>b.id===m.batch));
 if(!item||(role==='Student'&&item.protected)||(!isSamplePdf(item.url)&&!isUploadedPdf(item.url)))return;
 if(previewUrl)URL.revokeObjectURL(previewUrl);
 previewUrl=undefined;
 if(isUploadedPdf(item.url)){
   const bytes=Uint8Array.from(atob(item.url.split(',')[1]),c=>c.charCodeAt(0));
   previewUrl=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
 }
 sheet(item.title,`<div class="pdf-preview"><object data="${esc(previewUrl||item.url)}" type="application/pdf" aria-label="${esc(item.title)}"><p>${translate('This browser cannot display the PDF inline.')}</p></object>${downloadPdf(item)}</div>`);
}
function downloadPdf(item){
 return `<a class="button" href="${esc(item.url)}" download="${esc('Group-IV-'+item.title.replace(/[^\p{L}\p{N}-]+/gu,'-')+'.pdf')}">${translate('Download PDF ↓')}</a>`;
}
const materialArt = {
  Videos: `<rect x="5" y="13" width="70" height="54" rx="13" fill="#943e30"/>
    <rect x="5" y="9" width="70" height="53" rx="13" fill="#c2533e"/>
    <path d="M11 28Q29 12 62 12H18Q11 13 11 20" fill="#fff" opacity=".18"/>
    <path d="M34 21v23l19-11.5Z" fill="#fffaf1"/>
    <path d="M15 52h50" stroke="#fba893" stroke-width="3"/><path d="M15 52h20" stroke="white" stroke-width="3"/>
    <circle class="scrubber" cx="35" cy="52" r="4" fill="white"/>`,
  'Test materials': `<rect x="12" y="9" width="53" height="65" rx="9" fill="#146052"/>
    <rect x="18" y="15" width="41" height="52" rx="4" fill="#fbfff7"/>
    <rect x="26" y="5" width="25" height="14" rx="5" fill="#e5a849"/>
    <path d="M36 30h14M36 42h14M36 54h9" stroke="#819d94" stroke-width="3"/>
    <path d="M22 29l3 3 5-6M22 41l3 3 5-6M22 53l3 3 5-6" stroke="#14705f" stroke-width="2.5" fill="none"/>
    <circle cx="60" cy="58" r="15" fill="#259579"/><path class="tick" d="M52 58l6 6 10-12" stroke="white" stroke-width="4" fill="none"/>`,
  'Question papers': `<rect x="13" y="11" width="45" height="60" rx="6" transform="rotate(-12 35 40)" fill="#668ec7"/>
    <rect x="22" y="8" width="45" height="59" rx="6" fill="#fbfdff" stroke="#315c91" stroke-width="2"/>
    <path d="M31 20h14m-14 9h26M31 38h19M31 47h9" stroke="#668ec7" stroke-width="3"/>
    <circle cx="58" cy="56" r="17" fill="#2a5796"/>
    <path d="M52 52a6 6 0 1 1 9 5q-3 1-3 4m0 5v.1" fill="none" stroke="white" stroke-width="3.5"/>`,
  Notes: `<g transform="rotate(-7 40 40)"><rect x="9" y="10" width="51" height="61" rx="6" fill="#ecb74e"/>
    <path d="M9 21h51v34L45 69H9Z" fill="#fff3bf"/><path d="M45 69V55h15" fill="#e29934"/>
    <path d="M19 31h30M19 40h23M19 49h14" stroke="#ad732e" stroke-width="3"/></g>
    <g class="pencil"><g transform="rotate(35 55 40)"><rect x="48" y="6" width="15" height="51" rx="4" fill="#be5134"/>
    <path d="M48 15h15v43H48Z" fill="#f3a31f"/><path d="M58 15h5v43h-5" fill="#cd701e"/>
    <path d="M48 58h15l-7.5 14Z" fill="#dfa875"/><path d="M52 66h7l-3.5 7Z" fill="#31423d"/></g></g>`,
  'Study Material': `<path d="M6 60V20q0-6 6-6h19l8 8h26q6 0 6 6v34Z" fill="#583b72"/>
    <rect x="14" y="26" width="49" height="33" rx="4" fill="white"/>
    <path d="M6 62l5-25h66l-6 26q-1 4-6 4H12q-6 0-6-5" fill="#916bab"/><path d="M24 48h20" stroke="white" stroke-width="4"/>`
};
function materialIcon(item) {
  const art=materialArt[item.type] || materialArt['Study Material'];
  return `<span class="media-art" aria-hidden="true"><svg viewBox="0 0 80 80" stroke-linecap="round" stroke-linejoin="round">${art}</svg>${item.protected?'<span class="protected-mark">'+icon('shield',16)+'</span>':''}</span>`;
}
function materialRows(items) {
  return items.length?[...items].sort((a,b)=>b.date.localeCompare(a.date)).map(m=>{
    const video=m.type==='Videos';
    const actions=role==='Student'&&m.protected?protectedMaterialAction(m):video?(youtubeLink(m.url)?`<a class="button" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${translate('Watch on YouTube ↗')}</a>`:`<small class="meta">${translate('YouTube link required')}</small>`):
      (isSamplePdf(m.url)||isUploadedPdf(m.url))?button('View PDF','previewMaterial',m.id)+downloadPdf(m):'';
    return `<article class="row resource" data-media="${video?'video':m.protected?'protected':'document'}"><div class="resource-info">${materialIcon(m)}<div><small class="tag">${esc(translate(m.type))} · ${esc(m.subject)}</small><h3>${esc(m.title)}</h3><p class="meta">${esc(batchName(m.batch))} · ${esc(m.date.slice(0,10))}${video?'':' · '+Math.max(1,Math.ceil(m.size/1024))+' KB'}</p></div></div><div class="row-actions">${actions}</div></article>`;
  }).join(''):empty('No materials here yet.');
}
function protectedMaterialAction(material) {
  const request=(data.downloadRequests||[]).find(entry=>entry.material===material.id&&entry.student===person);
  if(request?.state==='pending')return '<span class="badge pending">'+translate('Pending approval')+'</span>';
  if(request?.state==='approved')return button('Download PDF ↓','consumeDownload',material.id,true);
  return button('Request to download','requestDownload',material.id);
}

function approvalQueue() {
  if(!managesCampus())return '';
  const rows=(data.downloadRequests||[]).filter(entry=>entry.state==='pending').flatMap(entry=>{
    const student=findStudent(entry.student);
    const material=data.materials.find(item=>item.id===entry.material);
    if(!material?.protected||student?.batch!==material.batch)return [];
    const detail=esc(student.name)+' · '+esc(batchName(material.batch));
    return ['<div class="row"><div><strong>'+esc(material.title)+'</strong><br><small>'+detail+'</small></div>'+button('Approve download','approveDownload',entry.id,true)+'</div>'];
  });
  return rows.length?'<section class="panel"><h2>'+translate('Download requests')+'</h2>'+rows.join('')+'</section>':'';
}

async function handleProtectedDownload(action,id) {
  if(view!=='Materials')return;
  if(action==='approveDownload'?!managesCampus():role!=='Student')return;
  let paper;
  const commit=()=>save(next=>{
    const requests=next.downloadRequests??=[];
    const request=requests.find(entry=>action==='approveDownload'?entry.id===id:entry.material===id&&entry.student===person);
    const student=next.students.find(entry=>entry.id===(action==='approveDownload'?request?.student:person));
    const material=next.materials.find(item=>item.id===(action==='approveDownload'?request?.material:id));
    if(!material?.protected||!student?.batch||student.batch!==material.batch)return;
    if(action==='requestDownload'&&(!request||request.state==='used')){
      const fresh={id:newDemoId(),material:id,student:person,state:'pending'};
      if(request)Object.assign(request,fresh); else requests.push(fresh);
    }
    if(action==='approveDownload'&&request?.state==='pending'){
      request.state='approved';
      request.approvedBy=demoNames[role];
    }
    if(action==='consumeDownload'&&request?.state==='approved'&&(isUploadedPdf(material.url)||isSamplePdf(material.url))){
      request.state='used';
      paper=material;
    }
  });
  if(globalThis.navigator?.locks) await navigator.locks.request(storeKey,commit); else commit();
  if(paper){
    const link=document.createElement('a');
    link.href=paper.url;
    link.download='Group-IV-'+paper.title.replace(/[^\p{L}\p{N}-]+/gu,'-')+'.pdf';
    link.click();
  }
  if(view==='Materials')materialsScreen();
}

function materialsScreen() {
  document.querySelector('#content').innerHTML=`<div class="panel"><div class="controls"><input id="search" aria-label="${translate("Search materials")}" placeholder="${translate("Search title or subject")}" value="${esc(query)}">${role!=='Student'?`<select id="batchFilter" aria-label="${translate("Batch")}"><option value="">${translate("All batches")}</option>${batchOptions(batchFilter)}</select>`:''}</div><div class="tabs" aria-label="${translate("Material categories")}">${['',...types].map(t=>`<button data-action="category" data-id="${t}" aria-pressed="${t===typeFilter}">${translate(t||'All materials')}</button>`).join('')}</div><div id="results"></div></div>`;
  document.querySelector('#content').insertAdjacentHTML('beforeend',approvalQueue());
  materialResults();
}
function materialResults() {
  const batch=role==='Student'?findStudent(person)?.batch:batchFilter;
  document.querySelector('#results').innerHTML=materialRows(data.materials.filter(m=>(role!=='Faculty'||scopedBatches().some(b=>b.id===m.batch))&&(role==='Student'?Boolean(batch) && m.batch===batch:!batch||m.batch===batch)&&(!typeFilter||m.type===typeFilter)&&(m.title+' '+m.subject).toLowerCase().includes(query.trim().toLowerCase())));
}
const audienceOptions=[
  ['all','Everyone on record'],['students','All students'],['teachers','Teachers'],['enquiries','Enquiry contacts']
];

function announcementRecipients(groups,batch,manual) {
  const chooseAll=groups.includes('all');
  const people=data.students.filter(student=>chooseAll||
    (student.batch&&(groups.includes('students')||student.batch===batch))||
    (!student.batch&&groups.includes('enquiries')))
    .map(student=>({name:student.name,phone:student.whatsapp||student.phone}));
  if(chooseAll||groups.includes('teachers')){
    people.push(...mentors.map(name=>({name,phone:data.teacherContacts?.[name]||''})));
  }
  for(const phone of manual)people.push({name:phone,phone});
  const unique=new Map();
  let missing=0;
  for(const {name,phone} of people){
    if(!/^[6-9][0-9]{9}$/.test(phone)){missing++;continue;}
    if(!unique.has(phone))unique.set(phone,name);
  }
  return {unique,missing};
}

function announcementsScreen() {
  document.querySelector('#content').innerHTML='<section class="panel communications">'+
    '<div class="row-actions">'+button('Prepare WhatsApp announcement','prepareAnnouncement')+
    button('Teacher WhatsApp contacts','teacherContacts')+'</div>'+
    '<p class="meta">'+translate('Demo opens individual WhatsApp drafts. Confirm each message in WhatsApp before sending.')+'</p>'+
    noticeList((data.announcements||[]).map(a=>({...a,label:'Announcement',symbol:'bell'})))+
    '</section>';
}

function teacherContacts() {
  if(!managesCampus()||view!=='Announcements')return;
  const fields=mentors.map((name,index)=>'<label>'+esc(name)+'<input name="teacher'+index+'" type="tel" pattern="[6-9][0-9]{9}" maxlength="10" value="'+esc(data.teacherContacts?.[name])+'"></label>').join('');
  modal('Teacher WhatsApp contacts',fields,'Save record',fd=>{
    save(next=>{next.teacherContacts=Object.fromEntries(mentors.map((name,index)=>[name,String(fd.get('teacher'+index)||'')]));});
    tell('Teacher contacts saved');
  });
}

function prepareAnnouncement() {
  if(!managesCampus()||view!=='Announcements')return;
  const body=`${textField('Title','title')}<label>${translate('Announcement')}<textarea name="detail" required rows="4" maxlength="500"></textarea></label>
    <fieldset><legend>${translate('Recipients')}</legend>${audienceOptions.map(([id,label])=>`<label><input name="group" type="checkbox" value="${id}"> ${translate(label)}</label>`).join('')}</fieldset>
    <label>${translate('Specific batch')}<select name="batch"><option value="">—</option>${batchOptions()}</select></label>
    <label>${translate('Additional WhatsApp numbers')}<textarea name="numbers" rows="2" maxlength="1000"></textarea></label>`;
  modal('Prepare WhatsApp announcement',body,'Preview recipients',fd=>{
    const title=requiredText(fd,'title'), detail=requiredText(fd,'detail');
    const manual=String(fd.get('numbers')||'').split(/[,;\n]+/).map(value=>value.trim().replace(/^\+91[ -]?/,'').replace(/[ -]/g,'')).filter(Boolean);
    if(manual.some(phone=>!/^[6-9][0-9]{9}$/.test(phone)))throw Error('Enter 10-digit Indian mobile numbers, one per line.');
    const {unique,missing}=announcementRecipients(fd.getAll('group'),fd.get('batch'),manual);
    if(!unique.size)throw Error('Select recipients with a valid WhatsApp number.');
    const rows=Array.from(unique,([phone,name])=>'<div class="history-line"><span>'+esc(name)+'</span>'+whatsappLink({whatsapp:phone},title+'\n\n'+detail)+'</div>').join('');
    setTimeout(()=>{if(view==='Announcements'&&managesCampus())sheet(title,'<p>'+esc(detail)+'</p><p>'+unique.size+' '+translate('recipients')+(missing?' · '+missing+' '+translate('contacts missing a valid number'):'')+'</p>'+rows);},0);
  });
}

function feeAmounts(dataSet,student) {
  return dataSet.fees?.[student.id]?.[student.batch];
}

function currency(paise) {
  return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(paise/100);
}

function feesScreen() {
  const students=data.students.filter(student=>student.batch&&(role==='Student'?student.id===person:!batchFilter||student.batch===batchFilter));
  const records=students.map(student=>{
    const fee=feeAmounts(data,student);
    const paid=fee?.payments.reduce((sum,payment)=>sum+payment.amount,0)??0;
    return {student,fee,paid};
  });
  const controls=role==='Student'?'':'<div class="controls"><label>'+translate('Batch')+
    '<select id="feeBatch"><option value="">'+translate('All batches')+'</option>'+batchOptions(batchFilter)+'</select></label></div>';
  const totals=records.reduce((sum,{fee,paid})=>({total:sum.total+(fee?.total??0),paid:sum.paid+paid}),{total:0,paid:0});
  const headers=['Student','Batch','Total fee','Paid','Pending','Action'].map(label=>'<th>'+translate(label)+'</th>').join('');
  const rows=records.map(({student,fee,paid})=>{
    let actions='';
    if(role==='Office Admin')actions=button('Set total fee','feeTotal',student.id)+(fee&&paid<fee.total?button('Record payment','feePayment',student.id):'');
    if(role==='Correspondent'&&fee&&fee.total>paid)actions=button('Send fee reminder','feeReminder',student.id);
    return '<tr><td>'+esc(student.name)+'</td><td>'+esc(batchName(student.batch))+'</td>'+
      (fee?'<td>'+currency(fee.total)+'</td><td>'+currency(paid)+'</td><td>'+currency(fee.total-paid)+'</td>':'<td colspan="3">'+translate('Fee amount not set')+'</td>')+
      '<td>'+actions+'</td></tr>';
  }).join('');
  const summary=role==='Student'?'':`<div class="statline ledger">
    <span>${translate('Total fee')} <b>${currency(totals.total)}</b></span>
    <span>${translate('Paid')} <b>${currency(totals.paid)}</b></span>
    <span>${translate('Pending')} <b>${currency(totals.total-totals.paid)}</b></span>
  </div>`;
  document.querySelector('#content').innerHTML=summary+'<div class="panel">'+controls+
    (rows?'<div class="scroll"><table><thead><tr>'+headers+'</tr></thead><tbody>'+rows+'</tbody></table></div>':empty('No fee records here yet.'))+'</div>';
  // A colspan represents one unset fee. Index labels by logical column.
  const table=document.querySelector('#content table');
  if(table) for(const row of table.tBodies[0].rows){
    let col=0;
    for(const cell of row.cells){
      cell.dataset.label=table.tHead.rows[0].cells[col].textContent;
      col+=cell.colSpan;
    }
  }
}

function feeEntry(id,payment=false) {
  const student=findStudent(id);
  if(role!=='Office Admin'||view!=='Fees'||!student?.batch)return;
  const {batch}=student;
  const title=payment?'Record payment':'Set total fee';
  const current=feeAmounts(data,student);
  const value=payment||!current?'':String(current.total/100);
  modal(title,textField('Amount (₹)','amount',value,'type="number" min="0.01" max="10000000" step="0.01"'),title,fd=>{
    const raw=requiredText(fd,'amount');
    if(!/^\d{1,8}(?:\.\d{1,2})?$/.test(raw)||Number(raw)<=0||Number(raw)>10000000)throw Error('Enter a valid positive amount.');
    const amount=Math.round(Number(raw)*100);
    save(next=>{
      if(next.students.find(entry=>entry.id===id)?.batch!==batch)throw Error('The student’s batch changed. Reopen the record.');
      next.fees??={};
      next.fees[id]??={};
      const fee=next.fees[id][batch];
      const paid=fee?.payments.reduce((sum,item)=>sum+item.amount,0)??0;
      if(payment){
        if(!fee||amount>fee.total-paid)throw Error('Payment exceeds the remaining balance.');
        fee.payments.push({amount,at:new Date().toISOString()});
      }else{
        if(amount<paid)throw Error('The total fee cannot be lower than the amount already paid.');
        next.fees[id][batch]={total:amount,payments:fee?.payments??[]};
      }
    });
    tell('Fee record saved');
  });
}

function feeReminder(id) {
  const student=findStudent(id);
  if(role!=='Correspondent'||view!=='Fees'||!student?.batch)return;
  const fee=feeAmounts(data,student);
  const pending=fee?fee.total-fee.payments.reduce((sum,item)=>sum+item.amount,0):0;
  if(pending<=0)return;
  const message='Hello, the remaining fee for '+student.name+' ('+batchName(student.batch)+') at Chanakya’s IAS Academy is '+currency(pending)+'. Please contact the office if you need any help.';
  const links=[['Parent / guardian mobile (optional)',student.guardianPhone],['Student contact',student.whatsapp||student.phone]]
    .filter((entry,index,all)=>entry[1]&&all.findIndex(other=>other[1]===entry[1])===index)
    .map(([label,phone])=>whatsappLink({whatsapp:phone},message,label)).filter(Boolean);
  sheet('Send fee reminder','<p>'+esc(message)+'</p><div class="row-actions">'+(links.join('')||empty('No valid WhatsApp contact recorded.'))+'</div>');
}

function visibleTests() {
  if (role!=='Student'&&role!=='Faculty') return [];
  const batches = new Set(scopeGroups().map(batch=>batch.id));
  return (data.tests||[]).filter(test=>batches.has(test.batch));
}

function testStartText(startsAt) {
  const formatter = new Intl.DateTimeFormat(navLocale==='ta'?'ta-IN':'en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'});
  return formatter.format(new Date(startsAt))+' IST';
}

function testsScreen() {
  clearTimeout(releaseTimer);
  const now = Date.now();
  const tests = visibleTests().sort((a,b)=>a.startsAt-b.startsAt);
  const rows = tests.map(test=>{
    const released = test.startsAt<=now;
    const action = released&&role==='Student'?button('View test','viewTest',test.id,true):'';
    const state = esc(translate(released?'Available':'Scheduled'));
    const details = [batchName(test.batch),testStartText(test.startsAt),test.teacher].map(esc).join(' · ');
    return '<article class="row paper" id="test-'+esc(test.id)+'" tabindex="-1"><div><small class="tag">'+state+'</small><h3>'+esc(test.title)+'</h3><p class="meta">'+details+'</p></div><div class="row-actions">'+action+'</div></article>';
  }).join('');
  document.querySelector('#content').innerHTML = '<div class="panel">'+(rows||'<div class="test-empty"><span aria-hidden="true">'+icon('calendar',46)+'</span>'+empty('No tests scheduled yet.')+'</div>')+'</div>';
  const next = role==='Student'&&tests.find(test=>test.startsAt>now);
  if (next) releaseTimer = setTimeout(testsScreen,Math.min(next.startsAt-now,2147483647));
}

function scheduleTest() {
  if (role!=='Faculty'||view!=='Tests'||!scopedBatches().length) return;
  const fields = textField('Test title','title')+
    '<label>'+translate('Batch')+'<select name="batch" required>'+batchOptions()+'</select></label>'+
    '<label>'+translate('Start date and time (IST)')+'<input name="startsAt" type="datetime-local" required></label>'+
    '<label>'+translate('Question paper PDF (up to 1.5 MB)')+'<input name="file" type="file" accept=".pdf,application/pdf" required></label>';
  modal('Schedule test',fields,'Schedule test',async fd=>{
    const test = {
      id:newDemoId(),
      title:requiredText(fd,'title'),
      batch:fd.get('batch'),
      teacher:person,
      startsAt:Date.parse(requiredText(fd,'startsAt')+':00+05:30')
    };
    if (!scopedBatches().some(batch=>batch.id===test.batch)) throw Error('Select an assigned batch.');
    if (!Number.isFinite(test.startsAt)||test.startsAt<=Date.now()) throw Error('Choose a future date and time.');
    test.url = await uploadedPdf(fd.get('file'));
    if (test.startsAt<=Date.now()) throw Error('Choose a future date and time.');
    save(next=>{
      next.tests ??= [];
      next.tests.unshift(test);
    });
    tell('Test scheduled. The batch can see it now.');
  });
}

function modal(title, fields, action, submit) {
  form.innerHTML=`<h2 id="dialog-title">${esc(translate(title))}</h2>${fields}<p class="error" role="alert"></p><div class="buttons" style="margin-top:18px"><button class="primary" type="submit">${esc(translate(action))}</button>${button('Cancel','cancel')}</div>`;
  form.onsubmit=async event=>{
    event.preventDefault();const submitBtn=form.querySelector('[type=submit]');submitBtn.disabled=true;
    const submitForm=form.onsubmit;
    const errorText=form.querySelector('.error');
    errorText.textContent='';
    try {
      await submit(new FormData(form));
      if(form.onsubmit===submitForm){dialog.close();render();}
    }
    catch(error){
      errorText.textContent=translate(error.name==='QuotaExceededError'?'Browser storage is full. Try a smaller PDF.':error.message);
      errorText.scrollIntoView({block:'nearest'});
    }
    finally{submitBtn.disabled=false;}
  };
  dialog.showModal();
  dialog.scrollTop=0;
}
function textField(label,name,value='',extra='') {
  return `<label>${translate(label)}<input name="${name}" value="${esc(value)}" required maxlength="100" ${extra}></label>`;
}
function requiredText(fd,key) {
  const value=String(fd.get(key)||'').trim();
  if(!value)throw Error('Please complete all required fields.');
  return value;
}
const onboardingFields = [
  ['birthDate','Date of birth','type="date"'],
  ['gender','Gender'],
  ['bloodGroup','Blood group',['A+','A−','B+','B−','AB+','AB−','O+','O−','Unknown']],
  ['address','Street address'],
  ['district','District'],
  ['pinCode','PIN code','inputmode="numeric" maxlength="6" pattern="[0-9]{6}"'],
  ['secondaryPhone','Secondary mobile number','type="tel" maxlength="10" pattern="[0-9]{10}"'],
  ['email','Email address','type="email"'],
  ['guardianName','Parent / guardian name'],
  ['guardianRelation','Relationship'],
  ['guardianPhone','Parent / guardian mobile (optional)','type="tel" maxlength="10" pattern="[0-9]{10}"'],
  ['qualification','Highest qualification'],
  ['targetExam','Target exam'],
  ['medium','Preferred medium',['Tamil','English']],
  ['joinedOn','Joining date','type="date"'],
  ['religion','Religion'],
  ['community','Community category'],
  ['caste','Caste as shown on certificate']
];

function onboardingField(student,[name,label,attributes='maxlength="150"']) {
  const control = Array.isArray(attributes)
    ? '<select name="'+name+'">'+options([['','Select'],...attributes.map(value=>[value,value])],student?.[name])+'</select>'
    : '<input name="'+name+'" value="'+esc(student?.[name])+'" '+attributes+'>';
  return '<label>'+esc(translate(label))+control+'</label>';
}

async function onboardingAttachment(file,photo=false) {
  if(!file?.size)return '';
  if(file.size>1024*1024)throw Error('Choose a file under 1 MB.');
  const bytes=new Uint8Array(await file.slice(0,8).arrayBuffer());
  const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
  const png=[137,80,78,71,13,10,26,10].every((value,index)=>bytes[index]===value);
  const pdf=String.fromCharCode(...bytes.slice(0,5))==='%PDF-';
  if(!jpeg&&!png&&(photo||!pdf))throw Error(photo?'Choose a JPEG or PNG photo.':'Choose a PDF, JPEG or PNG certificate.');
  const type=jpeg?'image/jpeg':png?'image/png':'application/pdf';
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve('data:'+type+';base64,'+reader.result.split(',')[1]);
    reader.onerror=()=>reject(Error('Could not read the attachment.'));
    reader.readAsDataURL(file);
  });
}

function editStudent(id){
  const student=findStudent(id);
  const details=onboardingFields.map(field=>onboardingField(student,field)).join('');
  const photo=esc(translate('Student photo (optional)'));
  const certificate=esc(translate('Community certificate (optional)'));
  const isStoredAttachment=value=>/^data:(?:image\/(?:png|jpeg)|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(value||'');
  const photoLink=isStoredAttachment(student?.photo)?'<a class="button" href="'+esc(student.photo)+'" download>'+photo+'</a>':'';
  const certificateLink=isStoredAttachment(student?.communityCertificate)?'<a class="button" href="'+esc(student.communityCertificate)+'" download>'+certificate+'</a>':'';
  const fields=`${textField('Full name','name',student?.name,'autocomplete="name"')}${textField('Primary mobile number','phone',student?.phone,'type="tel" pattern="[0-9]{10}" title="Enter 10 digits"')}
    <label>${translate('WhatsApp number (optional)')}<input name="whatsapp" type="tel" pattern="[6-9][0-9]{9}" maxlength="10" value="${esc(student?.whatsapp)}"></label>
    <label><input type="checkbox" name="usePrimary" ${student?.phone&&student.whatsapp===student.phone?'checked':''}> ${translate('Use primary mobile for WhatsApp')}</label>
    <label>${translate('Course')}<input value="${course}" readonly></label>
    <label>${translate('Admission / batch')}<select name="batch"><option value="">${translate('Enquiry · awaiting admission')}</option>${batchOptions(student?.batch)}</select></label>
    <details class="admission" ${student?.batch?'open':''}><summary>${translate('Admission details')}</summary><div class="admission-fields">${details}</div>
    <label>${photo}<input type="file" name="photo" accept="image/jpeg,image/png"></label>${photoLink}
    <label>${certificate}<input type="file" name="communityCertificate" accept="application/pdf,image/jpeg,image/png"></label>${certificateLink}</details>`;
  modal(student?'Student record':'Register student',fields,'Save record',async fd=>{
    const phone=requiredText(fd,'phone');
    const values={name:requiredText(fd,'name'),phone,batch:String(fd.get('batch')||''),whatsapp:fd.get('usePrimary')?phone:String(fd.get('whatsapp')||''),course};
    if(!/^\d{10}$/.test(phone)||values.whatsapp&&!/^[6-9]\d{9}$/.test(values.whatsapp))throw Error('Enter a valid mobile number.');
    for(const [key] of onboardingFields) values[key]=String(fd.get(key)||'').trim();
    if(values.birthDate>today())throw Error('Date of birth cannot be in the future.');
    for(const key of ['photo','communityCertificate']){
      const attachment=await onboardingAttachment(fd.get(key),key==='photo');
      if(attachment)values[key]=attachment;
    }
    save(next=>{
      if(values.batch&&!next.batches.some(batch=>batch.id===values.batch))throw Error('Select an assigned batch.');
      const existing=next.students.find(entry=>entry.id===id);
      if(!values.batch&&values.whatsapp)values.enquiryStart=(existing&&!existing.batch&&existing.whatsapp===values.whatsapp&&existing.enquiryStart)||today();
      else values.enquiryStart='';
      if(existing)Object.assign(existing,values);
      else next.students.unshift({...values,id:'CA-'+String(Math.max(0,...next.students.map(entry=>Number(entry.id.slice(3))||0))+1).padStart(3,'0')});
    });
    tell('Student record saved');
  });
}
function enquiryDraft(id){
 const student=findStudent(id);
 if(!managesCampus()||!student?.whatsapp||student.batch)return;
 const start=student.enquiryStart;
 const schedule=student.followUp??{interval:3,unit:'days',enabled:true};
 const gap=schedule.interval*(schedule.unit==='weeks'?7:1);
 const elapsed=start?Math.max(0,Math.floor((Date.parse(today())-Date.parse(start))/86400000)):0;
 // The next reminder can still be today, but never a time already past in IST.
 const candidate=Math.max(1,Math.ceil(elapsed/gap));
 const due=start && Date.parse(dateShift(start,candidate*gap)+'T'+(schedule.time||'10:00')+':00+05:30');
 const next=candidate+(due && due<Date.now()?1:0);
 const dates=start&&schedule.enabled?Array.from({length:5},(_,i)=>dateShift(start,(next+i)*gap)):[];
 
 const choices=[
   ...(data.announcements||[]).map(a=>[a.title,a.title+' — '+a.detail]),
   ...(data.achievements||[]).map(a=>[a.title,a.title+' — '+a.detail])
 ];
 const defaultMessage=schedule.message||data.enquiryTemplate||`Hi ${student.name}, thank you for enquiring about Chanakya’s IAS Academy. Reply here if you’d like help with admission or batch details.`;
 const links=message=>message.trim()?whatsappLink(student,message):'';
 sheet(student.name,`<p>${translate('Admission follow-up')}</p><p class="meta">${translate('Schedules are saved in this browser. No messages are sent automatically.')}</p>
   <div class="schedule-summary"><span class="badge">${translate(schedule.enabled?'Scheduled · demo':'Paused')}</span><p>${navLocale==='ta'?schedule.interval+' '+(schedule.unit==='weeks'?'வாரங்களுக்கு':'நாட்களுக்கு')+' ஒருமுறை':'Every '+schedule.interval+' '+(schedule.interval===1?esc(schedule.unit.slice(0,-1)):esc(schedule.unit))} · ${esc(schedule.time||'10:00')} IST</p></div>${button('Edit follow-up schedule','scheduleEnquiry',id)}
   ${dates.length?`<section class="schedule-summary"><strong>${translate('Next follow-up dates')}</strong><ol>${dates.map(day=>`<li>${dateText(day)} · ${esc(schedule.time||'10:00')} IST</li>`).join('')}</ol></section>`:''}
   ${choices.length?`<label>${translate('Academy updates')}<select id="enquiryUpdate">${options([['','Choose an update'],...choices.map(([title],i)=>[String(i),title])])}</select></label>`:''}
   <label>${translate('WhatsApp message or brochure link')}<textarea id="enquiryMessage" rows="5" maxlength="1800">${esc(defaultMessage)}</textarea></label>
   <div id="enquiryLink">${links(defaultMessage)}</div>`);
 const message=form.querySelector('#enquiryMessage');
 const updateLink=()=>{form.querySelector('#enquiryLink').innerHTML=links(message.value);};
 message.addEventListener('input',updateLink);
 form.querySelector('#enquiryUpdate')?.addEventListener('change',event=>{
   const update=choices[event.target.value];
   message.value=update?defaultMessage+'\n\n'+update[1]:defaultMessage;
   updateLink();
 });
}
function scheduleEnquiry(id) {
  const student=findStudent(id);
  if(!managesCampus()||!student||student.batch)return;
  const current=student.followUp??{interval:3,unit:'days',enabled:true};
  if(dialog.open)dialog.close();
  const fields=`<p class="meta">${translate('Demo schedule · No automatic WhatsApp delivery')}</p><p><strong>${esc(student.name)}</strong> · ${esc(student.whatsapp||student.phone)}</p><label><input name="enabled" type="checkbox" ${current.enabled?'checked':''}> ${translate('Enable follow-up')} ${translate('(uncheck to pause)')}</label>
    ${textField('Schedule start date','start',student.enquiryStart||today(),'type="date"')}
    ${textField('Send time (IST)','time',current.time||'10:00','type="time"')}
    ${textField('Repeat every','interval',current.interval,'type="number" min="1" max="365" step="1"')}
    <label>${translate('Interval unit')}<select name="unit">${options([['days','Days'],['weeks','Weeks']],current.unit)}</select></label>
    <label>${translate('WhatsApp message or brochure link')}<textarea name="template" rows="4" maxlength="1200">${esc(current.message||data.enquiryTemplate||`Hi ${student.name}, thank you for enquiring about Chanakya’s IAS Academy. Contact us for admission and batch details.`)}</textarea></label><p class="meta">First follow-up occurs one repeat interval after the start date. Scheduling stops once the enquiry is admitted.</p>`;
  modal('Edit follow-up schedule',fields,'Save record',fd=>{
    const interval=Number(requiredText(fd,'interval')), unit=String(fd.get('unit'));
    if(!Number.isInteger(interval)||interval<1||interval>365||!['days','weeks'].includes(unit))throw Error('Choose a valid repeat interval.');
    save(next=>{
      const record=next.students.find(entry=>entry.id===id);
      if(!record||record.batch)throw Error('This enquiry is already admitted.');
      record.followUp={interval,unit,enabled:fd.get('enabled')==='on',time:requiredText(fd,'time'),message:requiredText(fd,'template')};
      record.enquiryStart=requiredText(fd,'start');
    });
    tell('Demo schedule saved — no messages sent');
  });
}

function newBatch(){
  modal('Create batch',`<p class="meta">${course}</p>${textField('Batch name','name')}<label>${translate("Assigned faculty")}<select name="mentor">${options(mentors.map(m=>[m,m]))}</select></label>`,'Create batch',fd=>{
    const name=requiredText(fd,'name');
    save(next=>{if(next.batches.some(b=>b.name.toLowerCase()===name.toLowerCase()))throw Error('A batch with this name already exists.');next.batches.push({id:newDemoId(),name,course,faculty:'Faculty',mentor:fd.get('mentor')});});tell('Batch created');
  });
}
async function uploadedPdf(file) {
  if (file?.size>1.5*1024*1024) throw Error('Choose a PDF under 1.5 MB.');
  if (!file||!(await file.slice(0,5).text()).startsWith('%PDF-')) throw Error('Please choose a valid PDF file.');
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve('data:application/pdf;base64,'+reader.result.split(',')[1]);
    reader.onerror=()=>reject(Error('Could not read the PDF. Try again.'));
    reader.readAsDataURL(file);
  });
}

function publish(id){
  modal('Add study material',`<label>${translate("Publish to batch")}<select name="batch">${batchOptions(id)}</select></label>${textField('Title','title')}${textField('Subject','subject')}<label>${translate("Material type")}<select name="type">${options(types.map(t=>[t,t]),'Notes')}</select></label><div id="source"></div>`,'Publish material',async fd=>{
    const material={id:newDemoId(),date:new Date().toISOString(),title:requiredText(fd,'title'),subject:requiredText(fd,'subject'),batch:fd.get('batch'),type:fd.get('type')};
    if(!scopedBatches().some(b=>b.id===material.batch))throw Error('Select an assigned batch.');
    if(material.type==='Videos'){
      material.url=youtubeLink(requiredText(fd,'url'));
      if (!material.url) throw Error('Paste a YouTube video link, for example https://youtu.be/VIDEO_ID.');
    }else{
      const file=fd.get('file');
      material.url=await uploadedPdf(file);
      material.size=file.size;
      material.protected=fd.get('protected')==='on';
    }
    save(next=>next.materials.unshift(material));tell(navLocale==='ta'?batchName(material.batch)+' வகுப்பில் வெளியிடப்பட்டது':'Published to '+batchName(material.batch));
  });
  const source=()=>{form.querySelector('#source').innerHTML=form.elements.type.value==='Videos'?`<label>${translate("YouTube video link")}<input type="url" name="url" placeholder="https://youtu.be/…" required maxlength="2048"></label>`:`<label>${translate("PDF file (up to 1.5 MB)")}<input required type="file" name="file" accept=".pdf,application/pdf"></label><label><input name="protected" type="checkbox"> ${translate("Protected file")}</label>`;};source();form.elements.type.onchange=source;
}
function drawJump(value){
 const q=value.toLowerCase().trim(),scope=new Set(scopeGroups().map(b=>b.id));
 const pages=menus[role].filter(k=>(navShort[k]+' '+pageTitle(k)+' '+tamil[k]).toLowerCase().includes(q));
 const resources=q?data.materials.filter(m=>scope.has(m.batch)&&(m.title+' '+m.subject).toLowerCase().includes(q)).slice(0,8):[];
 document.querySelector('#jumpList').innerHTML=pages.map(k=>`<button type="button" data-action="nav" data-id="${k}">${icon(k)} ${esc(menuText(k))}</button>`).join('')+resources.map(m=>`<button type="button" data-action="jumpMaterial" data-batch="${esc(m.batch)}" data-id="${esc(m.title)}">${icon('Materials')}${esc(m.title)}</button>`).join('')||empty('No matches.');
}
document.addEventListener('input',e=>{if(e.target.id==='jumpQuery')drawJump(e.target.value);});
document.addEventListener('change',e=>{
 if(e.target.id==='dashboardDay'){dashboardDay=e.target.value;render();}
});
document.addEventListener('click',e=>{
  const target=e.target.closest('[data-action]');if(!target)return;
  const id=target.dataset.id||'';
  switch(target.dataset.action){
    case 'cancel':dialog.close();break;
    case 'switch':closeDrawer();if(dialog.open)dialog.close();enter('');window.scrollTo(0,0);break;
    case 'chooseRole': if(accessRoles.includes(id)){loginChoice=id;render();document.querySelector('[data-action="chooseRole"][aria-pressed="true"]')?.focus();}break;
    case 'signin': if(!role)enter(loginChoice,document.querySelector('#loginPerson')?.value||'');break;
    case 'language':setLanguage(id);break;
    case 'theme':setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');break;
    case 'setTheme':setTheme(id);break;
    case 'settings':closeDrawer();showSettings();break;
    case 'drawer':openDrawer();break;
    case 'closeDrawer':closeDrawer();break;
    case 'jump':sheet(translate('Search workspace'),`<label>${translate("Page or resource")}<input id="jumpQuery" autofocus placeholder="${translate("Search pages and study materials")}"></label><div class="jump-items" id="jumpList"></div>`);drawJump('');break;
    case 'pickDay':dashboardDay=id;render();document.querySelector('.summary-card')?.scrollIntoView({block:'start'});break;
    case 'openRegister':navigate('Attendance',id,dashboardDay);break;
    case 'batchInsight':if(!scopeGroups().some(b=>b.id===id))break;if(role==='Office Admin')navigate('Students',id);else if(menus[role].includes('Attendance'))navigate('Attendance',id,dashboardDay);else navigate('Batches',id);break;
    case 'jumpMaterial':navigate('Materials',target.dataset.batch);query=id;materialsScreen();break;
    case 'enquiries':navigate('Students');status='Enquiry';studentsScreen();break;
    case 'allAlerts':sheet('Attendance follow-up',attendanceAlerts(dashboardDay||today(),scopeGroups()).map(alertRow).join(''));break;
    case 'history':{
      const student=findStudent(id),groups=scopeGroups();
      if(!student||(role==='Student'&&id!==person))break;
      const lines=Array.from({length:7},(_,i)=>{const d=dateShift(dashboardDay||today(),-i), entry=data.attendance?.[d]?.[id];
       return entry&&groups.some(b=>b.id===entry.batch)?`<div class="history-line"><span>${dateText(d)} · ${esc(batchName(entry.batch))}</span><b class="pill ${esc(entry.mark.toLowerCase())}">${esc(translate(entry.mark))}</b></div>`:'';}).join('');
      const alert=attendanceAlerts(dashboardDay||today(),groups).find(a=>a.id===id);
      const end=dashboardDay||today();
      const followUp=alert&&role==='Correspondent'?whatsappLink(student,`Hi ${student.name}, your Chanakya’s IAS Academy attendance from ${dateText(dateShift(end,-6))} to ${dateText(end)} was ${alert.attended} of ${alert.total} marked sessions (${alert.pct}%). Please contact the academy if you need help attending class.`):'';
      if(lines)sheet(student.name,lines+(followUp?`<div class="row-actions sheet-actions">${followUp}</div>`:''));break;}
    case 'nav':navigate(id);break;
    case 'batch':if(view!=='Batches'||(id&&!scopedBatches().some(b=>b.id===id)))return;if(role==='Office Admin'&&id){navigate('Students',id);break;}selectedBatch=id;render();break;
    case 'edit':if(managesCampus())editStudent(id);break;
    case 'newBatch':if(managesCampus())newBatch();break;
    case 'category':{
      typeFilter=id;
      materialsScreen();
      const active=app.querySelector('[data-action="category"][aria-pressed=true]');
      active?.focus({preventScroll:true});
      active?.scrollIntoView({block:'nearest',inline:'nearest'});
      break;
    }
    case 'mark': updateDraft(target.dataset.student,id);break;
    case 'fill': fillRegister();break;
    case 'submitRegister': submitRegister();break;
    case 'editRegister': if(view==='Attendance'&&canMark()&&selectedBatch){startRegisterDraft();editingRegister=true;attendanceScreen();}break;
    case 'achievement':if(role==='Correspondent')modal('Add achievement',textField('Achievement','title')+textField('Student or milestone details','detail'),'Publish achievement',fd=>save(next=>(next.achievements=next.achievements||[]).unshift({title:requiredText(fd,'title'),detail:requiredText(fd,'detail')})));break;
    case 'announcement':if(managesCampus())modal('Publish announcement',textField('Title','title')+`<label>${translate('Announcement')}<textarea name="detail" required rows="4" maxlength="500"></textarea></label>`,'Publish announcement',fd=>save(next=>(next.announcements=next.announcements||[]).unshift({title:requiredText(fd,'title'),detail:requiredText(fd,'detail')})));break;
    case 'previewMaterial':if(view==='Materials')previewMaterial(id);break;
    case 'requestDownload':
    case 'approveDownload':
    case 'consumeDownload':handleProtectedDownload(target.dataset.action,id);break;
    case 'enquiryDraft':enquiryDraft(id);break;
    case 'scheduleEnquiry':scheduleEnquiry(id);break;
    case 'publish':if(canPublish())publish(id);break;
    case 'teacherContacts':teacherContacts();break;
    case 'prepareAnnouncement':prepareAnnouncement();break;
    case 'feeTotal':feeEntry(id);break;
    case 'feePayment':feeEntry(id,true);break;
    case 'feeReminder':feeReminder(id);break;
    case 'scheduleTest':scheduleTest();break;
    case 'testNotice':
      if (role==='Student'&&visibleTests().some(test=>test.id===id)) {
        navigate('Tests');
        document.getElementById('test-'+id)?.focus();
      }
      break;
    case 'viewTest':{
      if (role!=='Student'||view!=='Tests') break;
      const test=visibleTests().find(item=>item.id===id&&item.startsAt<=Date.now()&&isUploadedPdf(item.url));
      if(test) sheet(test.title,'<p>'+esc(testStartText(test.startsAt))+'</p>'+downloadPdf(test));
      break;
    }
    case 'next':page++;studentResults();break;
    case 'prev':page--;studentResults();break;
  }
});
app.addEventListener('change',e=>{
 const el=e.target;
 if(view==='Fees'&&el.id==='feeBatch'){batchFilter=el.value;feesScreen();return;}
 if(view!=='Attendance')return;

 if(['registerBatch','registerDate'].includes(el.id)){editingRegister=false;rosterQuery='';attendanceFilter='';}
 if(el.id==='registerDate'){if(el.value&&el.value<=today())registerDate=el.value;attendanceScreen();}
 if(el.id==='registerBatch'){selectedBatch=el.value;attendanceScreen();}
 if(el.id==='attendanceFilter'){attendanceFilter=el.value;attendanceScreen();}
});
app.addEventListener('input',e=>{
  if(e.target.id==='rosterSearch'){rosterQuery=e.target.value;drawRoster();return;}
  switch(e.target.id){case 'search':query=e.target.value;break;case 'status':status=e.target.value;break;case 'batchFilter':batchFilter=e.target.value;break;case 'typeFilter':typeFilter=e.target.value;break;default:return;}
  page=0;if(view==='Students')studentResults();else materialResults();
});
window.addEventListener('storage',e=>{if(e.key===storeKey){data=loadData();render();}});
function newDemoId(){return typeof crypto.randomUUID==='function'?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');}
async function init(){
try{
  const response=await fetch('./data/academy.json');
  if(!response.ok)throw Error('Campus data unavailable');
  seed=await response.json();data=loadData();startDemoHistory(data);
  const saved=JSON.parse(sessionStorage.getItem(storeKey)||'{}');
  enter(roles.includes(saved.role)?saved.role:'',saved.person);
}catch{app.textContent=translate('Campus could not load. Check your connection, enable browser storage and reload.');}

}
init();
