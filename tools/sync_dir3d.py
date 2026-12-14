"""128칸 방향 시트의 동작 목록과 file:// 메타를 갱신한다."""
import json
import struct
from pathlib import Path
from tempfile import NamedTemporaryFile

GAME = Path(__file__).resolve().parents[1] / "game"
LARGE = {"ogre", "gobChief", "bigbear", "ramcrew", "ironShielder", "ironWarlord"}


def sync(game):
    folder = game / "art/px/dir_3d"
    manifest = folder / "units.json"
    old = json.loads(manifest.read_text(encoding="utf-8"))
    sheets = {}
    for path in sorted(folder.glob("*.png")):
        if path.stem.endswith("_x4"):
            continue
        unit, act = path.stem.rsplit("_", 1)
        with path.open("rb") as sheet:
            header = sheet.read(24)
        if header[:16] != b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR":
            raise ValueError(f"PNG 헤더 오류: {path}")
        width, height = struct.unpack(">II", header[16:])
        cell = height // 5
        if not unit or not act or not cell or height % 5 or not width or width % cell:
            raise ValueError(f"5방향 칸 크기 오류: {path}")
        if unit not in sheets:
            prior = old.get(unit, {})
            sheets[unit] = {"ax": cell // 2, "ay": cell * 15 // 16,
                            "scale": .75 if unit in LARGE else .5, **prior, "cell": cell,
                            "acts": {} if isinstance(prior.get("acts"), dict) else []}
        entry = sheets[unit]
        if entry["cell"] != cell:
            raise ValueError(f"동작별 칸 크기 불일치: {path}")
        if isinstance(entry["acts"], dict):
            entry["acts"][act] = old[unit]["acts"].get(act, {})
        else:
            entry["acts"].append(act)
    data = json.dumps(sheets, ensure_ascii=False, indent=2)
    outputs = [(manifest, data + "\n"),
               (game / "js/art_dir3d_file_meta.js", "window.DIR_3D_FILE_META = " + data + ";\n")]
    staged = []
    try:
        for target, content in outputs:
            with NamedTemporaryFile(mode="w", dir=target.parent, delete=False, encoding="utf-8") as tmp:
                staged.append((Path(tmp.name), target))
                tmp.write(content)
            staged[-1][0].chmod(target.stat().st_mode if target.exists() else 0o644)
        for temp, target in staged:
            temp.replace(target)
    finally:
        for temp, _ in staged:
            temp.unlink(missing_ok=True)
    print(f"{len(sheets)}종 · {sum(len(u['acts']) for u in sheets.values())}장 동기화")


if __name__ == "__main__":
    sync(GAME)
