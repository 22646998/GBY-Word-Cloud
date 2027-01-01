"""Build the installable Sketch plugin from the source files in this folder."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import json

ROOT = Path(__file__).resolve().parent
FILES = {
    "icon.png": "Resources/icon.png",
    "panel.html": "Resources/panel.html",
    "main.js": "Sketch/main.js",
    "manifest.json": "Sketch/manifest.json"
}


def build():
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    name = manifest["name"]
    filename = name.replace(" ", "-") + "-" + manifest["version"] + ".zip"
    output = ROOT / "dist" / filename
    output.parent.mkdir(exist_ok=True)
    with ZipFile(output, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for source, target in FILES.items():
            data = (ROOT / source).read_bytes()
            archive.writestr(f"{name}.sketchplugin/Contents/{target}", data)
    version = manifest["version"]
    appcast = {
        "itemName": name,
        "versionID": version,
        "downloadURL": f"{manifest['homepage']}/releases/download/v{version}/{filename}",
        "downloadFileSize": output.stat().st_size,
    }
    output.with_name("appcast.json").write_text(
        json.dumps(appcast, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    print(output)


if __name__ == "__main__":
    build()
