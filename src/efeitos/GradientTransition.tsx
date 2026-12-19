import React from 'react';
import {
  EASE,
  EfeitoBaseProps,
  MidiaSegura,
  PalcoEfeito,
  alpha,
  hexToRgb,
  mix,
  mixCor,
  ramp,
  rgbCss,
  useProgresso,
} from './_shared';

const SW = 480;
const SH = 270;

export interface GradientTransitionProps extends EfeitoBaseProps {
  /** PNG opcional, exibido centralizado caso informado. */
  imagemSrc?: string;
}

export const GradientTransition: React.FC<GradientTransitionProps> = ({
  imagemSrc,
  duracaoFrames = 200,
  corDestaque = '#22C55E',
  corFundo = '#07090E',
  larguraPalco = 1080,
  alturaPalco = 960,
}) => {
  const {dur, frame} = useProgresso(duracaoFrames);
  const f = (frame / dur) * 200;

  // Toda a paleta nasce de corDestaque + corFundo: nada de roxo/magenta hardcoded.
  const base = hexToRgb(corDestaque);
  const fundo = hexToRgb(corFundo);
  const claro = mixCor(base, [255, 255, 255], 0.34);
  const medio = base;
  const escuro = mixCor(base, fundo, 0.74);

  const p1 = ramp(f, 0, 68, EASE.swift);
  const ang = mix(18, 198, p1);
  const bg1 = `linear-gradient(${ang.toFixed(2)}deg, ${rgbCss(claro)} 0%, ${rgbCss(medio)} 36%, ${rgbCss(escuro)} 74%, ${rgbCss(fundo)} 100%)`;

  const p2 = ramp(f, 56, 76, EASE.swift);
  const rcx = mix(26, 70, p2);
  const rcy = mix(74, 38, p2);
  const rr = mix(46, 82, p2);
  const rpx = (rr / 100) * SW;
  const bg2 = `radial-gradient(circle ${rpx.toFixed(1)}px at ${rcx.toFixed(2)}% ${rcy.toFixed(2)}%, ${rgbCss(claro)} 0%, ${rgbCss(medio)} 38%, ${rgbCss(fundo)} 100%)`;

  const p3 = ramp(f, 118, 82, EASE.smooth);
  const from = mix(0, 250, p3);
  const bg3 = `conic-gradient(from ${from.toFixed(2)}deg at 60% 52%, ${rgbCss(claro)}, ${rgbCss(medio)}, ${rgbCss(escuro)}, ${rgbCss(claro)})`;

  const x12 = ramp(f, 56, 12, EASE.smooth);
  const x23 = ramp(f, 118, 14, EASE.smooth);
  const w1 = 1 - x12;
  const w2 = x12 - x23;
  const w3 = x23;

  const brilho = mix(0.12, 0.24, x23);
  const stageScale = Math.min(larguraPalco / 1920, alturaPalco / 1080);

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
        <div style={{position: 'absolute', left: 0, top: 0, width: SW, height: SH, transform: `scale(${1920 / SW})`, transformOrigin: '0 0'}}>
          <div style={{position: 'absolute', inset: 0, background: bg1, opacity: w1}} />
          <div style={{position: 'absolute', inset: 0, background: bg2, opacity: w2}} />
          {w3 > 0.001 && (
            <div style={{position: 'absolute', inset: 0, opacity: w3}}>
              <div style={{position: 'absolute', inset: -14, background: bg3, filter: 'blur(9px)'}} />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: `radial-gradient(ellipse 62% 78% at 60% 52%, ${alpha(corFundo, 0)} 18%, ${alpha(corFundo, 0.9)} 100%)`,
                }}
              />
            </div>
          )}
          {/* Varredura de luz sutil na cor de destaque. */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: brilho,
              background: `linear-gradient(${(ang + 90).toFixed(2)}deg, transparent 28%, ${alpha(corDestaque, 0.85)} 50%, transparent 72%)`,
            }}
          />
        </div>

        {imagemSrc && (
          <div style={{position: 'absolute', left: 660, top: 250, width: 600, height: 580, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <div
              style={{
                position: 'absolute',
                width: 560,
                height: 560,
                borderRadius: '50%',
                background: `radial-gradient(circle, ${corDestaque} 0%, transparent 68%)`,
                opacity: 0.22,
                filter: 'blur(46px)',
              }}
            />
            <MidiaSegura
              src={imagemSrc}
              fallbackCor={corDestaque}
              style={{
                position: 'relative',
                width: '92%',
                height: '92%',
                objectFit: 'contain',
                filter: `drop-shadow(0 30px 44px rgba(0,0,0,0.72)) drop-shadow(0 0 26px ${alpha(corDestaque, 0.4)})`,
              }}
            />
          </div>
        )}
      </div>
    </PalcoEfeito>
  );
};
