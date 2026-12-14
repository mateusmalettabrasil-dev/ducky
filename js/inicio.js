// Tela inicial — vídeo 48–62 s e 75–112 s (08/12/2026):
//  • total grande + "Hidratação · X% da sua meta"; anel de dias seguidos à esquerda, ajustes à direita
//  • pato cinza que enche em camadas, uma cor por bebida, na ordem em que foram bebidas
//  • fileira de bebidas que desliza pro lado; tocar abre o copo de tela cheia (o mesmo do primeiro gole)
//  • "3 desafios saudáveis" + cards "Em breve" (aviso escuro no pé ao tocar)
//  • ajustes em folha: cartão da meta com o pato nadando, ml/oz, lembretes, limpar o dia, refazer onboarding

import { DESENHOS } from './skins.js';
import { salvarEstado, ligarLembretes, desligarLembretes, lembretesLigados } from './pwa.js';

const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);

// Catálogo de 18 bebidas (vídeo 95–103 s: filtros Água/Chá/Café/Fruta/Álcool/Outros, % e liga/desliga).
// Do vídeo: % de água, água com gás, chá verde, chá de ervas, matcha, café, latte, suco, smoothie e a cafeína de
// chá verde/matcha/café/latte. O resto (% e cafeína) é estimativa minha — dá pra trocar aqui.
const BEBIDAS = [
  { id: 'agua', nome: 'Água', cat: 'agua', cor: '#1fceca', pct: 100, forma: 'copo', fixa: true },
  { id: 'gas', nome: 'Água com gás', cat: 'agua', cor: '#7fd3ee', pct: 100, forma: 'garrafa' },
  { id: 'coco', nome: 'Água de coco', cat: 'agua', cor: '#a9dc8c', pct: 95, forma: 'canudo' },
  { id: 'cha', nome: 'Chá verde', cat: 'cha', cor: '#6bd13a', pct: 90, mg: 25, forma: 'caneca', liga: true },
  { id: 'ervas', nome: 'Chá de ervas', cat: 'cha', cor: '#e3a046', pct: 100, forma: 'caneca' },
  { id: 'matcha', nome: 'Matcha latte', cat: 'cha', cor: '#8fcf5a', pct: 85, mg: 70, forma: 'copo' },
  { id: 'cafe', nome: 'Café', cat: 'cafe', cor: '#6b4331', pct: 60, mg: 95, forma: 'viagem', liga: true },
  { id: 'latte', nome: 'Latte', cat: 'cafe', cor: '#b78a62', pct: 80, mg: 75, forma: 'viagem' },
  { id: 'expresso', nome: 'Expresso', cat: 'cafe', cor: '#3e2a20', pct: 50, mg: 65, forma: 'xicara' },
  { id: 'suco', nome: 'Suco', cat: 'fruta', cor: '#f39a1e', pct: 95, forma: 'canudo', liga: true },
  { id: 'smoothie', nome: 'Smoothie', cat: 'fruta', cor: '#f0559a', pct: 70, forma: 'canudo', liga: true },
  { id: 'leite', nome: 'Leite', cat: 'outros', cor: '#c3d3f4', pct: 90, forma: 'copo', liga: true },
  { id: 'chocolate', nome: 'Chocolate quente', cat: 'outros', cor: '#8a5a3c', pct: 80, mg: 5, forma: 'xicara' },
  { id: 'refri', nome: 'Refri', cat: 'outros', cor: '#d7213f', pct: 85, mg: 35, forma: 'lata', liga: true },
  { id: 'isotonico', nome: 'Isotônico', cat: 'outros', cor: '#4fb4f0', pct: 95, forma: 'garrafa' },
  { id: 'energetico', nome: 'Energético', cat: 'outros', cor: '#f5c82a', pct: 80, mg: 80, forma: 'lata' },
  { id: 'cerveja', nome: 'Cerveja', cat: 'alcool', cor: '#f2b632', pct: 60, forma: 'espuma' },
  { id: 'vinho', nome: 'Vinho tinto', cat: 'alcool', cor: '#8e1b2e', pct: 30, forma: 'taca' },
];
const CATEGORIAS = [['todas', 'Todas'], ['agua', 'Água'], ['cha', 'Chá'], ['cafe', 'Café'], ['fruta', 'Fruta'], ['alcool', 'Álcool'], ['outros', 'Outros']];
let ativas;
try { ativas = JSON.parse(localStorage.getItem('patinho.bebidas')); } catch { ativas = null; }
if (!Array.isArray(ativas)) ativas = BEBIDAS.filter((b) => b.fixa || b.liga).map((b) => b.id);
const salvarAtivas = () => localStorage.setItem('patinho.bebidas', JSON.stringify(ativas));
const ehAtiva = (b) => b.fixa || ativas.includes(b.id);
const porId = Object.fromEntries(BEBIDAS.map((b) => [b.id, b]));

// ---------- dados ----------
const chaveDia = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hoje = () => chaveDia(new Date());
let registro = {};
try { registro = JSON.parse(localStorage.getItem('patinho.registro') || '{}') || {}; } catch { registro = {}; }
const salvar = () => localStorage.setItem('patinho.registro', JSON.stringify(registro));
const doDia = () => (registro[hoje()] ||= []);

// o primeiro gole do onboarding entra no dia em que a tela inicial abre pela primeira vez
const primeiro = Number(localStorage.getItem('patinho.primeiroGole'));
if (primeiro > 0 && !localStorage.getItem('patinho.goleImportado')) {
  doDia().push({ b: 'agua', ml: primeiro, t: Date.now() });
  salvar();
  localStorage.setItem('patinho.goleImportado', '1');
}

let unidade = localStorage.getItem('patinho.unidade') === 'oz' ? 'oz' : 'ml';
const meta = () => Math.max(500, Number(localStorage.getItem('patinho.meta')) || 2000);
const efetivo = (e) => e.ml * ((porId[e.b]?.pct ?? 100) / 100);
const hidratado = () => doDia().reduce((s, e) => s + efetivo(e), 0);
const emUnidade = (v) => unidade === 'oz' ? (v / 29.5735).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : Math.round(v).toLocaleString('pt-BR');

function diasSeguidos() {
  const d = new Date();
  if (!registro[chaveDia(d)]?.length) d.setDate(d.getDate() - 1);   // hoje ainda vazio não quebra a sequência
  let n = 0;
  while (registro[chaveDia(d)]?.length) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ---------- ícones das bebidas (desenho chapado como no vídeo) ----------
const CINZA = '#e6e8e5';
function escurecer(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - k)));
  return `rgb(${c.join(',')})`;
}
function clarear(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k));
  return `rgb(${c.join(',')})`;
}
function icone(b, comSelo = true) {
  const c = b.cor, esc = escurecer(c, 0.3);
  const cy = b.forma === 'taca' ? 17 : b.forma === 'xicara' ? 33 : 39;
  const selo = !comSelo ? '' : `<circle cx="20" cy="${cy}" r="6.2" fill="rgba(0,0,0,0.16)" stroke="#fff" stroke-width="1.8"/><path d="M20 ${cy - 3.2}v6.4M16.8 ${cy}h6.4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`;
  const copo = `<path d="M5 4H35L31.5 47Q31 50 28 50H12Q9 50 8.5 47Z" fill="${CINZA}"/><path d="M5.9 14H34.1L31.5 47Q31 50 28 50H12Q9 50 8.5 47Z" fill="${c}"/>`;
  const formas = {
    copo,
    canudo: `<path d="M23 18 30 -3" stroke="${esc}" stroke-width="2.6" stroke-linecap="round"/>${copo}<path d="M23.5 14 25.4 8" stroke="${esc}" stroke-width="2.6" stroke-linecap="round"/>`,
    caneca: `<path d="M30 17h3.5a5.5 5.5 0 0 1 5.5 5.5v5a5.5 5.5 0 0 1-5.5 5.5H30" fill="none" stroke="${c}" stroke-width="4"/><rect x="3" y="9" width="28" height="41" rx="5" fill="${c}"/><rect x="3" y="9" width="28" height="6" rx="3" fill="${clarear(c, 0.35)}"/>`,
    viagem: `<path d="M7 13H33L30.5 47.5Q30 50 27.5 50H12.5Q10 50 9.5 47.5Z" fill="${c}"/><rect x="4" y="9" width="32" height="5" rx="2.5" fill="#2b1d18"/><path d="M9 9 11 4H29L31 9Z" fill="#3a2a23"/>`,
    lata: `<rect x="9" y="8" width="22" height="42" rx="4.5" fill="${c}"/><rect x="10.5" y="4" width="19" height="6" rx="2.5" fill="#cfd4da"/><rect x="9" y="14" width="22" height="3" fill="${escurecer(c, 0.15)}"/>`,
    garrafa: `<rect x="14.5" y="2" width="11" height="5" rx="1.5" fill="${esc}"/><path d="M15 7H25V12Q32 15.5 32 22V47Q32 50 29 50H11Q8 50 8 47V22Q8 15.5 15 12Z" fill="${c}"/><rect x="8" y="24" width="24" height="9" fill="${clarear(c, 0.45)}"/>`,
    xicara: `<path d="M30 25h2.5a4.5 4.5 0 0 1 0 9H29" fill="none" stroke="${c}" stroke-width="3.5"/><path d="M6 20H32L30.5 39Q30 44 25 44H13Q8 44 7.5 39Z" fill="${c}"/><ellipse cx="19" cy="47.5" rx="15" ry="2.8" fill="#cfd4da"/>`,
    taca: `<path d="M8 4H32Q32.5 26 20 28.5Q7.5 26 8 4Z" fill="${CINZA}"/><path d="M8.4 11H31.6Q30.5 26 20 28Q9.5 26 8.4 11Z" fill="${c}"/><rect x="18.8" y="28" width="2.4" height="17" fill="#cfd4da"/><ellipse cx="20" cy="47" rx="9" ry="2.6" fill="#cfd4da"/>`,
    espuma: `${copo}<path d="M5 4H35L34.1 14.5Q31 17 28 14.5Q25 17 21 14.5Q17 17 13.5 14.5Q10 17 5.9 14.5Z" fill="#fffaf0"/>`,
  };
  return `<svg viewBox="0 0 40 52" aria-hidden="true">${formas[b.forma]}${selo}</svg>`;
}

function montarFileira() {
  const f = $('bebidas');
  f.innerHTML = BEBIDAS.filter(ehAtiva).map((b) => `<button class="bebida" type="button" role="listitem" data-b="${b.id}" aria-label="Adicionar ${b.nome}">${icone(b)}<span>${b.nome}</span></button>`).join('') +
    `<button class="bebida bebida-mais" type="button" role="listitem" id="maisBebidas"><i class="mais" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg></i><span>Adicionar<br>ou editar</span></button>`;
  f.querySelectorAll('[data-b]').forEach((el) => el.addEventListener('click', () => abrirCopo(porId[el.dataset.b], el.querySelector('svg'))));
  $('maisBebidas').addEventListener('click', () => abrirBebidas());
}

// ---------- pato em camadas ----------
// Cada bebida vira uma faixa da altura proporcional ao que ela hidratou (meta = pato cheio).
// Faixas seguidas da mesma bebida viram uma só. O topo de cada faixa ondula de leve.
let mostradas = [];      // alturas desenhadas agora (0–100), uma por faixa
let alvos = [];
let cores = [];
let tween = null, fase = 0, loopCamadas = 0, ultimoQ = 0;

function faixasDoDia() {
  const fx = [];
  for (const e of doDia()) {
    const ult = fx[fx.length - 1];
    if (ult && ult.b === e.b) ult.v += efetivo(e); else fx.push({ b: e.b, v: efetivo(e) });
  }
  const m = meta();
  let soma = fx.reduce((s, f) => s + f.v, 0);
  const escala = soma > m ? m / soma : 1;           // passou da meta: o pato fica cheio, sem transbordar
  return fx.map((f) => ({ cor: porId[f.b]?.cor || '#1fceca', h: (f.v * escala / m) * 100 }));
}

// O pato fica em pé: encher por altura gastaria os primeiros % só nos pés. A faixa enche por ÁREA —
// lê a pose 02 uma vez e guarda quanto de pato existe abaixo de cada linha.
let areaAbaixo = null;     // areaAbaixo[linha] = fração da área do pato da linha até o pé
(() => {
  const img = new Image();
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const px = g.getImageData(0, 0, c.width, c.height).data;
      const linhas = new Float64Array(c.height);
      for (let y = 0; y < c.height; y++) {
        let n = 0;
        for (let x = 0; x < c.width; x++) if (px[(y * c.width + x) * 4 + 3] > 128) n++;
        linhas[y] = n;
      }
      const acum = new Float64Array(c.height + 1);
      for (let y = c.height - 1; y >= 0; y--) acum[y] = acum[y + 1] + linhas[y];
      const total = acum[0] || 1;
      areaAbaixo = Array.from(acum, (v) => v / total);
      desenharCamadas();
    } catch { areaAbaixo = null; }
  };
  img.src = 'assets/pato/telas/neutro.png';
})();
function yDaArea(f) {      // altura (0–100, de cima) em que a área abaixo vale f
  if (f <= 0) return 100;
  if (!areaAbaixo) return 100 - Math.min(1, f) * 100;
  const n = areaAbaixo.length - 1;
  for (let y = n - 1; y >= 0; y--) {
    if (areaAbaixo[y] >= f) {
      const a0 = areaAbaixo[y + 1], a1 = areaAbaixo[y];
      const k = a1 > a0 ? (f - a0) / (a1 - a0) : 0;
      return ((y + 1 - k) / n) * 100;
    }
  }
  return 0;
}

function desenharCamadas() {
  const svg = $('camadas');
  let area = 0, d = '';
  const paths = [];
  mostradas.forEach((h, i) => {
    area += h / 100;
    const topo = yDaArea(area);
    let p = `M-2 104 L-2 ${topo.toFixed(2)}`;
    for (let x = 0; x <= 102; x += 6) {
      const y = topo + 0.55 * Math.sin(x * 0.13 + fase + i * 1.7) + 0.3 * Math.sin(x * 0.31 - fase * 1.3 + i);
      p += ` L${x} ${y.toFixed(2)}`;
    }
    p += ' L102 104 Z';
    paths.push(`<path d="${p}" fill="${cores[i]}"/>`);
  });
  d = paths.reverse().join('');                      // as de cima primeiro; as de baixo cobrem a emenda
  svg.innerHTML = d;
}

function quadroCamadas(t) {
  const dt = Math.min(0.05, (t - (ultimoQ || t)) / 1000);
  ultimoQ = t;
  if (!reduz) fase += dt * 1.1;
  if (tween) {
    const u = Math.min(1, (t - tween.t0) / tween.dur);
    const e = 1 - Math.pow(1 - u, 3);
    mostradas = tween.de.map((h, i) => h + (alvos[i] - h) * e);
    if (u >= 1) tween = null;
  }
  desenharCamadas();
  loopCamadas = requestAnimationFrame(quadroCamadas);
}

function atualizarCamadas(animar) {
  const fx = faixasDoDia();
  cores = fx.map((f) => f.cor);
  alvos = fx.map((f) => f.h);
  const de = alvos.map((_, i) => mostradas[i] ?? 0);
  if (!animar || reduz) { mostradas = alvos.slice(); tween = null; desenharCamadas(); return; }
  tween = { de, t0: performance.now(), dur: 650 };
  setTimeout(() => { if (tween) { tween = null; mostradas = alvos.slice(); desenharCamadas(); } }, 780);   // sem quadros, chega no fim mesmo assim
}

// ---------- números ----------
let totalMostrado = 0;
function atualizarNumeros(animar) {
  const alvo = hidratado();
  const pct = Math.round((alvo / meta()) * 100);
  $('totalUni').textContent = unidade;
  $('totalSub').textContent = `Hidratação · ${pct}% da sua meta`;
  const el = $('totalNum'), de = totalMostrado;
  totalMostrado = alvo;
  if (!animar || reduz || de === alvo) { el.textContent = emUnidade(alvo); }
  else {
    const t0 = performance.now(), dur = 600;
    const passo = (agora) => {
      const u = Math.min(1, (agora - t0) / dur), e = 1 - Math.pow(1 - u, 3);
      el.textContent = emUnidade(de + (alvo - de) * e);
      if (u < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
    setTimeout(() => { el.textContent = emUnidade(alvo); }, dur + 120);
    el.parentElement.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 420, easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)' });
  }
  const n = diasSeguidos();
  $('anelNum').textContent = n;
  $('anel').setAttribute('aria-label', `${n} ${n === 1 ? 'dia seguido' : 'dias seguidos'} bebendo água; ${pct}% da meta hoje`);
  $('anelArco').style.strokeDashoffset = String(106.8 * (1 - Math.min(1, alvo / meta())));
}

// meta batida: a silhueta vira o pato de verdade; o que passar da meta enche o copinho do lado
const COPINHO_ML = 500;   // copinho cheio = 500 ml de excedente
let completoAntes = null;
function atualizarPatoCompleto(animar) {
  const total = hidratado(), m = meta(), completo = total >= m;
  const casa = $('patoCasa'), cor = $('patoCor');
  if (completo !== completoAntes) {
    casa.classList.toggle('completo', completo);
    casa.setAttribute('aria-label', completo ? 'Meta batida! O Ducky está completo. Toque pra trocar a skin' : 'Ducky enchendo conforme você bebe. Toque pra trocar a skin');
    if (animar && !reduz && completoAntes !== null) {
      if (completo) {
        const atraso = 620;   // depois da última faixa subir
        cor.animate([{ opacity: 0, transform: 'scale(0.94)' }, { opacity: 1, transform: 'scale(1.05)', offset: 0.6 }, { opacity: 1, transform: 'scale(1)' }],
          { duration: 650, delay: atraso, easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)', fill: 'backwards' });
        setTimeout(() => brilhosPato(), atraso);
      } else {
        cor.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out' });
      }
    }
    completoAntes = completo;
  }
  const extra = Math.max(0, total - m);
  const copinho = $('copinho');
  if (extra > 0) {
    const novo = copinho.hidden;
    copinho.hidden = false;
    camadasCopinho(faixasExcedente(), animar && !novo);
    $('copinhoTxt').textContent = `+${emUnidade(extra)} ${unidade}`;
    copinho.setAttribute('aria-label', `Passou da meta: mais ${Math.round(extra)} ml`);
    if (novo && animar && !reduz) {
      copinho.animate([{ opacity: 0, transform: 'translateY(10px) scale(0.6)' }, { opacity: 1, transform: 'none' }],
        { duration: 420, delay: 900, easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)', fill: 'backwards' });
      setTimeout(() => camadasCopinho(faixasExcedente(), true, true), 1000);
    }
  } else { copinho.hidden = true; copMostradas = []; }
}

// o que passou da meta, por bebida e na ordem (igual às faixas do pato): cada gole contribui com a parte
// dele que ficou acima da meta; goles seguidos da mesma bebida viram uma faixa só
function faixasExcedente() {
  const m = meta(), fx = [];
  let acum = 0;
  for (const e of doDia()) {
    const v = efetivo(e), acima = Math.max(0, Math.min(v, acum + v - m));
    acum += v;
    if (acima <= 0) continue;
    const ult = fx[fx.length - 1];
    if (ult && ult.b === e.b) ult.v += acima; else fx.push({ b: e.b, v: acima });
  }
  return fx.map((f) => ({ cor: porId[f.b]?.cor || '#1fceca', h: Math.min(1, f.v / COPINHO_ML) * 47 }));
}
let copMostradas = [], copTween = 0;
function camadasCopinho(fx, animar, doZero = false) {
  let soma = 0;
  const alvos = fx.map((f) => { const h = Math.max(0, Math.min(f.h, 47 - soma)); soma += h; return h; });
  const de = alvos.map((_, i) => (doZero ? 0 : copMostradas[i] ?? 0));
  const desenha = (hs) => {
    let base = 50;
    $('copinhoCamadas').innerHTML = hs.map((h, i) => { base -= h; return `<rect x="0" y="${base.toFixed(2)}" width="40" height="${(h + 0.6).toFixed(2)}" fill="${fx[i].cor}"/>`; }).join('');
    copMostradas = hs.slice();
  };
  cancelAnimationFrame(copTween);
  if (!animar || reduz) { desenha(alvos); return; }
  const t0 = performance.now(), dur = 600;
  const passo = (t) => {
    const u = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - u, 3);
    desenha(alvos.map((h, i) => de[i] + (h - de[i]) * e));
    if (u < 1) copTween = requestAnimationFrame(passo);
  };
  copTween = requestAnimationFrame(passo);
  setTimeout(() => { if (copMostradas.some((h, i) => Math.abs(h - alvos[i]) > 0.01)) desenha(alvos); }, dur + 150);
}
function brilhosPato() {
  const casa = $('patoCasa');
  for (let i = 0; i < 10; i++) {
    const b = document.createElement('i');
    b.className = 'brilho-pato';
    const ang = (i / 10) * Math.PI * 2, r0 = 70, r1 = 120 + Math.random() * 30;
    const cx = 96, cy = 150;
    b.style.left = cx + 'px'; b.style.top = cy + 'px';
    casa.appendChild(b);
    const a = b.animate([
      { transform: `translate(${Math.cos(ang) * r0}px, ${Math.sin(ang) * r0}px) scale(0.2)`, opacity: 0 },
      { transform: `translate(${Math.cos(ang) * r1}px, ${Math.sin(ang) * r1}px) scale(1)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${Math.cos(ang) * (r1 + 20)}px, ${Math.sin(ang) * (r1 + 20)}px) scale(0.4)`, opacity: 0 },
    ], { duration: 900, delay: i * 25, easing: 'ease-out', fill: 'both' });
    aoTerminar(a, 1200, () => b.remove());
  }
}

function render(animar) {
  atualizarNumeros(animar);
  atualizarPatoCompleto(animar);
  const lista = doDia();
  salvarEstado({ dia: hoje(), hidratado: Math.round(hidratado()), meta: meta(), unidade, ultimo: lista.length ? lista[lista.length - 1].t : null });
  atualizarCamadas(animar);
  pintarDesafios();
  verificarSkins();
  if (skinsNovas.length) setTimeout(anunciarSkins, 1300);
}

// ---------- tela do copo (mesma do primeiro gole, com a cor da bebida) ----------
const ML_CHEIO = 500, ML_MIN = 10;   // atalhos 100–500 ml (pedido do Mateus); copo cheio = 500
let bebida = porId.agua, origem = null, trocando = false;
let ml = 250;
let yAtual = 0, yAlvo = 0, yDe = 0, tTween = 1, arrastando = false;
let amp = 2.2, faseCopo = 0, loopCopo = 0, ultimoT = 0;

const nivelY = (v) => 269 * (1 - v / ML_CHEIO);
const fmtCopo = (v) => unidade === 'oz' ? (v / 29.5735).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : String(v);

function aoTerminar(anim, ms, fn) {
  let feito = false;
  const uma = () => { if (!feito) { feito = true; fn(); } };
  anim.addEventListener('finish', uma);
  setTimeout(uma, ms + 80);
}

function textosCopo() {
  $('valorNum').textContent = fmtCopo(ml);
  $('valorUni').textContent = unidade;
  document.querySelectorAll('#atalhos button').forEach((b) => {
    const v = +b.dataset.ml;
    b.textContent = fmtCopo(v) + (unidade === 'oz' ? ' oz' : 'ml');
    b.classList.toggle('marcado', v === ml);
  });
}
function irPara(v, suave = true) {
  ml = Math.max(ML_MIN, Math.min(ML_CHEIO, Math.round(v / 10) * 10));
  const alvo = nivelY(ml);
  if (suave && !reduz) { yDe = yAtual; yAlvo = alvo; tTween = 0; amp = Math.min(7, amp + 4); }
  else { yAtual = yAlvo = alvo; tTween = 1; }
  textosCopo();
}
function ondaCopo(y) {
  let d = `M0 ${y + amp * Math.sin(faseCopo)}`;
  for (let x = 8; x <= 176; x += 8) {
    const yy = y + amp * Math.sin(x * 0.045 + faseCopo) + amp * 0.4 * Math.sin(x * 0.11 - faseCopo * 1.3);
    d += ` L${x} ${yy.toFixed(2)}`;
  }
  return d + ' L176 280 L0 280 Z';
}
function quadroCopo(t) {
  const dt = Math.min(0.05, (t - (ultimoT || t)) / 1000);
  ultimoT = t;
  if (tTween < 1) {
    tTween = Math.min(1, tTween + dt / 0.35);
    const e = 1 - Math.pow(1 - tTween, 3);
    yAtual = yDe + (yAlvo - yDe) * e;
  }
  if (!reduz) faseCopo += dt * 2.4;
  amp += (2.2 - amp) * Math.min(1, dt * 1.6);
  $('ondaFaixa').setAttribute('d', ondaCopo(yAtual - 6));
  $('ondaAgua').setAttribute('d', ondaCopo(yAtual + 3));
  $('alca').style.top = yAtual + 'px';
  loopCopo = requestAnimationFrame(quadroCopo);
}
function desenhaCopoAgora() {        // um quadro na mão (a aba pode estar sem quadros)
  $('ondaFaixa').setAttribute('d', ondaCopo(yAtual - 6));
  $('ondaAgua').setAttribute('d', ondaCopo(yAtual + 3));
  $('alca').style.top = yAtual + 'px';
}

$('copo').addEventListener('pointerdown', (e) => {
  arrastando = true;
  $('copo').setPointerCapture?.(e.pointerId);
  arrasta(e);
});
$('copo').addEventListener('pointermove', (e) => { if (arrastando) arrasta(e); });
['pointerup', 'pointercancel'].forEach((ev) => $('copo').addEventListener(ev, () => { arrastando = false; }));
function arrasta(e) {
  const r = $('copo').getBoundingClientRect();
  const y = (e.clientY - r.top) * (269 / r.height);
  const antes = ml;
  irPara((1 - y / 269) * ML_CHEIO, false);
  yAtual += (nivelY(ml) - yAtual) * 0.6;
  yAlvo = nivelY(ml); yDe = yAtual; tTween = 0;
  if (ml !== antes) amp = Math.min(6, amp + 0.6);
}
document.querySelectorAll('#atalhos button').forEach((b) => b.addEventListener('click', () => irPara(+b.dataset.ml)));

const extrasCopo = () => [document.querySelector('.copo-info'), $('fecharCopo'), document.querySelector('.tela-copo .rodape')];
function deslocamento(de, para) {
  const s = de.height / para.height;
  return { dx: (de.left + de.width / 2) - (para.left + para.width / 2), dy: (de.top + de.height / 2) - (para.top + para.height / 2), s };
}
function limpaAnims() {
  [$('tCopo'), $('copo'), $('alca'), ...extrasCopo()].forEach((el) => el.getAnimations().forEach((x) => x.cancel()));
}

function abrirCopo(b, el) {
  if (trocando || !$('tCopo').hidden) return;
  trocando = true;
  bebida = b; origem = el;
  const tela = $('tCopo'), copo = $('copo');
  $('ondaAgua').setAttribute('fill', b.cor);
  $('ondaFaixa').setAttribute('fill', clarear(b.cor, 0.3));
  tela.style.setProperty('--cor-clara', clarear(b.cor, 0.62));
  tela.style.setProperty('--cor-escura', escurecer(b.cor, 0.35));
  $('rotuloCopo').innerHTML = b.id === 'agua' ? 'Água pura' : `<b>${b.nome}</b> · conta ${b.pct}% como água`;
  tela.setAttribute('aria-label', `Quantidade de ${b.nome.toLowerCase()}`);
  irPara(250, false);
  tela.hidden = false;
  desenhaCopoAgora();
  cancelAnimationFrame(loopCopo); ultimoT = 0; loopCopo = requestAnimationFrame(quadroCopo);
  if (reduz) { trocando = false; $('adicionar').focus(); return; }
  const { dx, dy, s } = deslocamento(el.getBoundingClientRect(), copo.getBoundingClientRect());
  tela.animate([{ backgroundColor: 'rgba(255,255,252,0)' }, { backgroundColor: 'rgba(255,255,252,1)' }], { duration: 300, easing: 'ease-out' });
  const a = copo.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
  extrasCopo().forEach((x) => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 200, easing: 'ease-out', fill: 'backwards' }));
  aoTerminar(a, 380, () => { trocando = false; });
}

function fecharCopo() {
  if (trocando || $('tCopo').hidden) return;
  trocando = true;
  const tela = $('tCopo'), copo = $('copo');
  const fim = () => { tela.hidden = true; cancelAnimationFrame(loopCopo); limpaAnims(); trocando = false; };
  if (reduz || !origem) { fim(); return; }
  const { dx, dy, s } = deslocamento(origem.getBoundingClientRect(), copo.getBoundingClientRect());
  extrasCopo().forEach((x) => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }));
  tela.animate([{ backgroundColor: 'rgba(255,255,252,1)' }, { backgroundColor: 'rgba(255,255,252,0)' }], { duration: 300, fill: 'forwards' });
  const a = copo.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0.6 }], { duration: 320, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
  aoTerminar(a, 320, fim);
}

// adicionar: o copo encolhe inclinando sobre o pato cinza e a faixa nova sobe (igual ao primeiro gole)
function adicionar() {
  if (trocando) return;
  trocando = true;
  const antes = hidratado();
  const item = { b: bebida.id, ml, t: Date.now() };
  doDia().push(item);
  salvar();
  const bateu = antes < meta() && hidratado() >= meta();
  if (bateu) festaAgendada = true;
  setTimeout(() => {
    aviso(`+${emUnidade(item.ml)} ${unidade} de ${bebida.nome.toLowerCase()}`, { rotulo: 'Desfazer', fn: () => desfazer(item) });
    if (bateu) setTimeout(festa, 1450);   // depois do pato virar o pato de verdade
  }, reduz ? 0 : 450);
  const tela = $('tCopo'), copo = $('copo');
  const fim = () => { tela.hidden = true; cancelAnimationFrame(loopCopo); limpaAnims(); trocando = false; };
  if (reduz) { fim(); render(false); return; }
  $('rolagem').scrollTo({ top: 0, behavior: 'smooth' });
  const sil = $('sil').getBoundingClientRect(), cr = copo.getBoundingClientRect();
  const dx = (sil.left + sil.width / 2) - (cr.left + cr.width / 2);
  const dy = (sil.top + sil.height * 0.62) - (cr.top + cr.height / 2);
  extrasCopo().forEach((x) => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }));
  $('alca').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
  tela.animate([{ backgroundColor: 'rgba(255,255,252,1)' }, { backgroundColor: 'rgba(255,255,252,0)' }], { duration: 260, fill: 'forwards' });
  const a = copo.animate([
    { transform: 'none', opacity: 1 },
    { transform: `translate(${dx * 0.7}px, ${dy * 0.7}px) scale(0.55) rotate(8deg)`, opacity: 1, offset: 0.6 },
    { transform: `translate(${dx}px, ${dy}px) scale(0.4) rotate(16deg)`, opacity: 0 },
  ], { duration: 340, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
  setTimeout(() => render(true), 220);
  aoTerminar(a, 340, fim);
}
$('fecharCopo').addEventListener('click', fecharCopo);
$('adicionar').addEventListener('click', adicionar);

// ---------- aviso escuro no pé ----------
let tAviso = 0, acaoAviso = null;
function aviso(texto, acao) {
  const el = $('aviso');
  $('avisoTxt').textContent = texto;
  acaoAviso = acao || null;
  $('avisoAcao').hidden = !acao;
  if (acao) $('avisoAcao').textContent = acao.rotulo;
  el.getAnimations().forEach((x) => x.cancel());
  el.hidden = false;
  clearTimeout(tAviso);
  if (!reduz) el.animate([{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
  tAviso = setTimeout(esconderAviso, acao ? 5000 : 2200);
}
function esconderAviso() {
  const el = $('aviso');
  clearTimeout(tAviso);
  acaoAviso = null;
  if (reduz) { el.hidden = true; return; }
  const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
  aoTerminar(a, 200, () => { el.hidden = true; a.cancel(); });
}
$('avisoAcao').addEventListener('click', () => { const f = acaoAviso?.fn; esconderAviso(); f?.(); });

// desfazer: tira o gole (de hoje ou de outro dia) e redesenha
function desfazer(item, dia = hoje()) {
  const lista = registro[dia] || [];
  const i = lista.findIndex((e) => e.t === item.t && e.b === item.b);
  if (i < 0) return;
  lista.splice(i, 1);
  salvar();
  render(true);
  if (!$('folhaHistorico').hidden) pintarHistorico();
  aviso('Gole desfeito', { rotulo: 'Refazer', fn: () => { (registro[dia] ||= []).splice(i, 0, item); salvar(); render(true); if (!$('folhaHistorico').hidden) pintarHistorico(); } });
}

$('pillDesafios').addEventListener('click', () => $('habitos').scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'start' }));

// ---------- ajustes ----------
function pintarAjustes() {
  const m = meta();
  $('ajMeta').textContent = unidade === 'oz' ? `${(m / 29.5735).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} oz` : `${m.toLocaleString('pt-BR')} ml`;
  let p = {};
  try { p = JSON.parse(localStorage.getItem('patinho.perfil') || '{}') || {}; } catch { p = {}; }
  const tipo = p.meta ? 'Meta personalizada' : p.mexeu ? 'Sua meta' : 'Meta comum';
  $('ajMetaSub').textContent = `${tipo} · mude peso, atividade ou clima ›`;
  document.querySelectorAll('.segmento [data-u]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.u === unidade)));
  $('chaveLembretes').setAttribute('aria-checked', String(lembretesLigados()));
}
// pato nadando no cartão da meta (vídeo 89–91 s): entra pela esquerda no topo do cartão, atravessa a
// ~120 pt/s balançando de leve, some pela direita, pausa e volta
let nadoCartao = null, tNado = 0, nadoLigado = false;
function nadarCartao() {
  if (!nadoLigado) return;
  const pato = $('cartaoPato');
  const W = pato.parentElement.clientWidth, w = pato.offsetWidth || 92;
  if (reduz) { pato.style.transform = `translateX(${W - w - 14}px)`; return; }
  const dist = W + w + 10, dur = (dist / 120) * 1000;
  const k = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    const y = 2.5 * Math.sin(u * Math.PI * 3);
    k.push({ transform: `translate(${-w - 5 + u * dist}px, ${y.toFixed(2)}px) rotate(${(-2 * Math.cos(u * Math.PI * 3)).toFixed(2)}deg)` });
  }
  nadoCartao?.cancel();
  nadoCartao = pato.animate(k, { duration: dur, easing: 'linear', fill: 'both' });
  aoTerminar(nadoCartao, dur, () => { if (nadoLigado) tNado = setTimeout(nadarCartao, 2500); });
}
// rastro: de onde o pato passou saem uma esteira (risquinho branco que estica e some) e bolhinhas
let iRastro = 0;
setInterval(() => {
  if (reduz || !nadoLigado || nadoCartao?.playState !== 'running') return;
  const pato = $('cartaoPato'), cartao = pato.parentElement;
  const cr = cartao.getBoundingClientRect(), pr = pato.getBoundingClientRect();
  const x = pr.left - cr.left + pr.width * 0.22;          // traseira do pato
  const y = pr.top - cr.top + pr.height * 0.74;           // linha da água
  if (x < 0 || x > cr.width) return;
  iRastro++;
  const e = document.createElement('span');
  e.className = 'esteira';
  const larg = 14 + Math.random() * 10;
  e.style.width = larg + 'px';
  e.style.left = (x - larg) + 'px';
  e.style.top = (y + (iRastro % 2 ? -3 : 3)) + 'px';
  cartao.insertBefore(e, pato);        // atrás do pato
  const a = e.animate([
    { transform: 'scaleX(0.3)', opacity: 0.9 },
    { transform: 'scaleX(1) translateX(-6px)', opacity: 0.6, offset: 0.4 },
    { transform: 'scaleX(1.3) translateX(-18px)', opacity: 0 },
  ], { duration: 700, easing: 'ease-out', fill: 'both' });
  aoTerminar(a, 700, () => e.remove());
  if (iRastro % 2) {
    const b = document.createElement('span');
    b.className = 'bolha-nado';
    const t = 3 + Math.random() * 4;
    b.style.width = b.style.height = t + 'px';
    b.style.left = (x - 4) + 'px'; b.style.top = (y - 2) + 'px';
    cartao.insertBefore(b, pato);
    const ab = b.animate([
      { transform: 'translate(0,0)', opacity: 0 },
      { transform: 'translate(-3px,-6px)', opacity: 0.9, offset: 0.2 },
      { transform: `translate(${-8 - Math.random() * 8}px, ${-16 - Math.random() * 12}px)`, opacity: 0 },
    ], { duration: 1000, easing: 'ease-out', fill: 'both' });
    aoTerminar(ab, 1000, () => b.remove());
  }
}, 160);

function pararNadoCartao() {
  nadoLigado = false;
  clearTimeout(tNado);
  nadoCartao?.cancel();
  nadoCartao = null;
}

// ---------- folhas em pilha (Bebidas abre por cima dos Ajustes, como no vídeo) ----------
const pilha = [];
const aoFechar = new Map();
function abrirFolha(folha, foco) {
  if (pilha.includes(folha)) return;
  const fundo = $('escurece');
  const debaixo = pilha[pilha.length - 1];
  pilha.push(folha);
  folha.style.zIndex = String(31 + pilha.length * 2);
  folha.hidden = false;
  folha.scrollTop = 0;
  debaixo?.classList.add('atras');
  if (pilha.length === 1) {
    fundo.hidden = false;
    if (!reduz) fundo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' });
  }
  foco?.focus({ preventScroll: true });
  if (reduz) return;
  folha.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 380, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
}
function fecharFolha(folha = pilha[pilha.length - 1]) {
  if (!folha || !pilha.includes(folha) || folha.dataset.fechando) return;
  if (pilha[pilha.length - 1] !== folha) { fecharFolha(); return; }   // fecha de cima pra baixo
  const fundo = $('escurece'), so = pilha.length === 1;
  folha.dataset.fechando = '1';
  pilha[pilha.length - 2]?.classList.remove('atras');
  const fim = () => {
    delete folha.dataset.fechando;
    folha.hidden = true;
    pilha.splice(pilha.indexOf(folha), 1);
    if (so) { fundo.hidden = true; fundo.getAnimations().forEach((x) => x.cancel()); }
    aoFechar.get(folha)?.();
  };
  if (reduz) { fim(); return; }
  if (so) fundo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: 'ease-in', fill: 'forwards' });
  const a = folha.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }], { duration: 300, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
  aoTerminar(a, 300, () => { a.cancel(); fim(); });
}

function abrirAjustes() {
  if (trocando || !$('folhaAjustes').hidden) return;
  pintarAjustes();
  pararNadoCartao();
  nadoLigado = true;
  tNado = setTimeout(nadarCartao, reduz ? 0 : 250);   // começa quando a folha está subindo
  abrirFolha($('folhaAjustes'), $('fecharAjustes'));
}
const fecharAjustes = () => fecharFolha($('folhaAjustes'));
aoFechar.set($('folhaAjustes'), () => { pararNadoCartao(); desarmarLimpar(); $('btnAjustes').focus({ preventScroll: true }); });
$('btnAjustes').addEventListener('click', abrirAjustes);
$('fecharAjustes').addEventListener('click', fecharAjustes);
$('escurece').addEventListener('click', () => fecharFolha());
document.querySelectorAll('.segmento [data-u]').forEach((b) => b.addEventListener('click', () => {
  unidade = b.dataset.u;
  localStorage.setItem('patinho.unidade', unidade);
  pintarAjustes();
  render(false);
}));
let mexendoLembretes = false;
$('chaveLembretes').addEventListener('click', async () => {
  if (mexendoLembretes) return;
  mexendoLembretes = true;
  const chave = $('chaveLembretes');
  if (lembretesLigados()) {
    chave.setAttribute('aria-checked', 'false');
    await desligarLembretes();
    aviso('Lembretes desligados');
  } else {
    chave.setAttribute('aria-checked', 'true');          // a chave anda na hora; volta se não der
    const lista = doDia();
    const r = await ligarLembretes({ dia: hoje(), hidratado: Math.round(hidratado()), meta: meta(), unidade, ultimo: lista.length ? lista[lista.length - 1].t : null });
    aviso(r.ok ? 'Lembretes ligados 💧' : r.msg);
  }
  pintarAjustes();
  mexendoLembretes = false;
});
$('ajBebidas').addEventListener('click', () => abrirBebidas());

// limpar o dia: pede um segundo toque (não tem volta)
let armado = false, tArmado = 0;
function desarmarLimpar() {
  armado = false;
  clearTimeout(tArmado);
  $('ajLimpar').classList.remove('perigo');
  $('ajLimpar').querySelector('span').textContent = 'Limpar as bebidas de hoje';
}
$('ajLimpar').addEventListener('click', () => {
  if (!armado) {
    armado = true;
    $('ajLimpar').classList.add('perigo');
    $('ajLimpar').querySelector('span').textContent = 'Toque de novo para apagar o dia';
    tArmado = setTimeout(desarmarLimpar, 4000);
    return;
  }
  desarmarLimpar();
  registro[hoje()] = [];
  salvar();
  fecharAjustes();
  render(true);
  aviso('Bebidas de hoje apagadas');
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!$('festa').hidden) fecharFesta();
  else if (pilha.length) fecharFolha();
  else if (!$('tCopo').hidden) fecharCopo();
});

// ---------- editor de bebidas ----------
let filtro = 'todas';
function pintarFiltros() {
  $('filtros').innerHTML = CATEGORIAS.map(([id, nome]) => {
    const n = id === 'todas' ? ` ${BEBIDAS.length}` : '';
    return `<button type="button" role="tab" aria-selected="${filtro === id}" data-f="${id}">${nome}${n}</button>`;
  }).join('');
  $('filtros').querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { filtro = b.dataset.f; pintarFiltros(); pintarLista(); }));
}
function pintarLista() {
  const lista = BEBIDAS.filter((b) => filtro === 'todas' || b.cat === filtro);
  $('listaBebidas').innerHTML = lista.map((b) => `
    <li class="item-bebida">
      <span class="item-icone">${icone(b, false)}</span>
      <span class="item-nome"><b>${b.nome}</b>${b.mg ? `<small>${b.mg} mg de cafeína</small>` : ''}</span>
      <span class="item-pct">${b.pct}%</span>
      ${b.fixa ? '<span class="item-fixa" aria-label="Sempre na fileira"></span>'
        : `<button class="chave" type="button" role="switch" aria-checked="${ehAtiva(b)}" aria-label="${b.nome} na fileira" data-liga="${b.id}"><i></i></button>`}
    </li>`).join('');
  $('listaBebidas').querySelectorAll('[data-liga]').forEach((c) => c.addEventListener('click', () => {
    const id = c.dataset.liga;
    ativas = ehAtiva(porId[id]) ? ativas.filter((x) => x !== id) : [...ativas, id];
    salvarAtivas();
    c.setAttribute('aria-checked', String(ehAtiva(porId[id])));
    montarFileira();
  }));
}
function abrirBebidas() {
  if (trocando) return;
  filtro = 'todas';
  pintarFiltros();
  pintarLista();
  abrirFolha($('folhaBebidas'), $('fecharBebidas'));
}
$('fecharBebidas').addEventListener('click', () => fecharFolha($('folhaBebidas')));

// ---------- desafios ----------
// Desafios de água (pedido do Mateus, 09/12: ele quase não toma café/chá; os de café e chá saíram).
// Regras minhas: um dia por vez; se um dia passado não contou, a contagem recomeça; hoje ainda pode contar.
const bateuMeta = (l, fator = 1) => l.reduce((s, e) => s + efetivo(e), 0) >= meta() * fator;
const aguaEntre = (l, h0, h1) => l.some((e) => e.b === 'agua' && new Date(e.t).getHours() >= h0 && new Date(e.t).getHours() < h1);
const DESAFIOS = [
  { id: 'cedo', dias: 7, cor: '#e0782e', titulo: 'Água cedo', desc: 'Beba água antes das 9h',
    regra: 'o dia conta quando você registra água antes das 9h da manhã.', ok: (l) => aguaEntre(l, 0, 9) },
  { id: 'constante', dias: 7, cor: '#3f8f45', titulo: 'Pato constante', desc: 'Bata sua meta 7 dias seguidos',
    regra: 'o dia conta quando você bate a meta de hidratação.', ok: (l) => bateuMeta(l) },
  { id: 'soagua', dias: 5, cor: '#1593ad', titulo: 'Só água', desc: 'Bata a meta só com água',
    regra: 'o dia conta quando tudo o que você registrou foi água e a meta foi batida.', ok: (l) => l.length > 0 && l.every((e) => e.b === 'agua') && bateuMeta(l) },
  { id: 'ritmo', dias: 7, cor: '#6a4fc2', titulo: 'Pato no ritmo', desc: 'Água de manhã, de tarde e de noite',
    regra: 'o dia conta quando você registra água de manhã (até 12h), de tarde (12h–18h) e de noite (depois das 18h).',
    ok: (l) => aguaEntre(l, 0, 12) && aguaEntre(l, 12, 18) && aguaEntre(l, 18, 24) },
  { id: 'super', dias: 3, cor: '#cf4677', titulo: 'Super hidratado', desc: 'Passe 20% da meta 3 dias seguidos',
    regra: 'o dia conta quando você chega a 120% da meta.', ok: (l) => bateuMeta(l, 1.2) },
  { id: 'saudavel', dias: 21, cor: '#2c4fa3', titulo: 'Pato saudável', desc: 'Bata sua meta três semanas seguidas',
    regra: 'o dia conta quando você bate a meta de hidratação.', ok: (l) => bateuMeta(l) },
  { id: 'lenda', dias: 30, cor: '#a8780c', titulo: 'Pato lendário', desc: 'Bata sua meta 30 dias seguidos',
    regra: 'o dia conta quando você bate a meta de hidratação.', ok: (l) => bateuMeta(l) },
];
const desPorId = Object.fromEntries(DESAFIOS.map((d) => [d.id, d]));
let estadoDes = {};
try { estadoDes = JSON.parse(localStorage.getItem('patinho.desafios') || '{}') || {}; } catch { estadoDes = {}; }
const salvarDes = () => localStorage.setItem('patinho.desafios', JSON.stringify(estadoDes));
function diasDesde(ini) {
  const out = [], d = new Date(ini + 'T12:00:00'), fim = hoje();
  while (chaveDia(d) <= fim && out.length < 400) { out.push(chaveDia(d)); d.setDate(d.getDate() + 1); }
  return out;
}
function progresso(d) {
  const st = estadoDes[d.id];
  if (!st?.inicio) return { estado: 'livre', seq: 0 };
  if (st.fim) return { estado: 'feito', seq: d.dias, fim: st.fim };
  const dias = diasDesde(st.inicio);
  let seq = 0;
  dias.forEach((k, i) => {
    if (d.ok(registro[k] || [])) seq++;
    else if (i < dias.length - 1) seq = 0;          // hoje ainda pode contar
  });
  if (seq >= d.dias) { st.fim = hoje(); salvarDes(); return { estado: 'feito', seq: d.dias, fim: st.fim, novo: true }; }
  return { estado: 'andamento', seq, hojeOk: d.ok(registro[hoje()] || []) };
}
function pintarDesafios() {
  let feitos = 0;
  $('desafios').innerHTML = DESAFIOS.map((d) => {
    const p = progresso(d);
    if (p.estado === 'feito') feitos++;
    if (p.novo) setTimeout(() => aviso(`Desafio concluído: ${d.titulo}! 🎉`), 700);
    const selo = p.estado === 'livre' ? 'Começar' : p.estado === 'feito' ? 'Concluído ✓' : `${p.seq}/${d.dias}`;
    const barra = p.estado === 'andamento' ? `<i class="barra-des" aria-hidden="true"><i style="width:${(p.seq / d.dias) * 100}%"></i></i>` : '';
    const img = p.estado === 'feito' ? 'oculos' : 'meio';
    return `<button class="desafio${p.estado === 'feito' ? ' feito' : ''}" type="button" data-d="${d.id}" style="background:${d.cor}">
        <span class="em-breve">${selo}</span>
        <small>Desafio de ${d.dias} dias</small>
        <b>${d.titulo}</b>
        <span class="desc">${d.desc}</span>
        <img src="assets/pato/telas/${img}.png" alt="" draggable="false">${barra}
        ${recompensa(d) ? `<span class="premio">${p.estado === 'feito' ? 'Ganhou' : 'Prêmio'}: skin ${recompensa(d).nome}</span>` : ''}
      </button>`;
  }).join('');
  $('desafios').querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => abrirDesafio(desPorId[b.dataset.d])));
  const ativos = emAndamento();
  $('habitos').innerHTML = `Crie hábitos saudáveis ${feitos}/${DESAFIOS.length}<small>${ativos} de ${MAX_DESAFIOS} desafios em andamento</small>`;
  $('pillTexto').textContent = `${DESAFIOS.length} desafios de água`;
}

// recompensa = a skin que o desafio libera (pedido do Mateus: "escreve a recompensa de cada desafio")
// no máximo 2 desafios ao mesmo tempo (pedido do Mateus, 09/12)
const MAX_DESAFIOS = 2;
const emAndamento = () => DESAFIOS.filter((d) => progresso(d).estado === 'andamento').length;
const recompensa = (d) => SKINS.find((sk) => sk.id !== 'classico' && sk.ok({ melhor: 0, diasMeta: 0, feitos: new Set([d.id]) }));

let desAberto = null, desArmado = false, tDesArmado = 0;
function pintarFolhaDesafio() {
  const d = desAberto, p = progresso(d);
  $('desTopo').style.background = d.cor;
  $('desDias').textContent = `Desafio de ${d.dias} dias`;
  $('desTitulo').textContent = d.titulo;
  $('desPato').src = `assets/pato/telas/${p.estado === 'feito' ? 'oculos' : 'meio'}.png`;
  $('desDesc').textContent = d.desc + '.';
  $('desRegra').textContent = d.regra;
  const sk = recompensa(d);
  $('desPremio').hidden = !sk;
  if (sk) $('desPremio').innerHTML = `${miniPato(sk)}<span><small>${p.estado === 'feito' ? 'Você ganhou' : 'Recompensa'}</small><b>Skin ${sk.nome}</b></span>`;
  $('desBolinhas').innerHTML = Array.from({ length: d.dias }, (_, i) => `<i class="${i < p.seq ? 'cheia' : ''}${p.estado === 'andamento' && i === p.seq && !p.hojeOk ? ' hoje' : ''}"></i>`).join('');
  if (p.estado === 'livre') $('desStatus').textContent = `${d.dias} dias seguidos. Começa hoje — se um dia não contar, a contagem recomeça.`;
  else if (p.estado === 'feito') $('desStatus').textContent = `Concluído em ${p.fim.split('-').reverse().slice(0, 2).join('/')}. Mandou bem!`;
  else $('desStatus').textContent = `Dia ${p.seq} de ${d.dias}. ${p.hojeOk ? 'Hoje já contou ✓' : 'Hoje ainda não contou.'}`;
  $('desAcao').textContent = p.estado === 'livre' ? 'Começar desafio' : p.estado === 'feito' ? 'Fazer de novo' : 'Continuar';
  const lotado = p.estado !== 'andamento' && emAndamento() >= MAX_DESAFIOS;
  $('desAcao').classList.toggle('bloqueado', lotado);
  $('desAcao').setAttribute('aria-disabled', String(lotado));
  if (lotado) $('desStatus').textContent = `Você já tem ${MAX_DESAFIOS} desafios em andamento. Conclua ou desista de um pra começar este.`;
  $('desDesistir').hidden = p.estado !== 'andamento';
  desarmarDesistir();
}
function abrirDesafio(d) {
  if (trocando) return;
  desAberto = d;
  pintarFolhaDesafio();
  abrirFolha($('folhaDesafio'), $('fecharDesafio'));
}
function desarmarDesistir() {
  desArmado = false;
  clearTimeout(tDesArmado);
  $('desDesistir').textContent = 'Desistir do desafio';
  $('desDesistir').classList.remove('armado');
}
$('desAcao').addEventListener('click', () => {
  const d = desAberto, p = progresso(d);
  if (p.estado === 'andamento') { fecharFolha($('folhaDesafio')); return; }
  if (emAndamento() >= MAX_DESAFIOS) {
    aviso(`Máximo de ${MAX_DESAFIOS} desafios ao mesmo tempo`);
    if (!reduz) $('desAcao').animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
    return;
  }
  estadoDes[d.id] = { inicio: hoje() };
  salvarDes();
  pintarDesafios();
  pintarFolhaDesafio();
  if (!reduz) $('desBolinhas').animate([{ transform: 'scale(0.96)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(0.3, 1.4, 0.5, 1)' });
});
$('desDesistir').addEventListener('click', () => {
  if (!desArmado) {
    desArmado = true;
    $('desDesistir').textContent = 'Toque de novo para desistir';
    $('desDesistir').classList.add('armado');
    tDesArmado = setTimeout(desarmarDesistir, 4000);
    return;
  }
  delete estadoDes[desAberto.id];
  salvarDes();
  pintarDesafios();
  fecharFolha($('folhaDesafio'));
});
$('fecharDesafio').addEventListener('click', () => fecharFolha($('folhaDesafio')));
aoFechar.set($('folhaDesafio'), desarmarDesistir);


// ---------- estatísticas (histórico e skins) ----------
const hidDia = (k) => (registro[k] || []).reduce((s, e) => s + efetivo(e), 0);
const diaOk = (k) => hidDia(k) >= meta();
function sequencias() {
  const dias = Object.keys(registro).filter((k) => registro[k]?.length).sort();
  let melhor = 0, corrida = 0, ant = null, diasMeta = 0;
  for (const k of dias) {
    const ok = diaOk(k);
    if (ok) diasMeta++;
    const seguido = ant && chaveDia(new Date(new Date(ant + 'T12:00:00').getTime() + 864e5)) === k;
    corrida = ok ? (seguido && corrida > 0 ? corrida + 1 : 1) : 0;
    melhor = Math.max(melhor, corrida);
    ant = k;
  }
  // sequência atual: termina hoje (se já bateu) ou ontem
  const d = new Date();
  if (!diaOk(chaveDia(d))) d.setDate(d.getDate() - 1);
  let atual = 0;
  while (diaOk(chaveDia(d))) { atual++; d.setDate(d.getDate() - 1); }
  return { melhor, atual, diasMeta };
}

// ---------- skins (só mudam o pato que enche; pedido do Mateus, 09/12) ----------
// Cada skin é um acessório desenhado no traço do pato (js/skins.js), por cima da silhueta (fora da máscara: não enche).
// Escolhidas pelo Mateus: Baterista, Coroa, Academia; as outras 4 eu inventei ("mais elaboradas").
const IMG_PATO = 'assets/pato/telas/neutro.png';
const SKINS = [
  { id: 'classico', nome: 'Clássico', como: 'O Ducky de sempre', ok: () => true },
  { id: 'academia', nome: 'Academia', como: 'Bata a meta 3 dias seguidos', ok: (e) => e.melhor >= 3 },
  { id: 'mago', nome: 'Mago', como: 'Conclua o desafio Água cedo', ok: (e) => e.feitos.has('cedo') },
  { id: 'pirata', nome: 'Pirata', como: 'Conclua o desafio Só água', ok: (e) => e.feitos.has('soagua') },
  { id: 'viking', nome: 'Viking', como: 'Conclua o desafio Pato constante', ok: (e) => e.feitos.has('constante') },
  { id: 'baterista', nome: 'Baterista', como: 'Conclua o desafio Pato no ritmo', ok: (e) => e.feitos.has('ritmo') },
  { id: 'astronauta', nome: 'Astronauta', como: 'Conclua o desafio Super hidratado', ok: (e) => e.feitos.has('super') },
  { id: 'nadador', nome: 'Nadador', como: 'Conclua o desafio Pato saudável', ok: (e) => e.feitos.has('saudavel') },
  { id: 'coroa', nome: 'Coroa', como: 'Conclua o desafio Pato lendário', ok: (e) => e.feitos.has('lenda') },
].map((k) => ({ ...k, svg: DESENHOS[k.id] ? (u) => DESENHOS[k.id](u, IMG_PATO) : null }));
let nMasc = 0;   // ids únicos pras máscaras de cada desenho
const skinPorId = Object.fromEntries(SKINS.map((k) => [k.id, k]));
let estSkins = { ganhas: ['classico'], usando: 'classico' };
try { estSkins = Object.assign(estSkins, JSON.parse(localStorage.getItem('patinho.skins') || '{}')); } catch { /* padrão */ }
const salvarSkins = () => localStorage.setItem('patinho.skins', JSON.stringify(estSkins));
let skinsNovas = [];
let festaAgendada = false;

// uma skin ganha fica pra sempre (mesmo se o desafio for refeito ou a sequência quebrar)
function verificarSkins() {
  const seq = sequencias();
  const feitos = new Set(Object.entries(estadoDes).filter(([, v]) => v?.fim).map(([k]) => k));
  for (const k of (estSkins.feitos || [])) feitos.add(k);
  estSkins.feitos = [...feitos];
  const ctx = { ...seq, feitos };
  for (const sk of SKINS) {
    if (!estSkins.ganhas.includes(sk.id) && sk.ok(ctx)) { estSkins.ganhas.push(sk.id); skinsNovas.push(sk); }
  }
  salvarSkins();
}
function anunciarSkins() {
  if (festaAgendada || !$('festa').hidden || !skinsNovas.length) return;
  const sk = skinsNovas[skinsNovas.length - 1];
  skinsNovas = [];
  aviso(`Nova skin: ${sk.nome}!`, { rotulo: 'Ver', fn: abrirSkins });
}
function aplicarSkin() {
  const sk = skinPorId[estSkins.usando] || SKINS[0];
  const el = $('acessorio');
  el.innerHTML = sk.svg ? sk.svg('mk-casa') : '';
  el.toggleAttribute('hidden', !sk.svg);   // <svg> não tem a propriedade .hidden
}
// pato colorido com a skin (tela de skins e comemoração); a silhueta só existe na tela que enche
function miniPato(sk) {
  const ac = sk.svg ? `<svg class="mini-acessorio" viewBox="0 0 297 500" aria-hidden="true">${sk.svg('mk' + nMasc++)}</svg>` : '';
  return `<span class="mini-pato"><img class="mini-cor" src="${IMG_PATO}" alt="" draggable="false">${ac}</span>`;
}
function pintarSkins() {
  const n = estSkins.ganhas.length;
  $('skinsResumo').textContent = `${n} de ${SKINS.length} desbloqueadas. A skin aparece no pato que enche.`;
  $('gradeSkins').innerHTML = SKINS.map((sk) => {
    const tem = estSkins.ganhas.includes(sk.id), usando = estSkins.usando === sk.id;
    return `<button type="button" role="radio" class="skin${tem ? '' : ' trancada'}${usando ? ' usando' : ''}" aria-checked="${usando}" data-skin="${sk.id}"
        aria-label="${sk.nome}${tem ? '' : ' (trancada: ' + sk.como + ')'}">
        ${miniPato(sk)}
        ${tem ? '' : '<i class="cadeado" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></i>'}
        <b>${sk.nome}</b><small>${tem ? (usando ? 'Usando' : 'Toque pra usar') : sk.como}</small>
      </button>`;
  }).join('');
  $('gradeSkins').querySelectorAll('[data-skin]').forEach((b) => b.addEventListener('click', () => {
    const sk = skinPorId[b.dataset.skin];
    if (!estSkins.ganhas.includes(sk.id)) { aviso(`Pra ganhar: ${sk.como.toLowerCase()}`); return; }
    estSkins.usando = sk.id;
    salvarSkins();
    aplicarSkin();
    pintarSkins();
    if (!reduz) $('acessorio').animate([{ transform: 'translateY(-14px) scale(1.12)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)' });
  }));
}
function abrirSkins() {
  if (trocando) return;
  pintarSkins();
  abrirFolha($('folhaSkins'), $('fecharSkins'));
}
$('patoCasa').addEventListener('click', abrirSkins);
$('ajSkins').addEventListener('click', abrirSkins);
$('fecharSkins').addEventListener('click', () => fecharFolha($('folhaSkins')));

// ---------- comemoração ao bater a meta ----------
function festa() {
  festaAgendada = false;
  const el = $('festa');
  $('festaTexto').textContent = `Você bebeu ${emUnidade(hidratado())} ${unidade} hoje. Mandou bem!`;
  const novas = skinsNovas;
  skinsNovas = [];
  $('festaSkin').hidden = !novas.length;
  if (novas.length) {
    const sk = novas[novas.length - 1];
    $('festaSkin').innerHTML = `${miniPato(sk)}<span><small>Nova skin desbloqueada</small><b>${sk.nome}</b></span>`;
  }
  el.hidden = false;
  $('festaOk').focus({ preventScroll: true });
  if (reduz) return;
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' });
  $('festaPato').animate([
    { transform: 'translateY(60px) scale(0.3) rotate(-14deg)', opacity: 0 },
    { transform: 'translateY(-8px) scale(1.08) rotate(4deg)', opacity: 1, offset: 0.6 },
    { transform: 'none', opacity: 1 },
  ], { duration: 650, easing: 'cubic-bezier(0.3, 1.2, 0.5, 1)', fill: 'backwards' });
  [$('festaTitulo'), $('festaTexto'), $('festaSkin'), $('festaOk')].forEach((x, i) =>
    x.animate([{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360, delay: 260 + i * 70, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'backwards' }));
  gotasFesta();
}
function gotasFesta() {
  const caixa = $('festaGotas');
  caixa.innerHTML = '';
  const W = caixa.clientWidth || 393, H = caixa.clientHeight || 852;
  for (let i = 0; i < 26; i++) {
    const g = document.createElement('span');
    g.className = i % 3 ? 'gota-festa' : 'brilho-festa';
    caixa.appendChild(g);
    const x0 = W / 2 + (Math.random() - 0.5) * 60, y0 = H * 0.36;
    const ang = Math.random() * Math.PI * 2, dist = 120 + Math.random() * 170;
    const x1 = x0 + Math.cos(ang) * dist, y1 = y0 + Math.sin(ang) * dist * 0.8;
    const a = g.animate([
      { transform: `translate(${x0}px, ${y0}px) scale(0.3)`, opacity: 0 },
      { transform: `translate(${(x0 + x1) / 2}px, ${(y0 + y1) / 2 - 40}px) scale(1)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${x1}px, ${y1 + 140}px) scale(0.7)`, opacity: 0 },
    ], { duration: 1300 + Math.random() * 600, delay: 150 + Math.random() * 250, easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)', fill: 'both' });
    aoTerminar(a, 2300, () => g.remove());
  }
}
function fecharFesta() {
  const el = $('festa');
  if (el.hidden) return;
  if (reduz) { el.hidden = true; return; }
  const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
  aoTerminar(a, 220, () => { el.hidden = true; a.cancel(); });
}
$('festaOk').addEventListener('click', fecharFesta);

// ---------- histórico ----------
const DIAS_SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
let histPeriodo = 'semana', histRef = new Date(), histDiaSel = hoje();
const dataDe = (k) => new Date(k + 'T12:00:00');
const curto = (v) => v >= 1000 ? `${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L` : `${Math.round(v)} ml`;

function pintarHistorico(animar = false) {
  document.querySelectorAll('.seg-hist [data-p]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.p === histPeriodo)));
  document.querySelector('.seg-hist').classList.toggle('no-mes', histPeriodo === 'mes');
  const sq = sequencias();
  const ult = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return chaveDia(d); });
  const comDado = ult.filter((k) => registro[k]?.length);
  const media = comDado.length ? comDado.reduce((s, k) => s + hidDia(k), 0) / comDado.length : 0;
  $('histNumeros').innerHTML = `
    <span><b>${sq.atual}</b><small>${sq.atual === 1 ? 'dia seguido' : 'dias seguidos'}</small></span>
    <span><b>${sq.melhor}</b><small>melhor sequência</small></span>
    <span><b>${curto(media)}</b><small>média (7 dias)</small></span>`;
  const hojeK = hoje();
  let dias = [];
  if (histPeriodo === 'semana') {
    const ini = new Date(histRef); ini.setDate(ini.getDate() - ((ini.getDay() + 6) % 7));   // segunda
    dias = Array.from({ length: 7 }, (_, i) => { const d = new Date(ini); d.setDate(d.getDate() + i); return chaveDia(d); });
    const a = dataDe(dias[0]), b = dataDe(dias[6]);
    $('histPeriodo').textContent = `${a.getDate()} ${MESES[a.getMonth()]} – ${b.getDate()} ${MESES[b.getMonth()]}`;
    $('histDepois').disabled = dias[6] >= hojeK;
    const m = meta();
    $('histGrafico').className = 'hist-grafico barras';
    $('histGrafico').innerHTML = `<i class="linha-meta" style="bottom:${(1 / 1.25) * 100}%"><span>meta</span></i>` + dias.map((k) => {
      const v = hidDia(k), d = dataDe(k), fut = k > hojeK;
      const h = Math.min(1.25, v / m) / 1.25 * 100;
      return `<button type="button" class="barra${v >= m ? ' ok' : ''}${k === histDiaSel ? ' sel' : ''}" data-dia="${k}" ${fut ? 'disabled' : ''}
          aria-label="${DIAS_SEM[d.getDay()]} ${d.getDate()}: ${Math.round(v)} ml">
          <span class="valor-barra">${v ? curto(v) : ''}</span><i style="height:${Math.max(v ? 3 : 0, h)}%"></i><small>${DIAS_SEM[d.getDay()]}</small></button>`;
    }).join('');
  } else {
    const ano = histRef.getFullYear(), mes = histRef.getMonth();
    const n = new Date(ano, mes + 1, 0).getDate(), pula = (new Date(ano, mes, 1).getDay() + 6) % 7;
    dias = Array.from({ length: n }, (_, i) => chaveDia(new Date(ano, mes, i + 1, 12)));
    $('histPeriodo').textContent = `${MESES_LONGOS[mes]} de ${ano}`;
    $('histDepois').disabled = dias[n - 1] >= hojeK;
    $('histGrafico').className = 'hist-grafico calendario';
    $('histGrafico').innerHTML = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((l) => `<small class="cab">${l}</small>`).join('') +
      '<span></span>'.repeat(pula) + dias.map((k) => {
        const v = hidDia(k), fut = k > hojeK, p = Math.min(1, v / meta());
        return `<button type="button" class="dia${p >= 1 ? ' ok' : ''}${k === hojeK ? ' hoje' : ''}${k === histDiaSel ? ' sel' : ''}" data-dia="${k}" ${fut ? 'disabled' : ''}
            style="--p:${(p * 100).toFixed(0)}%" aria-label="${dataDe(k).getDate()}: ${Math.round(v)} ml">${dataDe(k).getDate()}</button>`;
      }).join('');
  }
  $('histGrafico').querySelectorAll('[data-dia]').forEach((b) => b.addEventListener('click', () => escolherDia(b.dataset.dia)));
  pintarDiaHist(animar);
  if (animar) entradaGrafico();
}
function pintarDiaHist(animar = false) {
  const k = histDiaSel, d = dataDe(k), lista = registro[k] || [], v = hidDia(k);
  const nomeDia = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][d.getDay()];
  $('histDia').innerHTML = `<p class="hist-dia-topo"><b>${nomeDia}, ${d.getDate()} de ${MESES_LONGOS[d.getMonth()]}</b>
      <span>${emUnidade(v)} ${unidade} · ${Math.round((v / meta()) * 100)}% da meta${v > meta() ? ` · passou ${emUnidade(v - meta())} ${unidade}` : ''}</span></p>` +
    (lista.length ? `<ul class="lista-bebidas">${lista.map((e, i) => {
      const b = porId[e.b] || porId.agua, h = new Date(e.t);
      return `<li class="item-bebida item-gole"><span class="item-icone">${icone(b, false)}</span>
          <span class="item-nome"><b>${b.nome}</b><small>${String(h.getHours()).padStart(2, '0')}:${String(h.getMinutes()).padStart(2, '0')}</small></span>
          <span class="item-pct">${emUnidade(e.ml)} ${unidade}</span>
          <button type="button" class="tirar" data-i="${i}" aria-label="Apagar ${b.nome} das ${h.getHours()}h${String(h.getMinutes()).padStart(2, '0')}">×</button></li>`;
    }).join('')}</ul>` : '<p class="nota-lista">Nenhuma bebida nesse dia.</p>');
  $('histDia').querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => desfazer(lista[+b.dataset.i], k)));
  if (animar && !reduz) [...$('histDia').children[0] ? [$('histDia').children[0]] : [], ...$('histDia').querySelectorAll('li, .nota-lista')].forEach((el, i) =>
    el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay: i * 35, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'backwards' }));
}

// ---------- movimento do histórico ----------
const IOS = 'cubic-bezier(0.32, 0.72, 0, 1)';
function entradaGrafico() {
  if (reduz) return;
  if (histPeriodo === 'semana') {
    $('histGrafico').querySelectorAll('.barra i').forEach((b, i) =>
      b.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 520, delay: 60 + i * 40, easing: 'cubic-bezier(0.3, 1.25, 0.5, 1)', fill: 'backwards' }));
    $('histGrafico').querySelectorAll('.valor-barra').forEach((v, i) =>
      v.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 260 + i * 40, easing: IOS, fill: 'backwards' }));
  } else {
    $('histGrafico').querySelectorAll('.dia').forEach((d, i) =>
      d.animate([{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 40 + i * 9, easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)', fill: 'backwards' }));
  }
}
// troca de aba/período: o conteúdo sai deslizando pra um lado e o novo entra pelo outro; a folha muda de
// altura suave (sem pulo)
let trocandoHist = false;
function trocarHist(muda, dir) {
  if (trocandoHist) return;
  if (reduz) { muda(); pintarHistorico(false); return; }
  trocandoHist = true;
  const corpo = $('histCorpo'), dia = $('histDia'), folha = $('folhaHistorico');
  const saida = [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dir * 22}px)` }];
  const a = corpo.animate(saida, { duration: 140, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
  dia.animate(saida, { duration: 140, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
  aoTerminar(a, 140, () => {
    const h0 = folha.offsetHeight;
    muda();
    pintarHistorico(false);
    corpo.getAnimations().forEach((x) => x.cancel()); dia.getAnimations().forEach((x) => x.cancel());
    const h1 = folha.offsetHeight;
    if (Math.abs(h1 - h0) > 2) folha.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 340, easing: IOS });
    const entrada = [{ opacity: 0, transform: `translateX(${dir * 22}px)` }, { opacity: 1, transform: 'none' }];
    corpo.animate(entrada, { duration: 300, easing: IOS });
    dia.animate(entrada, { duration: 300, delay: 40, easing: IOS, fill: 'backwards' });
    entradaGrafico();
    trocandoHist = false;
  });
}
// escolher um dia: só move a marcação e troca a lista (sem redesenhar o gráfico)
function escolherDia(k) {
  if (k === histDiaSel) return;
  histDiaSel = k;
  $('histGrafico').querySelectorAll('[data-dia]').forEach((b) => b.classList.toggle('sel', b.dataset.dia === k));
  const sel = $('histGrafico').querySelector('.sel');
  if (sel && !reduz) sel.animate([{ transform: 'scale(0.9)' }, { transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.3, 1.4, 0.5, 1)' });
  const folha = $('folhaHistorico'), h0 = folha.offsetHeight;
  pintarDiaHist(true);
  const h1 = folha.offsetHeight;
  if (!reduz && Math.abs(h1 - h0) > 2) folha.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 300, easing: IOS });
}
function abrirHistorico() {
  if (trocando) return;
  histRef = new Date(); histDiaSel = hoje();
  pintarHistorico(true);
  abrirFolha($('folhaHistorico'), $('fecharHist'));
}
document.querySelectorAll('.seg-hist [data-p]').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.p === histPeriodo) return;
  const dir = b.dataset.p === 'mes' ? 1 : -1;
  trocarHist(() => { histPeriodo = b.dataset.p; histRef = dataDe(histDiaSel); }, dir);
}));
$('histAntes').addEventListener('click', () => trocarHist(() => { histPeriodo === 'semana' ? histRef.setDate(histRef.getDate() - 7) : histRef.setMonth(histRef.getMonth() - 1, 1); }, -1));
$('histDepois').addEventListener('click', () => trocarHist(() => { histPeriodo === 'semana' ? histRef.setDate(histRef.getDate() + 7) : histRef.setMonth(histRef.getMonth() + 1, 1); }, 1));
$('anel').addEventListener('click', abrirHistorico);
$('ajHistorico').addEventListener('click', abrirHistorico);
$('fecharHist').addEventListener('click', () => fecharFolha($('folhaHistorico')));

// ---------- arrastar listas laterais com o mouse (no dedo já rola sozinho) ----------
// arrasta com embalo ao soltar; a roda do mouse rola pro lado; um arrasto não vira toque na bebida
function arrastavel(el) {
  let ativo = false, moveu = false, x0 = 0, s0 = 0, xUlt = 0, tUlt = 0, vel = 0, raf = 0;
  const parar = () => { cancelAnimationFrame(raf); el.classList.remove('arrastando'); el.style.scrollSnapType = ''; };
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    cancelAnimationFrame(raf);
    ativo = true; moveu = false; x0 = xUlt = e.clientX; s0 = el.scrollLeft; tUlt = performance.now(); vel = 0;
  });
  addEventListener('pointermove', (e) => {
    if (!ativo) return;
    const dx = e.clientX - x0;
    if (!moveu && Math.abs(dx) > 5) { moveu = true; el.classList.add('arrastando'); el.style.scrollSnapType = 'none'; }
    if (!moveu) return;
    el.scrollLeft = s0 - dx;
    const agora = performance.now(), dt = Math.max(1, agora - tUlt);
    vel = vel * 0.6 + ((e.clientX - xUlt) / dt) * 0.4;     // px/ms, suavizado
    xUlt = e.clientX; tUlt = agora;
  });
  addEventListener('pointerup', () => {
    if (!ativo) return;
    ativo = false;
    if (!moveu) return;
    if (reduz || performance.now() - tUlt > 80) { parar(); return; }
    let v = -vel * 16;                                       // px por quadro
    const passo = () => {
      el.scrollLeft += v; v *= 0.94;
      if (Math.abs(v) > 0.35) raf = requestAnimationFrame(passo); else parar();
    };
    raf = requestAnimationFrame(passo);
    setTimeout(() => { if (el.classList.contains('arrastando')) parar(); }, 1500);
  });
  el.addEventListener('click', (e) => { if (moveu) { e.stopPropagation(); e.preventDefault(); moveu = false; } }, true);
  el.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 0) return;
    e.preventDefault();
    el.scrollBy({ left: e.deltaY, behavior: reduz ? 'auto' : 'smooth' });
  }, { passive: false });
  el.addEventListener('dragstart', (e) => e.preventDefault());
  const fim = () => el.classList.toggle('no-fim', el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  el.addEventListener('scroll', fim, { passive: true });
  addEventListener('resize', fim);
  setTimeout(fim, 0);
}
arrastavel($('bebidas'));

// ---------- início ----------
montarFileira();
aplicarSkin();
render(false);
loopCamadas = requestAnimationFrame(quadroCamadas);
document.addEventListener('visibilitychange', () => {
  cancelAnimationFrame(loopCamadas);
  if (!document.hidden) { ultimoQ = 0; loopCamadas = requestAnimationFrame(quadroCamadas); }
});

// ganchos de teste (inspeção pelo DOM)
window.__casa = { get registro() { return registro; }, render, abrirAjustes, abrirBebidas, abrirHistorico, abrirSkins, festa, aviso, progresso, sequencias, DESAFIOS, SKINS, get skins() { return estSkins; } };
