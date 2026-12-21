# 20 stories avulsos (1080x1920): enquete, mito, dica, desafio, app e datas. Uso: python -X utf8 gerar.py <pasta temporaria>
import subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
AQUI = Path(__file__).resolve().parent
RM = AQUI.parents[1] / 'reelmaker_anuncios'
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
h = lambda t: t.replace('[', '<span class="d">').replace(']', '</span>')

def base(tag, corpo, pe=''): return f'<div class="topo"><img class="lg">App do Marceneiro</div><div class="mio"><span class="tag">{tag}</span>{corpo}</div><div class="pe">{pe}</div>'
def enquete(tag, q, ops):
    o = ''.join(f'<div class="op"><b>{l}</b><i>{e}</i>{t}</div>' for l, (e, t) in zip('ABC', ops))
    return base(tag, f'<h1>{h(q)}</h1><div class="ops">{o}</div>', 'Responde aqui com a sua letra')
def mito(q, p): return base('Mito ou verdade?', f'<h1 style="font-size:88px">“{q}”</h1><div class="carimbo">MITO</div><p>{p}</p>', 'Manda para um marceneiro')
def dica(e, q, p): return base('Dica rápida', f'<div class="emo">{e}</div><h1>{h(q)}</h1><p>{p}</p>', 'Tira um print para não esquecer')
def app(e, q, p, foto=None):
    v = f'<div class="fone2"><img data-a="{foto}"></div>' if foto else f'<div class="emo">{e}</div>'
    return base('No app', f'{v}<h1 style="font-size:88px">{h(q)}</h1><p>{p}</p>', 'LINK')
def data(tag, e, q, p): return base(tag, f'<div class="emo">{e}</div><h1>{h(q)}</h1><p>{p}</p>')
chapa = '<div class="chapa">' + '<s></s>' * 9 + '</div>'

S = [
('01_1712_19h', enquete('Escolhe aí', 'Porta de armário: [qual você prefere?]', [('🚪', 'Com puxador'), ('✋', 'Com cava')])),
('02_1812_19h', mito('MDF RU pode molhar', 'Ele resiste melhor à umidade, mas não à água. Vazou, estufa.')),
('03_1912_19h', dica('🔩', 'O parafuso [rachou o MDF?]', 'Faça o furo guia antes, um pouco mais fino que o parafuso, e não coloque muito perto da borda.')),
('04_2012_12h', app('🏷️', 'Quanto custa o MDF [na sua cidade?]', 'Veja preços informados por outros marceneiros e compare antes de comprar.')),
('05_2012_19h', base('Segurança', '<div class="emo">📵</div><h1>' + h('Serra ligada, [celular guardado]') + '</h1><p>A mensagem espera. A sua mão não volta.</p>', 'Manda para quem trabalha com você')),
('06_2112_19h', enquete('Desafio', 'Quantas peças [90 × 60 cm] saem da chapa?', [('🤔', '6 peças'), ('🤔', '8 peças'), ('🤔', '9 peças')]).replace('</div></div><div class="pe">', '</div><p style="font-size:38px">Chapa de 2,75 × 1,83 m. Resposta amanhã!</p></div><div class="pe">')),
('07_2212_19h', base('Resposta do desafio', f'<h1>{h("São [9 peças!]")}</h1>{chapa}<p>3 fileiras de 3, já contando o corte da serra.</p>', 'LINK')),
('08_2312_19h', enquete('Antevéspera de Natal', 'Dia 24 você [está onde?]', [('🪚', 'Na oficina'), ('🎄', 'De folga')])),
('09_2412_19h', data('24 de dezembro', '🎄', 'Feliz Natal, [marceneiro!]', 'Que não falte mesa cheia, família perto e orgulho do que você constrói.')),
('10_2912_19h', mito('Fita de borda é só acabamento', 'Ela também protege o miolo da chapa contra umidade e batida.')),
('11_3012_19h', dica('🗄️', 'A gaveta [está travando?]', 'Confira o esquadro da caixa e veja se as duas corrediças estão na mesma altura e paralelas.')),
('12_3112_19h', data('31 de dezembro', '🎆', 'Feliz [2027!]', 'Que venha um ano de agenda cheia e cliente que paga em dia.')),
('13_0101_19h', app('', 'Ano novo, [oficina organizada]', 'Projeto, orçamento e corte no celular.', '01-inicio')),
('14_0201_19h', enquete('Conta pra gente', 'Quantos móveis você [entregou em 2026?]', [('🔨', 'Até 10'), ('💪', 'De 11 a 30'), ('🏆', 'Mais de 30')])),
('15_0301_12h', mito('Disco gasto é menos perigoso', 'É o contrário: ele força a peça, queima, lasca e aumenta o risco de contragolpe.')),
('16_0301_19h', app('', 'Orçamento pronto [em 1 minuto]', 'Com a sua logo, direto no WhatsApp.', '07-orcamento-pdf')),
('17_0401_19h', dica('🪚', 'O corte está [lascando?]', 'Fita crepe em cima da linha e disco com mais dentes, próprio para MDF.')),
('18_0501_19h', enquete('Sinceridade', 'Quem [escolhe a cor] do móvel?', [('🙋', 'O cliente'), ('👷', 'Eu dou a ideia')])),
('19_0601_19h', app('📜', 'Entregue com [certificado de garantia]', 'Com a sua marca. O cliente confia mais e indica você.')),
('20_0701_19h', app('📸', 'Suas fotos [num link só]', 'Monte a sua vitrine e receba pedido de orçamento no WhatsApp.')),
]
css = '''
.s{display:none;width:1080px;height:1920px;margin:0}.s:target{display:block}.s:after{inset:30px}
h1{line-height:1.2;margin-top:44px;font-size:94px}.d{padding:0 14px}
.topo{position:absolute;top:250px;left:0;right:0;display:flex;gap:20px;justify-content:center;align-items:center;font-family:'Zilla Slab';font-size:42px;color:#ffd98e}.topo img{width:70px;height:70px}
.mio{position:absolute;left:90px;right:90px;top:340px;bottom:470px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}
.lk .mio{bottom:580px}.lk h1{margin-top:30px}.lk .emo{font-size:190px;margin-top:20px}.lk .chapa{margin-top:36px}.lk .mio p{font-size:42px;margin-top:26px}#s06_2112_19h h1{font-size:76px;margin-top:30px}#s06_2112_19h .ops{margin-top:40px;gap:20px}#s06_2112_19h .op{padding:24px 40px}#s06_2112_19h p{margin-top:26px}.mio .tag{flex:none;align-self:center}.mio p{font-size:46px}
.pe{position:absolute;left:0;right:0;bottom:370px;text-align:center;font-size:40px;font-weight:700;color:#ffd98e}
.ops{display:flex;flex-direction:column;gap:28px;width:100%;margin-top:60px}
.op{display:flex;align-items:center;gap:28px;padding:34px 40px;border-radius:34px;background:rgba(24,15,9,.92);border:3px solid rgba(232,178,94,.55);font-size:54px;font-weight:700}
.op b{width:92px;height:92px;border-radius:50%;background:#e8b25e;color:#160e08;display:grid;place-items:center}.op i{font-style:normal;font-size:66px}
.emo{font-size:230px;line-height:1.1;margin-top:40px;filter:drop-shadow(0 0 60px rgba(232,178,94,.5))}
.carimbo{margin-top:60px;padding:14px 60px;border:10px solid #ff5a4e;border-radius:26px;color:#ff5a4e;font-size:120px;font-weight:700;letter-spacing:8px;transform:rotate(-5deg)}
.fone2{margin-top:30px;width:300px;height:420px;overflow:hidden;border-radius:44px;padding:12px;background:#111;box-shadow:0 0 0 4px #e8b25e,0 0 80px rgba(232,178,94,.55);flex:none}.fone2 img{width:100%;border-radius:34px;display:block}
.chapa{margin-top:60px;width:825px;height:549px;background:#6b4a2b;border:4px solid #ffd98e;border-radius:10px;display:grid;grid-template:repeat(3,180px)/repeat(3,270px);gap:1px;padding:1px}.chapa s{background:linear-gradient(135deg,#f0d9ae,#d8b57c)}
'''
cab = (RM / 'posts/_cabeca2.html').read_text(encoding='utf-8').replace('../assets.js', (RM / 'assets.js').as_uri()).replace('</style>', css + '</style>')
js = "<script>document.querySelectorAll('img.lg').forEach(i=>i.src=ASSETS.logo);document.querySelectorAll('img[data-a]').forEach(i=>i.src=ASSETS[i.dataset.a])</script></body></html>"
link = '<span class="cta" style="margin:0;font-size:44px;display:inline-block">Baixe grátis</span><div style="margin-top:24px">↓ toque no link ↓</div>'
(AQUI / 'stories.html').write_text(cab + ''.join(f'<div class="s{' lk' if '>LINK<' in c else ''}" id="s{n}">{c.replace(">LINK<", ">" + link + "<")}</div>' for n, c in S) + js, encoding='utf-8')
def foto(n):
    png = AQUI / f'story_{n}.png'
    subprocess.run([CHROME, '--headless=new', f'--user-data-dir={Path(sys.argv[1]) / ("s_" + n)}', '--hide-scrollbars', '--force-device-scale-factor=1', '--allow-file-access-from-files',
        '--window-size=1080,1920', '--virtual-time-budget=6000', f'--screenshot={png}', (AQUI / 'stories.html').as_uri() + '#s' + n], capture_output=True, timeout=120)
    im = Image.open(png).convert('RGB'); assert im.size == (1080, 1920), im.size
    im.save(png.with_suffix('.jpg'), quality=92); png.unlink()
with ThreadPoolExecutor(4) as ex: list(ex.map(foto, [n for n, _ in S]))
f = Image.new('RGB', (7 * 276, 3 * 486))
for k, (n, _) in enumerate(S): f.paste(Image.open(AQUI / f'story_{n}.jpg').resize((270, 480)), (k % 7 * 276, k // 7 * 486))
f.save(AQUI / 'visao_geral.jpg', quality=90); print(len(S), 'stories')
