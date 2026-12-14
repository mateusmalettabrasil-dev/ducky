// Tela da piscina — pato de óculos na boia, visto de cima.
// Referência: walkthrough do vídeo (Brownie / capivara na boia) e o resumo em
// referencias/referencia-video.md. Regras de cena, ação e água seguem aquele prompt,
// trocando Expo/Reanimated por canvas 2D + DeviceOrientation do navegador.

const CFG = {
  nome: 'Ducky',            // PROVISÓRIO: nome do app pintado no fundo
  // valores medidos no walkthrough (capivara: 30–110 px/s, máx ~130 px/s numa tela de ~378 px)
  tile: 45,                   // lado do azulejo (px CSS)
  aceleracao: 500,            // px/s² por unidade de inclinação (seno do ângulo)
  arrasto: 1.2,               // arrasto da água (1/s): acelera e freia suave
  velMax: 150,                // teto suave de velocidade (px/s)
  zonaMorta: Math.sin(3 * Math.PI / 180), // ignora tremida de ~3°
  nivelSegue: 10,             // s para o "nível" acompanhar a mão
  quique: 0.45,               // restituição na parede
  amassoMax: 0.05,            // amassa até ~5% na batida forte
  inclinacaoMax: 30 * Math.PI / 180,
  dedoForca: 8,               // mola em direção ao dedo (1/s²)
  dedoMax: 400,
  dedoVelMax: 120,            // dedo não passa do pico do vídeo (~130 px/s)
  amassoMin: 60,              // batida a partir daqui já achata (px/s)
  amassoCheio: 130,           // nessa velocidade achata os ~5% inteiros
};

const SPRITE = {                // medidas do PNG 1080x1080 (06-boia-oculos)
  lado: 1080,
  pivo: { x: 540, y: 553 },     // centro da boia: gira em volta daqui
  caixa: { l: 205, t: 132, r: 874, b: 888 },
  raioBoia: 334,
};

const reduzMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

const cv = document.getElementById('piscina');
const ctx = cv.getContext('2d');
const btn = document.getElementById('comecar');

let W = 0, H = 0, DPR = 1;
let gradiente = null;
let tam = 0, esc = 0, raio = 0;     // tamanho do sprite na tela
let limites = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
let sombra = null;                   // silhueta borrada do pato
let nomeTela = null;                 // nome pintado (offscreen)
let luzPadrao = null;               // desenho da luz (2×2 azulejos), repetido na tela
const brilhos = Array.from({ length: 7 }, () => ({ x: Math.random(), y: Math.random(), fase: Math.random() * 6.28, per: 2.5 + Math.random() * 2.5 }));


// estado físico
const p = { x: 0, y: 0 };
const v = { x: 0, y: 0 };
const acSuave = { x: 0, y: 0 };
let ang = 0;
const amasso = { x: 0, vx: 0, y: 0, vy: 0 };
let distOnda = 0;
const ondas = [];
let posicionado = false;

// sensor
let g = null;   // gravidade atual no referencial do aparelho
let g0 = null;  // "nível" (como a mão segurava ao abrir), segue devagar
let sensorAtivo = false;

// dedo
const dedo = { ativo: false, x: 0, y: 0 };

// ---------- util ----------
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const norm = (a) => { const m = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / m, a[1] / m, a[2] / m]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// gira o vetor v pela rotação que leva o unitário a até o unitário b (Rodrigues)
function giraDeAte(a, b, vv) {
  const eixo = cross(a, b);
  const s = Math.hypot(eixo[0], eixo[1], eixo[2]);
  const c = dot(a, b);
  if (s < 1e-6) return c > 0 ? vv.slice() : [vv[0], -vv[1], -vv[2]];
  const k = [eixo[0] / s, eixo[1] / s, eixo[2] / s];
  const kv = cross(k, vv);
  const kd = dot(k, vv) * (1 - c);
  return [vv[0] * c + kv[0] * s + k[0] * kd, vv[1] * c + kv[1] * s + k[1] * kd, vv[2] * c + kv[2] * s + k[2] * kd];
}

// ---------- luz na água (cáusticas) ----------
// Formato copiado do walkthrough (luz isolada dos quadros 186 s e 200 s): o desenho se repete a cada
// 2 × 2 azulejos, alinhado ao rejunte. Na fileira de cima, uma linha forte no meio do azulejo com um
// pico e uma diagonal descendo até o rejunte vertical; na fileira de baixo, linhas fracas quase verticais,
// uma em ")" e outra em "(", ligando o pico à diagonal da fileira de cima. Unidades: azulejos.
const LUZ = [
  { forca: 1,    p: [[0, 0.45], [0.29, 0.32], [0.56, 0.24], [0.98, 0.72], [1.1, 0.74], [1.55, 0.56], [2, 0.45]] },
  { forca: 0.35, p: [[0.03, 0.52], [0.3, 0.4], [0.55, 0.33], [0.95, 0.8], [1.12, 0.82], [1.56, 0.64], [2.03, 0.52]] }, // linha dupla fraca
  { forca: 0.6,  p: [[0.56, 0.24], [0.62, 0.0], [0.78, -0.4], [0.87, -0.8], [0.9, -1.1], [0.98, -1.28]] },   // curva em ")"
  { forca: 0.45, p: [[1.1, 0.74], [1.27, 1.1], [1.37, 1.5], [1.4, 1.9], [1.55, 2.56]] },                    // curva em "("
];

function prepararLuz() {
  const T = CFG.tile, lado = 2 * T;
  const c = document.createElement('canvas');
  c.width = c.height = Math.round(lado * DPR);
  const cc = c.getContext('2d');
  cc.scale(DPR, DPR);
  cc.lineCap = cc.lineJoin = 'round';
  // curva suave pelos pontos (pontos médios como âncoras)
  const traca = (pts, ox, oy) => {
    cc.beginPath();
    cc.moveTo((pts[0][0] + ox) * T, (pts[0][1] + oy) * T);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      cc.quadraticCurveTo((pts[i][0] + ox) * T, (pts[i][1] + oy) * T, (mx + ox) * T, (my + oy) * T);
    }
    const u = pts[pts.length - 1];
    cc.lineTo((u[0] + ox) * T, (u[1] + oy) * T);
  };
  cc.filter = 'blur(0.6px)';                                  // no vídeo a luz é levemente borrada
  for (const [largura, alfa] of [[5, 0.08], [1.8, 0.36]]) {   // brilho macio + linha
    cc.lineWidth = largura;
    for (const l of LUZ) {
      cc.strokeStyle = `rgba(255, 255, 255, ${alfa * l.forca})`;
      for (let ox = -2; ox <= 2; ox += 2) for (let oy = -2; oy <= 2; oy += 2) { traca(l.p, ox, oy); cc.stroke(); }
    }
  }
  luzPadrao = ctx.createPattern(c, 'repeat');
  luzPadrao.setTransform?.(new DOMMatrix().scale(1 / DPR));
}

// ---------- layout ----------
function lerSafeTop() {
  const s = document.createElement('div');
  s.className = 'sonda-safe';
  document.body.appendChild(s);
  const h = s.getBoundingClientRect().height;
  s.remove();
  return h;
}

function layout() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);

  gradiente = ctx.createLinearGradient(0, 0, 0, H);
  gradiente.addColorStop(0, '#5dc5ee');   // cores medidas no vídeo
  gradiente.addColorStop(0.5, '#4fb4e8');
  gradiente.addColorStop(1, '#38a0da');   // mais fundo embaixo

  // cáusticas em 1/3 da resolução (ampliadas = linhas suaves)
  prepararLuz();

  tam = Math.min(W * 0.78, 340);   // boia ≈ 48% da largura, como a capivara no vídeo
  esc = tam / SPRITE.lado;
  raio = SPRITE.raioBoia * esc;

  const ext = {
    l: (SPRITE.pivo.x - SPRITE.caixa.l) * esc,
    r: (SPRITE.caixa.r - SPRITE.pivo.x) * esc,
    t: (SPRITE.pivo.y - SPRITE.caixa.t) * esc,
    b: (SPRITE.caixa.b - SPRITE.pivo.y) * esc,
  };
  const topoBotao = btn.getBoundingClientRect().top || H - 80;
  const safeTop = lerSafeTop();
  limites = {
    minX: 8 + ext.l,
    maxX: W - 8 - ext.r,
    minY: safeTop + 14 + ext.t,
    maxY: topoBotao - 14 - ext.b,
  };
  if (!posicionado) {
    p.x = W / 2;
    p.y = (limites.minY + limites.maxY) / 2;
    posicionado = true;
  }
  p.x = clamp(p.x, limites.minX, limites.maxX);
  p.y = clamp(p.y, limites.minY, limites.maxY);

  prepararSombra();
  prepararNome();
}

function prepararSombra() {
  if (!pato.complete || !pato.naturalWidth) return;
  // reduz em dois passos e amplia: sai borrada de graça
  const a = document.createElement('canvas');
  a.width = a.height = Math.max(32, Math.round(tam / 3));
  const ca = a.getContext('2d');
  ca.drawImage(pato, 0, 0, a.width, a.height);
  ca.globalCompositeOperation = 'source-in';
  ca.fillStyle = '#06305e';
  ca.fillRect(0, 0, a.width, a.height);
  const b = document.createElement('canvas');
  b.width = b.height = Math.max(16, Math.round(tam / 8));
  b.getContext('2d').drawImage(a, 0, 0, b.width, b.height);
  sombra = b;
}

function prepararNome() {
  const px = Math.round(W * 0.2);
  const c = document.createElement('canvas');
  c.width = Math.round(W * DPR);
  c.height = Math.round(px * 1.5 * DPR);
  const cc = c.getContext('2d');
  cc.scale(DPR, DPR);
  cc.font = `900 ${px}px Nunito, system-ui, sans-serif`;
  cc.textAlign = 'center';
  cc.textBaseline = 'middle';
  cc.fillStyle = 'rgba(8, 58, 140, 0.24)';
  cc.fillText(CFG.nome.toLowerCase(), W / 2, px * 0.75);
  nomeTela = { canvas: c, h: px * 1.5 };
}

// ---------- sensor ----------
function aoOrientar(e) {
  if (e.beta == null || e.gamma == null) return;
  const b = e.beta * Math.PI / 180;
  const gm = e.gamma * Math.PI / 180;
  // gravidade no referencial do aparelho (x direita, y para o topo, z para fora da tela)
  g = [Math.sin(gm) * Math.cos(b), -Math.sin(b), -Math.cos(gm) * Math.cos(b)];
  if (!g0) g0 = g.slice();
  sensorAtivo = true;
}

let pediuSensor = false;
async function pedirSensor() {
  if (pediuSensor) return;
  pediuSensor = true;
  const DOE = window.DeviceOrientationEvent;
  if (DOE && typeof DOE.requestPermission === 'function') {
    try {
      const r = await DOE.requestPermission();   // iPhone: exige toque do usuário + HTTPS
      if (r === 'granted') window.addEventListener('deviceorientation', aoOrientar);
    } catch { pediuSensor = false; }
  }
}
// escuta sempre: onde não precisa de permissão já funciona; onde precisa, os eventos só chegam depois do toque
window.addEventListener('deviceorientation', aoOrientar);

// inclinação no plano da tela, relativa ao "nível"
function inclinacao(dt) {
  if (!g || !g0) return { x: 0, y: 0 };
  const k = 1 - Math.exp(-dt / CFG.nivelSegue);
  g0 = norm([g0[0] + (g[0] - g0[0]) * k, g0[1] + (g[1] - g0[1]) * k, g0[2] + (g[2] - g0[2]) * k]);
  const gl = giraDeAte(g0, [0, 0, -1], g);   // como se o nível fosse a mesa
  const tx = gl[0], ty = -gl[1];              // tela: y para baixo
  const m = Math.hypot(tx, ty);
  if (m <= CFG.zonaMorta) return { x: 0, y: 0 };
  let ef = m - CFG.zonaMorta;
  ef *= clamp(ef / CFG.zonaMorta, 0, 1) * 0.5 + 0.5; // entra suave depois da zona morta
  return { x: (tx / m) * ef, y: (ty / m) * ef };
}

// ---------- dedo ----------
function posDedo(e) {
  const r = cv.getBoundingClientRect();
  dedo.x = e.clientX - r.left;
  dedo.y = e.clientY - r.top;
}
cv.addEventListener('pointerdown', (e) => {
  dedo.ativo = true;
  posDedo(e);
  cv.setPointerCapture?.(e.pointerId);
});
cv.addEventListener('pointermove', (e) => { if (dedo.ativo) posDedo(e); });
const soltar = () => { dedo.ativo = false; };
// a permissão só vale quando o dedo solta (no toque, encostar não conta como gesto)
cv.addEventListener('pointerup', () => { soltar(); pedirSensor(); });
cv.addEventListener('pointercancel', soltar);

btn.addEventListener('click', () => {
  pedirSensor();
  respingo(1);
  // deixa o respingo aparecer e segue para o onboarding
  // quem já fez o onboarding vai direto pra tela inicial
  const destino = localStorage.getItem('patinho.onboardingFeito') ? 'inicio.html' : 'onboarding.html';
  setTimeout(() => { location.href = destino; }, 450);
});

// ---------- física ----------
function batida(eixo, impacto) {
  if (impacto < CFG.amassoMin) return;
  const a = clamp(impacto / CFG.amassoCheio, 0, 1) * CFG.amassoMax;
  if (eixo === 'x') { amasso.x = Math.max(amasso.x, a); amasso.vx = 0; }
  else { amasso.y = Math.max(amasso.y, a); amasso.vy = 0; }
  ondas.push(novaOnda(p.x, p.y, clamp(impacto / 400, 0.3, 1)));
}

function passo(dt, t) {
  const inc = inclinacao(dt);
  let ax = inc.x * CFG.aceleracao;
  let ay = inc.y * CFG.aceleracao;

  if (dedo.ativo) {
    // mola até o dedo com amortecimento extra: deriva até lá sem ficar oscilando
    let dx = (dedo.x - p.x) * CFG.dedoForca - v.x * 1.8;
    let dy = (dedo.y - p.y) * CFG.dedoForca - v.y * 1.8;
    const m = Math.hypot(dx, dy);
    if (m > CFG.dedoMax) { dx *= CFG.dedoMax / m; dy *= CFG.dedoMax / m; }
    // perto do teto, para de empurrar no sentido em que já anda
    const vel = Math.hypot(v.x, v.y);
    if (vel > 1 && dx * v.x + dy * v.y > 0) {
      const folga = clamp((CFG.dedoVelMax - vel) / 30, 0, 1);
      dx *= folga; dy *= folga;
    }
    ax += dx; ay += dy;
  }

  // a força também entra suave (nada instantâneo)
  const ks = 1 - Math.exp(-dt / 0.25);
  acSuave.x += (ax - acSuave.x) * ks;
  acSuave.y += (ay - acSuave.y) * ks;

  v.x += acSuave.x * dt;
  v.y += acSuave.y * dt;
  const arr = Math.exp(-CFG.arrasto * dt);
  v.x *= arr; v.y *= arr;
  const rap = Math.hypot(v.x, v.y);
  if (rap > CFG.velMax) {           // água segura: passa do teto devagar, nunca corta seco
    const f = 1 - (1 - CFG.velMax / rap) * (1 - Math.exp(-dt / 0.15));
    v.x *= f; v.y *= f;
  }
  p.x += v.x * dt;
  p.y += v.y * dt;

  // paredes: quica suave e nunca sai da tela
  if (p.x < limites.minX) { p.x = limites.minX; if (v.x < 0) { batida('x', -v.x); v.x = -v.x * CFG.quique; } }
  if (p.x > limites.maxX) { p.x = limites.maxX; if (v.x > 0) { batida('x', v.x); v.x = -v.x * CFG.quique; } }
  if (p.y < limites.minY) { p.y = limites.minY; if (v.y < 0) { batida('y', -v.y); v.y = -v.y * CFG.quique; } }
  if (p.y > limites.maxY) { p.y = limites.maxY; if (v.y > 0) { batida('y', v.y); v.y = -v.y * CFG.quique; } }

  // amasso volta balançando (mola pouco amortecida)
  for (const [k, kv] of [['x', 'vx'], ['y', 'vy']]) {
    const acc = -380 * amasso[k] - 9 * amasso[kv];
    amasso[kv] += acc * dt;
    amasso[k] += amasso[kv] * dt;
  }

  // inclina como barco virando, no máx ~30°, nunca vira de cabeça para baixo
  // no vídeo a capivara inclina pouco (~5–10° na velocidade normal)
  const alvo = clamp(v.x / 300, -1, 1) * CFG.inclinacaoMax;
  ang += (alvo - ang) * (1 - Math.exp(-dt / 0.35));

  // ondas: só com movimento, mais e mais fortes quanto mais rápido, logo atrás
  const vel = Math.hypot(v.x, v.y);
  if (vel > 14) {
    distOnda += vel * dt;
    // poucas ondas, finas e largas, como no vídeo
    const espaco = 60 - 25 * clamp(vel / 150, 0, 1);
    if (distOnda >= espaco) {
      distOnda = 0;
      const ux = v.x / vel, uy = v.y / vel;
      ondas.push(novaOnda(p.x - ux * raio * 0.5, p.y - uy * raio * 0.5, clamp(vel / 150, 0.3, 1)));
    }
  } else {
    distOnda = 0;
  }
  for (let i = ondas.length - 1; i >= 0; i--) {
    ondas[i].idade += dt;
    if (ondas[i].idade >= ondas[i].vida) ondas.splice(i, 1);
  }
  if (ondas.length > 48) ondas.splice(0, ondas.length - 48);
}

function novaOnda(x, y, forca) {
  return {
    x, y, forca,
    r0: raio * 0.9,
    cresce: raio * (0.8 + 0.8 * forca),
    vida: 1.8 + 0.6 * forca,
    idade: 0,
    semente: Math.random() * Math.PI * 2,
  };
}

function respingo(forca) {
  for (let i = 0; i < 3; i++) {
    const o = novaOnda(p.x, p.y, forca);
    o.idade = -i * 0.18;
    o.vida += i * 0.18;
    ondas.push(o);
  }
}

// ---------- desenho ----------
// rejunte quase parado: ondula pouco e devagar (no vídeo mal se mexe)
// no vídeo cada linha entorta de um jeito próprio (~2 px, curvas de 2–3 azulejos)
function ondulaX(y, t, k = 0) { return Math.sin(y * 0.045 + k * 2.3 + t * 0.4) * 1.9 + Math.sin(y * 0.11 - k * 1.7 - t * 0.3) * 0.7; }
function ondulaY(x, t, k = 0) { return Math.sin(x * 0.045 + k * 2.9 - t * 0.35) * 1.9 + Math.sin(x * 0.12 + k * 1.3 + t * 0.25) * 0.7; }

function desenhaFundo(t) {
  ctx.fillStyle = gradiente;
  ctx.fillRect(0, 0, W, H);

  // nome pintado no fundo, sob os azulejos e a luz (fatias deslocadas = visto através da água)
  if (nomeTela) {
    const y0 = H * 0.5 - nomeTela.h / 2;
    const fat = 4;
    const ch = nomeTela.canvas;
    for (let y = 0; y < nomeTela.h; y += fat) {
      const dx = ondulaX(y0 + y, t) * 1.2;
      ctx.drawImage(ch, 0, y * DPR, ch.width, fat * DPR, dx, y0 + y, W, fat);
    }
  }

  // rejunte branco, levemente ondulado
  const T = CFG.tile;
  const offX = ((W / 2) % T);
  const offY = ((H / 2) % T);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let x = offX - T; x <= W + T; x += T) {
    const k = Math.round(x / T);
    for (let y = -10; y <= H + 10; y += 10) {
      const px = x + ondulaX(y, t, k);
      if (y === -10) ctx.moveTo(px, y); else ctx.lineTo(px, y);
    }
  }
  for (let y = offY - T; y <= H + T; y += T) {
    const k = Math.round(y / T);
    for (let x = -10; x <= W + 10; x += 10) {
      const py = y + ondulaY(x, t, k);
      if (x === -10) ctx.moveTo(x, py); else ctx.lineTo(x, py);
    }
  }
  ctx.stroke();
}

function desenhaLuz(t) {
  // rede fina de luz (cáusticas) que muda devagar, como sol batendo na água
  if (!luzPadrao) return;
  const T = CFG.tile;
  const tt =reduzMovimento ? 0 : t;
  // alinhado ao rejunte; deriva devagar e balança em faixas (visto através da água)
  const baseX = (W / 2) % T + Math.sin(tt * 0.24) * 7;
  const baseY = (H / 2) % T + Math.sin(tt * 0.19 + 1) * 5.5;
  const faixa = 4;
  ctx.fillStyle = luzPadrao;
  for (let y = 0; y < H; y += faixa) {
    const dx = baseX + Math.sin(y * 0.035 + tt * 0.7) * 3.5 + Math.sin(y * 0.09 - tt * 0.48) * 1.2;
    const dy = baseY + Math.sin(y * 0.02 - tt * 0.58) * 1.6;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.fillRect(-dx, y - dy, W, faixa);
    ctx.restore();
  }
  desenhaBrilhos(t);
}

function desenhaBrilhos(t) {
  // brilhinhos que piscam na superfície
  for (const s of brilhos) {
    const k = Math.sin(s.fase + t * (Math.PI * 2) / s.per);
    if (k <= 0) { if (k < -0.98) { s.x = Math.random(); s.y = Math.random(); } continue; }
    const a = Math.pow(k, 4) * 0.9;
    const x = s.x * W, y = s.y * H, r = 3.5;
    ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
  }
}

function anelOndulado(x, y, r, sem, idade) {
  ctx.beginPath();
  const n = 48;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const w = 1 + 0.035 * Math.sin(5 * a + sem + idade * 3) + 0.02 * Math.sin(3 * a - sem);
    const px = x + Math.cos(a) * r * w;
    const py = y + Math.sin(a) * r * w;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
}

function desenhaOndas() {
  for (const o of ondas) {
    if (o.idade < 0) continue;
    const u = o.idade / o.vida;
    const e = 1 - Math.pow(1 - u, 3);              // abre rápido, desacelera
    const r = o.r0 + o.cresce * e;
    const a = o.forca * Math.pow(1 - u, 1.4) * (reduzMovimento ? 0.5 : 1);
    // faixa escura bem leve logo por dentro
    anelOndulado(o.x, o.y, Math.max(1, r - 4), o.semente, o.idade);
    ctx.strokeStyle = `rgba(4, 48, 110, ${a * 0.12})`;
    ctx.lineWidth = 4;
    ctx.stroke();
    // borda fina e clara
    anelOndulado(o.x, o.y, r, o.semente, o.idade);
    ctx.strokeStyle = `rgba(255, 255, 255, ${a * 0.55})`;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
}

function transformaPato(t, dx = 0, dy = 0) {
  const bob = reduzMovimento ? 0 : 1;
  const sx = 1 - amasso.x + amasso.y * 0.5;
  const sy = 1 - amasso.y + amasso.x * 0.5;
  const s = 1 + 0.012 * Math.sin(t * 1.7) * bob;
  ctx.translate(p.x + dx, p.y + dy + 1.5 * Math.sin(t * 1.3) * bob);
  ctx.scale(sx * s, sy * s);
  ctx.rotate(ang + (1.2 * Math.PI / 180) * Math.sin(t * 0.9) * bob);
}

function desenhaPato(t) {
  // sombra no fundo da piscina, um pouco para baixo e à direita
  if (sombra) {
    ctx.save();
    transformaPato(t, tam * 0.06, tam * 0.09);
    ctx.globalAlpha = 0.28;
    ctx.drawImage(sombra, -SPRITE.pivo.x * esc, -SPRITE.pivo.y * esc, tam, tam);
    ctx.restore();
  }
}

function desenhaPatoSuperficie(t) {
  // espuma fina onde a boia encosta na água
  ctx.save();
  transformaPato(t);
  anelOndulado(0, 0, raio * 1.03, 1.3, t * 0.6);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 6;
  ctx.stroke();
  anelOndulado(0, 0, raio * 1.02, 2.1, t * 0.8);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.drawImage(pato, -SPRITE.pivo.x * esc, -SPRITE.pivo.y * esc, tam, tam);
  ctx.restore();
}

// ---------- laço ----------
let ultimo = performance.now();
function quadro(agora) {
  const dt = Math.min(0.033, (agora - ultimo) / 1000);
  ultimo = agora;
  const t = agora / 1000;
  passo(dt, t);

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  desenhaFundo(t);      // fundo: cor, nome, azulejos
  desenhaPato(t);       // sombra no fundo
  desenhaLuz(t);        // luz na superfície
  desenhaOndas();       // ondas na superfície
  desenhaPatoSuperficie(t);
  requestAnimationFrame(quadro);
}

// ---------- início ----------
const pato = new Image();
pato.src = 'assets/pato/06-boia-oculos.png';

async function iniciar() {
  try { await pato.decode(); } catch { /* desenha quando carregar */ }
  try { await document.fonts.load('900 80px Nunito'); } catch { /* usa a fonte do sistema */ }
  layout();
  window.addEventListener('resize', layout);
  requestAnimationFrame((a) => { ultimo = a; quadro(a); });
}
iniciar();

// ganchos de teste (inspeção pelo DOM; não afetam o app)
window.__piscina = {
  get estado() {
    return {
      p: { ...p }, v: { ...v }, ang, ondas: ondas.length, sensorAtivo,
      amasso: { x: amasso.x, y: amasso.y }, limites: { ...limites }, raio,
    };
  },
  // simula inclinação a partir da mesa: x>0 = borda direita para baixo, y>0 = topo para longe
  inclinar(grausX, grausY) {
    const ax = grausX * Math.PI / 180, ay = grausY * Math.PI / 180;
    if (!g0) g0 = [0, 0, -1];
    g = norm([Math.sin(ax), Math.sin(ay), -Math.cos(ax) * Math.cos(ay)]);
  },
  soltarSensor() { g = null; g0 = null; },
  // avança a física em passos fixos de 1/60 s (teste sem depender da taxa de quadros)
  avancar(seg) {
    for (let i = 0, n = Math.round(seg * 60); i < n; i++) passo(1 / 60, 0);
    return this.estado;
  },
  dedo(x, y) { if (x == null) { dedo.ativo = false; } else { dedo.ativo = true; dedo.x = x; dedo.y = y; } },
};
