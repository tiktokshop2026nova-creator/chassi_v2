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
import {ComicPanelSplit} from './efeitos/ComicPanelSplit';
import {GradientTransition} from './efeitos/GradientTransition';
import {InkBleedReveal} from './efeitos/InkBleedReveal';
import {PaparazziFlash} from './efeitos/PaparazziFlash';

/**
 * Chassi 2.0 - Director's Cut (1080x1920 @ 30fps, 300 frames = 10s).
 * Método Minimal/Jobs: fundo #07090E, alto contraste tipográfico, espaço negativo
 * limpo, 1 ideia por cena e a mesma gramática visual (palco escuro + acento) nos 3 beats.
 * 100% determinístico.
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

const BEAT_01 = {from: 0, dur: 105};
const BEAT_02_ENTRADA = {from: 105, dur: 13};
const BEAT_02_REVELA = {from: 118, dur: 87};
const BEAT_03 = {from: 205, dur: 95};

const ASSETS = 'assets/aviao_drone_v2';
const TAKE_GANCHO = `${ASSETS}/takes/copy_03519B6A-52C5-4043-957A-ADBB02F54237.mov`;
const TAKE_VOO = `${ASSETS}/takes/copy_BCAFE136-E728-423F-BD85-A9332DE37ABA.mov`;

const FUNDO = '#07090E';
const CARTAO = '#0B0E15';
const AZUL_CACA = '#38BDF8';
const VERDE = '#22C55E';
const AZUL_MANCHE = '#3B82F6';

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
}> = ({partes, corAcento}) => {
  const frame = useCurrentFrame();
  const p = spring({frame, fps: FPS, config: {damping: 200, mass: 0.62, stiffness: 130}});
  const opacidade = interpolate(frame, [0, 9], [0, 1], {extrapolateRight: 'clamp'});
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

export const ChassiV2Director: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: FUNDO,
      fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
    }}
  >
    {/* ================= CARD SUPERIOR - DIRECAO ================= */}
    {/* Beat 01: QUEM PILOTA É VOCÊ - flash de estúdio sobre o caça Q1 */}
    <Sequence from={BEAT_01.from} durationInFrames={BEAT_01.dur}>
      <Card y={Y_TOPO}>
        <MediaZone>
          <PaparazziFlash
            duracaoFrames={BEAT_01.dur}
            larguraPalco={LARGURA_CARD}
            alturaPalco={MEDIA_H}
            corFundo={CARTAO}
            corDestaque={AZUL_CACA}
            imagemSrc={`${ASSETS}/produto_q1.png`}
          />
        </MediaZone>
        <Headline
          partes={[{texto: 'QUEM PILOTA É '}, {texto: 'VOCÊ', destaque: true}]}
          corAcento={AZUL_CACA}
        />
      </Card>
    </Sequence>

    {/* Ponte: varredura de gradiente no acento do próximo beat */}
    <Sequence from={BEAT_02_ENTRADA.from} durationInFrames={BEAT_02_ENTRADA.dur}>
      <Card y={Y_TOPO}>
        <MediaZone>
          <GradientTransition
            duracaoFrames={BEAT_02_ENTRADA.dur}
            larguraPalco={LARGURA_CARD}
            alturaPalco={MEDIA_H}
            corFundo={CARTAO}
            corDestaque={VERDE}
          />
        </MediaZone>
      </Card>
    </Sequence>

    {/* Beat 02: 1 TOQUE → NO AR - revelação por tinta sobre o botão verde 3D */}
    <Sequence from={BEAT_02_REVELA.from} durationInFrames={BEAT_02_REVELA.dur}>
      <Card y={Y_TOPO}>
        <MediaZone>
          <InkBleedReveal
            duracaoFrames={BEAT_02_REVELA.dur}
            larguraPalco={LARGURA_CARD}
            alturaPalco={MEDIA_H}
            corFundo={CARTAO}
            corFundoNovo={CARTAO}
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

    {/* Beat 03: IMPOSSÍVEL LARGAR - painéis diagonais sobre o manche azul 3D */}
    <Sequence from={BEAT_03.from} durationInFrames={BEAT_03.dur}>
      <Card y={Y_TOPO}>
        <MediaZone>
          <ComicPanelSplit
            duracaoFrames={BEAT_03.dur}
            larguraPalco={LARGURA_CARD}
            alturaPalco={MEDIA_H}
            corFundo={CARTAO}
            corDestaque={AZUL_MANCHE}
            imagemSrc={`${ASSETS}/painelA_q2.png`}
          />
        </MediaZone>
        <Headline
          partes={[{texto: 'IMPOSSÍVEL '}, {texto: 'LARGAR', destaque: true}]}
          corAcento={AZUL_MANCHE}
        />
      </Card>
    </Sequence>

    {/* ================= CARD INFERIOR (TAKES REAIS - INTACTO) ================= */}
    <Sequence from={BEAT_01.from} durationInFrames={BEAT_01.dur}>
      <Card y={Y_BASE}>
        <Take src={TAKE_GANCHO} startFrom={0} />
      </Card>
    </Sequence>

    <Sequence
      from={BEAT_02_ENTRADA.from}
      durationInFrames={BEAT_02_ENTRADA.dur + BEAT_02_REVELA.dur}
    >
      <Card y={Y_BASE}>
        <Take src={TAKE_VOO} startFrom={370} endAt={478} />
      </Card>
    </Sequence>

    <Sequence from={BEAT_03.from} durationInFrames={BEAT_03.dur}>
      <Card y={Y_BASE}>
        <Take src={TAKE_VOO} startFrom={887} endAt={1002} />
      </Card>
    </Sequence>

    {/* Locução oficial - primeiros 10s (0-300f) */}
    <Audio src={staticFile(`${ASSETS}/locucao.mp3`)} />
  </AbsoluteFill>
);
