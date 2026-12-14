// Service worker do Ducky: guarda o app pra abrir sem internet e mostra os lembretes (push).
// O push chega SEM conteúdo (o n8n só assina o pedido com VAPID); o texto sai daqui, do estado do dia que o
// app deixou no cache ('patinho-estado' → estado.json).
const VERSAO = 'patinho-v12';
const ARQUIVOS = [
  './', 'index.html', 'onboarding.html', 'inicio.html', 'manifest.webmanifest',
  'css/app.css', 'css/onboarding.css', 'css/inicio.css',
  'js/piscina.js', 'js/onboarding.js', 'js/inicio.js', 'js/pwa.js', 'js/config.js', 'js/skins.js',
  'assets/pato/telas/bebendo.png', 'assets/pato/telas/pulando.png', 'assets/pato/telas/nadando.png',
  'assets/pato/telas/neutro.png', 'assets/pato/telas/rosto.png', 'assets/pato/telas/nado-corpo.png',
  'assets/pato/telas/nado-pe1.png', 'assets/pato/telas/nado-pe2.png', 'assets/pato/telas/meio.png',
  'assets/pato/telas/oculos.png', 'assets/pato/06-boia-oculos.png',
  'assets/icones/icone-192.png', 'assets/icones/notificacao-96.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSAO && k !== 'patinho-estado') await caches.delete(k);
    await self.clients.claim();
  })());
});

// rede primeiro (as atualizações chegam na hora), cache se estiver sem internet
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    try {
      const resp = await fetch(req);
      if (resp.ok) { const c = await caches.open(VERSAO); c.put(req, resp.clone()); }
      return resp;
    } catch {
      return (await caches.match(req, { ignoreSearch: true })) || (await caches.match('inicio.html')) || Response.error();
    }
  })());
});

const FRASES = [
  'Hora de beber água! 💧',
  'Um golinho agora? O Ducky agradece 🦆',
  'Seu corpo pediu água 💦',
  'Pausa pra hidratar! 🥤',
];
const hojeLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

async function textoDoLembrete() {
  let estado = null;
  try {
    const r = await (await caches.open('patinho-estado')).match('estado.json');
    if (r) estado = await r.json();
  } catch { estado = null; }
  const titulo = FRASES[Math.floor(Math.random() * FRASES.length)];
  if (!estado || estado.dia !== hojeLocal()) return { titulo, corpo: 'Comece o dia com um copo d’água.' };
  const falta = Math.max(0, Math.round(estado.meta - estado.hidratado));
  if (falta <= 0) return { titulo: 'Meta batida! 🎉', corpo: 'Mandou bem hoje. Um gole a mais não faz mal.' };
  const qtd = estado.unidade === 'oz' ? `${(falta / 29.5735).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} oz` : `${falta.toLocaleString('pt-BR')} ml`;
  return { titulo, corpo: `Faltam ${qtd} pra sua meta de hoje.` };
}

self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    let dados = null;
    try { dados = e.data ? e.data.json() : null; } catch { dados = null; }
    const { titulo, corpo } = dados?.titulo ? { titulo: dados.titulo, corpo: dados.corpo || '' } : await textoDoLembrete();
    await self.registration.showNotification(titulo, {
      body: corpo,
      icon: 'assets/icones/icone-192.png',
      badge: 'assets/icones/notificacao-96.png',
      tag: 'lembrete-agua',          // um lembrete novo substitui o anterior
      renotify: true,
      data: { url: 'inicio.html' },
    });
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const alvo = new URL(e.notification.data?.url || 'inicio.html', self.registration.scope).href;
    for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) {
      if (c.url.startsWith(self.registration.scope)) { await c.focus(); if ('navigate' in c) return c.navigate(alvo); return; }
    }
    return self.clients.openWindow(alvo);
  })());
});
