import React from 'react';
import {
  EASE,
  EfeitoBaseProps,
  MidiaSegura,
  PalcoEfeito,
  SpeedBlur,
  alpha,
  mix,
  ramp,
  useProgresso,
  velocity,
} from './_shared';

const SLANT = 230;
const B1 = 750;
const B2 = 1405;
const HALF = 9;

const SPLIT = 20;
const BEAT = 4;
const POP = 5;
const HOLD0 = 35;
const EXP0 = 64;
const EXP_DUR = 16;
const EXP1 = EXP0 + EXP_DUR;

/** Caixa de imagem usada em cada painel — coberta pelo clip diagonal. */
const IMG = {w: 860, h: 1160};

interface Cam {
  cx: number;
  cy: number;
  s: number;
  rot?: number;
}

// Enquadramentos distintos: aberto, esquerda, centro (close), direita e final.
const OPEN: Cam = {cx: 960, cy: 540, s: 1.0, rot: -2};
const P1: Cam = {cx: 360, cy: 540, s: 1.02, rot: -9};
const P2: Cam = {cx: 1000, cy: 580, s: 1.32, rot: 7};
const P3: Cam = {cx: 1600, cy: 520, s: 1.12, rot: -5};
const CAM_END: Cam = {cx: 960, cy: 540, s: 1.18, rot: 0};

const edgeAt = (f: number) => {
  if (f <= EXP0) return B2;
  if (f >= EXP1) return -200;
  const t = (f - EXP0) / EXP_DUR;
  const pre = t < 0.14 ? Math.sin((t / 0.14) * Math.PI) : 0;
  const u = Math.max(0, (t - 0.14) / 0.86);
  return mix(B2, -200, EASE.snappy(u)) + pre * 28;
};

const cam3X = (f: number) => {
  if (f <= EXP0) return P3.cx;
  const t = Math.min(1, (f - EXP0) / (EXP_DUR + 10));
  return mix(P3.cx, CAM_END.cx, EASE.smooth(t));
};

const cam3At = (f: number): Cam => {
  const t = Math.min(1, Math.max(0, f - EXP0) / (EXP_DUR + 10));
  const u = EASE.smooth(t);
  return {
    cx: cam3X(f),
    cy: mix(P3.cy, CAM_END.cy, u),
    s: mix(P3.s, CAM_END.s, u),
    rot: mix(P3.rot ?? 0, CAM_END.rot ?? 0, u),
  };
};

/** Fundo de cada painel: escuro, com halftone e glow derivados de corDestaque. */
const PanelBg: React.FC<{
  lx: number;
  ly: number;
  corDestaque: string;
  corFundo: string;
  k?: number;
}> = ({lx, ly, corDestaque, corFundo, k = 1}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      background: `linear-gradient(180deg, ${corFundo} 0%, ${alpha(corDestaque, 0.09 * k)} 55%, ${corFundo} 100%)`,
    }}
  >
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: `radial-gradient(ellipse 46% 56% at ${lx}px ${ly}px, ${alpha(corDestaque, 0.34 * k)} 0%, ${alpha(corDestaque, 0.08 * k)} 45%, ${alpha(corDestaque, 0)} 75%)`,
      }}
    />
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `radial-gradient(circle, ${alpha(corDestaque, 0.5)} 1.7px, transparent 2.3px)`,
        backgroundSize: '13px 13px',
        WebkitMaskImage: `radial-gradient(ellipse 60% 70% at ${lx}px ${ly}px, rgba(0,0,0,0) 20%, rgba(0,0,0,0.55) 60%, rgba(0,0,0,0) 100%)`,
        maskImage: `radial-gradient(ellipse 60% 70% at ${lx}px ${ly}px, rgba(0,0,0,0) 20%, rgba(0,0,0,0.55) 60%, rgba(0,0,0,0) 100%)`,
        opacity: 0.6 * k,
      }}
    />
  </div>
);

/** O PNG protagoniza o painel com zoom, rotação e recorte próprios. */
const Shot: React.FC<{
  cam: Cam;
  imagemSrc?: string;
  corDestaque: string;
  objectPosition?: string;
  escalaExtra?: number;
}> = ({cam, imagemSrc, corDestaque, objectPosition = '50% 50%', escalaExtra = 1}) => {
  const s = cam.s * escalaExtra;
  return (
    <div
      style={{
        position: 'absolute',
        left: cam.cx - IMG.w / 2,
        top: cam.cy - IMG.h / 2,
        width: IMG.w,
        height: IMG.h,
        transform: `scale(${s.toFixed(4)}) rotate(${(cam.rot ?? 0).toFixed(2)}deg)`,
        transformOrigin: 'center center',
      }}
    >
      {imagemSrc ? (
        <div style={{position: 'relative', width: '100%', height: '100%'}}>
          <div style={{position: 'absolute', inset: 0, filter: 'blur(26px)', opacity: 0.5}}>
            <MidiaSegura src={imagemSrc} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition}} />
          </div>
          <MidiaSegura
            src={imagemSrc}
            fallbackCor={corDestaque}
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition,
              filter: 'drop-shadow(0 30px 44px rgba(0,0,0,0.72))',
            }}
          />
        </div>
      ) : (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(circle, ${alpha(corDestaque, 0.28)} 0%, transparent 70%)`,
          }}
        />
      )}
    </div>
  );
};

const SpeedLines: React.FC<{
  f: number;
  at: number;
  cx: number;
  cy: number;
  corDestaque: string;
}> = ({f, at, cx, cy, corDestaque}) => {
  const t = (f - at) / 12;
  if (t < 0 || t > 1) return null;
  return (
    <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: 1 - EASE.out(t)}}>
      {Array.from({length: 40}, (_, i) => {
        const h = Math.sin(i * 91.7) * 43758.5;
        const r = h - Math.floor(h);
        const a = (i / 40) * Math.PI * 2 + r * 0.1;
        const r0 = 470 + r * 160 + t * 120;
        return (
          <line
            key={i}
            x1={cx + Math.cos(a) * r0}
            y1={cy + Math.sin(a) * r0}
            x2={cx + Math.cos(a) * 1300}
            y2={cy + Math.sin(a) * 1300}
            stroke={i % 3 ? 'rgba(255,255,255,0.5)' : alpha(corDestaque, 0.65)}
            strokeWidth={2 + r * 4}
            strokeOpacity={0.5}
          />
        );
      })}
    </svg>
  );
};

export interface ComicPanelSplitProps extends EfeitoBaseProps {
  /** PNG que estrela os três painéis diagonais. */
  imagemSrc?: string;
}

export const ComicPanelSplit: React.FC<ComicPanelSplitProps> = ({
  imagemSrc,
  duracaoFrames = 120,
  corDestaque = '#EF4444',
  corFundo = '#07090E',
  larguraPalco = 1080,
  alturaPalco = 960,
}) => {
  const {t} = useProgresso(duracaoFrames);
  const f = t * 120;
  const stageScale = Math.min(larguraPalco / 1920, alturaPalco / 1080);

  let content: React.ReactNode;

  if (f >= EXP1) {
    // Fechamento limpo: sem textos, só o produto em destaque no palco escuro.
    const ap = ramp(f, EXP1, 16, EASE.out);
    content = (
      <div style={{position: 'absolute', inset: 0, background: corFundo, overflow: 'hidden'}}>
        <PanelBg lx={960} ly={540} corDestaque={corDestaque} corFundo={corFundo} k={mix(0.8, 1.2, ap)} />
        <div style={{position: 'absolute', inset: 0}}>
          <Shot cam={CAM_END} imagemSrc={imagemSrc} corDestaque={corDestaque} escalaExtra={mix(1.04, 1, ap)} />
        </div>
        {ap < 1 && (
          <div style={{position: 'absolute', inset: 0, background: alpha('#ffffff', 0.22 * (1 - ap))}} />
        )}
      </div>
    );
  } else if (f < SPLIT) {
    const push = ramp(f, 0, SPLIT, EASE.linear);
    content = (
      <div style={{position: 'absolute', inset: 0, background: corFundo, overflow: 'hidden'}}>
        <PanelBg lx={960} ly={540} corDestaque={corDestaque} corFundo={corFundo} />
        <Shot
          cam={{...OPEN, s: OPEN.s * (1 + 0.05 * push)}}
          imagemSrc={imagemSrc}
          corDestaque={corDestaque}
        />
      </div>
    );
  } else {
    const hold = ramp(f, HOLD0, EXP0 - HOLD0, EASE.smooth);
    const e = edgeAt(f);
    const seamV = velocity(edgeAt, f);
    const contentV = velocity(cam3X, f);
    const cut = (k: number) => SPLIT + k * BEAT;

    const paineis = [
      {
        clip: `polygon(0px 0px, ${B1 - HALF}px 0px, ${B1 - SLANT - HALF}px 1080px, 0px 1080px)`,
        ox: 330,
        bg: {lx: 380, ly: 560},
        cam: {...P1, s: P1.s * (1 + 0.05 * hold)},
        obj: '32% 50%',
      },
      {
        clip: `polygon(${B1 + HALF}px 0px, ${B2 - HALF}px 0px, ${B2 - SLANT - HALF}px 1080px, ${B1 - SLANT + HALF}px 1080px)`,
        ox: 962,
        bg: {lx: 1000, ly: 900},
        cam: {...P2, s: P2.s * (1 + 0.04 * hold)},
        obj: '50% 62%',
      },
      {
        clip: `polygon(${e + HALF}px 0px, 1920px 0px, 1920px 1080px, ${e - SLANT + HALF}px 1080px)`,
        ox: 1610,
        bg: {lx: 1640, ly: 540},
        cam: cam3At(f),
        obj: '70% 45%',
      },
    ];

    const seam = (x: number, at: number, key: string) => {
      const d = ramp(f, at - 1, 3, EASE.out);
      if (d <= 0) return null;
      const y2 = -20 + 1120 * d;
      const x2 = x - SLANT * ((y2 + 20) / 1080);
      return (
        <g key={key}>
          <line x1={x + 4} y1={-20} x2={x2 + 4} y2={y2} stroke="rgba(0,0,0,0.6)" strokeWidth={34} />
          <line x1={x} y1={-20} x2={x2} y2={y2} stroke={corFundo} strokeWidth={2 * HALF + 2} />
          <line x1={x} y1={-20} x2={x2} y2={y2} stroke={corDestaque} strokeWidth={2 * HALF - 7} opacity={0.9} />
        </g>
      );
    };

    content = (
      <div style={{position: 'absolute', inset: 0, background: corFundo, overflow: 'hidden'}}>
        {f < cut(2) + 2 && (
          <div style={{position: 'absolute', inset: 0}}>
            <PanelBg lx={960} ly={520} corDestaque={corDestaque} corFundo={corFundo} />
            <Shot cam={{...OPEN, s: OPEN.s * 1.04}} imagemSrc={imagemSrc} corDestaque={corDestaque} />
            <div style={{position: 'absolute', inset: 0, background: alpha(corFundo, 0.72)}} />
          </div>
        )}
        {paineis.map((p, i) => {
          if (f < cut(i)) return null;
          const popP = ramp(f, cut(i), POP, EASE.snappy);
          const flash = 1 - ramp(f, cut(i), 4, EASE.out);
          const shot = (
            <Shot cam={p.cam} imagemSrc={imagemSrc} corDestaque={corDestaque} objectPosition={p.obj} />
          );
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                inset: 0,
                overflow: 'hidden',
                clipPath: p.clip,
                zIndex: i === 2 ? 3 : 1,
                transform: `scale(${mix(1.07, 1, popP).toFixed(4)})`,
                transformOrigin: `${p.ox}px 540px`,
              }}
            >
              <PanelBg lx={p.bg.lx} ly={p.bg.ly} corDestaque={corDestaque} corFundo={corFundo} />
              {i === 2 ? <SpeedBlur vx={contentV} amount={0.14} max={20}>{shot}</SpeedBlur> : shot}
              {i === 2 && (
                <SpeedLines f={f} at={cut(2)} cx={P3.cx} cy={540} corDestaque={corDestaque} />
              )}
              {flash > 0.01 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: `radial-gradient(ellipse at 50% 50%, ${alpha('#ffffff', 0.7 * flash)}, ${alpha(corDestaque, 0.35 * flash)})`,
                  }}
                />
              )}
            </div>
          );
        })}
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none'}}>
          {e > B1 + HALF && seam(B1, cut(1), 's1')}
        </svg>
        <div style={{position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none'}}>
          <SpeedBlur vx={seamV} amount={0.1} max={18}>
            <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
              {f < EXP0 ? seam(B2, cut(2), 's2') : seam(e, cut(2), 's2')}
            </svg>
          </SpeedBlur>
        </div>
      </div>
    );
  }

  return (
    <PalcoEfeito corFundo={corFundo} larguraPalco={larguraPalco} alturaPalco={alturaPalco} paddingHorizontal={0}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 1920,
          height: 1080,
          transform: `translate(-50%, -50%) scale(${stageScale.toFixed(4)})`,
          transformOrigin: 'center center',
        }}
      >
        {content}
      </div>
    </PalcoEfeito>
  );
};
