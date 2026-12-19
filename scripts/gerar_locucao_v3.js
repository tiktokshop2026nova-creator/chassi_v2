// Locucao v3 via Fish Audio para o laboratorio chassi_v2.
// Gera public/assets/aviao_drone_v2/locucao_v3.mp3 a partir de locucao_v3.txt,
// SEM tocar no locucao.mp3 existente.
// Uso: node scripts/gerar_locucao_v3.js [--speed=1.0] [--forcar]
// Requer FISH_AUDIO_API_KEY no ambiente (nunca impressa).
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const RAIZ = path.resolve(__dirname, '..');
const FISH_TTS_URL = 'https://api.fish.audio/v1/tts';
const MODELO_PADRAO = process.env.FISH_AUDIO_MODEL || 's3-pro';
const SPEED_PADRAO = 1.0;
const VOICE_ID_PADRAO = 'c2c7a0926c8048c88c93eba9f77bd6e4';
const MARGEM_BLOCO_S = 0.03;
const FADE_BLOCO_S = 0.008;
const BASE_TMP_DIR = process.env.TEMP || process.env.TMP || path.join(RAIZ, '..', 'tmp_render');

const PASTA = path.join(RAIZ, 'public', 'assets', 'aviao_drone_v2');
const TXT_PATH = path.join(PASTA, 'locucao_v3.txt');
const SAIDA = path.join(PASTA, 'locucao_v3.mp3');

function duracaoViaFfprobe(caminho) {
  const r = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', caminho],
    { encoding: 'utf8' }
  );
  if (r.error || r.status !== 0) return null;
  const d = Number.parseFloat(String(r.stdout || '').trim());
  return Number.isFinite(d) && d > 0 ? d : null;
}

function extrairJsonLoudnorm(stderr, passo) {
  const partes = String(stderr || '').split('[Parsed_loudnorm');
  if (partes.length < 2) throw new Error(`Loudnorm passo ${passo}: [Parsed_loudnorm ausente`);
  const bloco = partes[partes.length - 1].match(/\{[^}]*\}/s);
  if (!bloco) throw new Error(`Loudnorm passo ${passo}: bloco JSON ausente`);
  return JSON.parse(bloco[0]);
}

function detectarSilenciosWav(caminhoWav) {
  const r = spawnSync(
    'ffmpeg',
    ['-y', '-nostdin', '-i', caminhoWav, '-af', 'silencedetect=noise=-40dB:d=0.25', '-f', 'null', '-'],
    { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
  );
  const log = String((r.stderr || '') + '\n' + (r.stdout || ''));
  const silences = [];
  let atual = null;
  for (const linha of log.split(/\r?\n/)) {
    const mStart = linha.match(/silence_start:\s*([0-9.]+)/);
    if (mStart) {
      atual = { start: Number.parseFloat(mStart[1]), end: null };
      silences.push(atual);
      continue;
    }
    const mEnd = linha.match(/silence_end:\s*([0-9.]+)/);
    if (mEnd && atual && atual.end === null) atual.end = Number.parseFloat(mEnd[1]);
  }
  return silences;
}

function calcularBlocosDeFala(silencios, duracaoTotal) {
  if (!silencios || silencios.length === 0) return [[0, duracaoTotal]];
  const ordenados = [...silencios].sort((a, b) => a.start - b.start);
  const brutos = [];
  let pos = 0;
  for (const s of ordenados) {
    if (s.start > pos + 0.01) brutos.push([pos, s.start]);
    pos = Math.max(pos, s.end !== null ? s.end : duracaoTotal);
  }
  if (pos < duracaoTotal - 0.01) brutos.push([pos, duracaoTotal]);
  if (brutos.length === 0) return [[0, duracaoTotal]];

  const comMargem = [];
  for (const [rawStart, rawEnd] of brutos) {
    let start = Math.max(0, rawStart - MARGEM_BLOCO_S);
    const end = Math.min(duracaoTotal, rawEnd + MARGEM_BLOCO_S);
    if (comMargem.length > 0 && start < comMargem[comMargem.length - 1][1]) {
      start = comMargem[comMargem.length - 1][1];
    }
    if (end > start + 0.005) comMargem.push([start, end]);
  }
  return comMargem.length > 0 ? comMargem : [[0, duracaoTotal]];
}

function aplicarCorteSilenciosLocucao(bufferEntrada) {
  fs.mkdirSync(BASE_TMP_DIR, { recursive: true });
  const dirTmp = fs.mkdtempSync(path.join(BASE_TMP_DIR, 'locucao-v3-'));
  const entradaRaw = path.join(dirTmp, 'entrada.wav');
  const wavPcm = path.join(dirTmp, 'raw_pcm.wav');
  const wavCortado = path.join(dirTmp, 'cortado.wav');
  const saidaMp3 = path.join(dirTmp, 'norm.mp3');

  try {
    fs.writeFileSync(entradaRaw, bufferEntrada);

    const conv = spawnSync(
      'ffmpeg',
      ['-y', '-nostdin', '-i', entradaRaw, '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le', wavPcm],
      { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
    );
    if (conv.error || conv.status !== 0) throw new Error(`FFmpeg WAV PCM: ${String(conv.stderr || conv.error || '').trim()}`);

    const durTotal = duracaoViaFfprobe(wavPcm);
    if (!Number.isFinite(durTotal) || durTotal <= 0) throw new Error('Duracao do WAV indisponivel');

    const silencios = detectarSilenciosWav(wavPcm);
    const blocos = calcularBlocosDeFala(silencios, durTotal);

    const partes = blocos.map(([a, b], i) => {
      const durSeg = b - a;
      const base = `[0:a]atrim=start=${a.toFixed(6)}:end=${b.toFixed(6)},asetpts=PTS-STARTPTS`;
      if (durSeg > FADE_BLOCO_S * 2) {
        const stOut = (durSeg - FADE_BLOCO_S).toFixed(6);
        return `${base},afade=t=in:d=${FADE_BLOCO_S},afade=t=out:st=${stOut}:d=${FADE_BLOCO_S}[a${i}]`;
      }
      return `${base}[a${i}]`;
    });
    const labels = blocos.map((_, i) => `[a${i}]`).join('');
    const filterComplex = `${partes.join(';')};${labels}concat=n=${blocos.length}:v=0:a=1[aout]`;

    const cut = spawnSync(
      'ffmpeg',
      ['-y', '-nostdin', '-i', wavPcm, '-filter_complex', filterComplex, '-map', '[aout]', '-c:a', 'pcm_s16le', wavCortado],
      { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
    );
    if (cut.error || cut.status !== 0) throw new Error(`FFmpeg corte/concat: ${String(cut.stderr || cut.error || '').trim()}`);

    let limitVal = 0.5;
    let limiter = `alimiter=limit=${limitVal}:attack=2:release=50:level=disabled`;

    const rodarPasso1 = (limFilter) => {
      const p1 = spawnSync(
        'ffmpeg',
        ['-y', '-nostdin', '-i', wavCortado, '-af', `${limFilter},loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json`, '-f', 'null', '-'],
        { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
      );
      if (p1.error || p1.status !== 0) throw new Error(`Loudnorm passo 1: ${String(p1.stderr || p1.error || '').trim()}`);
      return extrairJsonLoudnorm(p1.stderr, 1);
    };

    let json1 = rodarPasso1(limiter);
    for (let tentativa = 0; tentativa < 4; tentativa++) {
      const inI = Number.parseFloat(json1.input_i);
      const inTP = Number.parseFloat(json1.input_tp);
      if (!Number.isFinite(inI) || !Number.isFinite(inTP) || (inTP - inI) <= 12.5) break;
      const targetDb = inI + 11.5;
      limitVal = Math.max(0.05, Math.min(0.5, Number((10 ** (targetDb / 20)).toFixed(3))));
      limiter = `alimiter=limit=${limitVal}:attack=2:release=50:level=disabled`;
      json1 = rodarPasso1(limiter);
    }

    const af2 = `${limiter},loudnorm=I=-14:TP=-1.0:LRA=11:measured_I=${json1.input_i}:measured_TP=${json1.input_tp}:measured_LRA=${json1.input_lra}:measured_thresh=${json1.input_thresh}:offset=${json1.target_offset}:linear=true:print_format=json`;
    const p2 = spawnSync(
      'ffmpeg',
      ['-y', '-nostdin', '-i', wavCortado, '-af', af2, '-c:a', 'mp3', '-b:a', '192k', saidaMp3],
      { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
    );
    if (p2.error || p2.status !== 0) throw new Error(`Loudnorm passo 2: ${String(p2.stderr || p2.error || '').trim()}`);
    const json2 = extrairJsonLoudnorm(p2.stderr, 2);
    console.log(`Loudnorm: ${json2.normalization_type} (limit=${limitVal}, in_i=${json1.input_i}, in_tp=${json1.input_tp}, out_i=${json2.output_i}, out_tp=${json2.output_tp})`);
    if (json2.normalization_type !== 'linear') throw new Error(`Loudnorm nao linear (${json2.normalization_type})`);

    return fs.readFileSync(saidaMp3);
  } finally {
    fs.rmSync(dirTmp, { recursive: true, force: true });
  }
}

async function gerarTakeFishAudio(texto, cfg, speed) {
  const corpo = {
    text: texto,
    format: 'wav',
    sample_rate: 44100,
    normalize: true,
    latency: 'normal',
    reference_id: cfg.voiceId,
    prosody: { speed, volume: 0 },
  };
  const init = {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.apiKey}`,
      'Content-Type': 'application/json',
      model: MODELO_PADRAO,
    },
    body: JSON.stringify(corpo),
  };
  let ultimoStatus = 0;
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const resp = await fetch(FISH_TTS_URL, init);
    if (resp.ok) {
      const buf = Buffer.from(await resp.arrayBuffer());
      if (buf.length === 0) throw new Error('Fish Audio retornou audio vazio');
      if (buf.toString('ascii', 0, 4) !== 'RIFF') throw new Error(`Fish Audio nao retornou WAV (${buf.toString('utf8', 0, 120).trim()})`);
      return buf;
    }
    ultimoStatus = resp.status;
    const detalhe = (await resp.text().catch(() => '')).slice(0, 300).trim();
    if (resp.status !== 429 && resp.status < 500) throw new Error(`Fish Audio HTTP ${resp.status}: ${detalhe || 'sem detalhe'}`);
    const espera = Math.min(2000 * 2 ** tentativa, 60000);
    console.log(`AVISO Fish Audio HTTP ${resp.status}, nova tentativa em ${espera / 1000}s`);
    await new Promise((r) => setTimeout(r, espera));
  }
  throw new Error(`Fish Audio falhou apos 3 tentativas (ultimo HTTP ${ultimoStatus})`);
}

async function main() {
  const args = {};
  for (const arg of process.argv.slice(2)) {
    if (!arg.startsWith('--')) continue;
    const i = arg.indexOf('=');
    if (i > 2) args[arg.slice(2, i)] = arg.slice(i + 1);
    else args[arg.slice(2)] = true;
  }

  const apiKey = (process.env.FISH_AUDIO_API_KEY || '').trim();
  if (!apiKey) throw new Error('FISH_AUDIO_API_KEY ausente no ambiente');
  const voiceId = (process.env.FISH_AUDIO_VOICE_ID || VOICE_ID_PADRAO).trim();
  const speedParsed = Number.parseFloat(args.speed);
  const speed = Number.isFinite(speedParsed) && speedParsed > 0 ? speedParsed : SPEED_PADRAO;

  if (!fs.existsSync(TXT_PATH)) throw new Error(`locucao_v3.txt nao encontrado em ${TXT_PATH}`);
  const texto = fs.readFileSync(TXT_PATH, 'utf8').replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!texto) throw new Error('Texto vazio');
  console.log(`Texto: ${texto.split(/\s+/).length} palavras`);

  if (fs.existsSync(SAIDA)) {
    if (!args.forcar) throw new Error(`locucao_v3.mp3 ja existe; use --forcar`);
    const carimbo = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const backup = path.join(PASTA, `locucao_v3_anterior_${carimbo}.mp3`);
    fs.copyFileSync(SAIDA, backup);
    console.log(`Backup: ${backup}`);
  }

  const wav = await gerarTakeFishAudio(texto, { apiKey, voiceId }, speed);
  const mp3 = aplicarCorteSilenciosLocucao(wav);
  fs.writeFileSync(SAIDA, mp3);
  const dur = duracaoViaFfprobe(SAIDA);
  console.log(`Salvo: ${SAIDA} (${dur !== null ? dur.toFixed(3) + 's' : 'duracao indisponivel'})`);
  console.log(`locucao.mp3 antigo intacto: ${fs.existsSync(path.join(PASTA, 'locucao.mp3'))}`);
}

main().catch((e) => {
  console.error('Erro: ' + e.message);
  process.exit(1);
});
