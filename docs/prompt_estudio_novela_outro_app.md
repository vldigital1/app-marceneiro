# PROMPT — Montar um "Estúdio de Novela" + estratégia de novelinhas para divulgar meu aplicativo

> Cole tudo abaixo no outro chat. Troque o que está entre [COLCHETES].

---

Você vai me ajudar a crescer o meu aplicativo **[NOME DO APP]** com **novelinhas animadas curtas** (Reels/TikTok/Shorts), do mesmo jeito que já faço com outro app meu (App do Marceneiro, série "A Oficina do Tião"). Eu não sou programador: fale comigo em português simples, frases curtas, sem mostrar código a não ser que eu peça.

**Sobre o meu app:** [o que ele faz, para quem é, preço, onde baixar (link da Play/App Store/site), 3 a 5 funções principais que podem aparecer em histórias].
**Público:** [profissão/perfil do cliente, dores do dia a dia, como ele fala].

O trabalho tem 3 partes: (1) a estratégia de conteúdo, (2) o painel "Estúdio de Novela" para eu organizar e aprovar tudo, (3) a linha de produção (imagens → vídeos → montagem → capa → agendamento).

---

## 1. ESTRATÉGIA DE CONTEÚDO (o que funciona)

Modelo copiado de perfis de novelinha que viralizam (referência que analisei: perfis de "drama" com 50 mil+ views e centenas de comentários por parte):

- **A primeira frase já é a briga/acusação.** Nada de apresentação. O vídeo abre no meio do conflito, com um selo "PARTE N" no 1º quadro.
- **Injustiça em que o público toma partido:** o trabalhador humilde é humilhado, roubado ou traído; existe um **vilão** claro.
- **Segredos** que a vítima não sabe ("ninguém pode saber", "teu tio não desconfia de nada").
- **~60–70 s por parte, ~6 cenas**, diálogo sem parar (2,2 a 2,6 palavras por segundo). Cada cena de 8 a 12 s, 20 a 30 palavras. Duração da cena ≈ palavras ÷ 2,6 + 1,5 s.
- **Termina num gancho/revelação sem resolver.** Card final "CONTINUA… Parte N+1: [título]".
- **Temporadas de 7 a 14 partes**, elenco fixo e pequeno (4–5 personagens). Muitos personagens ou começo confuso = vídeo fraco.
- **O app NÃO aparece na história** na maioria das partes (senão "parece anúncio desde o início" e o público some). Ele aparece só como **virada em algumas partes** (ex.: a cada 3–4 partes e no clímax da temporada): o personagem jovem usa o app e resolve/descobre algo. Mostre uma função real do app, nunca invente função.
- **Chamada para o app só na LEGENDA**, nunca falada nem escrita no vídeo.
- **Legenda padrão:** "Parte N: [resumo do que aconteceu, com o gancho]… [pergunta moral para comentarem]? 👇" + "Parte N de "[Título]"." + "Baixa o [app] pelo link da bio." + 5–7 hashtags. Partes 2 e 3 costumam performar melhor que a 1.
- **Ritmo de postagem:** seg/qua/sex às 21h, Facebook + Instagram juntos.
- **Capa personalizada em todo Reel**, com a frase-gancho da parte e o rosto do personagem, texto dentro do recorte 3:4 do grid.

**Regras éticas fixas:** é ficção com personagens animados — nunca apresentar como caso real, depoimento ou cliente real. Nada de notificação falsa, prints falsos ou "comenta X" escrito no vídeo de anúncio.

**Formato de roteiro (arquivo .txt que o painel importa):**
```
#NOVELA id-da-novela
@PARTE 1 | Título da parte
@CENARIO descrição do cenário EM INGLÊS (local, objetos, luz) — sem pessoas
@APP nao            (ou sim, quando o app aparece nessa parte)
@CARD CONTINUA… Parte 2: Título
@LEGENDA texto da legenda|pergunta final
Personagem | fala exata | o que aparece na cena (pose, emoção, ação; GANCHO na 1ª e GANCHO FINAL na última)
Personagem | fala | ...
```

---

## 2. O PAINEL "ESTÚDIO DE NOVELA" (construir igual)

Um site local simples (Python, sem framework) que abre em `http://localhost:8830`. Já existe uma versão pronta no meu computador que você pode **copiar e adaptar** em vez de começar do zero:
`C:\Users\novoo\OneDrive\Área de Trabalho\Projeto marcenaria\reelmaker_anuncios\serie_tiao\estudio\`
(arquivos principais: `servidor.py`, `index.html`, `montar.py`, `adicionar.py`, `importar_txt.py`, `enfileirar_videos.py`, `cenarios.py`, `plano_flow.py`, `registrar_flow.py`, `flow_imagens.js`, `worker_gpu.py`, `gpu_s2v.py`, pasta `maquina/`). Copie para a pasta do novo projeto, não altere a original. Troque nomes de personagens, estilo e textos fixos do app antigo.

### Dados (um JSON por novela)
`novelas/<id>/novela.json`:
```json
{
 "id": "...", "titulo": "...", "selo": "NOME DA SÉRIE · TEMPORADA",
 "estilo": "Stylized 3D animated feature-film character, vertical 9:16, drama novela",
 "aviso": "Ficção com personagens animados. Nunca apresentar como caso real ou depoimento.",
 "elenco": [{"id":"ze","nome":"Zé","descricao":"...","roupa":"...","voz":"...","imagens":{"mestre":"elenco/master_ze.jpg"},"voz_amostra":"...","aprovado":true}],
 "episodios": [{
   "n":1, "temporada":1, "titulo":"...", "cenario":"(inglês)", "funcionalidade":"Sem app / função X",
   "card_final":"CONTINUA… Parte 2: ...", "legenda":"...", "gancho_capa":"...", "destaque":[],
   "roteiro_aprovado":false,
   "cenas":[{"id":"01","quem":"Zé","fala":"...","aparecer":"...","duracao":10,
     "imagens":[{"arq":"...","status":"pendente|aprovado|reprovado","origem":"...","criado":"..."}],
     "videos":[{"arq":"...","status":"pendente|aprovado|reprovado|substituido","transcricao":"...t.json","ouvido":"o que a IA de transcrição ouviu"}],
     "pedidos":["id"], "recados":[{"texto":"...","em":"..."}]}]
 }]
}
```
Caminhos de mídia relativos à pasta raiz da série. Fila de pedidos em `estudio/pedidos.json` (`id, criado, status: na_fila|gerando|pronto|erro, novela, ep, cena, tipo: imagem|video|voz|recado, texto, duracao, ref, fala, quem, aparecer`).

### Tela
- **Topo:** seletor de novela (mostra "N p/ aprovar"), botão "✨ Criar novela" (pode copiar o elenco de outra), indicador da máquina alugada (clicar cola o endereço; mostra GPU e VRAM livre ou "desligada"), botão "▶ Prévia da edição".
- **Abas:** 👥 Elenco · Ep 1 … Ep N · "+ Ep" · 📋 Pedidos.
- **Elenco:** cartão por personagem com descrição, roupa, voz, imagens (mestre, rosto, corpo, costas, perfil — clicar envia/amplia), amostra de voz, "✓ Aprovar e travar" / "Destravar". Personagem travado = mesmo rosto e voz em todos os episódios.
- **Episódio:** título, cenário, função do app, legenda, card final, botão "✓ Aprovar roteiro". Cada cena num cartão: quem fala, fala, o que aparece, duração (editáveis, "Salvar fala e cena"); imagens e vídeos com histórico de versões, cada um com "✓ Aprovar" / "✕ Reprovar"; botões "🖼️ Gerar imagem nova", "🎬 Gerar vídeo novo", "🔊 Gerar prévia de voz" (podem levar texto + foto de referência), "Mandar para o Claude" (recado). Aviso "Vídeo novo chegou" quando entra versão pendente. "+ Cena".
- **Pedidos:** lista da fila com status e "Marcar pronto".
- Só **um vídeo aprovado por cena** (aprovar outro marca o anterior como "substituido") — é ele que entra na montagem.

### Servidor (pontos que já deram problema — faça assim)
- Rotas GET: `/`, `/arq/<caminho>` (serve mídia **com suporte a Range**, senão o vídeo não avança no navegador; bloquear caminho fora da pasta), `/api/novelas`, `/api/novela/<id>`, `/api/pedidos`, `/api/maquina`.
- Rotas POST: `/api/criar_novela`, `/api/maquina`, `/api/pedido_status/<id>`, `/api/novela/<id>/{cena|pedido|elenco|personagem|nova_cena|novo_ep|previa}`.
- **Trava entre processos** (no Windows `msvcrt.locking` num arquivo `.trava`) em toda leitura+gravação: painel, worker e scripts mexem no mesmo JSON; sem trava eles apagam o que o outro gravou.
- Gravação atômica (grava `.tmp` e faz `os.replace`, repetindo algumas vezes porque o OneDrive às vezes segura o arquivo).
- Uploads em base64 vão para `novelas/<id>/uploads/`.
- "Prévia da edição" roda `montar.py` em segundo plano e guarda o status no episódio.
- Ao começar cada sessão de trabalho, **ler `pedidos.json` procurando recados** que eu deixei no painel.

---

## 3. LINHA DE PRODUÇÃO

1. **Roteiro** → escrever a temporada no formato .txt acima → `importar_txt.py` cria/atualiza a novela no painel → eu aprovo os roteiros no painel.
2. **Elenco** → imagem mestre de cada personagem (estilo 3D animado, sem citar estúdio real) + voz. Eu aprovo e trava.
3. **Imagens das cenas: no Google Flow (Nano Banana), que é GRÁTIS.** Nunca gastar GPU paga com imagem.
   - `plano_flow.py` gera um prompt por cena: estilo + cenário do episódio (sem pessoas) + plano médio do peito pra cima, rosto grande e centralizado, boca fechada + pose/emoção + "ONLY ONE PERSON in the image". Remover do prompt palavras de anotação como "GANCHO" (viram texto na roupa) e cuidado com descrições genéricas que contaminam outro personagem (ex.: "bigode").
   - No Flow, cada personagem é um "Elemento" com a imagem mestre; automação por JS na página (`flow_imagens.js`): incluir elemento, escrever o prompt, clique REAL no botão "Iniciar geração" (clique sintético não envia), baixar com nome forçado `<novela>__epNN_cXX.jpg`.
   - `registrar_flow.py` move de Downloads e registra como imagem "pendente". Eu aprovo no painel.
   - Se der "talvez viole nossas políticas", suavizar a pose e tentar de novo.
4. **Vídeos falados: GPU alugada (RunPod)** — só com o meu OK, porque custa dinheiro.
   - ComfyUI + **Wan 2.2 S2V** (imagem + áudio da fala → personagem falando com boca sincronizada), voz clonada por personagem (Chatterbox multilingual), script `maquina/preparar.sh` instala tudo no pod.
   - Acesso por **túnel SSH** (porta local → ComfyUI e servidor de voz dentro do pod); nunca usar nem pedir a senha do ComfyUI.
   - `enfileirar_videos.py` põe na fila um pedido para cada cena com imagem aprovada e sem vídeo; `worker_gpu.py` consome a fila (uma thread por máquina em `maquinas.json`) e `adicionar.py` coloca o vídeo como versão "pendente" (copia, tira miniatura, transcreve).
   - Cenas de 8–12 s geradas em blocos de 77 quadros; modo "médio" (8 passos) é o padrão.
   - **A GPU nunca fica parada:** enquanto eu aprovo, você já escreve e enfileira os próximos episódios. **Quando a fila acabar, avise para eu desligar o pod** (sem volume de rede, desligar apaga os modelos — ao religar, rodar `preparar.sh` de novo).
   - Pagamento/saldo da RunPod quem coloca sou eu.
5. **Montagem** → `montar.py <novela> <ep> [--rascunho]`: junta os vídeos aprovados (ou, no rascunho, a última versão não reprovada), corta o silêncio de cada cena pela transcrição, 1080×1920 30 fps, legenda queimada em maiúsculas (3 palavras por vez, palavras de destaque em amarelo), selo da série, card final "CONTINUA…" com o último quadro desfocado, volume normalizado. Depois uma cópia leve (<10 MB, ~1250 kbps) para subir pelo navegador.
6. **Capa** → script que pega um quadro da 1ª cena + frase-gancho + "PARTE N", texto dentro do recorte 3:4.
7. **Agendamento** → Meta Business Suite (Facebook + Instagram juntos), seg/qua/sex 21h. A Meta só deixa programar até **29 dias** à frente: para datas mais longe, criar tarefa agendada local que programa no dia certo.

---

## 4. REGRAS DE TRABALHO COMIGO

- Antes de gastar dinheiro (GPU, créditos de vídeo, anúncios) → pedir meu OK.
- Nunca digitar senhas, chaves ou dados de pagamento; nunca resolver CAPTCHA; nunca apagar nada no Flow.
- Personagem e voz travados não mudam sem eu pedir.
- Nunca publicar/agendar sem eu ter aprovado o episódio.
- Sempre entregar: onde está o arquivo, duração, o que foi feito, e o próximo passo.

**Comece assim:** (1) me faça no máximo 3 perguntas sobre o app e o público que faltarem; (2) proponha 3 ideias de temporada (título, vilão, segredo, em que partes o app aparece); (3) depois que eu escolher, copie e adapte o painel, crie o elenco e escreva a temporada no formato .txt.
