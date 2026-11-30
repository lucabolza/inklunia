(() => {
  const STORE = 'inklunia-v1-projects';
  const blankBook = () => ({ id: crypto.randomUUID(), title: 'Il mio nuovo libro', type: 'Storia illustrata', language: 'Italiano', idea: '', pages: [] });
  let books = loadBooks();
  let activeId = books[0]?.id;
  let toastTimer;

  const $ = (selector) => document.querySelector(selector);
  const escapeHtml = (value='') => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function loadBooks() {
    try { const saved = JSON.parse(localStorage.getItem(STORE) || '[]'); return Array.isArray(saved) && saved.length ? saved : [blankBook()]; }
    catch { return [blankBook()]; }
  }
  function save(showMessage=false) {
    localStorage.setItem(STORE, JSON.stringify(books));
    renderProjects();
    if(showMessage) toast('Progetto salvato su questo dispositivo.');
  }
  function activeBook() { return books.find(book => book.id === activeId) || books[0]; }
  function toast(message) {
    const el = $('#toast'); el.textContent = message; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }
  function slugTitle(book) { return book.title.trim() || 'Libro senza titolo'; }
  function renderProjects() {
    $('#projectList').innerHTML = books.map(book => `<button class="project-item ${book.id===activeId?'active':''}" data-book="${book.id}"><span class="project-icon">▤</span><span class="project-name-wrap"><span class="project-name">${escapeHtml(slugTitle(book))}</span><span class="project-meta">${book.pages.length} ${book.pages.length===1?'pagina':'pagine'}</span></span></button>`).join('');
    document.querySelectorAll('[data-book]').forEach(button => button.addEventListener('click', () => { syncFields(); activeId = button.dataset.book; renderEditor(); renderProjects(); }));
  }
  function renderEditor() {
    const book = activeBook();
    if (!book) return;
    $('#editorTitle').textContent = slugTitle(book);
    $('#bookTitle').value = book.title;
    $('#bookType').value = book.type;
    $('#bookLanguage').value = book.language;
    $('#bookIdea').value = book.idea;
    $('#pageCount').textContent = `${book.pages.length} ${book.pages.length===1?'pagina':'pagine'}`;
    const list = $('#pageList');
    if (!book.pages.length) {
      list.innerHTML = '<div class="empty-pages">Il tuo libro è ancora una pagina bianca. Aggiungi una pagina o crea una scaletta dalla tua idea.</div>';
      return;
    }
    list.innerHTML = book.pages.map((page, index) => `<article class="page-card" data-page="${page.id}">
      <span class="page-index">${String(index+1).padStart(2,'0')}</span><button class="remove-page" aria-label="Elimina pagina" title="Elimina pagina">×</button>
      <div class="page-fields"><input class="page-title" data-key="title" type="text" maxlength="100" placeholder="Titolo della scena" value="${escapeHtml(page.title||'')}" aria-label="Titolo della pagina ${index+1}">
      <textarea class="page-story" data-key="story" rows="3" placeholder="Scrivi qui il testo di questa pagina..." aria-label="Testo della pagina ${index+1}">${escapeHtml(page.story||'')}</textarea>
      <textarea class="page-prompt" data-key="prompt" rows="3" placeholder="Descrivi l’illustrazione che immagini..." aria-label="Descrizione illustrazione della pagina ${index+1}">${escapeHtml(page.prompt||'')}</textarea>
      <div class="page-image-tools"><label class="upload-button">＋ Carica immagine<input type="file" accept="image/*" data-upload></label>${page.image?`<img class="page-thumb" src="${page.image}" alt="Illustrazione caricata"><span class="image-status">Immagine aggiunta</span>`:'<span class="image-status">PNG o JPG, consigliato formato verticale</span>'}</div></div></article>`).join('');
    list.querySelectorAll('.page-card').forEach(card => {
      const page = book.pages.find(item => item.id === card.dataset.page);
      card.querySelectorAll('[data-key]').forEach(field => field.addEventListener('input', () => { page[field.dataset.key]=field.value; save(); $('#editorTitle').textContent=slugTitle(book); }));
      card.querySelector('.remove-page').addEventListener('click', () => { book.pages=book.pages.filter(item=>item.id!==page.id); save(); renderEditor(); });
      card.querySelector('[data-upload]').addEventListener('change', event => {
        const file=event.target.files?.[0]; if(!file) return;
        if(file.size>5*1024*1024){toast('Immagine troppo grande: scegli un file sotto i 5 MB.');event.target.value='';return;}
        const reader=new FileReader(); reader.onload=()=>{page.image=reader.result;save();renderEditor();};reader.readAsDataURL(file);
      });
    });
  }
  function syncFields() {
    const book=activeBook(); if(!book) return;
    book.title=$('#bookTitle').value.trim()||'Il mio nuovo libro'; book.type=$('#bookType').value; book.language=$('#bookLanguage').value; book.idea=$('#bookIdea').value;
  }
  function addPage(title='',story='',prompt='') {
    const book=activeBook(); book.pages.push({id:crypto.randomUUID(),title,story,prompt,image:''});save();renderEditor();
  }
  function createOutline() {
    syncFields(); const book=activeBook();
    if(!book.idea.trim()){toast('Scrivi prima l’idea o la trama del libro.');$('#bookIdea').focus();return;}
    const core=book.idea.trim().replace(/[.!?]+$/,'');
    const characters=core.length>80?core.slice(0,77)+'…':core;
    const suggestions=[
      ['L’inizio','Presentiamo il protagonista e il luogo in cui vive. La storia comincia con un piccolo desiderio o una domanda.',`Il protagonista della storia: ${characters}. Illustrazione delicata, personaggi espressivi, palette calda e coerente.`],
      ['Una sorpresa','Qualcosa di inatteso cambia la giornata. Il protagonista trova un indizio, incontra qualcuno o scopre un problema da risolvere.',`La prima sorpresa nella storia: ${characters}. Mantieni gli stessi personaggi e lo stesso stile della pagina precedente.`],
      ['Il viaggio','Per andare avanti serve coraggio e un aiuto speciale. Il protagonista parte alla ricerca di una soluzione.',`Il protagonista in viaggio: ${characters}. Scena ampia, atmosfera avventurosa e luminosa, composizione da albo illustrato.`],
      ['Insieme è più facile','Un nuovo amico offre una mano. Condividendo le idee, i personaggi capiscono cosa fare.',`I personaggi collaborano: ${characters}. Espressioni gentili, dettagli del mondo, illustrazione per libro per bambini.`],
      ['Il momento difficile','La soluzione sembra lontana, ma una piccola intuizione rimette tutto in movimento.',`Il momento di difficoltà: ${characters}. Tensione dolce, niente scene spaventose, coerenza visiva con il libro.`],
      ['La scoperta','Il protagonista prova una strada diversa e trova il modo di superare l’ostacolo.',`La scoperta risolutiva: ${characters}. Scena chiara, gesto del protagonista ben leggibile, colori armoniosi.`],
      ['Una festa speciale','La comunità si riunisce per festeggiare il risultato e ringraziare chi ha aiutato.',`La festa finale: ${characters}. Atmosfera gioiosa, luci morbide, tutti i personaggi principali insieme.`],
      ['Una nuova idea','Prima di salutare, nasce un nuovo desiderio. Forse questa avventura è solo la prima.',`Una conclusione tenera con un indizio per una nuova avventura: ${characters}. Illustrazione serena da ultima pagina.`]
    ];
    book.pages=suggestions.map(([title,story,prompt])=>({id:crypto.randomUUID(),title,story,prompt,image:''}));
    save();renderEditor();toast('Scaletta pronta: puoi modificare liberamente ogni pagina.');
  }
  function downloadPrompts() {
    syncFields(); const book=activeBook(); if(!book.pages.length){toast('Aggiungi almeno una pagina prima di esportare.');return;}
    const text=[`INKLUNIA — ${book.title}`,`Tipo: ${book.type} | Lingua: ${book.language}`,`Idea: ${book.idea}`,'',...book.pages.flatMap((p,i)=>[`PAGINA ${i+1}: ${p.title||'Senza titolo'}`,`Testo: ${p.story||''}`,`Illustrazione: ${p.prompt||''}`,''])].join('\n');
    const blob=new Blob([text],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=(book.title||'inklunia').toLowerCase().replace(/[^a-z0-9àèéìòù]+/gi,'-')+'-scheda.txt';a.click();URL.revokeObjectURL(url);toast('Scheda del libro scaricata.');
  }
  document.querySelectorAll('[data-scroll]').forEach(button=>button.addEventListener('click',()=>document.getElementById(button.dataset.scroll).scrollIntoView({behavior:'smooth'})));
  ['bookTitle','bookType','bookLanguage','bookIdea'].forEach(id=>$('#'+id).addEventListener('input',()=>{syncFields();$('#editorTitle').textContent=slugTitle(activeBook());save();}));
  $('#bookType').addEventListener('change',()=>{syncFields();save();});$('#bookLanguage').addEventListener('change',()=>{syncFields();save();});
  $('#saveBtn').addEventListener('click',()=>{syncFields();save(true);});
  $('#newBookBtn').addEventListener('click',()=>{syncFields();const book=blankBook();books.unshift(book);activeId=book.id;save();renderEditor();$('#bookTitle').focus();});
  $('#addPageBtn').addEventListener('click',()=>addPage());$('#outlineBtn').addEventListener('click',createOutline);
  $('#printBtn').addEventListener('click',()=>{syncFields();save();if(!activeBook().pages.length){toast('Aggiungi almeno una pagina prima di esportare il PDF.');return;}window.print();});
  $('#donationBtn').addEventListener('click',()=>toast('I contributi saranno attivati quando il sito sarà pronto.'));
  window.addEventListener('beforeprint',()=>{
    const book=activeBook();let cover=document.querySelector('.print-book');if(!cover){cover=document.createElement('div');cover.className='print-book';document.querySelector('.editor-area').prepend(cover);}
    cover.innerHTML=`<div class="print-cover">✦<h1>${escapeHtml(book.title||'InkLunia')}</h1><p>${escapeHtml(book.type)}</p></div><p>${escapeHtml(book.idea||'')}</p>`;
  });
  renderProjects();renderEditor();
})();
