import React from 'react';
import {AbsoluteFill} from 'remotion';
import {EASE, EfeitoBaseProps, MidiaSegura, PalcoEfeito, BrilhoRadial, alpha, clamp01, estiloDoCard, mix, ramp, rand, useProgresso} from './_shared';

type Pose = {ry: number; rx: number; rz: number; s: number; y: number};

/**
 * 4 poses do ÚNICO card (espelham as chegadas do efeito aprovado: 0, 64, 128 e 190).
 * O card é sempre o mesmo elemento: a câmera só muda o ângulo - nada de clones.
 */
const POSES: Pose[] = [
  {ry: -14, rx: 7, rz: -3, s: 1, y: 10},
  {ry: 16, rx: -5, rz: 4, s: 1.05, y: -8},
  {ry: -18, rx: 9, rz: -5, s: 1.1, y: 8},
  {ry: 0, rx: 0, rz: 0, s: 1.24, y: 0},
];

const misturar = (a: Pose, b: Pose, t: number): Pose => ({
  ry: mix(a.ry, b.ry, t),
  rx: mix(a.rx, b.rx, t),
  rz: mix(a.rz, b.rz, t),
  s: mix(a.s, b.s, t),
  y: mix(a.y, b.y, t),
});

const CW = 1240;
const CH = 700;
const PERSP = 2600;

const MOTES = Array.from({length: 48}, (_, i) => ({
  x: -2400 + rand(i * 3.1) * 6200,
  y: -1800 + rand(i * 5.7 + 1) * 4400,
  z: -3000 + rand(i * 7.3 + 2) * 3400,
  r: 3 + rand(i * 11.9 + 3) * 7,
  a: 0.22 + rand(i * 13.1 + 4) * 0.5,
}));

export interface Basic3DSceneProps extends EfeitoBaseProps {
  /** PNG exibido no card 3D único e contínuo. */
  imagemSrc?: string;
}

export const Basic3DScene: React.FC<Basic3DSceneProps> = ({
  imagemSrc,
  duracaoFrames = 225,
  corDestaque = '#10B981',
  corFundo = '#07090E',
  larguraPalco = 1080,
  alturaPalco = 960,
  tema,
  card,
  corCard,
}) => {
  const {dur, frame} = useProgresso(duracaoFrames);
  const f = (frame / dur) * 225;
  const claro = tema === 'claro';
  const tematico = tema !== undefined;
  // Tema: card e PNG maiores para ocupar a área útil da metade superior desde o frame 0.
  const cw = tematico ? 1440 : CW;
  const ch = tematico ? 810 : CH;
  // Contrato do card: translucido/solido/nenhum. Sem `card`, mantém o visual legado.
  const estiloCard = estiloDoCard(card, corCard);
  const semCard = card === 'nenhum';

  // Um único card: a orientação mistura as 4 poses, sem multiplicar nem borrar.
  const u1 = ramp(f, 36, 28, EASE.smooth);
  const u2 = ramp(f, 96, 32, EASE.smooth);
  const u3 = ramp(f, 158, 32, EASE.smooth);
  let pose = misturar(POSES[0], POSES[1], u1);
  pose = misturar(pose, POSES[2], u2);
  pose = misturar(pose, POSES[3], u3);
  // respiração contínua (nítida) por cima da pose
  pose.ry += Math.sin(f * 0.045) * 2.5;
  pose.rx += Math.sin(f * 0.035 + 1.2) * 1.8;

  const entrada = ramp(f, 0, 10, EASE.out);
  const progresso = clamp01((f - 20) / 170);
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
        <AbsoluteFill style={{perspective: `${PERSP}px`}}>
          {/* Sombra de chão do palco claro: elipse desfocada sob o card (profundidade 3D) */}
          {claro ? (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: 1180,
                height: 130,
                transform: 'translate(-50%, 470px)',
                borderRadius: '50%',
                background: 'rgba(15, 23, 42, 0.16)',
                filter: 'blur(36px)',
                pointerEvents: 'none',
              }}
            />
          ) : null}
          {/* Poeira 3D ao fundo (parallax lento, nunca sobre o card) */}
          {MOTES.map((m, k) => (
            <div
              key={k}
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: m.r * 2,
                height: m.r * 2,
                marginLeft: -m.r,
                marginTop: -m.r,
                borderRadius: '50%',
                transform: `translate3d(${(m.x + Math.sin(f * 0.01 + k) * 50).toFixed(1)}px,${(m.y + Math.cos(f * 0.008 + k) * 40).toFixed(1)}px,${m.z.toFixed(1)}px)`,
                background: claro
                  ? `rgba(37, 99, 235, ${(m.a * 0.5).toFixed(3)})`
                  : `rgba(244, 239, 228, ${m.a})`,
                boxShadow: `0 0 ${(m.r * 2).toFixed(1)}px ${claro ? 'rgba(37, 99, 235, 0.55)' : 'rgba(244, 239, 228, 0.55)'}`,
              }}
            />
          ))}

          {/* O ÚNICO card/produto do beat - nítido do primeiro ao último frame */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: cw,
              height: ch,
              opacity: entrada,
              transform: `translate(-50%, -50%) translateY(${pose.y.toFixed(2)}px) rotateX(${pose.rx.toFixed(3)}deg) rotateY(${pose.ry.toFixed(3)}deg) rotateZ(${pose.rz.toFixed(3)}deg) scale(${pose.s.toFixed(4)})`,
              transformStyle: 'preserve-3d',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: estiloCard ? estiloCard.borderRadius : 34,
                overflow: estiloCard ? estiloCard.overflow : 'hidden',
                background: estiloCard
                  ? estiloCard.background
                  : claro
                    ? 'linear-gradient(165deg, #FFFFFF 0%, #F1F5F9 55%, #E2E8F0 100%)'
                    : 'linear-gradient(165deg, #1B212B 0%, #12161E 55%, #0B0E15 100%)',
                border: estiloCard
                  ? estiloCard.border
                  : claro
                    ? '1.5px solid rgba(37, 99, 235, 0.24)'
                    : '1.5px solid rgba(255,255,255,0.14)',
                boxShadow: estiloCard
                  ? estiloCard.boxShadow
                  : claro
                    ? 'inset 0 1.5px 0 rgba(255,255,255,0.9), 0 26px 60px -18px rgba(15, 23, 42, 0.35)'
                    : 'inset 0 1.5px 0 rgba(255,255,255,0.12), 0 30px 80px -10px rgba(0,0,0,0.7)',
              }}
            >
              {!semCard && (
                <BrilhoRadial
                  cor={card === 'solido' ? '#FFFFFF' : corDestaque}
                  opacidade={card === 'solido' ? 0.18 : claro ? 0.14 : 0.26}
                  cy={46}
                  rx={62}
                  ry={58}
                  ate={76}
                />
              )}
              {imagemSrc && (
                <div style={{position: 'absolute', inset: tematico ? 30 : 44}}>
                  <MidiaSegura
                    src={imagemSrc}
                    fallbackCor={corDestaque}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      filter: claro
                        ? 'drop-shadow(0 22px 34px rgba(15, 23, 42, 0.22))'
                        : 'drop-shadow(0 26px 40px rgba(0,0,0,0.6))',
                    }}
                  />
                </div>
              )}
              {!semCard && (
                <div style={{position: 'absolute', left: 80, right: 80, bottom: 64, display: 'flex', gap: 14}}>
                  {[0, 1, 2].map((k) => (
                    <div
                      key={k}
                      style={{
                        flex: 1,
                        height: 4,
                        borderRadius: 2,
                        background:
                          card === 'solido'
                            ? 'rgba(255, 255, 255, 0.30)'
                            : claro
                              ? 'rgba(15, 23, 42, 0.10)'
                              : 'rgba(255,255,255,0.1)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${(clamp01(progresso * 3 - k) * 100).toFixed(1)}%`,
                          background: corDestaque,
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </AbsoluteFill>
      </div>
    </PalcoEfeito>
  );
};
