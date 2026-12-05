#!/usr/bin/env python3
"""One-shot patch, run once by .github/workflows/mimi-patch.yml and then removed.

balloons.js - every balloon's thread is short (about half the height of the
balloon), sways gently, and travels with the balloon when the page is scrolled
instead of being left behind.
favicon.svg - a printed paper balloon on the site's own paper, drawn in the same
pixel palette as the balloons and Jerry's dot art.
"""
import base64
from pathlib import Path

ROOT = Path.cwd()

NEW = """  function updateStr(b, dt, t) {                             /* each point lags behind the one above, with its own sway */
    var a = b.str, kx = b.x, ky = b.y + (b.p.sprite.h / 2 + 5);
    /* a short thread, in proportion to the balloon, so it never trails away
       as a long loose line: roughly half the height of the balloon itself */
    var seg = Math.max(3, Math.min(6.5, b.p.sprite.h * 0.07)) * (1 - b.strRetract * 0.85);
    var q;
    if (!b.init) {
      for (q = 0; q < a.length; q++) { a[q].x = kx; a[q].y = ky + q * seg; }
      b.init = true; b.strY = b.y; b.strX = b.x;
    }
    /* scrolling moves the balloon and its thread together: the thread is
       carried with it instead of being left behind to stretch down the screen */
    var moveY = b.y - b.strY;
    if (moveY) { for (q = 0; q < a.length; q++) a[q].y += moveY; b.strY = b.y; }
    b.strX = b.x;
    a[0].x = kx; a[0].y = ky;
    for (var j = 1; j < a.length; j++) {
      var tx = a[j - 1].x + Math.sin(t * (0.8 + j * 0.09) + b.ph + j * 0.7) * seg * 0.22, ty = a[j - 1].y + seg;
      var k = 1 - Math.exp(-dt * (9.5 - j * 0.7));
      a[j].x += (tx - a[j].x) * k; a[j].y += (ty - a[j].y) * k;
    }
  }"""

balloons = ROOT / "balloons.js"
src = balloons.read_text()
start = src.index("  function updateStr(b, dt, t) {")
end = src.index("  function drawStr(b) {")
balloons.write_text(src[:start] + NEW + "\n\n" + src[end:])

(ROOT / "favicon.svg").write_text(base64.b64decode("PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMiAzMiIgc2hhcGUtcmVuZGVyaW5nPSJjcmlzcEVkZ2VzIj48dGl0bGU+QSBwYXBlciBiYWxsb29uPC90aXRsZT48cmVjdCB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHJ4PSI2IiBmaWxsPSIjZWZlNGQyIi8+PHBhdGggZmlsbD0iIzI0MWExOCIgZD0iTTEzIDJoNU0xMSAzaDJNMTggM2gyTTkgNGgyTTIwIDRoMk04IDVoMU0yMiA1aDFNOCA2aDFNMjIgNmgxTTcgN2gxTTIzIDdoMU03IDhoMU0yMyA4aDFNNiA5aDFNMjQgOWgxTTYgMTBoMU0yNCAxMGgxTTYgMTFoMU0yNCAxMWgxTTYgMTJoMU0yNCAxMmgxTTYgMTNoMU0yNCAxM2gxTTYgMTRoMU0yNCAxNGgxTTYgMTVoMU0yNCAxNWgxTTYgMTZoMU0yNCAxNmgxTTcgMTdoMU0yMyAxN2gxTTcgMThoMU0yMyAxOGgxTTggMTloMU0yMiAxOWgxTTggMjBoMU0yMiAyMGgxTTkgMjFoMk0yMCAyMWgyTTExIDIyaDJNMTggMjJoMk0xMyAyM2g1TTE0IDI0aDRNMTMgMjVoMk0xNyAyNWgyTTE0IDI2aDQiLz48cGF0aCBmaWxsPSIjZGViNGI2IiBkPSJNMTMgM2g0TTExIDRoNU05IDVoOE0xMiA2aDRNOCA3aDFNMTAgN2g3TTggOGgxTTEwIDhoNk03IDloMk0xMCA5aDdNNyAxMGg5TTcgMTFoOE03IDEyaDVNMTMgMTJoMU04IDEzaDUiLz48cGF0aCBmaWxsPSIjYmM4MDhhIiBkPSJNMTcgM2gxTTE2IDRoNE0xNyA1aDRNMTYgNmg0TTE3IDdoNE0xNiA4aDRNMTcgOWg0TTE2IDEwaDRNMTUgMTFoNE0yMCAxMWgxTTEyIDEyaDFNMTQgMTJoNE0xOSAxMmgxTTcgMTNoMU0xMyAxM2g2TTcgMTRoMTFNNyAxNWgxME03IDE2aDdNMTUgMTZoMU04IDE3aDVNMTQgMTdoMU05IDE4aDEiLz48cGF0aCBmaWxsPSIjNzYxYTJjIiBkPSJNMjEgNWgxTTIwIDZoMk0yMSA3aDJNMjAgOGgzTTIxIDloM00yMCAxMGg0TTE5IDExaDFNMjEgMTFoM00xOCAxMmgxTTIwIDEyaDRNMTkgMTNoNU0xOCAxNGg2TTE3IDE1aDdNMTQgMTZoMU0xNiAxNmg4TTEzIDE3aDFNMTUgMTdoOE04IDE4aDFNMTAgMThoMTNNOSAxOWgxM005IDIwaDEzTTExIDIxaDlNMTMgMjJoNSIvPjxwYXRoIGZpbGw9IiNmYWYyZTIiIGQ9Ik05IDZoM005IDdoMU05IDhoMU05IDloMSIvPjxwYXRoIGZpbGw9IiM5NjZjMmUiIGQ9Ik0xNSAyNWgyTTE2IDI3aDFNMTYgMjhoMU0xNyAyOWgxTTE3IDMwaDFNMTYgMzFoMSIvPjwvc3ZnPg==").decode())

for rel in (".github/mimi-patch.py", ".github/workflows/mimi-patch.yml"):
    p = ROOT / rel
    if p.exists():
        p.unlink()
print("patched balloons.js and favicon.svg")
