// Skins do Patinho (09/12, v2 — encaixe refeito): acessórios nas coordenadas da pose 02 (neutro.png, 297 × 500),
// no traço do pato (contorno preto grosso, cor chapada). Ficam por cima do pato, fora da máscara (não enchem).
// Medidas da cabeça: topo y≈14 (x 128); topete x 134–176, y 4–18; testa x 66–78 e nuca x 184–196 (y 40–60);
// olhos (80,74) e (127,82); bico x 22–110, y 82–130; pescoço x 76–166 em y 160; ponta da asa ≈ (285,300).
// Faixas, alças e gola são RECORTADAS pela própria forma do pato (máscara com a imagem), então terminam
// exatamente na borda da cabeça/pescoço. Chapéus assentam na linha de encaixe e cobrem o topete.
const T = '#1b1b1b';
const C = `stroke="${T}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
const gota = (x, y, s = 1) => `<path d="M${x} ${y - 14 * s} Q${x + 9 * s} ${y - 2 * s} ${x + 9 * s} ${y + 4 * s} A${9 * s} ${9 * s} 0 0 1 ${x - 9 * s} ${y + 4 * s} Q${x - 9 * s} ${y - 2 * s} ${x} ${y - 14 * s}Z" fill="#6cc8ff" stroke="${T}" stroke-width="4" stroke-linejoin="round"/>`;
const estrela = (x, y, r, cor = '#ffd23f') => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    d += `${i ? 'L' : 'M'}${(x + rr * Math.cos(a)).toFixed(1)} ${(y + rr * Math.sin(a)).toFixed(1)}`;
  }
  return `<path d="${d}Z" fill="${cor}" stroke="${T}" stroke-width="4" stroke-linejoin="round"/>`;
};
const brilho = (x, y, r) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="#fff6c2" stroke="${T}" stroke-width="3"/>`;
const bastao = (x1, y1, x2, y2, cor, w = 8) =>
  `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${T}" stroke-width="${w + 7}" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="${cor}" stroke-width="${w}" stroke-linecap="round"/>`;

// máscara com a forma do pato: o que fica dentro dela "abraça" a cabeça/pescoço
const mascara = (u, img) => `<defs><mask id="${u}" maskUnits="userSpaceOnUse" x="0" y="0" width="297" height="500" style="mask-type:alpha"><image href="${img}" width="297" height="500"/></mask></defs>`;
const fora = (u, img) => `<defs><filter id="${u}p"><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/></filter>
  <mask id="${u}f" maskUnits="userSpaceOnUse" x="-80" y="-120" width="460" height="740"><rect x="-80" y="-120" width="460" height="740" fill="#fff"/><image href="${img}" width="297" height="500" filter="url(#${u}p)"/></mask></defs>`;
const atras = (u, conteudo) => `<g mask="url(#${u}f)">${conteudo}</g>`;
const dentro = (u, conteudo) => `<g mask="url(#${u})">${conteudo}</g>`;

// faixa curva que dá a volta: borda de cima e de baixo como quadráticas
const faixa = (y1e, y1m, y1d, y2e, y2m, y2d, cor) =>
  `<path d="M0 ${y1e} Q148 ${y1m} 297 ${y1d} L297 ${y2d} Q148 ${y2m} 0 ${y2e} Z" fill="${cor}"/>
   <path d="M0 ${y1e} Q148 ${y1m} 297 ${y1d}" fill="none" stroke="${T}" stroke-width="6"/>
   <path d="M0 ${y2e} Q148 ${y2m} 297 ${y2d}" fill="none" stroke="${T}" stroke-width="6"/>`;

export const DESENHOS = {
  // faixa de suor na testa (acima dos olhos) + haltere na ponta da asa + gotinhas
  academia: (u, img) => `${mascara(u, img)}
    ${dentro(u, `${faixa(48, 26, 42, 68, 46, 62, '#e63946')}<path d="M0 58 Q148 36 297 52" fill="none" stroke="#fff" stroke-width="5"/>`)}
    ${gota(214, 30)}${gota(226, 62, 0.8)}
    ${bastao(214, 332, 290, 306, '#9aa3ad', 9)}
    <g transform="rotate(-19 218 331)"><rect x="203" y="302" width="26" height="58" rx="7" fill="#2b2d42" ${C}/></g>
    <g transform="rotate(-19 287 307)"><rect x="272" y="278" width="26" height="58" rx="7" fill="#2b2d42" ${C}/></g>`,

  // fone: arco colado no topo; do lado de lá ele passa POR TRÁS da cabeça e a outra concha só espia
  // (máscara "fora do pato"); concha de cá com almofada atrás do olho; baquetas na asa
  baterista: (u, img) => `${fora(u, img)}
    ${atras(u, `<ellipse cx="62" cy="76" rx="14" ry="22" fill="#e63946" ${C}/>
      <path d="M160 0 C128 -8 94 4 76 30 C66 46 62 60 63 70" fill="none" stroke="${T}" stroke-width="18" stroke-linecap="round"/>
      <path d="M160 0 C128 -8 94 4 76 30 C66 46 62 60 63 70" fill="none" stroke="#4a4a55" stroke-width="9" stroke-linecap="round"/>`)}
    <path d="M176 72 C200 46 198 12 160 0" fill="none" stroke="${T}" stroke-width="18" stroke-linecap="round"/>
    <path d="M176 72 C200 46 198 12 160 0" fill="none" stroke="#4a4a55" stroke-width="9" stroke-linecap="round"/>
    <path d="M146 -4 Q160 -8 176 0" fill="none" stroke="#8b8b99" stroke-width="5" stroke-linecap="round"/>
    <rect x="168" y="64" width="16" height="16" rx="4" fill="#8b8b99" ${C}/>
    <ellipse cx="172" cy="100" rx="21" ry="29" fill="#2b2b33" ${C}/>
    <ellipse cx="180" cy="100" rx="16" ry="25" fill="#e63946" ${C}/>
    <ellipse cx="182" cy="100" rx="7" ry="12" fill="#ff8a95"/>
    ${bastao(196, 372, 286, 220, '#e3a865')}<circle cx="286" cy="220" r="8" fill="#f6d7a8" stroke="${T}" stroke-width="5"/>
    ${bastao(220, 380, 296, 262, '#e3a865')}<circle cx="296" cy="262" r="8" fill="#f6d7a8" stroke="${T}" stroke-width="5"/>`,

  // coroa que VESTE a cabeça: o fundo dourado é a própria forma da cabeça acima da linha de encaixe
  // (calculada da imagem, cobre o topete); faixa curva acima dos olhos; pontas na frente; cetro na asa
  coroa: (u, img) => `
    <path d="M68 43 L69 47 L76 51 L185 49 L192 45 L193 40 L188 23 L182 16 L132 7 L122 7 L103 12 L93 17 L71 36 Z" transform="translate(0 -5)" fill="#d9951a" stroke="${T}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M70 40 L64 -14 L92 12 L110 -26 L132 8 L152 -28 L172 8 L192 -16 L196 38 Q132 54 70 40 Z" fill="#ffc83d" ${C}/>
    <path d="M68 38 Q132 52 198 36 L198 50 Q132 68 70 52 Z" fill="#f4a91c" ${C}/>
    <circle cx="64" cy="-17" r="5.5" fill="#fff1b8" stroke="${T}" stroke-width="4"/><circle cx="110" cy="-29" r="5.5" fill="#fff1b8" stroke="${T}" stroke-width="4"/>
    <circle cx="152" cy="-31" r="5.5" fill="#fff1b8" stroke="${T}" stroke-width="4"/><circle cx="192" cy="-19" r="5.5" fill="#fff1b8" stroke="${T}" stroke-width="4"/>
    <circle cx="100" cy="51" r="5.5" fill="#e63946" stroke="${T}" stroke-width="3"/><circle cx="133" cy="57" r="7" fill="#3a86ff" stroke="${T}" stroke-width="3"/><circle cx="166" cy="51" r="5.5" fill="#2ec27e" stroke="${T}" stroke-width="3"/>
    ${bastao(222, 382, 282, 266, '#f2c14e', 9)}
    <circle cx="222" cy="383" r="7" fill="#f2c14e" stroke="${T}" stroke-width="4"/>
    <path d="M276 262 L296 248" stroke="${T}" stroke-width="12" stroke-linecap="round"/><path d="M276 262 L296 248" stroke="#f4a91c" stroke-width="6" stroke-linecap="round"/>
    <circle cx="290" cy="242" r="14" fill="#e63946" stroke="${T}" stroke-width="5"/>
    <path d="M296 222 L296 238 M289 230 L303 230" stroke="${T}" stroke-width="8" stroke-linecap="round"/><path d="M296 222 L296 238 M289 230 L303 230" stroke="#ffc83d" stroke-width="4" stroke-linecap="round"/>
    <circle cx="286" cy="238" r="4" fill="#fff" opacity="0.8"/>`,

  // capacete-bolha que cabe a cabeça inteira (bico incluso) + gola no pescoço + antena
  astronauta: (u, img) => `
    <path d="M186 -14 L204 -52" stroke="${T}" stroke-width="5" stroke-linecap="round"/><circle cx="206" cy="-57" r="9" fill="#ff4d4d" stroke="${T}" stroke-width="4"/>
    <circle cx="124" cy="80" r="114" fill="#bfeaff" fill-opacity="0.25" stroke="${T}" stroke-width="7"/>
    <path d="M44 30 Q72 -12 126 -18" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="0.9"/>
    <circle cx="32" cy="64" r="5.5" fill="#fff" opacity="0.9"/>
    <ellipse cx="118" cy="190" rx="92" ry="20" fill="#eef1f4" ${C}/>
    <ellipse cx="118" cy="190" rx="76" ry="11" fill="none" stroke="#ff8c1a" stroke-width="5"/>
    <circle cx="58" cy="191" r="4" fill="${T}"/><circle cx="178" cy="191" r="4" fill="${T}"/>`,

  // tricórnio assentado na cabeça (aba na linha de encaixe) + tapa-olho com alça recortada pela cabeça
  pirata: (u, img) => `${mascara(u, img)}
    ${dentro(u, `<path d="M60 72 Q150 30 297 34" fill="none" stroke="${T}" stroke-width="5"/>`)}
    <ellipse cx="80" cy="74" rx="13" ry="14" fill="${T}"/>
    <path d="M86 46 Q94 -36 140 -40 Q186 -36 194 44 Z" fill="#22223b" ${C}/>
    <path d="M46 44 Q92 8 140 24 Q194 6 236 40 Q190 32 140 50 Q94 34 46 44 Z" fill="#2b2d4a" ${C}/>
    <path d="M52 42 Q96 32 140 46 Q188 30 230 38" fill="none" stroke="#f2c14e" stroke-width="5" stroke-linecap="round"/>
    <circle cx="140" cy="-8" r="12" fill="#fff" stroke="${T}" stroke-width="3"/><circle cx="135.5" cy="-10" r="3" fill="${T}"/><circle cx="144.5" cy="-10" r="3" fill="${T}"/>
    <path d="M124 8 L156 18 M156 8 L124 18" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,

  // chapéu de mago (cone largo cobre o topete, aba na linha de encaixe) + varinha na asa
  mago: (u, img) => `
    <path d="M92 44 Q116 -2 138 -46 Q150 -70 182 -64 Q160 -50 164 -24 Q172 12 200 44 Z" fill="#6a4fd6" ${C}/>
    <ellipse cx="144" cy="46" rx="90" ry="18" transform="rotate(-4 144 46)" fill="#5236b8" ${C}/>
    ${estrela(140, 14, 10)}${estrela(162, -24, 7)}
    <path d="M118 -12 a12 12 0 1 0 10 16 a9 9 0 1 1 -10 -16 Z" fill="#ffd23f" stroke="${T}" stroke-width="3"/>
    ${bastao(220, 362, 280, 270, '#6b4226', 8)}${estrela(285, 262, 17)}
    ${brilho(252, 232, 9)}${brilho(296, 304, 7)}${brilho(262, 204, 6)}`,

  // elmo: domo SIMÉTRICO com a largura e a altura do contorno da cabeça (x 60–201, topo −5; cobre o topete),
  // crista no meio; elmo todo 7 unidades acima pra liberar o olho; chifres saem por trás; faixa curva acima dos olhos. Barba nasce colada na borda
  // de baixo do bico (medida: (48,115) (60,125) (72,128) (84,128) (96,124) (108,113)) e desce em 2 tranças
  viking: (u, img) => `
    <g transform="translate(0 -7)">
    <path d="M80 34 Q40 30 30 -24 Q54 6 86 14 Z" fill="#f4ead5" ${C}/>
    <path d="M194 32 Q236 28 248 -24 Q222 6 188 12 Z" fill="#f4ead5" ${C}/>
    <path d="M60 62 C60 10 92 -5 130.5 -5 C169 -5 201 10 201 62 Z" fill="#a7b0ba" ${C}/>
    <path d="M96 42 Q98 10 128 2" fill="none" stroke="#d6dde3" stroke-width="7" stroke-linecap="round"/>
    <path d="M130.5 -5 L130.5 56" stroke="${T}" stroke-width="5"/>
    <path d="M56 50 Q130 64 206 46 L206 60 Q130 80 58 64 Z" fill="#8d6b3f" ${C}/>
    <circle cx="84" cy="59" r="3.5" fill="#f2c14e" stroke="${T}" stroke-width="2"/><circle cx="130" cy="67" r="3.5" fill="#f2c14e" stroke="${T}" stroke-width="2"/><circle cx="178" cy="60" r="3.5" fill="#f2c14e" stroke="${T}" stroke-width="2"/>
    </g>
    ${[60, 92].map((x) => [166, 182, 198].map((y) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="10" fill="#d9662a" stroke="${T}" stroke-width="4"/>`).join('') +
      `<rect x="${x - 8}" y="206" width="16" height="8" rx="3" fill="#f2c14e" stroke="${T}" stroke-width="3"/><path d="M${x - 7} 214 L${x} 228 L${x + 7} 214 Z" fill="#d9662a" stroke="${T}" stroke-width="3" stroke-linejoin="round"/>`).join('')}
    <path d="M44 116 C54 128 66 134 80 134 C94 134 104 128 112 114 L114 128 Q112 150 96 160 Q84 165 76 157 Q66 165 54 158 Q42 148 44 128 Z" fill="#d9662a" ${C}/>
    <path d="M60 140 Q62 148 58 154 M76 142 Q78 150 76 156 M92 140 Q94 148 92 154" fill="none" stroke="#a8461a" stroke-width="3" stroke-linecap="round"/>`,

  // nadador (prêmio do Pato saudável): touca justa e simétrica cobrindo o topete, acima dos olhos; óculos de
  // natação nos DOIS olhos ((80,74) e (127,82)) com ponte; a alça abraça a cabeça (recortada pela forma do pato)
  nadador: (u, img) => `${mascara(u, img)}
    <path d="M62 60 C58 8 94 -2 131 -2 C170 -2 202 10 200 60 Q131 72 62 60 Z" fill="#2f9be8" ${C}/>
    <path d="M86 40 Q90 14 118 6" fill="none" stroke="#8fd0ff" stroke-width="8" stroke-linecap="round"/>
    <path d="M62 58 Q131 70 200 58" fill="none" stroke="#1d6fb0" stroke-width="5"/>
    <path d="M160 20 Q166 30 160 36 Q154 30 160 20 Z" fill="#fff" stroke="${T}" stroke-width="3" stroke-linejoin="round"/>
    ${dentro(u, `<path d="M140 82 Q180 76 230 72" fill="none" stroke="${T}" stroke-width="12" stroke-linecap="round"/><path d="M140 82 Q180 76 230 72" fill="none" stroke="#e63946" stroke-width="6" stroke-linecap="round"/>`)}
    <path d="M93 77 Q103 73 113 80" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="80" cy="74" rx="15" ry="13" fill="#7fd3ee" stroke="${T}" stroke-width="5"/>
    <ellipse cx="127" cy="82" rx="15" ry="13" fill="#7fd3ee" stroke="${T}" stroke-width="5"/>
    <path d="M72 69 Q76 65 82 66 M119 77 Q123 73 129 74" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="80" cy="76" r="3.5" fill="${T}"/><circle cx="127" cy="84" r="3.5" fill="${T}"/>
    ${gota(222, 112, 0.8)}${gota(40, 40, 0.7)}`,
};
