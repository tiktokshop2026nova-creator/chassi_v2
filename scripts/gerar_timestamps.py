"""Gera folha de tempo por palavra da locucao usando faster-whisper.

Saida: public/assets/<produto>/locucao_palavras.csv (indice,palavra,inicio,fim)
Uso: python scripts/gerar_timestamps.py <produto>
Requer PYTHONPATH apontando para o diretorio com faster_whisper instalado.
"""
import csv
import json
import os
import subprocess
import sys

from faster_whisper import WhisperModel

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def duracao(caminho):
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", caminho], text=True)
    return float(out.strip())


def main():
    produto = sys.argv[1] if len(sys.argv) > 1 else "aviao_drone_v2"
    pasta = os.path.join(RAIZ, "public", "assets", produto)
    mp3 = os.path.join(pasta, "locucao.mp3")
    if not os.path.exists(mp3):
        raise SystemExit(f"locucao.mp3 nao encontrado: {mp3}")

    modelo = WhisperModel("small", device="cpu", compute_type="int8")
    segmentos, info = modelo.transcribe(
        mp3, language="pt", beam_size=5, word_timestamps=True, vad_filter=False)

    palavras = []
    for seg in segmentos:
        for w in seg.words or []:
            palavra = w.word.strip()
            if not palavra:
                continue
            palavras.append((palavra, round(float(w.start), 3), round(float(w.end), 3)))

    csv_path = os.path.join(pasta, "locucao_palavras.csv")
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        escritor = csv.writer(f)
        escritor.writerow(["indice", "palavra", "inicio", "fim"])
        for i, (palavra, ini, fim) in enumerate(palavras, start=1):
            escritor.writerow([i, palavra, f"{ini:.3f}", f"{fim:.3f}"])

    total = duracao(mp3)
    resumo = {
        "audio": mp3,
        "duracaoSeg": round(total, 3),
        "duracaoFrames30fps": round(total * 30, 3),
        "palavras": len(palavras),
        "csv": csv_path,
    }
    with open(os.path.join(pasta, "locucao_palavras.resumo.json"), "w", encoding="utf-8") as f:
        json.dump(resumo, f, ensure_ascii=False, indent=2)
    print(json.dumps(resumo, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
