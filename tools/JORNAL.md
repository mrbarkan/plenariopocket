# Jornal do Plenário (piloto)

Um boletim da bancada de São Paulo, lido por uma âncora em pixel art. Inspirado
no PNN (pnn.watch): a imagem é código desenhado no navegador, não vídeo, então
não há nada para gravar, hospedar ou transmitir.

## Peças

| Arquivo | O que faz |
|---|---|
| `tools/jornal.py` | Escreve o roteiro da edição a partir do `DATA` de `public/app.js`. Grava `public/jornal/edicao.json` e uma cópia datada. |
| `public/jornal.html` | A página `/jornal`: TV, legenda, controles e a pauta com todas as fontes. |
| `public/estudio.js` | Estúdio e âncora (Rita Pauta) desenhados pixel a pixel em 320x180. |
| `public/jornal.js` | Player: anima a âncora, mostra legenda e lê em voz alta com a voz do navegador (Web Speech API). |
| `tests/jornal_test.py` | Testa as regras editoriais e se o JSON publicado está em dia. |

## Como gerar uma edição

```sh
python3 -I tools/jornal.py            # lê public/app.js, grava public/jornal/
python3 -I -m unittest discover -s tests -p 'jornal_test.py'
```

Quando a atualização diária dos dados existir (fase 3 do plano), basta rodar
`tools/jornal.py` depois do build, no mesmo job.

## Regras editoriais (no código, não só no papel)

1. **Uma notícia por acontecimento.** Manchetes sobre um fato que já tem matéria
   (ex.: a votação do ajuste fiscal) viram fontes extras dela. Um projeto com
   11 coautores de SP é uma matéria, não onze.
2. **Toda matéria tem fonte https.** Sem link, não vai ao ar.
3. **Nada de citação inventada.** Só manchetes, sempre com o nome do veículo
   antes, e ementas oficiais, ditas como ementa.
4. **Todo número dito está nos dados da matéria.** `checa_numeros` compara os
   números da legenda com a evidência; se sobrar um, o script para.
5. **Tom neutro.** Frases-modelo sem adjetivos de juízo, sem piada sobre
   deputados reais. Requerimentos e recursos ficam de fora; só PL, PLP, PEC, PDL.
6. **Rotulado.** A abertura cita as fontes, o encerramento e a página dizem que o
   roteiro é automático e pode conter erros.

## O que fica para depois

- Usar um modelo de linguagem para deixar o texto mais natural, sempre passando
  pela mesma checagem de números e fontes (custa por edição).
- Voz gerada (ElevenLabs ou similar) em vez da voz do navegador (custa por minuto).
- Segunda âncora, repórter de rua, vinhetas.
- Link para `/jornal` na página principal (depois do PR 4, para não conflitar).
