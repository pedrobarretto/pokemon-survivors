# WAV-160: evidências da medição

Teto rígido de canvases e de MB de canvas no iPad e no celular. Medição de 10 minutos em pesadelo,
onda de chefe e mais de 200 projéteis, em emulação de iPad Safari.

## Como foi medido

- Navegador: Chromium do Playwright com o perfil de dispositivo **"iPad Pro 11"** (user agent do
  Safari no iPadOS, 834×1194 @2x, toque). O WebKit do Playwright não roda nesta máquina (faltam
  bibliotecas do sistema), então é emulação do iPad Safari, não o WebKit.
- Partida: modo Lendário com **Blacephalon** desperto, dificuldade **pesadelo**, a partir de 6:00.
  Golpes de vários projéteis no nível máximo. Um chefe com barra de HP sempre em campo, trocado a
  cada minuto (Snorlax, Entei, Zapdos, Regirock, Suicune, Moltres, Registeel, Raikou, Articuno,
  Regice, Onix). A horda é reposta até 200 inimigos, com cuspidores, e o jogador não morre nem sobe
  de nível (as telas de escolha seguravam a luta).
- A cada 5 s: `ps.canvases()` (a mesma contagem do relatório de crash, `heldCanvases`), projéteis
  (`g.attacks.length + g.hazards.length`, como no crumb), inimigos, chefe, FPS e o que o orçamento fez.
- **antes**: `release/2026-11-30` em d38dba39 (já com o WAV-154). **depois**: este PR. Mesmo
  roteiro (`scripts/measure.mjs`), em sequência, na mesma máquina.

## Resultado

![gráfico](chart.png)

| | canvases (média / máx) | amostras ≥ 150 | MB de canvas (média / máx) | projéteis (média / máx) | amostras > 200 projéteis |
|---|---|---|---|---|---|
| antes | 188,9 / 223 | 112 de 113 | 39,7 / 45,4 | 187,5 / 344 | 41 |
| depois | 118,9 / **134** | **0 de 116** | 18,8 / 27,1 | 196,8 / 306 | 55 |

- **Antes**, o MB sobe em degraus (25 → 45 MB) e não volta: cada bioma, fenda e chefe deixa canvases guardados.
- **Depois**, o MB fica entre 15 e 24 MB durante os 10 minutos. A última amostra (27,1 MB) é o
  terreno de três biomas ao cruzar uma junção deles: é o que está na tela, e o orçamento só pode
  soltar o que não está.
- FPS médio igual (57,4 antes, 56,8 depois). O orçamento gastou ~1 s de CPU somando as 897 checagens
  dos 10 minutos (~1,1 ms cada no desktop).

## Arquivos

- `before.jsonl`, `after.jsonl`: uma amostra por linha, com o detalhamento por cache (`top`).
- `before.log`, `after.log`, `*.summary.json`: o resumo de cada rodada.
- `chart.png`, `chart.html`: o gráfico (o HTML tem dicas ao passar o mouse).
- `prints/depois-ipad-pesadelo.webm`: 1,5 min de partida com o painel de canvases / MB / projéteis
  na tela; `prints/depois-*.png`, quadros dele.
- `scripts/measure.mjs`, `scripts/chart.mjs`: o roteiro (`REPO=<checkout> node measure.mjs <rótulo> 10 <pasta> <porta>`)
  e o gráfico.
