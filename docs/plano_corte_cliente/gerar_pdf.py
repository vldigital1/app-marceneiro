"""Plano de corte completo em PDF: parede da porta ripada + painel de TV ripado com LED."""
import os
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor, white, black

os.chdir(os.path.dirname(os.path.abspath(__file__)))
pdfmetrics.registerFont(TTFont('A', 'C:/Windows/Fonts/arial.ttf'))
pdfmetrics.registerFont(TTFont('AB', 'C:/Windows/Fonts/arialbd.ttf'))
LOGO = '../../reelmaker_anuncios/logo.png'
W, H = A4
M = 42
OURO, ESC, CINZA, LINHA = HexColor('#c8862e'), HexColor('#2a1c10'), HexColor('#6b6258'), HexColor('#e6dccd')
COR = {'ripa': HexColor('#c48c56'), 'base': HexColor('#e9cda0'), 'porta': HexColor('#9cc0e6'), 'aux': HexColor('#cfcfd8')}

CL, CW, REF, K = 2750, 1840, 10, 4

# ---------- peças ----------
LISTA = [  # (peça, material, comprimento, largura, qtd, fita, obs)
    ('Ripa da parede', 'MDF 18 mm', 2720, 30, 41, '2 lados compridos', 'Parede da porta'),
    ('Ripa da porta', 'MDF 18 mm', 2712, 30, 18, '2 lados compridos', 'Cortar de 2720 e acertar'),
    ('Ripa do painel TV', 'MDF 18 mm', 2650, 30, 37, '2 lados compridos', 'Painel TV'),
    ('Fundo do painel TV', 'MDF 15 mm', 2650, 1680, 1, '4 lados', 'Painel TV'),
    ('Fundo da porta (folha)', 'MDF 15 mm', 2712, 832, 1, '4 lados', 'Folga de 4 mm por lado'),
    ('Fundo da parede A', 'MDF 15 mm', 2720, 970, 1, '-', 'Parede da porta'),
    ('Fundo da parede B', 'MDF 15 mm', 2720, 940, 1, '-', 'Parede da porta'),
    ('Faixa superior (bandeira)', 'MDF 15 mm', 1375, 80, 2, '1 lado comprido', 'Acima da porta, até o teto'),
    ('Sarrafo vertical', 'MDF 15 mm', 2650, 60, 2, '-', 'Afastamento do painel TV'),
    ('Sarrafo horizontal', 'MDF 15 mm', 1556, 60, 3, '-', 'Afastamento do painel TV'),
]

def tiras(y0, n, comp, larg, tipo):
    out, y = [], y0
    for _ in range(n): out.append((REF, y, comp, larg, tipo)); y += larg + K
    return out, y

CHAPAS = []
p, _ = tiras(REF, 53, 2720, 30, 'ripa')
CHAPAS.append(('Chapa 1', 'MDF 18 mm · padrão madeira', p, [((REF, REF), (2720, 53 * 34), '53 ripas 2720 × 30 (41 da parede + 12 da porta)')]))
p1, y = tiras(REF, 6, 2720, 30, 'ripa'); p2, y2 = tiras(y, 37, 2650, 30, 'ripa')
CHAPAS.append(('Chapa 2', 'MDF 18 mm · padrão madeira', p1 + p2,
               [((REF, REF), (2720, 6 * 34), '6 ripas 2720 × 30 (porta)'), ((REF, y), (2650, 37 * 34), '37 ripas 2650 × 30 (painel TV)')]))
CHAPAS.append(('Chapa 3', 'MDF 15 mm · padrão madeira', [(REF, REF, 2650, 1680, 'base'), (REF, REF + 1684, 2650, 60, 'aux'), (REF, REF + 1748, 2650, 60, 'aux')],
               [((REF, REF), (2650, 1680), 'Fundo do painel TV  2650 × 1680'), ((REF, REF + 1684), (2650, 124), '2 sarrafos 2650 × 60')]))
CHAPAS.append(('Chapa 4', 'MDF 15 mm · padrão madeira', [(REF, REF, 2712, 832, 'porta'), (REF, REF + 836, 2720, 970, 'base')],
               [((REF, REF), (2712, 832), 'Fundo da porta  2712 × 832'), ((REF, REF + 836), (2720, 970), 'Fundo da parede A  2720 × 970')]))
y = REF + 944
CHAPAS.append(('Chapa 5', 'MDF 15 mm · padrão madeira',
               [(REF, REF, 2720, 940, 'base'), (REF, y, 1375, 80, 'base'), (REF, y + 84, 1375, 80, 'base')] + [(REF, y + 168 + i * 64, 1556, 60, 'aux') for i in range(3)],
               [((REF, REF), (2720, 940), 'Fundo da parede B  2720 × 940'), ((REF, y), (1375, 164), '2 faixas superiores 1375 × 80'), ((REF, y + 168), (1556, 188), '3 sarrafos 1556 × 60')]))

# ---------- página ----------
c = canvas.Canvas('Plano_de_corte_painel_e_porta_ripada.pdf', pagesize=A4)
c.setTitle('Plano de corte — Parede da porta + Painel TV ripado')
pag = [0]
def topo(titulo):
    pag[0] += 1
    c.setFillColor(ESC); c.rect(0, H - 70, W, 70, fill=1, stroke=0)
    if os.path.exists(LOGO): c.drawImage(LOGO, M, H - 58, 46, 46, mask='auto')
    c.setFillColor(white); c.setFont('AB', 17); c.drawString(M + 58, H - 33, titulo)
    c.setFont('A', 10); c.setFillColor(HexColor('#e9cda0')); c.drawString(M + 58, H - 50, 'Parede da porta ripada + Painel de TV ripado com LED')
    c.setFillColor(CINZA); c.setFont('A', 8.5)
    c.drawString(M, 22, 'Plano de corte gerado no App do Marceneiro')
    c.drawRightString(W - M, 22, f'Página {pag[0]}')
    c.setStrokeColor(LINHA); c.line(M, 34, W - M, 34)

def secao(y, t):
    c.setFillColor(OURO); c.rect(M, y - 2, 4, 15, fill=1, stroke=0)
    c.setFillColor(ESC); c.setFont('AB', 13); c.drawString(M + 12, y, t); return y - 22

def linhas(y, itens, fs=10.5, gap=16, x=M + 12):
    for it in itens:
        if isinstance(it, tuple): c.setFont('AB', fs); c.setFillColor(ESC); c.drawString(x, y, it[0]); c.setFont('A', fs); c.setFillColor(CINZA); c.drawString(x + c.stringWidth(it[0], 'AB', fs) + 6, y, it[1])
        else: c.setFont('A', fs); c.setFillColor(ESC); c.drawString(x, y, it)
        y -= gap
    return y

def tabela(y, cab, rows, larg, fs=9.5, alt=19):
    x0 = M
    c.setFillColor(ESC); c.rect(x0, y - 6, sum(larg), alt, fill=1, stroke=0)
    c.setFillColor(white); c.setFont('AB', fs); x = x0
    for h, w in zip(cab, larg): c.drawString(x + 6, y, h); x += w
    y -= alt
    for i, r in enumerate(rows):
        if i % 2 == 0: c.setFillColor(HexColor('#f6efe4')); c.rect(x0, y - 6, sum(larg), alt, fill=1, stroke=0)
        x = x0; c.setFillColor(ESC)
        for j, (v, w) in enumerate(zip(r, larg)):
            c.setFont('AB' if j == 0 else 'A', fs); c.drawString(x + 6, y, str(v)); x += w
        y -= alt
    return y - 6

# ---------- página 1: resumo ----------
topo('Plano de Corte')
y = H - 105
y = secao(y, 'Medidas do ambiente')
y = linhas(y, [('Parede da porta:', '2.750 mm de largura × 2.800 mm de altura (até o teto)'),
               ('Porta:', '840 mm de largura × 2.720 mm de altura (embutida e ripada)'),
               ('Painel da TV:', '1.680 mm de largura × 2.650 mm de altura, ripado com LED')])
y -= 8; y = secao(y, 'Como vai ser montado')
y = linhas(y, [('Ripas:', 'MDF 18 mm, 30 mm de frente, vão de ±16 mm entre ripas'),
               ('Fundo:', 'MDF 15 mm no mesmo padrão das ripas (o fundo aparece nos vãos)'),
               ('Parede da porta:', '59 ripas (41 na parede + 18 na porta), alinhadas'),
               ('', 'A fresta da porta cai dentro de um vão, e a porta "some" no ripado.'),
               ('Acima da porta:', 'faixa lisa de 80 mm até o teto (porta não vai até o teto)'),
               ('Painel da TV:', '37 ripas, afastado da parede por sarrafos, LED no contorno'),
               ('', 'atrás do painel (luz indireta iluminando a parede em volta)')])
y -= 8; y = secao(y, 'Materiais')
y = tabela(y, ['Material', 'Quantidade', 'Uso'], [
    ['MDF 18 mm padrão madeira (2750 × 1840)', '2 chapas', 'Ripas'],
    ['MDF 15 mm mesmo padrão (2750 × 1840)', '3 chapas', 'Fundos, faixa e sarrafos'],
    ['Fita de borda do mesmo padrão', '± 570 m', 'Laterais das ripas e bordas'],
    ['Fita LED 3000K (luz quente) + fonte', '± 10 m', 'Contorno do painel TV'],
    ['Dobradiça invisível ou pivô + fecho de toque', '1 kit', 'Porta ripada'],
], [250, 90, 171])
y -= 4; y = secao(y, 'Dados de corte')
y = linhas(y, [('Chapa:', '2.750 × 1.840 mm'), ('Espessura da serra:', '4 mm'), ('Refilo:', '10 mm em cada borda'),
               ('Total:', '5 chapas (2 de 18 mm + 3 de 15 mm)')])
# caixa de confirmação
y -= 10
c.setFillColor(HexColor('#fff4e0')); c.setStrokeColor(OURO); c.roundRect(M, y - 92, W - 2 * M, 100, 8, fill=1, stroke=1)
c.setFillColor(ESC); c.setFont('AB', 11.5); c.drawString(M + 14, y - 12, 'Confirmar antes do corte')
linhas(y - 32, ['1. A parede da porta tem 2,75 m de largura × 2,80 m de altura?',
                 '2. A porta fica no canto da parede ou no meio? (muda a divisão dos fundos A e B)',
                 '3. O LED do painel vai no contorno, atrás, ou em uma fresta entre as ripas?'], fs=10, gap=17, x=M + 14)
c.showPage()

# ---------- página 2: lista de corte ----------
topo('Lista de Corte')
y = H - 105
y = secao(y, 'Peças (medidas em mm)')
rows = [[p, m, f'{a} × {b}', q, f, o] for p, m, a, b, q, f, o in LISTA]
y = tabela(y, ['Peça', 'Material', 'Comp. × Larg.', 'Qtd', 'Fita de borda', 'Observação'], rows, [128, 66, 82, 30, 92, 113], fs=8.8)
tot = sum(q for *_, q, f, o in [(r[0], r[1], r[2], r[3], r[4], r[5], r[6]) for r in LISTA])
c.setFont('AB', 10); c.setFillColor(ESC); c.drawString(M + 6, y, f'Total: {sum(r[4] for r in LISTA)} peças')
y -= 30; y = secao(y, 'Fita de borda (estimativa)')
y = linhas(y, [('Ripas:', '96 ripas × 2 laterais ≈ 520 m'), ('Fundos e faixa:', '≈ 20 m'), ('Com 10% de sobra:', '≈ 570 m')])
y -= 8; y = secao(y, 'Observações de montagem')
y = linhas(y, ['• Cortar as ripas no sentido do comprimento da chapa (2.750 mm), para acompanhar o veio.',
               '• Fixar as ripas no fundo com cola + pino, usando um gabarito de 16 mm para manter o vão igual.',
               '• Na porta, deixar 4 mm de folga em cada lado e conferir o peso antes de escolher as dobradiças.',
               '• O painel da TV fica afastado da parede pelos sarrafos (60 mm de largura) para esconder a fita LED.',
               '• Conferir as medidas no local antes de cortar: paredes e pisos podem estar fora de esquadro.'], fs=10, gap=17)
c.showPage()

# ---------- páginas de chapas (2 por página) ----------
esc = 280 / CW
ph = CW * esc
for i in range(0, len(CHAPAS), 2):
    topo('Plano de Corte — Chapas')
    y0 = H - 110
    for tit, mat, pcs, rot in CHAPAS[i:i + 2]:
        c.setFillColor(ESC); c.setFont('AB', 13); c.drawString(M, y0, tit)
        c.setFont('A', 10); c.setFillColor(CINZA); c.drawString(M + c.stringWidth(tit, 'AB', 13) + 10, y0, mat + '  ·  2750 × 1840 mm')
        ox, oy = (W - CL * esc) / 2, y0 - 18 - ph
        c.setFillColor(HexColor('#f4f1ec')); c.setStrokeColor(black); c.setLineWidth(1.2); c.rect(ox, oy, CL * esc, ph, fill=1, stroke=1)
        c.setLineWidth(0.3)
        for (x, yy, a, b, t) in pcs:
            c.setFillColor(COR[t]); c.setStrokeColor(HexColor('#6e4a26'))
            c.rect(ox + x * esc, oy + ph - (yy + b) * esc, a * esc, b * esc, fill=1, stroke=1)
        for (x, yy), (a, b), txt in rot:
            fs = 9.5; tw = c.stringWidth(txt, 'AB', fs) + 14
            cx, cy = ox + (x + a / 2) * esc, oy + ph - (yy + b / 2) * esc
            c.setFillColor(white); c.setStrokeColor(ESC); c.setLineWidth(0.6); c.roundRect(cx - tw / 2, cy - 8, tw, 16, 4, fill=1, stroke=1)
            c.setFillColor(ESC); c.setFont('AB', fs); c.drawCentredString(cx, cy - 3.3, txt)
        # cotas da chapa
        c.setStrokeColor(CINZA); c.setFillColor(CINZA); c.setFont('A', 8.5); c.setLineWidth(0.6)
        c.line(ox, oy - 10, ox + CL * esc, oy - 10); c.drawCentredString(ox + CL * esc / 2, oy - 22, '2.750 mm')
        c.line(ox - 10, oy, ox - 10, oy + ph)
        c.saveState(); c.translate(ox - 14, oy + ph / 2); c.rotate(90); c.drawCentredString(0, 0, '1.840 mm'); c.restoreState()
        y0 = oy - 48
    c.showPage()
c.save(); print('ok', pag[0], 'páginas')
