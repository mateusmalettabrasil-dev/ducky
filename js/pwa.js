// Ponte do app com o service worker: registra o sw.js, guarda o estado do dia pros lembretes e
// liga/desliga a inscrição de push (Web Push + VAPID; quem manda é o n8n).
import { VAPID_PUBLICA, WEBHOOK_LEMBRETES } from './config.js';

const temSW = 'serviceWorker' in navigator;
if (temSW) navigator.serviceWorker.register('sw.js').catch(() => {});

// o sw lê isso pra escrever "Faltam X ml" sem precisar de conteúdo no push
export async function salvarEstado(estado) {
  try {
    const c = await caches.open('patinho-estado');
    await c.put('estado.json', new Response(JSON.stringify(estado), { headers: { 'content-type': 'application/json' } }));
  } catch { /* sem Cache Storage (file://): ignora */ }
  if (localStorage.getItem('patinho.lembretes') === '1') enviar({ acao: 'estado', estado });
}

function chaveBytes(b64) {
  const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(s, (ch) => ch.charCodeAt(0));
}

async function inscricao() {
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

async function enviar(corpo) {
  if (!WEBHOOK_LEMBRETES) return;
  try {
    const sub = await inscricao();
    if (!sub) return;
    await fetch(WEBHOOK_LEMBRETES, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...corpo, inscricao: sub.toJSON(), fuso: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      keepalive: true,
    });
  } catch { /* sem internet: o próximo estado leva a informação */ }
}

export function lembretesPossiveis() {
  return temSW && 'PushManager' in window && 'Notification' in window;
}

export async function ligarLembretes(estado) {
  if (!lembretesPossiveis()) return { ok: false, msg: 'Este navegador não manda lembretes' };
  if (!WEBHOOK_LEMBRETES) return { ok: false, msg: 'Os lembretes ligam quando o app estiver publicado' };
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return { ok: false, msg: 'Permita as notificações pra receber lembretes' };
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription())
      || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveBytes(VAPID_PUBLICA) });
    if (!sub) throw new Error('sem inscrição');
    localStorage.setItem('patinho.lembretes', '1');
    await enviar({ acao: 'inscrever', estado });
    return { ok: true };
  } catch {
    return { ok: false, msg: 'Não deu pra ligar os lembretes agora' };
  }
}

export async function desligarLembretes() {
  try {
    await enviar({ acao: 'sair' });
    const sub = temSW ? await inscricao() : null;
    await sub?.unsubscribe();
  } catch { /* segue desligando localmente */ }
  localStorage.setItem('patinho.lembretes', '0');
}

// a chave do app só aparece ligada se o navegador ainda deixa notificar
export function lembretesLigados() {
  return localStorage.getItem('patinho.lembretes') === '1' && 'Notification' in window && Notification.permission === 'granted';
}
