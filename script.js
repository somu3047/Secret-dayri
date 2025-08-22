/* My Diary - local-first, single-file JS
 * Stores everything in localStorage on this device.
 * Includes optional passcode lock (hashed). Not strong security—just privacy.
 */

const $ = (q, root=document)=>root.querySelector(q);
const $$ = (q, root=document)=>Array.from(root.querySelectorAll(q));

const store = {
  key: 'mydiary.entries.v1',
  passKey: 'mydiary.passcode.hash',
  themeKey: 'mydiary.theme',
  get entries(){ try { return JSON.parse(localStorage.getItem(this.key)) || []; } catch(e){ return []; } },
  set entries(v){ localStorage.setItem(this.key, JSON.stringify(v)); },
  get passHash(){ return localStorage.getItem(this.passKey); },
  set passHash(v){ if(v) localStorage.setItem(this.passKey, v); else localStorage.removeItem(this.passKey); },
  get theme(){ return localStorage.getItem(this.themeKey) || 'dark'; },
  set theme(v){ localStorage.setItem(this.themeKey, v); }
};

// Simple SHA-256 via Web Crypto
async function sha256(text){
  const enc = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join('');
}

let state = {
  currentId: null,
  filteredDate: null
};

// UI elements
const entryList = $('#entryList');
const titleInput = $('#title');
const moodSelect = $('#mood');
const dateField = $('#dateField');
const contentArea = $('#content');
const imageInput = $('#imageInput');
const imagePreview = $('#imagePreview');
const dateFilter = $('#dateFilter');
const newEntryBtn = $('#newEntryBtn');
const saveBtn = $('#saveBtn');
const deleteBtn = $('#deleteBtn');

const searchBtn = $('#searchBtn');
const searchDialog = $('#searchDialog');
const searchInput = $('#searchInput');
const searchResults = $('#searchResults');

const exportBtn = $('#exportBtn');
const importBtn = $('#importBtn');
const importDialog = $('#importDialog');
const importFile = $('#importFile');
const performImportBtn = $('#performImportBtn');
const cancelImportBtn = $('#cancelImportBtn');

const themeToggle = $('#themeToggle');
const lockBtn = $('#lockBtn');
const passcodeDialog = $('#passcodeDialog');
const passInput = $('#passInput');
const unlockBtn = $('#unlockBtn');

const authGate = $('#authGate');
const setPassBtn = $('#setPassBtn');
const newPass1 = $('#newPass1');
const newPass2 = $('#newPass2');
const editorUI = $('#editorUI');

function uuid(){
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function todayStr(){
  const d = new Date();
  return d.toISOString().slice(0,10);
}

function renderList(){
  const list = store.entries
    .filter(e => state.filteredDate ? e.date === state.filteredDate : true)
    .sort((a,b)=> new Date(b.date) - new Date(a.date) || (b.updatedAt||b.createdAt) - (a.updatedAt||a.createdAt));

  entryList.innerHTML = '';
  if(list.length === 0){
    const li = document.createElement('li');
    li.className = 'entry-item';
    li.innerHTML = '<div class="entry-meta">No entries yet.</div>';
    entryList.appendChild(li);
    return;
  }

  for(const e of list){
    const li = document.createElement('li');
    li.className = 'entry-item';
    li.dataset.id = e.id;
    const imgCount = (e.images||[]).length;
    li.innerHTML = \`
      <div class="entry-title">\${e.title || '(Untitled)'} \${imgCount? '· 📷'+imgCount : ''}</div>
      <div class="entry-meta">
        <span>\${e.date}</span>
        <span>\${e.mood || ''}</span>
      </div>\`;
    li.addEventListener('click', ()=>loadEntry(e.id));
    entryList.appendChild(li);
  }
}

function clearEditor(){
  state.currentId = null;
  titleInput.value = '';
  moodSelect.value = '';
  dateField.value = todayStr();
  contentArea.value = '';
  imagePreview.innerHTML = '';
  imageInput.value = '';
}

function loadEntry(id){
  const e = store.entries.find(x=>x.id===id);
  if(!e) return;
  state.currentId = id;
  titleInput.value = e.title || '';
  moodSelect.value = e.mood || '';
  dateField.value = e.date || todayStr();
  contentArea.value = e.content || '';
  renderImages(e.images||[]);
}

function renderImages(imgs){
  imagePreview.innerHTML='';
  (imgs||[]).forEach((src, idx)=>{
    const wrap = document.createElement('div');
    wrap.className='imgwrap';
    const im = document.createElement('img');
    im.src = src;
    const del = document.createElement('button');
    del.textContent = '✖';
    del.addEventListener('click', ()=>{
      const e = getCurrent();
      e.images.splice(idx,1);
      persist(e);
      renderImages(e.images);
    });
    wrap.appendChild(im); wrap.appendChild(del);
    imagePreview.appendChild(wrap);
  });
}

function getCurrent(){
  if(!state.currentId){
    const e = {
      id: uuid(),
      date: dateField.value || todayStr(),
      title: titleInput.value.trim(),
      mood: moodSelect.value,
      content: contentArea.value,
      images: [],
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    state.currentId = e.id;
    const list = store.entries;
    list.push(e);
    store.entries = list;
    return e;
  } else {
    return store.entries.find(x=>x.id===state.currentId);
  }
}

function persist(e){
  e.title = titleInput.value.trim();
  e.mood = moodSelect.value;
  e.date = dateField.value || todayStr();
  e.content = contentArea.value;
  e.updatedAt = Date.now();
  const list = store.entries.map(x=> x.id===e.id ? e : x);
  store.entries = list;
  renderList();
}

async function filesToDataURLs(files){
  const urls = [];
  for(const f of files){
    urls.push(await new Promise(res=>{
      const r = new FileReader();
      r.onload = ()=>res(r.result);
      r.readAsDataURL(f);
    }));
  }
  return urls;
}

// Event bindings
newEntryBtn.addEventListener('click', ()=>{
  clearEditor();
  renderList();
});

saveBtn.addEventListener('click', ()=>{
  const e = getCurrent();
  persist(e);
  alert('Saved ✅');
});

deleteBtn.addEventListener('click', ()=>{
  if(!state.currentId) return;
  if(!confirm('Delete this entry?')) return;
  const list = store.entries.filter(x=>x.id!==state.currentId);
  store.entries = list;
  clearEditor();
  renderList();
});

imageInput.addEventListener('change', async ()=>{
  const e = getCurrent();
  const urls = await filesToDataURLs(imageInput.files);
  e.images = (e.images||[]).concat(urls);
  persist(e);
  renderImages(e.images);
  imageInput.value = '';
});

dateFilter.addEventListener('change', ()=>{
  state.filteredDate = dateFilter.value || null;
  renderList();
});

searchBtn.addEventListener('click', ()=>{
  searchDialog.showModal();
  setTimeout(()=>searchInput.focus(), 50);
});

searchInput.addEventListener('input', ()=>{
  const q = searchInput.value.toLowerCase().trim();
  const list = store.entries.filter(e =>
    (e.title||'').toLowerCase().includes(q) ||
    (e.content||'').toLowerCase().includes(q) ||
    (e.mood||'').toLowerCase().includes(q));
  searchResults.innerHTML = '';
  list.sort((a,b)=> (b.updatedAt||0)-(a.updatedAt||0));
  for(const e of list){
    const div = document.createElement('div');
    div.className='search-item';
    div.textContent = \`\${e.date} · \${e.title || '(Untitled)'}\`;
    div.addEventListener('click', ()=>{
      searchDialog.close();
      loadEntry(e.id);
    });
    searchResults.appendChild(div);
  }
});

exportBtn.addEventListener('click', ()=>{
  const data = {
    meta: { app:'my-diary', version:1, exportedAt: new Date().toISOString() },
    entries: store.entries
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'my-diary-backup.json';
  a.click();
  URL.revokeObjectURL(url);
});

importBtn.addEventListener('click', ()=> importDialog.showModal());
cancelImportBtn.addEventListener('click', ()=> importDialog.close());
performImportBtn.addEventListener('click', async ()=>{
  const file = importFile.files?.[0];
  if(!file) return alert('Choose a file first');
  const text = await file.text();
  try{
    const data = JSON.parse(text);
    if(Array.isArray(data)) store.entries = data;
    else if (Array.isArray(data.entries)) store.entries = data.entries;
    else throw new Error('Invalid file');
    importDialog.close();
    renderList();
    alert('Imported ✅');
  }catch(err){
    alert('Import failed: ' + err.message);
  }
});

themeToggle.addEventListener('click', ()=>{
  const newTheme = document.documentElement.classList.contains('light') ? 'dark' : 'light';
  document.documentElement.classList.toggle('light', newTheme==='light');
  store.theme = newTheme;
});

// Passcode lock
lockBtn.addEventListener('click', ()=>{
  if(store.passHash){
    passcodeDialog.showModal();
  }else{
    // No passcode set yet; show auth gate
    authGate.classList.remove('hidden');
    editorUI.style.display='none';
  }
});

unlockBtn.addEventListener('click', async ()=>{
  const entered = passInput.value;
  const h = await sha256(entered);
  if(h === store.passHash){
    passcodeDialog.close();
    alert('Unlocked ✅');
  }else{
    alert('Wrong passcode');
  }
  passInput.value='';
});

setPassBtn.addEventListener('click', async ()=>{
  const p1 = newPass1.value;
  const p2 = newPass2.value;
  if(p1 || p2){
    if(p1 !== p2) return alert('Passcodes do not match');
    store.passHash = await sha256(p1);
    alert('Passcode set ✅');
  }
  authGate.classList.add('hidden');
  editorUI.style.display='';
});

// Theme init
(function initTheme(){
  const t = store.theme || 'dark';
  document.documentElement.classList.toggle('light', t==='light');
})();

// App init
(function init(){
  dateField.value = todayStr();
  renderList();
  clearEditor();
  // If passcode exists, simply require it for Lock action; diary is always stored locally.
  // Optionally, you can auto-show passcode prompt on load—left out for convenience.
})();
