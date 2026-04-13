'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch } from '../../../lib/auth';

const card = { background: 'linear-gradient(180deg, #131823 0%, #0f1420 100%)', border: '1px solid #1d2635', borderRadius: 22, padding: 20, boxShadow: '0 20px 40px rgba(0,0,0,0.25)' };
const input = { borderRadius: 12, border: '1px solid #2a354b', padding: '14px 16px', background: '#0f131c', color: '#fff' };
const actionBtn = { border: 'none', borderRadius: 12, padding: '14px 18px', fontWeight: 800, cursor: 'pointer', background: '#2d6cdf', color: '#fff' };

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ConfiguracoesPage() {
  const [form, setForm] = useState({ name: '', phone: '', logoUrl: '', primaryColor: '#2d6cdf', accentColor: '#111827' });
  const [message, setMessage] = useState('');

  useEffect(() => {
    apiFetch('/api/admin/company-settings').then((json) => {
      if (json.company) {
        setForm({
          name: json.company.name || '',
          phone: json.company.phone || '',
          logoUrl: json.company.logoUrl || '',
          primaryColor: json.company.primaryColor || '#2d6cdf',
          accentColor: json.company.accentColor || '#111827',
        });
      }
    }).catch((err) => setMessage(err.message));
  }, []);

  async function submit(e) {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/company-settings', { method: 'PATCH', body: JSON.stringify(form) });
      setMessage('Configurações salvas com sucesso.');
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function onFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const base64 = await toBase64(file);
    setForm((current) => ({ ...current, logoUrl: base64 }));
  }

  return (
    <AdminShell title="Configurações da empresa" subtitle="Marca, logo e cores">
      {message ? <div style={{ ...card, marginBottom: 16 }}>{message}</div> : null}
      <section style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 460px) minmax(0,1fr)', gap: 16 }}>
        <form onSubmit={submit} style={card}>
          <h2 style={{ marginTop: 0 }}>Identidade visual</h2>
          <div style={{ display: 'grid', gap: 12 }}>
            <input value={form.name} onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))} placeholder="Nome da empresa" style={input} />
            <input value={form.phone} onChange={(e) => setForm((c) => ({ ...c, phone: e.target.value }))} placeholder="Telefone" style={input} />
            <input value={form.logoUrl} onChange={(e) => setForm((c) => ({ ...c, logoUrl: e.target.value }))} placeholder="URL da logo ou upload abaixo" style={input} />
            <input type="file" accept="image/*" onChange={onFileChange} style={input} />
            <label style={{ display: 'grid', gap: 8 }}>
              <span>Cor principal</span>
              <input type="color" value={form.primaryColor} onChange={(e) => setForm((c) => ({ ...c, primaryColor: e.target.value }))} style={{ ...input, padding: 6, height: 48 }} />
            </label>
            <label style={{ display: 'grid', gap: 8 }}>
              <span>Cor de apoio</span>
              <input type="color" value={form.accentColor} onChange={(e) => setForm((c) => ({ ...c, accentColor: e.target.value }))} style={{ ...input, padding: 6, height: 48 }} />
            </label>
            <button style={actionBtn}>Salvar configurações</button>
          </div>
        </form>

        <div style={card}>
          <h2 style={{ marginTop: 0 }}>Prévia da marca</h2>
          <div style={{ background: form.accentColor, borderRadius: 24, padding: 24, border: `2px solid ${form.primaryColor}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              {form.logoUrl ? <img src={form.logoUrl} alt="Logo" style={{ width: 72, height: 72, borderRadius: 18, objectFit: 'cover', background: '#fff', padding: 4 }} /> : <div style={{ width: 72, height: 72, borderRadius: 18, display: 'grid', placeItems: 'center', background: form.primaryColor, fontWeight: 800, fontSize: 24 }}>RP</div>}
              <div>
                <div style={{ color: '#9fb6ff', textTransform: 'uppercase', fontSize: 12, fontWeight: 700 }}>Sua empresa</div>
                <h3 style={{ margin: '6px 0 0 0', fontSize: 32 }}>{form.name || 'RestaurantePro'}</h3>
                <div style={{ color: '#d1d5db', marginTop: 8 }}>{form.phone || 'Telefone do estabelecimento'}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
              <span style={{ background: form.primaryColor, color: '#fff', borderRadius: 999, padding: '10px 14px', fontWeight: 700 }}>Cor principal</span>
              <span style={{ background: '#fff', color: '#111827', borderRadius: 999, padding: '10px 14px', fontWeight: 700 }}>Visual premium</span>
            </div>
          </div>
        </div>
      </section>
    </AdminShell>
  );
}
