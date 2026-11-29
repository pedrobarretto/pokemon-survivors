# WAV-156: log do console (`ps.wild`) no save de teste (aba anônima, guest)

1. Save novo, nada capturado: `ps.wild()` →
   `{"lake":{"uxie":1,"mesprit":1,"azelf":1},"swords":[...],"forces":{"tornadus":1,"thundurus":1}}` (sem `again`, igual a antes)
2. `ps.capture('azelf')` → `ps.wild()` → lake inclui `azelf: 1` e `"again":["azelf"]`
3. Partida com o Azelf (semente de `ps.wild('azelf')`): roam `{legend:"azelf", left:1, again:true, shiny:false}`; apareceu (print 01)
4. Charmander desmaiou com o Azelf a 0,14%: save `roamers: {azelf: 0.0014}` (o HP da caçada fica guardado entre partidas)
5. Partida seguinte: começa em 0,14%, capturado normal → aviso curto (print 02); save `roamers: {}`, `legends.azelf: 2`, sem shiny
6. `ps.wild('azelf','shiny')` → partida com `{left:1, again:true, shiny:true}`: "A shiny Azelf appeared!" (print 03), capturado → "shiny unlocked"
7. Save: `legends.azelf: 3`, `shinyStarters.azelf: true`, `roamers: {}`; `ps.wild()` sem azelf e sem `again`;
   `ps.wild('azelf')` → "azelf doesn't roam this save's runs" (parou de aparecer). Modo Lendário: Normal e Shiny (prints 04 e 05)
8. `ps.capture('uxie'|'tornadus'|'thundurus')` → `ps.wild()` →
   `forces: {tornadus:1, thundurus:1, landorus:1}`, `again: ["uxie","tornadus","thundurus"]`; Landorus vem como primeira caçada (`again:false`);
   `ps.wild('enamorus')` → não vem (falta o Landorus). Ficha do Uxie com a linha do shiny (print 06)
