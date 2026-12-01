# WAV-39 — números de HP (navegador, npm run dev, Squirtle, Normal, HP máx. 120)

Medição: 4 s de jogo, player começa em 20 HP, inimigos com HP enorme e sem dano de contato (iframes),
só o(s) golpe(s) indicado(s) equipado(s). "antes" = mesmo golpe sem a cura herdada (comportamento da release atual).
Teto por golpe (WAV-142): 10% do HP máx./s = 12 HP/s, começa cheio (12).

| Cenário | Inimigos | Dano causado | HP curado | Cura/dano |
|---|---|---|---|---|
| Whirlpool Nv 8 com fork de cura (base) | 1 | 102 | 20.4 | 0.200 |
| Surf (evoluído) — ANTES | 1 | 47 | 0 | 0 |
| Surf (evoluído) — DEPOIS | 1 | 85 | 17.0 | 0.200 |
| Surf — DEPOIS, horda (teto) | 8 | 545 | 44.0 | 0.081 (teto 12 HP/s) |
| Whirlpool + Ember antes de fundir | 1 | 622 | 12.4 | 0.020 |
| Water Pledge (duo) — ANTES | 1 | 190 | 0 | 0 |
| Water Pledge (duo) — DEPOIS | 1 | 113 | 22.2 | 0.196 |
| Water Pledge — DEPOIS, horda (teto) | 8 | 852 | 26.4 | 0.031 |
| Water Pledge — DEPOIS, Pesadelo | 1 | 146 | 12.8 | 0.088 (~metade) |
