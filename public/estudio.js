/* Jornal do Plenário: estúdio e âncora em pixel art, desenhados em código.
   Nada aqui é imagem pronta: cada pixel sai destas funções, a 320x180,
   e o CSS amplia sem suavizar (image-rendering: pixelated).
   ESTUDIO.desenha(ctx, estado) desenha um quadro; o player chama a cada frame. */
const ESTUDIO = (() => {
  const W = 320, H = 180;
  let c; // contexto atual
  const R = (x, y, w, h, cor) => { c.fillStyle = cor; c.fillRect(x | 0, y | 0, w | 0, h | 0); };

  /* fonte de pixel 3x5, maiúsculas e números (acentos caem para a letra base) */
  const G = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
    F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
    K: '101101110101101', L: '100100100100111', M: '10001|11011|10101|10001|10001', N: '1001|1101|1011|1001|1001', O: '010101101101010',
    P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '10001|10001|10101|11011|10001', X: '101101010101101', Y: '101101010010010',
    Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
    4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
    9: '111101111001110', '/': '001001010100100', '$': '011110010011110', '.': '000000000000010', ',': '000000000010100',
    ':': '000010000010000', '-': '000000111000000', '%': '101001010100101', '(': '010100100100010', ')': '010001001001010', ' ': '000000000000000'
  };
  const base = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  function texto(s, x, y, cor, esc = 1) {
    s = base(s);
    for (const ch of s) {
      const g = linhas(ch);
      g.forEach((ln, j) => { for (let i = 0; i < ln.length; i++) if (ln[i] === '1') R(x + i * esc, y + j * esc, esc, esc, cor); });
      x += (g[0].length + 1) * esc;
    }
    return x;
  }
  // glifos de 3 colunas vêm em 15 caracteres; os largos (M, N, W) vêm em linhas separadas por |
  const linhas = ch => { const g = G[ch] || G[' ']; return g.includes('|') ? g.split('|') : [0, 3, 6, 9, 12].map(i => g.slice(i, i + 3)); };
  const largura = (s, esc = 1) => [...base(s)].reduce((a, ch) => a + (linhas(ch)[0].length + 1) * esc, 0) - esc;

  /* ---------- cenário ---------- */
  function parede(t) {
    for (let y = 0; y < 132; y++) { const k = y / 132; R(0, y, W, 1, `rgb(${15 + 10 * k | 0},${31 + 22 * k | 0},${39 + 24 * k | 0})`); }
    // painéis verticais de madeira escura nas pontas
    for (const x0 of [0, 300]) { R(x0, 0, 20, 132, '#3b2412'); for (let x = x0 + 2; x < x0 + 20; x += 5) R(x, 0, 2, 132, '#5c3a1e'); }
    // janela com Brasília à noite
    const jx = 176, jy = 10, jw = 118, jh = 58;
    R(jx - 3, jy - 3, jw + 6, jh + 6, '#0a151a');
    for (let y = 0; y < jh; y++) { const k = y / jh; R(jx, jy + y, jw, 1, `rgb(${18 + 30 * k | 0},${28 + 30 * k | 0},${60 + 40 * k | 0})`); }
    for (let i = 0; i < 26; i++) { const sx = jx + (i * 37) % jw, sy = jy + (i * 23) % 30; if (((t / 700 + i) | 0) % 7) R(sx, sy, 1, 1, '#f4efe2'); }
    // espelho d'água e gramado
    R(jx, jy + jh - 10, jw, 10, '#13303a'); R(jx, jy + jh - 4, jw, 4, '#1d4a2e');
    // Congresso: as duas torres, a cúpula e a bacia
    const cx = jx + 60, chao = jy + jh - 10;
    R(cx - 34, chao - 6, 68, 6, '#cfd8dc'); R(cx - 34, chao - 6, 68, 1, '#eef3f4');
    R(cx - 5, chao - 34, 4, 28, '#b8c4c8'); R(cx + 1, chao - 34, 4, 28, '#b8c4c8'); R(cx - 5, chao - 20, 10, 2, '#b8c4c8');
    for (let y = chao - 33; y < chao - 6; y += 3) { R(cx - 4, y, 2, 1, '#ffcc4d'); R(cx + 2, y + 1, 2, 1, '#ffcc4d'); }
    for (let i = 0; i < 9; i++) R(cx - 28 + i, chao - 7 - Math.round(Math.sqrt(Math.max(0, 20 - (i - 4) ** 2))), 1, Math.round(Math.sqrt(Math.max(0, 20 - (i - 4) ** 2))) + 1, '#dfe6e8'); // cúpula
    for (let i = 0; i < 14; i++) { const h = Math.round(4 - Math.sqrt(Math.max(0, 16 - ((i - 6.5) * .62) ** 2))); R(cx + 13 + i, chao - 11 + h, 1, 5 - h, '#dfe6e8'); } // bacia
    // reflexo na água
    R(cx - 5, chao + 1, 10, 1, '#5f7880'); R(cx - 3, chao + 3, 6, 1, '#3d5a64');
    // caixilho
    R(jx + jw / 2 - 1, jy, 2, jh, '#0a151a');
    // logotipo na parede, à esquerda
    luzes(t);
  }
  function luzes(t) {
    // fileira de lâmpadas de estúdio no alto
    for (let x = 26; x < 170; x += 12) { R(x, 4, 6, 2, '#2b2b2b'); R(x + 1, 6, 4, 1, (((t / 400 + x) | 0) % 9) ? '#f3d98a' : '#c9a85a'); }
  }

  /* ---------- telão à esquerda ---------- */
  const TELA = { x: 26, y: 16, w: 136, h: 86 };
  function moldura() {
    const { x, y, w, h } = TELA;
    R(x - 4, y - 4, w + 8, h + 8, '#2b2b2b'); R(x - 3, y - 3, w + 6, h + 6, '#444');
    R(x, y, w, h, '#050a0c');
    R(x + w / 2 - 10, y + h + 4, 20, 3, '#2b2b2b'); // suporte
  }
  function scan(t) { // linhas de varredura do telão
    const { x, y, w, h } = TELA;
    c.globalAlpha = .12; for (let j = y; j < y + h; j += 2) R(x, j, w, 1, '#000'); c.globalAlpha = 1;
    const ly = y + ((t / 30) | 0) % h; c.globalAlpha = .06; R(x, ly, w, 2, '#fff'); c.globalAlpha = 1;
  }
  function selo(x, y) { // brasão estilizado, o mesmo da cena do plenário
    R(x, y, 18, 18, '#2d6e3a'); R(x + 2, y + 2, 14, 14, '#d9b23a'); R(x + 5, y + 5, 8, 8, '#2a4fa3');
    [[6, 6], [9, 7], [11, 9], [7, 10], [10, 11]].forEach(([a, b]) => R(x + a, y + b, 1, 1, '#fff'));
  }
  function icone(tipo, x, y) {
    if (tipo === 'noticia') { // jornal dobrado
      R(x, y, 26, 20, '#f4efe2'); R(x + 2, y + 2, 22, 4, '#17323d'); for (let j = 8; j < 18; j += 2) { R(x + 2, y + j, 10, 1, '#7a7a7a'); R(x + 14, y + j, 10, 1, '#7a7a7a'); }
    } else if (tipo === 'proposicao') { // folha com dobra e carimbo
      R(x + 2, y, 20, 26, '#f4efe2'); R(x + 16, y, 6, 6, '#a9c1c7'); for (let j = 8; j < 22; j += 3) R(x + 5, y + j, 13, 1, '#7a7a7a'); R(x + 12, y + 18, 8, 6, '#ff6b6b'); R(x + 13, y + 19, 6, 4, '#f4efe2'); R(x + 14, y + 20, 4, 2, '#ff6b6b');
    } else if (tipo === 'discurso') { // tribuna com microfone
      R(x + 4, y + 12, 18, 14, '#a06a38'); R(x + 4, y + 12, 18, 2, '#c58a4c'); R(x + 12, y + 2, 2, 10, '#222'); R(x + 10, y, 6, 4, '#555');
    } else if (tipo === 'despesa') { // nota fiscal + moeda
      R(x + 2, y, 16, 24, '#f4efe2'); for (let j = 4; j < 20; j += 3) R(x + 4, y + j, 12, 1, '#7a7a7a'); for (let i = 0; i < 16; i += 2) R(x + 2 + i, y + 24, 1, 1, '#f4efe2');
      R(x + 14, y + 12, 12, 12, '#ffcc4d'); R(x + 15, y + 13, 10, 10, '#d9b23a'); texto('$', x + 18, y + 16, '#5c3a1e');
    }
  }
  function retratos(fotos, x, y, max) {
    let n = 0;
    for (const im of fotos) { if (!im || !im.complete || !im.naturalWidth) continue; if (n >= max) break;
      const w = 30, h = 38; R(x - 1, y - 1, w + 2, h + 2, '#a9c1c7'); c.imageSmoothingEnabled = false; c.drawImage(im, x, y, w, h); x += w + 5; n++; }
    return n;
  }
  function conteudo(e, t) {
    const { x, y, w, h } = TELA, s = e.seg || {};
    R(x, y, w, 11, '#17323d'); // faixa do alto do telão
    const tag = { abertura: 'EDICAO', voto: 'VOTACAO', noticia: 'IMPRENSA', proposicao: 'PROJETO DE LEI', discurso: 'TRIBUNA', despesa: 'GASTOS', encerramento: 'FONTES' }[s.tipo] || '';
    texto(tag, x + 4, y + 3, '#ffcc4d');
    if (e.edicao) texto(e.edicao, x + w - largura(e.edicao) - 4, y + 3, '#a9c1c7');
    const cy = y + 16;
    if (s.tipo === 'abertura' || s.tipo === 'encerramento' || !s.tipo) {
      selo(x + w / 2 - 9, cy + 4);
      texto('JORNAL DO', x + (w - largura('JORNAL DO', 2)) / 2, cy + 28, '#f4efe2', 2);
      texto('PLENARIO', x + (w - largura('PLENARIO', 2)) / 2, cy + 42, '#ffcc4d', 2);
      if (s.tipo === 'encerramento') texto('CONFIRA AS FONTES', x + (w - largura('CONFIRA AS FONTES')) / 2, cy + 59, '#a9c1c7');
      else texto('BANCADA DE SAO PAULO', x + (w - largura('BANCADA DE SAO PAULO')) / 2, cy + 59, '#a9c1c7');
    } else if (s.tipo === 'voto' && s.placar) {
      const sig = (s.titulo || '').split(' (')[0];
      texto(sig, x + 6, cy, '#f4efe2', 2);
      texto('BANCADA DE SP', x + 6, cy + 14, '#a9c1c7');
      const tot = s.placar.sim + s.placar.nao + s.placar.outros, bw = w - 44;
      const k = Math.min(1, (e.tSeg || 0) / 1500); // barras crescem ao entrar
      [['SIM', s.placar.sim, '#5fd38d'], ['NAO', s.placar.nao, '#ff6b6b'], ['OUTROS', s.placar.outros, '#a9c1c7']].forEach(([l, v, cor], i) => {
        const by = cy + 24 + i * 15; texto(l, x + 6, by + 2, cor);
        R(x + 34, by, bw - 4, 9, '#0f1f27'); R(x + 34, by, Math.max(1, (bw - 4) * v / tot * k), 9, cor);
        texto(String(v), x + 36 + Math.max(1, (bw - 4) * v / tot * k) + 2 > x + w - 14 ? x + 36 : x + 36 + Math.max(1, (bw - 4) * v / tot * k) + 2, by + 2, i === 0 && v / tot > .8 ? '#0f1f27' : '#f4efe2');
      });
    } else {
      const n = retratos(e.fotos || [], x + 6, cy + 4, s.tipo === 'discurso' ? 3 : 2);
      if (n) { icone(s.tipo, x + w - 34, cy + 2); } else icone(s.tipo, x + w / 2 - 13, cy + 6);
      // rótulo curto: sigla do projeto, ou o veículo
      const rot = s.tipo === 'proposicao' ? s.titulo : s.tipo === 'noticia' ? ((s.fontes && s.fontes[0] && s.fontes[0].nome) || '').split(' (')[0] : s.tipo === 'despesa' ? 'COTA DE NOVEMBRO' : s.tipo === 'discurso' ? 'QUEM MAIS FALOU' : '';
      const r = base(rot).slice(0, 32), esc = largura(r, 2) <= w - 12 ? 2 : 1;
      texto(r, x + 6, y + h - (esc === 2 ? 16 : 11), '#f4efe2', esc);
    }
    scan(t);
  }

  /* ---------- bancada ---------- */
  function bancada() {
    const y0 = 136;
    R(0, y0 - 4, W, 4, '#c58a4c'); R(0, y0 - 1, W, 1, '#5a381c');
    R(0, y0, W, H - y0, '#8f5d30');
    for (let x = 8; x < W; x += 24) { R(x, y0, 1, H - y0, '#74492a'); R(x + 1, y0, 1, H - y0, '#a06a38'); }
    R(0, y0 + 3, W, 2, '#ffcc4d'); R(0, y0 + 5, W, 1, '#7a5a1e');
    // papéis e caneca
    R(150, y0 - 7, 22, 3, '#f4efe2'); R(152, y0 - 9, 18, 2, '#e3dccb');
    R(286, y0 - 13, 8, 9, '#ff6b6b'); R(294, y0 - 11, 2, 4, '#ff6b6b'); R(287, y0 - 12, 6, 1, '#3b2412');
  }

  /* ---------- âncora: Rita Pauta ---------- */
  const PELE = '#c98d6a', PELE2 = '#a87256', CABELO = '#2a1b14', CABELO2 = '#40291d', BLAZER = '#7a2633', BLAZER2 = '#5e1c27';
  // perfil do cabelo: para cada linha (a partir do topo da cabeça), meia-largura
  const CAB = [7, 10, 12, 13, 14, 14, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 14, 14, 13, 12, 11];
  function ancora(e, t) {
    const fala = e.falando, ax = 228, bob = fala ? Math.round(Math.sin(t / 260)) : 0, ay = 40 + bob;
    // cadeira
    R(ax - 26, ay + 30, 52, 70, '#1f1f1f'); R(ax - 24, ay + 32, 48, 66, '#2b2b2b');
    // tronco e ombros
    R(ax - 26, ay + 50, 52, 50, BLAZER); R(ax - 24, ay + 46, 48, 6, BLAZER);
    R(ax - 26, ay + 50, 5, 50, BLAZER2); R(ax + 21, ay + 50, 5, 50, BLAZER2);
    R(ax - 7, ay + 44, 14, 22, '#f4efe2'); R(ax - 1, ay + 46, 2, 20, '#d8d0bd');
    for (let i = 0; i < 10; i++) { R(ax - 9 - (i >> 2), ay + 46 + i * 2, 3, 2, BLAZER2); R(ax + 6 + (i >> 2), ay + 46 + i * 2, 3, 2, BLAZER2); }
    R(ax + 12, ay + 56, 3, 3, '#ffcc4d'); R(ax - 11, ay + 54, 2, 2, '#111'); // broche e microfone de lapela
    // pescoço
    R(ax - 4, ay + 36, 8, 10, PELE2); R(ax - 4, ay + 36, 8, 2, '#93604a');
    // cabelo: volume atrás da cabeça, até a altura do queixo
    CAB.forEach((hw, j) => R(ax - hw, ay - 4 + j, hw * 2, 1, CABELO));
    R(ax - 15, ay + 26, 6, 8, CABELO); R(ax + 9, ay + 26, 6, 8, CABELO);
    // rosto (oval)
    const ROSTO = [8, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 9, 9, 8, 7, 6, 5, 4];
    ROSTO.forEach((hw, j) => R(ax - hw, ay + 6 + j, hw * 2, 1, j > 22 ? PELE2 : PELE));
    R(ax - 10, ay + 26, 20, 1, PELE2);
    // franja repartida de lado, com brilho
    R(ax - 12, ay + 2, 24, 5, CABELO); R(ax - 12, ay + 7, 8, 3, CABELO); R(ax - 12, ay + 10, 3, 6, CABELO); R(ax + 3, ay + 7, 9, 2, CABELO); R(ax + 9, ay + 9, 3, 6, CABELO);
    R(ax - 7, ay - 1, 9, 1, CABELO2); R(ax - 9, ay + 1, 5, 1, CABELO2); R(ax + 4, ay + 3, 6, 1, CABELO2);
    // orelhas e brincos
    R(ax - 12, ay + 16, 2, 5, PELE2); R(ax + 10, ay + 16, 2, 5, PELE2);
    R(ax - 12, ay + 21, 2, 2, '#ffcc4d'); R(ax + 10, ay + 21, 2, 2, '#ffcc4d');
    // sobrancelhas e olhos (piscam; olham para o telão ao abrir a notícia)
    const pisca = (t % 4200) < 130, olhar = e.olhaTela ? -1 : 0;
    for (const ox of [-8, 3]) {
      R(ax + ox, ay + 12, 5, 1, CABELO2);
      if (pisca) R(ax + ox, ay + 16, 5, 1, '#3b2412');
      else { R(ax + ox, ay + 15, 5, 3, '#f4efe2'); R(ax + ox + 2 + olhar, ay + 15, 2, 3, '#2a1b14'); R(ax + ox + 2 + olhar, ay + 15, 1, 1, '#6b4a3a'); }
    }
    // óculos de aro dourado
    for (const ox of [-9, 2]) { R(ax + ox, ay + 14, 7, 1, '#d9b23a'); R(ax + ox, ay + 18, 7, 1, '#d9b23a'); R(ax + ox, ay + 14, 1, 5, '#d9b23a'); R(ax + ox + 6, ay + 14, 1, 5, '#d9b23a'); }
    R(ax - 2, ay + 15, 4, 1, '#d9b23a');
    // nariz e bochechas
    R(ax, ay + 19, 1, 4, PELE2); R(ax - 1, ay + 22, 3, 1, PELE2);
    c.globalAlpha = .3; R(ax - 9, ay + 21, 4, 2, '#e0685a'); R(ax + 5, ay + 21, 4, 2, '#e0685a'); c.globalAlpha = 1;
    // boca: 0 fechada, 1 meio aberta, 2 aberta
    const b = fala ? e.boca : 0;
    if (b === 0) { R(ax - 3, ay + 26, 6, 1, '#8a3b3b'); R(ax - 2, ay + 27, 4, 1, '#b86a5e'); }
    else if (b === 1) { R(ax - 3, ay + 25, 6, 3, '#5a1f24'); R(ax - 3, ay + 25, 6, 1, '#8a3b3b'); R(ax - 2, ay + 28, 4, 1, '#b86a5e'); }
    else { R(ax - 3, ay + 24, 6, 5, '#5a1f24'); R(ax - 2, ay + 24, 4, 1, '#f4efe2'); R(ax - 2, ay + 28, 4, 1, '#c25a5a'); }
    // braços apoiados na bancada, com folhas na mão
    const folha = fala ? Math.round(Math.sin(t / 500)) : 0;
    R(ax - 34, ay + 80, 20, 16, BLAZER); R(ax + 14, ay + 80, 20, 16, BLAZER);
    R(ax - 16, ay + 85 + folha, 32, 9, '#f4efe2'); R(ax - 14, ay + 87 + folha, 24, 1, '#7a7a7a'); R(ax - 14, ay + 89 + folha, 20, 1, '#7a7a7a');
    R(ax - 20, ay + 88, 6, 5, PELE); R(ax + 14, ay + 88, 6, 5, PELE);
  }

  /* ---------- selo do canto e luz "no ar" ---------- */
  function canto(e, t) {
    const no = e.tocando;
    R(W - 76, 74, 70, 12, '#0a151a');
    R(W - 72, 77, 6, 6, no ? ((t / 600 | 0) % 2 ? '#ff6b6b' : '#7a2633') : '#444');
    texto(no ? 'NO AR' : 'PAUSA', W - 62, 78, no ? '#f4efe2' : '#a9c1c7');
    if (e.n) texto(`${e.i + 1}/${e.n}`, W - 6 - largura(`${e.i + 1}/${e.n}`), 78, '#ffcc4d');
  }

  function desenha(ctx, e) {
    c = ctx; const t = e.t || 0;
    parede(t); moldura(); conteudo(e, t); canto(e, t); ancora(e, t); bancada();
  }
  return { W, H, desenha, texto, largura };
})();
