# WAV-165: medições

Playwright (Chromium 1248) contra `npm run dev`, com `ps.gems('fake', 1250)`. Emulação: Android = `Pixel 7` (412x915 @2.625, touch, UA Android Chrome);
iPhone = `iPhone 14` (390x664 @3, touch, UA Safari iOS) no Chromium, porque o WebKit do Playwright não abre nesta máquina (faltam
bibliotecas do sistema: libgstreamer, libflite, libavif...); desktop = 1440x900.

Contagem: pixels com as cores exatas da arte do rastro (coração `#e83878 #ffc0d8 #f870a8 #c02050 #f898b8`, arco-íris, estrela) no canvas,
uma amostra a cada ~150 ms. Scripts em `scripts/`.

## Prévia da Boutique (aba Loja: Vitrine do dia + palco que prova o item)

Canvases na ordem do DOM: [Vitrine 1 = Rainbow Trail, Vitrine 2 = skin, palco principal].

| | Vitrine Rainbow Trail | Palco com Heart Trail escolhido |
|---|---|---|
| Android antes | 0 em 12 amostras | 0 em 12 amostras |
| Android depois | 65-111 | 50-105 |
| iPhone depois | 34-113 | 52-120 |
| Desktop depois | 29-114 | 36-126 |

## No jogo, andando com o rastro (`ps.look({ trail })`, setas por ~2 s)

| | parado | andando |
|---|---|---|
| Android solo antes | 0 | 11-111 (já funcionava) |
| Android solo depois | 0 | 15-102 |
| Android solo lean (`ps.quality('lean')`) depois | 0 | 6-64 |
| Android co-op depois | 0 | 3-92 |
| Android co-op lean, Rainbow Trail | 0-2 | 16-52 |
| Android Arena 3v3 depois | 0 | 13-103 |
| iPhone solo / co-op / Arena depois | 0 | 6-114 / 2-110 / 25-103 |
| iPhone solo modo seguro 2, Star Trail | 0-4 | 0-32 (estrelas piscam) |
| Desktop solo / co-op / Arena depois | 0 | 9-102 / 14-97 / 7-104 |

## Poké Realm (`ps.realm('local')`, Heart Trail vestido)

| | parado | andando |
|---|---|---|
| Android antes | 0 | 0 em 18 amostras (o Realm não desenhava rastros) |
| Android depois | 0 | 19-103 |
