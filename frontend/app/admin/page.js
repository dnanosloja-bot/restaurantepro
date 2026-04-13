'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../components/AdminShell';
import { apiFetch } from '../../lib/auth';

const card = {
  background: 'linear-gradient(180deg, #131823 0%, #0f1420 100%)',
  border: '1px solid #1d2635',
  borderRadius: 22,
  padding: 22,
  boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
};

export default function AdminPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/auth/me')
      .then(({ user }) => apiFetch(`/api/admin/dashboard/${user.company.slug}`))
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  const metrics = data?.metrics || {};

  return (
    <AdminShell title={data?.company?.name || 'Dashboard'} subtitle="Painel administrativo V4">
      {error ? <div style={card}>{error}</div> : null}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        {[
          ['Mesas ativas', metrics.tables || 0],
          ['Pedidos em aberto', metrics.openOrders || 0],
          ['Contas pendentes', metrics.pendingBills || 0],
          ['Produtos ativos', metrics.products || 0],
          ['Faturamento do dia', new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(metrics.revenueToday || 0)],
        ].map(([label, value]) => (
          <div key={label} style={card}>
            <div style={{ color: '#8fa3c7', marginBottom: 10 }}>{label}</div>
            <div style={{ fontSize: 34, fontWeight: 800 }}>{value}</div>
          </div>
        ))}
      </section>
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginTop: 24 }}>
        {[
          ['/admin/cardapio', 'Cadastro de cardápio', 'Crie categorias e produtos direto no painel.'],
          ['/admin/qrcodes', 'QR Codes por mesa', 'Mostre o QR pronto para cada mesa do salão.'],
          ['/admin/relatorios', 'Relatórios', 'Veja receita, ticket médio e produtos mais vendidos.'],
          ['/admin/usuarios', 'Usuários e permissões', 'Cadastre caixa, cozinha e atendentes.'],
        ].map(([href, title, desc]) => (
          <a key={href} href={href} style={{ ...card, textDecoration: 'none', color: '#fff' }}>
            <h2 style={{ marginTop: 0 }}>{title}</h2>
            <p style={{ color: '#a9b3c5', lineHeight: 1.7 }}>{desc}</p>
            <strong style={{ color: '#9fb6ff' }}>Abrir módulo</strong>
          </a>
        ))}
      </section>
    </AdminShell>
  );
}
