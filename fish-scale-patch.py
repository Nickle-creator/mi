# one-off: give the fish a size that reads on the page, then bump the cache buster
import io

path = 'fish-school.js'
src = io.open(path, encoding='utf-8').read()

pairs = [
    ("id: 'minnow', tone: 'teal', accent: 'bone',\n      font: 9,", "id: 'minnow', tone: 'teal', accent: 'bone',\n      font: 12,"),
    ("id: 'sardine', tone: 'slate', accent: 'bone',\n      font: 10.5,", "id: 'sardine', tone: 'slate', accent: 'bone',\n      font: 14,"),
    ("id: 'goldfish', tone: 'amber', accent: 'gold',\n      font: 12.5,", "id: 'goldfish', tone: 'amber', accent: 'gold',\n      font: 16,"),
    ("id: 'koi', tone: 'gold', accent: 'bone',\n      font: 13.5,", "id: 'koi', tone: 'gold', accent: 'bone',\n      font: 17.5,"),
    ("id: 'lanternfish', tone: 'teal', accent: 'jade',\n      font: 10.5,", "id: 'lanternfish', tone: 'teal', accent: 'jade',\n      font: 14,"),
    ("id: 'ribbonfish', tone: 'amber', accent: 'gold',\n      font: 11,", "id: 'ribbonfish', tone: 'amber', accent: 'gold',\n      font: 14.5,"),
    ("id: 'whale', tone: 'slate', accent: 'bone',\n      font: 14,", "id: 'whale', tone: 'slate', accent: 'bone',\n      font: 18,"),
    ("alpha: (0.68 + depth * 0.08)", "alpha: (0.74 + depth * 0.07)"),
    ("  let maxFish = 40;", "  let maxFish = 40;\n  let viewScale = 1;"),
    ("    maxFish = width < 720 ? 18 : 40;", "    maxFish = width < 720 ? 18 : 40;\n    viewScale = clamp(width / 1280, 0.68, 1.15);"),
    ("      const w = m.sp.cols * m.sp.font * size * 0.615;", "      const w = m.sp.cols * m.sp.font * size * viewScale * 0.615;"),
    ("        const w = fish.sp.cols * fish.sp.font * fish.size * 0.615;", "        const w = fish.sp.cols * fish.sp.font * fish.size * viewScale * 0.615;"),
    ("      const cx = fish.x + fish.direction * fish.sp.cols * fish.sp.font * fish.size * 0.3;", "      const cx = fish.x + fish.direction * fish.sp.cols * fish.sp.font * fish.size * viewScale * 0.3;"),
    ("            x: fish.x - fish.direction * fish.sp.cols * fish.sp.font * fish.size * 0.5,", "            x: fish.x - fish.direction * fish.sp.cols * fish.sp.font * fish.size * viewScale * 0.5,"),
    ("            size: fish.size * fish.sp.font * 0.72,", "            size: fish.size * fish.sp.font * viewScale * 0.72,"),
    ("    const fs = sp.font * fish.size;", "    const fs = sp.font * fish.size * viewScale;"),
]

for old, new in pairs:
    if old not in src:
        raise SystemExit('missing: ' + old)
    src = src.replace(old, new, 1)

io.open(path, 'w', encoding='utf-8').write(src)
print('fish-school.js patched')
