#!/usr/bin/env python3
"""Une game/src/index.html y game/src/js/*.js en un solo archivo HTML jugable.

Salida: dist/kikinjuega.html (funciona sin internet, abriéndolo en cualquier
navegador del móvil o del PC).
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "game" / "src"
OUT = ROOT / "dist" / "kikinjuega.html"


def main() -> int:
    template = (SRC / "index.html").read_text(encoding="utf-8")
    marker = "<!-- @SCRIPTS -->"
    if marker not in template:
        print(f"Falta el marcador {marker} en index.html", file=sys.stderr)
        return 1
    parts = []
    for js in sorted((SRC / "js").glob("*.js")):
        code = js.read_text(encoding="utf-8")
        if "</script" in code.lower():
            print(f"{js.name} contiene '</script', no se puede incrustar", file=sys.stderr)
            return 1
        parts.append(f"// ---- {js.name} ----\n{code}")
    bundle = "<script>\n'use strict';\n" + "\n".join(parts) + "\n</script>"
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(template.replace(marker, bundle), encoding="utf-8")
    print(f"OK -> {OUT.relative_to(ROOT)} ({OUT.stat().st_size // 1024} KB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
