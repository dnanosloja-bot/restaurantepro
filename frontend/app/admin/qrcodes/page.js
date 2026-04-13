'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch } from '../../../lib/auth';

const card = { background: 'linear-gradient(180deg, #131823 0%, #0f1420 100%)', border: '1px solid #1d2635', borderRadius: 22, padding: 20, boxShadow: '0 20px 40px rgba(0,0,0,0.25)' };

export default function QrCodesPage() {
  const [tables, setTables] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/admin/qrcodes')
      .then((data) => setTables(data.tables || []))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <AdminShell title="QR Codes por mesa" subtitle="Prontos para imprimir ou expor">
      {error ? <div style={card}>{error}</div> : null}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 16 }}>
        {tables.map((table) => (
          <div key={table.id} style={card}>
            <h2 style={{ marginTop: 0 }}>{table.name}</h2>
            <img src={table.image} alt={table.name} style={{ width: '100%', borderRadius: 16, background: '#fff', padding: 12 }} />
            <div style={{ color: '#8fa3c7', marginTop: 12, wordBreak: 'break-all' }}>{table.url}</div>
          </div>
        ))}
      </section>
    </AdminShell>
  );
}
