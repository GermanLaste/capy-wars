"""Proceso local persistente. Un texto UTF-8 por línea, un WAV por respuesta."""
import base64
import io
import json
import os
from pathlib import Path
import sys
import wave
from piper import PiperVoice, SynthesisConfig
from piper.phonemize_espeak import ESPEAK_DATA_DIR

root = Path(__file__).resolve().parents[1]
os.chdir(root)
model = "es_MX-ald-medium.onnx" if "--segunda" in sys.argv else "es_ES-davefx-medium.onnx"
voice = PiperVoice.load(str(root / "data/voz" / model), espeak_data_dir=os.path.relpath(ESPEAK_DATA_DIR, root))
for raw in sys.stdin.buffer:
    try:
        text = json.loads(raw)["text"]
        if not isinstance(text, str) or not 0 < len(text) <= 180:
            raise ValueError("Longitud inválida")
        buffer = io.BytesIO()
        with wave.open(buffer, "wb") as out:
            voice.synthesize_wav(text, out, syn_config=SynthesisConfig(length_scale=0.95, noise_scale=0.55, noise_w_scale=0.65))
        print(base64.b64encode(buffer.getvalue()).decode("ascii"), flush=True)
    except Exception:
        print("ERROR", flush=True)
