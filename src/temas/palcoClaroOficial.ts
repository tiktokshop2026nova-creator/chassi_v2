/**
 * Palco claro oficial do tema `claroColorido` do Chassi 1.
 *
 * Base copiada de:
 *   motor_vendas_v2/src/temas/palcos.ts
 *   PALCOS_POR_TEMA.claroColorido.palco_claro (linhas 526-629)
 *
 * Acabamento editorial v8: o quadriculado fino oficial foi mantido intacto
 * (`gridPerspectiva`: corRgb, opacidades e celulaPx) e o fundo agora combina com
 * um degradê radial suave de estúdio (#FFFFFF no centro -> #E6E9EF nas bordas)
 * em todos os Beats 02..08, dando unidade visual ao miolo claro.
 */
export const PALCO_CLARO_OFICIAL = {
  nome: 'palco_claro',
  fundoBase: '#F2F4F7',
  gradienteBase:
    'radial-gradient(ellipse 92% 84% at 50% 46%, #FFFFFF 0%, #F4F6F9 58%, #E6E9EF 100%)',
  vinhetaBorda:
    'radial-gradient(ellipse 86% 80% at 50% 50%, transparent 58%, rgba(15, 23, 42, 0.05) 100%)',
  luzAmbiente: {
    ativo: false,
    esquerdaCor: '245, 244, 240',
    direitaCor: '245, 244, 240',
    direitaOpacidadeBase: 0,
    esquerdaOpacidadeBase: 0,
  },
  feixesDiagonais: {
    ativo: true,
    opacidade: 0.22,
    corRgb: '255, 255, 255',
  },
  gridPerspectiva: {
    ativo: true,
    horizontePct: 55,
    corRgb: '71, 85, 105',
    opacidadeMenor: 0.09,
    opacidadeMaior: 0.16,
    celulaPx: 56,
    derivaPxPorSegundo: 1.5,
  },
  brilhoSemantico: {
    opacidade: 0.22,
    transicaoFrames: 12,
    cores: {
      erro: '#EF4444',
      controle: '#10B981',
      atencao: '#F59E0B',
    },
    corPorCena: {
      objeto_mira: '#EF4444',
      medidor_progresso: '#F59E0B',
      confronto_duplo: '#94A3B8',
      semana_acumulo: '#EF4444',
      dois_tempos_foco: '#10B981',
    },
  },
  sombraContato: {
    cor: 'rgba(15, 23, 42, 0.26)',
    blurPx: 16,
    dropShadowPng: 'drop-shadow(0 14px 20px rgba(15, 23, 42, 0.22))',
    dropShadowColher:
      'contrast(1.06) drop-shadow(0 12px 16px rgba(15, 23, 42, 0.22))',
  },
  tipografia: {
    textoPrincipalCor: '#0F172A',
    subtituloCor: '#1E293B',
    textoSombra: '0 4px 12px rgba(15, 23, 42, 0.12)',
  },
  placaVidro: {
    ativa: false,
    fundo: 'transparent',
    borda: 'transparent',
    sombra: 'none',
    blurPx: 0,
    larguraPct: 0.8,
  },
  pedestal: {
    ativo: false,
    largura: 860,
    altura: 300,
    top: 522,
    gradiente: 'none',
    bordaSuperior: 'none',
    bordaLateral: 'none',
    bordaInferior: 'none',
    sombra: 'none',
    reflexoGradiente: 'none',
    sombraContatoColher: 'rgba(15, 23, 42, 0.24)',
    sombraContatoBlurPx: 14,
    haloCheiaCorRgb: '15, 23, 42',
    haloRasaCorRgb: '239, 68, 68',
    haloOpacidade: 0,
  },
  pilulaRotulo: {
    cheiaFundo: '#FFFFFF',
    cheiaBorda: '#2563EB',
    cheiaTexto: '#0F172A',
    cheiaSombra: '0 6px 16px rgba(15, 23, 42, 0.09)',
    rasaFundo: '#FFFFFF',
    rasaBorda: '#EF4444',
    rasaTexto: '#B91C1C',
    rasaSombra: '0 6px 16px rgba(15, 23, 42, 0.09)',
    sombra: '0 6px 16px rgba(15, 23, 42, 0.09)',
    largura: 176,
    altura: 58,
    fontFamily: 'anton',
    fontWeight: 400,
  },
  miraOlho: {
    anelExterno: 'rgba(37, 99, 235, 0.34)',
    ticks: 'rgba(15, 23, 42, 0.38)',
    anelInterno: 'rgba(239, 68, 68, 0.45)',
    miraNormal: '#2563EB',
    miraAlerta: '#EF4444',
  },
} as const;

export type PalcoClaroOficial = typeof PALCO_CLARO_OFICIAL;
