# WAV-40 – evidências

Tela de level-up com a fileira **Seus golpes** (ícone e nível de cada golpe que o jogador já tem) e o card de detalhes (descrição, nível, números e o caminho escolhido em cada fork).

Gravado com Playwright (Chromium) no dev server, `ps.startRun('charmander')`, draft pego, `ps.path('ember', 8, 'AB')`, `ps.path('fireSpin', 7, 'BA')`, `ps.path('dragonBreath', 4, 'B')` e `ps.offers()`. Celular: 390x844 e 844x390 @2, `isMobile` + `hasTouch`, toques enviados como eventos de toque reais (CDP). O círculo vermelho nos vídeos marca o dedo.

## Vídeos (celular)
- `celular-retrato.webm`: segura Ember (card abre, solta e fecha, nada escolhido), segura Fire Spin, toca em Ember (card fica), toca numa carta (só fecha o card), toca de novo na carta (aí sim escolhe).
- `celular-paisagem.webm`: o mesmo deitado; o card fica largo e baixo, com os status em duas colunas.

## Prints
- `portrait-pt-BR-1-screen.png`, `-2-hold.png`, `-3-tap.png`, `-4-closed.png`: retrato.
- `landscape-pt-BR-1-screen.png`, `-2-hold.png`: paisagem.
- `desktop-pt-BR-2-keys-last.png`: teclado/controle; o cursor dourado no último golpe abre o card.
- `desktop-<língua>-4-hover.png`: mouse sobre Ember em pt-BR, en-US, es-419, fr-FR e zh-TW.
