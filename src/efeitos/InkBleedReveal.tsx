import React from 'react';
import {EASE, EfeitoBaseProps, MidiaSegura, PalcoEfeito, alpha, mix, ramp, useProgresso} from './_shared';

export interface InkBleedRevealProps extends EfeitoBaseProps {
  /** PNG protagonista (prioritário sobre imagemNovaSrc). */
  imagemSrc?: string;
  /** Alias legado — usado apenas se imagemSrc não vier. */
  imagemNovaSrc?: string;
  /** Cor do palco revelado (escura por padrão). */
  corFundoNovo?: string;
}

const CX = 960;
const CY = 540;

export const InkBleedReveal: React.FC<InkBleedRevealProps> = ({
  imagemSrc,
  imagemNovaSrc,
  duracaoFrames = 130,
  corDestaque = '#22C55E',
  corFundo = '#07090E',
  corFundoNovo = '#07090E',
  larguraPalco = 1080,
  alturaPalco = 960,
}) => {
  const {t} = useProgresso(duracaoFrames);
  const f = t * 130;
  const src = imagemSrc ?? imagemNovaSrc;
  const stageScale = Math.min(larguraPalco / 1920, alturaPalco / 1080);

  const dropR =
    f < 14 ? 0 : mix(0, 18, ramp(f, 14, 4, EASE.overshoot)) * (1 - ramp(f, 18, 4, EASE.out));

  const bleedP = ramp(f, 20, 78, EASE.out);
  const damp = 1 - ramp(f, 78, 20, EASE.linear);
  const wobble = 1 + 0.08 * damp * Math.sin(f * 0.6);
  const r = bleedP * 1450 * wobble;

  const inkLead = mix(20, 42, bleedP) * (1 - ramp(f, 88, 12, EASE.linear));
  const rInk = r > 1 ? r + inkLead : 0;
  const rCore = r > 1 ? r + inkLead * 0.52 : 0;
  const rHalo = r > 1 ? r + inkLead * 1.45 : 0;
  const dispScale = mix(60, 160, bleedP);

  const develop = mix(1.035, 1, ramp(f, 22, 66, EASE.smooth));
  const settled = f >= 100;

  /** Cena final: palco escuro + produto grande, centralizado e com glow de corDestaque. */
  const revelado = (
    <div
      style={{
        width: 1920,
        height: 1080,
        position: 'relative',
        overflow: 'hidden',
        background: `radial-gradient(ellipse 64% 66% at 50% 50%, ${alpha(corDestaque, 0.16)} 0%, ${corFundoNovo} 70%)`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 460,
          top: 40,
          width: 1000,
          height: 1000,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${corDestaque} 0%, transparent 66%)`,
          opacity: 0.22,
          filter: 'blur(54px)',
        }}
      />
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        {src ? (
          <div style={{position: 'relative', width: 880, height: 880, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <div style={{position: 'absolute', inset: 0, filter: 'blur(30px)', opacity: 0.5}}>
              <MidiaSegura src={src} style={{width: '100%', height: '100%', objectFit: 'contain'}} />
            </div>
            <MidiaSegura
              src={src}
              fallbackCor={corDestaque}
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                filter: `drop-shadow(0 36px 54px rgba(0,0,0,0.72)) drop-shadow(0 0 30px ${alpha(corDestaque, 0.38)})`,
              }}
            />
          </div>
        ) : (
          <div style={{width: 880, height: 880, borderRadius: '50%', border: `2px solid ${alpha(corDestaque, 0.3)}`}} />
        )}
      </div>
    </div>
  );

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
        {/* Fundo escuro desde o primeiro frame — sem papel bege/claro. */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse 70% 72% at 50% 50%, ${alpha(corDestaque, 0.1)} 0%, ${corFundo} 74%)`,
          }}
        />

        {settled ? (
          <div style={{position: 'absolute', inset: 0}}>{revelado}</div>
        ) : (
          <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0}}>
            <defs>
              <filter id="ink-bleed-new" x="-40%" y="-40%" width="180%" height="180%">
                <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="7" result="noise" />
                <feDisplacementMap in="SourceGraphic" in2="noise" scale={dispScale} xChannelSelector="R" yChannelSelector="G" />
              </filter>
              <filter id="ink-bleed-ink" x="-40%" y="-40%" width="180%" height="180%">
                <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="7" result="noise" />
                <feDisplacementMap in="SourceGraphic" in2="noise" scale={dispScale} xChannelSelector="R" yChannelSelector="G" result="d" />
                <feGaussianBlur in="d" stdDeviation="14" />
              </filter>
              <filter id="ink-bleed-core" x="-40%" y="-40%" width="180%" height="180%">
                <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="7" result="noise" />
                <feDisplacementMap in="SourceGraphic" in2="noise" scale={dispScale} xChannelSelector="R" yChannelSelector="G" result="d" />
                <feGaussianBlur in="d" stdDeviation="5" />
              </filter>
              <filter id="ink-bleed-halo" x="-40%" y="-40%" width="180%" height="180%">
                <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" seed="7" result="noise" />
                <feDisplacementMap in="SourceGraphic" in2="noise" scale={dispScale * 1.3} xChannelSelector="R" yChannelSelector="G" result="d" />
                <feGaussianBlur in="d" stdDeviation="34" />
              </filter>
              <mask id="ink-mask-halo" maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080">
                <rect x="0" y="0" width="1920" height="1080" fill="black" />
                {rHalo > 0 && <circle cx={CX} cy={CY} r={rHalo} fill="white" filter="url(#ink-bleed-halo)" />}
              </mask>
              <mask id="ink-mask-edge" maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080">
                <rect x="0" y="0" width="1920" height="1080" fill="black" />
                {rInk > 0 && <circle cx={CX} cy={CY} r={rInk} fill="white" filter="url(#ink-bleed-ink)" />}
                {dropR > 0.5 && <circle cx={CX} cy={CY} r={dropR} fill="white" />}
              </mask>
              <mask id="ink-mask-core" maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080">
                <rect x="0" y="0" width="1920" height="1080" fill="black" />
                {rCore > 0 && <circle cx={CX} cy={CY} r={rCore} fill="white" filter="url(#ink-bleed-core)" />}
                {dropR > 0.5 && <circle cx={CX} cy={CY} r={dropR * 0.86} fill="white" />}
              </mask>
              <mask id="ink-mask-new" maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080">
                <rect x="0" y="0" width="1920" height="1080" fill="black" />
                {r > 0.5 && <circle cx={CX} cy={CY} r={r} fill="white" filter="url(#ink-bleed-new)" />}
              </mask>
            </defs>
            {/* O "ink" é a própria cor de destaque em camadas de brilho sutil. */}
            <rect x="0" y="0" width="1920" height="1080" fill={corDestaque} opacity={0.14} mask="url(#ink-mask-halo)" />
            <rect x="0" y="0" width="1920" height="1080" fill={corDestaque} opacity={0.3} mask="url(#ink-mask-edge)" />
            <rect x="0" y="0" width="1920" height="1080" fill={corDestaque} opacity={0.5} mask="url(#ink-mask-core)" />
            <g mask="url(#ink-mask-new)">
              <foreignObject x="0" y="0" width="1920" height="1080">
                <div
                  style={{
                    width: 1920,
                    height: 1080,
                    transform: `scale(${develop})`,
                    transformOrigin: `${CX}px ${CY}px`,
                  }}
                >
                  {revelado}
                </div>
              </foreignObject>
            </g>
          </svg>
        )}
      </div>
    </PalcoEfeito>
  );
};
