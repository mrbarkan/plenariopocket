import json, os, re, glob, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
B = os.path.dirname(os.path.dirname(AQUI))  # raiz do repositório
DATA = B + '/dados'
v1 = json.load(open(DATA + '/v1-deps.json'))
ports = json.load(open(DATA + '/portraits.json')) if os.path.exists(DATA + '/portraits.json') else {}
geral = json.load(open(DATA + '/geral.json')) if os.path.exists(DATA + '/geral.json') else {}
feeds = {}
for f in sorted(glob.glob(DATA + '/feed-grupo*.json')):
    for x in json.load(open(f)):
        feeds[int(x['id'])] = x

def idprop(u):
    m = re.search(r'idProposicao=(\d+)', u or '') or re.search(r'propostas-legislativas/(\d+)', u or '')
    return int(m.group(1)) if m else None

def https(u):
    if isinstance(u, str) and u.startswith('http://www.camara.leg.br/'): u = 'https://' + u[7:]
    return u if isinstance(u, str) and u.startswith('https://') else None

deps = []
feed = []
for d in v1:
    did = int(d['id'])
    x = dict(nome=d['nome'], partido=d['partido'], id=did, sit=d.get('sit'))
    for k in ['plenP','plenAJ','plenANJ','comP','comAJ','comANJ','autoria','relatadas','votacoes','discursos','cota','cotaPct','verba','verbaPct','gabTotal','gabAtivos','moradia','viagens','flag']:
        x[k] = d.get(k)
    x['sessao'] = bool(d.get('sessao2511'))
    p = ports.get(str(did))
    if p:
        x['foto'] = p['img']; x['skin'] = p['skin']; x['hair'] = p['hair']
    fd = feeds.get(did)
    if fd:
        x['bills'] = [dict(sigla=b['sigla'], ementa=b['ementa'], data=b.get('data'), url=https(b.get('url')), idProp=idprop(b.get('url'))) for b in fd.get('proposicoes', [])][:4]
        dn = fd.get('despesasNov')
        if dn and dn.get('n'):
            m = dn.get('maior') or {}
            x['despNov'] = dict(total=round(abs(dn['total']), 2), n=dn['n'],
                                maior=dict(valor=abs(m.get('valorLiquido') or 0), tipo=(m.get('tipoDespesa') or '').lower(), data=m.get('dataDocumento'), url=https(m.get('urlDocumento'))) if m else None)
        for s in fd.get('discursos', []):
            if s.get('data'):
                feed.append(dict(k=f"d{did}-{s['data']}-{len(feed)}", dep=did, tipo='discurso', data=s['data'], fonte='Câmara, discursos', titulo=(s.get('tipo') or '').capitalize(), texto=s.get('sumario', ''), url=https(s.get('url'))))
        for b in fd.get('proposicoes', []):
            if b.get('data'):
                feed.append(dict(k=f"p{idprop(b.get('url'))}", dep=did, tipo='proposicao', data=b['data'], fonte='Câmara, proposições', titulo=b['sigla'], texto=b['ementa'], url=https(b.get('url')), idProp=idprop(b.get('url'))))
        for n in fd.get('noticias', []):
            if n.get('data') and https(n.get('url')):
                feed.append(dict(k=f"n{did}-{n['data']}-{len(feed)}", dep=did, tipo='noticia', data=n['data'], fonte=n.get('veiculo', 'imprensa'), titulo=n.get('titulo'), texto=n.get('resumo', ''), url=n['url']))
        if x.get('despNov') and x['despNov'].get('maior') and x['despNov']['maior'].get('data'):
            m = x['despNov']['maior']
            feed.append(dict(k=f"g{did}-nov", dep=did, tipo='despesa', data=m['data'], fonte='Câmara, cota parlamentar', titulo='Maior nota da cota em novembro',
                             texto=f"R$ {m['valor']:,.2f}".replace(',', 'X').replace('.', ',').replace('X', '.') + f" em {m['tipo']}. No mês, {x['despNov']['n']} notas lançadas até agora.", url=m.get('url')))
    deps.append(x)

byid = {d['id']: d for d in deps}
# correções de fichas (página oficial ?ano=2026)
KEYS=['plenP','plenAJ','plenANJ','comP','comAJ','comANJ','autoria','relatadas','votacoes','discursos','cota','cotaPct','verba','verbaPct','gabTotal','gabAtivos','moradia','viagens','sit']
for fx in geral.get('fichas', []):
    d = byid.get(int(fx['id']))
    if not d: continue
    for k in KEYS:
        if fx.get(k) is not None: d[k] = fx[k]
    d['flag'] = f"Números da página oficial com ano 2026, atualizada pela Câmara em {fx.get('pagina_atualizada_em')}."
    if int(fx['id']) == 204504:
        d['flag'] = "A versão antiga da página da Câmara mostrava R$ 1,32 mi e 100% de cota, um erro dela. Aqui vai o número da página de 2026, atualizada em 02/12/2026, que bate com a soma dos meses."
vote = None
gv = geral.get('votacao')
if gv:
    pr = gv.get('proposicao', {}); pl = gv.get('placar', {})
    vote = dict(titulo=f"{pr.get('sigla')} ({pr.get('apelido')}), texto-base", curto=pr.get('sigla'), data=(gv.get('dataHoraRegistro') or '')[:10],
                ementa='Aprovado por 353 a 128. Dá ao governo federal novos instrumentos para limitar despesas e cumprir as metas fiscais. Virou a Lei Complementar 239, de 24/11/2026.',
                url=https(pr.get('link')), idProp=pr.get('id'), totais=dict(sim=pl.get('sim'), nao=pl.get('nao')))
    for v in gv.get('votos_sp', []):
        d = byid.get(int(v['id']))
        if d: d['voto'] = v.get('voto')
    feed.append(dict(k='v2655570-39', dep=None, tipo='voto', data=vote['data'], fonte='Câmara, votações', titulo=vote['titulo'], texto=gv.get('descricao', ''), url=vote['url'], idProp=vote['idProp']))
for n in geral.get('noticias_gerais', []):
    if n.get('data') and https(n.get('url')):
        feed.append(dict(k=f"n0-{n['data'][:10]}-{len(feed)}", dep=None, tipo='noticia', data=n['data'][:10], fonte=n.get('veiculo', 'imprensa'), titulo=n.get('titulo'), texto=n.get('resumo', ''), url=n['url']))

feed.sort(key=lambda p: p['data'], reverse=True)
week = dict(sessoes=[], de=None, ate=None)
rodape = json.load(open(os.path.dirname(__file__) + '/rodape.json'))
out = dict(deps=deps, feed=feed, week=week, vote=vote, meta=dict(gerado='2026-12-02', sessao='2026-11-25', inicial=None, rodape=rodape))
js = json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
src = os.path.dirname(AQUI)  # fonte-v2/
t = open(src + '/template.html').read()
t = t.replace('/*SCENE*/', open(src + '/scene.js').read()).replace('/*DATA*/', js)
os.makedirs(B + '/prototipos/v2', exist_ok=True)
open(B + '/prototipos/v2/index.html', 'w').write(t)
print('deps', len(deps), 'fotos', sum(1 for d in deps if d.get('foto')), 'feed', len(feed), 'bytes', len(t))
