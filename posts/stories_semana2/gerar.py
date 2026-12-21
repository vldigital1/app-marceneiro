"""Stories semana 2 (17–23/12): foto do Google Flow (fotos/) + texto e tela do app. Uso: python -X utf8 gerar.py"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "..", "stories_semana1"))
import importlib.util
spec = importlib.util.spec_from_file_location("s1", os.path.join(AQUI, "..", "stories_semana1", "gerar.py"))
src = open(spec.origin, encoding="utf-8").read().split("for dia, tela, perg")[0]
g = {"__file__": spec.origin}; exec(src, g)
W, H, S = g["W"], g["H"], g["S"]; font, texto_c, marca, celular, colar, selo_play = (g[k] for k in ("font","texto_c","marca","celular","colar","selo_play"))
OURO, BRANCO, SUAVE = g["OURO"], g["BRANCO"], g["SUAVE"]

DIAS = [
 ("1_qui", "10-aulas", "Tá começando\nna marcenaria?", "Aprender na tentativa e erro\ncusta chapa e tempo.",
  "Aulas do\nmarceneiro", ["Tópicos curtos e diretos", "Checagem rápida no fim", "Placar de pontos do dia"]),
 ("2_sex", "08-modelos", "Seu orçamento\npassa confiança?", "O cliente fecha com quem\nparece profissional.",
  "6 modelos de\norçamento", ["Com a cor da sua marcenaria", "Visual moderno ou premium", "PDF ou imagem no WhatsApp"]),
 ("3_sab", "02-catalogo", "O cliente pediu\numa ideia\nde móvel?", "Mostre opções na hora,\nsem improviso.",
  "Catálogo de\nprojetos", ["335 projetos por ambiente", "Nível, material e prazo", "Medidas e faixa de preço"]),
 ("4_dom", "06-orcamentos", "Orçamento perdido\nno meio dos\npapéis?", "Caderno some, papel molha\ne o cliente esquece.",
  "Todos os orçamentos\nnum lugar só", ["Rascunho, enviado e aprovado", "Quanto você já vendeu", "Busca por cliente ou projeto"]),
 ("5_seg", "09-plano-de-corte", "Quanto MDF virou\nsobra esse mês?", "Sobra no chão é lucro\nque não volta.",
  "Plano de corte\nque economiza chapa", ["Peças encaixadas na chapa", "Aproveitamento em %", "Quantas chapas usar"]),
 ("6_ter", "03-projeto", "Montou e a peça\nnão fechou?", "Erro de medida só aparece\nna hora de montar.",
  "Veja o móvel pronto\nantes de cortar", ["Projeto em 3D", "Vista explodida e técnica", "Peças com medidas"]),
 ("7_qua", "01-inicio", "Fim de ano com\na oficina lotada?", "Comece 2027 com tudo\norganizado num app só.",
  "App do\nMarceneiro", ["Projetos e orçamentos", "Lista e plano de corte", "Retornos e garantia"]),
]

def foto(n):
    im = Image.open(os.path.join(AQUI, "fotos", f"semana2_d{n}.jpg")).convert("RGB")
    r = max(W/im.width, H/im.height); im = im.resize((int(im.width*r)+1, int(im.height*r)+1), Image.LANCZOS)
    x, y = (im.width-W)//2, (im.height-H)//2
    return im.crop((x, y, x+W, y+H))

def grad(img, cheio, zero, alfa):
    """escurece: alfa máximo em 'cheio' e some até 'zero' (cheio<zero = escuro em cima)."""
    m = Image.new("L", (1, H), 0); d = ImageDraw.Draw(m)
    for y in range(H):
        if cheio < zero: t = 1 if y <= cheio else 0 if y >= zero else (zero-y)/(zero-cheio)
        else: t = 1 if y >= cheio else 0 if y <= zero else (y-zero)/(cheio-zero)
        d.point((0, y), int(alfa * t * t * (3 - 2*t)))
    m = m.resize((W, H))
    return Image.composite(Image.new("RGBA", (W, H), (14, 9, 5, 255)), img, m)

def sombra_txt(img, desenhar):
    camada = Image.new("RGBA", (W, H), (0,0,0,0)); desenhar(ImageDraw.Draw(camada))
    sh = camada.split()[3].filter(ImageFilter.GaussianBlur(14*S)).point(lambda v: int(v*0.75))
    preto = Image.new("RGBA", (W, H), (0,0,0,0)); preto.putalpha(sh)
    img.alpha_composite(preto); img.alpha_composite(camada)

def story_a(n, pergunta, apoio):
    img = foto(n).convert("RGBA")
    img = grad(img, int(H*0.30), int(H*0.58), 225)   # escuro em cima
    img = grad(img, int(H*0.88), int(H*0.70), 235)   # escuro embaixo
    d = ImageDraw.Draw(img); marca(img, d)
    def t(dd):
        y = texto_c(dd, pergunta, 370*S, font("georgiab.ttf", 92), BRANCO)
        texto_c(dd, apoio, y+28*S, font("segoeuib.ttf", 40), SUAVE, 1.25)
        texto_c(dd, "Passa para o lado  ›", 1600*S, font("segoeuib.ttf", 42), OURO)
    sombra_txt(img, t)
    return img

def story_b(n, tela, titulo, itens):
    bg = foto(n).filter(ImageFilter.GaussianBlur(28*S)).convert("RGBA")
    bg.alpha_composite(Image.new("RGBA", (W, H), (20, 12, 6, 185)))
    img = bg; d = ImageDraw.Draw(img); marca(img, d)
    texto_c(d, titulo, 360*S, font("georgiab.ttf", 80), OURO)
    colar(img, celular(tela, 340*S), 310*S, 930*S, 0); d = ImageDraw.Draw(img)
    fi = font("segoeuib.ttf", 36); yy = 720*S
    for it in itens:
        d.ellipse([590*S, yy+6*S, 634*S, yy+50*S], fill=(46,160,90))
        d.line([(601*S,yy+29*S),(609*S,yy+38*S),(624*S,yy+18*S)], fill=(255,255,255), width=6*S)
        linhas, atual = [], ""
        for w in it.split():
            tt = (atual+" "+w).strip()
            if d.textlength(tt, font=fi) > 380*S: linhas.append(atual); atual = w
            else: atual = tt
        linhas.append(atual)
        for ln in linhas: d.text((652*S, yy), ln, font=fi, fill=BRANCO); yy += 46*S
        yy += 40*S
    texto_c(d, "Baixe grátis", 1290*S, font("georgiab.ttf", 64), BRANCO)
    selo_play(d, W/2, 1385*S, 0.8)
    texto_c(d, "↓  toque no link  ↓", 1490*S, font("segoeuib.ttf", 36), OURO)
    return img

for i, (dia, tela, perg, apoio, tit, itens) in enumerate(DIAS, start=1):
    story_a(i, perg, apoio).convert("RGB").resize((1080,1920), Image.LANCZOS).save(os.path.join(AQUI, f"story_{dia}_a.jpg"), quality=92)
    story_b(i, tela, tit, itens).convert("RGB").resize((1080,1920), Image.LANCZOS).save(os.path.join(AQUI, f"story_{dia}_b.jpg"), quality=92)
print("ok")
