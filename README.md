# Plenário de bolso

Site em pixel art, estilo jogo de gestão, que mostra os deputados federais de São Paulo no plenário,
com dados públicos da Câmara: presença, votos, proposições, cota parlamentar e verba de gabinete.
O acesso é anônimo: sem login, sem dados pessoais. As reações com emoji usam um id anônimo do Firebase,
criado só na primeira reação.

Retrato de 02/12/2026 (presença da sessão de 25/11/2026). Ainda não é ao vivo.

## Pastas

- `public/` o site publicado no Firebase Hosting (HTML, JS, fontes e SDK do Firebase servidos pelo próprio site).
- `public/sobre.html` página Sobre: fontes, como os números são calculados e glossário (escrita à mão, não é gerada).
- `public/d/` e `public/og/` páginas e imagens de compartilhamento por deputado (geradas por `tools/share_pages.py`). O link `/d/{id}` mostra a prévia no WhatsApp e no X e abre a ficha em `/#d={id}`.
- `public/reacoes.js` reações; `public/firebase-config.js` onde vai o ID da chave do reCAPTCHA.
- `.firebaserc` liga a pasta ao projeto `plenariopocket` (não precisa de `firebase use`).
- `firestore.rules` regras anti-spam: uma reação por id anônimo por item, contagem só muda de 1 em 1, uma ação a cada 3 s, todo o resto fechado.
- `tests/rules.test.mjs` 16 testes das regras, rodando no emulador.
- `fonte-v2/` fonte da v2: `template.html`, `scene.js` (a cena do plenário) e `scripts/` (montagem e retratos).
- `dados/` o retrato dos dados de 02/12/2026 (JSON da API de Dados Abertos e das páginas da Câmara) e `dados/fotos/` com as fotos oficiais usadas nos retratos.
- `prototipos/v1` e `prototipos/v2` as versões de página única, como saíram.
- `tools/port_v2.py` transforma `prototipos/v2/index.html` no site de `public/`.

## Rodar localmente

Precisa de Node 20+, Java 21+ (para o emulador do Firestore) e Python 3 com Pillow (só para refazer retratos).

```
npm install
npm run test:rules
npx firebase emulators:start --project demo-plenario --only firestore,auth,hosting
```

Abra http://localhost:5002. No localhost o site fala com os emuladores, então dá para reagir sem tocar no projeto de verdade.

## Refazer o site a partir da fonte

```
python3 -I fonte-v2/scripts/portrait.py        # só se mudar as fotos: gera dados/portraits.json
python3 -I fonte-v2/scripts/build.py           # gera prototipos/v2/index.html
python3 -I tools/port_v2.py prototipos/v2/index.html public/
python3 -I tools/share_pages.py prototipos/v2/index.html public/   # páginas /d/{id} e imagens og/
```

O `build.py` junta `dados/` com `fonte-v2/template.html` e `fonte-v2/scene.js`.
O `share_pages.py` precisa de Pillow e usa as fontes de `public/fonts`.
O `port_v2.py` tira os scripts embutidos, troca as fontes externas pelas locais e liga as reações ao Firestore.

## Publicar

Passo a passo completo em [COMO-PUBLICAR.md](COMO-PUBLICAR.md). Resumo:

```
npx firebase login
npx firebase deploy --only firestore:rules
npx firebase hosting:channel:deploy previa --expires 7d   # prévia que some em 7 dias
npx firebase deploy --only hosting          # publicar de verdade
```

Tudo cabe no plano grátis (Spark). Se algum passo pedir cartão, pare.

## O que falta

- Dados ao vivo: uma rotina (GitHub Actions, grátis) que baixe a API da Câmara e republique os dados. Função agendada no Firebase exige o plano pago.
- Declaração de bens do TSE e os outros 26 estados.
- Fontes dos dados: https://dadosabertos.camara.leg.br e as páginas oficiais de cada deputado.
