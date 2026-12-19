import React from 'react';
import {EASE, EfeitoBaseProps, clamp01, mix, seg, useProgresso} from '../efeitos/_shared';

/**
 * Botão 3D/UI nativo do Chassi 2 (Beat 03 - "1 TOQUE E DECOLA").
 *
 * Substitui o PNG estático `v3_q2_botao.png` por um botão vetorial grande com
 * física real de aperto sincronizada no beat:
 * - começa elevado (faces claras + parede 3D + sombra alta);
 * - sofre compressão para baixo (afunda, parede encolhe, sombra reduz);
 * - dispara anel/onda expansiva verde (#10B981) e acende o estado acionado;
 * - mantém micro-pulso vivo até o corte.
 */
export interface BotaoApertadoProps extends EfeitoBaseProps {}

const FAMILIA = 'Inter, "Segoe UI", Arial, sans-serif';
const VERDE = '#10B981';
const VERDE_CLARO = '#6EE7B7';
const VERDE_ESCURO = '#047857';
const VERDE_PROFUNDO = '#065F46';

export const BotaoApertado: React.FC<BotaoApertadoProps> = ({
  duracaoFrames = 100,
  larguraPalco = 1024,
  alturaPalco = 685,
}) => {
  const {frame: f, dur} = useProgresso(duracaoFrames);

  // Aperto sincronizado no beat: dispara a ~40% do tempo e segura acionado.
  const apertaFrame = Math.round(dur * 0.4);
  const descida = seg(f, apertaFrame, apertaFrame + 4, EASE.swift);
  const recolhe = seg(f, apertaFrame + 4, apertaFrame + 11, EASE.out);
  const aperto = clamp01(descida * (1 - 0.09 * Math.sin(Math.PI * recolhe)));

  const elevacao = mix(-58, 12, aperto); // topo desce 70px no aperto
  const paredeAltura = mix(30, 7, aperto); // parede 3D comprime junto
  const sombraAlta = mix(1, 0.3, aperto);
  const aceso = seg(f, apertaFrame, apertaFrame + 3, EASE.out);

  // Anel/onda expansiva verde disparado no aperto (2 ondas defasadas).
  const anel1 = clamp01((f - apertaFrame - 2) / 26);
  const anel2 = clamp01((f - apertaFrame - 9) / 26);

  // Micro-pulso vivo depois de acionado, até o corte.
  const vivo = 1 + 0.008 * Math.sin((f - apertaFrame) * 0.95) * aceso;
  const brilhoVivo = 0.5 + 0.5 * Math.sin((f - apertaFrame) * 0.9);

  const cx = larguraPalco / 2;
  const baseY = alturaPalco * 0.58;

  const anel = (t: number, espessura: number, opacidade: number) =>
    t > 0 && t < 1 ? (
      <div
        style={{
          position: 'absolute',
          left: cx,
          top: baseY,
          width: 300 + 620 * t,
          height: 300 + 620 * t,
          transform: 'translate(-50%, -50%)',
          borderRadius: '50%',
          border: `${espessura}px solid ${VERDE}`,
          opacity: opacidade * (1 - t) * 0.9,
          boxShadow: `0 0 26px ${VERDE}88, inset 0 0 26px ${VERDE}55`,
          pointerEvents: 'none',
        }}
      />
    ) : null;

  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', fontFamily: FAMILIA}}>
      {/* Halo ambiente verde acompanhando o estado acionado */}
      <div
        style={{
          position: 'absolute',
          left: cx,
          top: baseY - 40,
          width: 760,
          height: 560,
          transform: 'translate(-50%, -50%)',
          borderRadius: '50%',
          background: `radial-gradient(ellipse at center, ${VERDE}${aceso > 0.5 ? '2E' : '14'} 0%, transparent 68%)`,
          opacity: 0.7 + 0.3 * brilhoVivo * aceso,
          pointerEvents: 'none',
        }}
      />

      {anel(anel1, 12, 0.95)}
      {anel(anel2, 8, 0.7)}

      {/* Sombra de contato no chão: encolhe quando o botão afunda */}
      <div
        style={{
          position: 'absolute',
          left: cx,
          top: baseY + 168,
          width: 700 - 210 * aperto,
          height: 64,
          transform: 'translate(-50%, -50%)',
          borderRadius: '50%',
          background: 'rgba(6, 78, 59, 0.30)',
          filter: 'blur(24px)',
          pointerEvents: 'none',
        }}
      />

      {/* Berço/socket escuro do botão */}
      <div
        style={{
          position: 'absolute',
          left: cx,
          top: baseY + 62,
          width: 780,
          height: 250,
          transform: 'translate(-50%, -50%)',
          borderRadius: 128,
          background: `linear-gradient(180deg, ${VERDE_PROFUNDO} 0%, #022C22 100%)`,
          boxShadow: 'inset 0 14px 34px rgba(0,0,0,0.45), inset 0 -4px 0 rgba(255,255,255,0.08), 0 30px 60px rgba(2, 44, 34, 0.35)',
        }}
      />

      {/* Slot luminoso dentro do berço (acende quando pressionado) */}
      <div
        style={{
          position: 'absolute',
          left: cx,
          top: baseY + 42,
          width: 690 - 26 * aperto,
          height: 170 - 20 * aperto,
          transform: 'translate(-50%, -50%)',
          borderRadius: 100,
          background: `linear-gradient(180deg, ${VERDE_ESCURO} 0%, #022C22 100%)`,
          boxShadow: `inset 0 0 ${18 + 30 * aceso}px rgba(16, 185, 129, ${0.25 + 0.5 * aceso * brilhoVivo})`,
          border: `2px solid rgba(16, 185, 129, ${0.18 + 0.4 * aceso})`,
        }}
      />

      {/* Parede 3D debaixo da tampa (comprime no aperto) */}
      <div
        style={{
          position: 'absolute',
          left: cx,
          top: baseY - 6 + elevacao + 108,
          width: 636 * vivo,
          height: paredeAltura + 96,
          transform: 'translate(-50%, 0)',
          borderRadius: '0 0 108px 108px',
          background: `linear-gradient(180deg, ${VERDE_ESCURO} 0%, ${VERDE_PROFUNDO} 100%)`,
          boxShadow: `inset 0 -10px 24px rgba(0,0,0,0.35)`,
        }}
      />

      {/* Tampa do botão: sobe/desce com física real */}
      <div
        style={{
          position: 'absolute',
          left: cx,
          top: baseY + elevacao,
          width: 640 * vivo,
          height: 232,
          transform: 'translate(-50%, -50%)',
          borderRadius: 116,
          background: `linear-gradient(180deg, ${VERDE_CLARO} 0%, ${VERDE} 34%, #059669 72%, ${VERDE_ESCURO} 100%)`,
          border: '2px solid rgba(255,255,255,0.35)',
          boxShadow: [
            `0 ${Math.round(18 + 14 * sombraAlta)}px ${Math.round(26 + 26 * sombraAlta)}px rgba(2, 44, 34, ${0.28 + 0.2 * sombraAlta})`,
            `inset 0 4px 0 rgba(255,255,255,${0.55 - 0.18 * aperto})`,
            `inset 0 -10px 22px rgba(4, 120, 87, 0.55)`,
            `0 0 ${Math.round(20 + 42 * aceso * (0.65 + 0.35 * brilhoVivo))}px rgba(16, 185, 129, ${0.28 + 0.34 * aceso})`,
          ].join(', '),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 22,
          overflow: 'hidden',
        }}
      >
        {/* Brilho especular da tampa */}
        <div
          style={{
            position: 'absolute',
            left: 34,
            right: 34,
            top: 12,
            height: 76,
            borderRadius: 60,
            background: 'linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 100%)',
            opacity: 0.65 - 0.2 * aperto,
            pointerEvents: 'none',
          }}
        />

        {/* Ícone de power: acende no estado acionado */}
        <svg width={86} height={86} viewBox="0 0 24 24" fill="none" style={{position: 'relative'}}>
          <circle
            cx="12"
            cy="12"
            r="9.2"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray="44 14"
            transform="rotate(-38 12 12)"
            opacity={0.9}
          />
          <path d="M12 3.2 L12 11.2" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2.1" fill="#FFFFFF" opacity={0.4 + 0.6 * aceso} />
        </svg>

        <span
          style={{
            position: 'relative',
            fontWeight: 900,
            fontSize: 52,
            letterSpacing: '0.05em',
            color: '#FFFFFF',
            textShadow: `0 3px 0 ${VERDE_ESCURO}, 0 0 ${18 * aceso}px rgba(255,255,255,0.55)`,
          }}
        >
          DECOLAR
        </span>
      </div>

      {/* Luz do estado acionado vazando pela borda da tampa */}
      <div
        style={{
          position: 'absolute',
          left: cx,
          top: baseY + elevacao + 96,
          width: 560,
          height: 20,
          transform: 'translate(-50%, -50%)',
          borderRadius: 10,
          background: `linear-gradient(90deg, transparent 0%, ${VERDE_CLARO} 50%, transparent 100%)`,
          opacity: aceso * (0.35 + 0.5 * brilhoVivo),
          filter: 'blur(6px)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
