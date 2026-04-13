'use client';

import { useState } from 'react';
import { apiFetch } from '../../../lib/auth';

const methods = ['PIX', 'Cartão', 'Dinheiro'];


function printReceipt(receipt) {
  const money = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0));
  const itemsHtml = (receipt.consumedItems || [])
    .map((item) => `<tr><td style="padding:6px 0">${item.quantity}x ${item.name}</td><td style="padding:6px 0;text-align:right">${money(item.totalPrice)}</td></tr>`)
    .join('');

  const logoHtml = receipt.companyLogo
    ? `<div style="text-align:center;margin-bottom:10px"><img src="${receipt.companyLogo}" alt="${receipt.companyName || ''}" style="max-width:82px;max-height:82px;border-radius:10px;object-fit:cover"/></div>`
    : '';

  const html = `
    <html>
      <head>
        <title>Conta da mesa</title>
        <style>
          body{font-family:Arial,sans-serif;padding:16px;width:320px;color:#111}
          .title{text-align:center;font-weight:800;font-size:18px;margin-bottom:6px}
          .muted{text-align:center;color:#444;font-size:12px;margin-bottom:12px}
          table{width:100%;border-collapse:collapse;font-size:13px}
          .summary div{display:flex;justify-content:space-between;margin:6px 0}
          .line{border-top:1px dashed #999;margin:10px 0}
        </style>
      </head>
      <body>
        ${logoHtml}
        <div class="title">${receipt.companyName || 'RestaurantePro'}</div>
        <div class="muted">Conta da ${receipt.tableName}</div>
        <div class="line"></div>
        <table>
          <tbody>${itemsHtml || '<tr><td>Nenhum item encontrado.</td><td></td></tr>'}</tbody>
        </table>
        <div class="line"></div>
        <div class="summary">
          <div><span>Forma</span><strong>${receipt.paymentMethod}</strong></div>
          <div><span>Subtotal</span><strong>${money(receipt.subtotal)}</strong></div>
          <div><span>Serviço</span><strong>${money(receipt.serviceFee)}</strong></div>
          <div><span>Total</span><strong>${money(receipt.totalPaid)}</strong></div>
          <div><span>Recebido</span><strong>${money(receipt.receivedAmount)}</strong></div>
          <div><span>Troco</span><strong>${money(receipt.changeAmount)}</strong></div>
        </div>
        <div class="line"></div>
        <div style="text-align:center;font-size:12px">Obrigado pela preferência.</div>
        <script>window.onload=()=>window.print()</script>
      </body>
    </html>`;
  const w = window.open('', '_blank', 'width=380,height=760');
  if (!w) return;
  w.document.write(html);
  w.document.close();
}


export default function CloseTableButtons({ tableId, total }) {
  const [paymentMethod, setPaymentMethod] = useState('PIX');
  const [includeServiceFee, setIncludeServiceFee] = useState(true);
  const [receivedAmount, setReceivedAmount] = useState(String(Number(total || 0).toFixed(2)));
  const [loading, setLoading] = useState(false);

  async function closeTable() {
    try {
      setLoading(true);
      const json = await apiFetch(`/api/admin/cashier/close-table/${tableId}`, {
        method: 'POST',
        body: JSON.stringify({ paymentMethod, includeServiceFee, receivedAmount: Number(receivedAmount || 0) }),
      });
      printReceipt(json.receipt);
      alert(`Mesa fechada com sucesso. Total pago: ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(json.receipt.totalPaid)}`);
      window.location.reload();
    } catch (error) {
      alert(error.message || 'Não foi possível fechar a mesa.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} style={{ borderRadius: 12, border: '1px solid #2a354b', padding: '12px 14px', background: '#0f131c', color: '#fff' }}>
        {methods.map((method) => <option key={method} value={method}>{method}</option>)}
      </select>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#c8d2e2' }}>
        <input type="checkbox" checked={includeServiceFee} onChange={(e) => setIncludeServiceFee(e.target.checked)} />
        Incluir taxa de serviço 10%
      </label>
      <input value={receivedAmount} onChange={(e) => setReceivedAmount(e.target.value)} type="number" step="0.01" placeholder="Valor recebido" style={{ borderRadius: 12, border: '1px solid #2a354b', padding: '12px 14px', background: '#0f131c', color: '#fff' }} />
      <button onClick={closeTable} disabled={loading} style={{ border: 'none', borderRadius: 12, padding: '12px 16px', fontWeight: 800, cursor: 'pointer', background: '#2d6cdf', color: '#fff' }}>
        {loading ? 'Fechando mesa...' : 'Fechar conta e imprimir'}
      </button>
    </div>
  );
}
