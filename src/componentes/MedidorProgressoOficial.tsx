import React from 'react';
import {Easing, Img, interpolate, interpolateColors, staticFile} from 'remotion';
import {EfeitoBaseProps, PalcoEfeito, useProgresso} from '../efeitos/_shared';

/**
 * MEDIDOR DE PROGRESSO OFICIAL (Chassi 1).
 *
 * Cópia literal do bloco `medidor_progresso` de
 * `motor_vendas_v2/src/layouts/ChassiRaioX.tsx`:
 * componente `RenderizadorCenaMedidorProgresso` (linhas 2048-2667, 620 linhas).
 *
 * O que foi preservado sem reescrever:
 * - PNG oficial do medidor + geometria do ponteiro (rInner/rMid/rOuter, cyOffset);
 * - ponteiro único animado SEG -> TER -> QUA, com recoil, kick e onda de impacto;
 * - destaques de zona no arco, hastes das tags, pílulas marcadoras e varredura especular;
 * - curvas de chegada, flutuação e pulso copiadas de `src/presets/movimentos.tsx`.
 *
 * Únicas adaptações de encaixe (nada de redesenho):
 * - sem o título interno da cena (a headline do beat já vive na safe-zone do Diretor);
 * - geometria da cena oficial do avião (`produtos/aviao_drone_v2/dados.ts`) inline;
 * - 3 marcos alimentados por prop (BATEU / ABSORVEU / VOA) e pílula dimensionada
 *   ao texto para nunca cortar letra (whiteSpace: nowrap mantido).
 */

// ============================================================================
// HELPERS COPIADOS LITERALMENTE DE motor_vendas_v2/src/presets/movimentos.tsx
// ============================================================================

const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const EASE_OUT_CUBIC_V6 = Easing.out(Easing.cubic);
const EASE_IN_OUT_QUAD_V6 = Easing.inOut(Easing.quad);

interface ChegadaLateralPreset {
  readonly duracao: number;
  readonly overshoot: number;
  readonly xInicial: number;
  readonly xPico: number;
  readonly escalaInicial: number;
  readonly escalaPico: number;
  readonly fadeFrames: number;
}

interface ChegadaVerticalPreset {
  readonly duracao: number;
  readonly overshoot: number;
  readonly yInicial: number;
  readonly yPico: number;
  readonly escalaInicial: number;
  readonly escalaPico: number;
  readonly fadeFrames: number;
  readonly opacidadeInicial?: number;
}

interface ChegadaEscalaPreset {
  readonly duracao: number;
  readonly overshoot: number;
  readonly escalaInicial: number;
  readonly escalaPico: number;
  readonly fadeFrames: number;
}

/** Recorte literal de MOVIMENTOS_V6_PRESETS (apenas as chaves usadas pelo medidor). */
const PRESETS_MEDIDOR = {
  chegadaImpactoBateDireita: {
    duracao: 7,
    overshoot: 0.07,
    xInicial: 220,
    xPico: -14,
    escalaInicial: 1.28,
    escalaPico: 1.07,
    fadeFrames: 2,
  } satisfies ChegadaLateralPreset,
  chegadaVerticalQuedaCurta: {
    duracao: 8,
    overshoot: 0.06,
    yInicial: -110,
    yPico: 8,
    escalaInicial: 1,
    escalaPico: 1,
    fadeFrames: 2,
  } satisfies ChegadaVerticalPreset,
  chegadaVerticalSubidaCurta: {
    duracao: 8,
    overshoot: 0.06,
    yInicial: 42,
    yPico: -4,
    escalaInicial: 1,
    escalaPico: 1,
    fadeFrames: 3,
  } satisfies ChegadaVerticalPreset,
  chegadaTagQuedaMedidor: {
    duracao: 8,
    overshoot: 0.08,
    yInicial: -64,
    yPico: 6,
    escalaInicial: 0.86,
    escalaPico: 1.07,
    fadeFrames: 2,
  } satisfies ChegadaVerticalPreset,
  chegadaPonteiroMedidor: {
    duracao: 8,
    overshoot: 0.08,
    escalaInicial: 0.88,
    escalaPico: 1.06,
    fadeFrames: 3,
  } satisfies ChegadaEscalaPreset,
  pulsoSuavePadrao: {
    tagAlerta: {freq: 0.24, amp: 0.045},
    haloAlerta: {freq: 0.25, amp: 0.35, base: 0.65},
    flutuacaoMedidor: {freq: 0.1, amp: 3},
    tremorPonteiroAlerta: {freq: 0.85, amp: 0.65},
  },
} as const;

/** Curva de entrada física com overshoot curto (6% a 8%) e assentamento limpo. */
const progressoComOvershoot = (
  frame: number,
  inicio: number,
  duracao: number,
  overshoot = 0.07,
): number => {
  const local = frame - inicio;
  if (local <= 0) return 0;
  if (local >= duracao) return 1;
  const tPico = Math.max(1, Math.round(duracao * 0.68));
  if (local <= tPico) {
    const p = interpolate(local, [0, tPico], [0, 1], {
      ...CLAMP,
      easing: EASE_OUT_CUBIC_V6,
    });
    return p * (1 + overshoot);
  }
  return interpolate(local, [tPico, duracao], [1 + overshoot, 1], {
    ...CLAMP,
    easing: EASE_IN_OUT_QUAD_V6,
  });
};

/** Chegada lateral (esquerda/direita) com overshoot 6-8%. */
const calcularChegadaLateral = (
  frame: number,
  inicio: number,
  preset: ChegadaLateralPreset,
): {x: number; scale: number; opacity: number} => {
  const p = progressoComOvershoot(frame, inicio, preset.duracao, preset.overshoot);
  const topo = 1 + preset.overshoot;
  return {
    x: interpolate(p, [0, 1, topo], [preset.xInicial, 0, preset.xPico], CLAMP),
    scale: interpolate(p, [0, 1, topo], [preset.escalaInicial, 1, preset.escalaPico], CLAMP),
    opacity:
      preset.fadeFrames > 0
        ? interpolate(frame, [inicio, inicio + preset.fadeFrames], [0, 1], CLAMP)
        : frame >= inicio
          ? 1
          : 0,
  };
};

/** Chegada vertical (queda do alto ou subida da base) com overshoot 6-8%. */
const calcularChegadaVertical = (
  frame: number,
  inicio: number,
  preset: ChegadaVerticalPreset,
): {y: number; scale: number; opacity: number} => {
  const p = progressoComOvershoot(frame, inicio, preset.duracao, preset.overshoot);
  const topo = 1 + preset.overshoot;
  const opInicial = preset.opacidadeInicial ?? 0;
  return {
    y: interpolate(p, [0, 1, topo], [preset.yInicial, 0, preset.yPico], CLAMP),
    scale: interpolate(p, [0, 1, topo], [preset.escalaInicial, 1, preset.escalaPico], CLAMP),
    opacity:
      preset.fadeFrames > 0
        ? interpolate(frame, [inicio, inicio + preset.fadeFrames], [opInicial, 1], CLAMP)
        : frame >= inicio
          ? 1
          : 0,
  };
};

/** Entrada por impacto de escala (carimbo / trava / vidro) com overshoot curto. */
const calcularChegadaEscala = (
  frame: number,
  inicio: number,
  preset: ChegadaEscalaPreset,
): {scale: number; opacity: number} => {
  const p = progressoComOvershoot(frame, inicio, preset.duracao, preset.overshoot);
  const topo = 1 + preset.overshoot;
  return {
    scale:
      frame >= inicio
        ? interpolate(p, [0, 1, topo], [preset.escalaInicial, 1, preset.escalaPico], CLAMP)
        : 0,
    opacity:
      preset.fadeFrames > 0
        ? interpolate(frame, [inicio, inicio + preset.fadeFrames], [0, 1], CLAMP)
        : frame >= inicio
          ? 1
          : 0,
  };
};

/** Pulso senoidal determinístico suave. */
const calcularPulsoSuave = (
  frame: number,
  inicio: number,
  freq: number,
  amp: number,
  base = 1,
): number => {
  if (frame < inicio) return base;
  return base + Math.sin((frame - inicio) * freq) * amp;
};

/** Flutuação vertical contínua determinística. */
const calcularFlutuacao = (
  frame: number,
  inicio: number,
  freq: number,
  amp: number,
  usarCosseno = false,
): number => {
  const delta = frame - inicio;
  return (usarCosseno ? Math.cos(delta * freq) : Math.sin(delta * freq)) * amp;
};

/** Revelação direcional determinística via clipPath. */
const calcularRevelacaoClipPath = (
  frame: number,
  inicio: number,
  duracao: number,
  direcao: 'esquerda_direita' | 'cima_baixo' = 'esquerda_direita',
): {progresso: number; clipPath: string} => {
  const progresso = interpolate(frame, [inicio, inicio + Math.max(1, duracao)], [0, 1], {
    ...CLAMP,
    easing: EASE_OUT_CUBIC_V6,
  });
  const clipPath =
    direcao === 'esquerda_direita'
      ? `inset(0 ${(1 - progresso) * 100}% 0 0)`
      : `inset(${progresso * 100}% 0 0 0)`;
  return {progresso, clipPath};
};

/** Varredura especular deslizante sobre medidor ou placa. */
const calcularVarreduraBrilho = (
  frame: number,
  inicio: number,
  duracao = 20,
): {xPct: number; opacity: number} => {
  const fim = inicio + Math.max(1, duracao);
  const xPct = interpolate(frame, [inicio, fim], [-18, 112], CLAMP);
  const opacity =
    interpolate(frame, [inicio, inicio + 4], [0, 0.85], CLAMP) *
    interpolate(frame, [fim - 5, fim], [1, 0], CLAMP);
  return {xPct, opacity};
};

// ============================================================================
// DADOS OFICIAIS (geometria da cena do avião + tema claro do Chassi 1)
// ============================================================================

interface MedidorOficialConfig {
  src: string;
  largura: number;
  refLargura: number;
  refAltura: number;
  top: number;
  cyOffset: number;
  rInner: number;
  rMid: number;
  rOuter: number;
  frameReveal: number;
  duracaoReveal: number;
  frameBrilho: number;
  duracaoBrilho: number;
}

interface MarcadorMedidorLocal {
  rotulo: string;
  frameInicio: number;
  degInicial: number;
  degAlvo: number;
  degDuracao: number;
  x: number;
  y: number;
  cor: string;
  corFundo: string;
  corBorda: string;
  corTexto: string;
  alerta?: boolean;
  frameTremorApos?: number;
}

/** Geometria literal da cena `medidor_progresso` do avião (dados.ts) - PNG oficial da balança. */
const MEDIDOR_OFICIAL: MedidorOficialConfig = {
  src: 'assets/aviao_drone_v2/medidor.png',
  largura: 920,
  refLargura: 773,
  refAltura: 257,
  top: 584,
  cyOffset: 581.5,
  rInner: 415,
  rMid: 504.7,
  rOuter: 586,
  frameReveal: 3,
  duracaoReveal: 16,
  frameBrilho: 22,
  duracaoBrilho: 18,
};

/** Tokens de sombra do palco claro oficial do Chassi 1. */
const TEMA_CLARO_OFICIAL = {
  sombraContato: {
    cor: 'rgba(15, 23, 42, 0.28)',
    blurPx: 18,
    dropShadowPng: 'drop-shadow(0 14px 22px rgba(15, 23, 42, 0.24))',
  },
} as const;

const FONTE_MEDIDOR = 'Anton, "Arial Narrow", Impact, sans-serif';
const LARGURA_OFICIAL = 1080;
const SPLIT_Y_OFICIAL = 960;

// ============================================================================
// RENDERIZADOR COPIADO DO CHASSI 1 (linhas 2048-2667)
// ============================================================================

const RenderizadorMedidorOficial: React.FC<{
  frame: number;
  medidor: MedidorOficialConfig;
  marcadores: readonly MarcadorMedidorLocal[];
}> = ({frame, medidor, marcadores}) => {
  const largura = LARGURA_OFICIAL;
  const splitY = SPLIT_Y_OFICIAL;
  const presets = PRESETS_MEDIDOR;
  const pulsoCfg = presets.pulsoSuavePadrao;
  const tema = TEMA_CLARO_OFICIAL;

  const reveal = calcularRevelacaoClipPath(
    frame,
    medidor.frameReveal,
    medidor.duracaoReveal,
    'esquerda_direita',
  );
  const pMed = progressoComOvershoot(frame, medidor.frameReveal, 12, 0.06);
  const medScale = interpolate(pMed, [0, 1, 1.06], [0.95, 1, 1.04], CLAMP);
  const medFloatY = calcularFlutuacao(
    frame,
    medidor.frameReveal,
    pulsoCfg.flutuacaoMedidor.freq,
    pulsoCfg.flutuacaoMedidor.amp,
  );
  const brilho = calcularVarreduraBrilho(frame, medidor.frameBrilho, medidor.duracaoBrilho);

  // Ângulo contínuo do ponteiro animado: começa no primeiro marco, passa pelo
  // central e crava no último (mesma mecânica oficial SEG -> TER -> QUA).
  const m0 = marcadores[0];
  const m1 = marcadores[1];
  const m2 = marcadores[2];
  const degSeg = m0?.degAlvo ?? -28;
  const degTer = m1?.degAlvo ?? 0;
  const degQua = m2?.degAlvo ?? 28;
  const inicioSeg = m0?.frameInicio ?? medidor.frameReveal + 10;
  const inicioTer = m1?.frameInicio ?? inicioSeg + 15;
  const inicioQua = m2?.frameInicio ?? inicioTer + 16;

  let degPonteiro = degSeg - 8;
  if (frame < inicioTer - 6) {
    degPonteiro = interpolate(
      frame,
      [medidor.frameReveal, inicioSeg + 2],
      [degSeg - 8, degSeg],
      {...CLAMP, easing: Easing.out(Easing.cubic)},
    );
  } else if (frame < inicioQua - 5) {
    degPonteiro = interpolate(
      frame,
      [inicioTer - 6, inicioTer + 2],
      [degSeg, degTer],
      {...CLAMP, easing: Easing.inOut(Easing.cubic)},
    );
  } else if (frame <= inicioQua + 4) {
    degPonteiro = interpolate(
      frame,
      [inicioQua - 5, inicioQua, inicioQua + 4],
      [degTer, degQua + 4.5, degQua + 1],
      {...CLAMP, easing: Easing.out(Easing.cubic)},
    );
  } else {
    degPonteiro = degQua + 1 + Math.sin((frame - (inicioQua + 4)) * 0.85) * 1.35;
  }

  const corPonteiro = interpolateColors(
    degPonteiro,
    [degSeg, degTer, degQua],
    [m0?.cor ?? '#10B981', m1?.cor ?? '#F59E0B', m2?.cor ?? '#EF4444'],
  );

  // Recoil leve do próprio medidor nos marcos + impacto rápido ao bater no último
  let medOscDeg = 0;
  let medKickScale = 1;
  if (m0 && frame >= m0.frameInicio) {
    medOscDeg += interpolate(
      frame,
      [m0.frameInicio, m0.frameInicio + 6, m0.frameInicio + 14],
      [0, -1.6, -0.6],
      {...CLAMP, easing: Easing.out(Easing.cubic)},
    );
    medKickScale *= interpolate(
      frame,
      [m0.frameInicio, m0.frameInicio + 4, m0.frameInicio + 10],
      [1, 1.018, 1],
      CLAMP,
    );
  }
  if (m1 && frame >= m1.frameInicio) {
    medOscDeg += interpolate(
      frame,
      [m1.frameInicio, m1.frameInicio + 6, m1.frameInicio + 14],
      [0, 1.5, 0.8],
      {...CLAMP, easing: Easing.out(Easing.cubic)},
    );
    medKickScale *= interpolate(
      frame,
      [m1.frameInicio, m1.frameInicio + 4, m1.frameInicio + 10],
      [1, 1.02, 1],
      CLAMP,
    );
  }
  if (m2 && frame >= m2.frameInicio) {
    medOscDeg += interpolate(
      frame,
      [m2.frameInicio, m2.frameInicio + 4, m2.frameInicio + 11],
      [0, 2.8, 1.2],
      {...CLAMP, easing: Easing.out(Easing.cubic)},
    );
    medKickScale *= interpolate(
      frame,
      [m2.frameInicio, m2.frameInicio + 3, m2.frameInicio + 10],
      [1, 1.045, 1],
      CLAMP,
    );
    if (m2.frameTremorApos !== undefined && frame > m2.frameTremorApos) {
      medOscDeg +=
        Math.sin((frame - m2.frameTremorApos) * pulsoCfg.tremorPonteiroAlerta.freq) * 0.9;
    }
  }

  // Shake leve local no momento em que o ponteiro crava no último marco
  const quaImpactShake =
    m2 && frame >= m2.frameInicio && frame < m2.frameInicio + 8
      ? {
          x:
            Math.sin((frame - m2.frameInicio + 1) * 2.9) *
            9 *
            interpolate(frame, [m2.frameInicio, m2.frameInicio + 8], [1, 0], CLAMP),
          y:
            Math.cos((frame - m2.frameInicio + 1) * 3.4) *
            7 *
            interpolate(frame, [m2.frameInicio, m2.frameInicio + 8], [1, 0], CLAMP),
        }
      : {x: 0, y: 0};
  const quaImpactFlashT = m2
    ? interpolate(frame, [m2.frameInicio, m2.frameInicio + 12], [0, 1], CLAMP)
    : 1;
  const quaImpactEmAndamento = Boolean(
    m2 && frame >= m2.frameInicio && frame <= m2.frameInicio + 12,
  );

  const medW = medidor.largura;
  const medH = Math.round((medW * medidor.refAltura) / medidor.refLargura);
  const medLeft = (largura - medW) / 2;
  const medTop = medidor.top;
  const medScaleGeom = medW / medidor.refLargura;
  const medCx = largura / 2;
  const medCy = medTop + medidor.cyOffset * medScaleGeom;
  const rInner = medidor.rInner * medScaleGeom;
  const rMid = medidor.rMid * medScaleGeom;
  const rOuter = medidor.rOuter * medScaleGeom;

  const pontoArco = (deg: number, r: number): {x: number; y: number} => {
    const rad = (deg * Math.PI) / 180;
    return {x: medCx + r * Math.sin(rad), y: medCy - r * Math.cos(rad)};
  };

  // Geometria do ponteiro animado único percorrendo os 3 marcos
  const pontRad = (degPonteiro * Math.PI) / 180;
  const pontNx = Math.sin(pontRad);
  const pontNy = -Math.cos(pontRad);
  const pontTx = Math.cos(pontRad);
  const pontTy = Math.sin(pontRad);
  const rBasePont = rInner - 20 * medScaleGeom;
  const rTipPont = rOuter - 8 * medScaleGeom;
  const pBasePont = {
    x: medCx + pontNx * rBasePont,
    y: medCy + pontNy * rBasePont + medFloatY,
  };
  const pTipPont = {
    x: medCx + pontNx * rTipPont,
    y: medCy + pontNy * rTipPont + medFloatY,
  };
  const pOmbroL = {x: pBasePont.x - pontTx * 13, y: pBasePont.y - pontTy * 13};
  const pOmbroR = {x: pBasePont.x + pontTx * 13, y: pBasePont.y + pontTy * 13};
  const pMidL = {
    x: medCx + pontNx * (rMid + 22) - pontTx * 6,
    y: medCy + pontNy * (rMid + 22) - pontTy * 6 + medFloatY,
  };
  const pMidR = {
    x: medCx + pontNx * (rMid + 22) + pontTx * 6,
    y: medCy + pontNy * (rMid + 22) + pontTy * 6 + medFloatY,
  };
  const ponteiroOp = interpolate(
    frame,
    [medidor.frameReveal + 4, medidor.frameReveal + 12],
    [0, 1],
    CLAMP,
  );
  const pontoImpactoQua = pontoArco(degQua, rMid);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: largura,
        height: splitY,
        transform: `translate(${quaImpactShake.x}px, ${quaImpactShake.y}px)`,
      }}
    >
      {/* Sombras de contato sob o medidor */}
      <div
        style={{
          position: 'absolute',
          left: medLeft + 135,
          top: medTop + medH - 22,
          width: 240,
          height: 36,
          borderRadius: '50%',
          transform: 'translateX(-50%)',
          opacity: reveal.progresso,
          backgroundColor: tema.sombraContato.cor,
          filter: `blur(${tema.sombraContato.blurPx}px)`,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: medLeft + medW - 135,
          top: medTop + medH - 22,
          width: 240,
          height: 36,
          borderRadius: '50%',
          transform: 'translateX(-50%)',
          opacity: reveal.progresso,
          backgroundColor: tema.sombraContato.cor,
          filter: `blur(${tema.sombraContato.blurPx}px)`,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: medTop + medH - 16,
          width: 760,
          height: 36,
          borderRadius: '50%',
          transform: 'translateX(-50%)',
          opacity: reveal.progresso * 0.55,
          backgroundColor: tema.sombraContato.cor,
          filter: `blur(${tema.sombraContato.blurPx}px)`,
          pointerEvents: 'none',
        }}
      />

      {/* Medidor PNG original (único ponteiro) com oscilação limpa e varredura especular */}
      <div
        style={{
          position: 'absolute',
          left: medLeft,
          top: medTop,
          width: medW,
          height: medH,
          transform: `translateY(${medFloatY}px) rotate(${medOscDeg}deg) scale(${medScale * medKickScale})`,
          transformOrigin: '50% 88%',
          clipPath: reveal.clipPath,
          WebkitClipPath: reveal.clipPath,
        }}
      >
        <Img
          src={staticFile(medidor.src)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            filter: tema.sombraContato.dropShadowPng,
          }}
        />
        {brilho.opacity > 0.01 ? (
          <div
            style={{
              position: 'absolute',
              left: `${brilho.xPct}%`,
              top: '-15%',
              width: 140,
              height: '130%',
              transform: 'skewX(-22deg)',
              opacity: brilho.opacity,
              background:
                'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.52) 50%, rgba(255,255,255,0) 100%)',
              pointerEvents: 'none',
            }}
          />
        ) : null}
      </div>

      {/* Destaques de zona no arco e hastes limpas das tags (sem ponteiros duplicados) */}
      {marcadores.map((m, idx) => {
        if (frame < m.frameInicio) return null;
        const proximoInicio =
          idx + 1 < marcadores.length ? marcadores[idx + 1].frameInicio : Infinity;
        const ativo = frame >= m.frameInicio && frame < proximoInicio;
        const zonaPos = pontoArco(m.degAlvo, rMid);
        const zonePulse = ativo
          ? calcularPulsoSuave(frame, m.frameInicio, 0.25, 0.14, 0.92)
          : 0.45;
        return (
          <div
            key={`zona-destaque-${m.rotulo}`}
            style={{
              position: 'absolute',
              left: zonaPos.x,
              top: zonaPos.y + medFloatY,
              width: ativo ? 160 : 110,
              height: ativo ? 160 : 110,
              borderRadius: '50%',
              transform: `translate(-50%, -50%) scale(${zonePulse})`,
              background: `radial-gradient(circle, ${m.cor}55 0%, ${m.cor}18 48%, transparent 74%)`,
              pointerEvents: 'none',
              zIndex: 3,
            }}
          />
        );
      })}

      <svg
        width={largura}
        height={splitY}
        viewBox={`0 0 ${largura} ${splitY}`}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          pointerEvents: 'none',
          zIndex: 4,
        }}
      >
        {marcadores.map((m, idx) => {
          if (frame < m.frameInicio) return null;
          const pontChegada = calcularChegadaEscala(
            frame,
            m.frameInicio,
            presets.chegadaPonteiroMedidor,
          );
          const proximoInicio =
            idx + 1 < marcadores.length ? marcadores[idx + 1].frameInicio : Infinity;
          const ativo = frame >= m.frameInicio && frame < proximoInicio;
          const alvoArco = pontoArco(m.degAlvo, rOuter);
          const alvoSeta = {x: alvoArco.x, y: alvoArco.y + medFloatY - 6};
          const inicioHaste = {x: m.x, y: m.y + 36};

          return (
            <g
              key={`haste-tag-${m.rotulo}`}
              opacity={pontChegada.opacity * (ativo ? 1 : 0.55)}
            >
              <line
                x1={inicioHaste.x}
                y1={inicioHaste.y}
                x2={alvoSeta.x}
                y2={alvoSeta.y}
                stroke={m.cor}
                strokeWidth={ativo ? 3.5 : 2.2}
                strokeLinecap="round"
                strokeDasharray={ativo ? undefined : '4 4'}
              />
              <circle
                cx={alvoSeta.x}
                cy={alvoSeta.y}
                r={ativo ? 6.5 : 4.5}
                fill={m.cor}
                stroke="#FFFFFF"
                strokeWidth={2}
              />
            </g>
          );
        })}

        {/* Ponteiro animado único: percorre os 3 estágios do beat */}
        {ponteiroOp > 0.01 ? (
          <g opacity={ponteiroOp}>
            <polygon
              points={`${pTipPont.x},${pTipPont.y + 5} ${pMidR.x},${pMidR.y + 5} ${pOmbroR.x},${pOmbroR.y + 5} ${pOmbroL.x},${pOmbroL.y + 5} ${pMidL.x},${pMidL.y + 5}`}
              fill="rgba(15, 23, 42, 0.30)"
            />
            <polygon
              points={`${pTipPont.x},${pTipPont.y} ${pMidR.x},${pMidR.y} ${pOmbroR.x},${pOmbroR.y} ${pOmbroL.x},${pOmbroL.y} ${pMidL.x},${pMidL.y}`}
              fill="#0F172A"
              stroke="#FFFFFF"
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            <line
              x1={medCx + pontNx * (rBasePont + 14)}
              y1={medCy + pontNy * (rBasePont + 14) + medFloatY}
              x2={medCx + pontNx * (rTipPont - 10)}
              y2={medCy + pontNy * (rTipPont - 10) + medFloatY}
              stroke={corPonteiro}
              strokeWidth={6.5}
              strokeLinecap="round"
            />
            <circle
              cx={pBasePont.x}
              cy={pBasePont.y}
              r={frame >= inicioQua ? 17 : 15}
              fill="#FFFFFF"
              stroke="#0F172A"
              strokeWidth={4}
            />
            <circle cx={pBasePont.x} cy={pBasePont.y} r={7} fill={corPonteiro} />
          </g>
        ) : null}

        {/* Onda de choque no arco ao cravar no último marco */}
        {quaImpactEmAndamento ? (
          <circle
            cx={pontoImpactoQua.x}
            cy={pontoImpactoQua.y + medFloatY}
            r={28 + quaImpactFlashT * 88}
            fill="none"
            stroke="#EF4444"
            strokeWidth={4.5}
            opacity={(1 - quaImpactFlashT) * 0.85}
          />
        ) : null}
      </svg>

      {/* Pílulas marcadoras */}
      {marcadores.map((m, idx) => {
        if (frame < m.frameInicio) return null;
        const proximoInicio =
          idx + 1 < marcadores.length ? marcadores[idx + 1].frameInicio : Infinity;
        const ativo = frame >= m.frameInicio && frame < proximoInicio;
        const tagChegada = calcularChegadaVertical(
          frame,
          m.frameInicio,
          presets.chegadaTagQuedaMedidor,
        );
        const pulsoAlerta =
          m.alerta && frame >= m.frameInicio + 6
            ? calcularPulsoSuave(
                frame,
                m.frameInicio,
                pulsoCfg.tagAlerta.freq,
                pulsoCfg.tagAlerta.amp,
              )
            : ativo
              ? 1.03
              : 0.96;
        const pulsoHalo = m.alerta
          ? calcularPulsoSuave(
              frame,
              m.frameInicio,
              pulsoCfg.haloAlerta.freq,
              pulsoCfg.haloAlerta.amp,
              pulsoCfg.haloAlerta.base,
            )
          : 0;
        const flashQua = m.alerta
          ? interpolate(
              frame,
              [m.frameInicio, m.frameInicio + 3, m.frameInicio + 12],
              [0, 1, 0],
              CLAMP,
            )
          : 0;

        // Pílula dimensionada ao texto: nowrap nunca é cortado no celular.
        const larguraPilula = Math.max(170, Math.round(m.rotulo.length * 27 + 56));

        return (
          <React.Fragment key={`tag-${m.rotulo}`}>
            {m.alerta ? (
              <div
                style={{
                  position: 'absolute',
                  left: m.x,
                  top: m.y,
                  width: 280,
                  height: 280,
                  borderRadius: '50%',
                  transform: `translate(-50%, -50%) scale(${0.96 + pulsoHalo * 0.22 + flashQua * 0.26})`,
                  opacity: tagChegada.opacity * Math.min(1, pulsoHalo + flashQua * 0.45),
                  background:
                    'radial-gradient(circle, rgba(239, 68, 68, 0.62) 0%, rgba(239, 68, 68, 0.22) 52%, transparent 74%)',
                  pointerEvents: 'none',
                  zIndex: 3,
                }}
              />
            ) : null}
            <div
              style={{
                position: 'absolute',
                left: m.x,
                top: m.y,
                width: larguraPilula,
                height: 72,
                opacity: tagChegada.opacity * (ativo || m.alerta ? 1 : 0.78),
                transform: `translate(-50%, -50%) translateY(${tagChegada.y}px) scale(${tagChegada.scale * pulsoAlerta * (1 + flashQua * 0.08)})`,
                transformOrigin: '50% 100%',
                zIndex: m.alerta ? 6 : ativo ? 6 : 5,
                borderRadius: 16,
                background: m.corFundo,
                border: `2.5px solid ${flashQua > 0.1 ? '#FECACA' : m.corBorda}`,
                boxShadow: m.alerta
                  ? `0 0 ${38 + Math.round(flashQua * 38)}px rgba(239, 68, 68, ${0.76 + flashQua * 0.24}), 0 0 ${14 + Math.round(flashQua * 20)}px rgba(255, 255, 255, ${0.25 + flashQua * 0.55}), 0 10px 22px rgba(15, 23, 42, 0.24)`
                  : ativo
                    ? `0 0 22px ${m.cor}55, 0 10px 22px rgba(15, 23, 42, 0.20)`
                    : '0 8px 16px rgba(15, 23, 42, 0.14)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxSizing: 'border-box',
                overflow: 'hidden',
              }}
            >
              {flashQua > 0.02 ? (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background:
                      'radial-gradient(circle, rgba(255,255,255,0.75) 0%, rgba(254,202,202,0.35) 60%, transparent 100%)',
                    opacity: flashQua * 0.65,
                    pointerEvents: 'none',
                  }}
                />
              ) : null}
              <span
                style={{
                  position: 'relative',
                  color: m.corTexto,
                  fontFamily: FONTE_MEDIDOR,
                  fontSize: 50,
                  fontWeight: 400,
                  lineHeight: 1,
                  letterSpacing: 1.8,
                  whiteSpace: 'nowrap',
                }}
              >
                {m.rotulo}
              </span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

// ============================================================================
// ADAPTADOR DO DIRETOR v3.2
// ============================================================================

export interface MedidorProgressoOficialProps extends EfeitoBaseProps {
  /** Rótulos dos 3 estágios, na ordem em que o ponteiro os percorre. */
  marcos?: string[];
}

/** Estilo oficial de cada marco: 1º vermelho (impacto), 2º verde (absorção), 3º azul (voo). */
const ESTILO_MARCO = [
  {
    cor: '#EF4444',
    corFundo: 'linear-gradient(180deg, #FF4444 0%, #EF4444 55%, #DC2626 100%)',
    corBorda: '#991B1B',
    corTexto: '#FFFFFF',
  },
  {
    cor: '#10B981',
    corFundo: 'linear-gradient(180deg, #34D399 0%, #10B981 55%, #059669 100%)',
    corBorda: '#047857',
    corTexto: '#FFFFFF',
  },
  {
    cor: '#2563EB',
    corFundo: 'linear-gradient(180deg, #60A5FA 0%, #2563EB 55%, #1D4ED8 100%)',
    corBorda: '#1E40AF',
    corTexto: '#FFFFFF',
  },
] as const;

const POSICAO_MARCO = [
  {x: 215, y: 530, deg: -28},
  {x: 540, y: 470, deg: 0},
  {x: 865, y: 530, deg: 28},
] as const;

/**
 * Frames dos 3 estágios em sequência ao longo do beat.
 * v8: progressão acelerada para `VOA` completar (tag + impacto) e permanecer
 * aceso por >= 12-15 frames antes do corte para o CTA.
 */
export const FRACAO_MARCO = [0.09, 0.36, 0.64] as const;

const construirMarcadores = (marcos: string[], dur: number): MarcadorMedidorLocal[] =>
  marcos.slice(0, 3).map((rotulo, i) => ({
    rotulo,
    frameInicio: Math.round(dur * FRACAO_MARCO[i]),
    degInicial: i === 0 ? -38 : POSICAO_MARCO[i - 1].deg,
    degAlvo: POSICAO_MARCO[i].deg,
    degDuracao: 7,
    x: POSICAO_MARCO[i].x,
    y: POSICAO_MARCO[i].y,
    ...ESTILO_MARCO[i],
  }));

export const MedidorProgressoOficial: React.FC<MedidorProgressoOficialProps> = ({
  marcos = ['BATEU', 'ABSORVEU', 'VOA'],
  duracaoFrames = 90,
  larguraPalco = 1024,
  alturaPalco = 685,
}) => {
  const {frame, dur} = useProgresso(duracaoFrames);
  const f = Math.min(frame, dur - 1);
  const marcadores = construirMarcadores(marcos, dur);

  // Encaixe no palco do Diretor: largura cheia e conteúdo CENTRADO de verdade.
  // O conteúdo real vai da tag mais alta (topo do marcador) à base do PNG do
  // medidor - centrar a caixa 960 inteira deixava um buraco branco no topo e
  // empurrava o medidor para cima da divisória do RAIO-X.
  const escala = larguraPalco / LARGURA_OFICIAL;
  const alturaEscalada = SPLIT_Y_OFICIAL * escala;
  const conteudoTopo = Math.min(...POSICAO_MARCO.map((p) => p.y)) - 40; // 430
  const conteudoBase =
    MEDIDOR_OFICIAL.top + (MEDIDOR_OFICIAL.largura * MEDIDOR_OFICIAL.refAltura) / MEDIDOR_OFICIAL.refLargura;
  const alturaConteudo = (conteudoBase - conteudoTopo) * escala;
  const topo =
    alturaEscalada <= alturaPalco
      ? (alturaPalco - alturaEscalada) / 2
      : (alturaPalco - alturaConteudo) / 2 - conteudoTopo * escala;

  return (
    <PalcoEfeito
      corFundo="transparent"
      larguraPalco={larguraPalco}
      alturaPalco={alturaPalco}
      paddingHorizontal={0}
    >
      <div
        style={{
          position: 'absolute',
          left: (larguraPalco - LARGURA_OFICIAL * escala) / 2,
          top: topo,
          width: LARGURA_OFICIAL,
          height: SPLIT_Y_OFICIAL,
          transform: `scale(${escala.toFixed(5)})`,
          transformOrigin: 'top left',
        }}
      >
        <RenderizadorMedidorOficial frame={f} medidor={MEDIDOR_OFICIAL} marcadores={marcadores} />
      </div>
    </PalcoEfeito>
  );
};
