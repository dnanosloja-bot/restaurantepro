'use client';

import { useEffect, useMemo, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const surface = {
  background: '#131823',
  border: '1px solid #1d2635',
  borderRadius: 18,
  padding: 20,
  boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
};

const buttonBase = {
  border: 'none',
  borderRadius: 12,
  padding: '12px 16px',
  fontWeight: 700,
  cursor: 'pointer',
};

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value || 0));
}

export default function MenuClient({ token, initialData }) {
  const [data, setData] = useState(initialData);
  const [cart, setCart] = useState({});
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [askingBill, setAskingBill] = useState(false);
  const [message, setMessage] = useState('');

  const productMap = useMemo(() => {
    const map = new Map();
    for (const category of data.categories || []) {
      for (const product of category.products || []) {
        map.set(product.id, product);
      }
    }
    return map;
  }, [data.categories]);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([, quantity]) => quantity > 0)
      .map(([productId, quantity]) => ({
        productId,
        quantity,
        product: productMap.get(productId),
      }))
      .filter((item) => item.product);
  }, [cart, productMap]);

  const cartTotal = cartItems.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0);
  const totalMesa = Number(data.total || 0);

  async function refresh() {
    const res = await fetch(`${API_URL}/api/public/menu/${token}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Não foi possível atualizar os dados da mesa.');
    const json = await res.json();
    setData(json);
  }

  function addToCart(productId) {
    setCart((current) => ({ ...current, [productId]: (current[productId] || 0) + 1 }));
  }

  function updateCart(productId, nextQuantity) {
    setCart((current) => {
      const copy = { ...current };
      if (nextQuantity <= 0) {
        delete copy[productId];
        return copy;
      }
      copy[productId] = nextQuantity;
      return copy;
    });
  }

  async function handleSubmitOrder() {
    if (!cartItems.length) {
      setMessage('Adicione pelo menos um item ao carrinho.');
      return;
    }

    try {
      setSubmitting(true);
      setMessage('');
      const payload = {
        customerName: customerName.trim(),
        notes: notes.trim(),
        items: cartItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      };

      const res = await fetch(`${API_URL}/api/public/order/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Não foi possível enviar o pedido.');

      setCart({});
      setCustomerName('');
      setNotes('');
      setMessage('Pedido enviado com sucesso.');
      await refresh();
    } catch (error) {
      setMessage(error.message || 'Erro ao enviar pedido.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBillRequest() {
    try {
      setAskingBill(true);
      setMessage('');
      const res = await fetch(`${API_URL}/api/public/bill-request/${token}`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Não foi possível pedir a conta.');
      setMessage('Conta solicitada. Um atendente irá até sua mesa.');
      await refresh();
    } catch (error) {
      setMessage(error.message || 'Erro ao pedir a conta.');
    } finally {
      setAskingBill(false);
    }
  }

  useEffect(() => {
    const interval = setInterval(() => {
      refresh().catch(() => {});
    }, 15000);

    return () => clearInterval(interval);
  }, [token]);

  return (
    <main style={{ maxWidth: 1180, margin: '0 auto', padding: 24 }}>
      <div style={{ display: 'grid', gap: 20, gridTemplateColumns: 'minmax(0, 1.6fr) minmax(320px, 0.9fr)' }}>
        <div style={{ display: 'grid', gap: 18 }}>
          <section style={surface}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'start', flexWrap: 'wrap' }}>
              <div>
                <h1 style={{ margin: 0, fontSize: 34 }}>{data.company.name}</h1>
                <p style={{ color: '#b6c0d1', marginTop: 10 }}>{data.table.name} • Cardápio digital</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ color: '#8fa3c7', fontSize: 13, textTransform: 'uppercase' }}>Total atual da mesa</div>
                <div style={{ fontSize: 30, fontWeight: 800 }}>{formatCurrency(totalMesa)}</div>
                {data.billRequest?.status === 'REQUESTED' ? (
                  <div style={{ color: '#f6c667', marginTop: 8 }}>Conta já solicitada</div>
                ) : null}
              </div>
            </div>
          </section>

          {(data.categories || []).map((category) => (
            <section key={category.id} style={surface}>
              <h2 style={{ marginTop: 0 }}>{category.name}</h2>
              <div style={{ display: 'grid', gap: 12 }}>
                {(category.products || []).map((product) => (
                  <div
                    key={product.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: product.imageUrl ? '132px minmax(0, 1fr) auto' : 'minmax(0, 1fr) auto',
                      gap: 12,
                      padding: 14,
                      borderRadius: 14,
                      background: '#0f131c',
                      border: '1px solid #1a2232',
                      alignItems: 'center',
                    }}
                  >
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        style={{ width: 132, height: 92, objectFit: 'cover', borderRadius: 14, border: '1px solid #293345' }}
                      />
                    ) : null}
                    <div>
                      <strong style={{ display: 'block', marginBottom: 6 }}>{product.name}</strong>
                      <p style={{ color: '#a9b3c5', margin: 0 }}>{product.description}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 800, marginBottom: 8 }}>{formatCurrency(product.price)}</div>
                      <button
                        onClick={() => addToCart(product.id)}
                        style={{ ...buttonBase, background: '#2d6cdf', color: '#fff', minWidth: 120 }}
                      >
                        Adicionar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}

          <section style={surface}>
            <h2 style={{ marginTop: 0 }}>Pedidos já enviados</h2>
            {!data.openOrders?.length ? (
              <p style={{ color: '#a9b3c5' }}>Ainda não há pedidos ativos nesta mesa.</p>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {data.openOrders.map((order) => (
                  <div key={order.id} style={{ background: '#0f131c', borderRadius: 14, padding: 14, border: '1px solid #1a2232' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                      <strong>Pedido {order.id.slice(-6).toUpperCase()}</strong>
                      <span style={{ color: '#8fa3c7' }}>{order.status}</span>
                    </div>
                    <div style={{ marginTop: 10, display: 'grid', gap: 6 }}>
                      {order.items.map((item) => (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                          <span>{item.quantity}x {item.product.name}</span>
                          <strong>{formatCurrency(item.totalPrice)}</strong>
                        </div>
                      ))}
                    </div>
                    <div style={{ marginTop: 10, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                      <span style={{ color: '#a9b3c5' }}>Total do pedido</span>
                      <strong>{formatCurrency(order.total)}</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside style={{ display: 'grid', gap: 18, alignSelf: 'start', position: 'sticky', top: 18 }}>
          <section style={surface}>
            <h2 style={{ marginTop: 0 }}>Seu carrinho</h2>
            {!cartItems.length ? (
              <p style={{ color: '#a9b3c5' }}>Adicione itens para montar seu pedido.</p>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {cartItems.map((item) => (
                  <div key={item.productId} style={{ background: '#0f131c', borderRadius: 14, padding: 14, border: '1px solid #1a2232' }}>
                    <strong style={{ display: 'block', marginBottom: 8 }}>{item.product.name}</strong>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <button onClick={() => updateCart(item.productId, item.quantity - 1)} style={{ ...buttonBase, padding: '8px 12px' }}>-</button>
                        <strong>{item.quantity}</strong>
                        <button onClick={() => updateCart(item.productId, item.quantity + 1)} style={{ ...buttonBase, padding: '8px 12px' }}>+</button>
                      </div>
                      <strong>{formatCurrency(Number(item.product.price) * item.quantity)}</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ marginTop: 16, display: 'grid', gap: 12 }}>
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nome do cliente (opcional)"
                style={{ width: '100%', borderRadius: 12, border: '1px solid #2a354b', padding: '12px 14px', background: '#0f131c', color: '#fff' }}
              />
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Observações do pedido (opcional)"
                rows={4}
                style={{ width: '100%', borderRadius: 12, border: '1px solid #2a354b', padding: '12px 14px', background: '#0f131c', color: '#fff', resize: 'vertical' }}
              />
            </div>

            <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: '#a9b3c5' }}>Total do carrinho</span>
              <strong style={{ fontSize: 20 }}>{formatCurrency(cartTotal)}</strong>
            </div>

            <button
              onClick={handleSubmitOrder}
              disabled={submitting || !cartItems.length}
              style={{
                ...buttonBase,
                width: '100%',
                marginTop: 16,
                background: submitting || !cartItems.length ? '#3b4557' : '#2d6cdf',
                color: '#fff',
                opacity: submitting || !cartItems.length ? 0.8 : 1,
              }}
            >
              {submitting ? 'Enviando pedido...' : 'Enviar pedido'}
            </button>
          </section>

          <section style={surface}>
            <h2 style={{ marginTop: 0 }}>Fechamento</h2>
            <p style={{ color: '#a9b3c5' }}>Quando quiser finalizar, peça a conta direto pelo celular.</p>
            <button
              onClick={handleBillRequest}
              disabled={askingBill || data.billRequest?.status === 'REQUESTED'}
              style={{
                ...buttonBase,
                width: '100%',
                background: askingBill || data.billRequest?.status === 'REQUESTED' ? '#3b4557' : '#f6c667',
                color: '#111827',
              }}
            >
              {data.billRequest?.status === 'REQUESTED'
                ? 'Conta já solicitada'
                : askingBill
                  ? 'Solicitando...'
                  : 'Pedir conta'}
            </button>
          </section>

          {message ? (
            <section style={{ ...surface, borderColor: '#2d6cdf' }}>
              <strong>Atualização</strong>
              <p style={{ color: '#d7e3ff', marginBottom: 0 }}>{message}</p>
            </section>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
