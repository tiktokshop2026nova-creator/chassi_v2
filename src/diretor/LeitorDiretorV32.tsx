import React from 'react';
import {AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame} from 'remotion';
import {SetaCtaOficial} from '../componentes/SetaCtaOficial';
import {BotaoApertado} from '../componentes/BotaoApertado';
import {EstabilizaNoAr} from '../componentes/EstabilizaNoAr';
import {MedidorProgressoOficial, FRACAO_MARCO} from '../componentes/MedidorProgressoOficial';
import {PALCO_CLARO_OFICIAL} from '../temas/palcoClaroOficial';
import {Basic3DScene} from '../efeitos/Basic3DScene';
import {BulletTimeFreezeOrbit} from '../efeitos/BulletTimeFreezeOrbit';
import {MagicianCardFlourish} from '../efeitos/MagicianCardFlourish';
import {NeonFrameForerun} from '../efeitos/NeonFrameForerun';
import {SakugaTimingShift} from '../efeitos/SakugaTimingShift';
import type {CardModo, CorCard, CorTexto, EfeitoBaseProps, TemaEfeito} from '../efeitos/_shared';
import beatsJson from './aviao_drone_v2_diretor_v32.json';
import palavrasJson from '../../public/assets/aviao_drone_v2/locucao_v3_palavras.json';

/**
 * Leitor Único do Diretor v3.2.
 * O JSON mestre manda: ele define os 9 beats (palavras, movimento, grafismo, clipe e janela do take).
 * Este arquivo só obedece - nenhum texto, cor de cena ou tempo de corte é inventado aqui.
 * Ancoragem: locucao_v3_palavras.json + 958 frames a 30 fps (cobertura 0..958, sem lacuna).
 *
 * Fundos replicados do Chassi 1 (motor_vendas_v2, somente leitura):
 * - Beats 01 (gancho) e 09 (CTA): azul dividido em dois tons (ciano-turquesa à esquerda,
 *   azul elétrico à direita) sobre base escura, com grade em perspectiva e vinheta.
 * - Beats 02..08: branco limpo `claroColorido` (#F5F4F0 + gradiente radial, grade fina e vinheta).
 * - Barra horizontal do Raio-X correndo na divisória central (frame 0..958).
 */

export type MovimentoDiretor =
  | 'SakugaTimingShift'
  | 'NeonFrameForerun'
  | 'Basic3DScene'
  | 'MagicianCardFlourish'
  | 'BulletTimeFreezeOrbit'
  | 'CountdownArcScatter';

export interface CamadaCima {
  movimento: MovimentoDiretor;
  texto: string;
  grafismo: string | null;
  /** Modo do card que envolve o PNG: solido | translucido | nenhum. */
  card?: CardModo;
  /** Preset de cor do card (laranja exclusivo do CTA). */
  cor_card?: CorCard;
  /** Cor do texto sobre o card/headline. */
  cor_texto?: CorTexto;
}

export interface CamadaBaixo {
  clipe: string;
  inicio_no_clipe_s: number;
}

export interface BeatDiretor {
  beat: number;
  palavra_inicio: number;
  palavra_fim: number;
  funcao: string;
  nivel: 'impacto' | 'medio' | 'leve';
  em_cima: CamadaCima;
  embaixo: CamadaBaixo;
  sfx: string | null;
  nota: string;
}

export interface PalavraLocucao {
  indice: number;
  palavra: string;
  inicio: number;
  fim: number;
}

export const FPS_DIRETOR = 30;
export const DURACAO_TOTAL_PADRAO = 958;

const ASSETS = 'assets/aviao_drone_v2';
const AUDIO_PADRAO = 'public/assets/aviao_drone_v2/locucao_v3.mp3';

export const BEATS_PADRAO = beatsJson as unknown as BeatDiretor[];
export const PALAVRAS_PADRAO = palavrasJson as unknown as PalavraLocucao[];

/** `public/...` -> caminho servido pelo staticFile (o public dir é a raiz). */
export const semPublic = (caminho: string): string => caminho.replace(/^public[\\/]/, '');

const fonteAsset = (caminho: string): string => staticFile(semPublic(caminho));

/**
 * Regra determinística do Diretor v3.2:
 * Beat 1 = frame 0; beat i>0 = round(palavra_inicio.inicio * 30).
 */
export const calcularFroms = (beats: BeatDiretor[], palavras: PalavraLocucao[]): number[] => {
  const inicioDaPalavra = (indice: number): number => {
    const alvo = palavras.find((p) => p.indice === indice);
    if (!alvo) throw new Error(`Palavra ${indice} ausente em locucao_v3_palavras.json`);
    return alvo.inicio;
  };
  return beats.map((beat, i) => (i === 0 ? 0 : Math.round(inicioDaPalavra(beat.palavra_inicio) * FPS_DIRETOR)));
};

/** Cada beat vai até o `from` do próximo; o último fecha em `duracaoTotal`. */
export const calcularFins = (froms: number[], duracaoTotal: number): number[] =>
  froms.map((_, i) => (i < froms.length - 1 ? froms[i + 1] : duracaoTotal));

const AZUL = '#2563EB';
const LARANJA = '#FF6B00';
const FAMILIA = 'Inter, "Segoe UI", Arial, sans-serif';

const MARGEM = 28;
const GAP = 22;
const LARGURA_CARD = 1080 - MARGEM * 2; // 1024
const ALTURA_CARD = (1920 - MARGEM * 2 - GAP) / 2; // 921
const Y_TOPO = MARGEM;
const Y_BASE = MARGEM + ALTURA_CARD + GAP;
const HEADLINE_TOP = 90;
const MEDIA_TOP = 236;
const MEDIA_H = ALTURA_CARD - MEDIA_TOP; // 685
// CTA (Beat 09): faixa inferior reservada ao botão + seta. O efeito de cima vive
// só na área restante - nunca divide espaço com o botão.
const ALTURA_ZONA_CTA = 250;
const DIVISORIA_Y = 960;
// Pico da fala usado no Beat 02 (micro-shake + SFX seco): mesma fração no efeito e no cue.
const FRACAO_PICO = 0.45;
// Proporção do PNG da parede (380x362) para a mira de alerta do Beat 05 abraçar a mídia.
const PAREDE_ASPECTO = 380 / 362;
// Área útil do Beat 08: da base do header editorial até a barra do RAIO-X.
const ALTURA_HEADER = 78;
const AREA_UTIL_TOP = HEADLINE_TOP + ALTURA_HEADER; // 168
const AREA_UTIL_H = DIVISORIA_Y - 28 - AREA_UTIL_TOP; // 764

/** Tema do beat: azul dividido no gancho/CTA; branco limpo no miolo. */
const temaDoBeat = (beat: BeatDiretor): TemaEfeito =>
  beat.funcao === 'gancho' || beat.funcao === 'cta' ? 'azul' : 'claro';

/** Paleta limpa: azul nos Beats 01..08; laranja exclusivo do CTA (Beat 09). */
const corDoBeat = (beat: BeatDiretor): string => (beat.funcao === 'cta' ? LARANJA : AZUL);

const baseDoEfeito = (
  dur: number,
  cor: string,
  tema: TemaEfeito,
  emCima: CamadaCima,
  alturaPalco: number = MEDIA_H,
): EfeitoBaseProps => ({
  duracaoFrames: dur,
  corDestaque: cor,
  // O fundo do beat já é desenhado pelo CardTopo (Chassi 1); o efeito entra transparente.
  corFundo: 'transparent',
  larguraPalco: LARGURA_CARD,
  alturaPalco,
  tema,
  card: emCima.card,
  corCard: emCima.cor_card,
  corTexto: emCima.cor_texto,
});

// ============================================================================
// FUNDOS REPLICADOS DO CHASSI 1 (motor_vendas_v2/src/temas/palcos.ts)
// Valores copiados LITERALMENTE do tema claroColorido:
// - Beats 01 e 09: gancho_escuro (azul dividido em dois tons)
// - Beats 02..08: palco_claro (branco)
// ============================================================================

const PALCO_AZUL_CHASSI1 = {
  fundoBase: '#121417',
  gradienteBase: 'linear-gradient(180deg, #121417 0%, #0C1018 100%)',
  brilhoBase: {
    esquerdaRgb: '6, 182, 212',
    esquerdaSecundariaRgb: '8, 145, 178',
    direitaRgb: '29, 78, 216',
    direitaSecundariaRgb: '10, 54, 157',
    opacidadeEsquerda: 0.34,
    opacidadeDireita: 0.48,
  },
  gradePerspectiva: {
    horizontePct: 54,
    corRgb: '148, 183, 255',
    opacidadeMenor: 0.06,
    opacidadeMaior: 0.12,
    celulaPx: 56,
    perspectivePx: 860,
    rotateXDeg: 64,
    derivaPxPorSegundo: 1.2,
  },
  vinhetaBorda:
    'radial-gradient(ellipse 84% 78% at 50% 50%, transparent 40%, rgba(6, 10, 18, 0.68) 100%)',
} as const;

/** Azul dividido em dois tons: ciano-turquesa à esquerda, azul elétrico à direita (PalcoGanchoEscuro do Chassi 1). */
const FundoChassi1Azul: React.FC<{frame: number}> = ({frame}) => {
  const tokens = PALCO_AZUL_CHASSI1;
  const brilho = tokens.brilhoBase;
  const grade = tokens.gradePerspectiva;
  const horizonteY = Math.round((ALTURA_CARD * grade.horizontePct) / 100);
  const celula4 = grade.celulaPx * 4;
  const derivaPlano = ((frame * (grade.derivaPxPorSegundo / FPS_DIRETOR)) / 0.46) % celula4;
  const shiftEsqX = 18 + Math.sin(frame * 0.03) * 2.4;
  const shiftDirX = 82 - Math.sin(frame * 0.03) * 2.4;
  const opEsq = brilho.opacidadeEsquerda + Math.sin(frame * 0.05) * 0.03;
  const opDir = brilho.opacidadeDireita + Math.cos(frame * 0.05) * 0.03;
  const esqRgb = brilho.esquerdaRgb;
  const esqSecRgb = brilho.esquerdaSecundariaRgb;
  const dirRgb = brilho.direitaRgb;
  const dirSecRgb = brilho.direitaSecundariaRgb;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: tokens.fundoBase,
        backgroundImage: tokens.gradienteBase,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      {/* Névoa dual atmosférica: ciano-turquesa à esquerda (#06B6D4 / #0891B2) e azul elétrico à direita (#1D4ED8 / #0A369D) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: [
            `radial-gradient(ellipse 68% 72% at ${shiftEsqX.toFixed(2)}% 60%, rgba(${esqRgb}, ${opEsq.toFixed(3)}) 0%, rgba(${esqSecRgb}, ${(opEsq * 0.62).toFixed(3)}) 40%, rgba(18, 20, 23, 0) 76%)`,
            `radial-gradient(ellipse 62% 54% at 24% 100%, rgba(${esqSecRgb}, ${(opEsq * 0.95).toFixed(3)}) 0%, rgba(${esqRgb}, ${(opEsq * 0.42).toFixed(3)}) 44%, rgba(18, 20, 23, 0) 76%)`,
            `radial-gradient(ellipse 68% 72% at ${shiftDirX.toFixed(2)}% 60%, rgba(${dirRgb}, ${opDir.toFixed(3)}) 0%, rgba(${dirSecRgb}, ${(opDir * 0.64).toFixed(3)}) 40%, rgba(18, 20, 23, 0) 76%)`,
            `radial-gradient(ellipse 62% 54% at 76% 100%, rgba(${dirRgb}, ${(opDir * 0.96).toFixed(3)}) 0%, rgba(${dirSecRgb}, ${(opDir * 0.52).toFixed(3)}) 44%, rgba(18, 20, 23, 0) 76%)`,
          ].join(', '),
        }}
      />

      {/* Grade fina em perspectiva na base do palco azul */}
      <div
        style={{
          position: 'absolute',
          left: '-25%',
          top: horizonteY,
          width: '150%',
          height: ALTURA_CARD - horizonteY + 80,
          perspective: grade.perspectivePx,
          perspectiveOrigin: '50% 0%',
          WebkitMaskImage:
            'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.58) 26%, #000000 62%)',
          maskImage:
            'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.58) 26%, #000000 62%)',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: '100%',
            height: 2,
            backgroundImage: `linear-gradient(90deg, rgba(${grade.corRgb}, 0) 0%, rgba(${grade.corRgb}, 0.16) 50%, rgba(${grade.corRgb}, 0) 100%)`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: '100%',
            height: 680,
            transform: `rotateX(${grade.rotateXDeg}deg)`,
            transformOrigin: '50% 0%',
            backgroundImage: [
              `linear-gradient(rgba(${grade.corRgb}, ${grade.opacidadeMaior}) 1.5px, transparent 1.5px)`,
              `linear-gradient(90deg, rgba(${grade.corRgb}, ${grade.opacidadeMaior}) 1.5px, transparent 1.5px)`,
              `linear-gradient(rgba(${grade.corRgb}, ${grade.opacidadeMenor}) 1px, transparent 1px)`,
              `linear-gradient(90deg, rgba(${grade.corRgb}, ${grade.opacidadeMenor}) 1px, transparent 1px)`,
            ].join(', '),
            backgroundSize: `${celula4}px ${celula4}px, ${celula4}px ${celula4}px, ${grade.celulaPx}px ${grade.celulaPx}px, ${grade.celulaPx}px ${grade.celulaPx}px`,
            backgroundPosition: `0px ${-derivaPlano}px, 0px ${-derivaPlano}px, 0px ${-derivaPlano}px, 0px ${-derivaPlano}px`,
          }}
        />
      </div>

      {/* Vinheta sutil mantendo foco no holofote central */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: tokens.vinhetaBorda,
        }}
      />
    </div>
  );
};

/** Palco claro oficial do Chassi 1 (`claroColorido`): tokens literais de `palcos.ts` (fundoBase, gradienteBase, quadriculado fino e vinheta), sem grade em perspectiva. */
const FundoChassi1Claro: React.FC<{frame: number}> = ({frame}) => {
  const tokens = PALCO_CLARO_OFICIAL;
  const grade = tokens.gridPerspectiva;
  const luz = tokens.luzAmbiente;
  const celula4 = grade.celulaPx * 4;
  const derivaPlano = ((frame * (grade.derivaPxPorSegundo / FPS_DIRETOR)) / 0.46) % celula4;
  // Quadriculado fino de fundo: deriva diagonal lenta para o palco parecer vivo.
  const derivaFinaX = (frame * 0.12) % grade.celulaPx;
  const derivaFinaY = (frame * 0.18) % grade.celulaPx;
  const respiroX = 50 + Math.sin((frame / 119) * Math.PI * 2) * 1.6;
  const respiroY = 34 + Math.sin((frame / 119) * Math.PI * 2 + 0.6) * 1.1;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: tokens.fundoBase,
        backgroundImage: tokens.gradienteBase,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      {/* Luz ambiente dual do estudio claro (tokens oficiais: inativa no `claroColorido`) */}
      {luz.ativo !== false ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: [
              `radial-gradient(ellipse 62% 58% at ${respiroX.toFixed(2)}% ${respiroY.toFixed(2)}%, rgba(${luz.esquerdaCor}, ${luz.esquerdaOpacidadeBase}) 0%, rgba(${luz.esquerdaCor}, 0) 74%)`,
              `radial-gradient(ellipse 58% 54% at ${(100 - respiroX).toFixed(2)}% ${(100 - respiroY).toFixed(2)}%, rgba(${luz.direitaCor}, ${luz.direitaOpacidadeBase}) 0%, rgba(${luz.direitaCor}, 0) 74%)`,
            ].join(', '),
          }}
        />
      ) : null}

      {/* Quadriculado fino em TODA a altura: opacidades e celula literais do token oficial */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: [
            `linear-gradient(rgba(${grade.corRgb}, ${grade.opacidadeMenor}) 1px, transparent 1px)`,
            `linear-gradient(90deg, rgba(${grade.corRgb}, ${grade.opacidadeMenor}) 1px, transparent 1px)`,
            `linear-gradient(rgba(${grade.corRgb}, ${grade.opacidadeMaior}) 1.5px, transparent 1.5px)`,
            `linear-gradient(90deg, rgba(${grade.corRgb}, ${grade.opacidadeMaior}) 1.5px, transparent 1.5px)`,
          ].join(', '),
          backgroundSize: [
            `${grade.celulaPx}px ${grade.celulaPx}px`,
            `${grade.celulaPx}px ${grade.celulaPx}px`,
            `${celula4}px ${celula4}px`,
            `${celula4}px ${celula4}px`,
          ].join(', '),
          backgroundPosition: [
            `${-derivaFinaX.toFixed(2)}px ${-derivaFinaY.toFixed(2)}px`,
            `${-derivaFinaX.toFixed(2)}px ${-derivaFinaY.toFixed(2)}px`,
            `0px ${-derivaPlano.toFixed(2)}px`,
            `${-derivaPlano.toFixed(2)}px 0px`,
          ].join(', '),
          WebkitMaskImage:
            'linear-gradient(180deg, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.78) 58%, rgba(0,0,0,0.42) 100%)',
          maskImage:
            'linear-gradient(180deg, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.78) 58%, rgba(0,0,0,0.42) 100%)',
        }}
      />

      {/* Vinheta clara oficial do palco */}
      {tokens.vinhetaBorda ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: tokens.vinhetaBorda,
          }}
        />
      ) : null}
    </div>
  );
};

// ============================================================================
// BARRA DO RAIO-X (divisória central, corre do frame 0 ao 958)
// Geometria e estilo literais de motor_vendas_v2/src/layouts/ChassiRaioX.tsx
// (BarraRaioXGlobal + BARRA_RAIO_X_BASE), confinados à largura útil dos cards.
// ============================================================================

const BARRA_RAIO_X_CHASSI1 = {
  fundo: '#070D1F',
  borda: '2px solid rgba(6, 182, 212, 0.46)',
  sombra: '0 10px 28px rgba(4, 7, 16, 0.65), 0 0 24px rgba(6, 182, 212, 0.28)',
  preenchimentoGradiente: 'linear-gradient(90deg, #06B6D4 0%, #1D4ED8 100%)',
  destaqueGradiente: 'linear-gradient(90deg, #06B6D4 0%, #1D4ED8 100%)',
  fileteCor: '#A5F3FC',
  fileteGlow: '0 0 12px #06B6D4',
  capsulaFundo: 'rgba(7, 13, 31, 0.94)',
  capsulaBorda: '1.5px solid rgba(6, 182, 212, 0.46)',
  capsulaTexto: '#F8FAFC',
  pontoCor: '#06B6D4',
  fontSizeMinPx: 30,
} as const;

const BarraRaioXV32: React.FC<{duracaoTotal: number}> = ({duracaoTotal}) => {
  const frame = useCurrentFrame();
  const tokens = BARRA_RAIO_X_CHASSI1;
  const pct = Math.max(0, Math.min(1, frame / Math.max(1, duracaoTotal - 1))) * 100;
  const brilhoPonto = 0.72 + 0.28 * Math.sin(frame * 0.18);
  return (
    <div
      style={{
        position: 'absolute',
        // Confinada ao vão central entre os dois cards: mesmas margens laterais,
        // mesmo raio de canto e overflow hidden (não vaza nem invade os cantos).
        left: MARGEM,
        top: DIVISORIA_Y,
        transform: 'translateY(-50%)',
        width: LARGURA_CARD,
        height: 56,
        // Pontas quadradas: encaixa reta na junção central, sem dentes arredondados.
        borderRadius: 0,
        backgroundColor: tokens.fundo,
        borderTop: tokens.borda,
        borderBottom: tokens.borda,
        boxShadow: tokens.sombra,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 35,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: `${pct}%`,
          minWidth: pct > 0 ? 8 : 0,
          background: tokens.preenchimentoGradiente,
          boxShadow: '0 0 18px rgba(6, 182, 212, 0.44)',
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: 3.5,
            backgroundColor: tokens.fileteCor,
            boxShadow: tokens.fileteGlow,
          }}
        />
      </div>

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '4px 24px',
          borderRadius: 999,
          backgroundColor: tokens.capsulaFundo,
          border: tokens.capsulaBorda,
          boxShadow: '0 3px 12px rgba(0, 0, 0, 0.6)',
          color: tokens.capsulaTexto,
          fontFamily: FAMILIA,
          fontSize: Math.max(30, tokens.fontSizeMinPx),
          fontWeight: 800,
          lineHeight: 1.05,
          letterSpacing: 2.2,
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
        }}
      >
        <span
          style={{
            width: 11,
            height: 11,
            borderRadius: '50%',
            backgroundColor: tokens.pontoCor,
            opacity: brilhoPonto,
            boxShadow: `0 0 12px rgba(6, 182, 212, ${brilhoPonto.toFixed(3)})`,
            flexShrink: 0,
          }}
        />
        <span
          style={{
            display: 'inline-block',
            padding: '2px 14px',
            borderRadius: 999,
            background: tokens.destaqueGradiente,
            color: '#FFFFFF',
            boxShadow: '0 0 14px rgba(6, 182, 212, 0.36)',
          }}
        >
          RAIO-X
        </span>
        <span style={{color: 'rgba(148, 163, 184, 0.72)'}}>|</span>
        <span>{Math.round(pct)}%</span>
      </div>
    </div>
  );
};

// ============================================================================
// HEADLINE / CTA
// ============================================================================

/**
 * Headline na safe-zone superior (~90px), abaixo só o palco do efeito: zero colisão com o PNG.
 * - Beats 02..08 (palco claro): padrão editorial limpo à esquerda - barra vertical azul
 *   (#2563EB), título em CAIXA ALTA #0F172A e entrada lateral curta (clipPath + slide).
 *   Pílula complementar opcional (Beat 06: "ESPUMA EPP") entra inline se couber; senão
 *   desce uma linha, sem espremer nem quebrar o título.
 * - Beats 01/09 (palco azul): barra de acento + texto, como no Chassi 1.
 */
const PilulaEditorial: React.FC<{texto: string}> = ({texto}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      padding: '7px 16px',
      borderRadius: 999,
      background: AZUL,
      color: '#FFFFFF',
      fontFamily: FAMILIA,
      fontWeight: 800,
      fontSize: 24,
      lineHeight: 1,
      letterSpacing: '0.08em',
      whiteSpace: 'nowrap',
      boxShadow: '0 8px 20px rgba(37, 99, 235, 0.28)',
    }}
  >
    {texto}
  </div>
);

const Headline: React.FC<{
  texto: string;
  cor: string;
  tema: TemaEfeito;
  corTexto?: CorTexto;
  pilula?: string | null;
}> = ({texto, cor, tema, corTexto, pilula}) => {
  const frame = useCurrentFrame();
  const sobreAzul = tema === 'azul';
  const comprimento = texto.length;
  const fontSize = texto.length > 21 ? 56 : 64;
  const fontSizeEditorial = comprimento > 22 ? 54 : comprimento > 18 ? 58 : 64;

  if (!sobreAzul) {
    const bruto = Math.min(1, Math.max(0, frame / 12));
    const entrada = 1 - Math.pow(1 - bruto, 3);
    const recorte = Math.round((1 - entrada) * 100);
    // Largura útil = 1024 - 2*46 = 932px. Estimativa conservadora da métrica do título:
    // a pílula só entra na mesma linha se sobrar espaço sem espremer o texto.
    const larguraTitulo = comprimento * fontSizeEditorial * 0.62;
    const larguraPilula = pilula ? pilula.length * 13 + 40 : 0;
    const cabeInline = pilula ? 12 + 18 + larguraTitulo + 14 + larguraPilula <= 932 : true;
    return (
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: HEADLINE_TOP,
          padding: '0 46px',
          boxSizing: 'border-box',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            maxWidth: '100%',
            clipPath: `inset(-18% ${recorte}% -18% 0)`,
            transform: `translateX(${((1 - entrada) * -42).toFixed(1)}px)`,
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
            <div
              style={{
                width: 12,
                height: Math.round(fontSizeEditorial * 0.92),
                borderRadius: 6,
                background: AZUL,
                boxShadow: '0 0 18px rgba(37, 99, 235, 0.35)',
                flexShrink: 0,
              }}
            />
            <div
              style={{
                fontFamily: FAMILIA,
                fontWeight: 900,
                fontSize: fontSizeEditorial,
                lineHeight: 1.04,
                letterSpacing: '-0.03em',
                color: '#0F172A',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                textShadow: '0 4px 18px rgba(15, 23, 42, 0.10)',
              }}
            >
              {texto}
            </div>
            {pilula && cabeInline ? <PilulaEditorial texto={pilula} /> : null}
          </div>
          {pilula && !cabeInline ? (
            <div style={{display: 'flex', marginLeft: 30, marginTop: 10}}>
              <PilulaEditorial texto={pilula} />
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: HEADLINE_TOP,
        padding: '0 46px',
        boxSizing: 'border-box',
        pointerEvents: 'none',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
      }}
    >
      <div
        style={{
          width: 8,
          height: 58,
          borderRadius: 4,
          background: cor,
          boxShadow: `0 0 22px ${cor}`,
          flexShrink: 0,
        }}
      />
      <div
        style={{
          fontFamily: FAMILIA,
          fontWeight: 900,
          fontSize,
          lineHeight: 1.04,
          letterSpacing: '-0.03em',
          color: corTexto === 'escuro' ? '#0F172A' : '#FFFFFF',
          textShadow: '0 6px 28px rgba(0,0,0,0.55)',
        }}
      >
        {texto}
      </div>
    </div>
  );
};

/** CTA: botão #FF6B00 + seta laranja para baixo, ambos dentro da faixa dedicada (ALTURA_ZONA_CTA). */
const BotaoCta: React.FC<{cor: string}> = ({cor}) => {
  const frame = useCurrentFrame();
  const pulso = 1 + 0.035 * Math.sin(frame / 5.4);

  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 40,
          transform: `translateX(-50%) scale(${pulso.toFixed(4)})`,
          width: 500,
          height: 88,
          borderRadius: 44,
          background: `linear-gradient(180deg, #FF8A2B 0%, ${cor} 46%, #E85A00 100%)`,
          boxShadow: `0 18px 40px ${cor}66, inset 0 2px 0 rgba(255,255,255,0.45), 0 0 34px ${cor}55`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
        }}
      >
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
          <path
            d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.4a2 2 0 0 0 2-1.6L20 8H6"
            stroke="#FFFFFF"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="9.5" cy="19.5" r="1.7" fill="#FFFFFF" />
          <circle cx="17" cy="19.5" r="1.7" fill="#FFFFFF" />
        </svg>
        <span
          style={{
            fontFamily: FAMILIA,
            fontWeight: 900,
            fontSize: 34,
            letterSpacing: '0.04em',
            color: '#FFFFFF',
            textShadow: '0 3px 10px rgba(0,0,0,0.35)',
          }}
        >
          CARRINHO LARANJA
        </span>
      </div>
    </>
  );
};

/**
 * Caça do CTA solto: entrada em mola + tremida de impacto que decai.
 * Sem moldura retangular - o PNG vive solto acima do botão #FF6B00.
 */
const CacaCta: React.FC<{src: string; cor: string}> = ({src, cor}) => {
  const frame = useCurrentFrame();
  const entrada = spring({frame, fps: FPS_DIRETOR, config: {damping: 12, stiffness: 150, mass: 0.7}});
  const impacto = Math.exp(-frame / 7);
  const tremX = Math.sin(frame * 2.4) * 13 * impacto;
  const tremY = Math.cos(frame * 3.1) * 9 * impacto;
  const tremR = Math.sin(frame * 1.9) * 2.6 * impacto;
  const flutua = Math.sin(frame / 8.5) * 5;

  return (
    <Img
      src={staticFile(src)}
      style={{
        position: 'absolute',
        left: '50%',
        top: 18,
        width: 520,
        height: 340,
        objectFit: 'contain',
        zIndex: 2,
        transform: `translateX(-50%) translate(${tremX.toFixed(2)}px, ${(tremY + flutua).toFixed(2)}px) rotate(${tremR.toFixed(2)}deg) scale(${(0.84 + 0.16 * entrada).toFixed(3)})`,
        filter: `drop-shadow(0 26px 40px rgba(0,0,0,0.5)) drop-shadow(0 0 24px ${cor}55)`,
      }}
    />
  );
};

// ============================================================================
// METADE SUPERIOR DO BEAT
// ============================================================================

const CimaDoBeat: React.FC<{
  beat: BeatDiretor;
  dur: number;
  cor: string;
  tema: TemaEfeito;
  grafismoCaminho: string | null;
  alturaPalco?: number;
}> = ({beat, dur, cor, tema, grafismoCaminho, alturaPalco = MEDIA_H}) => {
  const base = baseDoEfeito(dur, cor, tema, beat.em_cima, alturaPalco);

  // CTA: card 'nenhum' esconde a moldura retangular; o caça fica solto com entrada/tremida.
  // Blindagem estrutural: coluna com duas zonas - efeito em cima, botão + seta embaixo.
  if (beat.funcao === 'cta') {
    const alturaEfeito = MEDIA_H - ALTURA_ZONA_CTA; // 435
    return (
      <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column'}}>
        <div style={{position: 'relative', width: '100%', height: alturaEfeito, overflow: 'hidden'}}>
          <NeonFrameForerun {...base} alturaPalco={alturaEfeito} soMoldura />
          {grafismoCaminho && <CacaCta src={grafismoCaminho} cor={cor} />}
        </div>
        <div style={{position: 'relative', width: '100%', height: ALTURA_ZONA_CTA}}>
          <BotaoCta cor={cor} />
        </div>
      </div>
    );
  }

  switch (beat.em_cima.movimento) {
    case 'SakugaTimingShift': {
      // Beat do estabiliza: PNG do giroscópio aposentado por módulo nativo
      // (4 rotores em sincronia + horizonte travando no centro em #2563EB).
      if (beat.funcao === 'estabilidade_voo') {
        return <EstabilizaNoAr {...base} />;
      }
      const pico = Math.min(Math.max(1, Math.round(dur * 0.45)), Math.max(1, dur - 2));
      return <SakugaTimingShift {...base} imagemSrc={grafismoCaminho ?? undefined} picoFrame={pico} />;
    }
    case 'NeonFrameForerun':
      // Beat 02: presença +10%, push-in contínuo 1.0 -> 1.10 e micro-shake no pico da fala.
      if (beat.funcao === 'estender_duvida') {
        return (
          <NeonFrameForerun
            {...base}
            imagemSrc={grafismoCaminho ?? undefined}
            escalaMidia={1.1}
            zoomDe={1}
            zoomAte={1.1}
            picoFrame={Math.round(dur * FRACAO_PICO)}
          />
        );
      }
      // Beat 05: parede maior, zoom contínuo 1.0 -> 1.14 e mira de alerta vermelha fechando.
      if (beat.funcao === 'tensao_parede') {
        return (
          <NeonFrameForerun
            {...base}
            imagemSrc={grafismoCaminho ?? undefined}
            escalaMidia={1.1}
            zoomDe={1}
            zoomAte={1.14}
            alerta
            aspectoMidia={PAREDE_ASPECTO}
          />
        );
      }
      return <NeonFrameForerun {...base} imagemSrc={grafismoCaminho ?? undefined} />;
    case 'Basic3DScene':
      // Beat do botão: PNG estático aposentado por botão 3D/UI nativo com
      // aperto físico sincronizado + anel expansivo verde (#10B981).
      if (beat.funcao === 'mecanismo_decolagem') {
        return <BotaoApertado {...base} />;
      }
      return <Basic3DScene {...base} imagemSrc={grafismoCaminho ?? undefined} />;
    case 'MagicianCardFlourish':
      return <MagicianCardFlourish {...base} imagemSrc={grafismoCaminho ?? undefined} pousoFrame={Math.round(dur * 0.37)} />;
    case 'BulletTimeFreezeOrbit':
      return (
        <BulletTimeFreezeOrbit
          {...base}
          imagemSrc={grafismoCaminho ?? undefined}
          freezeInicio={Math.round((dur * 40) / 120)}
          freezeFim={Math.round((dur * 48) / 120)}
          apiceInicio={Math.round((dur * 50) / 120)}
          apiceFim={Math.round((dur * 59) / 120)}
          escalaMidia={0.86}
          deslocamentoY={-18}
        />
      );
    case 'CountdownArcScatter':
      // 3 estágios do beat no medidor OFICIAL do Chassi 1 (cópia literal de
      // RenderizadorCenaMedidorProgresso): BATEU / ABSORVEU / VOA em sequência.
      return <MedidorProgressoOficial {...base} marcos={['BATEU', 'ABSORVEU', 'VOA']} />;
    default: {
      const nunca: never = beat.em_cima.movimento;
      throw new Error(`Movimento não suportado pelo leitor v3.2: ${String(nunca)}`);
    }
  }
};

const CardTopo: React.FC<{
  beat: BeatDiretor;
  dur: number;
  cor: string;
  tema: TemaEfeito;
  grafismoCaminho: string | null;
}> = ({beat, dur, cor, tema, grafismoCaminho}) => {
  const frame = useCurrentFrame();
  const claro = tema === 'claro';
  // Beat 08: a área útil real vai da base do header até a barra do RAIO-X e o
  // medidor é centrado de verdade nela (sem buraco branco no topo).
  const areaUtil = beat.funcao === 'reforco_iniciante';
  const topoMedia = areaUtil ? AREA_UTIL_TOP : MEDIA_TOP;
  const alturaMedia = areaUtil ? AREA_UTIL_H : MEDIA_H;
  return (
    <div
      style={{
        position: 'absolute',
        left: MARGEM,
        top: Y_TOPO,
        width: LARGURA_CARD,
        height: ALTURA_CARD,
        borderRadius: 28,
        border: claro ? '1px solid rgba(37, 99, 235, 0.16)' : '1px solid rgba(6, 182, 212, 0.28)',
        overflow: 'hidden',
        background: claro ? '#F5F4F0' : '#121417',
        boxShadow: claro ? '0 28px 80px rgba(15, 23, 42, 0.18)' : '0 28px 80px rgba(0,0,0,0.55)',
      }}
    >
      {claro ? <FundoChassi1Claro frame={frame} /> : <FundoChassi1Azul frame={frame} />}
      <Headline
        texto={beat.em_cima.texto}
        cor={cor}
        tema={tema}
        corTexto={beat.em_cima.cor_texto}
        pilula={beat.funcao === 'prova_fechamento_loop' ? 'ESPUMA EPP' : null}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: topoMedia,
          height: alturaMedia,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CimaDoBeat
          beat={beat}
          dur={dur}
          cor={cor}
          tema={tema}
          grafismoCaminho={grafismoCaminho}
          alturaPalco={alturaMedia}
        />
      </div>
    </div>
  );
};

/** Metade inferior: take real, janela exata do JSON (`startFrom`), mudo e cobrindo o card. */
const CardBase: React.FC<{beat: BeatDiretor}> = ({beat}) => (
  <div
    style={{
      position: 'absolute',
      left: MARGEM,
      top: Y_BASE,
      width: LARGURA_CARD,
      height: ALTURA_CARD,
      borderRadius: 28,
      border: '1px solid rgba(255,255,255,0.10)',
      overflow: 'hidden',
      background: '#0B0E15',
      boxShadow: '0 28px 80px rgba(0,0,0,0.55)',
    }}
  >
    <OffthreadVideo
      src={fonteAsset(`${ASSETS}/takes/${beat.embaixo.clipe}`)}
      startFrom={Math.round(beat.embaixo.inicio_no_clipe_s * FPS_DIRETOR)}
      muted
      style={{width: '100%', height: '100%', objectFit: 'cover'}}
    />
  </div>
);

export interface LeitorDiretorV32Props {
  beats?: BeatDiretor[];
  palavras?: PalavraLocucao[];
  audioSrc?: string;
  duracaoTotal?: number;
}

// ============================================================================
// CAMADA DE SFX SINCRONIZADA (sempre abaixo da locução, volume 0.18..0.28)
// ============================================================================

interface CueSfx {
  nome: string;
  arquivo: string;
  frame: number;
  volume: number;
}

const SFX_DURACAO = 48;

/**
 * Cues ancorados nos mesmos frames determinísticos do leitor:
 * - gancho: impacto na entrada (frame 0);
 * - Beat 02: seco no pico da fala (mesma fração do micro-shake do efeito);
 * - Cena 04: clique no fundo do aperto do botão verde (~40% do beat + 4 frames);
 * - Cena 05: trava quando o selo ✓ ESTÁVEL acende (~45% do beat + 3 frames);
 * - Beat 05: alerta curto de proximidade na entrada da parede;
 * - Beat 06: impacto seco na entrada da espuma;
 * - Beat 08: pulso sutil em cada estágio do medidor (mesmas frações do componente);
 * - CTA: pop curto na entrada do botão/seta laranja.
 */
const construirCuesSfx = (beats: BeatDiretor[], froms: number[], fins: number[]): CueSfx[] => {
  const cues: CueSfx[] = [];
  const achar = (funcao: string): {from: number; dur: number} | null => {
    const i = beats.findIndex((b) => b.funcao === funcao);
    return i >= 0 ? {from: froms[i], dur: fins[i] - froms[i]} : null;
  };

  const gancho = achar('gancho');
  if (gancho) {
    cues.push({nome: 'Gancho · impacto de entrada', arquivo: 'boom.mp3', frame: gancho.from, volume: 0.26});
  }
  const duvida = achar('estender_duvida');
  if (duvida) {
    cues.push({
      nome: 'Beat 02 · seco no pico da fala',
      arquivo: 'tick.mp3',
      frame: duvida.from + Math.round(duvida.dur * FRACAO_PICO),
      volume: 0.22,
    });
  }
  const botao = achar('mecanismo_decolagem');
  if (botao) {
    cues.push({
      nome: 'Cena 04 · clique do botão verde',
      arquivo: '07_clique_botao.mp3',
      frame: botao.from + Math.round(botao.dur * 0.4) + 4,
      volume: 0.24,
    });
  }
  const estabiliza = achar('estabilidade_voo');
  if (estabiliza) {
    cues.push({
      nome: 'Cena 05 · trava do selo ESTÁVEL',
      arquivo: '14_check_trava.mp3',
      frame: estabiliza.from + Math.round(estabiliza.dur * 0.45) + 3,
      volume: 0.22,
    });
  }
  const espuma = achar('prova_fechamento_loop');
  if (espuma) {
    cues.push({nome: 'Beat 06 · impacto seco da espuma', arquivo: '11_carimbo_seco.mp3', frame: espuma.from, volume: 0.22});
  }
  const parede = achar('tensao_parede');
  if (parede) {
    cues.push({nome: 'Beat 05 · alerta de proximidade', arquivo: 'whoosh.mp3', frame: parede.from, volume: 0.24});
  }
  const medidor = achar('reforco_iniciante');
  if (medidor) {
    FRACAO_MARCO.forEach((fracao, i) => {
      cues.push({
        nome: `Beat 08 · pulso do estágio ${i + 1}`,
        arquivo: '08_tique_medidor.mp3',
        frame: medidor.from + Math.round(medidor.dur * fracao),
        volume: 0.18,
      });
    });
  }
  const cta = achar('cta');
  if (cta) {
    cues.push({nome: 'CTA · pop do botão laranja', arquivo: 'pop.mp3', frame: cta.from, volume: 0.24});
  }
  return cues;
};

export const LeitorDiretorV32: React.FC<LeitorDiretorV32Props> = ({
  beats = BEATS_PADRAO,
  palavras = PALAVRAS_PADRAO,
  audioSrc = AUDIO_PADRAO,
  duracaoTotal = DURACAO_TOTAL_PADRAO,
}) => {
  const frame = useCurrentFrame();
  const froms = calcularFroms(beats, palavras);
  const fins = calcularFins(froms, duracaoTotal);
  const indiceCta = beats.findIndex((b) => b.funcao === 'cta');
  const cuesSfx = construirCuesSfx(beats, froms, fins);

  return (
    <AbsoluteFill style={{backgroundColor: '#07090E', fontFamily: FAMILIA}}>
      {beats.map((beat, i) => {
        const from = froms[i];
        const fim = fins[i];
        const dur = fim - from;
        const cor = corDoBeat(beat);
        const tema = temaDoBeat(beat);
        const grafismoCaminho = beat.em_cima.grafismo ? semPublic(beat.em_cima.grafismo) : null;

        return (
          <Sequence
            key={`${beat.beat}-${from}`}
            from={from}
            durationInFrames={dur}
            name={`Beat ${beat.beat} · ${beat.funcao}`}
          >
            <CardTopo beat={beat} dur={dur} cor={cor} tema={tema} grafismoCaminho={grafismoCaminho} />
            <CardBase beat={beat} />
          </Sequence>
        );
      })}
      <BarraRaioXV32 duracaoTotal={duracaoTotal} />
      {indiceCta >= 0 ? (
        <SetaCtaOficial
          frame={frame}
          cena={{
            inicio: froms[indiceCta],
            fim: fins[indiceCta],
            variante: 'cta_puro',
            exibirSeta: true,
          }}
        />
      ) : null}
      {cuesSfx.map((cue) =>
        cue.frame >= 0 && cue.frame < duracaoTotal ? (
          <Sequence
            key={`${cue.nome}-${cue.frame}`}
            from={cue.frame}
            durationInFrames={SFX_DURACAO}
            name={`SFX · ${cue.nome}`}
          >
            <Audio src={staticFile(`sfx/${cue.arquivo}`)} volume={cue.volume} />
          </Sequence>
        ) : null,
      )}
      <Audio src={fonteAsset(audioSrc)} volume={1} />
    </AbsoluteFill>
  );
};
