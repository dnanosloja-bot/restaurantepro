VERSÃO V7 CORRIGIDA

Este pacote corrige a regressão do ZIP anterior e preserva a base funcional da V6.

# RestaurantePro V6 V4

Sistema SaaS para restaurantes, bares e hamburguerias com:
- QR Code por mesa
- cardápio digital
- carrinho e envio de pedido
- pedir conta
- painel de mesas
- cozinha
- caixa
- login administrativo
- cadastro de cardápio
- QR Codes por mesa
- relatórios
- usuários e permissões

## Login demo
- **E-mail:** admin@demo.com
- **Senha:** 1234

## Rodar
1. Configure `backend/.env` com sua senha do PostgreSQL.
2. No backend:
   - `npm install`
   - `npx prisma migrate dev`
   - `npx prisma generate`
   - `npm run seed`
   - `npm run dev`
3. No frontend:
   - `npm install`
   - `npm run dev`

## URLs
- Cliente mesa: `http://localhost:3000/m/demo-mesa-1`
- Login: `http://localhost:3000/login`
- Admin: `http://localhost:3000/admin`

## Atualizando da V3 para V4
Como a V4 adiciona usuários e autenticação, rode novamente:
- `npx prisma migrate dev`
- `npm run seed`

Se a base demo já existir da V3, apague o banco `restaurantepro` e crie de novo para ficar mais simples.


## Novidades da V5.1
- edição e exclusão lógica de produtos
- upload local de imagem em base64 para produtos e logo
- configuração de nome, telefone, logo e cores da empresa
- troca de perfil e ativação/inativação de usuários
- nova página: /admin/configuracoes

## Atualização de banco
Se você já usava a V4, rode novamente:
```bash
cd backend
npx prisma migrate dev --name v5_company_settings_products
npx prisma generate
npm run seed
```


## Novidades da V6
- foto do produto no cardápio do cliente
- comprovante/conta com itens consumidos
- relatório de caixa por período
- fechamento identificado por operador
- dashboard master SaaS para acompanhar clientes e assinaturas


## Novo na V8
- cadastro de empresa em `/comecar`
- integração base com Asaas
- webhook para atualizar status de assinatura
- campos de billing e subdomínio

Veja também `docs/ASAAS_SETUP.md`.
