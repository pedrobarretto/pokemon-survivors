# WAV-58 — chapéus mal encaixados: evidências

Todas as imagens usam o renderizador do próprio jogo (`ps.wear('sheet', …)` e partidas reais no navegador), lado a lado: **ANTES** (base `release/2026-11-30`) e **DEPOIS** (este PR).

## No jogo (partida real, andando nas 8 direções)
- `jogo-onix-antes-depois.png` + `jogo/onix-antes.webm`, `jogo/onix-depois.webm`: antes o chapéu caía no rosto do Onix (de frente, virado e de lado); depois fica no alto da cabeça, sob o chifre.
- `jogo-palkia-antes-depois.png` + vídeos: antes a cartola tinha a largura do corpo inteiro e flutuava sobre os ombros; depois fica na cabeça, do tamanho dela.
- `jogo-charmander-antes-depois.png` + vídeos: controle — quem já encaixava bem continua igual.

## Folhas de contato (`folhas/`)
- `perfil-corpo-longo-*.png`: virado (SE, E) em Pokémon de corpo comprido (Eelektross, Tynamo, Galarian Linoone, Dondozo, Onix, Sandile, Talonflame, Naclstack, Numel, Galarian Slowpoke, Mega Rayquaza…). Antes o chapéu ia para o meio das costas e ficava do tamanho do corpo; depois fica na cabeça.
- `onix-palkia-dondozo-*.png`: 4 chapéus, 5 direções (+ Stakataka, agora sem chapéu).
- `ajustes-manuais-mantidos-*.png`: Pokémon que já tinham ajuste à mão, em Idle e Hurt de perfil: continuam iguais (os ajustes foram migrados para o rig novo).
- `iniciais-sem-mudanca-santaHat.png`: iniciais e populares, sem mudança.

## Revisão do elenco (`revisao-elenco/`)
Todo Pokémon jogável (639 variantes) com o chapéu de caubói nas 5 direções, depois da mudança — a varredura usada para achar os casos ruins.

## `npm run fit-check` (todos os quadros de Walk/Idle/Hurt, 17 itens, 5 direções)
- `fit-check-antes.txt`: 18.949 falhas (2,9%); regras do rig 3.255; clipped 2.570; seat-float 784.
- `fit-check-depois.txt`: 17.630 falhas (2,7%); regras do rig 2.681; clipped 2.049; seat-float 681.
