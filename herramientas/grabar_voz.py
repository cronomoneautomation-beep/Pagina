"""Graba las frases de la página con la voz Piper de Cronom.

Uso, en el PC donde está Cronom:
    python herramientas/grabar_voz.py "C:\\ruta\\a\\la\\carpeta\\de\\cronom"

Usa piper.exe y la voz .onnx de la carpeta «piper» que está junto a cronom.py. Deja los audios en voz/
y actualiza voz/grabada.js. Si hay ffmpeg instalado los guarda en mp3, que pesan mucho menos.
Vuelve a ejecutarlo cada vez que cambies voz/frases.js.
"""
import json
import shutil
import subprocess
import sys
from pathlib import Path

VOZ = Path(__file__).resolve().parent.parent / "voz"


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    piper = Path(sys.argv[1]) / "piper"
    exe = next((p for p in (piper / "piper.exe", piper / "piper" / "piper.exe", piper / "piper") if p.is_file()), None)
    voces = sorted(p for p in piper.rglob("*.onnx") if Path(f"{p}.json").is_file())
    if not exe or not voces:
        sys.exit(f"No encuentro piper o su voz .onnx en {piper}")
    # Si tienes varias voces, prefiere la que usa Cronom
    voz = next((v for v in voces if "ald" in v.name), voces[0])
    print(f"Voz: {voz.name}")

    texto = (VOZ / "frases.js").read_text(encoding="utf-8")
    frases = json.loads(texto[texto.index("{"):texto.rindex("}") + 1])
    ffmpeg = shutil.which("ffmpeg")
    lista = {}
    for clave, frase in frases.items():
        wav = VOZ / f"{clave}.wav"
        subprocess.run([str(exe), "--model", str(voz), "--output_file", str(wav), "--sentence_silence", "0.3"],
                       input=frase.encode("utf-8"), capture_output=True, check=True)
        if ffmpeg:
            subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-i", str(wav), "-b:a", "64k", str(wav.with_suffix(".mp3"))],
                           check=True)
            wav.unlink()
        lista[clave] = f"voz/{clave}.{'mp3' if ffmpeg else 'wav'}"
        print("  ", lista[clave])
    (VOZ / "grabada.js").write_text("// Lo escribe herramientas/grabar_voz.py\nconst CRONOM_VOZ = "
                                    + json.dumps(lista, indent=2) + ";\n", encoding="utf-8")
    print("Listo. Recarga la página.")


if __name__ == "__main__":
    main()
