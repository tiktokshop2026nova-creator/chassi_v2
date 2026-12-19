"""Folha de tempo por palavra do locucao_v3.mp3 usando faster-whisper.

Saida: public/assets/aviao_drone_v2/locucao_v3_palavras.json
Formato: [{"indice": 1, "palavra": "...", "inicio": 0.123, "fim": 0.456}, ...]
Uso: python scripts/gerar_timestamps_v3.py
"""
import json
import os
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PASTA = os.path.join(RAIZ, "public", "assets", "aviao_drone_v2")
MP3 = os.path.join(PASTA, "locucao_v3.mp3")
SAIDA = os.path.join(PASTA, "locucao_v3_palavras.json")


def duracao(caminho):
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", caminho], text=True)
    return float(out.strip())


def carregar_audio(caminho, taxa=16000):
    """Decodifica via ffmpeg para float32 mono (evita o PyAV do faster-whisper)."""
    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-nostdin", "-i", caminho,
         "-f", "f32le", "-ac", "1", "-ar", str(taxa), "-"])
    return np.frombuffer(raw, dtype=np.float32)


def main():
    if not os.path.exists(MP3):
        raise SystemExit(f"locucao_v3.mp3 nao encontrado: {MP3}")

    modelo = WhisperModel("small", device="cpu", compute_type="int8")
    audio = carregar_audio(MP3)
    segmentos, info = modelo.transcribe(
        audio, language="pt", beam_size=5, word_timestamps=True, vad_filter=False)

    palavras = []
    for seg in segmentos:
        for w in seg.words or []:
            palavra = w.word.strip()
            if not palavra:
                continue
            palavras.append({
                "indice": len(palavras) + 1,
                "palavra": palavra,
                "inicio": round(float(w.start), 3),
                "fim": round(float(w.end), 3),
            })

    with open(SAIDA, "w", encoding="utf-8") as f:
        json.dump(palavras, f, ensure_ascii=False, indent=2)

    total = duracao(MP3)
    print(json.dumps({
        "audio": MP3,
        "duracaoSeg": round(total, 3),
        "duracaoFrames30fps": round(total * 30, 3),
        "palavras": len(palavras),
        "json": SAIDA,
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
