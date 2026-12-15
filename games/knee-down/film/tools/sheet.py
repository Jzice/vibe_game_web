# python tools/sheet.py out.png cols img1 img2 ...  → a contact sheet at 1/3 size, nearest-neighbour
import sys
from PIL import Image
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f).convert('RGB') for f in files]
w, h = 640, 360
rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (cols * w + (cols - 1) * 4, rows * h + (rows - 1) * 4), (0, 0, 0))
for k, im in enumerate(ims):
    S.paste(im.resize((w, h), Image.NEAREST), ((k % cols) * (w + 4), (k // cols) * (h + 4)))
S.save(out)
