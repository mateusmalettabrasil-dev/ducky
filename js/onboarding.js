// Onboarding — 3 telas do walkthrough. Tempos e distâncias medidos no vídeo (08/12/2026):
//  • troca Acompanhe → Lembretes: deslize do iPhone, ~0,35 s
//  • Lembretes: pulo sobe ~70 pt, ~1,3 s visível, some no mato; ciclo ~2,2 s; lado alterna ±30 pt;
//    a notificação troca a cada pulo
//  • troca Lembretes → Meta: onda turquesa sobe e cobre a tela em ~0,3 s
//  • Meta: pato nada da esquerda para a direita a ~49 pt/s, descendo ~55 pt em arco no meio; pausa ~3 s

const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const telas = { t1: $('t1'), t1b: $('t1b'), t2: $('t2'), t3: $('t3') };
let atual = 't1';
let trocando = false;

// ---------- navegação ----------
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ir]');
  if (!b || trocando) return;
  ir(b.dataset.ir);
});

function ir(destino) {
  if (destino === 'fim') {
    localStorage.setItem('patinho.onboardingFeito', '1');
    location.href = 'inicio.html';
    return;
  }
  if (destino === atual) return;
  if (destino === 't3') ondaPara(telas[atual], telas[destino]);
  else deslizar(telas[atual], telas[destino]);
  atual = destino;
  if (destino === 't1b') iniciarGole();
  if (destino === 't2') iniciarLembretes(); else pararLembretes();
  if (destino === 't3') iniciarMeta();
}

// termina a troca quando a animação acaba OU pelo relógio (sem quadros, o 'finish' pode não chegar)
function aoTerminar(anim, ms, fn) {
  let feito = false;
  const uma = () => { if (!feito) { feito = true; fn(); } };
  anim.addEventListener('finish', uma);
  setTimeout(uma, ms + 80);
}

// deslize do iOS: a nova entra pela direita, a antiga recua um pouco e escurece
function deslizar(sai, entra) {
  trocando = true;
  entra.hidden = false;
  if (reduz) { sai.hidden = true; trocando = false; return; }
  const op = { duration: 350, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' };
  sai.animate([{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: 'translateX(-30%)', filter: 'brightness(0.92)' }], op);
  entra.style.boxShadow = '-8px 0 24px rgba(0,0,0,0.08)';
  const a = entra.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], op);
  aoTerminar(a, 350, () => { sai.hidden = true; entra.style.boxShadow = ''; trocando = false; });
}

// onda turquesa que sobe da base e cobre a tela, depois revela a meta
function ondaPara(sai, entra) {
  trocando = true;
  const onda = $('onda');
  if (reduz) { sai.hidden = true; entra.hidden = false; trocando = false; return; }
  onda.style.display = 'block';
  const H = innerHeight + 30;
  const a = onda.animate([{ height: '0px' }, { height: H + 'px' }], { duration: 300, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'forwards' });
  aoTerminar(a, 300, () => {
    sai.hidden = true;
    entra.hidden = false;
    entra.classList.add('entrando');
    onda.style.display = 'none';
    a.cancel();
    setTimeout(() => entra.classList.remove('entrando'), 300);
    trocando = false;
  });
}

// ---------- 1b. Primeiro gole + copo ----------
// Vídeo: ~1 s depois de entrar sobe a folha de unidade; o copinho do pé cresce até virar o copo de tela
// cheia (~0,37 s); ao adicionar, o copo encolhe e "despeja" no pato cinza (~0,3 s) e segue pros Lembretes.
// Nível medido: proporcional ao volume, copo cheio = 350 ml; atalho muda o nível em ~0,35 s freando no fim.
const ML_CHEIO = 350, ML_MIN = 10, META = 2000;
let unidade = localStorage.getItem('patinho.unidade') || 'ml';
let ml = 250;
let yAtual = 0, yAlvo = 0, yDe = 0, tTween = 1, arrastando = false;
let amp = 2.2, fase = 0, loopCopo = 0, ultimoT = 0;

const nivelY = (v) => 269 * (1 - v / ML_CHEIO);
const fmt = (v) => unidade === 'oz' ? (v / 29.5735).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : String(v);

function atualizaTextos() {
  $('valorNum').textContent = fmt(ml);
  $('valorUni').textContent = unidade;
  document.querySelectorAll('#atalhos button').forEach((b) => {
    const v = +b.dataset.ml;
    b.textContent = fmt(v) + (unidade === 'oz' ? ' oz' : 'ml');
    b.classList.toggle('marcado', v === ml);
  });
}

function irPara(v, suave = true) {
  ml = Math.max(ML_MIN, Math.min(ML_CHEIO, Math.round(v / 10) * 10));
  const alvo = nivelY(ml);
  if (suave && !reduz) { yDe = yAtual; yAlvo = alvo; tTween = 0; amp = Math.min(7, amp + 4); }
  else { yAtual = yAlvo = alvo; tTween = 1; }
  atualizaTextos();
}

function onda(y) {
  let d = `M0 ${y + amp * Math.sin(fase)}`;
  for (let x = 8; x <= 176; x += 8) {
    const yy = y + amp * Math.sin(x * 0.045 + fase) + amp * 0.4 * Math.sin(x * 0.11 - fase * 1.3);
    d += ` L${x} ${yy.toFixed(2)}`;
  }
  return d + ' L176 280 L0 280 Z';
}

function quadroCopo(t) {
  const dt = Math.min(0.05, (t - (ultimoT || t)) / 1000);
  ultimoT = t;
  if (tTween < 1) {
    tTween = Math.min(1, tTween + dt / 0.35);
    const e = 1 - Math.pow(1 - tTween, 3);          // freia no fim
    yAtual = yDe + (yAlvo - yDe) * e;
  }
  if (!reduz) fase += dt * 2.4;
  amp += (2.2 - amp) * Math.min(1, dt * 1.6);       // a agitação some devagar
  $('ondaFaixa').setAttribute('d', onda(yAtual - 6));
  $('ondaAgua').setAttribute('d', onda(yAtual + 3));
  $('alca').style.top = yAtual + 'px';
  loopCopo = requestAnimationFrame(quadroCopo);
}

// arrastar o nível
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
  yAtual += (nivelY(ml) - yAtual) * 0.6;           // segue o dedo com um leve atraso
  yAlvo = nivelY(ml); yDe = yAtual; tTween = 0;
  if (ml !== antes) amp = Math.min(6, amp + 0.6);
}
document.querySelectorAll('#atalhos button').forEach((b) => b.addEventListener('click', () => irPara(+b.dataset.ml)));

// folha da unidade
let goleIniciado = false;
function iniciarGole() {
  if (goleIniciado) return;
  goleIniciado = true;
  atualizaTextos();
  depoisGole(reduz ? 0 : 1000, abrirFolha);
}
const depoisGole = (ms, fn) => setTimeout(fn, ms);

function marcarUnidade(u) {
  unidade = u;
  document.querySelectorAll('.opcao-unidade').forEach((b) => {
    const sim = b.dataset.unidade === u;
    b.classList.toggle('marcada', sim);
    b.setAttribute('aria-checked', String(sim));
  });
}
document.querySelectorAll('.opcao-unidade').forEach((b) => b.addEventListener('click', () => marcarUnidade(b.dataset.unidade)));

function abrirFolha() {
  if (atual !== 't1b') return;
  marcarUnidade(unidade);
  const fundo = $('escurece'), folha = $('folhaUnidade');
  fundo.hidden = false; folha.hidden = false;
  if (reduz) return;
  fundo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' });
  folha.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 380, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
}
function fecharFolha() {
  localStorage.setItem('patinho.unidade', unidade);
  atualizaTextos();
  const fundo = $('escurece'), folha = $('folhaUnidade');
  if (reduz) { fundo.hidden = folha.hidden = true; return; }
  fundo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: 'ease-in', fill: 'forwards' });
  const a = folha.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }], { duration: 300, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
  aoTerminar(a, 300, () => { fundo.hidden = folha.hidden = true; a.cancel(); fundo.getAnimations().forEach((x) => x.cancel()); });
}
$('unidadeOk').addEventListener('click', fecharFolha);
$('escurece').addEventListener('click', () => { if (!$('folhaMeta').hidden) fecharMeta(false); else fecharFolha(); });

// copinho do pé -> copo de tela cheia
const extrasCopo = () => [document.querySelector('.copo-info'), $('fecharCopo'), document.querySelector('.tela-copo .rodape')];
function deslocamento(de, para) {   // transform que leva o retângulo "para" até "de"
  const s = de.height / para.height;
  return { dx: (de.left + de.width / 2) - (para.left + para.width / 2), dy: (de.top + de.height / 2) - (para.top + para.height / 2), s };
}
function abrirCopo() {
  if (trocando) return;
  trocando = true;
  const tela = $('tCopo'), copo = $('copo');
  irPara(ml, false);
  tela.hidden = false;
  cancelAnimationFrame(loopCopo); ultimoT = 0; loopCopo = requestAnimationFrame(quadroCopo);
  if (reduz) { trocando = false; return; }
  const { dx, dy, s } = deslocamento($('btnCopo').getBoundingClientRect(), copo.getBoundingClientRect());
  tela.animate([{ backgroundColor: 'rgba(255,255,252,0)' }, { backgroundColor: 'rgba(255,255,252,1)' }], { duration: 300, easing: 'ease-out' });
  const a = copo.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s * 0.75})` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
  extrasCopo().forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 200, easing: 'ease-out', fill: 'backwards' }));
  aoTerminar(a, 380, () => { trocando = false; });
}
function fecharCopo() {
  if (trocando) return;
  trocando = true;
  const tela = $('tCopo'), copo = $('copo');
  const fim = () => { tela.hidden = true; cancelAnimationFrame(loopCopo); trocando = false; };
  if (reduz) { fim(); return; }
  const { dx, dy, s } = deslocamento($('btnCopo').getBoundingClientRect(), copo.getBoundingClientRect());
  extrasCopo().forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }));
  tela.animate([{ backgroundColor: 'rgba(255,255,252,1)' }, { backgroundColor: 'rgba(255,255,252,0)' }], { duration: 300, fill: 'forwards' });
  const a = copo.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${s * 0.75})`, opacity: 0.6 }], { duration: 320, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
  aoTerminar(a, 320, () => { fim(); limpaAnims(); });
}
function limpaAnims() {
  [$('tCopo'), $('copo'), ...extrasCopo()].forEach((el) => el.getAnimations().forEach((x) => x.cancel()));
}
// adicionar: o copo encolhe inclinando sobre o pato cinza, a água entra nele e segue pros Lembretes
function adicionar() {
  if (trocando) return;
  trocando = true;
  localStorage.setItem('patinho.primeiroGole', String(ml));
  const tela = $('tCopo'), copo = $('copo');
  const fracao = Math.max(0.06, Math.min(1, ml / META));
  const enche = () => $('silhuetaAgua').animate([{ height: '0%' }, { height: (fracao * 100) + '%' }], { duration: reduz ? 0 : 520, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' });
  const seguir = () => { tela.hidden = true; cancelAnimationFrame(loopCopo); limpaAnims(); trocando = false; ir('t2'); };
  if (reduz) { enche(); seguir(); return; }
  const sil = $('silhueta').getBoundingClientRect(), cr = copo.getBoundingClientRect();
  const dx = (sil.left + sil.width / 2) - (cr.left + cr.width / 2);
  const dy = (sil.top + sil.height * 0.62) - (cr.top + cr.height / 2);
  extrasCopo().forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }));
  $('alca').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
  tela.animate([{ backgroundColor: 'rgba(255,255,252,1)' }, { backgroundColor: 'rgba(255,255,252,0)' }], { duration: 260, fill: 'forwards' });
  const a = copo.animate([
    { transform: 'none', opacity: 1 },
    { transform: `translate(${dx * 0.7}px, ${dy * 0.7}px) scale(0.55) rotate(8deg)`, opacity: 1, offset: 0.6 },
    { transform: `translate(${dx}px, ${dy}px) scale(0.4) rotate(16deg)`, opacity: 0 },
  ], { duration: 340, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
  depoisGole(220, enche);
  aoTerminar(a, 340, () => { $('alca').getAnimations().forEach((x) => x.cancel()); setTimeout(seguir, 480); });
}
$('btnCopo').addEventListener('click', abrirCopo);
$('fecharCopo').addEventListener('click', fecharCopo);
$('adicionar').addEventListener('click', adicionar);

// ---------- 2. Lembretes: pulo + notificações ----------
// Vídeo, quadro a quadro: sai do mato encolhida e inclinada (0–0,25 s), abre braços e pernas (0,28 s),
// balança aberta soltando folhinhas até ~1,15 s, fecha e some no mato (~1,3 s). A notificação troca só o
// texto, que sobe dentro do mesmo balão (~0,2 s).
const NOTIFS = [
  ['Água reduz o estresse', '14:45'],
  ['Falta só 1 copo. Força!', '20:30'],
  ['Hora de beber água!', '9:15'],
];
let lembretesLigado = false;
let timers = [];
let iNotif = 0;
let lado = 1;
const LENTO = 1.25;               // pedido do Mateus (08/12): pulo um pouco mais devagar
function depois(ms, fn) {        // timer que se apaga da lista quando dispara
  const id = setTimeout(() => { timers = timers.filter((t) => t !== id); fn(); }, ms);
  timers.push(id);
}

function linhaNotif(texto, hora) {
  const l = document.createElement('div');
  l.className = 'notif-linha';
  l.innerHTML = '<b></b><time></time>';
  l.querySelector('b').textContent = texto;
  l.querySelector('time').textContent = hora;
  return l;
}

function notificar(texto, hora) {
  const caixa = $('notificacoes');
  let balao = caixa.querySelector('.notif');
  if (!balao) {
    balao = document.createElement('div');
    balao.className = 'notif';
    balao.innerHTML = '<img src="assets/pato/telas/rosto.png" alt=""><div class="notif-janela"></div>';
    caixa.appendChild(balao);
  }
  const janela = balao.querySelector('.notif-janela');
  const velhas = [...janela.children];
  const nova = linhaNotif(texto, hora);
  janela.appendChild(nova);
  if (!velhas.length || reduz) { velhas.forEach((v) => v.remove()); return; }
  const op = { duration: 220, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' };
  nova.animate([{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], op);
  velhas.forEach((v) => {
    const a = v.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-100%)', opacity: 0 }], { ...op, fill: 'forwards' });
    aoTerminar(a, 220, () => v.remove());
  });
}

function pular() {
  if (!lembretesLigado) return;
  const pato = $('patoPulo');
  const cena = pato.parentElement;
  const altura = cena.clientHeight;
  const pt = cena.clientWidth / 303;          // escala do cartão (303 pt no vídeo)
  const h = pato.offsetHeight;
  const escondido = h * 1.1;                  // abaixo da base do cartão, atrás do mato
  // no alto, o centro do pato fica ~70 pt acima da borda do mato (vídeo)
  const topo = -(altura * 0.26 + 70 * pt) + h / 2;
  // pedido do Mateus (08/12): pular de um lado ao outro do cartão, alternando
  const s = lado;
  const x0 = -s * 68 * pt, x1 = s * 68 * pt;
  const xm = (t) => x0 + (x1 - x0) * t;
  lado = -lado;

  iNotif = (iNotif + 1) % NOTIFS.length;
  notificar(...NOTIFS[iNotif]);

  pato.classList.remove('aberto');
  // Caminho contínuo calculado ponto a ponto (sem emendas de velocidade):
  //  • altura: arco de topo achatado (fica mais tempo lá em cima, como a capivara)
  //  • lado: anda de x0 a x1 acelerando e freando suave
  //  • giro: inclina pra trás subindo e pra frente descendo + balanço que nasce e morre em zero
  //  • estica rápido na subida/descida, amassa no alto
  const N = 48, DUR = 1400 * LENTO;
  const k = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const u = 2 * t - 1;                               // -1 … 1
    const sobe = 1 - Math.pow(Math.abs(u), 2.4);        // 0 no mato, 1 no alto
    const y = escondido + (topo - escondido) * sobe;
    const x = x0 + (x1 - x0) * (0.35 * t + 0.65 * (0.5 - 0.5 * Math.cos(Math.PI * t)));
    const vel = Math.sign(u) * Math.pow(Math.abs(u), 1.4);   // ~velocidade vertical (-1 sobe, 1 desce)
    const env = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.22) / 0.6)));  // balanço só no alto
    const giro = s * 13 * vel + env * 6 * Math.sin(2 * Math.PI * (t - 0.22) * 1.9);
    const estica = Math.abs(vel);
    const asa = env * 0.035 * Math.sin(2 * Math.PI * (t - 0.22) * 4.2);  // "bate" as asas devagar
    const sx = 1 - 0.07 * estica + asa;
    const sy = 1 + 0.09 * estica - asa * 0.5;
    k.push({ transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${giro.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})` });
  }
  pato.animate(k, { duration: DUR, easing: 'linear', fill: 'forwards' });

  // efeitos em volta: mato balança e solta folhas na saída e na chegada,
  // risquinhos de velocidade na subida, brilhos no alto, folhas caindo enquanto voa
  const cx = cena.clientWidth / 2;
  matoBalanca();
  estouro(cx + x0, pt, s);
  depois(230 * LENTO, () => risquinhos(pt, s));           // quando o pato já saiu do mato
  depois(270 * LENTO, () => { pato.classList.add('aberto'); folhas(pt, 5, 0); });
  depois(520 * LENTO, () => brilhos(pt));
  depois(650 * LENTO, () => folhas(pt, 3, 0));
  depois(950 * LENTO, () => folhas(pt, 3, 0));
  depois(1150 * LENTO, () => pato.classList.remove('aberto'));
  depois(1330 * LENTO, () => { matoBalanca(); estouro(cx + x1, pt, -s); });
  depois(2200 * LENTO, pular);
}

// mato dá um "boing" quando o pato sai e quando ele cai
function matoBalanca() {
  const m = document.querySelector('.tela-lembretes .mato');
  m.animate([
    { transform: 'scaleY(1)' }, { transform: 'scaleY(1.09)' }, { transform: 'scaleY(0.97)' }, { transform: 'scaleY(1)' },
  ], { duration: 420, easing: 'ease-out' });
}

// punhado de folhas que voa do mato no ponto x
function estouro(x, pt, s) {
  const box = $('folhas');
  const y = box.clientHeight * 0.76;
  for (let i = 0; i < 8; i++) {
    const f = document.createElement('span');
    f.className = 'folha';
    const fora = i % 2 ? 1 : -1;                       // metade pra cada lado
    f.style.left = (x + fora * (38 + Math.random() * 14) * pt) + 'px';
    f.style.top = y + 'px';
    f.style.background = ['#3fbf5f', '#7fd65a', '#e8e46a'][i % 3];
    box.appendChild(f);
    const sobe = (30 + Math.random() * 40) * pt;
    const lat = fora * (18 + Math.random() * 30) * pt;
    const giro = (Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 200);
    const dur = 750 + Math.random() * 350;
    const a = f.animate([
      { transform: 'translate(0, 0) rotate(0deg) scale(0.6)', opacity: 0 },
      { transform: `translate(${lat * 0.6}px, ${-sobe}px) rotate(${giro * 0.5}deg) scale(1)`, opacity: 1, offset: 0.4 },
      { transform: `translate(${lat}px, ${-sobe * 0.2}px) rotate(${giro}deg) scale(0.9)`, opacity: 0 },
    ], { duration: dur, delay: i * 18, easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)', fill: 'both' });
    aoTerminar(a, dur + i * 18, () => f.remove());
  }
}

// risquinhos brancos atrás do pato na subida
function risquinhos(pt, s) {
  const box = $('folhas');
  const pr = $('patoPulo').getBoundingClientRect();
  const br = box.getBoundingClientRect();
  const cx = (pr.left + pr.right) / 2 - br.left, cy = (pr.top + pr.bottom) / 2 - br.top;
  for (let i = 0; i < 3; i++) {
    const r = document.createElement('span');
    r.className = 'risco';
    r.style.left = (cx - s * (40 + i * 10) * pt) + 'px';
    r.style.top = (cy + (i - 1) * 22 * pt) + 'px';
    r.style.rotate = (s * -55) + 'deg';
    box.appendChild(r);
    const a = r.animate([
      { transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 0.9, offset: 0.35 },
      { transform: `translate(0, ${20 * pt}px) scaleX(0.4)`, opacity: 0 },
    ], { duration: 420, delay: i * 50, easing: 'ease-out', fill: 'both' });
    aoTerminar(a, 420 + i * 50, () => r.remove());
  }
}

// brilhos de 4 pontas que piscam em volta do pato no alto
function brilhos(pt) {
  const box = $('folhas');
  const pr = $('patoPulo').getBoundingClientRect();
  const br = box.getBoundingClientRect();
  const cx = (pr.left + pr.right) / 2 - br.left, cy = (pr.top + pr.bottom) / 2 - br.top;
  const lugares = [[-0.62, -0.42], [0.6, -0.5], [-0.7, 0.18], [0.66, 0.12], [0.05, -0.72]];
  lugares.forEach(([ax, ay], i) => {
    const b = document.createElement('span');
    b.className = 'brilho' + (i % 2 ? ' brilho-amarelo' : '');
    const tam = (15 + Math.random() * 8) * pt;
    b.style.width = b.style.height = tam + 'px';
    b.style.left = (cx + ax * pr.width - tam / 2) + 'px';
    b.style.top = (cy + ay * pr.height - tam / 2) + 'px';
    box.appendChild(b);
    const a = b.animate([
      { transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.15) rotate(45deg)', opacity: 1, offset: 0.4 },
      { transform: 'scale(0) rotate(90deg)', opacity: 0 },
    ], { duration: 560, delay: 60 + i * 90, easing: 'ease-out', fill: 'both' });
    aoTerminar(a, 560 + 60 + i * 90, () => b.remove());
  });
}

// folhinhas que caem de baixo do pato enquanto ele está no alto
function folhas(pt, quantas, atraso) {
  const box = $('folhas');
  const pr = $('patoPulo').getBoundingClientRect();
  const br = box.getBoundingClientRect();
  const cx = (pr.left + pr.right) / 2 - br.left;
  const baseY = pr.bottom - br.top - pr.height * 0.15;
  for (let i = 0; i < quantas; i++) {
    const f = document.createElement('span');
    f.className = 'folha';
    f.style.left = (cx + (Math.random() - 0.5) * pr.width * 0.6) + 'px';
    f.style.top = baseY + 'px';
    f.style.background = Math.random() < 0.5 ? '#3fbf5f' : '#7fd65a';
    box.appendChild(f);
    const cai = (50 + Math.random() * 50) * pt;
    const lateral = (Math.random() - 0.5) * 30 * pt;
    const giro = (Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 180);
    const dur = 900 + Math.random() * 500;
    const a = f.animate([
      { transform: 'translate(0, 0) rotate(0deg)', opacity: 0 },
      { transform: `translate(${lateral * 0.3}px, ${cai * 0.15}px) rotate(${giro * 0.2}deg)`, opacity: 1, offset: 0.12 },
      { transform: `translate(${lateral}px, ${cai}px) rotate(${giro}deg)`, opacity: 0 },
    ], { duration: dur, delay: atraso + i * 50, easing: 'cubic-bezier(0.3, 0, 0.7, 1)', fill: 'both' });
    aoTerminar(a, dur + atraso + i * 50, () => f.remove());
  }
}

function iniciarLembretes() {
  if (lembretesLigado) return;
  lembretesLigado = true;
  iNotif = 0;
  notificar(...NOTIFS[0]);
  if (reduz) {   // sem movimento: pato aberto, parado acima do mato
    const p = $('patoPulo');
    p.style.transform = 'translateY(-45%)';
    p.classList.add('aberto');
    return;
  }
  depois(450, pular);
}
function pararLembretes() {
  lembretesLigado = false;
  timers.forEach(clearTimeout);
  timers = [];
}

// ---------- 3. Meta: cubos de gelo + pato nadando ----------
// posições aproximadas do vídeo (pt na tela de 393 × 852): x, y, lado, balanço (pt), período (s)
const CUBOS = [
  [-28, 150, 92, 0, 0], [318, 120, 78, 0, 0], [-22, 380, 70, 0, 0], [336, 330, 88, 10, 7],
  [-30, 560, 86, 0, 0], [334, 600, 74, 8, 6.4], [300, 760, 64, 0, 0], [-12, 770, 60, 6, 7.6],
];
let metaIniciada = false;

function cubo(lado) {
  const s = lado;
  return `<svg width="${s}" height="${s * 1.1}" viewBox="0 0 100 110" aria-hidden="true">
    <path d="M50 4 L94 28 L50 52 L6 28Z" fill="rgba(170,245,240,0.55)"/>
    <path d="M6 28 L50 52 L50 104 L6 80Z" fill="rgba(120,232,226,0.42)"/>
    <path d="M94 28 L50 52 L50 104 L94 80Z" fill="rgba(90,220,214,0.42)"/>
    <path d="M50 4 L94 28 L50 52 L6 28Z" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/>
  </svg>`;
}

function iniciarMeta() {
  if (metaIniciada) return;
  metaIniciada = true;
  const caixa = $('cubos');
  const escX = innerWidth / 393;
  for (const [x, y, l, amp, per] of CUBOS) {
    const d = document.createElement('div');
    d.className = 'cubo';
    d.innerHTML = cubo(l);
    d.style.left = x * escX + 'px';
    d.style.top = y * (innerHeight / 852) + 'px';
    d.style.rotate = (x < 100 ? -12 : 10) + 'deg';
    caixa.appendChild(d);
    if (!reduz) {
      // pedido do Mateus (08/12): todos os gelos boiando um pouco — sobe/desce, deriva de lado e gira de leve,
      // cada um no seu tempo (os que já se mexiam no vídeo continuam com a amplitude medida)
      const sobe = amp || 4 + Math.random() * 4;
      const lado = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2);
      const base = x < 100 ? -12 : 10;
      const gira = 2.5 + Math.random() * 2;
      d.animate([
        { translate: '0 0', rotate: `${base}deg` },
        { translate: `${lado}px ${-sobe * 0.6}px`, rotate: `${base + gira}deg`, offset: 0.3 },
        { translate: `${-lado * 0.5}px ${-sobe}px`, rotate: `${base - gira * 0.4}deg`, offset: 0.6 },
        { translate: '0 0', rotate: `${base}deg` },
      ], { duration: (per || 5.5 + Math.random() * 2.5) * 1000, iterations: Infinity, easing: 'ease-in-out', delay: -Math.random() * 6000 });
    }
  }
  nadar();
}

function nadar() {
  const pato = $('patoNada');
  const w = pato.offsetWidth || 124;
  const W = innerWidth;
  let yBase = (innerHeight / 852) * 150 - 38;   // centro ~150 pt (vídeo); 38 = meia altura do pato
  const dip = 55 * (innerHeight / 852);
  // nunca encostar no "Meta comum": o ponto mais baixo do arco fica ≥ 10 pt acima do texto
  const metaTopo = document.querySelector('.meta-topo').getBoundingClientRect().top;
  const hPato = pato.offsetHeight || 74;
  const yMax = metaTopo - 10 - hPato - dip;
  yBase = Math.max(8, Math.min(yBase, yMax));
  if (reduz) { pato.style.transform = `translate(${W * 0.55}px, ${yBase + dip * 0.6}px)`; return; }
  const dur = ((W + w + 20) / 49) * 1000;          // ~49 pt/s
  const k = [];
  const n = 24;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = -w - 10 + u * (W + w + 20);
    const y = yBase + dip * Math.sin(Math.PI * u);
    const inclina = -Math.cos(Math.PI * u) * 7;    // acompanha o arco: desce no começo, sobe no fim
    k.push({ transform: `translate(${x}px, ${y}px) rotate(${-inclina}deg)` });
  }
  const a = pato.animate(k, { duration: dur, easing: 'linear', fill: 'both' });
  rastroLigado = true;
  aoTerminar(a, dur, () => { rastroLigado = false; setTimeout(nadar, 3000); });   // pausa ~3 s antes de voltar
}

// gotinhas e bolhas que saem das patas a cada pernada (no vídeo há bolhinhas em volta da capivara)
let rastroLigado = false;
let iPe = 0;
setInterval(() => {
  if (reduz || !rastroLigado || atual !== 't3') return;
  const caixa = $('rastro');
  const cr = caixa.getBoundingClientRect();
  const pe = $(iPe++ % 2 ? 'pe2' : 'pe1').getBoundingClientRect();
  if (pe.right < cr.left || pe.left > cr.right) return;
  const x = pe.left - cr.left + pe.width * 0.25, y = pe.top - cr.top + pe.height * 0.75;
  for (let i = 0; i < 2; i++) {
    const g = document.createElement('span');
    g.className = 'gota-nado';
    g.style.left = x + 'px'; g.style.top = y + 'px';
    caixa.appendChild(g);
    const dx = -(14 + Math.random() * 16), dy = -(6 + Math.random() * 14);
    const a = g.animate([
      { transform: 'translate(0,0) scale(0.6) rotate(-45deg)', opacity: 0.95 },
      { transform: `translate(${dx}px, ${dy}px) scale(1) rotate(-45deg)`, opacity: 0.9, offset: 0.45 },
      { transform: `translate(${dx * 1.5}px, ${dy * 0.2}px) scale(0.5) rotate(-45deg)`, opacity: 0 },
    ], { duration: 520, delay: i * 60, easing: 'ease-out', fill: 'both' });
    aoTerminar(a, 580, () => g.remove());
  }
  if (iPe % 2) {
    const b = document.createElement('span');
    b.className = 'bolha-nado';
    const t = 4 + Math.random() * 5;
    b.style.width = b.style.height = t + 'px';
    b.style.left = (x - 6) + 'px'; b.style.top = (y - 4) + 'px';
    caixa.appendChild(b);
    const a = b.animate([
      { transform: 'translate(0,0)', opacity: 0 },
      { transform: 'translate(-4px,-10px)', opacity: 0.9, offset: 0.2 },
      { transform: `translate(${-10 - Math.random() * 8}px, ${-34 - Math.random() * 20}px)`, opacity: 0 },
    ], { duration: 1300, easing: 'ease-out', fill: 'both' });
    aoTerminar(a, 1300, () => b.remove());
  }
}, 300);

// ---------- 3b. Campos da meta preenchíveis ----------
// Pedido do Mateus (08/12): a meta sai dos próprios campos. Conta (estimativa, não é recomendação médica):
// peso × ml/kg pela idade (≤17: 40 · 18–55: 35 · 56–65: 30 · 66+: 25; tabela muito usada em sites de saúde
// brasileiros, ex. Tua Saúde — não achei diretriz oficial; sem idade usa 35); sem peso, 2.000 ml (mulher/não informado) ou 2.500 ml (homem), referência EFSA;
// atividade média +350 ml, alta +700 ml; calor +500 ml; arredonda de 50 em 50. "Meta personalizada" vale por cima.
const OPCOES = {
  sexo: { titulo: 'Sexo', itens: [['f', 'Feminino'], ['m', 'Masculino'], ['n', 'Prefiro não dizer']] },
  atividade: { titulo: 'Atividade física', itens: [['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']] },
  temperatura: { titulo: 'Clima onde você está', itens: [['frio', 'Frio'], ['ameno', 'Ameno'], ['quente', 'Quente']] },
};
const ROTULO = {
  sexo: (v) => ({ f: 'Feminino', m: 'Masculino', n: 'Prefiro não dizer' }[v]),
  peso: (v) => `${v} kg`,
  idade: (v) => `${v} anos`,
  atividade: (v) => `Atividade ${{ baixa: 'baixa', media: 'média', alta: 'alta' }[v]}`,
  temperatura: (v) => `Clima ${{ frio: 'frio', ameno: 'ameno', quente: 'quente' }[v]}`,
};
const perfil = Object.assign({ sexo: null, peso: null, idade: null, atividade: 'media', temperatura: null, meta: null, mexeu: false },
  JSON.parse(localStorage.getItem('patinho.perfil') || '{}'));
let metaMostrada = 2000;
let campoAberto = null, rascunho = null;

function calcularMeta() {
  if (perfil.meta) return perfil.meta;
  if (!perfil.mexeu) return 2000;
  const idade = perfil.idade;
  const mlPorKg = !idade ? 35 : idade <= 17 ? 40 : idade <= 55 ? 35 : idade <= 65 ? 30 : 25;
  let m = perfil.peso ? perfil.peso * mlPorKg : (perfil.sexo === 'm' ? 2500 : 2000);
  m += { baixa: 0, media: 350, alta: 700 }[perfil.atividade || 'baixa'];
  if (perfil.temperatura === 'quente') m += 500;
  return Math.round(m / 50) * 50;
}
const fmtMeta = (v) => unidade === 'oz'
  ? (v / 29.5735).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' oz'
  : v.toLocaleString('pt-BR') + ' ml';

function mostrarMeta(animar) {
  const alvo = calcularMeta();
  const de = metaMostrada;
  metaMostrada = alvo;
  $('metaRotulo').textContent = perfil.meta ? 'Sua meta personalizada' : (perfil.mexeu ? 'Sua meta' : 'Meta comum');
  const el = $('metaValor');
  if (!animar || reduz || de === alvo) { el.textContent = fmtMeta(alvo); return; }
  const t0 = performance.now(), dur = 600;
  const passo = (agora) => {
    const u = Math.min(1, (agora - t0) / dur), e = 1 - Math.pow(1 - u, 3);
    el.textContent = fmtMeta(Math.round((de + (alvo - de) * e) / 10) * 10);
    if (u < 1) requestAnimationFrame(passo); else el.textContent = fmtMeta(alvo);
  };
  requestAnimationFrame(passo);
  setTimeout(() => { el.textContent = fmtMeta(alvo); }, dur + 120);   // garante o valor final sem quadros
  el.animate([{ scale: 1 }, { scale: 1.08 }, { scale: 1 }], { duration: 420, easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)' });
}

function pintarCampos() {
  document.querySelectorAll('.campo[data-campo]').forEach((b) => {
    const c = b.dataset.campo, v = perfil[c];
    const vazio = { sexo: 'Sexo', peso: 'Peso', idade: 'Idade', atividade: 'Atividade', temperatura: 'Temperatura' }[c];
    b.querySelector('.campo-txt').textContent = v ? ROTULO[c](v) : vazio;
    b.classList.toggle('preenchido', !!v);
    b.setAttribute('aria-label', v ? ROTULO[c](v) : b.textContent.trim());
  });
  const mp = document.querySelector('.meta-personalizada');
  mp.textContent = perfil.meta ? `Meta personalizada: ${fmtMeta(perfil.meta)}` : 'Meta personalizada';
  mp.classList.toggle('preenchido', !!perfil.meta);
}

function seletorNum(valor, min, max, passo, unidadeTxt) {
  return `<div class="seletor-num">
      <button type="button" data-passo="-${passo}" aria-label="Diminuir">−</button>
      <output id="numFolha">${valor}<small>${unidadeTxt}</small></output>
      <button type="button" data-passo="${passo}" aria-label="Aumentar">+</button>
    </div>
    <input class="regua" id="reguaFolha" type="range" min="${min}" max="${max}" step="${passo}" value="${valor}" aria-label="${unidadeTxt}">`;
}

function abrirCampo(c) {
  if (trocando || !$('folhaMeta').hidden) return;
  campoAberto = c;
  const corpo = $('folhaMetaCorpo');
  const btnOk = $('metaOk');
  btnOk.textContent = 'Salvar';
  if (OPCOES[c]) {
    rascunho = perfil[c];
    $('tituloMeta').textContent = OPCOES[c].titulo;
    corpo.innerHTML = `<div class="opcoes-unidade tres" role="radiogroup" aria-label="${OPCOES[c].titulo}">` +
      OPCOES[c].itens.map(([v, t]) => `<button type="button" role="radio" class="opcao-unidade${rascunho === v ? ' marcada' : ''}" aria-checked="${rascunho === v}" data-v="${v}"><b>${t}</b></button>`).join('') + '</div>';
    corpo.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => {
      rascunho = b.dataset.v;
      corpo.querySelectorAll('[data-v]').forEach((o) => { o.classList.toggle('marcada', o === b); o.setAttribute('aria-checked', String(o === b)); });
    }));
  } else {
    const ehPeso = c === 'peso', ehIdade = c === 'idade', ehMeta = c === 'meta';
    const [min, max, passo] = ehPeso ? [30, 200, 1] : ehIdade ? [5, 110, 1] : [500, 5000, 50];
    rascunho = perfil[c] || (ehPeso ? 65 : ehIdade ? 25 : calcularMeta());
    $('tituloMeta').textContent = ehPeso ? 'Seu peso' : ehIdade ? 'Sua idade' : 'Meta personalizada';
    corpo.innerHTML = seletorNum(rascunho, min, max, passo, ehPeso ? 'kg' : ehIdade ? 'anos' : 'ml') +
      (!ehMeta ? '' : `<p class="nota-folha">Vale no lugar do cálculo pelos campos.${perfil.meta ? ' <button type="button" id="usarCalculo" class="link-folha">Voltar ao cálculo</button>' : ''}</p>`);
    const out = $('numFolha'), regua = $('reguaFolha');
    const por = (v) => {
      rascunho = Math.max(min, Math.min(max, Math.round(v / passo) * passo));
      out.firstChild.nodeValue = ehMeta ? rascunho.toLocaleString('pt-BR') : rascunho;
      regua.value = rascunho;
    };
    corpo.querySelectorAll('[data-passo]').forEach((b) => b.addEventListener('click', () => por(rascunho + Number(b.dataset.passo))));
    regua.addEventListener('input', () => por(Number(regua.value)));
    $('usarCalculo')?.addEventListener('click', () => { perfil.meta = null; salvarPerfil(); fecharMeta(false); });
    por(rascunho);
  }
  const fundo = $('escurece'), folha = $('folhaMeta');
  fundo.hidden = false; folha.hidden = false;
  if (reduz) return;
  fundo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' });
  folha.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 380, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
}

function salvarPerfil() {
  localStorage.setItem('patinho.perfil', JSON.stringify(perfil));
  localStorage.setItem('patinho.meta', String(calcularMeta()));
  pintarCampos();
  mostrarMeta(true);
}

function fecharMeta(salvar) {
  if (salvar && campoAberto && rascunho != null) {
    perfil[campoAberto] = rascunho;
    if (campoAberto !== 'meta') perfil.mexeu = true;
    salvarPerfil();
  }
  campoAberto = null;
  const fundo = $('escurece'), folha = $('folhaMeta');
  if (reduz) { fundo.hidden = folha.hidden = true; return; }
  fundo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: 'ease-in', fill: 'forwards' });
  const a = folha.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }], { duration: 300, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
  aoTerminar(a, 300, () => { fundo.hidden = folha.hidden = true; a.cancel(); fundo.getAnimations().forEach((x) => x.cancel()); });
}
$('metaOk').addEventListener('click', () => fecharMeta(true));
document.querySelectorAll('.tela-meta [data-campo]').forEach((b) => b.addEventListener('click', () => abrirCampo(b.dataset.campo)));
pintarCampos();
mostrarMeta(false);

// abrir direto numa tela (teste): onboarding.html#t2 ou #t3
const inicio = location.hash.slice(1);
if (telas[inicio] && inicio !== 't1') {
  telas.t1.hidden = true;
  telas[inicio].hidden = false;
  atual = inicio;
  if (inicio === 't1b') iniciarGole();
  if (inicio === 't2') iniciarLembretes();
  if (inicio === 't3') iniciarMeta();
}

// ganchos de teste (inspeção pelo DOM)
window.__onb = { ir, get atual() { return atual; } };
