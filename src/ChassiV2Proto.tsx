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

/** Chassi 2.0 — protótipo 10s (1080x1920 @ 30fps). 100% determinístico. */
const FPS = 30;

const MARGEM = 28;
const GAP = 22;
const LARGURA_CARD = 1080 - MARGEM * 2; // 1024
const ALTURA_CARD = (1920 - MARGEM * 2 - GAP) / 2; // 921
const Y_TOPO = MARGEM;
const Y_BASE = MARGEM + ALTURA_CARD + GAP;

const BEAT_01 = {from: 0, dur: 105};
const BEAT_02_ENTRADA = {from: 105, dur: 13};
const BEAT_02_REVELA = {from: 118, dur: 87};
const BEAT_03 = {from: 205, dur: 95};

const ASSETS = 'assets/aviao_drone_v2';
const TAKE_GANCHO = `${ASSETS}/takes/copy_03519B6A-52C5-4043-957A-ADBB02F54237.mov`;
const TAKE_VOO = `${ASSETS}/takes/copy_BCAFE136-E728-423F-BD85-A9332DE37ABA.mov`;

const AZUL = '#38BDF8';
const VERDE = '#22C55E';
const VERMELHO = '#EF4444';
const FUNDO = '#07090E';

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
      background: '#0B0E15',
      boxShadow: '0 28px 80px rgba(0,0,0,0.55)',
    }}
  >
    {children}
  </div>
);

/** Scrim suave (não é tarja pesada) só para garantir contraste da headline. */
const Scrim: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      height: 360,
      background: `linear-gradient(180deg, rgba(7,9,14,0.88) 0%, rgba(7,9,14,0.62) 52%, rgba(7,9,14,0.28) 76%, rgba(7,9,14,0) 100%)`,
      pointerEvents: 'none',
    }}
  />
);

const Parte: React.FC<{texto: string; cor?: string}> = ({texto, cor}) => (
  <span style={{color: cor ?? '#FFFFFF'}}>{texto}</span>
);

const Headline: React.FC<{
  partes: Array<{texto: string; destaque?: boolean}>;
  corAcento: string;
}> = ({partes, corAcento}) => {
  const frame = useCurrentFrame();
  const p = spring({frame, fps: FPS, config: {damping: 200, mass: 0.62, stiffness: 130}});
  const opacidade = interpolate(frame, [0, 10], [0, 1], {extrapolateRight: 'clamp'});
  const deslocY = interpolate(p, [0, 1], [30, 0]);
  const escala = interpolate(p, [0, 1], [0.94, 1]);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        // Safe-zone superior do TikTok: longe da barra "Seguindo | Para você".
        padding: '138px 44px 0',
        boxSizing: 'border-box',
        opacity: opacidade,
        transform: `translateY(${deslocY.toFixed(2)}px) scale(${escala.toFixed(4)})`,
        transformOrigin: 'left top',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
          fontWeight: 900,
          fontSize: 76,
          lineHeight: 1.02,
          letterSpacing: '-0.03em',
          color: '#FFFFFF',
          textShadow: '0 8px 26px rgba(0,0,0,0.65)',
        }}
      >
        {partes.map((parte, i) => (
          <Parte
            key={i}
            texto={parte.texto}
            cor={parte.destaque ? corAcento : undefined}
          />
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

export const ChassiV2Proto: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: FUNDO, fontFamily: 'Inter, "Segoe UI", Arial, sans-serif'}}>
    {/* Glow azul/vermelho sutil por trás dos cards */}
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 72% 42% at 12% 6%, rgba(29,78,216,0.24) 0%, rgba(7,9,14,0) 66%), radial-gradient(ellipse 64% 40% at 90% 94%, rgba(239,68,68,0.16) 0%, rgba(7,9,14,0) 72%)`,
      }}
    />

    {/* ---------------- CARD SUPERIOR ---------------- */}
    <Sequence from={BEAT_01.from} durationInFrames={BEAT_01.dur}>
      <Card y={Y_TOPO}>
        <PaparazziFlash
          duracaoFrames={BEAT_01.dur}
          larguraPalco={LARGURA_CARD}
          alturaPalco={ALTURA_CARD}
          corFundo={FUNDO}
          corDestaque={AZUL}
          imagemSrc={`${ASSETS}/produto_q1.png`}
        />
        <Scrim />
        <Headline
          partes={[{texto: 'QUEM PILOTA É '}, {texto: 'VOCÊ', destaque: true}]}
          corAcento={AZUL}
        />
      </Card>
    </Sequence>

    <Sequence from={BEAT_02_ENTRADA.from} durationInFrames={BEAT_02_ENTRADA.dur}>
      <Card y={Y_TOPO}>
        <GradientTransition
          duracaoFrames={BEAT_02_ENTRADA.dur}
          larguraPalco={LARGURA_CARD}
          alturaPalco={ALTURA_CARD}
          corFundo={FUNDO}
          corDestaque={VERDE}
        />
      </Card>
    </Sequence>

    <Sequence from={BEAT_02_REVELA.from} durationInFrames={BEAT_02_REVELA.dur}>
      <Card y={Y_TOPO}>
        <InkBleedReveal
          duracaoFrames={BEAT_02_REVELA.dur}
          larguraPalco={LARGURA_CARD}
          alturaPalco={ALTURA_CARD}
          corFundo={FUNDO}
          corDestaque={VERDE}
          corFundoNovo={FUNDO}
          imagemSrc={`${ASSETS}/painelA_q1.png`}
        />
        <Scrim />
        <Headline
          partes={[{texto: '1 TOQUE → '}, {texto: 'NO AR', destaque: true}]}
          corAcento={VERDE}
        />
      </Card>
    </Sequence>

    <Sequence from={BEAT_03.from} durationInFrames={BEAT_03.dur}>
      <Card y={Y_TOPO}>
        <ComicPanelSplit
          duracaoFrames={BEAT_03.dur}
          larguraPalco={LARGURA_CARD}
          alturaPalco={ALTURA_CARD}
          corFundo={FUNDO}
          corDestaque={VERMELHO}
          imagemSrc={`${ASSETS}/painelA_q2.png`}
        />
        <Scrim />
        <Headline
          partes={[{texto: 'IMPOSSÍVEL '}, {texto: 'LARGAR', destaque: true}]}
          corAcento={VERMELHO}
        />
      </Card>
    </Sequence>

    {/* ---------------- CARD INFERIOR (TAKES REAIS) ---------------- */}
    <Sequence from={BEAT_01.from} durationInFrames={BEAT_01.dur}>
      <Card y={Y_BASE}>
        <Take src={TAKE_GANCHO} startFrom={0} />
      </Card>
    </Sequence>

    <Sequence from={BEAT_02_ENTRADA.from} durationInFrames={BEAT_02_ENTRADA.dur + BEAT_02_REVELA.dur}>
      <Card y={Y_BASE}>
        <Take src={TAKE_VOO} startFrom={370} endAt={478} />
      </Card>
    </Sequence>

    <Sequence from={BEAT_03.from} durationInFrames={BEAT_03.dur}>
      <Card y={Y_BASE}>
        <Take src={TAKE_VOO} startFrom={887} endAt={1002} />
      </Card>
    </Sequence>

    {/* Áudio oficial cobrindo 0–300f */}
    <Audio src={staticFile(`${ASSETS}/locucao.mp3`)} />
  </AbsoluteFill>
);
