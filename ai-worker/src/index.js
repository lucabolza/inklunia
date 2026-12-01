const TEXT_MODEL = '@cf/google/gemma-4-26b-a4b-it';
const IMAGE_MODEL = '@cf/black-forest-labs/flux-2-klein-4b';
const ALLOWED_ORIGINS = new Set([
  'https://lucabolza.github.io',
  'http://localhost:8000',
  'http://127.0.0.1:8000',
]);

function json(data, status, origin) {
  const headers = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'access-control-allow-methods': 'POST, GET, OPTIONS',
    'access-control-allow-headers': 'Content-Type',
    'vary': 'Origin',
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) headers['access-control-allow-origin'] = origin;
  return new Response(JSON.stringify(data), { status, headers });
}

function parseStory(value) {
  const text = typeof value === 'string' ? value : value?.response ?? value?.choices?.[0]?.message?.content ?? '';
  const cleaned = text.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('Il modello non ha restituito una storia leggibile.');
  const parsed = JSON.parse(cleaned.slice(start, end + 1));
  if (!parsed || typeof parsed.title !== 'string' || !Array.isArray(parsed.pages)) throw new Error('La storia ricevuta non ha il formato richiesto.');
  const pages = parsed.pages.slice(0, 6).map(page => ({
    title: String(page.title || 'Nuova scena').slice(0, 100),
    story: String(page.story || '').slice(0, 1400),
    illustrationPrompt: String(page.illustrationPrompt || '').slice(0, 1200),
  })).filter(page => page.story && page.illustrationPrompt);
  if (pages.length < 3) throw new Error('La storia generata è troppo breve. Riprova con un prompt più dettagliato.');
  return { title: parsed.title.slice(0, 90), pages };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ error: 'Origine non autorizzata.' }, 403, origin);
    if (request.method === 'OPTIONS') return new Response(null, {
      status: 204,
      headers: {
        'access-control-allow-origin': origin || '',
        'access-control-allow-methods': 'POST, GET, OPTIONS',
        'access-control-allow-headers': 'Content-Type',
        'access-control-max-age': '86400',
        'vary': 'Origin',
      },
    });
    if (request.method === 'GET' && url.pathname === '/health') return json({ ok: true, service: 'inklunia-ai' }, 200, origin);
    if (request.method !== 'POST' || !['/api/story', '/api/image'].includes(url.pathname)) return json({ error: 'Endpoint non trovato.' }, 404, origin);
    if (!origin || !ALLOWED_ORIGINS.has(origin)) return json({ error: 'Richiesta non autorizzata.' }, 403, origin);

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const { success } = await env.GENERATION_LIMIT.limit({ key: `${ip}:${url.pathname}` });
    if (!success) return json({ error: 'Hai fatto molte richieste in poco tempo. Attendi un minuto e riprova.' }, 429, origin);

    let payload;
    try {
      const body = await request.text();
      if (body.length > 12_000) return json({ error: 'Il prompt è troppo lungo.' }, 413, origin);
      payload = JSON.parse(body);
    } catch { return json({ error: 'Richiesta JSON non valida.' }, 400, origin); }

    try {
      if (url.pathname === '/api/story') {
        const prompt = String(payload.prompt || '').trim().slice(0, 2500);
        if (prompt.length < 8) return json({ error: 'Scrivi un prompt di almeno 8 caratteri.' }, 400, origin);
        const type = String(payload.type || 'Storia illustrata').slice(0, 60);
        const language = String(payload.language || 'Italiano').slice(0, 40);
        const result = await env.AI.run(TEXT_MODEL, {
          messages: [
            { role: 'system', content: `Sei InkLunia, autrice e illustratrice di libri originali per bambini. Scrivi in ${language}. Segui i dettagli del prompt senza cambiarne personaggi, ambientazione o obiettivo. Crea una storia coerente in 6 scene, con un inizio, un ostacolo, una soluzione e una conclusione soddisfacente. Adatta ritmo e lessico al tipo di libro: ${type}. Ogni scena deve avere un testo di 45-85 parole e un prompt visivo in inglese, specifico e autonomo, che descriva l'immagine senza testo scritto. Mantieni costanti aspetto e abiti dei personaggi in tutte le scene. Evita di imitare stili di artisti viventi o personaggi protetti. Rispondi solo con JSON valido nella forma: {"title":"...","pages":[{"title":"...","story":"...","illustrationPrompt":"..."}]}.` },
            { role: 'user', content: `Crea il libro a partire da questo prompt dell'utente:\n${prompt}` },
          ],
          max_tokens: 1800,
          temperature: 0.8,
          chat_template_kwargs: { enable_thinking: false },
        });
        return json(parseStory(result), 200, origin);
      }

      const prompt = String(payload.prompt || '').trim().slice(0, 1600);
      if (prompt.length < 8) return json({ error: 'Descrivi l’illustrazione con qualche dettaglio in più.' }, 400, origin);
      const form = new FormData();
      form.append('prompt', `${prompt}. Original children's picture-book illustration, expressive friendly characters, coherent visual design, no lettering or words.`);
      form.append('width', '512');
      form.append('height', '512');
      const serialized = new Response(form);
      const result = await env.AI.run(IMAGE_MODEL, {
        multipart: { body: serialized.body, contentType: serialized.headers.get('content-type') },
      });
      if (!result?.image) throw new Error('Il modello immagini non ha restituito un file.');
      return json({ image: result.image }, 200, origin);
    } catch (error) {
      return json({ error: error?.message || 'Il servizio AI non è riuscito a completare la richiesta.' }, 502, origin);
    }
  },
};
