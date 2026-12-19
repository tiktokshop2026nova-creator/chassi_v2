import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

export const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

export const bezier = (x1: number, y1: number, x2: number, y2: number) => {
  if (x1 === y1 && x2 === y2) return (t: number) => clamp01(t);
  const ax = 1 - 3 * x2 + 3 * x1;
  const bx = 3 * x2 - 6 * x1;
  const cx = 3 * x1;
  const ay = 1 - 3 * y2 + 3 * y1;
  const by = 3 * y2 - 6 * y1;
  const cy = 3 * y1;
  const sx = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sy = (u: number) => ((ay * u + by) * u + cy) * u;
  const dx = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  const solve = (x: number) => {
    let u = x;
    for (let i = 0; i < 8; i++) {
      const err = sx(u) - x;
      if (Math.abs(err) < 1e-7) return u;
      const d = dx(u);
      if (Math.abs(d) < 1e-6) break;
      u -= err / d;
    }
    let lo = 0;
    let hi = 1;
    u = x;
    for (let i = 0; i < 40; i++) {
      const v = sx(u);
      if (Math.abs(v - x) < 1e-7) break;
      if (v < x) lo = u;
      else hi = u;
      u = (lo + hi) / 2;
    }
    return u;
  };
  return (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : sy(solve(t)));
};

export const EASE = {
  snappy: bezier(0.16, 1, 0.3, 1),
  out: bezier(0.22, 1, 0.36, 1),
  smooth: bezier(0.65, 0, 0.35, 1),
  swift: bezier(0.4, 0, 0.2, 1),
  exit: bezier(0.7, 0, 0.84, 0),
  anticip: bezier(0.5, -0.32, 0.25, 1),
  overshoot: bezier(0.34, 1.45, 0.64, 1),
  linear: (t: number) => clamp01(t),
};

export const E = {
  linear: (t: number) => clamp01(t),
  inQuad: (t: number) => t * t,
  outQuad: (t: number) => t * (2 - t),
  inOutQuad: (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  inCubic: (t: number) => t * t * t,
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  outQuart: (t: number) => 1 - Math.pow(1 - t, 4),
  outQuint: (t: number) => 1 - Math.pow(1 - t, 5),
  outExpo: (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  outBack: (t: number, s = 1.70158) =>
    1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  spring: (t: number, bounce = 0.25) => {
    const w = 8 + 8 * (1 - bounce);
    return 1 - Math.exp(-6 * t) * Math.cos(w * t * bounce * 2.2);
  },
};

export const ramp = (
  frame: number,
  start: number,
  dur: number,
  ease: (t: number) => number = EASE.snappy,
): number => ease(clamp01((frame - start) / Math.max(1e-6, dur)));

export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const lerp = (t: number, a: number, b: number): number => a + (b - a) * t;

/** Converte `#rgb` / `#rrggbb` em canais [r,g,b]; cores não-hex usam um fallback laranja. */
export const hexToRgb = (cor: string): [number, number, number] => {
  const bruto = cor.replace('#', '').trim();
  const hex = bruto.length === 3 ? bruto.split('').map((x) => x + x).join('') : bruto;
  if (!/^[0-9a-f]{6}$/i.test(hex)) return [255, 107, 26];
  const n = parseInt(hex, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export const alpha = (cor: string, a: number): string => {
  const [r, g, b] = hexToRgb(cor);
  return `rgba(${r},${g},${b},${a})`;
};

export const mixCor = (
  a: [number, number, number],
  b: [number, number, number],
  k: number,
): [number, number, number] => [
  Math.round(mix(a[0], b[0], k)),
  Math.round(mix(a[1], b[1], k)),
  Math.round(mix(a[2], b[2], k)),
];

export const rgbCss = ([r, g, b]: [number, number, number], a = 1): string =>
  `rgba(${r},${g},${b},${a})`;

export const seg = (
  t: number,
  t0: number,
  t1: number,
  ease: (x: number) => number = E.linear,
): number => ease(clamp01((t - t0) / Math.max(1e-6, t1 - t0)));

export const rand = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const velocity = (f: (frame: number) => number, frame: number): number =>
  f(frame + 0.5) - f(frame - 0.5);

export const useProgresso = (duracaoFrames?: number): {frame: number; dur: number; t: number} => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const dur = Math.max(2, duracaoFrames ?? durationInFrames);
  const t = clamp01(frame / Math.max(1, dur - 1));
  return {frame, dur, t};
};

export const FONT = {
  display: 'Anton, Impact, "Arial Black", sans-serif',
  sans: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif',
  mono: '"JetBrains Mono", "SF Mono", Consolas, monospace',
};

/**
 * Brilho radial em SVG (gradiente nativo, sem shorthand CSS herdado de template).
 * `cx`/`cy`/`rx`/`ry`/`ate` em % do container.
 */
export const BrilhoRadial: React.FC<{
  cor: string;
  opacidade: number;
  cx?: number;
  cy?: number;
  rx?: number;
  ry?: number;
  ate?: number;
  style?: React.CSSProperties;
}> = ({cor, opacidade, cx = 50, cy = 50, rx = 50, ry = 50, ate = 74, style}) => {
  const id = `brilho-${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', ...style}}
    >
      <defs>
        <radialGradient id={id} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={cor} stopOpacity={opacidade} />
          <stop offset={`${ate}%`} stopColor={cor} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id})`} />
    </svg>
  );
};

export const resolverSrc = (src: string): string =>
  src.startsWith('http://') ||
  src.startsWith('https://') ||
  src.startsWith('data:') ||
  src.startsWith('blob:')
    ? src
    : staticFile(src);

export const MidiaSegura: React.FC<{
  src?: string;
  alt?: string;
  style?: React.CSSProperties;
  fallbackCor?: string;
  fallbackLabel?: string;
}> = ({src, alt = '', style, fallbackCor = '#FF6B1A', fallbackLabel = ''}) => {
  if (src) {
    return <Img src={resolverSrc(src)} alt={alt} style={style} />;
  }
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 16,
        background: `linear-gradient(135deg, ${fallbackCor}33 0%, ${fallbackCor}14 100%)`,
        border: `2px solid ${fallbackCor}66`,
        color: fallbackCor,
        fontFamily: FONT.display,
        fontSize: 28,
        letterSpacing: 1,
        ...style,
      }}
    >
      {fallbackLabel}
    </div>
  );
};

export const SpeedBlur: React.FC<{
  vx: number;
  vy?: number;
  amount?: number;
  max?: number;
  children: React.ReactNode;
}> = ({vx, vy = 0, amount = 0.4, max = 28, children}) => {
  const rid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const speed = Math.hypot(vx, vy);
  const sd = Math.min(max, speed * amount);
  if (sd < 0.35) {
    return <div style={{position: 'absolute', inset: 0}}>{children}</div>;
  }
  const deg = (Math.atan2(vy, vx) * 180) / Math.PI;
  const id = `sb-${rid}`;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <svg width={0} height={0} style={{position: 'absolute'}} aria-hidden>
        <filter id={id} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={`${sd.toFixed(2)} 0`} />
        </filter>
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `rotate(${deg}deg)`,
          filter: `url(#${id})`,
        }}
      >
        <div style={{position: 'absolute', inset: 0, transform: `rotate(${-deg}deg)`}}>
          {children}
        </div>
      </div>
    </div>
  );
};

/** Tema visual do Chassi 1 replicado no Chassi 2: azul dividido (gancho/CTA) ou branco limpo. */
export type TemaEfeito = 'azul' | 'claro';

/** Paleta limpa do Diretor v3.2: azul e o destaque dos Beats 01..08; laranja so no CTA. */
export const AZUL_CHASSI = '#2563EB';
export const LARANJA_CTA = '#FF6B00';
export const VERDE_CHASSI = '#10B981';

// ============================================================================
// CONTRATO DO CARD (Diretor v3.2 - `em_cima.card`, `cor_card`, `cor_texto`)
// ============================================================================

/** Modo do card que envolve o PNG do efeito. */
export type CardModo = 'solido' | 'translucido' | 'nenhum';

/** Presets de cor do card - `laranja` e exclusivo do CTA (Beat 09). */
export type CorCard = 'azul' | 'verde' | 'vermelho' | 'roxo' | 'laranja';

/** Cor do texto sobre o card/headline. */
export type CorTexto = 'branco' | 'escuro';

export const PRESET_COR_CARD: Record<CorCard, string> = {
  azul: AZUL_CHASSI,
  verde: VERDE_CHASSI,
  vermelho: '#EF4444',
  roxo: '#7C3AED',
  laranja: LARANJA_CTA,
};

export interface EstiloCard {
  background: string;
  border: string;
  boxShadow: string;
  borderRadius: number;
  overflow: 'hidden' | 'visible';
}

/**
 * Resolve o visual do card do efeito a partir do contrato do Diretor v3.2:
 * - `translucido`: fundo leve que deixa o quadriculado do palco aparecer;
 * - `solido`: preenchido no preset de `cor_card`;
 * - `nenhum`: container 100% transparente (so a animacao fisica do PNG fica).
 * Sem `card`, devolve null e o efeito conserva o visual legado.
 */
export const estiloDoCard = (card?: CardModo, corCard?: CorCard): EstiloCard | null => {
  if (!card) return null;
  const cor = PRESET_COR_CARD[corCard ?? 'azul'];
  const [r, g, b] = hexToRgb(cor);
  if (card === 'nenhum') {
    return {
      background: 'transparent',
      border: 'none',
      boxShadow: 'none',
      borderRadius: 0,
      overflow: 'visible',
    };
  }
  if (card === 'translucido') {
    return {
      background: `rgba(${r}, ${g}, ${b}, 0.06)`,
      border: `1px solid rgba(${r}, ${g}, ${b}, 0.18)`,
      boxShadow: '0 18px 44px rgba(15, 23, 42, 0.10)',
      borderRadius: 34,
      overflow: 'hidden',
    };
  }
  return {
    background: `linear-gradient(165deg, ${cor} 0%, ${rgbCss(mixCor([r, g, b], [0, 0, 0], 0.16))} 100%)`,
    border: '1.5px solid rgba(255, 255, 255, 0.30)',
    boxShadow: '0 26px 60px -18px rgba(15, 23, 42, 0.38)',
    borderRadius: 34,
    overflow: 'hidden',
  };
};

export interface EfeitoBaseProps {
  /** Duracao alvo do efeito em frames (padrao varia por efeito) */
  duracaoFrames?: number;
  /** Cor de destaque principal */
  corDestaque?: string;
  /** Cor de fundo do palco */
  corFundo?: string;
  /** Largura do palco (padrao 1080) */
  larguraPalco?: number;
  /** Altura do palco superior 50/50 (padrao 960) */
  alturaPalco?: number;
  /** Tema do fundo do beat: 'azul' (gancho/CTA) ou 'claro' (branco claroColorido). */
  tema?: TemaEfeito;
  /** Modo do card do efeito (contrato do Diretor v3.2). */
  card?: CardModo;
  /** Preset de cor do card. */
  corCard?: CorCard;
  /** Cor do texto sobre o card/headline. */
  corTexto?: CorTexto;
}

export const PalcoEfeito: React.FC<{
  corFundo?: string;
  larguraPalco?: number;
  alturaPalco?: number;
  paddingHorizontal?: number;
  children: React.ReactNode;
}> = ({
  corFundo = '#F5F4F0',
  larguraPalco = 1080,
  alturaPalco = 960,
  paddingHorizontal = 56,
  children,
}) => (
  <AbsoluteFill
    style={{
      width: larguraPalco,
      height: alturaPalco,
      background: corFundo,
      overflow: 'hidden',
      boxSizing: 'border-box',
      paddingLeft: paddingHorizontal,
      paddingRight: paddingHorizontal,
    }}
  >
    {children}
  </AbsoluteFill>
);
