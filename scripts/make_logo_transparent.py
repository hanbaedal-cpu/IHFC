from collections import deque
from pathlib import Path

from PIL import Image

src = Path(
    r"C:\Users\hanba\.cursor\projects\c-HomePage-IHFC\assets\image-2b1523d1-507b-45e0-8e69-699acdf883bb.png"
)
dst = Path(r"c:\HomePage\IHFC\public\images\header-logo.png")

img = Image.open(src).convert("RGBA")
w, h = img.size
px = img.load()


def is_bg(r: int, g: int, b: int, a: int) -> bool:
    if a < 10:
        return True
    mx = max(r, g, b)
    mn = min(r, g, b)
    # near-white / light page background
    if mx >= 225 and (mx - mn) <= 30:
        return True
    # gray screenshot chrome around the logo box
    if mn >= 185 and (mx - mn) <= 18:
        return True
    return False


visited = [[False] * w for _ in range(h)]
q: deque[tuple[int, int]] = deque()

for x in range(w):
    for y in (0, h - 1):
        r, g, b, a = px[x, y]
        if is_bg(r, g, b, a):
            q.append((x, y))
            visited[y][x] = True

for y in range(h):
    for x in (0, w - 1):
        if visited[y][x]:
            continue
        r, g, b, a = px[x, y]
        if is_bg(r, g, b, a):
            q.append((x, y))
            visited[y][x] = True

while q:
    x, y = q.popleft()
    r, g, b, a = px[x, y]
    if is_bg(r, g, b, a):
        px[x, y] = (255, 255, 255, 0)
    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
        if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
            nr, ng, nb, na = px[nx, ny]
            if is_bg(nr, ng, nb, na):
                visited[ny][nx] = True
                q.append((nx, ny))

# clear light fringe next to already transparent pixels
for _ in range(2):
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            mx = max(r, g, b)
            mn = min(r, g, b)
            if mx < 200 or (mx - mn) > 35:
                continue
            near_clear = False
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0:
                    near_clear = True
                    break
            if near_clear:
                px[x, y] = (255, 255, 255, 0)

bbox = img.getbbox()
if bbox:
    # pad 2px then re-apply transparency at edges if needed
    left, top, right, bottom = bbox
    left = max(0, left - 2)
    top = max(0, top - 2)
    right = min(w, right + 2)
    bottom = min(h, bottom + 2)
    img = img.crop((left, top, right, bottom))

img.save(dst, "PNG")
w2, h2 = img.size
px2 = img.load()
print(
    "saved",
    dst,
    img.size,
    "corners",
    px2[0, 0],
    px2[w2 - 1, 0],
    px2[0, h2 - 1],
    px2[w2 - 1, h2 - 1],
)
