'use client';

import { useState } from 'react';
import { apiFetch } from '../../../lib/auth';

const sequence = ['OPEN', 'PREPARING', 'READY', 'DELIVERED'];
const labels = { OPEN: 'Novo', PREPARING: 'Em preparo', READY: 'Pronto', DELIVERED: 'Entregue' };

function printTicket(payload) {
  const lines = [];
  lines.push(payload.company.name);
  lines.push(`Mesa: ${payload.print.tableName}`);
  lines.push(`Pedido: ${payload.print.orderCode}`);
  lines.push(new Date(payload.print.createdAt).toLocaleString('pt-BR'));
  lines.push('');
  for (const sector of payload.print.sectors) {
    lines.push(`--- ${sector.label.toUpperCase()} ---`);
    for (const item of sector.items) {
      lines.push(`${item.quantity}x ${item.name}`);
      if (item.notes) lines.push(`  Obs: ${item.notes}`);
    }
    lines.push('');
  }
  const html = `<html><head><title>Impressão</title><style>body{font-family:monospace;padding:16px;width:280px}pre{white-space:pre-wrap;font-size:14px}</style></head><body><pre>${lines.join('\n')}</pre><script>window.onload=()=>window.print()</script></body></html>`;
  const w = window.open('', '_blank', 'width=360,height=640');
  if (!w) return;
  w.document.write(html);
  w.document.close();
}

export default function ActionButtons({ orderId, currentStatus }) {
  const [loading, setLoading] = useState(false);
  const currentIndex = sequence.indexOf(currentStatus);
  const next = currentIndex >= 0 ? sequence[currentIndex + 1] : null;

  async function updateStatus(status) {
    try {
      setLoading(true);
      await apiFetch(`/api/admin/orders/${orderId}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      window.location.reload();
    } catch (error) {
      alert(error.message || 'Erro ao atualizar status.');
    } finally {
      setLoading(false);
    }
  }

  async function printNow() {
    try {
      setLoading(true);
      const payload = await apiFetch(`/api/admin/orders/${orderId}/print-ticket`);
      printTicket(payload);
    } catch (error) {
      alert(error.message || 'Erro ao imprimir pedido.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
      {next ? <button onClick={() => updateStatus(next)} disabled={loading} style={{ border: 'none', borderRadius: 12, padding: '12px 16px', fontWeight: 800, cursor: 'pointer', background: '#2d6cdf', color: '#fff' }}>{loading ? 'Atualizando...' : `Marcar como ${labels[next]}`}</button> : null}
      <button onClick={printNow} disabled={loading} style={{ border: '1px solid #2a354b', borderRadius: 12, padding: '12px 16px', fontWeight: 800, cursor: 'pointer', background: '#0f131c', color: '#fff' }}>Imprimir / Reimprimir</button>
      {currentStatus !== 'CANCELED' && currentStatus !== 'DELIVERED' ? <button onClick={() => updateStatus('CANCELED')} disabled={loading} style={{ border: '1px solid #4a2330', borderRadius: 12, padding: '12px 16px', fontWeight: 800, cursor: 'pointer', background: '#2a1118', color: '#ff8f5a' }}>Cancelar</button> : null}
    </div>
  );
}
