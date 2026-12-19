import React from 'react';
import {Easing, interpolate} from 'remotion';
import {EASE, EfeitoBaseProps, MidiaSegura, PalcoEfeito, alpha, mix, ramp, useProgresso} from './_shared';

/**
 * Carta-presente: gira no ar, pousa e recebe sheen. O PNG real aparece na janela
 * do card e não há nenhum texto de baralho/template - só a caixa e o produto.
 */
export interface MagicianCardFlourishProps extends EfeitoBaseProps {
  /** PNG real exibido dentro da carta-presente. */
  imagemSrc?: string;
  /** Frame relativo ao início do efeito em que a carta pousa. */
  pousoFrame?: number;
}

const CARD_W = 380;
const CARD_H = 540;
const AX = CARD_W / Math.hypot(CARD_W, CARD_H);
const AY = CARD_H / Math.hypot(CARD_W, CARD_H);
const TAKEOFF = 9;
const TURNS = 13;
const FINAL_SCALE = 1.72;
const CX = 960;
const CY = 540;

const confete = (seed: number) => {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const CONFETES = Array.from({length: 22}, (_, i) => ({
  x: (confete(i * 3.1) - 0.5) * 900,
  y0: -80 - confete(i * 5.7) * 260,
  v: 160 + confete(i * 7.3) * 260,
  rot: confete(i * 11.9) * 360,
  vr: (confete(i * 13.1) - 0.5) * 420,
  w: 8 + confete(i * 17.3) * 12,
  h: 5 + confete(i * 19.7) * 8,
  delay: confete(i * 23.9) * 14,
}));

export const MagicianCardFlourish: React.FC<MagicianCardFlourishProps> = ({
  imagemSrc,
  pousoFrame = 27,
  duracaoFrames = 75,
  corDestaque = '#F59E0B',
  corFundo = '#07090E',
  larguraPalco = 1080,
  alturaPalco = 960,
}) => {
  const {dur, frame} = useProgresso(duracaoFrames);
  const f = (Math.min(frame, dur - 1) / dur) * 156;

  // Pouso reposicionável: o frame real é convertido para o tempo nativo do efeito.
  const LAND = Math.min(Math.max(24, (pousoFrame / Math.max(1, dur)) * 156), 144);
  const FLIGHT = Math.max(18, LAND - TAKEOFF);
  const SHEEN_START = LAND + 8;
  const SHEEN_DUR = 26;

  const starOp = f < TAKEOFF ? ramp(f, 0, 3, EASE.out) : 1 - ramp(f, TAKEOFF, 4, EASE.out);
  const starRot = f * 10;

  const flyU =
    f < TAKEOFF
      ? 0
      : interpolate(f, [TAKEOFF, LAND], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        });
  const theta = flyU * TURNS * 360;
  const sc = f < TAKEOFF ? 0.1 : mix(0.25, FINAL_SCALE, flyU);
  const arcX = Math.sin(flyU * Math.PI) * 180;
  const arcY = -Math.sin(flyU * Math.PI) * 110;
  const pulseP = ramp(f, LAND, 22, EASE.out);
  const sheenP = ramp(f, SHEEN_START, SHEEN_DUR, EASE.smooth);
  const posou = f >= LAND;
  const stageScale = Math.min(larguraPalco / 1920, alturaPalco / 1080);

  const brilho = Math.max(1 - Math.abs(f - LAND) / 10, 0);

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
          background: `radial-gradient(ellipse 60% 60% at ${CX}px ${CY}px, ${alpha(corDestaque, 0.14)} 0%, ${corFundo} 72%)`,
        }}
      >
        {/* Estrela de abertura no ponto de pouso */}
        {starOp > 0.01 && (
          <div
            style={{
              position: 'absolute',
              left: CX - 140,
              top: CY - 140,
              width: 280,
              height: 280,
              opacity: starOp,
              transform: `rotate(${starRot}deg) scale(${(0.7 + 0.5 * starOp).toFixed(3)})`,
            }}
          >
            <div style={{position: 'absolute', left: 0, right: 0, top: 138, height: 4, background: 'linear-gradient(90deg, transparent, #ffffff, transparent)'}} />
            <div style={{position: 'absolute', top: 0, bottom: 0, left: 138, width: 4, background: 'linear-gradient(180deg, transparent, #ffffff, transparent)'}} />
          </div>
        )}

        {/* Pulso de luz ao travar */}
        {posou && pulseP < 1 && (
          <div
            style={{
              position: 'absolute',
              left: CX - (CARD_W * FINAL_SCALE) / 2 - pulseP * 90,
              top: CY - (CARD_H * FINAL_SCALE) / 2 - pulseP * 90,
              width: CARD_W * FINAL_SCALE + pulseP * 180,
              height: CARD_H * FINAL_SCALE + pulseP * 180,
              borderRadius: 44,
              border: `4px solid ${corDestaque}`,
              opacity: (1 - pulseP) * 0.7,
            }}
          />
        )}

        {/* Confete do presente depois do pouso */}
        {posou &&
          CONFETES.map((c, i) => {
            const idade = Math.max(0, f - (LAND + c.delay));
            const queda = idade * c.v * 0.16;
            const y = CY + c.y0 * 0.2 + queda;
            if (y > 980) return null;
            const op = Math.min(1, idade / 3) * Math.max(0, 1 - idade / 90);
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: CX + c.x + Math.sin((idade + i) * 0.08) * 18,
                  top: y,
                  width: c.w,
                  height: c.h,
                  borderRadius: 2,
                  background: i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? corDestaque : '#FDE68A',
                  opacity: op,
                  transform: `rotate(${(c.rot + idade * c.vr * 0.02).toFixed(1)}deg)`,
                }}
              />
            );
          })}

        {/* Carta-presente girando no eixo diagonal e travando sem rebote */}
        {f >= TAKEOFF && (
          <div
            style={{
              position: 'absolute',
              left: CX + arcX - CARD_W / 2,
              top: CY + arcY - CARD_H / 2,
              width: CARD_W,
              height: CARD_H,
              perspective: 1200,
              transform: `scale(${sc.toFixed(4)}) rotate3d(${AX.toFixed(3)}, ${AY.toFixed(3)}, 0, ${theta.toFixed(2)}deg)`,
            }}
          >
            <div
              style={{
                width: CARD_W,
                height: CARD_H,
                borderRadius: 26,
                boxSizing: 'border-box',
                position: 'relative',
                overflow: 'hidden',
                background:
                  'linear-gradient(165deg, #2A1B08 0%, #1B1206 48%, #0C0803 100%)',
                boxShadow: `inset 0 0 0 1.5px ${alpha('#FFD79A', 0.22)}, 0 30px 70px rgba(0,0,0,0.65), 0 0 60px ${alpha(corDestaque, 0.2 + 0.3 * brilho)}`,
              }}
            >
              {/* Tampa da caixa */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  height: 118,
                  background: 'linear-gradient(180deg, #3B2708 0%, #241705 100%)',
                  boxShadow: '0 10px 24px rgba(0,0,0,0.45), inset 0 -2px 0 rgba(255,215,154,0.14)',
                }}
              />
              {/* Fita vertical */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: CARD_W / 2 - 30,
                  width: 60,
                  background: `linear-gradient(90deg, ${alpha(corDestaque, 0.55)} 0%, ${corDestaque} 50%, ${alpha(corDestaque, 0.55)} 100%)`,
                  opacity: 0.85,
                }}
              />
              {/* Fita horizontal */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 118,
                  height: 46,
                  background: `linear-gradient(180deg, ${alpha(corDestaque, 0.55)} 0%, ${corDestaque} 50%, ${alpha(corDestaque, 0.55)} 100%)`,
                  opacity: 0.85,
                }}
              />
              {/* Laço */}
              <div style={{position: 'absolute', left: CARD_W / 2 - 90, top: 72, width: 180, height: 96}}>
                <div style={{position: 'absolute', left: 2, top: 10, width: 78, height: 58, borderRadius: '50% 50% 50% 12px', border: `10px solid ${corDestaque}`, transform: 'rotate(-20deg)', boxSizing: 'border-box', boxShadow: `inset 0 0 14px rgba(0,0,0,0.35)`}} />
                <div style={{position: 'absolute', right: 2, top: 10, width: 78, height: 58, borderRadius: '50% 50% 12px 50%', border: `10px solid ${corDestaque}`, transform: 'rotate(20deg)', boxSizing: 'border-box', boxShadow: `inset 0 0 14px rgba(0,0,0,0.35)`}} />
                <div style={{position: 'absolute', left: 74, top: 30, width: 32, height: 32, borderRadius: 16, background: '#FFE3AF', boxShadow: `0 0 22px ${alpha(corDestaque, 0.9)}`}} />
                <div style={{position: 'absolute', left: 56, top: 56, width: 22, height: 34, background: corDestaque, transform: 'rotate(16deg)', borderRadius: 4, opacity: 0.9}} />
                <div style={{position: 'absolute', right: 56, top: 56, width: 22, height: 34, background: corDestaque, transform: 'rotate(-16deg)', borderRadius: 4, opacity: 0.9}} />
              </div>

              {/* Janela com o PNG real do produto */}
              <div
                style={{
                  position: 'absolute',
                  left: 34,
                  right: 34,
                  top: 196,
                  bottom: 34,
                  borderRadius: 20,
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 100%)',
                  border: `1px solid ${alpha('#FFD79A', 0.24)}`,
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 60% 55% at 50% 50%, ${alpha(corDestaque, 0.2)} 0%, transparent 76%)`}} />
                <MidiaSegura
                  src={imagemSrc}
                  fallbackCor={corDestaque}
                  style={{width: '92%', height: '88%', objectFit: 'contain', filter: 'drop-shadow(0 18px 28px rgba(0,0,0,0.55))'}}
                />
              </div>

              {/* Sheen diagonal depois de travar */}
              {f >= SHEEN_START && sheenP < 1 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: -60,
                    background: `linear-gradient(115deg, transparent ${(sheenP * 100 - 14).toFixed(1)}%, rgba(255,255,255,0.38) ${(sheenP * 100).toFixed(1)}%, transparent ${(sheenP * 100 + 14).toFixed(1)}%)`,
                    pointerEvents: 'none',
                  }}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </PalcoEfeito>
  );
};
