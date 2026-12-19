import React from 'react';
import {Easing, interpolate} from 'remotion';
import {EASE, EfeitoBaseProps, MidiaSegura, PalcoEfeito, BrilhoRadial, alpha, mix, ramp, useProgresso} from './_shared';

export interface SakugaTimingShiftProps extends EfeitoBaseProps {
  /** PNG que protagoniza a virada de tempo do cartão. */
  imagemSrc?: string;
  /** Frame (relativo ao início do efeito) em que o HIT/impacto deve ser cravado. */
  picoFrame?: number;
}

const W = 1920;
const NATIVO = 150;
const CARD_W = 1120;
const CARD_H = 848;
const CARD_Y = (1080 - CARD_H) / 2;
const X_LEFT = 60;
const X_RIGHT = 700;
const X_CENTER = (W - CARD_W) / 2;
const OVERSHOOT = 50;

const PICO_NATIVO = 48;

const C = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const h = (n: number) => {
  const s = Math.sin(n * 127.3) * 43758.5453;
  return s - Math.floor(s);
};

export const SakugaTimingShift: React.FC<SakugaTimingShiftProps> = ({
  imagemSrc,
  picoFrame,
  duracaoFrames = NATIVO,
  corDestaque = '#2563EB',
  corFundo = '#07090E',
  larguraPalco = 1080,
  alturaPalco = 960,
  tema,
}) => {
  const {t} = useProgresso(duracaoFrames);
  const f = t * NATIVO;
  const stageScale = Math.min(larguraPalco / 1920, alturaPalco / 1080);

  // Compatibilidade: sem `tema` o efeito mantém a folha de animação original.
  const tematico = tema !== undefined;
  const claro = tema === 'claro';

  // O pico é reposicionável: o HIT cai exatamente em `picoFrame` (frames reais).
  const switchF =
    picoFrame === undefined
      ? PICO_NATIVO
      : (Math.min(Math.max(picoFrame, 0), duracaoFrames - 1) / Math.max(1, duracaoFrames - 1)) * NATIVO;
  const arriveF = switchF + 20;
  const settleF = switchF + 26;

  const pos1 = (x: number) => interpolate(x, [0, switchF - 3], [X_LEFT, X_RIGHT], C);
  const pos2 = (x: number) =>
    x < arriveF
      ? interpolate(x, [switchF, arriveF], [X_RIGHT, X_CENTER - OVERSHOOT], {
          ...C,
          easing: Easing.out(Easing.poly(4)),
        })
      : interpolate(x, [arriveF, settleF], [X_CENTER - OVERSHOOT, X_CENTER], {
          ...C,
          easing: Easing.inOut(Easing.cubic),
        });

  const ink = tematico ? (claro ? '#0F172A' : '#FFFFFF') : '#EDF2F7';
  const pencil = claro ? '#2563EB' : '#8FB4DE';

  const onThrees = f < switchF;
  const impact = f >= switchF && f < switchF + 1.2;

  const q = Math.floor(f / 3) * 3;
  const drawing = Math.floor(q / 3);
  const x = onThrees ? pos1(q) : pos2(f);

  const rot = onThrees
    ? Math.sin(q * 0.7) * 5
    : interpolate(f, [switchF, switchF + 8], [-4, 0], {...C, easing: Easing.out(Easing.cubic)});
  const hop = onThrees ? (drawing % 2 === 0 ? -18 : -2) : 0;
  const poseSX = onThrees ? (drawing % 2 === 0 ? 0.97 : 1.035) : 1;
  const poseSY = onThrees ? (drawing % 2 === 0 ? 1.035 : 0.97) : 1;

  const v = onThrees ? 0 : Math.abs(pos2(f) - pos2(f - 1));
  const sFac = Math.min(v / 60, 1);
  const stretchX = 1 + 0.3 * sFac;
  const stretchY = 1 - 0.1 * sFac;

  const sqX = interpolate(f, [settleF - 2, settleF + 1, settleF + 6], [1, 0.92, 1], {
    ...C,
    easing: Easing.out(Easing.cubic),
  });
  const sqY = interpolate(f, [settleF - 2, settleF + 1, settleF + 6], [1, 1.07, 1], {
    ...C,
    easing: Easing.out(Easing.cubic),
  });
  const shOff = onThrees ? (hop < -5 ? 18 : 10) : 10 + 10 * sFac;

  const cam = mix(1, 1.02, ramp(f, settleF, NATIVO - settleF, EASE.out));

  const speedLines =
    !onThrees && !impact && sFac > 0.08
      ? Array.from({length: 9}, (_, i) => {
          const yy = CARD_Y + 20 + h(i * 7.3 + f * 0.37) * (CARD_H - 40);
          const len = (160 + h(i * 3.1 + f) * 260) * sFac;
          const x0 = x + CARD_W * stretchX * 0.8 + h(i * 5.7 + f * 1.3) * 80;
          const th = 3 + h(i * 2.9) * 6;
          return {yy, len, x0, th};
        })
      : [];

  const cx = x + CARD_W / 2;
  const cy = CARD_Y + CARD_H / 2;
  const focusLines = impact
    ? Array.from({length: 64}, (_, i) => {
        const a = (i / 64) * Math.PI * 2 + h(i + f) * 0.05;
        const r0 = 300 + h(i * 1.7 + f) * 220;
        const r1 = 1500;
        const wd = 0.012 + h(i * 4.1) * 0.02;
        const p = (r: number, aa: number) => `${(cx + Math.cos(aa) * r).toFixed(1)},${(cy + Math.sin(aa) * r).toFixed(1)}`;
        return `M${p(r0, a)} L${p(r1, a - wd)} L${p(r1, a + wd)} Z`;
      }).join(' ')
    : '';

  return (
    <PalcoEfeito corFundo={corFundo} larguraPalco={larguraPalco} alturaPalco={alturaPalco} paddingHorizontal={0}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 1920,
          height: 1080,
          transform: `translate(-50%, -50%) scale(${(stageScale * cam).toFixed(4)})`,
          transformOrigin: 'center center',
        }}
      >
        {/* Furos da folha de animação (legado sem tema) */}
        {!tematico &&
          [-1, 0, 1].map((k) => (
            <div
              key={k}
              style={{
                position: 'absolute',
                top: 34,
                left: 960 + k * 330 - (k === 0 ? 50 : 17),
                width: k === 0 ? 100 : 34,
                height: 34,
                borderRadius: 17,
                background: 'rgba(0,0,0,0.35)',
                boxShadow: 'inset 0 3px 5px rgba(0,0,0,0.55)',
              }}
            />
          ))}

        {/* Guias de campo (legado sem tema) */}
        {!tematico && (
          <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
            <g stroke={alpha(pencil, 0.22)} strokeWidth={1.5} fill="none">
              <rect x={110} y={110} width={1700} height={860} rx={4} />
              <rect x={260} y={190} width={1400} height={700} strokeDasharray="10 8" />
              <line x1={940} x2={980} y1={540} y2={540} />
              <line x1={960} x2={960} y1={520} y2={560} />
              {Array.from({length: 17}, (_, i) => (
                <line key={i} x1={110 + i * 106.25} x2={110 + i * 106.25} y1={110} y2={124} />
              ))}
            </g>
          </svg>
        )}

        {/* Quadro de impacto */}
        {impact && (
          <div style={{position: 'absolute', inset: 0, background: corDestaque}}>
            <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
              <path d={focusLines} fill="#FFFFFF" opacity={0.9} />
            </svg>
          </div>
        )}

        {!tematico && !impact && (
          <div
            style={{
              position: 'absolute',
              left: X_CENTER - 10,
              top: CARD_Y - 10,
              width: CARD_W + 20,
              height: CARD_H + 20,
              borderRadius: 36,
              border: `2px dashed ${alpha(pencil, 0.4)}`,
              boxSizing: 'border-box',
            }}
          />
        )}

        {speedLines.length > 0 && (
          <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
            {speedLines.map((s, i) => (
              <path
                key={i}
                d={`M${s.x0} ${s.yy - s.th / 2} L${s.x0 + s.len} ${s.yy} L${s.x0} ${s.yy + s.th / 2} Z`}
                fill={ink}
                opacity={0.85}
              />
            ))}
          </svg>
        )}

        {/* Elemento em movimento */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: CARD_Y,
            transform: `translate(${x}px, ${hop}px) rotate(${rot}deg) scaleX(${stretchX * sqX * poseSX}) scaleY(${stretchY * sqY * poseSY})`,
            transformOrigin: '50% 100%',
          }}
        >
          {tematico ? (
            <>
              {/* Sombra de contato suave: o PNG flutua solto, sem moldura retangular */}
              <div
                style={{
                  position: 'absolute',
                  left: CARD_W * 0.16,
                  top: CARD_H - 30,
                  width: CARD_W * 0.68,
                  height: 64,
                  borderRadius: '50%',
                  background: claro ? 'rgba(15, 23, 42, 0.16)' : 'rgba(0, 0, 0, 0.44)',
                  filter: 'blur(26px)',
                  pointerEvents: 'none',
                }}
              />
              <div style={{position: 'relative', width: CARD_W, height: CARD_H}}>
                {imagemSrc && (
                  <MidiaSegura
                    src={imagemSrc}
                    fallbackCor={corDestaque}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      filter: claro
                        ? 'drop-shadow(0 30px 46px rgba(15, 23, 42, 0.26))'
                        : 'drop-shadow(0 34px 60px rgba(0, 0, 0, 0.58))',
                    }}
                  />
                )}
              </div>
            </>
          ) : (
            <>
              <div
                style={{
                  position: 'absolute',
                  left: shOff,
                  top: shOff + (onThrees ? -hop * 0.6 : 0),
                  width: CARD_W,
                  height: CARD_H,
                  borderRadius: 30,
                  background: '#000000',
                  opacity: 0.92,
                }}
              />
              <div
                style={{
                  width: CARD_W,
                  height: CARD_H,
                  borderRadius: 30,
                  background: 'linear-gradient(160deg, #151B26 0%, #0B0E15 72%)',
                  border: '2.5px solid rgba(255,255,255,0.16)',
                  boxSizing: 'border-box',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <BrilhoRadial cor={corDestaque} opacidade={0.34} cy={52} rx={62} ry={58} />
                {imagemSrc && (
                  <div style={{position: 'absolute', inset: 8}}>
                    <MidiaSegura
                      src={imagemSrc}
                      fallbackCor={corDestaque}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        filter: 'drop-shadow(0 22px 34px rgba(0,0,0,0.6))',
                      }}
                    />
                  </div>
                )}
                {[
                  {left: 12, top: 12, borderLeft: true, borderTop: true},
                  {right: 12, top: 12, borderRight: true, borderTop: true},
                  {left: 12, bottom: 12, borderLeft: true, borderBottom: true},
                  {right: 12, bottom: 12, borderRight: true, borderBottom: true},
                ].map((c, i) => (
                  <div
                    key={i}
                    style={{
                      position: 'absolute',
                      width: 26,
                      height: 26,
                      left: c.left,
                      top: c.top,
                      right: c.right,
                      bottom: c.bottom,
                      borderLeft: c.borderLeft ? `2.5px solid ${corDestaque}` : undefined,
                      borderTop: c.borderTop ? `2.5px solid ${corDestaque}` : undefined,
                      borderRight: c.borderRight ? `2.5px solid ${corDestaque}` : undefined,
                      borderBottom: c.borderBottom ? `2.5px solid ${corDestaque}` : undefined,
                      opacity: 0.85,
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </PalcoEfeito>
  );
};
