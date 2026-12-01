(() => {
  'use strict';

  const STORE = 'inklunia-v1-projects';
  const AI_API_URL = String(window.INKLUNIA_AI_ENDPOINT || '').trim().replace(/\/$/, '');
  const $ = (selector, root = document) => root.querySelector(selector);
  const templates = {
    forest: {
      title: 'Il bosco delle piccole luci', type: 'Storia illustrata', cover: 'assets/cover-forest.svg',
      idea: 'Lino, un piccolo riccio curioso, segue una luce misteriosa nel bosco e scopre che anche gli amici più silenziosi hanno una storia da raccontare.',
      pages: [
        ['Una luce tra gli alberi', 'Al calare del sole, Lino nota un bagliore minuscolo vicino al vecchio faggio.', 'Un piccolo riccio nel bosco al crepuscolo nota una luce dorata tra le foglie. Atmosfera tenera, acquerello morbido, blu notte e verde salvia.'],
        ['Il sentiero segreto', 'La luce danza sul sentiero e Lino decide di seguirla, con il suo zainetto sulle spalle.', 'Lino segue lucciole lungo un sentiero nel bosco, alberi alti e luce calda, illustrazione per albo illustrato.'],
        ['Un amico in difficoltà', 'Dietro una radice, Lino trova una lucciola che non riesce più a raggiungere i suoi amici.', 'Il riccio incontra una lucciola gentile vicino a una grande radice, espressioni accoglienti e luce delicata.'],
        ['La collina delle lucciole', 'Insieme attraversano il ruscello e arrivano alla collina dove il cielo sembra pieno di stelle.', 'Lino e la lucciola attraversano un ponticello sul ruscello verso una collina stellata.'],
        ['Una luce per tutti', 'Le lucciole illuminano il bosco e Lino capisce che una piccola luce può aiutare tanti amici.', 'Animali del bosco riuniti sotto le lucciole, scena festosa, palette calda, finale rassicurante.']
      ]
    },
    moon: {
      title: 'Luna e il mare di carta', type: 'Fiaba della buonanotte', cover: 'assets/cover-moon.svg',
      idea: 'Mina costruisce una barchetta di carta e, prima di dormire, immagina di navigare fino alla luna per riportarle una stella caduta.',
      pages: [
        ['La barchetta', 'Mina piega un foglio azzurro e gli affida un desiderio prima di andare a dormire.', 'Una bambina costruisce una barchetta di carta nella sua cameretta, luce della luna alla finestra.'],
        ['Il mare nella stanza', 'Una brezza gentile trasforma il tappeto in un mare calmo e la barchetta prende il largo.', 'Barchetta di carta che naviga su un mare fantastico tra le stelle, atmosfera da sogno.'],
        ['La stella caduta', 'Un piccolo bagliore galleggia sull’acqua: è una stella che ha perso la strada di casa.', 'Una stella luminosa galleggia accanto alla barca, blu profondo e argento, scena tenera.'],
        ['Verso la luna', 'Mina e la stella seguono una scia argentata fino alla luna sorridente.', 'Bambina e stellina raggiungono una luna gentile in un cielo pieno di stelle.'],
        ['Sogni in tasca', 'La stella torna a brillare in cielo. Mina si addormenta con un pezzetto di luna nel cuore.', 'Mina dorme serena nel suo letto mentre la luna brilla alla finestra, finale dolce.']
      ]
    },
    colors: {
      title: 'La festa dei colori', type: 'Libro da colorare', cover: 'assets/cover-colors.svg',
      idea: 'Nella valle degli animali i colori sono scomparsi. Orso Bruno e i suoi amici li ritrovano esplorando forme, natura e fantasia.',
      pages: [
        ['La valle senza colori', 'Una mattina Orso Bruno si sveglia e trova la valle tutta bianca. È ora di cercare i colori!', 'Disegno in bianco e nero da colorare: orso in una valle con alberi, fiori, grandi contorni puliti.'],
        ['Il giallo del sole', 'Gli amici guardano il cielo e ritrovano il giallo nei raggi del sole.', 'Disegno da colorare con sole grande, animali sorridenti e contorni netti, senza ombreggiature.'],
        ['Il verde del bosco', 'Tra foglie, erba e piccoli insetti, la valle ritrova il suo verde.', 'Disegno da colorare di un bosco con foglie grandi, funghi e animaletti, linee semplici.'],
        ['Il blu del ruscello', 'Il ruscello invita tutti a giocare e porta il blu fino al villaggio.', 'Disegno da colorare: ruscello, pesci e animali, forme ampie e facili da riempire.'],
        ['La festa arcobaleno', 'Con tutti i colori ritrovati, gli amici organizzano una grande festa.', 'Disegno da colorare con animali, bandierine e arcobaleno, contorni marcati, scena festosa.']
      ]
    }
  };

  const blankBook = () => ({ id: makeId(), title: 'Il mio nuovo libro', type: 'Storia illustrata', language: 'Italiano', idea: '', pages: [], cover: '' });
  let books = loadBooks();
  let activeId = books[0].id;
  let toastTimer;
  let saveTimer;

  function makeId() { return globalThis.crypto?.randomUUID?.() || `book-${Date.now()}-${Math.random().toString(16).slice(2)}`; }
  function escapeHtml(value = '') { return String(value).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch])); }
  function escapeXml(value = '') { return String(value).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;' }[ch])); }
  function slug(value) { return String(value || 'inklunia').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'inklunia'; }
  function loadBooks() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || '[]');
      if (!Array.isArray(saved) || !saved.length) return [blankBook()];
      return saved.filter(book => book && typeof book === 'object').map(book => ({ ...blankBook(), ...book, pages: Array.isArray(book.pages) ? book.pages : [] }));
    } catch { return [blankBook()]; }
  }
  function activeBook() { return books.find(book => book.id === activeId) || books[0]; }
  function toast(message) {
    const el = $('#toast'); if (!el) return;
    el.textContent = message; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
  }
  function bookName(book) { return (book.title || '').trim() || 'Libro senza titolo'; }
  function save(showMessage = false) {
    try {
      localStorage.setItem(STORE, JSON.stringify(books));
      $('#saveStatus').textContent = 'BOZZA SALVATA';
      renderProjects();
      if (showMessage) toast('Bozza salvata su questo dispositivo.');
      return true;
    } catch {
      $('#saveStatus').textContent = 'SALVATAGGIO SOSPESO';
      toast('Spazio locale esaurito. Riduci le immagini o scarica una copia del progetto.');
      return false;
    }
  }
  function queueSave() {
    $('#saveStatus').textContent = 'SALVATAGGIO…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => save(), 250);
  }
  function renderProjects() {
    const list = $('#projectList');
    list.innerHTML = books.map(book => `<button class="project-item ${book.id === activeId ? 'active' : ''}" data-book="${escapeHtml(book.id)}" type="button"><span class="project-icon">✦</span><span class="project-name-wrap"><span class="project-name">${escapeHtml(bookName(book))}</span><span class="project-meta">${book.pages.length} ${book.pages.length === 1 ? 'pagina' : 'pagine'}</span></span></button>`).join('');
  }
  function renderProgress(book) {
    const count = book.pages.length;
    const progress = Math.min(100, Math.round(count / 8 * 100));
    $('#progressText').textContent = count ? `${count} ${count === 1 ? 'pagina pronta' : 'pagine pronte'} · ${progress}% del tuo percorso` : 'Il tuo viaggio comincia qui';
    $('#progressBar').style.width = `${progress}%`;
    $('#pageCount').textContent = `${count} ${count === 1 ? 'pagina' : 'pagine'}`;
  }
  function renderEditor() {
    const book = activeBook();
    $('#editorTitle').textContent = bookName(book);
    $('#bookTitle').value = book.title || '';
    $('#bookType').value = book.type || 'Storia illustrata';
    $('#bookLanguage').value = book.language || 'Italiano';
    $('#bookIdea').value = book.idea || '';
    renderProgress(book);
    const list = $('#pageList');
    if (!book.pages.length) {
      list.innerHTML = '<div class="empty-pages">La pagina è ancora bianca. Aggiungi una scena oppure crea una scaletta dalla tua idea.</div>';
      return;
    }
    list.innerHTML = book.pages.map((page, index) => `<article class="page-card" data-page="${escapeHtml(page.id)}">
      <span class="page-index">${String(index + 1).padStart(2, '0')}</span>
      <button class="remove-page" type="button" aria-label="Elimina pagina ${index + 1}" title="Elimina pagina">×</button>
      <div class="page-fields">
        <input class="page-title" data-key="title" type="text" maxlength="100" placeholder="Titolo della scena" value="${escapeHtml(page.title || '')}" aria-label="Titolo della pagina ${index + 1}">
        <textarea class="page-story" data-key="story" rows="3" placeholder="Scrivi qui il testo di questa pagina…" aria-label="Testo della pagina ${index + 1}">${escapeHtml(page.story || '')}</textarea>
        <textarea class="page-prompt" data-key="prompt" rows="3" placeholder="Descrivi l’illustrazione che immagini…" aria-label="Descrizione illustrazione della pagina ${index + 1}">${escapeHtml(page.prompt || '')}</textarea>
        <div class="page-image-tools"><label class="upload-button">＋ Carica immagine<input type="file" accept="image/png,image/jpeg,image/webp" data-upload aria-label="Carica immagine della pagina ${index + 1}"></label>${page.image ? `<img class="page-thumb" src="${page.image}" alt="${page.generatedImage ? 'Disegno generato' : 'Illustrazione caricata'} per la pagina ${index + 1}"><span class="image-status">${page.generatedImage ? 'Disegno creato dal prompt' : 'Immagine aggiunta'}</span>${page.generatedImage ? '<button type="button" class="remove-image" data-regenerate-image>Ridisegna dal prompt</button>' : ''}<button type="button" class="remove-image" data-clear-image>Rimuovi</button>` : '<span class="image-status">JPG, PNG o WebP · max 5 MB</span>'}</div>
      </div></article>`).join('');
    list.querySelectorAll('.page-card').forEach(card => {
      const page = book.pages.find(item => item.id === card.dataset.page);
      card.querySelectorAll('[data-key]').forEach(field => field.addEventListener('input', () => {
        page[field.dataset.key] = field.value; renderProgress(book); queueSave();
      }));
      card.querySelector('.remove-page').addEventListener('click', () => {
        book.pages = book.pages.filter(item => item.id !== page.id); renderEditor(); save();
      });
      card.querySelector('[data-upload]').addEventListener('change', async event => {
        const file = event.target.files?.[0]; if (!file) return;
        if (!file.type.startsWith('image/')) { toast('Scegli un file immagine.'); return; }
        if (file.size > 5 * 1024 * 1024) { toast('Immagine troppo grande: scegli un file sotto i 5 MB.'); event.target.value = ''; return; }
        try {
          page.image = await compressImage(file); page.generatedImage = false;
          renderEditor(); save(); toast('Illustrazione aggiunta alla pagina.');
        } catch { toast('Non riesco a leggere questa immagine. Prova con un JPG o PNG.'); }
      });
      card.querySelector('[data-clear-image]')?.addEventListener('click', () => { page.image = ''; renderEditor(); save(); });
      card.querySelector('[data-regenerate-image]')?.addEventListener('click', async event => {
        if (!AI_API_URL) {
          page.image = makeIllustration(book, page, index); page.generatedImage = true;
          renderEditor(); save(); toast('Disegno aggiornato dal prompt della pagina.'); return;
        }
        const button = event.currentTarget; button.disabled = true; button.textContent = 'Creo…';
        try {
          const result = await callAI('image', { prompt: `${page.prompt || page.story}. Illustrazione originale per albo per bambini, personaggi coerenti, senza testo, composizione quadrata.` });
          if (!result.image) throw new Error('Il modello non ha restituito un’immagine.');
          page.image = result.image.startsWith('data:') ? result.image : `data:image/png;base64,${result.image}`;
          page.generatedImage = true; renderEditor(); save(); toast('Nuova illustrazione AI pronta.');
        } catch (error) { toast(error.message || 'Non riesco a creare il disegno.'); }
        finally { if (button.isConnected) { button.disabled = false; button.textContent = 'Ridisegna dal prompt'; } }
      });
    });
  }
  function compressImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const image = new Image(); image.onerror = reject;
        image.onload = () => {
          const scale = Math.min(1, 1500 / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  function syncFields() {
    const book = activeBook();
    book.title = $('#bookTitle').value.trim() || 'Il mio nuovo libro';
    book.type = $('#bookType').value; book.language = $('#bookLanguage').value; book.idea = $('#bookIdea').value;
    $('#editorTitle').textContent = bookName(book); renderProgress(book);
  }
  function addPage(title = '', story = '', prompt = '') {
    const book = activeBook();
    book.pages.push({ id: makeId(), title, story, prompt, image: '' });
    renderEditor(); save();
    document.querySelector('.page-card:last-child .page-title')?.focus();
  }
  function hashText(value) {
    let hash = 2166136261;
    for (const char of value) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); }
    return hash >>> 0;
  }
  function makeIllustration(book, page, index, cover = false) {
    const seed = hashText(`${book.idea}|${page.title}|${index}`);
    const pick = (n) => Math.abs(Math.sin(seed + n * 17.31) * 10000) % 1;
    const sceneText = `${book.idea} ${page.title} ${page.story} ${page.prompt}`.toLowerCase();
    const sea = /mare|oceano|balena|pesce|isola|spiaggia|barca|onda/.test(sceneText);
    const space = /luna|stelle|spazio|pianeta|astronaut|galassia|razzo/.test(sceneText);
    const night = /notte|buonanotte|buio|sogno|luna|stelle/.test(sceneText);
    const coloring = book.type === 'Libro da colorare';
    const palettes = sea ? ['#d7eff0','#8fc7c9','#497f8b','#f4c985'] : space ? ['#e2daf1','#aca0d0','#4c4777','#f2ca78'] : night ? ['#d9e2ef','#a5b9cd','#4d657b','#f3d281'] : ['#e5efdc','#aeca9e','#608368','#edb77e'];
    const bg = coloring ? '#fffdf8' : palettes[0];
    const distant = coloring ? 'none' : palettes[1];
    const foreground = coloring ? 'none' : palettes[2];
    const accent = coloring ? '#fffdf8' : palettes[3];
    const stroke = coloring ? '#37443d' : '#405a4a';
    const character = /volpe|fox/.test(sceneText) ? 'volpe' : /orso|bear/.test(sceneText) ? 'orso' : /coniglio|rabbit|lepre/.test(sceneText) ? 'coniglio' : /riccio|hedgehog/.test(sceneText) ? 'riccio' : /gatto|cat/.test(sceneText) ? 'gatto' : 'amico';
    const x = 420 + Math.round(pick(1) * 170);
    const y = 375 + Math.round(pick(2) * 45);
    const strokeAttr = coloring ? `stroke="${stroke}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"` : '';
    const shapeFill = coloring ? '#fffdf8' : accent;
    const stars = Array.from({length: 12}, (_, i) => {
      const sx = Math.round(pick(i + 3) * 780 + 10), sy = Math.round(pick(i + 15) * 240 + 15), r = Math.round(pick(i + 27) * 4 + 2);
      return `<circle cx="${sx}" cy="${sy}" r="${r}" fill="${coloring ? '#fffdf8' : '#fff8dd'}" ${coloring ? strokeAttr : ''}/>`;
    }).join('');
    const landscape = sea
      ? `<path d="M0 360 Q100 320 210 360 T430 360 T650 355 T850 360 V620 H0Z" fill="${distant}" ${strokeAttr}/><path d="M0 430 Q120 390 260 430 T520 430 T850 425 V620 H0Z" fill="${foreground}" ${strokeAttr}/><path d="M0 470 Q100 450 210 470 T430 470 T650 470 T850 465" fill="none" stroke="${coloring ? stroke : '#eff9e9'}" stroke-width="7"/>`
      : `<path d="M0 390 Q160 315 320 390 T640 380 T850 390 V620 H0Z" fill="${distant}" ${strokeAttr}/><path d="M0 455 Q160 405 300 455 T600 445 T850 455 V620 H0Z" fill="${foreground}" ${strokeAttr}/>`;
    const ears = character === 'volpe' || character === 'gatto'
      ? `<path d="M${x-55} ${y-50} l-17 -55 49 32 M${x+24} ${y-73} l43 -34 -3 70" fill="${shapeFill}" ${strokeAttr}/>`
      : character === 'coniglio'
        ? `<ellipse cx="${x-24}" cy="${y-86}" rx="17" ry="46" fill="${shapeFill}" ${strokeAttr}/><ellipse cx="${x+24}" cy="${y-89}" rx="17" ry="46" fill="${shapeFill}" ${strokeAttr}/>`
        : `<path d="M${x-44} ${y-34} q-35 -50 -3 -48 q26 4 25 43 M${x+20} ${y-39} q20 -55 47 -35 q16 25 -17 57" fill="${shapeFill}" ${strokeAttr}/>`;
    const friend = `<g>${ears}<ellipse cx="${x}" cy="${y}" rx="67" ry="73" fill="${shapeFill}" ${strokeAttr}/><ellipse cx="${x-24}" cy="${y-7}" rx="6" ry="9" fill="${stroke}"/><ellipse cx="${x+24}" cy="${y-7}" rx="6" ry="9" fill="${stroke}"/><path d="M${x-13} ${y+19} q13 14 26 0" fill="none" ${strokeAttr}/><circle cx="${x-43}" cy="${y+13}" r="10" fill="${coloring ? '#fffdf8' : '#e98f83'}" opacity=".8"/><circle cx="${x+43}" cy="${y+13}" r="10" fill="${coloring ? '#fffdf8' : '#e98f83'}" opacity=".8"/></g>`;
    const object = sea
      ? `<g transform="translate(${90 + Math.round(pick(48)*80)} 372)"><path d="M0 35 Q45 76 90 35 L74 70 H17Z" fill="${coloring ? '#fffdf8' : '#e5a487'}" ${strokeAttr}/><path d="M44 28 V-10 L72 25Z" fill="${coloring ? '#fffdf8' : '#f7e6bf'}" ${strokeAttr}/></g>`
      : space
        ? `<circle cx="${105 + Math.round(pick(49)*60)}" cy="${330 + Math.round(pick(50)*60)}" r="44" fill="${coloring ? '#fffdf8' : '#f1d98e'}" ${strokeAttr}/><path d="M94 331 q15 -18 30 0 M98 350 q13 9 25 0" fill="none" ${strokeAttr}/>`
        : `<g transform="translate(${80 + Math.round(pick(51)*100)} 375)"><path d="M0 115 V18 M0 50 Q-50 30 -32 -8 Q12 -6 0 50 M0 72 Q42 42 57 16 Q71 64 0 72" fill="${coloring ? '#fffdf8' : '#71946e'}" ${strokeAttr}/></g>`;
    const title = cover ? `<text x="400" y="125" text-anchor="middle" font-family="Georgia,serif" font-size="55" font-weight="700" fill="${coloring ? stroke : '#314d3d'}">${escapeXml(book.title || 'La tua storia')}</text><text x="400" y="174" text-anchor="middle" font-family="Arial,sans-serif" font-size="19" letter-spacing="5" fill="${coloring ? stroke : '#617969'}">UN LIBRO INKLUNIA</text>` : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cover ? '800 1000' : '800 600'}"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${bg}"/><stop offset="1" stop-color="${coloring ? '#fffdf8' : sea ? '#edf5e6' : '#f8ead2'}"/></linearGradient></defs><rect width="800" height="${cover ? 1000 : 600}" rx="${cover ? 42 : 30}" fill="url(#sky)"/>${stars}<circle cx="${space ? 145 : 680}" cy="${space ? 270 : 120}" r="${space ? 70 : 48}" fill="${coloring ? '#fffdf8' : '#fff1be'}" ${strokeAttr}/>${title}<g transform="translate(0 ${cover ? 190 : 0})">${landscape}${object}${friend}</g><circle cx="700" cy="510" r="4" fill="${coloring ? stroke : '#fff8dc'}"/><circle cx="105" cy="535" r="3" fill="${coloring ? stroke : '#fff8dc'}"/></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
  function generateFromPromptLocal() {
    syncFields(); const book = activeBook(); const prompt = book.idea.trim();
    if (prompt.length < 8) { toast('Scrivi un prompt un po’ più dettagliato: personaggio, luogo o avventura.'); $('#bookIdea').focus(); return; }
    if (book.pages.length && !window.confirm('Vuoi sostituire le pagine attuali con una nuova storia e nuovi disegni?')) return;
    const seed = hashText(prompt);
    const firstSentence = prompt.split(/[.!?]/)[0].trim();
    const action = firstSentence.match(/^(.{3,75}?)\s+(?:parte|viaggia|va|vive|sogna|vuole|deve|cerca|incontra|decide|attraversa|costruisce|trova|salva|aiuta|sets? off|travels|lives|dreams|wants|must|searches|meets)\b/i);
    const protagonist = action ? action[1].trim().replace(/^(crea una storia (?:su|con)\s+|racconta di\s+)/i, '') : '';
    const missionMatch = prompt.match(/\bper\s+(riportare|salvare|aiutare|ritrovare|trovare|scoprire|liberare|recuperare|consegnare|raccogliere|riunire|accompagnare)\s+[^,.!?]*/i);
    const mission = missionMatch ? missionMatch[1].trim() : 'vivere un’avventura speciale';
    const hero = protagonist ? protagonist[0].toLocaleUpperCase('it-IT') + protagonist.slice(1) : 'Il protagonista';
    const heroLower = hero[0].toLocaleLowerCase('it-IT') + hero.slice(1);
    const setting = /mare|oceano|balena|pesce|isola|spiaggia|barca|onda/i.test(prompt) ? 'mare' : /luna|stelle|spazio|pianeta|astronaut|galassia|razzo/i.test(prompt) ? 'cielo' : /bosco|foresta|albero|foglia|prato/i.test(prompt) ? 'bosco' : 'mondo';
    const place = {mare:'sul mare',cielo:'sotto un cielo pieno di stelle',bosco:'nel bosco',mondo:'nel mondo immaginato nel tuo prompt'}[setting];
    const beats = [
      ['Una missione speciale', `${hero} ha un compito importante: ${mission}. Prima di partire riceve un indizio luminoso e capisce che l’avventura sarà più grande del previsto.`],
      ['La pista tra le stelle', `Esplorando ${place}, ${heroLower} segue una scia brillante. Ogni passo lo avvicina alla sua missione e rivela un pezzetto di strada.`],
      ['Un nuovo compagno', `${hero} incontra un amico che conosce bene quel luogo. Insieme decidono di proseguire: in due è più facile trovare la strada giusta.`],
      ['L’ostacolo', `Davanti a ${heroLower} appare una prova difficile. La fretta non serve: il nuovo amico ascolta, osserva e nota un dettaglio che può cambiare tutto.`],
      ['L’idea che illumina', `${hero} mette insieme gli indizi e trova una soluzione originale. Con l’aiuto dell’amico riesce finalmente ad avvicinarsi a ciò che cercava.`],
      ['Il ritorno felice', `La missione è compiuta: ${heroLower} può ${mission}. Sotto il cielo della sera promette al suo amico che la prossima avventura la vivranno insieme.`]
    ];
    book.pages = beats.map(([title, story], index) => {
      const page = { id: makeId(), title, story, prompt: `${title}. Illustrazione per ${book.type.toLowerCase()}: ${prompt}. Ambientazione ${place}, personaggi coerenti e palette armoniosa.`, image: '', generatedImage: true };
      page.image = makeIllustration(book, page, index);
      return page;
    });
    book.cover = makeIllustration(book, {title:book.title,story:prompt,prompt}, seed % 1000, true);
    renderProjects(); renderEditor(); save();
    toast('La prima storia e i disegni sono pronti. Puoi cambiare testi e prompt in ogni pagina.');
    document.querySelector('.page-card')?.scrollIntoView({behavior:'smooth',block:'center'});
  }
  async function callAI(path, payload) {
    const response = await fetch(`${AI_API_URL}/api/${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Servizio AI non disponibile (${response.status}).`);
    return data;
  }
  async function generateFromPrompt() {
    if (!AI_API_URL) { generateFromPromptLocal(); return; }
    syncFields(); const book = activeBook(); const prompt = book.idea.trim();
    if (prompt.length < 8) { toast('Scrivi un prompt un po’ più dettagliato: personaggio, luogo o avventura.'); $('#bookIdea').focus(); return; }
    if (book.pages.length && !window.confirm('Vuoi sostituire le pagine attuali con una nuova storia e nuovi disegni?')) return;
    const button = $('#generateBtn'); const originalButton = button.innerHTML;
    button.disabled = true; button.textContent = 'InkLunia sta scrivendo…';
    try {
      const draft = await callAI('story', { prompt, type: book.type, language: book.language, scenes: 6 });
      if (!draft.title || !Array.isArray(draft.pages) || draft.pages.length < 3) throw new Error('La storia ricevuta non è completa. Riprova tra poco.');
      book.title = String(draft.title).slice(0, 90);
      book.pages = draft.pages.slice(0, 6).map(page => ({
        id: makeId(), title: String(page.title || 'Nuova scena').slice(0, 100),
        story: String(page.story || '').slice(0, 1400),
        prompt: String(page.illustrationPrompt || page.prompt || '').slice(0, 1200),
        image: '', generatedImage: false
      }));
      book.cover = makeIllustration(book, { title: book.title, story: prompt, prompt }, hashText(prompt) % 1000, true);
      renderProjects(); renderEditor(); save();
      let completed = 0;
      for (let index = 0; index < book.pages.length; index++) {
        const page = book.pages[index];
        button.textContent = `Creo i disegni… ${index + 1}/${book.pages.length}`;
        try {
          const result = await callAI('image', { prompt: `${page.prompt}. Illustrazione originale per albo per bambini, personaggi coerenti, senza testo, composizione quadrata.` });
          if (result.image) { page.image = result.image.startsWith('data:') ? result.image : `data:image/png;base64,${result.image}`; page.generatedImage = true; completed++; }
        } catch { page.image = ''; }
        renderEditor(); save();
      }
      toast(completed === book.pages.length ? 'Storia e illustrazioni AI pronte. Puoi modificarle pagina per pagina.' : `Storia pronta; ${completed} illustrazioni su ${book.pages.length} completate. Puoi riprovare quelle mancanti.`);
      document.querySelector('.page-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (error) {
      toast(error.message || 'Non riesco a contattare il servizio AI. Riprova tra poco.');
    } finally { button.disabled = false; button.innerHTML = originalButton; }
  }
  if ($('#engineNote')) {
    $('#engineNote').querySelector('p').innerHTML = AI_API_URL
      ? '<strong>Generazione AI attiva:</strong> storie e illustrazioni vengono create da modelli generativi. Il prompt viene inviato a InkLunia AI su Cloudflare per elaborare il tuo libro.'
      : '<strong>Generazione AI non ancora attiva:</strong> al momento la demo crea una bozza locale. Quando il servizio InkLunia AI sarà configurato, i prompt verranno inviati al modello generativo per creare storie e immagini.';
  }
  function createOutline() {
    syncFields(); const book = activeBook();
    if (!book.idea.trim()) { toast('Scrivi prima una breve idea nella trama.'); $('#bookIdea').focus(); return; }
    if (book.pages.length && !window.confirm('Vuoi sostituire le pagine già scritte con una nuova scaletta?')) return;
    const idea = book.idea.trim().replace(/[.!?]+$/, '');
    const context = idea.length > 95 ? `${idea.slice(0, 92)}…` : idea;
    const beats = [
      ['L’inizio', `Conosciamo il protagonista e il mondo in cui vive. Tutto sembra tranquillo, finché nasce una domanda: ${context}.`],
      ['Una sorpresa', 'Un incontro o una scoperta inattesa mette in moto la storia.'],
      ['La partenza', 'Il protagonista decide di fare un primo passo e affrontare una piccola sfida.'],
      ['Un aiuto speciale', 'Un nuovo amico porta un punto di vista diverso e una mano preziosa.'],
      ['La prova più difficile', 'Qualcosa non va come previsto: il protagonista deve fermarsi, ascoltare e riprovare.'],
      ['Una nuova idea', 'Un dettaglio dimenticato suggerisce una soluzione che nessuno aveva visto.'],
      ['Il momento insieme', 'Gli amici uniscono le forze e trasformano la difficoltà in una scoperta.'],
      ['Un finale luminoso', 'La giornata finisce con una sorpresa gentile e il desiderio di vivere una nuova avventura.']
    ];
    book.pages = beats.map(([title, story]) => ({ id: makeId(), title, story, prompt: `${title}: ${context}. Illustrazione originale per albo illustrato, personaggi espressivi, composizione chiara e palette coerente.`, image: '' }));
    renderEditor(); save(); toast('Scaletta creata. Ora puoi riscrivere ogni scena con la tua voce.');
  }
  function useTemplate(key) {
    const template = templates[key]; if (!template) return;
    const book = { id: makeId(), title: template.title, type: template.type, language: 'Italiano', idea: template.idea, cover: template.cover, pages: template.pages.map(([title, story, prompt]) => ({ id: makeId(), title, story, prompt, image: '' })) };
    books.unshift(book); activeId = book.id; renderProjects(); renderEditor(); save();
    document.getElementById('laboratorio').scrollIntoView({ behavior: 'smooth' });
    toast('Ispirazione aggiunta ai tuoi progetti. Puoi cambiare tutto.');
  }
  function openPreview() {
    syncFields(); save();
    const book = activeBook(); const modal = $('#previewModal');
    const cover = book.cover || 'assets/cover-forest.svg';
    $('#previewContent').innerHTML = `<header class="preview-head"><img class="preview-cover" src="${escapeHtml(cover)}" alt="Copertina di esempio"><div><span class="mini-label">ANTEPRIMA DEL LIBRO</span><h2 id="previewTitle">${escapeHtml(bookName(book))}</h2><p>${escapeHtml(book.type)} · ${escapeHtml(book.language)} · ${book.pages.length} ${book.pages.length === 1 ? 'pagina' : 'pagine'}</p></div></header>${book.idea ? `<p class="preview-idea">${escapeHtml(book.idea)}</p>` : ''}${book.pages.length ? book.pages.map((page, index) => `<article class="preview-page"><div><span class="mini-label">PAGINA ${String(index + 1).padStart(2, '0')}</span><h3>${escapeHtml(page.title || `Pagina ${index + 1}`)}</h3><p>${escapeHtml(page.story || 'Aggiungi il testo di questa pagina nell’editor.')}</p></div>${page.image ? `<img src="${page.image}" alt="Illustrazione della pagina ${index + 1}">` : '<div class="preview-placeholder" aria-label="Illustrazione non ancora aggiunta">✦</div>'}</article>`).join('') : '<p class="preview-empty">Aggiungi le pagine per vedere qui l’anteprima del tuo libro.</p>'}`;
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); $('#closePreview').focus();
  }
  function closePreview() { const modal = $('#previewModal'); modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); }
  function buildPrintDocument() {
    const book = activeBook(); const root = $('#printDocument');
    const cover = book.cover ? `<img src="${escapeHtml(book.cover)}" alt="">` : '';
    root.innerHTML = `<section class="print-cover">${cover}<h1>${escapeHtml(bookName(book))}</h1><p>${escapeHtml(book.type)} · ${escapeHtml(book.language)}</p></section>${book.idea ? `<section class="print-page print-intro"><h2>La nostra storia</h2><p>${escapeHtml(book.idea)}</p></section>` : ''}${book.pages.map((page, index) => `<section class="print-page"><h2>${escapeHtml(page.title || `Pagina ${index + 1}`)}</h2>${page.image ? `<img src="${page.image}" alt="">` : ''}<p>${escapeHtml(page.story || '')}</p></section>`).join('')}`;
  }
  function exportProject() {
    syncFields(); save();
    const data = new Blob([JSON.stringify(activeBook(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(data); const link = document.createElement('a');
    link.href = url; link.download = `${slug(activeBook().title)}-inklunia.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); toast('Copia del progetto scaricata.');
  }

  document.querySelectorAll('[data-scroll]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.scroll)?.scrollIntoView({ behavior: 'smooth' })));
  document.querySelectorAll('[data-template]').forEach(button => button.addEventListener('click', () => useTemplate(button.dataset.template)));
  $('#projectList').addEventListener('click', event => {
    const button = event.target.closest('[data-book]'); if (!button) return;
    syncFields(); queueSave(); activeId = button.dataset.book; renderEditor(); renderProjects();
  });
  ['bookTitle', 'bookIdea'].forEach(id => $('#' + id).addEventListener('input', () => { syncFields(); queueSave(); renderProjects(); }));
  ['bookType', 'bookLanguage'].forEach(id => $('#' + id).addEventListener('change', () => { syncFields(); save(); }));
  $('#saveBtn').addEventListener('click', () => { syncFields(); save(true); });
  function newBook() { syncFields(); const book = blankBook(); books.unshift(book); activeId = book.id; renderProjects(); renderEditor(); save(); $('#bookTitle').focus(); }
  $('#newBookBtn').addEventListener('click', newBook); $('#sidebarNewBtn').addEventListener('click', newBook);
  $('#addPageBtn').addEventListener('click', () => addPage()); $('#outlineBtn').addEventListener('click', createOutline);
  $('#generateBtn').addEventListener('click', generateFromPrompt);
  $('#previewBtn')?.addEventListener('click', openPreview);
  $('#closePreview').addEventListener('click', closePreview);
  $('#previewModal').addEventListener('click', event => { if (event.target.id === 'previewModal') closePreview(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && $('#previewModal').classList.contains('open')) closePreview(); });
  $('#printBtn').addEventListener('click', () => {
    syncFields(); save();
    if (!activeBook().pages.length) { toast('Aggiungi almeno una pagina prima di esportare il PDF.'); return; }
    buildPrintDocument(); $('#printDocument').setAttribute('aria-hidden', 'false'); document.body.classList.add('printing');
    window.print();
  });
  window.addEventListener('afterprint', () => { document.body.classList.remove('printing'); $('#printDocument').setAttribute('aria-hidden', 'true'); $('#printDocument').innerHTML = ''; });
  $('#donationBtn').addEventListener('click', () => toast('Offerta libera e abbonamenti saranno attivati in una prossima versione.'));
  $('#exportProjectBtn')?.addEventListener('click', exportProject);

  renderProjects(); renderEditor();
})();
