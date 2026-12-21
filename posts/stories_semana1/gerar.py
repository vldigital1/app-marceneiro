"""Gera os stories da semana (1080x1920). Uso: python -X utf8 gerar.py"""
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import os
AQUI = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(AQUI, "..", "..", "docs", "play", "raw")
ICONE = os.path.join(AQUI, "..", "..", "docs", "play", "icone-512.png")
S = 2; W, H = 1080*S, 1920*S
F = "C:/Windows/Fonts/"
OURO = (214,168,92); BRANCO = (250,246,238); SUAVE = (225,212,192)
def font(n, s): return ImageFont.truetype(F+n, int(s*S))

DIAS = [
 ("1_qui", "09-plano-de-corte", "Quanto de chapa\nvocê joga no lixo\npor mês?", "Cada sobra de MDF\né dinheiro saindo do bolso.",
  "Plano de corte\nautomático", ["Peças encaixadas na chapa", "Mostra o aproveitamento", "Chapa de 2750 × 1830 mm"]),
 ("2_sex", "07-orcamento-pdf", "Mandou o orçamento\ne o cliente\nsumiu?", "Orçamento feio no papel\nnão passa confiança.",
  "Orçamento com\na sua logo", ["PDF ou imagem em 1 minuto", "6 modelos profissionais", "Envia direto no WhatsApp"]),
 ("3_sab", "03-projeto", "335 projetos\nde móveis prontos\nno celular", "Guarda-roupa, cozinha, rack,\nsapateira, cama e muito mais.",
  "Cada móvel em 3D\nantes de cortar", ["Vista explodida e técnica", "Medidas de cada peça", "Gire e amplie o projeto"]),
 ("4_dom", "04-lista-de-corte", "Ainda faz a lista\nde corte no\ncaderno?", "Um número errado\ne a chapa vai pro lixo.",
  "Lista de corte\npeça por peça", ["Medidas em milímetros", "Quantidade de cada peça", "Pronta para a oficina"]),
 ("5_seg", "05-sob-medida", "O cliente quer\noutra medida.\nE agora?", "Refazer tudo na mão\nleva a tarde inteira.",
  "Monte sob medida\npara o seu cliente", ["Mude largura e altura", "Portas, cores e prateleiras", "Confere se tudo cabe na chapa"]),
 ("6_ter", "11-retornos", "Quantos clientes\nvocê esqueceu\nde responder?", "Orçamento sem retorno\né serviço que fica pra outro.",
  "O app avisa\nquem cobrar", ["Lista de quem não respondeu", "Mensagem pronta no WhatsApp", "Pós-venda e pedido de indicação"]),
 ("7_qua", "01-inicio", "Tudo da sua\nmarcenaria num\napp só", "Projetos, orçamento, plano\nde corte e preço do MDF.",
  "App do\nMarceneiro", ["335 projetos de móveis", "Orçamento, lista e plano de corte", "Vitrine, aulas e garantia"]),
]

def fundo():
    bg = Image.new("RGB", (W, H)); d = ImageDraw.Draw(bg)
    for y in range(H):
        t = y/H; d.line([(0,y),(W,y)], fill=tuple(int(a+(b-a)*t) for a,b in zip((46,29,18),(16,10,6))))
    g = Image.new("L",(W,H),0); ImageDraw.Draw(g).ellipse([W*0.05,H*0.35,W*0.95,H*0.85], fill=140)
    g = g.filter(ImageFilter.GaussianBlur(170*S))
    return Image.composite(Image.new("RGB",(W,H),(150,92,40)), bg, g).convert("RGBA")

def celular(tela, larg):
    sc = Image.open(os.path.join(RAW, tela+".png")).convert("RGBA")
    pw = larg; sw = pw-26*S; sh = int(sw*sc.height/sc.width); ph = sh+26*S
    tel = Image.new("RGBA",(pw,ph),(0,0,0,0)); td = ImageDraw.Draw(tel)
    td.rounded_rectangle([0,0,pw-1,ph-1], 58*S, fill=(16,16,18,255), outline=(95,84,72,255), width=3*S)
    sc = sc.resize((sw,sh), Image.LANCZOS)
    mk = Image.new("L",(sw,sh),0); ImageDraw.Draw(mk).rounded_rectangle([0,0,sw,sh], 46*S, fill=255)
    tel.paste(sc,(13*S,13*S),mk); return tel

def colar(img, el, cx, cy, ang=0):
    el = el.rotate(ang, expand=True, resample=Image.BICUBIC) if ang else el
    a = el.split()[3].point(lambda v: 170 if v else 0)
    sh = Image.new("RGBA", el.size, (0,0,0,0)); sh.putalpha(a)
    p = 120*S; big = Image.new("RGBA",(el.width+2*p, el.height+2*p),(0,0,0,0)); big.paste(sh,(p,p))
    big = big.filter(ImageFilter.GaussianBlur(40*S))
    img.alpha_composite(big, (int(cx-el.width/2-p+10*S), int(cy-el.height/2-p+26*S)))
    img.alpha_composite(el, (int(cx-el.width/2), int(cy-el.height/2)))

def texto_c(d, txt, y, f, cor, esp=1.12):
    for ln in txt.split("\n"):
        w = d.textlength(ln, font=f); d.text(((W-w)/2, y), ln, font=f, fill=cor)
        y += f.size*esp
    return y

def marca(img, d, y=250):
    ic = Image.open(ICONE).convert("RGBA").resize((58*S,58*S), Image.LANCZOS)
    m = Image.new("L", ic.size, 0); ImageDraw.Draw(m).rounded_rectangle([0,0,*ic.size], 14*S, fill=255)
    f = font("segoeuib.ttf", 32); tw = d.textlength("App do Marceneiro", font=f)
    x0 = (W-(58*S+16*S+tw))/2; img.paste(ic,(int(x0), y*S), m); d.text((x0+74*S, (y+7)*S), "App do Marceneiro", font=f, fill=OURO)

def selo_play(d, cx, y, esc=1.0):
    bw, bh = int(400*S*esc), int(110*S*esc); bx = int(cx-bw/2); by = int(y)
    d.rounded_rectangle([bx,by,bx+bw,by+bh], int(20*S*esc), fill=(0,0,0), outline=(166,166,166), width=3*S)
    lx, ly, ls = bx+26*S*esc, by+20*S*esc, 70*S*esc
    p = lambda x,yy: (lx+x*ls*0.9, ly+yy*ls)
    A,B,C,M,T,U = p(0,0),p(0,1),p(1,.5),p(.46,.5),p(.68,.33),p(.68,.67)
    d.polygon([A,M,B], fill=(0,163,255)); d.polygon([A,T,M], fill=(0,220,120))
    d.polygon([T,C,U,M], fill=(255,196,0)); d.polygon([M,U,B], fill=(255,60,70))
    tx = bx+116*S*esc
    d.text((tx, by+15*S*esc), "DISPONÍVEL NO", font=font("segoeui.ttf", 21*esc), fill=(255,255,255))
    d.text((tx, by+38*S*esc), "Google Play", font=font("segoeuib.ttf", 40*esc), fill=(255,255,255))

def story_a(dia, tela, pergunta, apoio):
    img = fundo(); d = ImageDraw.Draw(img)
    marca(img, d)
    y = texto_c(d, pergunta, 380*S, font("georgiab.ttf", 92), BRANCO)
    texto_c(d, apoio, y+30*S, font("segoeui.ttf", 40), SUAVE, 1.25)
    colar(img, celular(tela, 380*S), W/2, 1215*S, -6)
    # escurece a base para o texto de rodapé
    d = ImageDraw.Draw(img)
    fade = Image.new("L",(W,H),0); fd = ImageDraw.Draw(fade)
    for yy in range(int(1460*S), H): fd.line([(0,yy),(W,yy)], fill=int(245*min(1,(yy-1460*S)/(110*S))))
    img = Image.composite(Image.new("RGBA",(W,H),(16,10,6,255)), img, fade); d = ImageDraw.Draw(img)
    texto_c(d, "Passa para o lado  ›", 1590*S, font("segoeuib.ttf", 40), OURO)
    return img

def story_b(dia, tela, titulo, itens):
    img = fundo(); d = ImageDraw.Draw(img)
    marca(img, d)
    y = texto_c(d, titulo, 360*S, font("georgiab.ttf", 84), OURO)
    colar(img, celular(tela, 340*S), 310*S, 930*S, 0)
    d = ImageDraw.Draw(img)
    fi = font("segoeuib.ttf", 36); yy = 720*S
    for it in itens:
        d.ellipse([590*S, yy+6*S, 634*S, yy+50*S], fill=(46,160,90))
        d.line([(601*S,yy+29*S),(609*S,yy+38*S),(624*S,yy+18*S)], fill=(255,255,255), width=6*S)
        linhas, atual = [], ""
        for w in it.split():
            t = (atual+" "+w).strip()
            if d.textlength(t, font=fi) > 380*S: linhas.append(atual); atual = w
            else: atual = t
        linhas.append(atual)
        for ln in linhas:
            d.text((652*S, yy), ln, font=fi, fill=BRANCO); yy += 46*S
        yy += 40*S
    texto_c(d, "Baixe grátis", 1290*S, font("georgiab.ttf", 64), BRANCO)
    selo_play(d, W/2, 1385*S, 0.8)
    texto_c(d, "↓  toque no link  ↓", 1490*S, font("segoeuib.ttf", 36), OURO)
    return img

for dia, tela, perg, apoio, tit, itens in DIAS:
    for nome, im in (("a", story_a(dia, tela, perg, apoio)), ("b", story_b(dia, tela, tit, itens))):
        im.convert("RGB").resize((1080,1920), Image.LANCZOS).save(os.path.join(AQUI, f"story_{dia}_{nome}.jpg"), quality=92)
print("ok")
