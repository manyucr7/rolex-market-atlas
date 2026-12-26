"""Fetch the three pinned archives. Only extract CSVs with known checksums."""
from hashlib import sha256
import json
from pathlib import Path
import subprocess
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
SOURCES = json.loads((DATA / "sources.json").read_text())


def verify_raw():
    for key, spec in SOURCES.items():
        for name, digest in spec["files"].items():
            path = DATA / "raw" / key / name
            if not path.exists() or sha256(path.read_bytes()).hexdigest() != digest:
                raise ValueError(f"Missing or changed source file {path}. Check it before rebuilding.")


def download():
    archives = DATA / "archives"
    archives.mkdir(parents=True, exist_ok=True)
    for key, spec in SOURCES.items():
        archive = archives / f"{key}.zip"
        if not archive.exists():
            tmp = archive.with_suffix(".part")
            subprocess.run(["curl", "-fsSL", "--retry", "2", "--max-time", "90",
                            spec["url"], "-o", str(tmp)], check=True)
            with ZipFile(tmp) as z:
                if z.testzip():
                    raise ValueError(f"Damaged archive for {key}")
            tmp.replace(archive)
        with ZipFile(archive) as z:
            paths = {f.split("/", 1)[-1]: f for f in z.namelist() if f.endswith(".csv")}
            for name, digest in spec["files"].items():
                content = z.read(paths[name])
                if sha256(content).hexdigest() != digest:
                    raise ValueError(f"Source changed for {key}/{name}. Review before upgrading.")
                target = DATA / "raw" / key / name
                target.parent.mkdir(parents=True, exist_ok=True)
                if not target.exists():
                    target.write_bytes(content)
        print(f"{key} · {len(spec['files'])} CSV files")
    verify_raw()
    print("All raw CSVs match the source manifest.")


if __name__ == "__main__":
    download()
