import json, sys, subprocess
from pathlib import Path
from urllib.parse import quote
A = Path(__file__).resolve().parent
d = {"t": "Expositor 2 x 1600 x 2700 x 600", "g": [
 {"m": "MDF 18 mm", "p": [
  ["Lateral", 4, 2100, 295, 1], ["Prateleira", 14, 1564, 295, 1], ["Div. nicho", 16, 313, 295, 1],
  ["Piso", 2, 1600, 600, 1], ["Tampo", 2, 1600, 295, 1], ["Div. caixa", 9, 600, 564, 1], ["Frente", 2, 1600, 150, 1]]},
 {"m": "Fundo 6 mm", "p": [["Fundo de cima", 2, 2100, 1600, 1], ["Fundo de baixo", 2, 1600, 600, 1]]}]}
# conferencia de medidas
assert 18+564+18 == 600 and 300+252+170+4*313+7*18 == 2100 and 1564+36 == 1600
h = "#d=" + quote(json.dumps(d, ensure_ascii=False, separators=(",", ":")))
(A/"link.txt").write_text("https://loja.appmarceneiro.online/plano-de-corte/" + h, encoding="utf-8")
tmp = Path(sys.argv[1]); pag = A.parents[1]/"public/plano-de-corte/index.html"
for i, n in ((0, "mdf18"), (1, "fundo6")):
    dd = {"t": d["t"], "g": [d["g"][i]]}
    subprocess.run([r"C:\Program Files\Google\Chrome\Application\chrome.exe", "--headless=new", f"--user-data-dir={tmp/'pdf'}", "--no-pdf-header-footer", "--virtual-time-budget=8000",
      f"--print-to-pdf={A/('plano_'+n+'.pdf')}", pag.as_uri()+"#d="+quote(json.dumps(dd, ensure_ascii=False))], capture_output=True, timeout=120)
print(len(h))
