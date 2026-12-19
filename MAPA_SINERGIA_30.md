# MAPA DE SINERGIA · 30 efeitos aprovados

Fonte: `CATALOGO_EFEITOS_30_APROVADOS` em `motor_vendas_efeitos/src/biblioteca_efeitos/index.ts` ·
Lido componente por componente em 17/12/2026. Método: 1 ideia por cena · sinergia total entre fala e
movimento · zero efeito gratuito.

**Como ler o pico:** a maioria dos efeitos normaliza o próprio tempo
(`f = (frame / duracaoFrames) * L`, onde `L` é a duração nativa). Nesses, o pico acontece sempre na
mesma fração: `frameDoPico = from + (P / L) * duracaoFrames`. Nos efeitos que usam frame cru
(Kanada, Letterform, ThemeSweep, Blinds, Scanline, BulletTime, Glitch), o pico é fixo em frames:
`frameDoPico = from + P`. É por isso que todo pico listado abaixo é **cravável numa palavra**.

| # | Efeito | O que faz visualmente (1 frase) | Serve para (fala/emoção) | Pico visual & dá para cravar? |
|---|---|---|---|---|
| 01 | **PaparazziFlash** | Rajada de flashes de paparazzi com push-in em 3 stills (wide → card → dígito) sobre a mídia. | Impacto/atenção, abertura de "estrela", produto glamouroso. | 2º flash = zoom máximo em **f52/140 (37%)** (flashes em 30/52/70). SIM: `from + 0,371·dur`. |
| 02 | **CrashZoomReal** | Zoom exponencial violento até um card de detalhe, com mola e balanço no pouso. | Impacto, revelação seca de detalhe, "olha isso". | **f46/132 (35%)** — HIT do zoom. SIM: `from + 0,348·dur`. |
| 03 | **MagicianCardFlourish** | Carta gira 13 voltas no ar, pousa e recebe sheen enquanto os textos entram. | Revelação de objeto/presente, mágica premium. | Pouso **f57/156 (37%)**; sheen f65–91. SIM: `from + 0,365·dur`. |
| 04 | **SakugaTimingShift** | Dois cards trocam de posição com tempo de anime: switch rápido, overshoot, settle e freeze. | Virada/contradição ("mas…"), troca de protagonista, antes→depois. | Chegada com overshoot **f68/150 (45%)**, settle f74 (49%), freeze f108 (72%). SIM: `from + 0,453·dur`. |
| 05 | **KanadaPerspectiveSnap** | Painel entra numa perspectiva extrema e "estala" para o plano com streaks de velocidade e linhas de foco. | Impacto, revelação seca, "toma". | Snap em **f20/120 (17%)**. SIM: `from + 20` (frame cru). |
| 06 | **LetterformZoom** | Zoom gigante numa letra/palavra que vira uma placa técnica com números; depois a palavra "viva" entra. | Foco técnico, destacar um número/palavra-chave. | Push máximo **f86/150 (57%)**; palavra viva f124 (83%). SIM: `from + 86` ou `from + 124` (frame cru). |
| 07 | **BeforeAfterSliderScrub** | Slider antes/depois é arrastado rápido pela imagem, com squish e blur. | Comparação, "antes × depois", prova visual. | Scrub rápido **f8–18 do nativo 65 (12–28%)**. SIM: proporcional (nativo 65). |
| 08 | **BottomPushStackWipe** | Capítulos empilham e empurram a tela de baixo para cima, um por vez, com speed blur. | Sequência/lista, progressão ascendente, "e tem mais". | 3º push **f110–136/170 (65–80%)**. SIM: `from + 0,72·dur`. |
| 09 | **CircleMatchIris** | Círculo/avatar vira íris, expande num anel e abre um painel de resultado com stats. | Revelação por expansão, resultado/aprovação. | Expansão **f47–75/165 (28–45%)**; stats f88+ (53%+). SIM: `from + 0,37·dur`. |
| 10 | **GradientTransition** | Três climas de gradiente (linear → radial → cônico) em crossfade contínuo. | Transição/virada de clima, ponte entre ideias. | Crossfades em **f62 e f125/200 (31% e 62%)**. SIM (atmosférico): 2 janelas. |
| 11 | **BarnDoorSplit** | Portas racham, deslizam e abrem com feixe de luz; stats contam no novo palco. | Revelação "antes/depois", abrir o novo mundo. | Slide **f40–64/150 (27–43%)**. SIM: `from + 0,35·dur`. |
| 12 | **InkBleedReveal** | Gota de tinta cai e sangra revelando a nova imagem atrás do papel. | Revelação orgânica, "deixa eu te mostrar", troca de cena. | Frente de tinta cruza o palco **f40–60/130 (31–46%)**; assenta f98 (75%). PARCIAL: pico é intervalo (mirar o início do sangramento). |
| 13 | **GlitchDisplace** | Faixas RGB rasgam e deslocam a imagem até o corte para a cena nova. | Alarme/erro/atenção, "espera…", choque. | Corte **f54/135 (40%)**. SIM: `from + 54` (frame cru). |
| 14 | **ThemeSweepToggle** | UI de semana: ponteiro clica o toggle, o tema noturno varre a tela e as luzes acendem. | Prova técnica, mudança de estado, "acende". | Luzes **f76–96/140 (54–69%)**. SIM: `from + 76` (frame cru). |
| 15 | **BlindsSlice** | Página vira em persianas: cada lâmina gira em sequência com mola. | Virar página/capítulo, revelar em camadas. | Última lâmina assenta **≈f70/132 (53%)**. SIM: `from + 70` (frame cru). |
| 16 | **AvatarBracketCarousel** | Quatro avatares/modos trocam dentro de um bracket com mola. | Opções/modos, variedade, "escolhe um". | Trocas em **24%, 46% e 68%** da duração. SIM: cada troca é um pico (`from + %·dur`). |
| 17 | **BeatStepListThemeCycle** | Palavra-pílula troca no ritmo e o tema inteiro muda a cada batida. | Lista de benefícios, ritmo falado, enumeração. | Batidas **f30/48/66/84/102 de 140 (21–73%)**. SIM: 1 batida por palavra. |
| 18 | **CardFlipReveal** | Três cards viram 194° com overshoot, escalonados, revelando números. | Provas/números, "3 motivos". | Pousos **≈f42/54/66/150 (28/36/44%)**. SIM: escalonado. |
| 19 | **HitCounter** | Slots caem de cima a cada "hit", o dano sobe, anéis explodem e o tempo congela no impacto. | Combo de vantagens, enumeração com impacto. | Hits **f32/62/92/176 (18/35/52%)**. SIM: 1 hit por palavra. |
| 20 | **ComicPanelSplit** | Painéis de quadrinho se separam com abertura de diafragma, legendas pop e expansão final. | Hero de produto com energia de HQ. | Expansão **f64–80/120 (53–67%)**. SIM: `from + 0,60·dur`. |
| 21 | **ScanlineAnnotateFocus** | Linha de scan desce um mock de navegador e anota alvos um a um. | Foco técnico, auditoria, "olha aqui". | Último alvo **≈f80/150 (53%)**; "done" +8. SIM: `from + 80` (frame cru). |
| 22 | **Basic3DScene** | Voo de câmera 3D ao redor de um card de produto, com hop entre poses. | Showcase 3D do produto, "no ar", profundidade. | Chegadas **f64/128/190/225 (28/57/84%)**. SIM: `from + 0,844·dur` (3ª chegada). |
| 23 | **OscilloscopeStreamV2** | Waveform corre e congela num pico com tag de valor. | Prova de sinal/dados, "medido", tecnicidade. | Freeze **f104–118/165 (63–72%)**. SIM: `from + 0,63·dur`. |
| 24 | **CountdownArcScatter** | Números espalham num arco, o ponteiro varre e o número-herói trava. | Contagem/velocidade, "5 segundos", urgência. | Varredura do ponteiro **f32–52/100 (32–52%)**. SIM: `from + 0,32·dur`. |
| 25 | **DatavizLandscapeOpen** | Câmera voa por uma paisagem de dados 3D; linhas/árvores crescem e pins entram. | Visão geral, crescimento, "o mundo abre". | Pins finais **f88–128/180 (49–71%)**; glow do horizonte f110–150 (61–83%). SIM (fim): `from + 0,7·dur`. |
| 26 | **DrawSvgTrace** | Card de UI se desenha em traço SVG e as barras sobem. | Construção técnica, "feito assim", blueprint. | Traço completa **f50/132 (38%)**; barras f50–72. SIM: `from + 0,38·dur`. |
| 27 | **NeonFrameForerun** | Moldura neon se traça e acende em camadas ao redor de um painel com métricas. | "LEDs acendem", tech premium, luz. | Acendimento **f24–80/140 (17–57%)**, mais forte f40–60 (29–43%). SIM: `from + 0,36·dur`. |
| 28 | **BulletTimeFreezeOrbit** | O tempo congela e a câmera orbita um painel de barras; depois retoma. | Pausa dramática, "presta atenção nisso". | Freeze **f40–48/170 (24–28%)**; retoma f100–108 (59–64%). SIM: `from + 44` (frame cru). |
| 29 | **BezierSourceConvergeMerge** | Linhas bezier convergem e se fundem num ponto; badge pop; apaga e pana para o título. | Convergência/síntese, "tudo leva a isso". | Merge **t=0,72 (72%)**. SIM: `from + 0,72·dur`. |
| 30 | **GlowOrbAmbient** | Orbs de glow derivam atrás de um card de vidro com equalizador. | Clima premium/ambiente, "fica com ele". | Card entra **f8–34/170 (5–20%)**; maré desacelera f115+ (68%+). PARCIAL: é leito ambiente — usar como camada, pico = assentamento. |

## Notas de direção

- **Efeitos de 1 pico forte** (melhores para cravar palavra): CrashZoomReal, KanadaPerspectiveSnap,
  SakugaTimingShift, GlitchDisplace, BarnDoorSplit, NeonFrameForerun, OscilloscopeStreamV2,
  BulletTimeFreezeOrbit.
- **Efeitos de múltiplos picos** (melhores para enumerar benefícios): HitCounter, CardFlipReveal,
  BeatStepListThemeCycle, Basic3DScene, AvatarBracketCarousel.
- **Efeitos de leito/atmosfera** (nunca protagonistas): GlowOrbAmbient, GradientTransition,
  DatavizLandscapeOpen.
- Todos aceitam `duracaoFrames` e `larguraPalco/alturaPalco`: o pico é sempre reposicionável via
  `from` + `duracaoFrames` (ou só `from`, nos de frame cru).
