# WAV-168: evidências

Gravado com Playwright contra o dev server (`ps.minigame('dig')` com conta de dev, `ps:devToken`), com a API
interceptada (`page.route` em `http://api.test`) e respondida pelas regras reais da parede (`dig.rules.ts`),
inclusive a resposta gravada para um número de golpe repetido, como o servidor faz.

- `wav-168-before-offline.webm` (`origin/main`): 5 golpes, a rede "cai" (o servidor grava o golpe mas a resposta
  nunca chega), mais 4 golpes. Nada na tela por 22 s; só volta ~7 s depois da rede.
- `wav-168-after-offline.webm` (este PR): o mesmo roteiro. "Reconnecting…" aparece 2 s depois do golpe sem resposta,
  some quando a rede volta (~1 s), e o servidor fica com os 9 golpes (seq 9), depois 12. Nenhum golpe perdido.
- `wav-168-after-refused.webm` (este PR): a API recusa o 6º golpe com 409 (a parede do servidor andou sem o
  aparelho); a fila é descartada, a parede é recarregada como está no servidor e os golpes seguintes valem (seq 9, depois 12).
- PNGs: quadros de cada cenário (`2-down` mostra o aviso).
