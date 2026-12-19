import React from 'react';
import {AbsoluteFill} from 'remotion';
import {EASE, EfeitoBaseProps, FONT, MidiaSegura, PalcoEfeito, alpha, mix, ramp, rand, useProgresso} from './_shared';

const F1 = 30;
const F2 = 52;
const F3 = 70;
const FLASHES = [F1, F2, F3];
const SETTLE = 6;
const DECAY = 4;
const BLOOM = 7;
const AF = 8;

/** Moldura de foco: o PNG vive aqui dentro, grande e centralizado. */
const CARD = {x: 610, y: 176, w: 700, h: 780};
const FOCO = {x: CARD.x - 34, y: CARD.y - 34, w: CARD.w + 68, h: CARD.h + 68};

const POPS = [
  {f: 3, x: 300, y: 300},
  {f: 9, x: 1620, y: 220},
  {f: 13, x: 420, y: 780},
  {f: 18, x: 1500, y: 700},
  {f: 23, x: 220, y: 520},
  {f: 27, x: 1760, y: 480},
];

type View = {scale: number; cx: number; cy: number};
const VIEW_WIDE: View = {scale: 1.0, cx: 960, cy: 540};
const VIEW_CARD: View = {scale: 1.6, cx: CARD.x + CARD.w / 2, cy: CARD.y + CARD.h / 2};
const VIEW_PRODUTO: View = {scale: 2.8, cx: CARD.x + CARD.w / 2, cy: CARD.y + CARD.h / 2};
const STILLS = [VIEW_WIDE, VIEW_CARD, VIEW_PRODUTO];

const project = (r: {x: number; y: number; w: number; h: number}, v: View) => ({
  x: (r.x - v.cx) * v.scale + 960,
  y: (r.y - v.cy) * v.scale + 540,
  w: r.w * v.scale,
  h: r.h * v.scale,
});

const Brackets: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  arm?: number;
  width?: number;
  opacity?: number;
}> = ({x, y, w, h, color, arm = 46, width = 3, opacity = 1}) => {
  const a = Math.min(arm, w / 3, h / 3);
  const d = `M${x} ${y + a}V${y}H${x + a} M${x + w - a} ${y}H${x + w}V${y + a} M${x + w} ${y + h - a}V${y + h}H${x + w - a} M${x + a} ${y + h}H${x}V${y + h - a}`;
  return <path d={d} stroke={color} strokeWidth={width} fill="none" opacity={opacity} strokeLinecap="square" />;
};

export interface PaparazziFlashProps extends EfeitoBaseProps {
  /** PNG do produto, exibido grande e centralizado na moldura de foco. */
  imagemSrc?: string;
}

export const PaparazziFlash: React.FC<PaparazziFlashProps> = ({
  imagemSrc,
  duracaoFrames = 140,
  corDestaque = '#38BDF8',
  corFundo = '#0b0b0c',
  larguraPalco = 1080,
  alturaPalco = 960,
}) => {
  const {dur, frame} = useProgresso(duracaoFrames);
  const f = (frame / dur) * 140;

  let segIdx = -1;
  for (let i = 0; i < FLASHES.length; i++) if (f >= FLASHES[i]) segIdx = i;

  let settleScale = 1;
  let settleY = 0;
  let bloom = 0;
  if (segIdx >= 0) {
    const t = 1 - ramp(f, FLASHES[segIdx], SETTLE, EASE.out);
    settleScale = 1 + 0.03 * t;
    settleY = -16 * t;
    bloom = 1 - ramp(f, FLASHES[segIdx], BLOOM, EASE.out);
  }
  let flash = 0;
  for (const fl of FLASHES) {
    if (f >= fl && f <= fl + DECAY) flash = Math.max(flash, 0.95 * (1 - ramp(f, fl, DECAY, EASE.out)));
  }
  const inFlash = FLASHES.some((fl) => f >= fl && f < fl + DECAY);
  const jx = inFlash ? 2 * (rand(f * 7 + 1) * 2 - 1) : 0;
  const jy = inFlash ? 2 * (rand(f * 13 + 5) * 2 - 1) : 0;

  const liveP = ramp(f, 0, F1, EASE.smooth);
  const liveScale = mix(1.04, 1.1, liveP);
  const holdPush = segIdx === 2 ? mix(1, 1.015, ramp(f, F3 + SETTLE, 64, EASE.smooth)) : 1;
  const popLift =
    segIdx === -1
      ? POPS.reduce((m, p) => Math.max(m, f >= p.f && f <= p.f + 2 ? 0.06 * (1 - (f - p.f) / 3) : 0), 0)
      : 0;

  const curView: View = segIdx === -1 ? {scale: liveScale, cx: 960, cy: 540} : STILLS[segIdx];
  const nextIdx = segIdx + 1;
  let af: React.ReactNode = null;
  if (nextIdx < FLASHES.length) {
    const fNext = FLASHES[nextIdx];
    const start = nextIdx === 0 ? F1 - 9 : fNext - AF;
    if (f >= start && f < fNext) {
      // O autofoco trava sempre sobre a moldura que contém o produto.
      const r = project(FOCO, curView);
      const p = ramp(f, start, 6, EASE.snappy);
      const k = mix(1.3, 1, p);
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      const locked = f >= fNext - 3;
      af = (
        <Brackets
          x={cx - (r.w * k) / 2}
          y={cy - (r.h * k) / 2}
          w={r.w * k}
          h={r.h * k}
          color={locked ? corDestaque : '#ffffff'}
          width={locked ? 4 : 3}
          opacity={locked ? 1 : 0.85}
          arm={60}
        />
      );
    }
  }

  const stageScale = Math.min(larguraPalco / 1920, alturaPalco / 1080);

  const renderScene = () => (
    <div style={{position: 'absolute', inset: 0, fontFamily: FONT.sans, color: '#F4F4F2'}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          background: 'radial-gradient(ellipse 60% 70% at 50% 28%, #2a2b2f 0%, #18191c 55%, #0d0d0f 100%)',
        }}
      />

      {POPS.map((p, i) => {
        const dt = f - p.f;
        if (dt < 0 || dt > 3) return null;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: p.x - 120,
              top: p.y - 120,
              width: 240,
              height: 240,
              opacity: 1 - dt / 3,
              background:
                'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(230,240,255,0.35) 18%, transparent 60%)',
            }}
          />
        );
      })}

      {/* Palco limpo: sem textos de demonstração, só o produto em destaque. */}
      <div
        style={{
          position: 'absolute',
          left: CARD.x,
          top: CARD.y,
          width: CARD.w,
          height: CARD.h,
          borderRadius: 40,
          overflow: 'hidden',
          background: 'linear-gradient(165deg, #2a2b30 0%, #18191c 45%, #121315 100%)',
          boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,0.12), 0 60px 120px -40px rgba(0,0,0,0.95)',
        }}
      >
        <div style={{position: 'absolute', inset: '7%'}}>
          <div
            style={{
              position: 'absolute',
              width: '92%',
              height: '78%',
              left: '4%',
              top: '11%',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${corDestaque} 0%, transparent 68%)`,
              opacity: 0.24,
              filter: 'blur(42px)',
            }}
          />
          {imagemSrc && (
            <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <MidiaSegura
                src={imagemSrc}
                fallbackCor={corDestaque}
                style={{
                  position: 'relative',
                  width: '88%',
                  height: '88%',
                  objectFit: 'contain',
                  filter: `drop-shadow(0 32px 46px rgba(0,0,0,0.75)) drop-shadow(0 0 26px ${alpha(corDestaque, 0.42)})`,
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <PalcoEfeito corFundo={corFundo} larguraPalco={larguraPalco} alturaPalco={alturaPalco} paddingHorizontal={0}>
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
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: '960px 540px',
            transform: `translate(${jx.toFixed(2)}px, ${(jy + settleY).toFixed(2)}px) scale(${(settleScale * holdPush * 1.012).toFixed(5)})`,
            filter:
              segIdx >= 0
                ? `brightness(${(1 + 0.22 * bloom).toFixed(3)}) contrast(${(1.06 - 0.14 * bloom).toFixed(3)}) saturate(${(0.82 - 0.2 * bloom).toFixed(3)})`
                : popLift > 0
                  ? `brightness(${(1 + popLift).toFixed(3)})`
                  : undefined,
          }}
        >
          {segIdx === -1 ? (
            <div style={{position: 'absolute', inset: 0, transformOrigin: '960px 540px', transform: `scale(${liveScale.toFixed(5)})`}}>
              {renderScene()}
            </div>
          ) : (
            <div
              style={{
                position: 'absolute',
                left: 960 / STILLS[segIdx].scale - STILLS[segIdx].cx,
                top: 540 / STILLS[segIdx].scale - STILLS[segIdx].cy,
                width: 1920,
                height: 1080,
                zoom: STILLS[segIdx].scale,
              }}
            >
              {renderScene()}
            </div>
          )}
        </div>

        {/* Moldura do viewfinder + autofoco (sem HUD textual). */}
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
          <Brackets x={96} y={84} w={1728} h={912} color="#ffffff" opacity={0.5} arm={70} width={3} />
          {af}
        </svg>

        {flash > 0.004 && (
          <AbsoluteFill
            style={{
              opacity: flash,
              background: 'radial-gradient(ellipse 80% 90% at 50% 45%, #ffffff 0%, #ffffff 45%, rgba(250,250,255,0.86) 100%)',
            }}
          />
        )}
      </div>
    </PalcoEfeito>
  );
};
