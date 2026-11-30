# WAV-152: evidências (teste no navegador)

Dev server local (`npm run dev -- --port 5175`), aba anônima (save de teste novo), console de dev `ps`.

1. Torre do Kubfu: `ps.trials('fist', 'crowd', 'chase')` (Kubfu já veio), depois `ps.dojo('charmander')` e o botão Torre do Dojo.
   - A folha mostra a linha "Shiny Kubfu" e o último andar (Alvos em fuga), já vencido, ganha o botão **De novo pelo shiny** (`01`, `02`).
2. Espadas da Justiça: `ps.capture('cobalion')`, `ps.startRun('charmander')`.
   - `ps.wild()` → `swords: ['cobalion', 'terrakion', 'virizion']`, `again: ['cobalion']` (o Cobalion capturado continua no sorteio dos duelos).
   - `ps.duel('cobalion', 'now', 'shiny')`: o Cobalion entra no duelo com `shiny: true`, desenhado com as cores shiny (`03`).
   - Vencido o teste: `legends.cobalion = 2`, `shinyStarters` ganha `cobalion` (o normal fica) e `ps.wild()` passa a `swords: ['terrakion', 'virizion']`, sem `again`: o Cobalion para de aparecer (`04`).
3. Recaptura do normal: `ps.capture('terrakion')`, `ps.duel('terrakion', 'now')` vencido.
   - `legends.terrakion = 2`, nada novo no save; aviso curto "Terrakion is already yours: nothing new this time. Its shiny may still come." (`05`).
4. Cosmog: `ps.cosmog(20, 5, ['solgaleo', 'lunala'])`, `ps.paths('cosmog')`: o Cosmoem segue crescendo com os dois já criados, e a folha mostra as linhas "Shiny Solgaleo" e "Shiny Lunala" (`06`).
5. Seleção de parceiro, `ps.select('manaphy')`: a linha do shiny pelo Phione da Baía Gelada (`07`; no grid, o card do Cobalion já aparece shiny).

Regieleki/Regidrago, Keldeo e Manaphy (servidor) estão cobertos pelos testes de `src/game/legendShinyHunt.test.ts`.
