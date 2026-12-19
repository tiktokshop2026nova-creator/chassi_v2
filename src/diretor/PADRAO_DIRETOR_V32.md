# PADRÃO DO DIRETOR v3.2

Contrato oficial do plano mestre `src/diretor/aviao_drone_v2_diretor_v32.json`, lido por
`src/diretor/LeitorDiretorV32.tsx`. O JSON manda: nenhum texto, cor de cena ou tempo de corte é
inventado no leitor.

## Estrutura do beat

```json
{
  "beat": 1,
  "palavra_inicio": 1,
  "palavra_fim": 12,
  "funcao": "gancho",
  "nivel": "impacto",
  "em_cima": { "...": "..." },
  "embaixo": {"clipe": "....mov", "inicio_no_clipe_s": 18.5},
  "sfx": null,
  "nota": "..."
}
```

- `funcao`: rótulo semântico do beat (`gancho`, `cta`, `mecanismo_decolagem`, ...). `gancho` e `cta`
  usam o palco azul; os demais usam o palco claro quadriculado.
- `nivel`: `impacto` | `medio` | `leve` (no máximo 2 beats `impacto`).
- `embaixo`: take real e janela exata (`inicio_no_clipe_s`) do clipe.

## Contrato de `em_cima`

| Campo | Tipo | Obrigatório | Descrição |
| --- | --- | --- | --- |
| `movimento` | enum | sim | Um dos 6 efeitos: `SakugaTimingShift`, `NeonFrameForerun`, `Basic3DScene`, `MagicianCardFlourish`, `BulletTimeFreezeOrbit`, `CountdownArcScatter`. |
| `texto` | string | sim | Headline do beat (safe-zone superior, ~90px). |
| `grafismo` | string \| null | sim | Caminho `public/...` do PNG do produto, ou `null` quando o efeito opera nativo. |
| `card` | enum opcional | não | `solido` \| `translucido` \| `nenhum` — visual do container ao redor do PNG. |
| `cor_card` | enum opcional | não | `azul` \| `verde` \| `vermelho` \| `roxo` \| `laranja` — preset de cor do card. |
| `cor_texto` | enum opcional | não | `branco` \| `escuro` — cor do texto sobre o card/headline. |

### `card`

- `solido`: card preenchido no preset de `cor_card`.
- `translucido`: fundo leve (`rgba(cor, 0.06)`), borda `rgba(cor, 0.18)` e sombra suave — o
  quadriculado do palco aparece de leve por trás.
- `nenhum`: container 100% transparente (`background: transparent`, `border: none`,
  `boxShadow: none`). Toda a animação física continua acontecendo no PNG, sem retângulo desenhado.
- Ausente: o efeito conserva o visual legado (compatibilidade).

### `cor_card` (presets)

| Valor | Hex | Uso |
| --- | --- | --- |
| `azul` | `#2563EB` | padrão dos Beats 01..08 |
| `verde` | `#10B981` | harmoniza com botão/produto verde |
| `vermelho` | `#EF4444` | alerta/tensão |
| `roxo` | `#7C3AED` | apoio |
| `laranja` | `#FF6B00` | **exclusivo do CTA** (`funcao === "cta"`) |

### `cor_texto`

- `branco`: texto branco sobre tarja/card colorido (padrão do plano atual).
- `escuro`: texto grafite `#0F172A` quando o fundo for claro.

## Regras determinísticas

1. **Frames**: Beat 1 começa no frame 0; beat `i > 0` começa em
   `round(palavra_inicio.inicio * 30)`. Cada beat vai até o `from` do próximo; o último fecha em
   958 frames (30 fps).
2. **Movimentos**: nunca repetir o mesmo efeito em beats consecutivos.
3. **CTA**: `card: "nenhum"`, `cor_card: "laranja"`, moldura retangular oculta, caça solto com
   entrada/tremida de impacto acima do botão `#FF6B00` + seta laranja para baixo.
4. **Headline**: nos Beats 02..08 é invertida (tarja sólida `#2563EB`, letra branca, entrada
   lateral via `clipPath`/slide curto). Nos Beats 01/09 mantém barra de acento + texto.
5. **Validação**: `scripts/verificar_diretor_v32.mjs` (Trava 10) falha se `card`, `cor_card` ou
   `cor_texto` saírem dos enums, ou se `laranja` aparecer fora de `funcao === "cta"`.

## Mapa atual dos 9 beats

| Beat | Movimento | card | cor_card | cor_texto |
| --- | --- | --- | --- | --- |
| 01 gancho | SakugaTimingShift | nenhum | azul | branco |
| 02 | NeonFrameForerun | nenhum | azul | branco |
| 03 | Basic3DScene (botão 3D nativo) | nenhum | verde | branco |
| 04 | SakugaTimingShift (módulo estabilidade nativo) | nenhum | azul | branco |
| 05 | NeonFrameForerun | nenhum | azul | branco |
| 06 | BulletTimeFreezeOrbit | nenhum | azul | branco |
| 07 | Basic3DScene | nenhum | azul | branco |
| 08 | CountdownArcScatter (medidor oficial) | nenhum | azul | branco |
| 09 CTA | NeonFrameForerun | nenhum | laranja | branco |
