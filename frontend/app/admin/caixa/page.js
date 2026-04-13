'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch, getStoredUser } from '../../../lib/auth';
import CloseTableButtons from './close-table-buttons';

const card = { background: 'linear-gradient(180deg, #131823 0%, #0f1420 100%)', border: '1px solid #1d2635', borderRadius: 22, padding: 20, boxShadow: '0 20px 40px rgba(0,0,0,0.25)' };
const money = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v || 0));

export default function CaixaPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [queue, setQueue] = useState([]);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  useEffect(() => {
    const user = getStoredUser();
    if (!user?.company?.slug) return;
    Promise.all([
      apiFetch(`/api/admin/cashier/${user.company.slug}`),
      apiFetch(`/api/admin/cashier-history/${user.company.slug}?startDate=${startDate}&endDate=${endDate}`),
    ])
      .then(([cashier, history]) => {
        setQueue(cashier.queue || []);
        setHistory(history.history || []);
      })
      .catch((err) => setError(err.message));
  }, [startDate, endDate]);

  return (
    <AdminShell title="Caixa e fechamento" subtitle="Financeiro operacional com histórico">
      {error ? <div style={card}>{error}</div> : null}
      {!queue.length ? <div style={card}>Nenhuma mesa aberta para fechamento no momento.</div> : (
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
          {queue.map((item) => (
            <div key={item.tableId} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                <div>
                  <h2 style={{ margin: 0 }}>{item.tableName}</h2>
                  <div style={{ color: '#8fa3c7', marginTop: 6 }}>{item.requested ? 'Conta solicitada pelo cliente' : 'Conta em aberto'}</div>
                </div>
                <span style={{ background: item.requested ? 'rgba(255,143,90,0.15)' : 'rgba(45,108,223,0.15)', color: item.requested ? '#ff8f5a' : '#9fb6ff', border: '1px solid #2a354b', padding: '6px 10px', borderRadius: 999, fontWeight: 700, fontSize: 12 }}>{item.requested ? 'Prioridade' : 'Ativa'}</span>
              </div>
              <div style={{ marginTop: 16, display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#8fa3c7' }}>Subtotal</span><strong>{money(item.subtotal)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#8fa3c7' }}>Serviço 10%</span><strong>{money(item.serviceFee)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20, marginTop: 4 }}><strong>Total</strong><strong>{money(item.grandTotal)}</strong></div>
              </div>
              <div style={{ marginTop: 16, display: 'grid', gap: 10 }}>
                {item.orders.map((order) => (
                  <div key={order.id} style={{ background: '#0c1118', border: '1px solid #1a2232', borderRadius: 14, padding: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}><strong>Pedido {order.id.slice(-6).toUpperCase()}</strong><span style={{ color: '#a9b3c5' }}>{order.status}</span></div>
                    <div style={{ marginTop: 8, display: 'grid', gap: 4 }}>{order.items.map((line) => (<div key={line.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}><span>{line.quantity}x {line.product.name}</span><strong>{money(line.totalPrice)}</strong></div>))}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 16 }}><CloseTableButtons tableId={item.tableId} total={item.grandTotal} /></div>
            </div>
          ))}
        </section>
      )}

      <section style={{ ...card, marginTop: 20 }}>
        <h2 style={{ marginTop: 0 }}>Histórico recente de caixa</h2>
        {!history.length ? <div style={{ color: '#a9b3c5' }}>Ainda não há fechamentos registrados.</div> : (
          <div style={{ display: 'grid', gap: 10 }}>
            {history.map((item) => (
              <div key={item.id} style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 10, background: '#0c1118', border: '1px solid #1a2232', borderRadius: 14, padding: 12 }}>
                <div><div style={{ color: '#8fa3c7', fontSize: 12 }}>Mesa</div><strong>{item.table?.name || '-'}</strong></div>
                <div><div style={{ color: '#8fa3c7', fontSize: 12 }}>Pagamento</div><strong>{item.paymentMethod}</strong></div>
                <div><div style={{ color: '#8fa3c7', fontSize: 12 }}>Total</div><strong>{money(item.totalPaid)}</strong></div>
                <div><div style={{ color: '#8fa3c7', fontSize: 12 }}>Troco</div><strong>{money(item.changeAmount)}</strong></div>
                <div><div style={{ color: '#8fa3c7', fontSize: 12 }}>Fechado em</div><strong>{new Date(item.createdAt).toLocaleString('pt-BR')}</strong></div>
              </div>
            ))}
          </div>
        )}
      </section>
      <section style={{ ...card, marginTop: 16 }}>
        <h2 style={{ marginTop: 0 }}>Resumo do período</h2>
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
          <div><div style={{ color: '#8fa3c7' }}>Fechamentos</div><strong>{history.length}</strong></div>
          <div><div style={{ color: '#8fa3c7' }}>Total recebido</div><strong>{money(history.reduce((sum, item) => sum + Number(item.totalPaid || 0), 0))}</strong></div>
          <div><div style={{ color: '#8fa3c7' }}>Operadores</div><strong>{new Set(history.map((item) => item.closedBy?.name || 'Sem operador')).size}</strong></div>
        </div>
      </section>
    </AdminShell>
  );
}
