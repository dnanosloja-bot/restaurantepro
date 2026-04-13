'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch, getStoredUser } from '../../../lib/auth';

const statusColors = {
  LIVRE: '#1fc16b',
  EM_PREPARO: '#ffb020',
  PRONTO: '#4e8cff',
  FECHAR_CONTA: '#ff8f5a',
  EM_CONSUMO: '#6fd3ff',
};

const card = { background: 'linear-gradient(180deg, #131823 0%, #0f1420 100%)', border: '1px solid #1d2635', borderRadius: 22, padding: 18, boxShadow: '0 20px 40px rgba(0,0,0,0.25)' };
const money = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v || 0));

export default function MesasPage() {
  const [tables, setTables] = useState([]);
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const user = getStoredUser();
    if (!user?.company?.slug) return;
    const data = await apiFetch(`/api/admin/tables/${user.company.slug}`);
    setCompanyName(data.company.name);
    setTables(data.tables || []);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  return (
    <AdminShell title="Painel visual das mesas" subtitle={companyName || 'Operação do salão'}>
      {error ? <div style={card}>{error}</div> : null}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        {tables.map((table) => (
          <div key={table.id} style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <h2 style={{ margin: 0 }}>{table.name}</h2>
                <div style={{ color: '#8fa3c7', marginTop: 8 }}>{table.activeOrders} pedidos ativos • {table.itemsCount} itens</div>
              </div>
              <span style={{ background: `${statusColors[table.status] || '#2d6cdf'}22`, color: statusColors[table.status] || '#9fb6ff', border: '1px solid #2a354b', padding: '6px 10px', borderRadius: 999, fontWeight: 700, fontSize: 12, height: 'fit-content' }}>{table.status.replace('_', ' ')}</span>
            </div>
            <div style={{ marginTop: 18, display: 'grid', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#8fa3c7' }}>Consumo atual</span><strong>{money(table.total)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#8fa3c7' }}>Token QR</span><strong>{table.qrToken}</strong></div>
            </div>
          </div>
        ))}
      </section>
    </AdminShell>
  );
}
