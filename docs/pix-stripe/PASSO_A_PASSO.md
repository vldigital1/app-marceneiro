# Assinatura por Pix (Stripe): passo a passo

Links para mandar no WhatsApp:
- Mensal, R$ 9,90 no Pix Automático: **https://loja.appmarceneiro.online/assinar**
- Anual, R$ 19,90 em pagamento único: **https://loja.appmarceneiro.online/assinar/anual**

(`appmarceneiro.online/assinar` também funciona e leva para o endereço da loja.)

O plano fica no e-mail da conta Google que a pessoa usa no app. Quem libera o app é o aviso (webhook) da Stripe. A página também confere sozinha a cada 4 segundos.

> Não coloque link para essas páginas dentro do app da Google Play. Lá, a regra da Play obriga a cobrança pela própria Play. Use só no WhatsApp e no Instagram.

---

## 1. Na Stripe

1. **Ativar o Pix:** Configurações (engrenagem) → **Formas de pagamento** → **Pix** → Ativar, incluindo o **Pix Automático**.
2. **Criar o produto:** **Catálogo de produtos** → **+ Adicionar produto** → nome **Marceneiro PRO** → Salvar.
   - Não precisa criar preço: o valor vem do servidor.
   - Abra o produto. O ID fica no alto da página ou no menu "…" → *Copiar ID*, e começa com **`prod_`**.
3. **Criar o webhook:** **Desenvolvedores → Webhooks → Adicionar destino (Add endpoint)**.
   - URL: `https://loja.appmarceneiro.online/api/pix-webhook.php`
   - Eventos (marque os 5):
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.paid`
     - `payment_intent.succeeded` (é o que libera o plano anual)
   - Salve e clique em **Revelar** o *Signing secret*. Ele começa com **`whsec_`**.
4. **Chave secreta:** **Desenvolvedores → Chaves de API** → *Chave secreta*, que começa com **`sk_test_`** (teste) ou **`sk_live_`** (real).

> A chave de teste e a real são diferentes, e cada uma tem o seu webhook e o seu `whsec_`. No modo de teste, crie também o produto e o webhook de teste.

## 2. Na Vercel: projeto da loja (loja.appmarceneiro.online)

**Settings → Environment Variables**, para Production:

| Nome | O que colar |
|---|---|
| `STRIPE_SECRET_KEY` | a chave `sk_test_...` (depois troque pela `sk_live_...`) |
| `STRIPE_WEBHOOK_SECRET` | o `whsec_...` do webhook |
| `STRIPE_PRODUTO` | o `prod_...` do Marceneiro PRO |
| `PRECO_CENTAVOS` | `990` (opcional; já é o padrão) |
| `PRECO_ANUAL_CENTAVOS` | `1990` (opcional; já é o padrão) |

Depois de salvar, faça um **Redeploy** para valer.

Nenhuma chave fica no código.

## 3. Testar

1. Com as chaves de teste, abra `/assinar` no celular, use um e-mail seu e um CPF válido e gere o Pix.
   - No modo de teste, a Stripe mostra um QR de teste. Para simular o pagamento, abra o pagamento no painel da Stripe (Pagamentos).
2. Confira se a página mostra "Bem-vindo ao Marceneiro PRO!" e se o app libera ao entrar com essa conta Google.
3. Troque para as chaves reais (`sk_live_` e o `whsec_` do webhook real), faça o Redeploy e pague um Pix de verdade para ver liberar sozinho.
4. Os assinantes do Pix aparecem no painel `/admin`, na lista de assinantes, como "Pix mensal" ou "Pix anual".

## Como funciona

- **Mensal:** o 1º Pix paga o mês e autoriza o débito automático, com limite de R$ 20 por mês no banco.
  - Se um débito falhar, o plano fica "atrasado" e depois é cancelado, e o app bloqueia sozinho.
- **Anual:** um Pix só, 365 dias de acesso, sem renovação. Se a pessoa pagar de novo antes de vencer, soma mais 1 ano.
- **Se a conta excluir o cadastro no app,** a assinatura do Pix Automático é cancelada na Stripe.
- **Conta da Stripe compartilhada com o Neolingo:** tudo vai marcado com `app: marceneiro`, então um app não libera o outro.
