"""Stories 15 dias (24/12–07/01): foto do Google Flow (fotos/) + texto e tela do app. Uso: python -X utf8 gerar.py"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter
AQUI = os.path.dirname(os.path.abspath(__file__))

import importlib.util
spec = importlib.util.spec_from_file_location("s1", os.path.join(AQUI, "..", "stories_semana1", "gerar.py"))
src = open(spec.origin, encoding="utf-8").read().split("for dia, tela, perg")[0]
g = {"__file__": spec.origin}; exec(src, g)
W, H, S = g["W"], g["H"], g["S"]; font, texto_c, marca, celular, colar, selo_play = (g[k] for k in ("font","texto_c","marca","celular","colar","selo_play"))
OURO, BRANCO, SUAVE = g["OURO"], g["BRANCO"], g["SUAVE"]

DIAS = [
 ("01_qui2412", "01-inicio", "Feliz Natal,\nmarceneiro!", "Que 2027 venha com\na agenda cheia.",
  "Comece 2027\norganizado", ["Projetos e orçamentos", "Lista e plano de corte", "Retornos e garantia"]),
 ("02_sex2512", "04-lista-de-corte", "Errou o corte\nde novo?", "Medida anotada errada\ncusta uma chapa inteira.",
  "Lista de corte\nem milímetros", ["Medidas finais de cada peça", "Quantidade certa", "Pronta para a serra"]),
 ("03_sab2612", "11-retornos", "O cliente\nvisualizou e não\nrespondeu?", "Quem cobra com educação\nfecha mais.",
  "Retornos no\ntempo certo", ["Lista de quem não respondeu", "Mensagem pronta no WhatsApp", "Marque se fechou ou não"]),
 ("04_dom2712", "05-sob-medida", "Parede torta,\nmedida diferente?", "Móvel padrão nunca\nencaixa direito.",
  "Sob medida\nem minutos", ["Largura, altura e profundidade", "Portas e prateleiras", "Confere se cabe na chapa"]),
 ("05_seg2812", "07-orcamento-pdf", "Orçamento ainda\nno papel?", "O cliente compara e escolhe\no que parece mais sério.",
  "Orçamento em PDF\ncom a sua logo", ["Itens, valores e condições", "Prazo e validade", "Envio direto no WhatsApp"]),
 ("06_ter2912", "02-catalogo", "Sem ideia pro\nrack da sala?", "Tenha 335 projetos\npra mostrar ao cliente.",
  "Projetos por\nambiente", ["Sala, quarto, cozinha e mais", "Nível e tempo de produção", "Faixa de preço"]),
 ("07_qua3012", "03-projeto", "O cliente não\nentende o seu\ndesenho?", "Mostra em 3D e ele\nentende na hora.",
  "Projeto 3D\nno celular", ["Gire e amplie o móvel", "Vista explodida", "Medidas de cada peça"]),
 ("08_qui3112", "06-orcamentos", "2027 vai ser o ano\nda sua marcenaria", "Mais organização,\nmais orçamento fechado.",
  "Feche mais\nem 2027", ["Orçamento em 1 minuto", "Acompanhe os aprovados", "Veja quanto já vendeu"]),
 ("09_sex0101", "10-aulas", "Quer aprender\nmais em 2027?", "Um pouco por dia\njá faz diferença.",
  "Aulas do\nmarceneiro", ["Tópicos curtos e diretos", "53 perguntas no curso", "Placar de pontos do dia"]),
 ("10_sab0201", "09-plano-de-corte", "A chapa de MDF\nsubiu de novo?", "Aproveitar cada centímetro\nvirou obrigação.",
  "Plano de corte\nautomático", ["Peças encaixadas na chapa", "Aproveitamento em %", "Chapa de 2750 × 1830 mm"]),
 ("11_dom0301", "08-modelos", "Seu orçamento tem\na cara da sua\nmarcenaria?", "Visual bonito passa\nconfiança ao cliente.",
  "6 modelos de\norçamento", ["Com a cor da sua marca", "Moderno ou premium escuro", "Prévia antes de enviar"]),
 ("12_seg0401", "11-retornos", "Entregou o móvel\ne sumiu?", "Cliente satisfeito indica,\nse você pedir.",
  "Pós-venda sem\nesquecer", ["Pede avaliação no Google", "Pede indicação", "Mensagem pronta"]),
 ("13_ter0501", "04-lista-de-corte", "Vai pra madeireira\nsem a lista?", "Esquecer uma peça\né voltar duas vezes.",
  "Lista de corte\npronta no celular", ["Peça por peça", "Medidas em milímetros", "Quantidade de cada peça"]),
 ("14_qua0601", "05-sob-medida", "Cliente quer cozinha\ndo tamanho exato?", "Monte sob medida\nsem refazer tudo.",
  "Monte sob medida\npara o seu cliente", ["Mude largura e altura", "Portas, cores e prateleiras", "Tudo cabe na chapa"]),
 ("15_qui0701", "01-inicio", "Ainda faz tudo\nde cabeça?", "Projeto, orçamento e corte\nnum lugar só.",
  "App do\nMarceneiro", ["335 projetos de móveis", "Orçamento, lista e plano de corte", "Vitrine, aulas e garantia"]),
]

def foto(n):
    im = Image.open(os.path.join(AQUI, "fotos", f"d{n:02d}.jpg")).convert("RGB")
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
    if not os.path.exists(os.path.join(AQUI, "fotos", f"d{i:02d}.jpg")): print("falta foto", i); continue
    story_a(i, perg, apoio).convert("RGB").resize((1080,1920), Image.LANCZOS).save(os.path.join(AQUI, f"story_{dia}_a.jpg"), quality=92)
    story_b(i, tela, tit, itens).convert("RGB").resize((1080,1920), Image.LANCZOS).save(os.path.join(AQUI, f"story_{dia}_b.jpg"), quality=92)
print("ok")
