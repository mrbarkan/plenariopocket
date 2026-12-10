/* Jornal do Plenário: o player. Lê jornal/edicao.json (escrito por tools/jornal.py),
   anima o estúdio (estudio.js), mostra a legenda e lê em voz alta com a
   Web Speech API do navegador. Sem servidor, sem custo: tudo roda aqui. */
(() => {
  const $ = id => document.getElementById(id);
  const cv = $('tela'), ctx = cv.getContext('2d');
  const KICK = { abertura: 'Abertura', voto: 'Votação', noticia: 'Imprensa', proposicao: 'Projeto de lei', discurso: 'Tribuna', despesa: 'Gastos', encerramento: 'Encerramento' };
  const fala = window.speechSynthesis;
  const st = { ed: null, i: 0, j: 0, tocando: false, voz: !!fala, falando: false, boca: 0, tSeg: 0, ger: 0, timer: 0, fotos: {} };
  let vozPt = null;

  function escolheVoz() {
    if (!fala) return;
    const vs = fala.getVoices();
    vozPt = vs.find(v => /pt[-_]BR/i.test(v.lang) && /google|luciana|francisca|natural/i.test(v.name)) ||
            vs.find(v => /pt[-_]BR/i.test(v.lang)) || vs.find(v => /^pt/i.test(v.lang)) || null;
  }
  if (fala) { escolheVoz(); fala.onvoiceschanged = escolheVoz; } else { $('voz').disabled = true; $('voz').textContent = '🔇 sem voz'; st.voz = false; }

  const seg = () => st.ed.segmentos[st.i];

  function mostra() {
    const s = seg();
    $('kicker').textContent = KICK[s.tipo] || '';
    $('tit').textContent = s.titulo;
    const f = s.fontes[0];
    $('fonte').textContent = f ? `Fonte: ${f.nome.split(':')[0]}${s.fontes.length > 1 ? ` + ${s.fontes.length - 1}` : ''}` : (s.tipo === 'encerramento' ? 'Fontes na pauta abaixo' : '');
    $('fonte').style.display = $('fonte').textContent ? '' : 'none';
    $('info').textContent = `notícia ${st.i + 1} de ${st.ed.segmentos.length}`;
    document.querySelectorAll('#pauta li').forEach((li, k) => li.classList.toggle('atual', k === st.i));
    st.tSeg = performance.now();
  }

  function legenda() { $('leg').textContent = seg().frases[st.j] ? seg().frases[st.j].fala : ''; }

  function para() {
    st.ger++; clearTimeout(st.timer); st.falando = false;
    if (fala) fala.cancel();
  }

  function frase() {
    const s = seg(), fr = s.frases[st.j], g = ++st.ger;
    legenda();
    let feito = false;
    const fim = () => {
      // onend e a rede de segurança podem chegar os dois: só o primeiro conta
      if (feito || g !== st.ger || !st.tocando) return;
      feito = true; clearTimeout(st.timer);
      st.falando = false;
      if (st.j + 1 < s.frases.length) { st.j++; st.timer = setTimeout(() => g === st.ger && frase(), 220); }
      else if (st.i + 1 < st.ed.segmentos.length) { st.timer = setTimeout(() => { if (g !== st.ger) return; st.i++; st.j = 0; mostra(); frase(); }, 1100); }
      else { st.tocando = false; $('play').textContent = '▶'; $('startinfo').textContent = 'fim da edição'; $('start').querySelector('b').textContent = '▶ Assistir de novo'; $('start').hidden = false; st.i = 0; st.j = 0; }
    };
    st.falando = true;
    if (st.voz && fala) {
      const u = new SpeechSynthesisUtterance(fr.voz);
      u.lang = 'pt-BR'; if (vozPt) u.voice = vozPt; u.rate = 1.04; u.pitch = 1.02;
      u.onboundary = () => { st.boca = 1 + (Math.random() * 2 | 0); };
      u.onend = fim; u.onerror = fim;
      fala.speak(u);
      // rede de segurança: algumas vozes não disparam onend
      st.timer = setTimeout(fim, 4000 + fr.voz.length * 110);
    } else {
      st.timer = setTimeout(fim, 1200 + fr.fala.length * 52);
    }
  }

  function toca() { if (!st.ed) return; $('start').hidden = true; st.tocando = true; $('play').textContent = '⏸'; mostra(); frase(); }
  function pausa() { st.tocando = false; para(); $('play').textContent = '▶'; }
  function vai(i) { para(); st.i = Math.max(0, Math.min(st.ed.segmentos.length - 1, i)); st.j = 0; mostra(); legenda(); if (st.tocando) frase(); }

  $('start').onclick = () => { if (fala) fala.cancel(); toca(); };
  $('play').onclick = () => st.tocando ? pausa() : toca();
  $('ant').onclick = () => vai(st.i - 1);
  $('prox').onclick = () => vai(st.i + 1);
  $('voz').onclick = () => {
    st.voz = !st.voz; $('voz').classList.toggle('on', st.voz); $('voz').setAttribute('aria-pressed', st.voz);
    $('voz').textContent = st.voz ? '🔊 voz' : '🔇 só legenda';
    if (st.tocando) { para(); frase(); }
  };
  document.addEventListener('keydown', e => {
    if (e.target.closest('button,a')) return;
    if (e.key === ' ') { e.preventDefault(); st.tocando ? pausa() : toca(); }
    if (e.key === 'ArrowRight') vai(st.i + 1);
    if (e.key === 'ArrowLeft') vai(st.i - 1);
  });

  function dataBR(s) { const [a, m, d] = s.split('-'); return `${d}/${m}/${a}`; }

  function pauta() {
    const ol = $('pauta'); ol.textContent = '';
    st.ed.segmentos.forEach((s, k) => {
      const li = document.createElement('li');
      const kk = document.createElement('div'); kk.className = 'k'; kk.textContent = KICK[s.tipo] || '';
      const t = document.createElement('div'); t.className = 't'; t.textContent = s.titulo;
      const f = document.createElement('p'); f.className = 'f'; f.textContent = s.fala;
      li.append(kk, t, f);
      if (s.fontes.length) {
        const src = document.createElement('div'); src.className = 'src';
        const link = x => { const a = document.createElement('a'); a.href = x.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '↗ ' + x.nome; a.title = x.titulo || x.nome; return a; };
        s.fontes.slice(0, 4).forEach(x => src.append(link(x)));
        if (s.fontes.length > 4) {
          const d = document.createElement('details'), sm = document.createElement('summary');
          sm.textContent = `mais ${s.fontes.length - 4} fontes`; d.append(sm); s.fontes.slice(4).forEach(x => d.append(link(x))); src.append(d);
        }
        li.append(src);
      }
      li.onclick = e => { if (e.target.closest('a,summary')) return; vai(k); window.scrollTo({ top: 0, behavior: 'smooth' }); };
      ol.append(li);
    });
  }

  function quadro(t) {
    if (st.falando && Math.random() < .18) st.boca = Math.random() < .3 ? 0 : 1 + (Math.random() * 2 | 0);
    const s = st.ed && seg();
    ESTUDIO.desenha(ctx, {
      t, seg: s, edicao: st.ed ? dataBR(st.ed.edicao) : '', tSeg: t - st.tSeg,
      falando: st.falando && st.tocando, boca: st.boca, tocando: st.tocando,
      i: st.i, n: st.ed ? st.ed.segmentos.length : 0,
      fotos: s ? s.deps.map(id => st.fotos[id]) : [], olhaTela: s && s.tipo !== 'abertura' && s.tipo !== 'encerramento' && st.j === 0
    });
    requestAnimationFrame(quadro);
  }

  fetch('jornal/edicao.json', { cache: 'no-cache' }).then(r => r.json()).then(ed => {
    st.ed = ed;
    for (const [id, d] of Object.entries(ed.deps)) if (d.foto) { const im = new Image(); im.src = 'data:image/png;base64,' + d.foto.replace(/^data:image\/png;base64,/, ''); st.fotos[id] = im; }
    $('ed').textContent = `edição de ${dataBR(ed.edicao)} · âncora ${ed.ancora}`;
    $('janela').textContent = `${dataBR(ed.janela.de)} a ${dataBR(ed.janela.ate)}`;
    pauta();
    const h = parseInt(location.hash.slice(1), 10); // #3 abre direto na notícia 3 (prévia e links)
    if (h > 0 && h <= ed.segmentos.length) { st.i = h - 1; $('start').hidden = true; }
    mostra(); legenda();
  }).catch(() => { $('ed').textContent = 'não deu para carregar a edição'; });
  requestAnimationFrame(quadro);
})();
