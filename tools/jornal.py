"""Jornal do Plenário: escreve o roteiro de uma edição a partir dos dados do site.

Uso: python3 -I tools/jornal.py [public/app.js] [public/jornal/]

Lê o DATA que já está no app.js (o mesmo retrato que o site mostra) e grava
  public/jornal/edicao-AAAA-MM-DD.json   (a edição do dia)
  public/jornal/edicao.json              (cópia da última, que o player abre)

O roteiro é montado por regras, sem modelo de linguagem, para que cada frase
venha de um dado com fonte. Regras editoriais (ver tools/JORNAL.md):
  1. Uma notícia por acontecimento: notícias de imprensa sobre um fato que já
     tem matéria (a votação, um projeto) viram fontes extras dessa matéria.
  2. Toda matéria tem pelo menos uma fonte https; sem fonte, não vai ao ar.
  3. Nada de citações inventadas: só manchetes, com o veículo dito antes,
     e ementas oficiais, ditas como ementa.
  4. Todo número dito precisa aparecer nos dados daquela matéria
     (verificação automática em checa_numeros; se falhar, o script para).
  5. Tom neutro: sem adjetivos de juízo, sem piada sobre deputados reais.
"""
import json, re, sys, datetime, pathlib, unicodedata

APP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'public/app.js')
OUT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else 'public/jornal')
JANELA_DIAS = 10          # a edição cobre os 10 dias até a data do retrato
MAX_IMPRENSA_SP = 3       # manchetes sobre deputados de SP
MAX_IMPRENSA_GERAL = 2    # manchetes sobre a Câmara em geral
MAX_PROJETOS = 3
TIPOS_PROJETO = ('PL', 'PLP', 'PEC', 'PDL')  # requerimentos e recursos ficam de fora do jornal

MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
         'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
DIAS = ['segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira',
        'sexta-feira', 'sábado', 'domingo']


def carrega(app):
    s = app.read_text()
    i = s.index('const DATA=') + len('const DATA=')
    data, _ = json.JSONDecoder().raw_decode(s[i:])
    return data


def dt(s):
    return datetime.date.fromisoformat(s[:10])


def curta(d):          # 23/11
    return d.strftime('%d/%m')


def falada(d):         # 23 de novembro
    return f'{d.day} de {MESES[d.month - 1]}'


def reais(v):          # R$ 9.000,00
    return 'R$ ' + f'{v:,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.')


def reais_falado(v):
    v = round(v)
    if v >= 1_000_000:
        m = v / 1_000_000
        return (f'{m:.1f}'.replace('.', ',').replace(',0', '') + (' milhão' if m < 2 else ' milhões') + ' de reais')
    if v >= 1000:
        mil, resto = divmod(v, 1000)
        return f'{mil} mil' + (f' e {resto}' if resto and resto < 100 else (f' {resto}' if resto else '')) + ' reais'
    return f'{v} reais'


def lista(nomes, max_n=3):
    if len(nomes) > max_n:
        return ', '.join(nomes[:max_n]) + f' e mais {len(nomes) - max_n}'
    return nomes[0] if len(nomes) == 1 else ', '.join(nomes[:-1]) + ' e ' + nomes[-1]


def sem_acento(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')


def para_voz(t):
    """Texto de legenda -> texto para a voz do navegador."""
    t = re.sub(r'\b([A-Z]{2,4}) (\d+)/(\d{4})\b', lambda m: f'{m.group(1)} {m.group(2)} de {m.group(3)}', t)
    t = re.sub(r' ?\((?:[A-Z][A-Za-z]+(?:-[A-Z]{2})?)\)', '', t)
    t = re.sub(r'\b(\d{1,2})/(\d{2})/(\d{4})\b', lambda m: falada(datetime.date(int(m.group(3)), int(m.group(2)), int(m.group(1)))) + f' de {m.group(3)}', t)
    t = re.sub(r'\b(\d{2})/(\d{2})\b', lambda m: falada(datetime.date(2000, int(m.group(2)), int(m.group(1)))), t)  # (PL), (PSOL-SP): a voz não lê siglas de partido
    t = t.replace('SP', 'São Paulo').replace(' n° ', ' número ').replace(' nº ', ' número ')
    t = re.sub(r'R\$ ([\d.]+),(\d{2})', lambda m: reais_falado(float(m.group(1).replace('.', '') + '.' + m.group(2))), t)
    t = t.replace('…', ', e continua no link.').replace('  ', ' ')
    return t.strip()


NUM = re.compile(r'\d[\d.,]*\d|\d')


def numeros(t):
    return {re.sub(r'[.,]$', '', n) for n in NUM.findall(t)}


FRASE = re.compile(r'(?<=[.!?…:])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])')


def frases(fala):
    """Legenda e voz frase a frase: a voz do navegador corta falas longas, e a legenda acompanha."""
    out, buf = [], ''
    for p in FRASE.split(fala):
        buf = (buf + ' ' + p).strip()
        if len(buf) > 40 or p is FRASE.split(fala)[-1]:
            out.append(dict(fala=buf, voz=para_voz(buf)))
            buf = ''
    if buf:
        out.append(dict(fala=buf, voz=para_voz(buf)))
    return out


def checa_numeros(seg, evidencia):
    """Regra 4: todo número da legenda tem de estar na evidência da matéria."""
    ev = numeros(' '.join(str(e) for e in evidencia))
    falta = numeros(seg['fala']) - ev
    if falta:
        raise SystemExit(f'checagem falhou em "{seg["id"]}": números sem fonte {sorted(falta)}\n{seg["fala"]}')


SOLTAS = {'o', 'a', 'os', 'as', 'de', 'do', 'da', 'dos', 'das', 'e', 'em', 'no', 'na', 'nos', 'nas', 'para', 'com',
          'por', 'pelo', 'pela', 'que', 'quando', 'se', 'ao', 'à', 'um', 'uma', 'sobre', 'entre'}


def ementa_curta(t, n=190):
    """Corta a ementa num ponto limpo, sem deixar parêntese ou aspas abertos."""
    t = (t or '').strip()
    cortou = t.endswith('…') or len(t) > n
    t = t.rstrip('…').strip()
    if cortou:
        t = t[:n].rsplit(' ', 1)[0]  # a última palavra pode estar pela metade
        while t.rsplit(' ', 1)[-1].lower() in SOLTAS:
            t = t.rsplit(' ', 1)[0]
    for a, b in (('(', ')'), ('"', '"')):
        while (t.count(a) > t.count(b)) if a != b else (t.count(a) % 2):
            t = t[:t.rindex(a)].rstrip()
            cortou = True
    t = t.rstrip(',;: ')
    return t + ('…' if cortou else '.')


def main():
    D = carrega(APP)
    deps = {d['id']: d for d in D['deps']}
    nome = lambda i: f"{deps[i]['nome']} ({deps[i]['partido']})"
    hoje = dt(D['meta']['gerado'])
    desde = hoje - datetime.timedelta(days=JANELA_DIAS - 1)
    feed = [f for f in D['feed'] if desde <= dt(f['data']) <= hoje and (f.get('url') or '').startswith('https://')]
    usados = set()     # urls que já viraram matéria ou fonte de matéria
    segs = []

    def add(seg, evidencia):
        seg['frases'] = frases(seg['fala'])
        seg['fontes'] = [f for f in seg['fontes'] if f.get('url', '').startswith('https://')]
        if not seg['fontes']:
            return  # regra 2
        checa_numeros(seg, evidencia)
        segs.append(seg)
        usados.update(f['url'] for f in seg['fontes'])

    # abertura
    segs.append(dict(id='abertura', tipo='abertura', titulo='Jornal do Plenário',
                     fala=f'Boa noite. Este é o Jornal do Plenário, edição de {DIAS[hoje.weekday()]}, {falada(hoje)}. '
                          f'Os fatos da bancada de São Paulo na Câmara dos Deputados, com a fonte de cada notícia na tela.',
                     fontes=[], deps=[]))
    segs[0]['frases'] = frases(segs[0]['fala'])

    # 1. votação da semana, com as notícias do mesmo fato como fontes extras
    v = D.get('vote')
    if v and desde <= dt(v['data']) <= hoje:
        apelido = v['titulo'].split('(')[1].split(')')[0] if '(' in v['titulo'] else v['curto']
        num = v['curto'].split()[1].split('/')[0]
        mesmo = [f for f in feed if f['tipo'] == 'noticia' and f['dep'] is None and
                 (sem_acento(apelido) in sem_acento(f['titulo'] or '') or re.search(rf'\b{num}/', f['titulo'] or ''))]
        cont = {}
        for d in D['deps']:
            cont[d.get('voto') or 'sem registro'] = cont.get(d.get('voto') or 'sem registro', 0) + 1
        sim, nao = cont.get('Sim', 0), cont.get('Não', 0)
        outros = len(D['deps']) - sim - nao
        lei = re.search(r'Lei Complementar \d+, de \d+/\d+/\d+', v.get('ementa', ''))
        fala = (f"A principal votação do período foi o {v['curto']}, o {apelido}, em {curta(dt(v['data']))}. "
                f"O texto-base passou por {v['totais']['sim']} a {v['totais']['nao']}. "
                f"Dos {len(D['deps'])} deputados de São Paulo, {sim} votaram sim, {nao} votaram não "
                f"e {outros} se abstiveram, obstruíram ou não votaram.")
        if lei:
            fala += f" O projeto virou a {lei.group(0)}."
        add(dict(id='voto', tipo='voto', titulo=f"{v['curto']} ({apelido}): como votou SP",
                 fala=fala, deps=[], placar=dict(sim=sim, nao=nao, outros=outros),
                 fontes=[dict(nome='Câmara, votações', url=v['url'])] +
                        [dict(nome=f['fonte'], url=f['url'], titulo=f['titulo']) for f in mesmo]),
            [v['titulo'], v['curto'], v['data'], v['ementa'], v['totais'], sim, nao, outros, len(D['deps']), curta(dt(v['data']))])

    # 2. imprensa sobre deputados de SP: só a manchete, com o veículo antes
    sp = [f for f in feed if f['tipo'] == 'noticia' and f['dep'] and f['url'] not in usados]
    for f in sp[:MAX_IMPRENSA_SP]:
        veic = f['fonte'].split(' (')[0]
        add(dict(id=f"imprensa-{len(segs)}", tipo='noticia', titulo=f['titulo'],
                 fala=f"Na imprensa, em {curta(dt(f['data']))}, sobre {nome(f['dep'])}. Manchete de {veic}: {f['titulo']}.",
                 deps=[f['dep']], fontes=[dict(nome=f['fonte'], url=f['url'], titulo=f['titulo'])]),
            [f['titulo'], f['data'], curta(dt(f['data']))])

    # 3. Câmara em geral
    ger = [f for f in feed if f['tipo'] == 'noticia' and not f['dep'] and f['url'] not in usados]
    for f in ger[:MAX_IMPRENSA_GERAL]:
        add(dict(id=f"camara-{len(segs)}", tipo='noticia', titulo=f['titulo'],
                 fala=f"Na Câmara, em {curta(dt(f['data']))}. Manchete da {f['fonte']}: {f['titulo']}.",
                 deps=[], fontes=[dict(nome=f['fonte'], url=f['url'], titulo=f['titulo'])]),
            [f['titulo'], f['data'], curta(dt(f['data']))])

    # 4. projetos novos: um por proposição, com todos os autores de SP juntos
    props = {}
    for f in feed:
        if f['tipo'] == 'proposicao' and f.get('idProp') and f['titulo'].split()[0] in TIPOS_PROJETO:
            p = props.setdefault(f['idProp'], dict(f, autores=[]))
            if len(f['texto'] or '') > len(p['texto'] or ''):
                p['texto'] = f['texto']  # o mesmo projeto vem várias vezes, com cortes diferentes
            if f['dep'] not in p['autores']:
                p['autores'].append(f['dep'])
    ordem = sorted(props.values(), key=lambda p: (p['data'], len(p['autores'])), reverse=True)
    for p in ordem[:MAX_PROJETOS]:
        aut = [nome(a) for a in p['autores']]
        txt = ementa_curta(p['texto'])
        fala = (f"Projeto de lei novo: {p['titulo']}, apresentado em {curta(dt(p['data']))} "
                f"{'por' if len(aut) == 1 else 'com'} {lista(aut)}{'' if len(aut) == 1 else ' entre os autores de SP'}. "
                f"A ementa oficial diz: {txt}")
        add(dict(id=f"projeto-{p['idProp']}", tipo='proposicao', titulo=p['titulo'], fala=fala,
                 deps=p['autores'], fontes=[dict(nome=p['fonte'], url=p['url'], titulo=p['titulo'])]),
            [p['titulo'], p['texto'], p['data'], curta(dt(p['data'])), len(aut) - 3])

    # 5. tribuna: resumo dos discursos, com cada discurso como fonte
    disc = [f for f in feed if f['tipo'] == 'discurso']
    if disc:
        por = {}
        for f in disc:
            por.setdefault(f['dep'], []).append(f)
        top = sorted(por.items(), key=lambda kv: (-len(kv[1]), deps[kv[0]]['nome']))[:3]
        datas = sorted(dt(f['data']) for f in disc)
        ns = {len(fs) for _, fs in top}
        quem = (lista([nome(i) for i, _ in top]) + f", com {ns.pop()} cada") if len(ns) == 1 else \
            lista([f"{nome(i)}, com {len(fs)}" for i, fs in top])
        add(dict(id='tribuna', tipo='discurso', titulo='Na tribuna',
                 fala=(f"Na tribuna: {len(disc)} discursos de {len(por)} deputados paulistas entre "
                       f"{curta(datas[0])} e {curta(datas[-1])}. Quem mais falou: {quem}. "
                       f"Os resumos oficiais estão nos links."),
                 deps=[i for i, _ in top],
                 fontes=[dict(nome=f"{f['fonte']}: {deps[f['dep']]['nome']}, {curta(dt(f['data']))}", url=f['url'])
                         for f in sorted(disc, key=lambda f: f['data'], reverse=True)]),
            [len(disc), len(por), curta(datas[0]), curta(datas[-1])] + [len(fs) for _, fs in top])

    # 6. cota parlamentar de novembro, só os números lançados pela Câmara
    cota = [d for d in D['deps'] if d.get('despNov')]
    if cota:
        tot = sum(d['despNov']['total'] for d in cota)
        n = sum(d['despNov']['n'] for d in cota)
        mx = max((d for d in cota if d['despNov'].get('maior')), key=lambda d: d['despNov']['maior']['valor'])
        m = mx['despNov']['maior']
        fala = (f"Gastos: até {curta(hoje)}, {len(cota)} deputados de SP lançaram {n} notas da cota parlamentar de novembro, "
                f"somando {reais(tot)}. A maior nota foi de {reais(m['valor'])}, de {nome(mx['id'])}, "
                f"em {m['tipo'].rstrip('.')}. Novembro ainda pode receber notas.")
        seg = dict(id='cota', tipo='despesa', titulo='Cota parlamentar de novembro', fala=fala, deps=[mx['id']],
                   fontes=[dict(nome='Câmara, cota parlamentar: maior nota', url=m['url'])])
        add(seg, [curta(hoje), len(cota), n, reais(tot), reais(m['valor'])])

    segs.append(dict(id='encerramento', tipo='encerramento', titulo='Até a próxima edição',
                     fala=(f"Este roteiro foi escrito por computador, com regras fixas, a partir dos dados abertos da Câmara "
                           f"e de notícias com fonte. Pode conter erros: confira sempre o link de cada notícia. "
                           f"Até a próxima edição."),
                     fontes=[], deps=[]))
    segs[-1]['frases'] = frases(segs[-1]['fala'])

    ed = dict(edicao=hoje.isoformat(), janela=dict(de=desde.isoformat(), ate=hoje.isoformat()),
              ancora='Rita Pauta', gerado_por='tools/jornal.py (regras fixas, sem IA generativa)',
              aviso='Roteiro automático a partir de dados públicos. Pode conter erros; confira as fontes.',
              deps={i: dict(nome=deps[i]['nome'], partido=deps[i]['partido'], foto=deps[i].get('foto'))
                    for i in sorted({i for s in segs for i in s['deps']})},
              segmentos=segs)
    OUT.mkdir(parents=True, exist_ok=True)
    js = json.dumps(ed, ensure_ascii=False, indent=1)
    (OUT / f'edicao-{hoje.isoformat()}.json').write_text(js)
    (OUT / 'edicao.json').write_text(js)
    print('edição', hoje, 'matérias', len(segs) - 2, 'fontes', sum(len(s['fontes']) for s in segs))


if __name__ == '__main__':
    main()
