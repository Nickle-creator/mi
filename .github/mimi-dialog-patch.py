#!/usr/bin/env python3
"""Restore the two files from the last full version, then move Jerry's speech
bubble beside him. Runs once from .github/workflows/mimi-dialog-patch.yml and
then removes itself."""
import subprocess
from pathlib import Path

ROOT = Path.cwd()


def last_full(path):
    revs = subprocess.check_output(
        ["git", "log", "--format=%H", "--", path], text=True
    ).split()
    for rev in revs:
        data = subprocess.check_output(["git", "show", f"{rev}:{path}"])
        if len(data) > 10000:
            return data.decode()
    raise SystemExit(f"no full version found for {path}")


NEW_DIALOGUE = '''  function positionDialogue() {
    if (!dialogue || dialogue.hidden) return;
    /* Keep the bubble beside Jerry, on whichever side has room, so it never
       drifts to a far screen edge while he is somewhere else. */
    const box = root.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const w = dialogue.offsetWidth || 190, h = dialogue.offsetHeight || 70;
    const gap = 16, edge = 12;
    const safeTop = (document.querySelector('.mast')?.getBoundingClientRect().bottom || 0) + 8;
    const anchorX = box.left + box.width * 0.5;
    const anchorY = box.top + box.height * 0.27;
    const roomRight = vw - box.right;
    const roomLeft = box.left;
    const roomBelow = vh - box.bottom;
    const roomAbove = box.top - safeTop;
    let left, top, side;

    const fitsRight = roomRight >= w + gap + edge;
    const fitsLeft = roomLeft >= w + gap + edge;
    if (fitsRight || fitsLeft) {
      if (fitsRight && (!fitsLeft || roomRight >= roomLeft)) {
        left = box.right + gap; side = 'right';
      } else {
        left = box.left - gap - w; side = 'left';
      }
      top = clamp(anchorY - h * 0.5, safeTop, vh - h - edge);
      dialogue.style.setProperty('--tail-y', `${Math.round(clamp(anchorY - top, 16, h - 16))}px`);
    } else {
      const fitsBelow = roomBelow >= h + gap + edge;
      const fitsAbove = roomAbove >= h + gap + edge;
      if (fitsBelow || fitsAbove) {
        if (fitsBelow && (!fitsAbove || roomBelow >= roomAbove)) {
          top = box.bottom + gap; side = 'bottom';
        } else {
          top = box.top - gap - h; side = 'top';
        }
      } else {
        /* very short screen: use the roomier side and stay close to him */
        left = roomRight >= roomLeft ? box.right + gap : box.left - gap - w;
        side = roomRight >= roomLeft ? 'right' : 'left';
        top = anchorY - h * 0.5;
      }
      left = clamp(anchorX - w * 0.5, edge, vw - w - edge);
      top = clamp(top, safeTop, vh - h - edge);
      dialogue.style.setProperty('--tail-x', `${Math.round(clamp(anchorX - left, 16, w - 16))}px`);
    }

    dialogue.style.left = `${Math.round(left)}px`;
    dialogue.style.right = 'auto';
    dialogue.style.top = `${Math.round(top)}px`;
    dialogue.classList.toggle('is-left', side === 'left');
    dialogue.classList.toggle('is-top', side === 'top');
    dialogue.classList.toggle('is-bottom', side === 'bottom');
  }

'''

js = last_full("ascii-jellyfish.js")
start = js.index("  function positionDialogue() {")
end = js.index("  function hideDialogue() {", start)
js = js[:start] + NEW_DIALOGUE + js[end:]
(ROOT / "ascii-jellyfish.js").write_text(js)

html = last_full("home.html")
old_css = ".jellyfish-dialogue{ position:fixed; right:12px; left:auto !important;"
new_css = ".jellyfish-dialogue{ position:fixed; right:auto; left:auto;"
if old_css not in html:
    raise SystemExit("dialogue CSS not found")
html = html.replace(old_css, new_css, 1)
html = html.replace(
    ".jellyfish-dialogue.is-left::after{ left:-7px; right:auto; border-width:0 0 1px 1px; }",
    ".jellyfish-dialogue.is-left{ transform-origin:100% var(--tail-y,50%); }\n"
    "  .jellyfish-dialogue.is-left::after{ left:auto; right:-7px; border-width:1px 1px 0 0; }\n"
    "  .jellyfish-dialogue.is-top{ transform-origin:var(--tail-x,50%) 100%; }\n"
    "  .jellyfish-dialogue.is-top::after{ top:auto; bottom:-7px; left:calc(var(--tail-x,50%) - 6px); border-width:0 1px 1px 0; }\n"
    "  .jellyfish-dialogue.is-bottom{ transform-origin:var(--tail-x,50%) 0; }\n"
    "  .jellyfish-dialogue.is-bottom::after{ top:-7px; left:calc(var(--tail-x,50%) - 6px); border-width:1px 0 0 1px; }",
    1,
)
html = html.replace("transform-origin:100% var(--tail-y,50%);", "transform-origin:0 var(--tail-y,50%);", 1)
html = html.replace("ascii-jellyfish.js?v=scrapbook-palette-7", "ascii-jellyfish.js?v=scrapbook-palette-8", 1)
(ROOT / "home.html").write_text(html)

for rel in (".github/mimi-dialog-patch.py", ".github/workflows/mimi-dialog-patch.yml"):
    p = ROOT / rel
    if p.exists():
        p.unlink()
print("patched ascii-jellyfish.js and home.html")
