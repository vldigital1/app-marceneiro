# Passo a passo: deixar o projeto pronto no Mac antes da viagem

Faça tudo isso *antes de viajar*, com o PC e o Mac lado a lado.

---

## PARTE 1 — No PC (antes de sair)

*1. Mandar o código atualizado para o GitHub*
Peça ao Claude: "envia as alterações pendentes para o GitHub, sem arquivos de senha".

*2. Separar os arquivos que NÃO vão para o GitHub*
Copie para um pendrive E deixe também no OneDrive:
- `docs/play/pacote/` e `docs/play/pacote_v2/` (chave do app Android: *sem ela não dá para atualizar o app na Play Store*)
- `config-servidor.json`
- `dados-protegidos/`
- `.env.vapid.local`
- `reelmaker_anuncios/` (novelas, legendas, capas e scripts de postagem)

⚠️ Nunca mande esses arquivos por WhatsApp, e-mail ou GitHub.

*3. (Opcional) Vídeos do disco E:*
Só se quiser fazer episódios novos na viagem: `E:\novelas_post` e `E:\PakFlow_downloads`.
Os posts até 5/1 já estão agendados no Meta e saem sozinhos.

---

## PARTE 2 — No Mac (instalar as ferramentas)

Abra o *Terminal* (Cmd + Espaço, digite "Terminal").

*4. Instalar o Git*
```
xcode-select --install
```
Clique em "Instalar" na janela que abrir.

*5. Instalar o Node*
Baixe e instale a versão *LTS* em: https://nodejs.org

*6. Instalar o Claude*
Baixe o app Claude para Mac em https://claude.ai/download e entre com a mesma conta.

---

## PARTE 3 — No Mac (baixar o projeto)

*7. Baixar o código do GitHub*
```
cd ~/Documents
git clone https://github.com/vldigital1/app-marceneiro.git
cd app-marceneiro
npm install
```
Se pedir login, entre com a conta do GitHub (vldigital1).

*8. Colocar os arquivos secretos*
Copie do pendrive (ou do OneDrive) para dentro da pasta `app-marceneiro`, *nos mesmos lugares* em que estavam no PC:
- `config-servidor.json` → na raiz
- `.env.vapid.local` → na raiz
- `dados-protegidos/` → na raiz
- `reelmaker_anuncios/` → na raiz
- `pacote/` e `pacote_v2/` → dentro de `docs/play/`

*9. Testar se o site abre*
```
npm run dev
```
Abra no navegador: http://localhost:3000
Se abriu, está tudo certo. Para parar: Ctrl + C.

---

## PARTE 4 — Testar os acessos (com o celular do lado)

*10. Entre em cada um no Mac e confirme que funciona:*
- [ ] Meta Business Suite (Facebook + Instagram)
- [ ] Hostinger (servidor do site)
- [ ] Stripe (pagamentos / Pix)
- [ ] Google Play Console
- [ ] Google Search Console
- [ ] GitHub
- [ ] WhatsApp / funil Koblay

Esses sites costumam pedir código no celular na primeira vez. Melhor resolver agora do que na viagem.

---

## Se acontecer um imprevisto na viagem

1. Abra o Claude no Mac, na pasta `app-marceneiro`.
2. Explique o problema com suas palavras.
3. Antes de mexer, rode `git pull` para pegar a versão mais nova.
4. Depois de corrigir, peça ao Claude para "enviar para o GitHub".

*Lembrete:* com o PC desligado, tarefas automáticas que rodam nele (ex.: SEO semanal) param. Os posts agendados no Meta continuam saindo normalmente.
