from PIL import Image, ImageDraw, ImageFont
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
S = 0.24                      # px por mm
CL, CW = 2750, 1840           # chapa
REF, K = 10, 4                # refilo e serra
def f(n): return ImageFont.truetype('arial.ttf', n)
fb = lambda n: ImageFont.truetype('arialbd.ttf', n)
CORES = {'base': (233, 205, 160), 'ripa': (196, 140, 86), 'porta': (150, 190, 230), 'aux': (200, 200, 210)}
# cada chapa: (titulo, [(x, y, comprimento, largura, rotulo, tipo)]) em mm, x ao longo de 2750
def tiras(y0, n, comp, larg, rot, tipo):
    out = []; y = y0
    for i in range(n): out.append((REF, y, comp, larg, rot if i == 0 else '', tipo)); y += larg + K
    return out, y
chapas = []
p, y = tiras(REF, 53, 2720, 30, '53 ripas 2720 × 30 (parede + porta)', 'ripa'); chapas.append(('Chapa 1 — MDF 18 mm (ripas)', p))
p1, y = tiras(REF, 6, 2720, 30, '6 ripas 2720 × 30', 'ripa'); p2, y = tiras(y, 37, 2650, 30, '37 ripas 2650 × 30 (painel TV)', 'ripa')
chapas.append(('Chapa 2 — MDF 18 mm (ripas)', p1 + p2))
chapas.append(('Chapa 3 — MDF 15 mm (fundo painel TV)', [(REF, REF, 2650, 1680, 'Fundo painel TV 2650 × 1680', 'base'),
    (REF, REF + 1680 + K, 2650, 60, 'sarrafo 2650×60', 'aux'), (REF, REF + 1744 + K, 2650, 60, 'sarrafo 2650×60', 'aux')]))
chapas.append(('Chapa 4 — MDF 15 mm (fundo porta + parede A)', [(REF, REF, 2712, 832, 'Fundo da PORTA 2712 × 832', 'porta'),
    (REF, REF + 832 + K, 2720, 970, 'Fundo parede A 2720 × 970', 'base')]))
y = REF + 940 + K
aux = [(REF, REF, 2720, 940, 'Fundo parede B 2720 × 940', 'base'),
       (REF, y, 1375, 80, 'bandeira 1375×80', 'base'), (REF, y + 84, 1375, 80, 'bandeira 1375×80', 'base')]
for i in range(3): aux.append((REF, y + 168 + i * 64, 1556, 60, 'sarrafo 1556×60' if i == 0 else '', 'aux'))
chapas.append(('Chapa 5 — MDF 15 mm (fundo parede B + bandeira)', aux))

PW, PH = int(CL * S), int(CW * S); M = 30
img = Image.new('RGB', (PW + 2 * M, len(chapas) * (PH + 70) + 110), 'white'); d = ImageDraw.Draw(img)
d.text((M, 8), 'Plano de corte — Parede da porta + Painel TV ripado', fill='black', font=fb(17)); d.text((M, 30), 'Chapa 2750 × 1840 · serra 4 mm · refilo 10 mm', fill=(80,80,80), font=f(13))
for ci, (tit, pcs) in enumerate(chapas):
    oy = 70 + ci * (PH + 70)
    d.text((M, oy - 26), tit, fill='black', font=fb(16))
    d.rectangle([M, oy, M + PW, oy + PH], fill=(245, 245, 245), outline='black', width=2)
    for (x, yy, cmp, lg, rot, tp) in pcs:
        a = (M + x * S, oy + yy * S); b = (M + (x + cmp) * S, oy + (yy + lg) * S)
        d.rectangle([a, b], fill=CORES[tp], outline=(90, 60, 30))
        if rot:
            fs = 15 if lg > 300 else 11
            d.text((a[0] + 6, a[1] + (b[1] - a[1]) / 2 - fs / 2 - (0 if lg > 60 else 0)), rot, fill='black', font=fb(fs))
img.save('plano_corte.png'); print('ok', img.size)
