import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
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
import {BulletTimeFreezeOrbit} from './efeitos/BulletTimeFreezeOrbit';
import {CountdownArcScatter} from './efeitos/CountdownArcScatter';
import {MagicianCardFlourish} from './efeitos/MagicianCardFlourish';

/**
 * AviaoDroneV2 · Chassi 2.0 (1080x1920 @ 30fps, 953 frames = 31.77s).
 * 50/50 com cards de borderRadius 28 sobre #07090E, paleta escura unificada e
 * headlines recuadas ~90px do topo. Metade inferior = takes reais casados com os
 * cortes exatos do dados.ts; metade superior = 9 beats do plano aprovado.
 * Cortes: 0-107 | 107-215 | 215-330 | 330-429 | 429-555 | 555-675 | 675-774 | 774-849 | 849-953.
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

const BEAT = {
  b01: {from: 0, dur: 107},
  b02: {from: 107, dur: 108},
  b03: {from: 215, dur: 115},
  b03u: {from: 205, dur: 125},
  b04: {from: 330, dur: 99},
  b05: {from: 429, dur: 126},
  b06: {from: 555, dur: 120},
  b07: {from: 675, dur: 99},
  b08: {from: 774, dur: 75},
  b09: {from: 849, dur: 104},
} as const;

const ASSETS = 'assets/aviao_drone_v2';
const TAKE_CURTO = `${ASSETS}/takes/copy_03519B6A-52C5-4043-957A-ADBB02F54237.mov`;
const TAKE_LONGO = `${ASSETS}/takes/copy_BCAFE136-E728-423F-BD85-A9332DE37ABA.mov`;

const FUNDO = '#07090E';
const CARTAO = '#0B0E15';
const AZUL = '#2563EB';
const VERDE = '#10B981';
const VERMELHO = '#EF4444';
const AMBAR = '#F59E0B';
const LARANJA = '#FF6B00';

const Card: React.FC<{y: number; children: React.ReactNode; acento?: string}> = ({y, children, acento}: {y: number; children: React.ReactNode; acento?: string}) => (
  <div
    style={{
      position: 'absolute',
      left: MARGEM,
      top: y,
      width: LARGURA_CARD,
      height: ALTURA_CARD,
      borderRadius: 28,
      border: `1px solid ${acento ? `${acento}2E` : 'rgba(255,255,255,0.10)'}`,
      overflow: 'hidden',
      background: CARTAO,
      boxShadow: '0 28px 80px rgba(0,0,0,0.55)',
    }}
  >
    {children}
  </div>
);

/** Brilho de acento por trás do palco - preenche os frames mortos sem texto. */
const Acento: React.FC<{cor: string}> = ({cor}: {cor: string}) => (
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
const MediaZone: React.FC<{children: React.ReactNode}> = ({children}: {children: React.ReactNode}) => (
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
  fontSize?: number;
  /** Antecipa a entrada em N frames (0 = entrada padrão). */
  avancoEntrada?: number;
}> = ({partes, corAcento, fontSize = 76, avancoEntrada = 0}) => {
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
          fontSize,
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

const Take: React.FC<{src: string; startFrom: number; endAt?: number; objectPosition?: string}> = ({
  src,
  startFrom,
  endAt,
  objectPosition = 'center 50%',
}) => (
  <OffthreadVideo
    src={staticFile(src)}
    startFrom={startFrom}
    {...(endAt === undefined ? {} : {endAt})}
    muted
    style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition}}
  />
);

/** Overlay de Raio-X sobre o take real: grade, scanline e cantoneiras - sem texto. */
const RaioXOverlay: React.FC<{cor?: string}> = ({cor = '#38BDF8'}) => {
  const frame = useCurrentFrame();
  const entrada = interpolate(frame, [0, 5], [0, 1], {extrapolateRight: 'clamp'});
  const scanY = 8 + ((frame * 2.2) % 84);

  return (
    <div style={{position: 'absolute', inset: 0, opacity: entrada, pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(180deg, ${cor}1F 0%, transparent 34%, transparent 66%, ${cor}26 100%)`,
          mixBlendMode: 'screen',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `linear-gradient(${cor}14 1px, transparent 1px), linear-gradient(90deg, ${cor}14 1px, transparent 1px)`,
          backgroundSize: '46px 46px',
          maskImage: 'radial-gradient(ellipse 72% 66% at 50% 50%, #000 30%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 72% 66% at 50% 50%, #000 30%, transparent 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${scanY}%`,
          height: 3,
          background: `linear-gradient(90deg, transparent, ${cor} 18%, #FFFFFF 50%, ${cor} 82%, transparent)`,
          boxShadow: `0 0 22px ${cor}`,
          opacity: 0.85,
        }}
      />
      <div style={{position: 'absolute', inset: 16, border: `1.5px solid ${cor}55`, borderRadius: 14}} />
      {[
        {left: 16, top: 16, borderLeft: true, borderTop: true},
        {right: 16, top: 16, borderRight: true, borderTop: true},
        {left: 16, bottom: 16, borderLeft: true, borderBottom: true},
        {right: 16, bottom: 16, borderRight: true, borderBottom: true},
      ].map((c, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            width: 44,
            height: 44,
            left: c.left,
            top: c.top,
            right: c.right,
            bottom: c.bottom,
            borderLeft: c.borderLeft ? `4px solid ${cor}` : undefined,
            borderTop: c.borderTop ? `4px solid ${cor}` : undefined,
            borderRight: c.borderRight ? `4px solid ${cor}` : undefined,
            borderBottom: c.borderBottom ? `4px solid ${cor}` : undefined,
          }}
        />
      ))}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 210,
          height: 210,
          marginLeft: -105,
          marginTop: -105,
          borderRadius: '50%',
          border: `1.5px dashed ${cor}77`,
          transform: `rotate(${(frame * 1.6).toFixed(2)}deg)`,
        }}
      />
    </div>
  );
};

/** Painel de Raio-X da metade superior (PNG em análise, com movimento de scan). */
const RaioXPanel: React.FC<{src: string; cor?: string}> = ({src, cor = '#38BDF8'}) => {
  const frame = useCurrentFrame();
  const scanY = 10 + ((frame * 2.4) % 80);
  const entrada = interpolate(frame, [0, 6], [0, 1], {extrapolateRight: 'clamp'});

  return (
    <div style={{position: 'absolute', inset: 0, opacity: entrada, background: '#05080F'}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse 62% 56% at 50% 50%, ${cor}26 0%, transparent 72%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: '78%',
          height: '76%',
          transform: 'translate(-50%, -50%)',
          borderRadius: 22,
          border: `1.5px solid ${cor}66`,
          overflow: 'hidden',
          background: 'linear-gradient(180deg, rgba(56,189,248,0.06) 0%, rgba(5,8,15,0.2) 100%)',
        }}
      >
        <Img
          src={staticFile(src)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            filter: `drop-shadow(0 0 26px ${cor}66) saturate(0.7)`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `linear-gradient(${cor}1A 1px, transparent 1px), linear-gradient(90deg, ${cor}1A 1px, transparent 1px)`,
            backgroundSize: '40px 40px',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: `${scanY}%`,
            height: 3,
            background: `linear-gradient(90deg, transparent, ${cor}, #FFFFFF, ${cor}, transparent)`,
            boxShadow: `0 0 20px ${cor}`,
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 250,
          height: 250,
          marginLeft: -125,
          marginTop: -125,
          borderRadius: '50%',
          border: `1.5px dashed ${cor}66`,
          transform: `rotate(${(-frame * 1.4).toFixed(2)}deg)`,
        }}
      />
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            width: 40,
            height: 40,
            left: i % 2 === 0 ? 18 : undefined,
            right: i % 2 === 1 ? 18 : undefined,
            top: i < 2 ? 18 : undefined,
            bottom: i >= 2 ? 18 : undefined,
            borderLeft: i % 2 === 0 ? `4px solid ${cor}` : undefined,
            borderRight: i % 2 === 1 ? `4px solid ${cor}` : undefined,
            borderTop: i < 2 ? `4px solid ${cor}` : undefined,
            borderBottom: i >= 2 ? `4px solid ${cor}` : undefined,
          }}
        />
      ))}
    </div>
  );
};

/** Beat 04: confronto parede x plástico rachado, com impacto cravado no pico do Sakuga. */
const Confronto: React.FC<{cor: string; pico: number}> = ({cor, pico}) => {
  const frame = useCurrentFrame();
  const entra = pico - 10;
  const bate = spring({frame: frame - entra, fps: FPS, config: {damping: 15, stiffness: 190}});
  const visivel = frame >= entra;
  const flash = frame >= pico ? Math.max(0, 1 - (frame - pico) / 5) : 0;

  const chip = (lado: 'esq' | 'dir'): React.CSSProperties => ({
    position: 'absolute',
    bottom: 22,
    [lado === 'esq' ? 'left' : 'right']: 26,
    width: 232,
    height: 176,
    borderRadius: 20,
    overflow: 'hidden',
    background: 'linear-gradient(180deg, rgba(18,24,36,0.96) 0%, rgba(9,13,20,0.98) 100%)',
    border: `2px solid ${lado === 'esq' ? 'rgba(148,163,184,0.45)' : cor}`,
    boxShadow: `0 18px 40px rgba(0,0,0,0.6), 0 0 24px ${lado === 'esq' ? 'rgba(148,163,184,0.16)' : `${cor}55`}`,
    transform: `translateX(${((1 - bate) * (lado === 'esq' ? -280 : 280)).toFixed(1)}px) rotate(${((1 - bate) * (lado === 'esq' ? -10 : 10)).toFixed(2)}deg)`,
    opacity: visivel ? Math.min(1, bate * 1.6) : 0,
  });

  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <div style={{...chip('esq'), display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <Img
          src={staticFile(`${ASSETS}/painelB_q4.png`)}
          style={{width: '88%', height: '88%', objectFit: 'contain', filter: 'drop-shadow(0 10px 18px rgba(0,0,0,0.6))'}}
        />
      </div>
      <div style={{...chip('dir'), display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <Img
          src={staticFile(`${ASSETS}/painelA_q4.png`)}
          style={{width: '88%', height: '88%', objectFit: 'contain', filter: `drop-shadow(0 10px 18px rgba(0,0,0,0.6)) drop-shadow(0 0 16px ${cor}55)`}}
        />
      </div>
      {visivel && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 96,
            transform: `translate(-50%, 0) scale(${(0.6 + 0.5 * bate).toFixed(3)})`,
            fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
            fontWeight: 900,
            fontSize: 88,
            lineHeight: 1,
            color: cor,
            textShadow: `0 0 26px ${cor}`,
            opacity: frame >= pico ? Math.min(1, (frame - pico + 1) * 0.5) : 0,
          }}
        >
          ×
        </div>
      )}
      {flash > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(circle at 50% 58%, ${cor}88 0%, transparent 62%)`,
            opacity: flash,
          }}
        />
      )}
    </div>
  );
};

/** Botão laranja pulsante + seta para baixo do CTA. */
const BotaoCta: React.FC<{cor: string; rotulo: string}> = ({cor, rotulo}) => {
  const frame = useCurrentFrame();
  const pulso = 1 + 0.038 * Math.sin(frame / 5.4);
  const seta = 6 * Math.sin(frame / 7);

  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 528,
          transform: `translateX(-50%) scale(${pulso.toFixed(4)})`,
          width: 530,
          height: 96,
          borderRadius: 48,
          background: `linear-gradient(180deg, #FF8A2B 0%, ${cor} 46%, #E85A00 100%)`,
          boxShadow: `0 18px 40px ${cor}66, inset 0 2px 0 rgba(255,255,255,0.45), 0 0 34px ${cor}55`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
        }}
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.4a2 2 0 0 0 2-1.6L20 8H6" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="9.5" cy="19.5" r="1.7" fill="#FFFFFF" />
          <circle cx="17" cy="19.5" r="1.7" fill="#FFFFFF" />
        </svg>
        <span
          style={{
            fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
            fontWeight: 900,
            fontSize: 42,
            letterSpacing: '0.05em',
            color: '#FFFFFF',
            textShadow: '0 3px 10px rgba(0,0,0,0.35)',
          }}
        >
          {rotulo}
        </span>
      </div>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 634,
          transform: `translate(-50%, ${seta.toFixed(2)}px)`,
        }}
      >
        <svg width="74" height="52" viewBox="0 0 74 52" fill="none">
          <path d="M10 10 L37 36 L64 10" stroke={cor} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </>
  );
};

export const AviaoDroneV2Chassi2: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: FUNDO,
      fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
    }}
  >
    {/* Glow ambiente de fundo */}
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 70% 40% at 14% 4%, rgba(37,99,235,0.16) 0%, rgba(7,9,14,0) 66%), radial-gradient(ellipse 64% 38% at 88% 96%, rgba(255,107,0,0.10) 0%, rgba(7,9,14,0) 72%)`,
      }}
    />

    {/* ============================================================
        METADE SUPERIOR - BEATS 01..09
       ============================================================ */}

    {/* Beat 01 (0-107): QUEM PILOTA É VOCÊ - Sakuga, HIT em f63 */}
    <Sequence from={BEAT.b01.from} durationInFrames={BEAT.b01.dur}>
      <Card y={Y_TOPO} acento={AZUL}>
        <Acento cor={AZUL} />
        <MediaZone>
          <SakugaTimingShift
            duracaoFrames={BEAT.b01.dur}
            picoFrame={63}
            larguraPalco={LARGURA_CARD}
            alturaPalco={MEDIA_H}
            corFundo={CARTAO}
            corDestaque={AZUL}
            imagemSrc={`${ASSETS}/produto_q1.png`}
          />
        </MediaZone>
        <Headline partes={[{texto: 'QUEM PILOTA É '}, {texto: 'VOCÊ', destaque: true}]} corAcento={AZUL} />
      </Card>
    </Sequence>

    {/* Beat 02 (107-215): 1 TOQUE → NO AR - Basic3D, 3ª pose em f198 */}
    <Sequence from={BEAT.b02.from} durationInFrames={BEAT.b02.dur}>
      <Card y={Y_TOPO} acento={VERDE}>
        <Acento cor={VERDE} />
        <MediaZone>
          <Basic3DScene
            duracaoFrames={BEAT.b02.dur}
            larguraPalco={LARGURA_CARD}
            alturaPalco={MEDIA_H}
            corFundo={CARTAO}
            corDestaque={VERDE}
            imagemSrc={`${ASSETS}/painelA_q1.png`}
          />
        </MediaZone>
        <Headline partes={[{texto: '1 TOQUE → '}, {texto: 'NO AR', destaque: true}]} corAcento={VERDE} />
      </Card>
    </Sequence>

    {/* Beat 03 (215-330): IMPOSSÍVEL LARGAR - Neon antecipado em f205 (dur 125) */}
    <Sequence from={BEAT.b03u.from} durationInFrames={BEAT.b03u.dur}>
      <Card y={Y_TOPO} acento={AZUL}>
        <Acento cor={AZUL} />
        <MediaZone>
          <NeonFrameForerun
            duracaoFrames={BEAT.b03u.dur}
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

    {/* Beat 04 (330-429): PRIMEIRA PAREDE QUEBRA? - Sakuga pico f50 + confronto */}
    <Sequence from={BEAT.b04.from} durationInFrames={BEAT.b04.dur}>
      <Card y={Y_TOPO} acento={VERMELHO}>
        <Acento cor={VERMELHO} />
        <MediaZone>
          <SakugaTimingShift
            duracaoFrames={BEAT.b04.dur}
            picoFrame={50}
            larguraPalco={LARGURA_CARD}
            alturaPalco={MEDIA_H}
            corFundo={CARTAO}
            corDestaque={VERMELHO}
            imagemSrc={`${ASSETS}/painelB_q4.png`}
          />
          <Confronto cor={VERMELHO} pico={50} />
        </MediaZone>
        <Headline
          partes={[{texto: 'PRIMEIRA PAREDE '}, {texto: 'QUEBRA?', destaque: true}]}
          corAcento={VERMELHO}
          fontSize={62}
        />
      </Card>
    </Sequence>

    {/* Beat 05 (429-555): 4 MOTORES NO AR - Neon 429-455 → Raio-X 454-555 */}
    <Sequence from={BEAT.b05.from} durationInFrames={BEAT.b05.dur}>
      <Card y={Y_TOPO} acento={AZUL}>
        <Acento cor={AZUL} />
        <MediaZone>
          <Sequence from={0} durationInFrames={26}>
            <NeonFrameForerun
              duracaoFrames={26}
              larguraPalco={LARGURA_CARD}
              alturaPalco={MEDIA_H}
              corFundo={CARTAO}
              corDestaque={AZUL}
              imagemSrc={`${ASSETS}/painelB_q1.png`}
            />
          </Sequence>
          <Sequence from={25} durationInFrames={101}>
            <RaioXPanel src={`${ASSETS}/painelB_q1.png`} />
          </Sequence>
        </MediaZone>
        <Headline partes={[{texto: '4 MOTORES '}, {texto: 'NO AR', destaque: true}]} corAcento={AZUL} fontSize={70} />
      </Card>
    </Sequence>

    {/* Beat 06 (555-675): ESPUMA ABSORVE O TRANCO - BulletTime, freeze f28-34, ápice f50-59 */}
    <Sequence from={BEAT.b06.from} durationInFrames={BEAT.b06.dur}>
      <Card y={Y_TOPO} acento={VERDE}>
        <Acento cor={VERDE} />
        <MediaZone>
          <BulletTimeFreezeOrbit
            duracaoFrames={BEAT.b06.dur}
            freezeInicio={28}
            freezeFim={34}
            apiceInicio={50}
            apiceFim={59}
            larguraPalco={LARGURA_CARD}
            alturaPalco={MEDIA_H}
            corFundo={CARTAO}
            corDestaque={VERDE}
            imagemSrc={`${ASSETS}/painelB_q2.png`}
          />
        </MediaZone>
        <Headline
          partes={[{texto: 'ESPUMA ABSORVE '}, {texto: 'O TRANCO', destaque: true}]}
          corAcento={VERDE}
          fontSize={62}
        />
      </Card>
    </Sequence>

    {/* Beat 07 (675-774): CAI INTEIRO E SEGUE - arco trava em INTEIRO no f720 (rel 45) */}
    <Sequence from={BEAT.b07.from} durationInFrames={BEAT.b07.dur}>
      <Card y={Y_TOPO} acento={VERDE}>
        <Acento cor={VERDE} />
        <MediaZone>
          <CountdownArcScatter
            duracaoFrames={BEAT.b07.dur}
            travaFrame={45}
            marcos={['CAIU', 'INTEIRO', 'VOA']}
            larguraPalco={LARGURA_CARD}
            alturaPalco={MEDIA_H}
            corFundo={CARTAO}
            corDestaque={VERDE}
          />
        </MediaZone>
        <Headline partes={[{texto: 'CAI INTEIRO E '}, {texto: 'SEGUE', destaque: true}]} corAcento={VERDE} fontSize={68} />
      </Card>
    </Sequence>

    {/* Beat 08 (774-849): O PRESENTE FICA COM VOCÊ - carta-presente pousa em f801 (rel 27) */}
    <Sequence from={BEAT.b08.from} durationInFrames={BEAT.b08.dur}>
      <Card y={Y_TOPO} acento={AMBAR}>
        <Acento cor={AMBAR} />
        <MediaZone>
          <MagicianCardFlourish
            duracaoFrames={BEAT.b08.dur}
            pousoFrame={27}
            larguraPalco={LARGURA_CARD}
            alturaPalco={MEDIA_H}
            corFundo={CARTAO}
            corDestaque={AMBAR}
            imagemSrc={`${ASSETS}/painelB_q3.png`}
          />
        </MediaZone>
        <Headline
          partes={[{texto: 'O PRESENTE FICA '}, {texto: 'COM VOCÊ', destaque: true}]}
          corAcento={AMBAR}
          fontSize={60}
        />
      </Card>
    </Sequence>

    {/* Beat 09-CTA (849-953): card preenchido desde f849 + caça visível + moldura neon em f880 (dur 73) */}
    <Sequence from={BEAT.b09.from} durationInFrames={BEAT.b09.dur}>
      <Card y={Y_TOPO} acento={LARANJA}>
        <Acento cor={LARANJA} />
        <MediaZone>
          <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 60% 50% at 50% 34%, ${LARANJA}22 0%, transparent 74%)`}} />
          <Sequence from={31} durationInFrames={73}>
            <NeonFrameForerun
              soMoldura
              duracaoFrames={73}
              larguraPalco={LARGURA_CARD}
              alturaPalco={MEDIA_H}
              corDestaque={LARANJA}
            />
          </Sequence>
          {/* Caça sempre visível (f849-f953), acima da moldura neon e longe do botão CARRINHO. */}
          <Img
            src={staticFile(`${ASSETS}/produto_q4.png`)}
            style={{
              position: 'absolute',
              left: '50%',
              top: 26,
              width: 504,
              height: 387,
              transform: 'translateX(-50%)',
              objectFit: 'contain',
              filter: `drop-shadow(0 30px 44px rgba(0,0,0,0.7)) drop-shadow(0 0 26px ${LARANJA}44)`,
            }}
          />
          <BotaoCta cor={LARANJA} rotulo="CARRINHO" />
        </MediaZone>
        <Headline partes={[{texto: 'TOCA NO '}, {texto: 'CARRINHO', destaque: true}]} corAcento={LARANJA} fontSize={68} />
      </Card>
    </Sequence>

    {/* ============================================================
        METADE INFERIOR - TAKES REAIS (cortes exatos do dados.ts)
       ============================================================ */}

    {/* Cena 01 (0-107): gancho, take curto */}
    <Sequence from={0} durationInFrames={107}>
      <Card y={Y_BASE}>
        <Take src={TAKE_CURTO} startFrom={0} />
      </Card>
    </Sequence>

    {/* Cena 02 (107-215): decolagem */}
    <Sequence from={107} durationInFrames={108}>
      <Card y={Y_BASE}>
        <Take src={TAKE_LONGO} startFrom={370} endAt={478} />
      </Card>
    </Sequence>

    {/* Cena 03 (215-330): LEDs acesos em voo */}
    <Sequence from={215} durationInFrames={115}>
      <Card y={Y_BASE}>
        <Take src={TAKE_LONGO} startFrom={887} endAt={1002} />
      </Card>
    </Sequence>

    {/* Cena 04 (330-429): impacto na primeira parede */}
    <Sequence from={330} durationInFrames={99}>
      <Card y={Y_BASE}>
        <Take src={TAKE_LONGO} startFrom={485} endAt={584} />
      </Card>
    </Sequence>

    {/* Cena 05 (429-555): voo estável -> RAIO-X em voo real (454-555), saída limpa em f555 */}
    <Sequence from={429} durationInFrames={25}>
      <Card y={Y_BASE}>
        <Take src={TAKE_LONGO} startFrom={540} endAt={565} />
      </Card>
    </Sequence>
    <Sequence from={454} durationInFrames={101}>
      <Card y={Y_BASE}>
        <Take src={TAKE_LONGO} startFrom={530} endAt={631} />
        <RaioXOverlay />
      </Card>
    </Sequence>

    {/* Cena 06 (555-675): espuma absorve o tranco */}
    <Sequence from={555} durationInFrames={120}>
      <Card y={Y_BASE}>
        <Take src={TAKE_LONGO} startFrom={650} endAt={770} />
      </Card>
    </Sequence>

    {/* Cena 07 (675-774): cai inteiro, segue pronto */}
    <Sequence from={675} durationInFrames={99}>
      <Card y={Y_BASE}>
        <Take src={TAKE_LONGO} startFrom={700} endAt={799} />
      </Card>
    </Sequence>

    {/* Cena 08 (774-849): presente nas mãos de quem pilota */}
    <Sequence from={774} durationInFrames={75}>
      <Card y={Y_BASE}>
        <Take src={TAKE_LONGO} startFrom={808} endAt={883} objectPosition="center 42%" />
      </Card>
    </Sequence>

    {/* Cena 09 (849-953): CTA com humano e produto */}
    <Sequence from={849} durationInFrames={104}>
      <Card y={Y_BASE}>
        <Take src={TAKE_LONGO} startFrom={195} endAt={299} objectPosition="center 42%" />
      </Card>
    </Sequence>

    {/* Locução completa (953 frames) */}
    <Audio src={staticFile(`${ASSETS}/locucao.mp3`)} />
  </AbsoluteFill>
);
