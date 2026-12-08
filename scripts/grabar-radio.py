"""Genera las cortinas originales con el mismo motor local de los comentarios."""
import base64
import json
import os
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parents[1]
dest = root / "assets/radio"
voices = json.loads((dest / "guion.json").read_text(encoding="utf-8"))
python = root / "data/voz/venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
for second in (False, True):
    keys = [k for k in voices if (k == "corredor") == second]
    lines = "".join(json.dumps({"text": voices[k]}) + "\n" for k in keys)
    cmd = [str(python), str(root / "scripts/radio.py")] + (["--segunda"] if second else [])
    out = subprocess.run(cmd, input=lines.encode(), stdout=subprocess.PIPE, check=True)
    for key, audio in zip(keys, out.stdout.splitlines(), strict=True):
        wav = base64.b64decode(audio, validate=True)
        if wav[:4] != b"RIFF":
            raise ValueError(key)
        subprocess.run(["ffmpeg","-loglevel","error","-y","-i","pipe:0","-c:a","libmp3lame","-b:a","80k",str(dest / (key + ".mp3"))], input=wav, check=True)
