# WAV-24: Pokémon andando sozinho na Zona Safári

Reprodução com Playwright (Chromium headless) no dev server, roteiro em `safari.mjs`:
entra numa sessão da Zona Safári (API falsa, `ps.safari()`), segura uma tecla de
movimento e então a janela perde o foco (`blur`, como num Alt+Tab) ou a aba fica
escondida (`visibilitychange`), sem o `keyup` chegar. Mede quantos px o parceiro
anda nos 2 s seguintes.

| cenário | antes (release/2026-11-30) | depois (correção) |
| --- | --- | --- |
| segura D 1,5 s | +106 px | +88 px |
| solta D (keyup normal) | 0 px | 0 px |
| A segurado + blur da janela | **−130 px (anda sozinho)** | 0 px |
| D segurado + aba escondida | **+151 px (anda sozinho)** | 0 px |

- `antes.webm`, `antes-*.png`, `antes.log`: código original.
- `depois.webm`, `depois-*.png`, `depois.log`: com `src/realm/games/frameInput.ts`.
