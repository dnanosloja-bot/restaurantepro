'use client';

import { useEffect, useState } from 'react';
import { apiFetch, clearAuth, getStoredUser, getToken } from '../lib/auth';

const shell = { maxWidth: 1280, margin: '0 auto', padding: 32 };
const navCard = { background: 'linear-gradient(180deg, #131823 0%, #0f1420 100%)', border: '1px solid #1d2635', borderRadius: 22, padding: 18, boxShadow: '0 20px 40px rgba(0,0,0,0.25)' };

export default function AdminShell({ title, subtitle, children }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);

  useEffect(() => {
    const token = getToken();
    const storedUser = getStoredUser();
    if (!token || !storedUser) {
      window.location.href = '/login';
      return;
    }
    setUser(storedUser);
    apiFetch('/api/admin/company-settings').then((json) => setCompany(json.company)).catch(() => {});
    setReady(true);
  }, []);

  if (!ready) return <main style={shell}><div style={navCard}>Carregando painel...</div></main>;

  const primaryColor = company?.primaryColor || '#2d6cdf';
  const accentColor = company?.accentColor || '#111827';

  return (
    <main style={shell}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'center', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {company?.logoUrl ? <img src={company.logoUrl} alt={company.name} style={{ width: 54, height: 54, objectFit: 'cover', borderRadius: 14, border: `2px solid ${primaryColor}` }} /> : <div style={{ width: 54, height: 54, borderRadius: 14, display: 'grid', placeItems: 'center', background: primaryColor, fontWeight: 800 }}>RP</div>}
          <div>
            <div style={{ color: '#8fa3c7', textTransform: 'uppercase', fontSize: 13, fontWeight: 700 }}>{subtitle || 'Painel administrativo'}</div>
            <h1 style={{ margin: '8px 0 0 0', fontSize: 42 }}>{title}</h1>
            {user ? <div style={{ color: '#a9b3c5', marginTop: 10 }}>{company?.name || user.company?.name} • {user.name} • {user.role}</div> : null}
          </div>
        </div>
        <button onClick={() => { clearAuth(); window.location.href = '/login'; }} style={{ border: '1px solid #2a354b', background: accentColor, color: '#fff', borderRadius: 12, padding: '12px 16px', cursor: 'pointer' }}>Sair</button>
      </div>

      <section style={{ ...navCard, marginBottom: 20, borderColor: primaryColor + '55' }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {[
            ['/admin', 'Dashboard'],
            ['/admin/mesas', 'Mesas'],
            ['/admin/cozinha', 'Cozinha'],
            ['/admin/caixa', 'Caixa'],
            ['/admin/cardapio', 'Cardápio'],
            ['/admin/qrcodes', 'QR Codes'],
            ['/admin/relatorios', 'Relatórios'],
            ['/admin/usuarios', 'Usuários'],
            ['/admin/configuracoes', 'Configurações'],
            ['/admin/master', 'Master SaaS'],
          ].map(([href, label]) => (
            <a key={href} href={href} style={{ color: '#9fb6ff', textDecoration: 'none' }}>{label}</a>
          ))}
        </div>
      </section>

      {children}
    </main>
  );
}
