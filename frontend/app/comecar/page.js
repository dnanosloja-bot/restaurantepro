'use client';

import { useState } from 'react';
import { API_URL, saveAuth } from '../../lib/auth';

const card = {
  background: 'linear-gradient(180deg, #131823 0%, #0f1420 100%)',
  border: '1px solid #1d2635',
  borderRadius: 22,
  padding: 26,
  boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
};

export default function ComecarPage() {
  const [form, setForm] = useState({
    companyName: '',
    document: '',
    phone: '',
    billingEmail: '',
    adminName: '',
    adminEmail: '',
    password: '',
    planName: 'Pro',
    monthlyFee: '149.90',
    billingType: 'PIX',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(null);
    try {
      const res = await fetch(`${API_URL}/api/auth/register-company`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, monthlyFee: Number(form.monthlyFee) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Não foi possível cadastrar a empresa.');
      if (json.token && json.user) saveAuth(json.token, json.user);
      setSuccess(json);
    } catch (err) {
      setError(err.message || 'Erro ao cadastrar.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 1120, margin: '0 auto', padding: 24 }}>
      <section style={{ padding: '24px 0' }}>
        <div style={{ color: '#8fa3c7', textTransform: 'uppercase', fontSize: 13, fontWeight: 700 }}>Onboarding SaaS</div>
        <h1 style={{ fontSize: 46, margin: '8px 0 10px' }}>Criar empresa e gerar cobrança no Asaas</h1>
        <p style={{ color: '#a9b3c5', maxWidth: 760, lineHeight: 1.6 }}>
          Cadastre o restaurante, crie o usuário administrador e, se a API do Asaas estiver configurada no backend, o sistema já cria o cliente e a assinatura mensal.
        </p>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 18, alignItems: 'start' }}>
        <form onSubmit={submit} style={card}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>
            {[
              ['companyName', 'Nome do restaurante'],
              ['document', 'CPF/CNPJ'],
              ['phone', 'Telefone'],
              ['billingEmail', 'E-mail financeiro'],
              ['adminName', 'Nome do administrador'],
              ['adminEmail', 'E-mail do administrador'],
              ['password', 'Senha inicial'],
            ].map(([field, label]) => (
              <label key={field} style={{ display: 'grid', gap: 8, color: '#dbe4f0' }}>
                <span>{label}</span>
                <input
                  type={field === 'password' ? 'password' : 'text'}
                  value={form[field]}
                  onChange={(e) => update(field, e.target.value)}
                  style={{ borderRadius: 12, border: '1px solid #2a354b', padding: '14px 16px', background: '#0f131c', color: '#fff' }}
                />
              </label>
            ))}

            <label style={{ display: 'grid', gap: 8, color: '#dbe4f0' }}>
              <span>Plano</span>
              <select value={form.planName} onChange={(e) => update('planName', e.target.value)} style={{ borderRadius: 12, border: '1px solid #2a354b', padding: '14px 16px', background: '#0f131c', color: '#fff' }}>
                <option value="Pro">Pro</option>
                <option value="Premium">Premium</option>
              </select>
            </label>
            <label style={{ display: 'grid', gap: 8, color: '#dbe4f0' }}>
              <span>Mensalidade</span>
              <input value={form.monthlyFee} onChange={(e) => update('monthlyFee', e.target.value)} style={{ borderRadius: 12, border: '1px solid #2a354b', padding: '14px 16px', background: '#0f131c', color: '#fff' }} />
            </label>
            <label style={{ display: 'grid', gap: 8, color: '#dbe4f0' }}>
              <span>Forma de cobrança</span>
              <select value={form.billingType} onChange={(e) => update('billingType', e.target.value)} style={{ borderRadius: 12, border: '1px solid #2a354b', padding: '14px 16px', background: '#0f131c', color: '#fff' }}>
                <option value="PIX">PIX</option>
                <option value="BOLETO">Boleto</option>
                <option value="UNDEFINED">Definir depois</option>
              </select>
            </label>
          </div>

          <button disabled={loading} style={{ marginTop: 16, border: 'none', borderRadius: 12, padding: '14px 18px', fontWeight: 800, cursor: 'pointer', background: '#2d6cdf', color: '#fff' }}>
            {loading ? 'Criando empresa...' : 'Criar empresa'}
          </button>

          {error ? <div style={{ color: '#ff8f5a', marginTop: 12 }}>{error}</div> : null}
        </form>

        <aside style={card}>
          <h2 style={{ marginTop: 0 }}>O que acontece ao cadastrar</h2>
          <div style={{ display: 'grid', gap: 12, color: '#a9b3c5', lineHeight: 1.65 }}>
            <div>• cria empresa, subdomínio interno e 10 mesas iniciais</div>
            <div>• cria usuário administrador e categorias base</div>
            <div>• cria assinatura local em modo trial</div>
            <div>• se o Asaas estiver configurado, cria cliente e assinatura remota</div>
          </div>

          {success ? (
            <div style={{ marginTop: 18, border: '1px solid #233048', borderRadius: 16, padding: 16, background: '#0f131c' }}>
              <strong style={{ display: 'block', marginBottom: 8 }}>Empresa criada com sucesso</strong>
              <div style={{ color: '#a9b3c5', lineHeight: 1.6 }}>Slug: {success.company?.slug}</div>
              <div style={{ color: '#a9b3c5', lineHeight: 1.6 }}>Subdomínio: {success.company?.subdomain}</div>
              {success.billing?.invoiceUrl ? (
                <a href={success.billing.invoiceUrl} target="_blank" style={{ display: 'inline-block', marginTop: 12, color: '#7dd3fc' }}>Abrir cobrança no Asaas</a>
              ) : (
                <div style={{ marginTop: 12, color: '#fcd34d' }}>Configure a chave do Asaas no backend para gerar a cobrança real.</div>
              )}
              <div style={{ marginTop: 12 }}>
                <a href="/admin" style={{ color: '#86efac' }}>Ir para o painel</a>
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
