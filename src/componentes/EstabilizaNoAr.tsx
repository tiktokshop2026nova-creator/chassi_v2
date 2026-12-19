import React from 'react';
import {EASE, EfeitoBaseProps, clamp01, seg, useProgresso} from '../efeitos/_shared';

/**
 * Módulo visual nativo de ESTABILIDADE (Beat 04 - "ESTABILIZA NO AR").
 *
 * Substitui o PNG confuso do giroscópio por leitura imediata em 0,5 s no celular:
 * - 4 rotores/hélices vetoriais limpos girando EM SINCRONIA;
 * - linha de horizonte/nível que oscila e TRAVA no centro em #2563EB;
 * - selo claro de estabilidade (texto >= 44px, sem subtítulo minúsculo, sem cara de slide).
 */
export interface EstabilizaNoArProps extends EfeitoBaseProps {}

const AZUL = '#2563EB';
const AZUL_CLARO = '#60A5FA';
const VERDE = '#10B981';
const TINTA = '#0F172A';
const FAMILIA = 'Inter, "Segoe UI", Arial, sans-serif';

const Rotor: React.FC<{x: number; y: number; spin: number; brilho: number}> = ({
  x,
  y,
  spin,
  brilho,
}) => {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <radialGradient id={`rot-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={AZUL} stopOpacity={0.16 + 0.1 * brilho} />
          <stop offset="72%" stopColor={AZUL} stopOpacity={0.05} />
          <stop offset="100%" stopColor={AZUL} stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* Disco varrido pelas hélices */}
      <circle cx={0} cy={0} r={92} fill={`url(#rot-${id})`} />
      <circle cx={0} cy={0} r={92} fill="none" stroke="rgba(37, 99, 235, 0.22)" strokeWidth={2.5} />
      <circle cx={0} cy={0} r={70} fill="none" stroke="rgba(15, 23, 42, 0.10)" strokeWidth={1.5} strokeDasharray="3 7" />

      {/* Arcos de movimento (mesma velocidade dos hélices) */}
      <g transform={`rotate(${spin})`} opacity={0.28}>
        <path d="M -84 0 A 84 84 0 0 1 84 0" fill="none" stroke={AZUL_CLARO} strokeWidth={5} strokeLinecap="round" strokeDasharray="46 84" />
        <path d="M -84 0 A 84 84 0 0 0 84 0" fill="none" stroke={AZUL_CLARO} strokeWidth={5} strokeLinecap="round" strokeDasharray="46 84" />
      </g>

      {/* Hélices limpas (2 pás) girando em sincronia */}
      <g transform={`rotate(${spin})`}>
        <ellipse cx={-42} cy={0} rx={42} ry={11} fill="#1E293B" opacity={0.9} />
        <ellipse cx={42} cy={0} rx={42} ry={11} fill="#1E293B" opacity={0.9} />
        <ellipse cx={-42} cy={-2} rx={38} ry={5} fill="#E2E8F0" opacity={0.55} />
        <ellipse cx={42} cy={-2} rx={38} ry={5} fill="#E2E8F0" opacity={0.55} />
        <circle cx={-78} cy={0} r={4.5} fill={AZUL} />
        <circle cx={78} cy={0} r={4.5} fill={AZUL} />
      </g>

      {/* Cubo do rotor */}
      <circle cx={0} cy={0} r={13} fill="#0F172A" />
      <circle cx={0} cy={0} r={6.5} fill={AZUL_CLARO} />
      <circle cx={0} cy={0} r={2.8} fill="#FFFFFF" />
    </g>
  );
};

export const EstabilizaNoAr: React.FC<EstabilizaNoArProps> = ({
  duracaoFrames = 90,
  larguraPalco = 1024,
  alturaPalco = 685,
}) => {
  const {frame: f, dur} = useProgresso(duracaoFrames);

  // Trava do horizonte no centro a ~45% do beat.
  const travaFrame = Math.round(dur * 0.45);
  const trava = seg(f, travaFrame, travaFrame + 9, EASE.out);

  // Oscilação que decai e zera na trava (com assentamento curto depois).
  const oscilacao =
    (1 - trava) * 12 * Math.cos(f * 0.14) * (0.35 + 0.65 * (1 - clamp01(f / Math.max(1, travaFrame))));
  const assentamento =
    trava > 0 ? 1.5 * Math.sin((f - travaFrame) * 0.62) * Math.exp(-(f - travaFrame) / 5) : 0;
  const inclinacao = oscilacao + assentamento;

  // Hélices: 2 pás => ciclo visual de 180°, mesma velocidade nos 4 rotores.
  const spin = (f * 23) % 180;

  const selo = seg(f, travaFrame + 3, travaFrame + 13, EASE.overshoot);
  const brilhoLinha = 0.35 + 0.65 * trava + 0.08 * Math.sin(f * 0.5);
  const pulsoSelo = 1 + 0.02 * Math.sin((f - travaFrame) * 0.5) * trava;

  const cx = 512;
  const rotorY = 228;
  const rotorDX = 306;
  const rotorDY = 132;
  const linhaY = 470;

  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', fontFamily: FAMILIA}}>
      <svg width={larguraPalco} height={alturaPalco} viewBox="0 0 1024 685" style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="horizonte-v32" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={AZUL} stopOpacity={0} />
            <stop offset="18%" stopColor={AZUL} stopOpacity={0.55} />
            <stop offset="50%" stopColor={AZUL} stopOpacity={1} />
            <stop offset="82%" stopColor={AZUL} stopOpacity={0.55} />
            <stop offset="100%" stopColor={AZUL} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="corpo-v32" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
        </defs>

        {/* Halo ambiente do palco */}
        <ellipse cx={cx} cy={330} rx={470} ry={300} fill={AZUL} opacity={0.05} />

        {/* Braços do drone */}
        <g stroke="#334155" strokeWidth={20} strokeLinecap="round">
          <line x1={cx} y1={rotorY} x2={cx - rotorDX} y2={rotorY - rotorDY} />
          <line x1={cx} y1={rotorY} x2={cx + rotorDX} y2={rotorY - rotorDY} />
          <line x1={cx} y1={rotorY} x2={cx - rotorDX} y2={rotorY + rotorDY} />
          <line x1={cx} y1={rotorY} x2={cx + rotorDX} y2={rotorY + rotorDY} />
        </g>

        {/* 4 rotores em sincronia */}
        <Rotor x={cx - rotorDX} y={rotorY - rotorDY} spin={spin} brilho={trava} />
        <Rotor x={cx + rotorDX} y={rotorY - rotorDY} spin={spin} brilho={trava} />
        <Rotor x={cx - rotorDX} y={rotorY + rotorDY} spin={spin} brilho={trava} />
        <Rotor x={cx + rotorDX} y={rotorY + rotorDY} spin={spin} brilho={trava} />

        {/* Corpo central */}
        <g transform={`translate(${cx} ${rotorY})`}>
          <rect x={-96} y={-56} width={192} height={112} rx={30} fill="url(#corpo-v32)" stroke="rgba(15,23,42,0.16)" strokeWidth={2} />
          <rect x={-64} y={-18} width={128} height={16} rx={8} fill="#0F172A" opacity={0.85} />
          <rect x={-64} y={-18} width={128 * (0.25 + 0.75 * trava)} height={16} rx={8} fill={VERDE} opacity={0.95} />
          <circle cx={-52} cy={22} r={7} fill={VERDE} opacity={0.35 + 0.65 * trava} />
          <circle cx={-24} cy={22} r={7} fill={AZUL} opacity={0.35 + 0.65 * trava} />
          <circle cx={4} cy={22} r={7} fill={AZUL} opacity={0.25} />
        </g>

        {/* Horizonte / nível: oscila e TRAVA no centro */}
        <g transform={`rotate(${inclinacao.toFixed(2)} ${cx} ${linhaY})`}>
          <line x1={132} y1={linhaY} x2={892} y2={linhaY} stroke="url(#horizonte-v32)" strokeWidth={6} strokeLinecap="round" opacity={brilhoLinha} />
          {Array.from({length: 21}, (_, i) => {
            const x = 152 + i * 36;
            const alto = i === 10;
            return (
              <line
                key={i}
                x1={x}
                y1={linhaY - (alto ? 16 : 7)}
                x2={x}
                y2={linhaY + (alto ? 16 : 7)}
                stroke={AZUL}
                strokeWidth={alto ? 5 : 2}
                opacity={brilhoLinha * (alto ? 1 : 0.55)}
                strokeLinecap="round"
              />
            );
          })}
          {/* Bolha de nível deslizando até o centro */}
          <circle
            cx={cx + inclinacao * 6.2}
            cy={linhaY + 40}
            r={13}
            fill={trava > 0.7 ? VERDE : AZUL}
            opacity={0.95}
          />
          <rect
            x={cx - 130}
            y={linhaY + 26}
            width={260}
            height={28}
            rx={14}
            fill="none"
            stroke={AZUL}
            strokeWidth={3}
            opacity={0.5}
          />
        </g>

        {/* Retículo fixo central (referência de nível) */}
        <g opacity={0.85}>
          <path d={`M ${cx - 64} ${linhaY - 22} h 34 v 12 h -34 z`} fill={AZUL} />
          <path d={`M ${cx + 64} ${linhaY - 22} h -34 v 12 h 34 z`} fill={AZUL} />
          <circle cx={cx} cy={linhaY - 16} r={5.5} fill="#FFFFFF" stroke={AZUL} strokeWidth={3} />
        </g>
      </svg>

      {/* Selo claro de estabilidade (texto grande, sem subtítulo) */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 540,
          transform: `translate(-50%, 0) scale(${(selo * pulsoSelo).toFixed(3)})`,
          transformOrigin: '50% 50%',
          opacity: Math.min(1, selo * 1.6),
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          padding: '12px 34px 12px 16px',
          borderRadius: 44,
          backgroundColor: '#FFFFFF',
          border: `3px solid ${AZUL}`,
          boxShadow: `0 16px 34px rgba(37, 99, 235, 0.24), 0 0 22px rgba(37, 99, 235, ${0.18 + 0.2 * trava})`,
          whiteSpace: 'nowrap',
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            backgroundColor: VERDE,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: `0 6px 14px rgba(16, 185, 129, 0.45)`,
            flexShrink: 0,
          }}
        >
          <svg width={32} height={32} viewBox="0 0 24 24" fill="none">
            <path d="M5 12.6 L10 17.4 L19.2 6.8" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <span style={{fontSize: 54, fontWeight: 900, letterSpacing: '0.02em', color: TINTA, lineHeight: 1}}>
          ESTÁVEL
        </span>
      </div>
    </div>
  );
};
