'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch, getStoredUser } from '../../../lib/auth';
import ActionButtons from './status-buttons';

const card = { background: 'linear-gradient(180deg, #131823 0%, #0f1420 100%)', border: '1px solid #1d2635', borderRadius: 22, padding: 20, boxShadow: '0 20px 40px rgba(0,0,0,0.25)' };
const money = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v || 0));

export default function CozinhaPage() {
  const [data, setData] = useState({ orders: [], sectors: [] });
  const [error, setError] = useState('');
  const [sector, setSector] = useState('');

  useEffect(() => {
    const user = getStoredUser();
    if (!user?.company?.slug) return;
    const qs = sector ? `?sector=${sector}` : '';
    apiFetch(`/api/admin/kitchen/${user.company.slug}${qs}`)
      .then((json) => setData(json))
      .catch((err) => setError(err.message));
  }, [sector]);

  return (
    <AdminShell title="Painel da cozinha" subtitle="Produção em tempo real por setor">
      {error ? <div style={card}>{error}</div> : null}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        <button onClick={() => setSector('')} style={{ border: '1px solid #2a354b', borderRadius: 999, padding: '10px 14px', background: !sector ? '#2d6cdf' : '#0f131c', color: '#fff', cursor: 'pointer' }}>Todos os setores</button>
        {(data.sectors || []).map((item) => (
          <button key={item.key} onClick={() => setSector(item.key)} style={{ border: '1px solid #2a354b', borderRadius: 999, padding: '10px 14px', background: sector === item.key ? '#2d6cdf' : '#0f131c', color: '#fff', cursor: 'pointer' }}>{item.label}</button>
        ))}
      </div>
      {!data.orders?.length ? <div style={card}>Sem pedidos pendentes no momento.</div> : (
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
          {data.orders.map((order) => (
            <div key={order.id} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                <div>
                  <div style={{ color: '#8fa3c7', fontSize: 13 }}>Mesa {order.table.name}</div>
                  <h2 style={{ margin: '6px 0 0 0', fontSize: 24 }}>Pedido {order.id.slice(-6).toUpperCase()}</h2>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ color: '#f6c667', fontWeight: 700 }}>{order.statusLabel}</div>
                  <div style={{ color: '#8fa3c7', fontSize: 13 }}>{order.minutesWaiting} min</div>
                </div>
              </div>
              <div style={{ marginTop: 16, display: 'grid', gap: 12 }}>
                {Object.entries(order.itemsBySector || {}).map(([sectorKey, items]) => (
                  <div key={sectorKey} style={{ background: '#0c1118', border: '1px solid #1a2232', borderRadius: 14, padding: 12 }}>
                    <div style={{ color: '#9fb6ff', fontWeight: 800, marginBottom: 8 }}>{sectorKey}</div>
                    <div style={{ display: 'grid', gap: 8 }}>
                      {items.map((item) => (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                          <div><strong>{item.quantity}x {item.product.name}</strong>{item.notes ? <div style={{ color: '#a9b3c5', fontSize: 13, marginTop: 4 }}>{item.notes}</div> : null}</div>
                          <strong>{money(item.totalPrice)}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', gap: 12 }}><span style={{ color: '#8fa3c7' }}>Total</span><strong>{money(order.total)}</strong></div>
              <div style={{ marginTop: 16 }}><ActionButtons orderId={order.id} currentStatus={order.status} /></div>
            </div>
          ))}
        </section>
      )}
    </AdminShell>
  );
}
