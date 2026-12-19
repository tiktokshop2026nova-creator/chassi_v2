import React from 'react';
import {AbsoluteFill} from 'remotion';
import {EASE, EfeitoBaseProps, MidiaSegura, PalcoEfeito, alpha, bezier, clamp01, estiloDoCard, mix, ramp, useProgresso} from './_shared';

const NEON_B = '#60A5FA';
const PW = 1440;
const PH = 840;
const PAD = 22;
const easeFall = bezier(0.55, 0, 0.75, 0.95);

export interface NeonFrameForerunProps extends EfeitoBaseProps {
  /** PNG que acende dentro da moldura neon. */
  imagemSrc?: string;
  /** Só desenha a moldura neon (sem fundo opaco e sem mídia interna) - para compor sobre outra camada. */
  soMoldura?: boolean;
  /** Multiplicador de presença do PNG (1 = padrão; >1 aproxima sem mexer no resto). */
  escalaMidia?: number;
  /** Início do push-in contínuo (frame 0 do beat). */
  zoomDe?: number;
  /** Fim do push-in contínuo (último frame do beat). */
  zoomAte?: number;
  /** Frame do pico da fala: micro-shake curto sincronizado com o SFX seco do leitor. */
  picoFrame?: number;
  /** Cantoneiras de mira + linhas curtas de distância em vermelho de alerta, fechando no zoom. */
  alerta?: boolean;
  /** Proporção (largura/altura) do PNG, para a mira abraçar a mídia desenhada. */
  aspectoMidia?: number;
}

/**
 * Mira de alerta/proximidade: 4 cantoneiras abertas + linhas curtas de distância
 * (sem caixa fechada, sem card e sem texto). A folga fecha suavemente durante o zoom.
 */
const MiraAlerta: React.FC<{
  centroX: number;
  centroY: number;
  meiaLargura: number;
  meiaAltura: number;
  folga: number;
  progresso: number;
  frame: number;
  cor: string;
}> = ({centroX, centroY, meiaLargura, meiaAltura, folga, progresso, frame, cor}) => {
  const entrada = ramp(frame, 0, 12, EASE.out);
  const pulso = 0.72 + 0.28 * Math.sin(frame * 0.22);
  const opacidade = entrada * pulso;
  const braco = mix(28, 19, progresso);
  const comprimentoLinha = mix(32, 15, progresso);
  const cantos = [
    {sx: -1, sy: -1},
    {sx: 1, sy: -1},
    {sx: -1, sy: 1},
    {sx: 1, sy: 1},
  ];
  const bordas = [
    {x: -1, y: 0},
    {x: 1, y: 0},
    {x: 0, y: -1},
    {x: 0, y: 1},
  ];
  return (
    <>
      {cantos.map(({sx, sy}, i) => (
        <div
          key={`canto-${i}`}
          style={{
            position: 'absolute',
            left: centroX + sx * (meiaLargura + folga) - (sx > 0 ? braco : 0),
            top: centroY + sy * (meiaAltura + folga) - (sy > 0 ? braco : 0),
            width: braco,
            height: braco,
            borderLeft: sx < 0 ? `2.5px solid ${cor}` : undefined,
            borderTop: sy < 0 ? `2.5px solid ${cor}` : undefined,
            borderRight: sx > 0 ? `2.5px solid ${cor}` : undefined,
            borderBottom: sy > 0 ? `2.5px solid ${cor}` : undefined,
            opacity: opacidade,
            boxShadow: `0 0 12px ${alpha(cor, 0.35)}`,
          }}
        />
      ))}
      {bordas.map(({x, y}, i) => {
        const horizontal = y === 0;
        const ancoraX = centroX + x * (meiaLargura + folga);
        const ancoraY = centroY + y * (meiaAltura + folga);
        const linhaX = horizontal ? (x > 0 ? ancoraX : ancoraX - comprimentoLinha) : ancoraX;
        const linhaY = horizontal ? ancoraY : y > 0 ? ancoraY : ancoraY - comprimentoLinha;
        const pontaX = horizontal ? (x > 0 ? ancoraX + comprimentoLinha : ancoraX - comprimentoLinha) : ancoraX;
        const pontaY = horizontal ? ancoraY : y > 0 ? ancoraY + comprimentoLinha : ancoraY - comprimentoLinha;
        return (
          <React.Fragment key={`borda-${i}`}>
            <div
              style={{
                position: 'absolute',
                left: linhaX,
                top: linhaY - 1,
                width: horizontal ? comprimentoLinha : 2,
                height: horizontal ? 2 : comprimentoLinha,
                backgroundColor: cor,
                opacity: opacidade * 0.85,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: pontaX - (horizontal ? 1 : 7),
                top: pontaY - (horizontal ? 7 : 1),
                width: horizontal ? 2 : 14,
                height: horizontal ? 14 : 2,
                backgroundColor: cor,
                opacity: opacidade * 0.7,
              }}
            />
          </React.Fragment>
        );
      })}
    </>
  );
};

export const NeonFrameForerun: React.FC<NeonFrameForerunProps> = ({
  imagemSrc,
  soMoldura = false,
  escalaMidia = 1,
  zoomDe = 1,
  zoomAte = 1,
  picoFrame,
  alerta = false,
  aspectoMidia = 1,
  duracaoFrames = 140,
  corDestaque = '#2563EB',
  corFundo = '#07090E',
  larguraPalco = 1080,
  alturaPalco = 960,
  tema,
  card,
  corCard,
}) => {
  const {dur, frame} = useProgresso(duracaoFrames);
  const f = (frame / dur) * 140;
  const gid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const claro = tema === 'claro';
  const tematico = tema !== undefined;
  // Contrato do card: 'nenhum' remove a moldura retangular e mantém só o PNG em movimento.
  const estiloCard = estiloDoCard(card, corCard);
  const semMoldura = card === 'nenhum';

  // Traço e PNG entram juntos desde os primeiros frames (sem centro vazio de ~0,5s).
  const trace = ramp(f, 1, 18, EASE.swift);
  // PNG já abre sólido e nítido desde o primeiro frame do beat (sem entrada lavada de ~0,3s).
  const midiaOn = 1;
  const lit = ramp(f, 10, 42, EASE.smooth);
  const camY = mix(-30, -10, ramp(f, 0, 96, EASE.out)) + 1.5 * ramp(f, 96, 44, EASE.smooth);
  const tunnelFade = 1 - ramp(f, 92, 32, EASE.out);
  const land = ramp(f, 0, 6, easeFall);
  const stageScale = Math.min(larguraPalco / 1920, alturaPalco / 1080);

  // Push-in contínuo do primeiro ao último frame do beat (linear, sem parar).
  const progressoContinuo = dur > 1 ? clamp01(frame / (dur - 1)) : 0;
  const zoomContinuo = mix(zoomDe, zoomAte, progressoContinuo);
  const escalaFinalMidia = (semMoldura ? 1.12 : 1) * escalaMidia * zoomContinuo;

  // Micro-shake curto no pico da fala: janela de ±6 frames, decai para zero.
  const janelaPico = picoFrame === undefined ? 0 : Math.max(0, 1 - Math.abs(frame - picoFrame) / 6);
  const deltaPico = frame - (picoFrame ?? 0);
  const shakePicoX = Math.sin(deltaPico * 5.4) * 9 * janelaPico;
  const shakePicoY = Math.cos(deltaPico * 6.3) * 6 * janelaPico;
  const shakePicoR = Math.sin(deltaPico * 4.7) * 1.4 * janelaPico;

  // Tremida de impacto do PNG solto (decai ao longo do beat).
  const impacto = Math.exp(-f / 15);
  const tremX = Math.sin(f * 2.35) * 11 * impacto;
  const tremY = Math.cos(f * 2.95) * 8 * impacto;
  const tremR = Math.sin(f * 1.75) * 2.2 * impacto;

  // Mira do Beat 05: abraça a mídia desenhada (contain) e fecha durante o zoom.
  const caixaMidiaW = PW - 4;
  const caixaMidiaH = PH - 4;
  const limitadaPelaAltura = aspectoMidia <= caixaMidiaW / caixaMidiaH;
  const midiaDesenhoW = limitadaPelaAltura ? caixaMidiaH * aspectoMidia : caixaMidiaW;
  const midiaDesenhoH = limitadaPelaAltura ? caixaMidiaH : caixaMidiaW / aspectoMidia;
  const meiaMidiaW = (midiaDesenhoW / 2) * escalaFinalMidia;
  const meiaMidiaH = (midiaDesenhoH / 2) * escalaFinalMidia;
  // Folga da mira em px do palco (fora do palco 3D), fechando durante o zoom.
  const folgaMira = mix(22, 7, progressoContinuo);

  const ecoA = claro ? '#1D4ED8' : NEON_B;
  const painelBg = claro ? '#FFFFFF' : '#0B0E15';

  return (
    <PalcoEfeito corFundo={soMoldura ? 'transparent' : corFundo} larguraPalco={larguraPalco} alturaPalco={alturaPalco} paddingHorizontal={0}>
      <div
        style={{
          position: 'absolute',
          left: (larguraPalco - 1920 * stageScale) / 2,
          top: (alturaPalco - 1080 * stageScale) / 2,
          width: 1920,
          height: 1080,
          transform: `scale(${stageScale.toFixed(4)})`,
          transformOrigin: 'top left',
          overflow: 'hidden',
          contain: 'layout paint',
          perspective: 1600,
        }}
      >
        <AbsoluteFill
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transformStyle: 'preserve-3d',
            transform: `rotateY(${camY.toFixed(2)}deg)`,
          }}
        >
          {/* Túnel de ecos neon */}
          {!semMoldura && [1, 2, 3, 4, 5].map((layerIdx) => {
            const on = ramp(f, 20 + layerIdx * 4, 12, EASE.out) * tunnelFade;
            if (on <= 0.01) return null;
            return (
              <div
                key={layerIdx}
                style={{
                  position: 'absolute',
                  width: PW + PAD * 2,
                  height: PH + PAD * 2,
                  borderRadius: 34,
                  border: `3px solid ${layerIdx % 2 === 0 ? ecoA : corDestaque}`,
                  boxShadow: `0 0 24px ${alpha(corDestaque, 0.4)}`,
                  transform: `translateZ(${-layerIdx * 160}px) scale(${(1 + layerIdx * 0.05).toFixed(2)})`,
                  opacity: on * (0.42 - layerIdx * 0.06),
                  pointerEvents: 'none',
                }}
              />
            );
          })}

          {/* Painel principal + moldura neon traçada */}
          <div style={{position: 'relative', width: PW, height: PH, transformStyle: 'preserve-3d'}}>
            {!semMoldura && (
              <svg
                width={PW + PAD * 2}
                height={PH + PAD * 2}
                style={{
                  position: 'absolute',
                  left: -PAD,
                  top: -PAD,
                  overflow: 'visible',
                  filter: claro ? `drop-shadow(0 0 16px ${alpha(corDestaque, 0.5)})` : undefined,
                }}
              >
                <defs>
                  <linearGradient id={`nf-${gid}`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={corDestaque} />
                    <stop offset="100%" stopColor={ecoA} />
                  </linearGradient>
                </defs>
                <rect
                  x={0}
                  y={0}
                  width={PW + PAD * 2}
                  height={PH + PAD * 2}
                  rx={32}
                  fill="none"
                  stroke={`url(#nf-${gid})`}
                  strokeWidth={claro ? 6 : 5}
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={1 - trace}
                />
              </svg>
            )}

            {/* Fundo do painel acendendo */}
            {!soMoldura && !semMoldura && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 26,
                  background: estiloCard ? estiloCard.background : painelBg,
                  border: estiloCard ? estiloCard.border : undefined,
                  opacity: lit,
                  boxShadow: estiloCard
                    ? estiloCard.boxShadow
                    : claro
                      ? '0 32px 70px rgba(15, 23, 42, 0.20)'
                      : '0 32px 80px rgba(0,0,0,0.55)',
                }}
              />
            )}
            {!semMoldura && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 26,
                  opacity: lit,
                  pointerEvents: 'none',
                }}
              >
                {/* Brilho interno em SVG (gradiente radial nativo - sem shorthand CSS de template). */}
                <svg
                  width="100%"
                  height="100%"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  style={{display: 'block'}}
                >
                  <defs>
                    <radialGradient id={`glow-${gid}`} cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor={corDestaque} stopOpacity={claro ? 0.1 : 0.24} />
                      <stop offset="76%" stopColor={corDestaque} stopOpacity={0} />
                    </radialGradient>
                  </defs>
                  <ellipse cx="50" cy="44" rx="72" ry="70" fill={`url(#glow-${gid})`} />
                </svg>
              </div>
            )}

            {/* Sombra de chão: elipse suave sob o PNG no palco claro (profundidade 3D, sem card) */}
            {tematico && claro && !soMoldura ? (
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: PH - 56,
                  width: 980,
                  height: 96,
                  transform: 'translateX(-50%)',
                  borderRadius: '50%',
                  background: 'rgba(15, 23, 42, 0.18)',
                  filter: 'blur(30px)',
                  pointerEvents: 'none',
                }}
              />
            ) : null}

            {/* Mídia pousando de dentro do túnel, já visível com o traço */}
            {!soMoldura && (
              <div
                style={{
                  position: 'absolute',
                  // Sem moldura (card 'nenhum'): o PNG ocupa a área útil inteira,
                  // no mesmo porte visual do caça do Beat 07.
                  inset: semMoldura ? 2 : 52,
                  transform: `translateZ(${mix(90, 0, land).toFixed(1)}px) translate(${(tremX + shakePicoX).toFixed(2)}px, ${(tremY + shakePicoY).toFixed(2)}px) rotate(${(tremR + shakePicoR).toFixed(2)}deg) scale(${escalaFinalMidia.toFixed(4)})`,
                  opacity: midiaOn,
                }}
              >
                {imagemSrc && (
                  <MidiaSegura
                    src={imagemSrc}
                    fallbackCor={corDestaque}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      filter: claro
                        ? `drop-shadow(0 22px 36px rgba(15, 23, 42, 0.26)) drop-shadow(0 0 28px ${alpha(corDestaque, 0.24)})`
                        : `drop-shadow(0 30px 50px rgba(0,0,0,0.55)) drop-shadow(0 0 34px ${alpha(corDestaque, 0.32)})`,
                    }}
                  />
                )}
              </div>
            )}

            {/* Cantos de acento */}
            {!semMoldura &&
              [
                {left: 8, top: 8, borderLeft: true, borderTop: true},
                {right: 8, top: 8, borderRight: true, borderTop: true},
                {left: 8, bottom: 8, borderLeft: true, borderBottom: true},
                {right: 8, bottom: 8, borderRight: true, borderBottom: true},
              ].map((c, i) => (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    width: 34,
                    height: 34,
                    left: c.left,
                    top: c.top,
                    right: c.right,
                    bottom: c.bottom,
                    borderLeft: c.borderLeft ? `3px solid ${corDestaque}` : undefined,
                    borderTop: c.borderTop ? `3px solid ${corDestaque}` : undefined,
                    borderRight: c.borderRight ? `3px solid ${corDestaque}` : undefined,
                    borderBottom: c.borderBottom ? `3px solid ${corDestaque}` : undefined,
                    opacity: lit * (tematico ? 1 : 0.9),
                  }}
                />
              ))}
          </div>
        </AbsoluteFill>
      </div>

      {/* Mira de alerta do Beat 05: fora do palco 3D, em coordenadas 2D do palco,
          para abraçar o PNG inteiro sem ser cortada pelo enquadramento interno. */}
      {alerta && semMoldura ? (
        <MiraAlerta
          centroX={larguraPalco / 2}
          centroY={alturaPalco / 2}
          meiaLargura={meiaMidiaW * stageScale * Math.cos((camY * Math.PI) / 180)}
          meiaAltura={meiaMidiaH * stageScale}
          folga={folgaMira}
          progresso={progressoContinuo}
          frame={frame}
          cor="#EF4444"
        />
      ) : null}
    </PalcoEfeito>
  );
};
