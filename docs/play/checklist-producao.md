# App do Marceneiro: envio para produção (Google Play)

Checklist montado a partir do repositório app-store-compliance (regras da Google Play de dez/2026),
cruzado com o que o app faz de verdade.

## Já corrigido no app (no ar)

| Regra da Play | Como o app atende |
|---|---|
| Exclusão de conta **dentro do app** e por link na web | Minha oficina → "Excluir minha conta" (apaga na hora) + https://appmarceneiro.online/privacidade/#excluir-conta |
| Conteúdo de usuário (vitrine): denúncia, regras aceitas, moderação | Botão "Denunciar esta vitrine" na página pública; caixa "Li e aceito as regras" obrigatória para publicar; painel /admin mostra as denúncias primeiro (analisar em até 24 h) |
| Termos de uso publicados | https://appmarceneiro.online/termos/ (link no app, no rodapé e na página do app) |
| Política de privacidade acessível e correta | https://appmarceneiro.online/privacidade/ (link no app, menu Mais) |
| Nada de pagamento fora da Play | A versão da loja não mostra PIX nem link de compra externa |
| Revisor consegue usar tudo | Modo lançamento: tudo liberado, sem login obrigatório |

## No Play Console, antes de "Enviar para revisão"

### 1. Segurança dos dados (o erro nº 1 de rejeição)
- Coleta ou compartilha dados? **Sim**
- Criptografados em trânsito? **Sim**
- Os usuários podem pedir exclusão? **Sim**. Link: `https://appmarceneiro.online/privacidade/#excluir-conta`
- Login: **os usuários podem entrar sem criar conta** (o login com Google é opcional)

| Tipo de dado | Coletado | Compartilhado | Obrigatório? | Finalidade |
|---|---|---|---|---|
| Informações pessoais → **Endereço de e-mail** | Sim | Não | Opcional | Funcionalidade do app, Gerenciamento de conta |
| Informações pessoais → **Nome** (nome da marcenaria na vitrine) | Sim | Não | Opcional | Funcionalidade do app |
| Informações pessoais → **Número de telefone** (WhatsApp da vitrine) | Sim | Não | Opcional | Funcionalidade do app |
| Fotos e vídeos → **Fotos** (fotos da vitrine) | Sim | Não | Opcional | Funcionalidade do app |
| Informações financeiras → **Histórico de compras** | Só quando a assinatura entrar (versão 2) | Não | Opcional | Funcionalidade do app, Gerenciamento de conta |

Não declarar: localização, contatos, áudio. O ditado por voz do orçamento usa o reconhecimento de voz
do próprio Chrome/Android. O app só recebe o texto, e o texto fica no aparelho.
Orçamentos e clientes ficam só no aparelho e não vão para o servidor, então não são "coletados".

### 2. Exclusão de conta
Conteúdo do app → Exclusão de conta → mesmo link: `https://appmarceneiro.online/privacidade/#excluir-conta`

### 3. Outros itens de "Conteúdo do app" (conferir se estão todos verdes)
- Política de privacidade: `https://appmarceneiro.online/privacidade/`
- Anúncios: **Não** contém anúncios
- Acesso ao app: **Todas as funcionalidades estão disponíveis sem acesso especial** (modo lançamento)
- Classificação de conteúdo: questionário IARC → categoria "Utilitário/Produtividade", respostas "Não".
  Na pergunta sobre **conteúdo gerado pelo usuário / interação entre usuários**, responda **Sim**
  (a vitrine é pública), com moderação e denúncia.
- Público-alvo: **18 anos ou mais** (não marcar faixas infantis)
- App de notícias: Não · Apps governamentais: Não · Recursos financeiros: Nenhum · Saúde: Nenhum
- Declaração de IA: o app **não** gera conteúdo com IA

### 4. Ficha da loja
- Trocar as 7 capturas pelas novas `docs/play/tela-1.png` … `tela-7.png`
- Atualizar a descrição completa (texto abaixo)
- Categoria: **Produtividade** (ou Casa e decoração)
- E-mail de contato e site: `https://appmarceneiro.online`

### 5. Produção
Testar e lançar → Produção → Criar nova versão → **Adicionar da biblioteca** (o mesmo .aab do teste fechado)
→ Países: Brasil → Notas da versão → **Revisar versão** → corrigir os avisos → **Enviar para revisão**.
Se o Console mostrar "Verificações antes da revisão" (pre-review checks), rode e resolva antes de enviar.

### 6. Conta de desenvolvedor (não trava esta revisão, mas tem prazo)
- **Verificação de desenvolvedor Android**: confira em Play Console → Verificação se o pacote
  `online.appmarceneiro.app` aparece **registrado** (exigido desde 30/09/2026).
- **Declaração de comerciante (trader)** UE/Reino Unido: até **01/02/2027** em Gerenciar conta →
  Detalhes da conta. Como é CNPJ e só distribui no Brasil, responda conforme o caso (provavelmente "comerciante").

## Notas para o revisor (campo "Instruções de acesso" / notas da versão, se pedir)

```
O App do Marceneiro é uma ferramenta para marceneiros: catálogo de projetos com lista de corte,
montador de móveis sob medida, orçamento em PDF, plano de corte e aulas.
Nesta versão de lançamento todas as funções estão liberadas, sem login e sem pagamento.
O login com Google é opcional e só é usado para publicar a "Vitrine" (página pública do marceneiro)
e informar preços de MDF. Conteúdo publicado na vitrine segue os Termos
(https://appmarceneiro.online/termos/), pode ser denunciado na própria página e é moderado em até 24 h.
A conta pode ser excluída no app em Mais → Minha oficina → Excluir minha conta.
```

## Descrição completa atualizada (colar na ficha)

```
O App do Marceneiro reúne no seu celular tudo para sair do papel e ir para a serra: projetos prontos,
lista de corte, plano de corte na chapa, orçamento profissional e ferramentas para conseguir e fechar
mais serviços.

📐 335 PROJETOS PRONTOS
Guarda-roupas, armários, cozinha, racks, cômodas, sapateiras, estantes, nichos, mesas, móveis de pallet
e muito mais. Cada projeto traz imagem 3D com medidas, lista de materiais, lista de corte peça por peça
em milímetros, ferragens, montagem passo a passo e PDF para levar para a oficina.

🛠️ SOB MEDIDA PARA O SEU CLIENTE
Monte guarda-roupa, armário, cozinha, aéreo, cômoda, rack e outros nas medidas que o cliente pediu.
O 3D gira com o dedo e a lista de corte sai na hora.

🧾 ORÇAMENTO PROFISSIONAL
Cadastre a sua marcenaria com logo e contatos, monte o orçamento digitando, tocando nas opções ou
falando, escolha entre 6 modelos e envie em PDF ou imagem pelo WhatsApp.

💬 RETORNOS: MENSAGENS QUE FECHAM SERVIÇO
O app avisa quais clientes não responderam o orçamento e já deixa a mensagem pronta para mandar.

🛡️ PÓS-VENDA E GARANTIA
Certificado de garantia com a sua marca, pedido de avaliação no Google, indicação e lembrete de
regulagem depois de 6 meses.

🖼️ SUA VITRINE
Uma página com as fotos dos seus trabalhos e botão para o cliente pedir orçamento no seu WhatsApp.

📊 PREÇO DO MDF NA SUA CIDADE
Veja quanto está a chapa, a loja mais barata e o aviso de reajuste, com preços informados pelos
próprios marceneiros.

✂️ PLANO DE CORTE
Informe as peças e veja o melhor arranjo na chapa, com serra e refilo descontados.

🎓 AULAS DO MARCENEIRO
7 módulos com aulas curtas: segurança, ferramentas, chapas, junções, ferragens, sob medida,
acabamento e preço.

Seus orçamentos e clientes ficam guardados no seu próprio aparelho.
Termos: https://appmarceneiro.online/termos/
Privacidade: https://appmarceneiro.online/privacidade/
```

## Depois da aprovação (versão 2, assinatura)
- Criar `assinatura_mensal` (R$ 19,90) e `assinatura_anual` (R$ 119,90), com oferta de 3 dias grátis
- A tela de assinar já mostra o valor cobrado, a renovação automática e como cancelar
- Atualizar Segurança dos dados: **Histórico de compras**
- Gerar o .aab versão 2 com o faturamento da Play ativado
- Atualizar a descrição: deixar claro o que é grátis e o que é da assinatura
