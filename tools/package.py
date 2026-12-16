import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "out"
PLUGIN_FOLDER = "AMV"


def stale_build():
    """True when a source file changed after dist/index.js was built (a ZIP must never carry an old build)."""
    bundle = ROOT / "dist" / "index.js"
    if not bundle.exists():
        return True
    built = bundle.stat().st_mtime
    sources = [*(ROOT / "src").rglob("*.ts*"), ROOT / "package.json", ROOT / "rollup.config.js"]
    return any(path.stat().st_mtime > built for path in sources)


def build_package():
    if stale_build():
        raise SystemExit("dist/index.js is older than the sources: run `pnpm run build` first.")
    version = json.loads((ROOT / "package.json").read_text())["version"]
    files = ["plugin.json", "package.json", "main.py", "LICENSE", "README.md", "dist/index.js"]
    modules = sorted(path.name for path in (ROOT / "backend").glob("*.py"))
    entries = [(name, name) for name in files]
    # Decky adds only py_modules to sys.path before importing main.py.
    entries.extend((f"backend/{name}", f"py_modules/backend/{name}") for name in modules)
    OUTPUT.mkdir(exist_ok=True)
    archive_path = OUTPUT / f"{PLUGIN_FOLDER}-v{version}.zip"
    with NamedTemporaryFile(dir=OUTPUT, suffix=".tmp", delete=False) as temp:
        temporary_path = Path(temp.name)
    try:
        with ZipFile(temporary_path, "w", compression=ZIP_DEFLATED) as archive:
            for source, destination in entries:
                archive.write(ROOT / source, f"{PLUGIN_FOLDER}/{destination}")
        temporary_path.replace(archive_path)
    finally:
        temporary_path.unlink(missing_ok=True)
    print(f"Package created: {archive_path}")
    return archive_path


if __name__ == "__main__":
    build_package()
