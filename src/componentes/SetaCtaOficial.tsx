import React from 'react';
import {Easing, interpolate} from 'remotion';

/**
 * Seta laranja oficial do CTA (aponta para o carrinho laranja do TikTok Shop).
 *
 * Código copiado LITERALMENTE de:
 *   motor_vendas_v2/src/layouts/ChassiRaioX.tsx
 *   componente `CtaSetaOverlay` (linhas 5372-5574)
 *
 * Apenas as dependências externas foram resolvidas localmente
 * (`CHASSI_DIMENSOES`, `CHASSI_CLAMP` e o tipo da cena). O traçado Bézier,
 * os polígonos da ponta, o filtro de glow e toda a animação estão intactos.
 */

const CHASSI_DIMENSOES = {largura: 1080, altura: 1920} as const;
const CHASSI_CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export interface CenaSetaCtaConfig {
  readonly inicio: number;
  readonly fim: number;
  readonly variante?: 'completo' | 'fechamento_conteudo' | 'cta_puro';
  readonly exibirSeta?: boolean;
}

export const SetaCtaOficial: React.FC<{
  frame: number;
  cena: CenaSetaCtaConfig | undefined;
  permitirAtravessarBarraLegado?: boolean;
}> = ({frame, cena, permitirAtravessarBarraLegado = false}) => {
  if (!cena || frame < cena.inicio || frame >= cena.fim) return null;

  const {largura, altura} = CHASSI_DIMENSOES;
  const isCtaPuro = cena.variante === 'cta_puro';
  const inicioDesenho = cena.inicio + (isCtaPuro ? 4 : 10);
  const duracaoDesenho = isCtaPuro ? 14 : 18;
  const local = frame - inicioDesenho;
  if (local < 0) return null;

  // Seta nasce limpa abaixo da borda inferior do botão CTA (p0) e aponta para
  // a região real do card do carrinho laranja (~88-91% da altura) na tela 1080×1920 (p2).
  // Botão CTA: y global 739..827, então p0 começa em y=844 (logo abaixo, sem cobrir ícone/texto).
  // Retrocompatibilidade preservada para o legado Balanca01 via permitirAtravessarBarraLegado.
  const p0 = permitirAtravessarBarraLegado
    ? isCtaPuro
      ? {x: 340, y: 708}
      : {x: 360, y: 706}
    : isCtaPuro
      ? {x: 340, y: 844}
      : {x: 350, y: 768};
  const p1 = permitirAtravessarBarraLegado
    ? isCtaPuro
      ? {x: 165, y: 1170}
      : {x: 205, y: 1100}
    : isCtaPuro
      ? {x: 168, y: 1210}
      : {x: 205, y: 1120};
  const p2 = permitirAtravessarBarraLegado
    ? isCtaPuro
      ? {x: 96, y: 1635}
      : {x: 150, y: 1500}
    : isCtaPuro
      ? {x: 120, y: 1720}
      : {x: 150, y: 1460};

  const tDesenho = interpolate(local, [0, duracaoDesenho], [0, 1], {
    ...CHASSI_CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const opGeral = interpolate(local, [0, 3], [0, 1], CHASSI_CLAMP);

  const pontoBezier = (t: number) => {
    const u = 1 - t;
    const x = u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x;
    const y = u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y;
    const dx = 2 * u * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
    const dy = 2 * u * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    return {x, y, angleDeg};
  };

  // Encurtar levemente a ponta da trilha para a ponta da seta cravar exato em p2
  const ponta = pontoBezier(tDesenho);
  const tTrilha = Math.max(0, tDesenho - 0.03);
  const chegou = tDesenho >= 0.98;
  const pulsoAlvoT = chegou ? ((local - duracaoDesenho) % 22) / 22 : 0;
  const pulsoAlvoScale = 1 + pulsoAlvoT * 0.9;
  const pulsoAlvoOp = chegou ? (1 - pulsoAlvoT) * 0.95 : 0;
  const pulsoAlvo2T = chegou ? ((local - duracaoDesenho + 11) % 22) / 22 : 0;
  const pulsoAlvo2Scale = 1 + pulsoAlvo2T * 0.75;
  const pulsoAlvo2Op = chegou ? (1 - pulsoAlvo2T) * 0.72 : 0;

  // Pacote de luz correndo pela trilha após a chegada
  const pacoteT = chegou ? ((local - duracaoDesenho) % 22) / 22 : -1;
  const pacotePt = pacoteT >= 0 ? pontoBezier(pacoteT * 0.94) : null;

  const pathD = `M ${p0.x} ${p0.y} Q ${p1.x} ${p1.y} ${p2.x} ${p2.y}`;
  const corExterna = isCtaPuro ? '#FF6B00' : '#FF6A00';
  const corNucleo = '#FF9E2C';
  const neonShadowCss = isCtaPuro
    ? 'drop-shadow(0 0 14px rgba(255, 107, 0, 0.95))'
    : 'url(#cta-seta-glow)';

  return (
    <svg
      width={largura}
      height={altura}
      viewBox={`0 0 ${largura} ${altura}`}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 42,
        pointerEvents: 'none',
        opacity: opGeral,
      }}
    >
      <defs>
        <filter id="cta-seta-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="4" stdDeviation="8" floodColor="#FF6A00" floodOpacity="0.58" />
        </filter>
      </defs>

      {/* Halo luminoso e anel de impacto centrados exatamente no ponto final p2 */}
      {chegou ? (
        <g style={isCtaPuro ? {filter: neonShadowCss} : undefined}>
          <circle
            cx={p2.x}
            cy={p2.y}
            r={34 * pulsoAlvoScale}
            fill="none"
            stroke={corExterna}
            strokeWidth={4.5}
            opacity={pulsoAlvoOp}
          />
          {isCtaPuro ? (
            <circle
              cx={p2.x}
              cy={p2.y}
              r={28 * pulsoAlvo2Scale}
              fill="none"
              stroke={corNucleo}
              strokeWidth={3}
              opacity={pulsoAlvo2Op}
            />
          ) : null}
          <circle
            cx={p2.x}
            cy={p2.y}
            r={isCtaPuro ? 20 : 16}
            fill={isCtaPuro ? 'rgba(255, 107, 0, 0.34)' : 'rgba(255, 106, 0, 0.22)'}
            stroke={isCtaPuro ? corNucleo : '#FF8533'}
            strokeWidth={isCtaPuro ? 3.5 : 2.5}
          />
        </g>
      ) : null}

      {/* Contorno escuro limpo da trilha para contraste sobre o vídeo */}
      <path
        d={pathD}
        fill="none"
        stroke="rgba(10, 15, 26, 0.65)"
        strokeWidth={isCtaPuro ? 22 : 20}
        strokeLinecap="round"
        pathLength={1000}
        strokeDasharray="1000"
        strokeDashoffset={1000 * (1 - tTrilha)}
      />

      {/* Traço laranja neon vivo (#FF6B00) */}
      <path
        d={pathD}
        fill="none"
        stroke={corExterna}
        strokeWidth={isCtaPuro ? 16 : 14}
        strokeLinecap="round"
        filter={isCtaPuro ? undefined : 'url(#cta-seta-glow)'}
        style={isCtaPuro ? {filter: neonShadowCss} : undefined}
        pathLength={1000}
        strokeDasharray="1000"
        strokeDashoffset={1000 * (1 - tTrilha)}
      />

      {/* Núcleo laranja claro aceso (#FF9E2C) */}
      {isCtaPuro ? (
        <path
          d={pathD}
          fill="none"
          stroke={corNucleo}
          strokeWidth={6.5}
          strokeLinecap="round"
          pathLength={1000}
          strokeDasharray="1000"
          strokeDashoffset={1000 * (1 - tTrilha)}
        />
      ) : null}

      {/* Pulso viajando pela trilha até o ponto de impacto */}
      {pacotePt ? (
        <circle
          cx={pacotePt.x}
          cy={pacotePt.y}
          r={7.5}
          fill="#FFF7ED"
          stroke={corExterna}
          strokeWidth={3}
          opacity={Math.sin(pacoteT * Math.PI)}
        />
      ) : null}

      {/* Ponta da seta alinhada com a tangente, cravando em p2 */}
      <g
        transform={`translate(${ponta.x.toFixed(1)}, ${ponta.y.toFixed(1)}) rotate(${ponta.angleDeg.toFixed(1)})`}
        filter={isCtaPuro ? undefined : 'url(#cta-seta-glow)'}
        style={isCtaPuro ? {filter: neonShadowCss} : undefined}
      >
        <polygon
          points="0,0 -48,-25 -34,0 -48,25"
          fill={corExterna}
          stroke="#FFF7ED"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        {isCtaPuro ? (
          <polygon points="-4,0 -38,-14 -28,0 -38,14" fill={corNucleo} />
        ) : null}
      </g>
    </svg>
  );
};
