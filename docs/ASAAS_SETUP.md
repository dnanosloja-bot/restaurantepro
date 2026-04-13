# Asaas e cadastro de empresa

## O que esta versão adiciona
- onboarding em `/comecar`
- endpoint `POST /api/auth/register-company`
- webhook `POST /api/billing/asaas/webhook`
- campos novos de empresa e assinatura no Prisma

## Variáveis do backend
```env
ASAAS_API_BASE_URL="https://api-sandbox.asaas.com"
ASAAS_API_KEY="sua-chave"
ASAAS_WEBHOOK_TOKEN="token-forte"
```

## Fluxo
1. cadastrar empresa pelo frontend
2. backend cria empresa, usuário admin, mesas, categorias e produtos iniciais
3. se a chave do Asaas estiver configurada, cria cliente e assinatura
4. o webhook atualiza o status da assinatura local

## URL do webhook no Asaas
```text
https://seu-backend.com/api/billing/asaas/webhook
```
