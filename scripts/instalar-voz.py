"""Instala la voz opcional en data/voz sin tocar el Python del usuario."""
import hashlib
import os
from pathlib import Path
import subprocess
import sys
import urllib.request
import venv

root = Path(__file__).resolve().parents[1] / "data" / "voz"
root.mkdir(parents=True, exist_ok=True)
env = root / "venv"
python = env / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
if not python.exists():
    venv.create(env, with_pip=True)
subprocess.run([str(python), "-m", "pip", "install", "piper-tts==1.4.2"], check=True)
def download(revision, locale, name, digests):
    base = f"https://huggingface.co/rhasspy/piper-voices/resolve/{revision}/es/{locale}/{name}/medium/"
    for extension, digest in zip(["onnx", "onnx.json"], digests):
        dest = root / f"{locale}-{name}-medium.{extension}"
        if dest.exists() and hashlib.sha256(dest.read_bytes()).hexdigest() == digest:
            continue
        tmp = dest.with_name(dest.name + ".download")
        urllib.request.urlretrieve(base + dest.name, tmp)
        if hashlib.sha256(tmp.read_bytes()).hexdigest() != digest:
            raise ValueError("Falló la verificación de " + dest.name)
        tmp.replace(dest)

download("375a0fe641dea077c2a47b4e9a056d6da521eed3", "es_ES", "davefx", [
    "6658b03b1a6c316ee4c265a9896abc1393353c2d9e1bca7d66c2c442e222a917",
    "0e0dda87c732f6f38771ff274a6380d9252f327dca77aa2963d5fbdf9ec54842"])
if "--segunda" in sys.argv:
    download("b145f2ac26522d6a2ccde0164b7b0e48b1e3199c", "es_MX", "ald", [
        "019b3803293c93e34a206dd2e53a3889209a514e786fd7144f7b70196c579b63",
        "5a71498158e04afc8099bfd019c7e87c68eb9d042505a2b1a87e5c1ac2b1a61d"])
print("Voz local lista.")
