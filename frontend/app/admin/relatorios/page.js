'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch } from '../../../lib/auth';

const card = { background: 'linear-gradient(180deg, #131823 0%, #0f1420 100%)', border: '1px solid #1d2635', borderRadius: 22, padding: 20, boxShadow: '0 20px 40px rgba(0,0,0,0.25)' };
const money = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v || 0));

export default function RelatoriosPage() {
  const [data, setData] = useState({ metrics: {}, topProducts: [], recentOrders: [] });
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/admin/reports')
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  const metrics = data.metrics || {};

  return (
    <AdminShell title="Relatórios gerenciais" subtitle="Visão rápida da operação">
      {error ? <div style={card}>{error}</div> : null}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        {[
          ['Pedidos totais', metrics.orders || 0],
          ['Mesas ativas', metrics.tables || 0],
          ['Produtos ativos', metrics.products || 0],
          ['Contas solicitadas', metrics.requestedBills || 0],
          ['Receita bruta', money(metrics.grossRevenue || 0)],
          ['Ticket médio', money(metrics.avgTicket || 0)],
        ].map(([label, value]) => (<div key={label} style={card}><div style={{ color: '#8fa3c7', marginBottom: 10 }}>{label}</div><div style={{ fontSize: 30, fontWeight: 800 }}>{value}</div></div>))}
      </section>
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginTop: 20 }}>
        <div style={card}>
          <h2 style={{ marginTop: 0 }}>Mais vendidos</h2>
          <div style={{ display: 'grid', gap: 10 }}>{data.topProducts.map((item) => (<div key={item.name} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, background: '#0f131c', border: '1px solid #1a2232', borderRadius: 14, padding: 14 }}><div><strong>{item.name}</strong><div style={{ color: '#8fa3c7', marginTop: 4 }}>{item.quantity} unidades</div></div><strong>{money(item.revenue)}</strong></div>))}</div>
        </div>
        <div style={card}>
          <h2 style={{ marginTop: 0 }}>Pedidos recentes</h2>
          <div style={{ display: 'grid', gap: 10 }}>{data.recentOrders.map((item) => (<div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, background: '#0f131c', border: '1px solid #1a2232', borderRadius: 14, padding: 14 }}><div><strong>{item.table}</strong><div style={{ color: '#8fa3c7', marginTop: 4 }}>{item.status}</div></div><strong>{money(item.total)}</strong></div>))}</div>
        </div>
      </section>
    </AdminShell>
  );
}
