import React from 'react';
import {EASE, EfeitoBaseProps, FONT, PalcoEfeito, alpha, clamp01, mix, ramp, useProgresso} from './_shared';

/**
 * Medidor redondo vivo (estilo velocimetro/termometro): tres estagios reais
 * por prop e o ponteiro varre BATEU -> ABSORVEU -> VOA ao longo do beat,
 * acendendo o estagio ativo. Zero numeros aleatorios, zero texto de template.
 */
export interface CountdownArcScatterProps extends EfeitoBaseProps {
  /** Rótulos dos três marcos, da esquerda para a direita. */
  marcos?: string[];
  /** Frame relativo ao início do efeito em que o ponteiro cruza o marco central. */
  travaFrame?: number;
}

const ARC = 800;
const CX = 960;
const CY = 1150;
const MARCO_ANGULOS = [-28, 0, 28];
const deg = Math.PI / 180;

/** BATEU (vermelho) -> ABSORVEU (verde, no meio) -> VOA (azul). */
const CORES_ESTAGIO = ['#EF4444', '#10B981', '#2563EB'] as const;

const polar = (a: number, r: number) => ({x: CX + Math.sin(a * deg) * r, y: CY - Math.cos(a * deg) * r});

export const CountdownArcScatter: React.FC<CountdownArcScatterProps> = ({
  marcos = ['BATEU', 'ABSORVEU', 'VOA'],
  travaFrame = 45,
  duracaoFrames = 99,
  corDestaque = '#10B981',
  corFundo = '#07090E',
  larguraPalco = 1080,
  alturaPalco = 960,
  tema,
}) => {
  const {frame, dur} = useProgresso(duracaoFrames);
  const f = Math.min(frame, dur - 1);
  const stageScale = Math.min(larguraPalco / 1920, alturaPalco / 1080);
  const claro = tema === 'claro';
  const gid = React.useId().replace(/[^a-zA-Z0-9]/g, '');

  const entrada = ramp(f, 0, 14, EASE.out);
  const saida = 1 - ramp(f, dur - 10, 10, EASE.exit);
  const u = clamp01(f / Math.max(1, dur - 1));

  // Varredura encenada: segura em BATEU, cruza ABSORVEU (verde) no travaFrame e termina em VOA.
  const uC = clamp01(travaFrame / Math.max(1, dur - 1));
  const uSaiEsq = Math.max(0.08, uC - 0.32);
  const uSaiCentro = Math.min(0.94, uC + 0.10);
  const uChegaDir = Math.min(0.98, uSaiCentro + (1 - uSaiCentro) * 0.75);
  const trecho = (u0: number, u1: number, a0: number, a1: number) =>
    mix(a0, a1, EASE.smooth(clamp01((u - u0) / Math.max(1e-6, u1 - u0))));
  const rot =
    u < uSaiEsq
      ? MARCO_ANGULOS[0]
      : u < uC
        ? trecho(uSaiEsq, uC, MARCO_ANGULOS[0], MARCO_ANGULOS[1])
        : u < uSaiCentro
          ? MARCO_ANGULOS[1]
          : u < uChegaDir
            ? trecho(uSaiCentro, uChegaDir, MARCO_ANGULOS[1], MARCO_ANGULOS[2])
            : MARCO_ANGULOS[2];

  // Estágio ativo acompanha o ponteiro (destaque varre os 3 ao longo do beat).
  const ativo = rot < -14 ? 0 : rot < 14 ? 1 : 2;
  const corAtiva = CORES_ESTAGIO[ativo];
  const pulso = 1 + 0.05 * Math.sin(f * 0.42);

  const tinta = claro ? '#0F172A' : '#EDF2F7';
  const tinta2 = claro ? 'rgba(15,23,42,0.62)' : 'rgba(237,242,247,0.62)';

  const arcoPath = (a0: number, a1: number, r: number): string => {
    const p0 = polar(a0, r);
    const p1 = polar(a1, r);
    const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
    const sweep = a1 > a0 ? 1 : 0;
    return `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A ${r} ${r} 0 ${large} ${sweep} ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  };

  const ticks = Array.from({length: 61}, (_, k) => (k - 30) * 1.4);
  const segmentos = [
    {a0: -41, a1: -15.5, cor: CORES_ESTAGIO[0]},
    {a0: -14.5, a1: 14.5, cor: CORES_ESTAGIO[1]},
    {a0: 15.5, a1: 41, cor: CORES_ESTAGIO[2]},
  ];

  return (
    <PalcoEfeito corFundo={corFundo} larguraPalco={larguraPalco} alturaPalco={alturaPalco} paddingHorizontal={0}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 1920,
          height: 1080,
          transform: `translate(-50%, -50%) scale(${(stageScale * (1 + 0.008 * ramp(f, 0, dur, EASE.smooth))).toFixed(4)})`,
          transformOrigin: 'center center',
          overflow: 'hidden',
          fontFamily: FONT.sans,
          opacity: saida,
        }}
      >
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
          <defs>
            <radialGradient id={`brilho-${gid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={corAtiva} stopOpacity={claro ? 0.13 : 0.2} />
              <stop offset="74%" stopColor={corAtiva} stopOpacity={0} />
            </radialGradient>
          </defs>
          <ellipse cx={960} cy={670} rx={998} ry={497} fill={`url(#brilho-${gid})`} />

          {/* Trilho do medidor */}
          <path
            d={arcoPath(-42, 42, ARC)}
            fill="none"
            stroke={claro ? 'rgba(15, 23, 42, 0.10)' : 'rgba(255, 255, 255, 0.10)'}
            strokeWidth={36}
            strokeLinecap="round"
            opacity={entrada}
          />

          {/* 3 estágios coloridos: vermelho, verde no meio, azul */}
          {segmentos.map((s, i) => (
            <path
              key={i}
              d={arcoPath(s.a0, s.a1, ARC)}
              fill="none"
              stroke={s.cor}
              strokeWidth={30}
              strokeLinecap="butt"
              opacity={entrada * (ativo === i ? 1 : 0.62)}
              style={{filter: `drop-shadow(0 0 ${ativo === i ? 20 : 8}px ${alpha(s.cor, ativo === i ? 0.9 : 0.4)})`}}
            />
          ))}

          {/* Ticks fixos do mostrador, acesos perto do ponteiro */}
          {ticks.map((ta, k) => {
            const dist = Math.abs(ta - rot);
            const op = entrada * (0.16 + 0.6 * Math.max(0, 1 - dist / 16));
            if (op < 0.03) return null;
            const r1 = ARC - 34;
            const r2 = r1 - (k % 6 === 0 ? 28 : 14);
            const p1 = polar(ta, r1);
            const p2 = polar(ta, r2);
            const corTick = ta < -14 ? CORES_ESTAGIO[0] : ta < 14 ? CORES_ESTAGIO[1] : CORES_ESTAGIO[2];
            return (
              <line
                key={k}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={dist < 16 ? corTick : tinta}
                strokeOpacity={op}
                strokeWidth={k % 6 === 0 ? 3.5 : 1.6}
                strokeLinecap="round"
              />
            );
          })}

          {/* Ponteiro vivo (nunca travado) */}
          {(() => {
            const tip = polar(rot, ARC - 46);
            const base = polar(rot, ARC - 150);
            const lado = 19;
            const p2 = {x: base.x - Math.cos(rot * deg) * lado, y: base.y - Math.sin(rot * deg) * lado};
            const p3 = {x: base.x + Math.cos(rot * deg) * lado, y: base.y + Math.sin(rot * deg) * lado};
            return (
              <g opacity={entrada}>
                <polygon
                  points={`${tip.x},${tip.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`}
                  fill={corAtiva}
                  style={{filter: `drop-shadow(0 0 18px ${alpha(corAtiva, 0.95)})`}}
                />
                <circle cx={base.x} cy={base.y} r={11} fill={corAtiva} opacity={0.9} />
                <circle cx={tip.x} cy={tip.y} r={9} fill="#FFFFFF" opacity={0.95} />
              </g>
            );
          })()}

          {/* Faixa de varredura logo atrás do ponteiro */}
          <path
            d={arcoPath(rot - 9, rot, ARC - 2)}
            fill="none"
            stroke={alpha(corAtiva, claro ? 0.26 : 0.2)}
            strokeWidth={46}
            strokeLinecap="round"
            opacity={entrada}
          />

          {/* Marcos: pílula sólida no estágio ativo, branca nos demais */}
          {MARCO_ANGULOS.map((a, i) => {
            const p = polar(a, ARC);
            const pl = polar(a, ARC + 118);
            const on = ativo === i;
            const rotulo = marcos[i] ?? '';
            const fs = on ? 54 : 46;
            const padX = on ? 46 : 34;
            const corEstagio = CORES_ESTAGIO[i];
            // Pílula dimensionada ao texto; o rótulo inteiro é UM único <text>
            // (nada de letra por letra): o kerning nativo fecha BATEU/ABSORVEU/VOA.
            const larguraPilula = Math.max(
              on ? 360 : 220,
              Math.round(rotulo.length * fs * 0.64 + padX * 2),
            );
            const fundoPilula = on ? corEstagio : claro ? '#FFFFFF' : 'rgba(255,255,255,0.07)';
            const corTexto = on ? '#FFFFFF' : claro ? '#0F172A' : tinta2;
            return (
              <g key={i} opacity={entrada}>
                <circle cx={p.x} cy={p.y} r={on ? 13 * pulso : 8} fill={corEstagio} opacity={on ? 1 : 0.55} />
                {on && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={(34 + 12 * (pulso - 1) * 10).toFixed(1)}
                    fill="none"
                    stroke={corEstagio}
                    strokeWidth={3}
                    opacity={0.55}
                  />
                )}
                <g transform={`translate(${pl.x.toFixed(2)} ${pl.y.toFixed(2)}) scale(${on ? pulso.toFixed(3) : 1})`}>
                  <rect
                    x={-larguraPilula / 2}
                    y={-48}
                    width={larguraPilula}
                    height={96}
                    rx={48}
                    fill={fundoPilula}
                    stroke={on ? alpha('#FFFFFF', 0.42) : claro ? alpha(corEstagio, 0.45) : alpha(tinta, 0.16)}
                    strokeWidth={on ? 2.5 : 1.5}
                    style={on ? {filter: `drop-shadow(0 0 20px ${alpha(corEstagio, 0.6)})`} : undefined}
                  />
                  <text
                    x={0}
                    y={Math.round(fs * 0.35)}
                    textAnchor="middle"
                    fontFamily={FONT.sans}
                    fontWeight={800}
                    fontSize={fs}
                    fill={corTexto}
                    letterSpacing="0.02em"
                    style={{whiteSpace: 'nowrap'}}
                  >
                    {rotulo}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>
    </PalcoEfeito>
  );
};
