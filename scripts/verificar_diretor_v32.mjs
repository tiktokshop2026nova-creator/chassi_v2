#!/usr/bin/env node
/**
 * Verificador do Diretor v3.2 - falha com exit code != 0 se qualquer check quebrar.
 *
 * Checks:
 *  1. locucao_v3.mp3 entre 28s e 34s (ffprobe)
 *  2. beats cobrem 1..102 em ordem, sem lacuna nem sobreposicao
 *  3. movimentos no mapa dos 6 efeitos; PNGs (grafismo) e clipes existem no disco
 *  4. cada clipe, a partir de inicio_no_clipe_s, cobre a duracao calculada do beat (ffprobe)
 *  5. nenhum movimento repetido em beats consecutivos; no maximo 2 beats "impacto"
 *  6. frame 0 extraido via remotion still nao esta vazio nem totalmente preto
 *  7. zero sobreposicao de janela de video entre beats consecutivos do mesmo clipe
 *  8. zero lixo de demo/template nos efeitos ativos referenciados no JSON
 *  9. blindagem de texto no CountdownArcScatter e zona isolada de CTA no LeitorDiretorV32
 * 10. presets de card/cor_card/cor_texto dentro dos enums; laranja so no CTA
 */
import {execFileSync, execSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FPS = 30;
const DURACAO_TOTAL = 958;
const COMPOSICAO = 'AviaoDroneV2DiretorV32';
const PLANO = path.join(ROOT, 'src', 'diretor', 'aviao_drone_v2_diretor_v32.json');
const PALAVRAS = path.join(ROOT, 'public', 'assets', 'aviao_drone_v2', 'locucao_v3_palavras.json');
const LOCUCAO = path.join(ROOT, 'public', 'assets', 'aviao_drone_v2', 'locucao_v3.mp3');
const TAKES = path.join(ROOT, 'public', 'assets', 'aviao_drone_v2', 'takes');
const STILL = path.join('F:\\TikTok_Lab_Produtos\\tmp_render', 'diretor_v32_frame0.png');

const MOVIMENTOS = new Set([
  'SakugaTimingShift',
  'NeonFrameForerun',
  'Basic3DScene',
  'MagicianCardFlourish',
  'BulletTimeFreezeOrbit',
  'CountdownArcScatter',
]);

const falhas = [];
const ok = (msg) => console.log(`  [OK]    ${msg}`);
const falha = (msg) => {
  falhas.push(msg);
  console.log(`  [FALHA] ${msg}`);
};
const secao = (titulo) => console.log(`\n=== ${titulo} ===`);

const duracaoSegundos = (arquivo) => {
  const saida = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', arquivo],
    {encoding: 'utf8'},
  );
  return Number.parseFloat(saida.trim());
};

const beats = JSON.parse(fs.readFileSync(PLANO, 'utf8'));
const palavras = JSON.parse(fs.readFileSync(PALAVRAS, 'utf8'));

// ------- tabela de frames (mesma regra deterministica do leitor) -------
const inicioDaPalavra = (indice) => {
  const alvo = palavras.find((p) => p.indice === indice);
  return alvo ? alvo.inicio : null;
};
const froms = beats.map((b, i) => (i === 0 ? 0 : Math.round(inicioDaPalavra(b.palavra_inicio) * FPS)));
const fins = froms.map((_, i) => (i < froms.length - 1 ? froms[i + 1] : DURACAO_TOTAL));

console.log('Tabela de frames do Diretor v3.2 (958 frames @ 30fps)');
console.log('Beat | Palavras | from .. fim | frames | duracao');
console.log('-----+----------+-------------+--------+---------');
beats.forEach((b, i) => {
  const frames = fins[i] - froms[i];
  console.log(
    `${String(b.beat).padStart(4)} | ${String(`${b.palavra_inicio}..${b.palavra_fim}`).padEnd(8)} | ` +
      `${String(froms[i]).padStart(4)} .. ${String(fins[i]).padStart(4)} | ${String(frames).padStart(6)} | ${(frames / FPS).toFixed(2)}s`,
  );
});

// 1. locucao
secao('1. Locucao (28s..34s)');
if (!fs.existsSync(LOCUCAO)) {
  falha(`locucao_v3.mp3 nao existe: ${LOCUCAO}`);
} else {
  const dur = duracaoSegundos(LOCUCAO);
  if (dur >= 28 && dur <= 34) ok(`locucao_v3.mp3 = ${dur.toFixed(2)}s`);
  else falha(`locucao_v3.mp3 = ${dur.toFixed(2)}s (fora de 28s..34s)`);
}

// 2. cobertura de palavras
secao('2. Cobertura das palavras 1..102 (ordem, sem lacuna, sem sobreposicao)');
if (!Array.isArray(beats) || beats.length === 0) {
  falha('plano mestre vazio');
} else {
  let okCobertura = true;
  if (beats[0].palavra_inicio !== 1) {
    okCobertura = false;
    falha(`primeiro beat comeca na palavra ${beats[0].palavra_inicio} (esperado 1)`);
  }
  for (let i = 1; i < beats.length; i++) {
    if (beats[i].palavra_inicio !== beats[i - 1].palavra_fim + 1) {
      okCobertura = false;
      falha(
        `descontinuidade entre beat ${beats[i - 1].beat} (fim ${beats[i - 1].palavra_fim}) e ` +
          `beat ${beats[i].beat} (inicio ${beats[i].palavra_inicio})`,
      );
    }
  }
  const ultimo = beats[beats.length - 1];
  if (ultimo.palavra_fim !== 102) {
    okCobertura = false;
    falha(`ultimo beat termina na palavra ${ultimo.palavra_fim} (esperado 102)`);
  }
  for (const b of beats) {
    if (b.palavra_fim < b.palavra_inicio) {
      okCobertura = false;
      falha(`beat ${b.beat}: palavra_fim ${b.palavra_fim} < palavra_inicio ${b.palavra_inicio}`);
    }
    for (const idx of [b.palavra_inicio, b.palavra_fim]) {
      if (inicioDaPalavra(idx) === null) {
        okCobertura = false;
        falha(`beat ${b.beat}: palavra ${idx} nao existe em locucao_v3_palavras.json`);
      }
    }
  }
  // frames: from 0, contiguos, ultimo fim 958
  if (froms[0] !== 0) {
    okCobertura = false;
    falha(`primeiro from = ${froms[0]} (esperado 0)`);
  }
  for (let i = 1; i < froms.length; i++) {
    if (froms[i] !== fins[i - 1]) {
      okCobertura = false;
      falha(`lacuna/sobreposicao de frames entre beat ${beats[i - 1].beat} e ${beats[i].beat}`);
    }
  }
  if (fins[fins.length - 1] !== DURACAO_TOTAL) {
    okCobertura = false;
    falha(`ultimo fim = ${fins[fins.length - 1]} (esperado ${DURACAO_TOTAL})`);
  }
  if (okCobertura) ok('palavras 1..102 e frames 0..958 cobertos sem lacuna nem sobreposicao');
}

// 3. movimentos, PNGs e clipes
secao('3. Movimentos, PNGs e clipes no disco');
{
  let okMidia = true;
  for (const b of beats) {
    const mov = b.em_cima.movimento;
    if (!MOVIMENTOS.has(mov)) {
      okMidia = false;
      falha(`beat ${b.beat}: movimento "${mov}" fora do mapa dos 6 efeitos`);
    }
    const grafismo = b.em_cima.grafismo;
    if (grafismo !== null) {
      const p = path.join(ROOT, grafismo);
      if (!fs.existsSync(p)) {
        okMidia = false;
        falha(`beat ${b.beat}: PNG ausente ${grafismo}`);
      }
    }
    const clipe = path.join(TAKES, b.embaixo.clipe);
    if (!fs.existsSync(clipe)) {
      okMidia = false;
      falha(`beat ${b.beat}: clipe ausente ${clipe}`);
    }
  }
  if (okMidia) ok('9 beats com movimento valido, PNGs e clipes presentes');
}

// 4. duracao real dos clipes cobre o beat
secao('4. Janela do clipe cobre a duracao do beat (ffprobe)');
{
  const cache = new Map();
  let okDuracao = true;
  beats.forEach((b, i) => {
    const arquivo = path.join(TAKES, b.embaixo.clipe);
    if (!fs.existsSync(arquivo)) return; // ja reportado no check 3
    if (!cache.has(arquivo)) cache.set(arquivo, duracaoSegundos(arquivo));
    const disponivel = cache.get(arquivo) - b.embaixo.inicio_no_clipe_s;
    const necessario = (fins[i] - froms[i]) / FPS;
    const margem = disponivel - necessario;
    if (margem >= -1e-6) {
      ok(
        `beat ${b.beat}: ${b.embaixo.inicio_no_clipe_s}s + ${necessario.toFixed(2)}s = ` +
          `${(b.embaixo.inicio_no_clipe_s + necessario).toFixed(2)}s <= ${cache.get(arquivo).toFixed(2)}s (margem ${margem.toFixed(2)}s)`,
      );
    } else {
      okDuracao = false;
      falha(
        `beat ${b.beat}: precisa ${necessario.toFixed(2)}s a partir de ${b.embaixo.inicio_no_clipe_s}s, ` +
          `mas so ha ${disponivel.toFixed(2)}s (faltam ${(-margem).toFixed(2)}s)`,
      );
    }
  });
  if (okDuracao) ok('todos os clipes cobrem seus beats');
}

// 5. variedade de movimento + limite de impacto
secao('5. Variedade de movimento e limite de "impacto"');
{
  let okRitmo = true;
  for (let i = 1; i < beats.length; i++) {
    if (beats[i].em_cima.movimento === beats[i - 1].em_cima.movimento) {
      okRitmo = false;
      falha(`beat ${beats[i - 1].beat} e ${beats[i].beat} repetem "${beats[i].em_cima.movimento}"`);
    }
  }
  const impactos = beats.filter((b) => b.nivel === 'impacto').length;
  if (impactos > 2) {
    okRitmo = false;
    falha(`${impactos} beats "impacto" (maximo 2)`);
  } else {
    ok(`${impactos} beats "impacto" (<= 2)`);
  }
  if (okRitmo) ok('nenhum movimento repetido em beats consecutivos');
}

// 6. frame 0 nao vazio / nao preto
secao('6. Frame 0 (remotion still) nao vazio nem preto');
try {
  fs.mkdirSync(path.dirname(STILL), {recursive: true});
  execSync(`npx remotion still ${COMPOSICAO} "${STILL}" --frame=0`, {cwd: ROOT, stdio: 'inherit'});
  if (!fs.existsSync(STILL) || fs.statSync(STILL).size === 0) {
    falha(`still nao foi gravado: ${STILL}`);
  } else {
    const raw = execFileSync(
      'ffmpeg',
      ['-v', 'error', '-i', STILL, '-vf', 'scale=64:64', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
      {maxBuffer: 64 * 64 * 3 * 4},
    );
    let soma = 0;
    let min = 255;
    let max = 0;
    let claros = 0;
    const cores = new Set();
    const total = raw.length / 3;
    for (let i = 0; i < raw.length; i += 3) {
      const [r, g, b] = [raw[i], raw[i + 1], raw[i + 2]];
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      soma += luma;
      min = Math.min(min, luma);
      max = Math.max(max, luma);
      if (luma > 12) claros++;
      cores.add((r << 16) | (g << 8) | b);
    }
    const media = soma / total;
    const fracaoClara = claros / total;
    const resumo =
      `media=${media.toFixed(1)} min=${min.toFixed(1)} max=${max.toFixed(1)} ` +
      `cores=${cores.size} pixelsClaros=${(fracaoClara * 100).toFixed(1)}%`;
    if (media >= 6 && max - min >= 3 && cores.size >= 8 && fracaoClara >= 0.05) {
      ok(`frame 0 preenchido (${resumo})`);
    } else {
      falha(`frame 0 vazio/preto (${resumo})`);
    }
  }
} catch (erro) {
  falha(`nao foi possivel extrair/analisar o frame 0: ${erro.message}`);
}

// 7. zero sobreposicao de janela de video em beats consecutivos
secao('7. Zero sobreposicao de janela de video entre beats consecutivos');
{
  let okJanelas = true;
  for (let i = 0; i < beats.length - 1; i++) {
    const a = beats[i];
    const b = beats[i + 1];
    if (a.embaixo.clipe !== b.embaixo.clipe) continue;
    const a0 = a.embaixo.inicio_no_clipe_s;
    const a1 = a0 + (fins[i] - froms[i]) / FPS;
    const b0 = b.embaixo.inicio_no_clipe_s;
    const b1 = b0 + (fins[i + 1] - froms[i + 1]) / FPS;
    const intersecao = Math.min(a1, b1) - Math.max(a0, b0);
    if (intersecao > 1e-6) {
      okJanelas = false;
      falha(
        `beats ${a.beat}->${b.beat} no mesmo clipe: [${a0.toFixed(2)}s, ${a1.toFixed(2)}s] x ` +
          `[${b0.toFixed(2)}s, ${b1.toFixed(2)}s] se sobrepoem ${intersecao.toFixed(2)}s`,
      );
    } else {
      ok(
        `beats ${a.beat}->${b.beat}: [${a0.toFixed(2)}s, ${a1.toFixed(2)}s] x ` +
          `[${b0.toFixed(2)}s, ${b1.toFixed(2)}s] sem interseção`,
      );
    }
  }
  if (okJanelas) ok('nenhuma janela de video se sobrepoe entre beats consecutivos do mesmo clipe');
}

// 8. zero lixo de demo/template nos efeitos ativos
secao('8. Zero lixo de demo/template nos efeitos ativos');
{
  const PROIBIDAS = [
    '1/125',
    'ISO 1600',
    'AUTO-KEEP',
    'LOCK FOCUS',
    'NOVA CENA',
    '35mm',
    'PRO OPTICS',
    'radial-gradient',
  ];
  const movimentos = [...new Set(beats.map((b) => b.em_cima.movimento))].sort();
  let okLimpo = true;
  for (const mov of movimentos) {
    const arquivo = path.join(ROOT, 'src', 'efeitos', `${mov}.tsx`);
    if (!fs.existsSync(arquivo)) {
      okLimpo = false;
      falha(`${mov}: arquivo do efeito ausente (${arquivo})`);
      continue;
    }
    const linhas = fs.readFileSync(arquivo, 'utf8').split(/\r?\n/);
    const achadas = [];
    linhas.forEach((linha, idx) => {
      for (const proibida of PROIBIDAS) {
        if (linha.includes(proibida)) achadas.push(`"${proibida}" (linha ${idx + 1})`);
      }
    });
    if (achadas.length > 0) {
      okLimpo = false;
      falha(`${mov}.tsx: ${achadas.join(', ')}`);
    } else {
      ok(`${mov}.tsx: sem strings de demo/template`);
    }
  }
  if (okLimpo) ok(`${movimentos.length} efeitos ativos varridos e limpos`);
}

// 9. blindagem de texto no CountdownArcScatter e zona isolada de CTA no LeitorDiretorV32
secao('9. Blindagem de texto (CountdownArcScatter) e zona isolada de CTA (LeitorDiretorV32)');
{
  const caminhoCountdown = path.join(ROOT, 'src', 'efeitos', 'CountdownArcScatter.tsx');
  const caminhoLeitor = path.join(ROOT, 'src', 'diretor', 'LeitorDiretorV32.tsx');
  let okBlindagem = true;

  const countdown = fs.existsSync(caminhoCountdown) ? fs.readFileSync(caminhoCountdown, 'utf8') : '';
  const leitor = fs.existsSync(caminhoLeitor) ? fs.readFileSync(caminhoLeitor, 'utf8') : '';

  if (!/whiteSpace\s*:\s*['"]nowrap['"]/.test(countdown)) {
    okBlindagem = false;
    falha('CountdownArcScatter.tsx: pilulas sem whiteSpace: nowrap');
  }
  if (/<textPath/.test(countdown)) {
    okBlindagem = false;
    falha('CountdownArcScatter.tsx: rotulo distorcido em <textPath>');
  }
  if (/Array\.from\(rotulo\)/.test(countdown)) {
    okBlindagem = false;
    falha('CountdownArcScatter.tsx: rotulo separado caractere por caractere');
  }
  if (!/letterSpacing\s*=\s*"0\.02em"/.test(countdown) && !/letterSpacing\s*:\s*['"]0\.02em['"]/.test(countdown)) {
    okBlindagem = false;
    falha('CountdownArcScatter.tsx: rotulos sem letterSpacing 0.02em');
  }

  const ctaInicio = leitor.indexOf("if (beat.funcao === 'cta')");
  const ctaFim = ctaInicio >= 0 ? leitor.indexOf('switch (beat.em_cima.movimento)', ctaInicio) : -1;
  const blocoCta = ctaInicio >= 0 ? leitor.slice(ctaInicio, ctaFim > ctaInicio ? ctaFim : undefined) : '';
  if (!blocoCta) {
    okBlindagem = false;
    falha('LeitorDiretorV32.tsx: bloco do CTA nao encontrado');
  } else {
    if (!/flexDirection\s*:\s*['"]column['"]/.test(blocoCta)) {
      okBlindagem = false;
      falha('LeitorDiretorV32.tsx: CTA sem coluna (efeito em cima, botao embaixo)');
    }
    if (!/MEDIA_H\s*-\s*ALTURA_ZONA_CTA/.test(blocoCta)) {
      okBlindagem = false;
      falha('LeitorDiretorV32.tsx: altura do efeito nao desconta ALTURA_ZONA_CTA');
    }
    if (!/height:\s*alturaEfeito/.test(blocoCta)) {
      okBlindagem = false;
      falha('LeitorDiretorV32.tsx: container do efeito sem altura propria');
    }
    if (!/height:\s*ALTURA_ZONA_CTA/.test(blocoCta)) {
      okBlindagem = false;
      falha('LeitorDiretorV32.tsx: faixa do CTA sem altura propria');
    }
  }
  if (okBlindagem) ok('pilulas nowrap de texto unico e CTA com zonas geometricas separadas');
}

// 10. presets de card/cor_card/cor_texto
secao('10. Presets de card, cor_card e cor_texto');
{
  const CARDS = new Set(['solido', 'translucido', 'nenhum']);
  const CORES = new Set(['azul', 'verde', 'vermelho', 'roxo', 'laranja']);
  const TEXTOS = new Set(['branco', 'escuro']);
  let okPresets = true;
  for (const b of beats) {
    const emCima = b.em_cima ?? {};
    const {card, cor_card, cor_texto} = emCima;
    if (card !== undefined && !CARDS.has(card)) {
      okPresets = false;
      falha(`beat ${b.beat}: card "${card}" fora de {solido, translucido, nenhum}`);
    }
    if (cor_card !== undefined && !CORES.has(cor_card)) {
      okPresets = false;
      falha(`beat ${b.beat}: cor_card "${cor_card}" fora de {azul, verde, vermelho, roxo, laranja}`);
    }
    if (cor_texto !== undefined && !TEXTOS.has(cor_texto)) {
      okPresets = false;
      falha(`beat ${b.beat}: cor_texto "${cor_texto}" fora de {branco, escuro}`);
    }
    if (cor_card === 'laranja' && b.funcao !== 'cta') {
      okPresets = false;
      falha(`beat ${b.beat}: cor_card "laranja" reservado ao CTA (funcao atual "${b.funcao}")`);
    }
  }
  if (okPresets) ok('9 beats com card/cor_card/cor_texto nos enums e laranja so no CTA');
}

// resultado
secao('Resultado');
if (falhas.length > 0) {
  console.log(`FALHOU com ${falhas.length} problema(s):`);
  for (const f of falhas) console.log(`  - ${f}`);
  process.exit(1);
}
console.log('TODOS OS CHECKS PASSARAM');
process.exit(0);
