from PIL import Image, ImageDraw, ImageFilter, ImageFont
import sys
RAW = sys.argv[1]; OUT = sys.argv[2]
S = 2; W, H = 1080*S, 1350*S
F = "C:/Windows/Fonts/"
def font(n, s): return ImageFont.truetype(F+n, s*S)
OURO = (214,168,92); BRANCO=(250,246,238)
# fundo: gradiente marrom escuro + brilho quente
bg = Image.new("RGB", (W, H)); d = ImageDraw.Draw(bg)
for y in range(H):
    t = y/H; c = tuple(int(a+(b-a)*t) for a,b in zip((44,28,18),(18,11,7)))
    d.line([(0,y),(W,y)], fill=c)
glow = Image.new("L",(W,H),0); ImageDraw.Draw(glow).ellipse([W*0.12,H*0.30,W*0.88,H*0.86], fill=150)
glow = glow.filter(ImageFilter.GaussianBlur(160*S))
bg = Image.composite(Image.new("RGB",(W,H),(150,92,40)), bg, glow)
img = bg.convert("RGBA"); d = ImageDraw.Draw(img)

def centro(txt, y, f, cor):
    w = d.textlength(txt, font=f); d.text(((W-w)/2, y), txt, font=f, fill=cor)

# marca
ic = Image.open(RAW+"/../icone-512.png").convert("RGBA").resize((64*S,64*S), Image.LANCZOS)
m = Image.new("L", ic.size, 0); ImageDraw.Draw(m).rounded_rectangle([0,0,*ic.size], 16*S, fill=255)
fm = font("segoeuib.ttf", 34); tw = d.textlength("App do Marceneiro", font=fm)
x0 = (W - (64*S + 18*S + tw))/2
img.paste(ic, (int(x0), 56*S), m); d.text((x0+82*S, 64*S), "App do Marceneiro", font=fm, fill=OURO)
centro("2.000 projetos de móveis", 150*S, font("georgiab.ttf", 64), BRANCO)
centro("na palma da sua mão", 228*S, font("georgiab.ttf", 64), OURO)
centro("Projeto, lista de corte, orçamento e plano de corte", 322*S, font("segoeui.ttf", 30), (225,212,192))

# celulares
def celular(tela, larg):
    sc = Image.open(tela).convert("RGBA")
    pw = larg; sw = pw - 26*S; sh = int(sw*sc.height/sc.width); ph = sh + 26*S
    tel = Image.new("RGBA",(pw,ph),(0,0,0,0)); td = ImageDraw.Draw(tel)
    td.rounded_rectangle([0,0,pw-1,ph-1], 58*S, fill=(16,16,18,255), outline=(90,80,70,255), width=3*S)
    sc = sc.resize((sw,sh), Image.LANCZOS)
    mk = Image.new("L",(sw,sh),0); ImageDraw.Draw(mk).rounded_rectangle([0,0,sw,sh], 46*S, fill=255)
    tel.paste(sc,(13*S,13*S),mk)
    pass
    return tel
def sombra(el, raio=40, op=170):
    a = el.split()[3].point(lambda v: op if v else 0)
    sh = Image.new("RGBA", el.size, (0,0,0,0)); sh.putalpha(a)
    pad = raio*3*S; big = Image.new("RGBA",(el.width+2*pad, el.height+2*pad),(0,0,0,0))
    big.paste(sh,(pad,pad)); return big.filter(ImageFilter.GaussianBlur(raio*S)), pad

for tela, larg, ang, cx, cy in [(RAW+"/09-plano-de-corte.png", 300*S, -9, 300*S, 735*S),
                                (RAW+"/07-orcamento-pdf.png", 300*S, 9, 780*S, 735*S),
                                (RAW+"/01-inicio.png", 360*S, 0, 540*S, 705*S)]:
    t = celular(tela, larg).rotate(ang, expand=True, resample=Image.BICUBIC)
    s, pad = sombra(t)
    img.alpha_composite(s, (int(cx - t.width/2 - pad + 10*S), int(cy - t.height/2 - pad + 24*S)))
    img.alpha_composite(t, (int(cx - t.width/2), int(cy - t.height/2)))

# faixa inferior escura para o selo
d = ImageDraw.Draw(img)
fade = Image.new("L",(W,H),0); fd = ImageDraw.Draw(fade)
for y in range(int(H*0.74), H):
    fd.line([(0,y),(W,y)], fill=int(255*min(1,(y-H*0.74)/(H*0.06))))
img = Image.composite(Image.new("RGBA",(W,H),(18,11,7,255)), img, fade); d = ImageDraw.Draw(img)
centro("Baixe grátis", 1085*S, font("georgiab.ttf", 54), BRANCO)

# selo Google Play
bw, bh = 470*S, 128*S; bx, by = (W-bw)//2, 1170*S
d.rounded_rectangle([bx,by,bx+bw,by+bh], 22*S, fill=(0,0,0), outline=(166,166,166), width=3*S)
lx, ly, ls = bx+30*S, by+24*S, 80*S
def p(x,y): return (lx+x*ls*0.9, ly+y*ls)
A,B,C,M,T,U = p(0,0),p(0,1),p(1,.5),p(.46,.5),p(.68,.33),p(.68,.67)
d.polygon([A,M,B], fill=(0,163,255)); d.polygon([A,T,M], fill=(0,220,120))
d.polygon([T,C,U,M], fill=(255,196,0)); d.polygon([M,U,B], fill=(255,60,70))
tx = bx+135*S
d.text((tx, by+18*S), "DISPONÍVEL NO", font=font("segoeui.ttf", 24), fill=(255,255,255))
d.text((tx, by+46*S), "Google Play", font=font("segoeuib.ttf", 46), fill=(255,255,255))
img.convert("RGB").resize((1080,1350), Image.LANCZOS).save(OUT, quality=92)
