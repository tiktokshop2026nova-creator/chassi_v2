import React from 'react';
import {EASE, EfeitoBaseProps, MidiaSegura, PalcoEfeito, BrilhoRadial, alpha, clamp01, estiloDoCard, mix, ramp, useProgresso} from './_shared';

/**
 * Bullet-time: a câmera orbita o PNG real e o tempo congela numa janela exata.
 * Sem HUD, sem números, sem rótulos - só produto, luz e movimento.
 */
export interface BulletTimeFreezeOrbitProps extends EfeitoBaseProps {
  /** PNG real que protagoniza a órbita. */
  imagemSrc?: string;
  /** Frame relativo ao início do efeito em que o congelamento começa. */
  freezeInicio?: number;
  /** Frame relativo em que o congelamento termina. */
  freezeFim?: number;
  /** Frame relativo em que o ápice (zoom máximo) começa. */
  apiceInicio?: number;
  /** Frame relativo em que o ápice termina. */
  apiceFim?: number;
  /** Multiplicador de escala do PNG (1 = padrão; <1 reduz a presença). */
  escalaMidia?: number;
  /** Deslocamento vertical do PNG em px (negativo sobe), para folga acima da barra do RAIO-X. */
  deslocamentoY?: number;
}

/** Velocidade angular: 1 = tempo correndo, 0 = congelado, com rampas suaves. */
const velocidadeEm = (f: number, freezeInicio: number, freezeFim: number): number => {
  const rampa = 4;
  if (f <= freezeInicio - rampa) return 1;
  if (f < freezeInicio) return 1 - EASE.smooth((f - (freezeInicio - rampa)) / rampa);
  if (f <= freezeFim) return 0;
  if (f < freezeFim + rampa) return EASE.smooth((f - freezeFim) / rampa);
  return 1;
};

/** Integral determinística da velocidade até `alvo` (passo fixo de 0.25 frame). */
const giroAte = (alvo: number, freezeInicio: number, freezeFim: number): number => {
  const passo = 0.25;
  let soma = 0;
  for (let f = 0; f < alvo; f += passo) {
    soma += velocidadeEm(f + passo / 2, freezeInicio, freezeFim) * passo;
  }
  return soma;
};

const RAIOS = [
  {r: 300, incl: 0.34, op: 0.5},
  {r: 372, incl: 0.42, op: 0.32},
  {r: 452, incl: 0.5, op: 0.2},
];

const faiscas = (seed: number) => {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const MOTES = Array.from({length: 26}, (_, i) => ({
  ang: faiscas(i * 3.1) * 360,
  raio: 250 + faiscas(i * 5.7 + 1) * 330,
  z: (faiscas(i * 7.3 + 2) - 0.5) * 300,
  r: 2 + faiscas(i * 11.9 + 3) * 5,
  a: 0.25 + faiscas(i * 13.1 + 4) * 0.55,
}));

export const BulletTimeFreezeOrbit: React.FC<BulletTimeFreezeOrbitProps> = ({
  imagemSrc,
  freezeInicio = 40,
  freezeFim = 48,
  apiceInicio = 50,
  apiceFim = 59,
  escalaMidia = 1,
  deslocamentoY = 0,
  duracaoFrames = 120,
  corDestaque = '#10B981',
  corFundo = '#07090E',
  larguraPalco = 1080,
  alturaPalco = 960,
  tema,
  card,
  corCard,
}) => {
  const {frame, dur} = useProgresso(duracaoFrames);
  const f = Math.min(frame, dur - 1);
  const claro = tema === 'claro';
  // Contrato do card: 'nenhum' zera fundo/borda/sombra e libera mais presença do PNG.
  const estiloCard = estiloDoCard(card, corCard);
  const semCard = card === 'nenhum';
  const presenca = semCard ? 1.32 : 1;
  const caixaW = 660 * (semCard ? 1.45 : 1);
  const caixaH = 540 * (semCard ? 1.45 : 1);

  const giro = giroAte(f, freezeInicio, freezeFim);
  const angulo = giro * 1.45;
  const rad = (angulo * Math.PI) / 180;

  const congela =
    Math.min(ramp(f, freezeInicio - 2, 4, EASE.out), 1 - ramp(f, freezeFim, 6, EASE.smooth));
  const apiceT = clamp01((f - apiceInicio) / Math.max(1, apiceFim - apiceInicio));
  const apice = Math.sin(Math.PI * EASE.smooth(apiceT));

  const entrada = ramp(f, 0, 12, EASE.out);
  const escala = (mix(0.9, 1.02, entrada) + apice * 0.2) * escalaMidia;
  const inclinacao = -8 + Math.sin(rad * 0.5) * 5;

  return (
    <PalcoEfeito corFundo={corFundo} larguraPalco={larguraPalco} alturaPalco={alturaPalco} paddingHorizontal={0}>
      <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
        <BrilhoRadial cor={corDestaque} opacidade={0.2 + 0.14 * apice + 0.06 * congela} cy={46} rx={70} ry={58} />

        {/* Sombra de chão do palco claro: elipse desfocada sob o PNG em órbita */}
        {claro ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 860,
              height: 110,
              transform: `translate(-50%, ${(300 + deslocamentoY * 1.6).toFixed(1)}px)`,
              borderRadius: '50%',
              background: 'rgba(15, 23, 42, 0.16)',
              filter: 'blur(32px)',
              pointerEvents: 'none',
            }}
          />
        ) : null}

        {/* Estouro de luz no congelamento */}
        <BrilhoRadial
          cor={claro ? corDestaque : '#FFFFFF'}
          opacidade={(claro ? 0.16 : 0.3) * congela}
          rx={58}
          ry={58}
          ate={58}
        />

        {/* Anéis de órbita */}
        {RAIOS.map((anel, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: anel.r * 2 * presenca,
              height: anel.r * 2 * presenca,
              marginLeft: -anel.r * presenca,
              marginTop: -anel.r * presenca,
              borderRadius: '50%',
              border: `1.5px ${i === 1 ? 'dashed' : 'solid'} ${alpha(corDestaque, anel.op * (0.5 + 0.5 * entrada))}`,
              transform: `rotateX(72deg) rotateZ(${(angulo * (0.5 + i * 0.18) + i * 40).toFixed(2)}deg) scale(${(0.92 + 0.08 * apice).toFixed(3)})`,
              boxShadow: `0 0 ${(18 + 22 * apice).toFixed(0)}px ${alpha(corDestaque, 0.18)} inset`,
            }}
          />
        ))}

        {/* Faíscas orbitando */}
        {MOTES.map((m, i) => {
          const a = ((m.ang + angulo * 0.85) * Math.PI) / 180;
          const x = Math.cos(a) * m.raio;
          const y = Math.sin(a) * m.raio * 0.34 + m.z * 0.15;
          const vis = entrada * (0.45 + 0.55 * m.a);
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: m.r,
                height: m.r,
                marginLeft: x - m.r / 2,
                marginTop: y - m.r / 2,
                borderRadius: '50%',
                background: claro ? (i % 3 === 0 ? '#93C5FD' : corDestaque) : i % 3 === 0 ? '#FFFFFF' : corDestaque,
                opacity: vis,
                boxShadow: `0 0 ${(m.r * 3).toFixed(1)}px ${alpha(corDestaque, 0.8)}`,
              }}
            />
          );
        })}

        {/* O PNG real em órbita 3D */}
        <div style={{position: 'absolute', inset: 0, perspective: 1500, perspectiveOrigin: '50% 46%'}}>
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 0,
              height: 0,
              transformStyle: 'preserve-3d',
              transform: `rotateX(${inclinacao.toFixed(2)}deg) rotateY(${(-18 + 26 * Math.sin(rad)).toFixed(2)}deg) translateZ(${(apice * 90).toFixed(1)}px)`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: -caixaW / 2,
                top: -caixaH / 2,
                width: caixaW,
                height: caixaH,
                borderRadius: estiloCard ? estiloCard.borderRadius : 38,
                background: estiloCard
                  ? estiloCard.background
                  : claro
                    ? 'linear-gradient(160deg, rgba(255,255,255,0.98) 0%, rgba(239,246,255,0.98) 100%)'
                    : 'linear-gradient(160deg, rgba(23,32,45,0.96) 0%, rgba(10,14,22,0.98) 100%)',
                border: estiloCard
                  ? estiloCard.border
                  : `1.5px solid ${alpha(corDestaque, 0.3 + 0.3 * apice)}`,
                boxShadow: estiloCard
                  ? estiloCard.boxShadow
                  : claro
                    ? `0 34px 90px rgba(15, 23, 42, 0.24), 0 0 ${(30 + 40 * apice).toFixed(0)}px ${alpha(corDestaque, 0.2 + 0.22 * congela)}`
                    : `0 44px 110px rgba(0,0,0,0.72), 0 0 ${(40 + 50 * apice).toFixed(0)}px ${alpha(corDestaque, 0.25 + 0.25 * congela)}`,
                transform: `translateY(${deslocamentoY.toFixed(1)}px) scale(${escala.toFixed(3)})`,
                overflow: estiloCard ? estiloCard.overflow : 'hidden',
              }}
            >
              {!semCard && <BrilhoRadial cor={corDestaque} opacidade={0.22} cy={54} rx={64} ry={58} />}
              {imagemSrc && (
                <div style={{position: 'absolute', inset: semCard ? 10 : 20}}>
                  <MidiaSegura
                    src={imagemSrc}
                    fallbackCor={corDestaque}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      filter: 'drop-shadow(0 26px 40px rgba(0,0,0,0.65))',
                    }}
                  />
                </div>
              )}
              {/* Varredura de luz no congelamento */}
              {!semCard && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    opacity: congela * 0.9,
                    background: `linear-gradient(112deg, transparent ${(24 + 38 * congela).toFixed(1)}%, ${alpha('#FFFFFF', 0.18)} ${(38 + 38 * congela).toFixed(1)}%, transparent ${(52 + 38 * congela).toFixed(1)}%)`,
                  }}
                />
              )}
            </div>
          </div>
        </div>

        {/* Linhas de tensão no congelamento */}
        {congela > 0.02 &&
          Array.from({length: 10}, (_, i) => {
            const lado = i % 2 === 0 ? 1 : -1;
            const y = 18 + i * 9.4;
            const comp = (10 + faiscas(i * 4.7) * 16) * congela;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  top: `${y}%`,
                  [lado === 1 ? 'left' : 'right']: 0,
                  width: `${comp}%`,
                  height: 2,
                  background: `linear-gradient(${lado === 1 ? '90deg' : '270deg'}, transparent, ${alpha(corDestaque, 0.6)} 70%, ${claro ? corDestaque : '#FFFFFF'})`,
                  opacity: congela * 0.7,
                }}
              />
            );
          })}
      </div>
    </PalcoEfeito>
  );
};
