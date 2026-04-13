# Deploy V7

## O que esta base já deixa pronto
- empresa com campo de subdomínio
- assinatura e status de bloqueio
- painel master SaaS
- API separada do frontend

## O que falta configurar no deploy real
1. DNS wildcard ou subdomínios manuais
2. proxy reverso (Nginx/Caddy)
3. banco PostgreSQL em produção
4. armazenamento de imagens em nuvem
5. gateway de cobrança recorrente
6. HTTPS

## Exemplo de arquitetura
- Frontend Next.js
- Backend Node/Express
- PostgreSQL
- Nginx na frente
- storage externo para logos e produtos
- gateway de cobrança para webhooks

## Recomendação prática
Primeiro valide localmente.
Depois publique backend e banco.
Depois publique frontend.
Por fim integre cobrança e domínio.
