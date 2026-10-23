#!/usr/bin/env python3
"""Une game/src/index.html, game/src/vendor/*.js y game/src/js/*.js en un solo HTML jugable.

Salida: dist/kikinjuega.html (funciona sin internet, abriéndolo en cualquier
navegador del móvil o del PC).
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "game" / "src"
OUT = ROOT / "dist" / "kikinjuega.html"


def read_scripts(folder: pathlib.Path) -> list:
    parts = []
    for js in sorted(folder.glob("*.js")):
        code = js.read_text(encoding="utf-8")
        if "</script" in code.lower():
            raise SystemExit(f"{js.name} contiene '</script', no se puede incrustar")
        parts.append((js.name, code))
    return parts


def main() -> int:
    template = (SRC / "index.html").read_text(encoding="utf-8")
    marker = "<!-- @SCRIPTS -->"
    if marker not in template:
        print(f"Falta el marcador {marker} en index.html", file=sys.stderr)
        return 1
    blocks = []
    # Librerías externas (three.js, licencia MIT) van en su propio <script>.
    for name, code in read_scripts(SRC / "vendor"):
        blocks.append(f"<script>/* {name} */\n{code}\n</script>")
    game = "\n".join(f"// ---- {name} ----\n{code}" for name, code in read_scripts(SRC / "js"))
    blocks.append("<script>\n'use strict';\n" + game + "\n</script>")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(template.replace(marker, "\n".join(blocks)), encoding="utf-8")
    print(f"OK -> {OUT.relative_to(ROOT)} ({OUT.stat().st_size // 1024} KB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
