import React from 'react';
import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import {Basic3DScene} from './efeitos/Basic3DScene';
import {NeonFrameForerun} from './efeitos/NeonFrameForerun';
import {SakugaTimingShift} from './efeitos/SakugaTimingShift';

/**
 * Chassi 2.0 - Sinergia (1080x1920 @ 30fps, 330 frames = 11s).
 * Layout 50/50 com cards de borderRadius 28 sobre #07090E, paleta escura unificada
 * e headline limpa recuada ~90px do topo (sem colisão com os PNGs).
 * Cortes exatos: 0-107 | 107-215 | 215-330, casados com os primeiros 11s da locução.
 * Picos cravados: Sakuga f63 (PILOTA) · Basic3D f198 (TOQUE) · Neon f248-264 (ACENDEM).
 */
const FPS = 30;

const MARGEM = 28;
const GAP = 22;
const LARGURA_CARD = 1080 - MARGEM * 2; // 1024
const ALTURA_CARD = (1920 - MARGEM * 2 - GAP) / 2; // 921
const Y_TOPO = MARGEM;
const Y_BASE = MARGEM + ALTURA_CARD + GAP;

/** Faixa reservada da headline: recuo de ~90px + altura de 1 linha + respiro. */
const HEADLINE_TOP = 90;
const MEDIA_TOP = 236;
const MEDIA_H = ALTURA_CARD - MEDIA_TOP;

const BEAT_01 = {from: 0, dur: 107};
const BEAT_02 = {from: 107, dur: 108};
const BEAT_03 = {from: 215, dur: 115};

const ASSETS = 'assets/aviao_drone_v2';
const TAKE_GANCHO = `${ASSETS}/takes/copy_03519B6A-52C5-4043-957A-ADBB02F54237.mov`;
const TAKE_VOO = `${ASSETS}/takes/copy_BCAFE136-E728-423F-BD85-A9332DE37ABA.mov`;

const FUNDO = '#07090E';
const CARTAO = '#0B0E15';
const AZUL = '#2563EB';
const VERDE = '#10B981';

const Card: React.FC<{y: number; children: React.ReactNode}> = ({y, children}) => (
  <div
    style={{
      position: 'absolute',
      left: MARGEM,
      top: y,
      width: LARGURA_CARD,
      height: ALTURA_CARD,
      borderRadius: 28,
      border: '1px solid rgba(255,255,255,0.10)',
      overflow: 'hidden',
      background: CARTAO,
      boxShadow: '0 28px 80px rgba(0,0,0,0.55)',
    }}
  >
    {children}
  </div>
);

/** Brilho de acento por trás do palco - preenche os frames mortos sem texto. */
const Acento: React.FC<{cor: string}> = ({cor}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      background: `radial-gradient(ellipse 72% 52% at 50% 32%, ${cor}24 0%, rgba(7,9,14,0) 70%)`,
      pointerEvents: 'none',
    }}
  />
);

/** Palco dos efeitos: sempre o mesmo retângulo, abaixo da headline - zero colisão. */
const MediaZone: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      right: 0,
      top: MEDIA_TOP,
      height: MEDIA_H,
      overflow: 'hidden',
    }}
  >
    {children}
  </div>
);

/** Headline limpa: sem tarja, branco puro + 1 palavra no acento do beat. */
const Headline: React.FC<{
  partes: Array<{texto: string; destaque?: boolean}>;
  corAcento: string;
  /** Antecipa a entrada em N frames (0 = entrada padrão). */
  avancoEntrada?: number;
}> = ({partes, corAcento, avancoEntrada = 0}) => {
  const frame = useCurrentFrame();
  const fe = frame + avancoEntrada;
  const p = spring({frame: fe, fps: FPS, config: {damping: 200, mass: 0.62, stiffness: 130}});
  const opacidade = interpolate(fe, [0, 9], [0, 1], {extrapolateRight: 'clamp'});
  const deslocY = interpolate(p, [0, 1], [26, 0]);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: HEADLINE_TOP,
        padding: '0 46px',
        boxSizing: 'border-box',
        opacity: opacidade,
        transform: `translateY(${deslocY.toFixed(2)}px)`,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
          fontWeight: 900,
          fontSize: 76,
          lineHeight: 1.02,
          letterSpacing: '-0.035em',
          whiteSpace: 'nowrap',
          color: '#FFFFFF',
          textShadow: '0 6px 28px rgba(0,0,0,0.5)',
        }}
      >
        {partes.map((parte, i) => (
          <span key={i} style={{color: parte.destaque ? corAcento : '#FFFFFF'}}>
            {parte.texto}
          </span>
        ))}
      </div>
    </div>
  );
};

const Take: React.FC<{src: string; startFrom: number; endAt?: number}> = ({
  src,
  startFrom,
  endAt,
}) => (
  <OffthreadVideo
    src={staticFile(src)}
    startFrom={startFrom}
    {...(endAt === undefined ? {} : {endAt})}
    muted
    style={{width: '100%', height: '100%', objectFit: 'cover'}}
  />
);

export const ChassiV2Sinergia: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: FUNDO,
      fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
    }}
  >
    {/* ================= CARD SUPERIOR - DIRECAO ================= */}
    {/* Beat 01 (0-107): QUEM PILOTA É VOCÊ - Sakuga desde f0, HIT cravado em f63 */}
    <Sequence from={BEAT_01.from} durationInFrames={BEAT_01.dur}>
      <Card y={Y_TOPO}>
        <Acento cor={AZUL} />
        <MediaZone>
          <SakugaTimingShift
            duracaoFrames={BEAT_01.dur}
            picoFrame={63}
            larguraPalco={LARGURA_CARD}
            alturaPalco={MEDIA_H}
            corFundo={CARTAO}
            corDestaque={AZUL}
            imagemSrc={`${ASSETS}/produto_q1.png`}
          />
        </MediaZone>
        <Headline
          partes={[{texto: 'QUEM PILOTA É '}, {texto: 'VOCÊ', destaque: true}]}
          corAcento={AZUL}
        />
      </Card>
    </Sequence>

    {/* Beat 02 (107-215): 1 TOQUE → NO AR - Basic3D, 3ª pose em f198 */}
    <Sequence from={BEAT_02.from} durationInFrames={BEAT_02.dur}>
      <Card y={Y_TOPO}>
        <Acento cor={VERDE} />
        <MediaZone>
          <Basic3DScene
            duracaoFrames={BEAT_02.dur}
            larguraPalco={LARGURA_CARD}
            alturaPalco={MEDIA_H}
            corFundo={CARTAO}
            corDestaque={VERDE}
            imagemSrc={`${ASSETS}/painelA_q1.png`}
          />
        </MediaZone>
        <Headline
          partes={[{texto: '1 TOQUE → '}, {texto: 'NO AR', destaque: true}]}
          corAcento={VERDE}
        />
      </Card>
    </Sequence>

    {/* Beat 03 (215-330): IMPOSSÍVEL LARGAR - Neon aceso em f248-264 */}
    <Sequence from={BEAT_03.from} durationInFrames={BEAT_03.dur}>
      <Card y={Y_TOPO}>
        <Acento cor={AZUL} />
        <MediaZone>
          <NeonFrameForerun
            duracaoFrames={BEAT_03.dur}
            larguraPalco={LARGURA_CARD}
            alturaPalco={MEDIA_H}
            corFundo={CARTAO}
            corDestaque={AZUL}
            imagemSrc={`${ASSETS}/painelA_q2.png`}
          />
        </MediaZone>
        <Headline
          partes={[{texto: 'IMPOSSÍVEL '}, {texto: 'LARGAR', destaque: true}]}
          corAcento={AZUL}
          avancoEntrada={10}
        />
      </Card>
    </Sequence>

    {/* ================= CARD INFERIOR (TAKES REAIS) ================= */}
    <Sequence from={BEAT_01.from} durationInFrames={BEAT_01.dur}>
      <Card y={Y_BASE}>
        <Take src={TAKE_GANCHO} startFrom={0} />
      </Card>
    </Sequence>

    <Sequence from={BEAT_02.from} durationInFrames={BEAT_02.dur}>
      <Card y={Y_BASE}>
        <Take src={TAKE_VOO} startFrom={370} endAt={478} />
      </Card>
    </Sequence>

    <Sequence from={BEAT_03.from} durationInFrames={BEAT_03.dur}>
      <Card y={Y_BASE}>
        <Take src={TAKE_VOO} startFrom={887} endAt={1002} />
      </Card>
    </Sequence>

    {/* Locução oficial - primeiros 11s (0-330f) */}
    <Audio src={staticFile(`${ASSETS}/locucao.mp3`)} />
  </AbsoluteFill>
);
