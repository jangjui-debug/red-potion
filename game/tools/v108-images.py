"""WebKit raw RGB to PNG, using only the Python standard library."""
import json
import pathlib
import struct
import sys
import zlib


def write_png(path, width, height, pixels):
    def chunk(name, data):
        return struct.pack(">I", len(data)) + name + data + struct.pack(">I", zlib.crc32(name + data))
    stride = width * 3
    if len(pixels) != height * stride:
        raise ValueError("RGB 크기")
    scanlines = b"".join(b"\0" + pixels[i:i+stride] for i in range(0, len(pixels), stride))
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(scanlines, 6)) + chunk(b"IEND", b""))


def index_captures():
    base = pathlib.Path("검사화면")
    rooms = []
    for phase in ("전", "후"):
        paths = sorted((base / ("v108_" + phase) / "측정").glob("*.json"))
        rooms.append({p.stem for p in paths})
    if not rooms[0] or rooms[0] != rooms[1]:
        raise ValueError("전후 지형 목록 불일치")
    places = sorted({name.rsplit("_", 1)[0] for name in rooms[0]})
    first = base / "v108_전" / "측정" / (places[0] + "_high.json")
    cases = json.loads(first.read_text())["cases"]
    files = [pathlib.Path(p) for p in ("js/sprites.js", "js/art_px.js", "js/art_tile.js",
                                      "js/maze_paint.js", "art/px/field_tiles.png")]
    for folder in ("art/tiles", "art/px/tiles", "art/px/maze", "art/px/dungeon"):
        files.extend(sorted(pathlib.Path(folder).rglob("*.png")))
    files.extend(sorted(pathlib.Path("art/px/props").glob("boss_sigil_*.png")))
    terrain = {str(path): zlib.crc32(path.read_bytes()) for path in files}
    record = dict(places=places, cases=cases, terrain=terrain)
    (base / "v108_검사목록.json").write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    if sys.argv[1:] == ["index"]:
        index_captures()
    else:
        target = pathlib.Path(sys.argv[1])
        raw = target.with_suffix(".rgb")
        write_png(target, int(sys.argv[2]), int(sys.argv[3]), raw.read_bytes())
        raw.unlink()
