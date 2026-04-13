'use client';

import { useEffect, useMemo, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch } from '../../../lib/auth';

const card = { background: 'linear-gradient(180deg, #131823 0%, #0f1420 100%)', border: '1px solid #1d2635', borderRadius: 22, padding: 20, boxShadow: '0 20px 40px rgba(0,0,0,0.25)' };
const input = { borderRadius: 12, border: '1px solid #2a354b', padding: '14px 16px', background: '#0f131c', color: '#fff' };
const btn = { border: 'none', borderRadius: 12, padding: '12px 14px', fontWeight: 800, cursor: 'pointer', background: '#2d6cdf', color: '#fff' };
const subtleBtn = { ...btn, background: '#334155' };
const dangerBtn = { ...btn, background: '#7f1d1d' };
const money = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v || 0));
const dateTime = (v) => v ? new Date(v).toLocaleString('pt-BR') : '—';
const dateOnly = (v) => v ? new Date(v).toLocaleDateString('pt-BR') : '—';

const badgeMap = {
  ACTIVE: { label: 'Ativa', bg: '#052e16', color: '#86efac' },
  ATIVA: { label: 'Ativa', bg: '#052e16', color: '#86efac' },
  TESTE: { label: 'Teste', bg: '#3f2a05', color: '#fcd34d' },
  TRIAL: { label: 'Teste', bg: '#3f2a05', color: '#fcd34d' },
  OVERDUE: { label: 'Vencida', bg: '#3f0a0a', color: '#fca5a5' },
  VENCIDA: { label: 'Vencida', bg: '#3f0a0a', color: '#fca5a5' },
  BLOQUEADA: { label: 'Bloqueada', bg: '#1f2937', color: '#e5e7eb' },
  SUSPENDED: { label: 'Suspensa', bg: '#3f0a0a', color: '#fca5a5' },
  CANCELED: { label: 'Cancelada', bg: '#431407', color: '#fdba74' },
  EXCLUIDA: { label: 'Excluída', bg: '#3b0826', color: '#f9a8d4' },
};

function StatusBadge({ status }) {
  const style = badgeMap[String(status || '').toUpperCase()] || { label: status || 'Sem status', bg: '#0f172a', color: '#cbd5e1' };
  return <span style={{ background: style.bg, color: style.color, padding: '6px 10px', borderRadius: 999, fontSize: 12, fontWeight: 800 }}>{style.label}</span>;
}

function EmptyValue({ value, fallback = '—' }) {
  return value ? value : <span style={{ color: '#6b7280' }}>{fallback}</span>;
}

export default function MasterPage() {
  const [overview, setOverview] = useState({ metrics: {}, companies: [] });
  const [companies, setCompanies] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [planForm, setPlanForm] = useState({ planName: 'Pro', monthlyFee: '149.90' });

  async function loadOverview() {
    const json = await apiFetch('/api/admin/master/overview');
    setOverview(json);
  }

  async function loadCompanies(params = {}) {
    const qs = new URLSearchParams();
    if (params.search ?? search) qs.set('search', params.search ?? search);
    if (params.status ?? statusFilter) qs.set('status', params.status ?? statusFilter);
    const json = await apiFetch(`/api/admin/master/companies${qs.toString() ? `?${qs}` : ''}`);
    setCompanies(json.companies || []);
    const nextSelected = selectedId && (json.companies || []).some((item) => item.id === selectedId)
      ? selectedId
      : json.companies?.[0]?.id || '';
    setSelectedId(nextSelected);
    return nextSelected;
  }

  async function loadDetail(companyId) {
    if (!companyId) {
      setDetail(null);
      setEditForm(null);
      return;
    }
    const json = await apiFetch(`/api/admin/master/companies/${companyId}`);
    setDetail(json);
    setEditForm({
      name: json.company.name || '',
      phone: json.company.phone || '',
      billingEmail: json.company.billingEmail || '',
      document: json.company.document || '',
      subdomain: json.company.subdomain || '',
      status: json.company.status || 'ACTIVE',
      maxTables: String(json.company.maxTables || 50),
      logoUrl: json.company.logoUrl || '',
      primaryColor: json.company.primaryColor || '#2d6cdf',
      accentColor: json.company.accentColor || '#111827',
      address: json.company.address || '',
      city: json.company.city || '',
      state: json.company.state || '',
      zipCode: json.company.zipCode || '',
    });
    if (json.company.subscription) {
      setPlanForm({ planName: json.company.subscription.planName || 'Pro', monthlyFee: String(json.company.subscription.monthlyFee || '149.90') });
    }
  }

  async function refreshAll(preferredId = selectedId) {
    setLoading(true);
    try {
      await loadOverview();
      const id = await loadCompanies();
      await loadDetail(preferredId || id);
      setError('');
    } catch (err) {
      setError(err.message || 'Não foi possível carregar o Master SaaS.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshAll();
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    loadDetail(selectedId).catch((err) => setError(err.message || 'Falha ao carregar detalhes da empresa.'));
  }, [selectedId]);

  const metricCards = useMemo(() => ([
    ['Empresas', overview.metrics?.companies || 0],
    ['Ativas', overview.metrics?.activeCompanies || 0],
    ['Em teste', overview.metrics?.trialCompanies || 0],
    ['Bloqueadas', overview.metrics?.blockedCompanies || 0],
    ['Vencidas', overview.metrics?.overdueCompanies || 0],
    ['MRR estimado', money(overview.metrics?.monthlyRevenue || 0)],
  ]), [overview]);

  async function applyFilters(e) {
    e?.preventDefault?.();
    setLoading(true);
    try {
      const id = await loadCompanies({ search, status: statusFilter });
      await loadDetail(id);
      setError('');
    } catch (err) {
      setError(err.message || 'Não foi possível filtrar empresas.');
    } finally {
      setLoading(false);
    }
  }

  async function saveCompany(e) {
    e.preventDefault();
    if (!selectedId || !editForm) return;
    setSaving(true);
    try {
      await apiFetch(`/api/admin/master/companies/${selectedId}`, { method: 'PUT', body: JSON.stringify({ ...editForm, maxTables: Number(editForm.maxTables || 0) }) });
      setMessage('Empresa atualizada com sucesso.');
      await refreshAll(selectedId);
    } catch (err) {
      setError(err.message || 'Não foi possível salvar a empresa.');
    } finally {
      setSaving(false);
    }
  }

  async function blockCompany() {
    if (!selectedId) return;
    const reason = window.prompt('Motivo do bloqueio:', detail?.company?.blockedReason || 'Bloqueio manual pelo master.') || 'Bloqueio manual pelo master.';
    setSaving(true);
    try {
      await apiFetch(`/api/admin/master/companies/${selectedId}/block`, { method: 'POST', body: JSON.stringify({ reason }) });
      setMessage('Empresa bloqueada com sucesso.');
      await refreshAll(selectedId);
    } catch (err) {
      setError(err.message || 'Não foi possível bloquear a empresa.');
    } finally {
      setSaving(false);
    }
  }

  async function unblockCompany() {
    if (!selectedId) return;
    setSaving(true);
    try {
      await apiFetch(`/api/admin/master/companies/${selectedId}/unblock`, { method: 'POST' });
      setMessage('Empresa desbloqueada com sucesso.');
      await refreshAll(selectedId);
    } catch (err) {
      setError(err.message || 'Não foi possível desbloquear a empresa.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteCompany() {
    if (!selectedId) return;
    if (!window.confirm('Deseja excluir logicamente esta empresa? O histórico será preservado.')) return;
    setSaving(true);
    try {
      await apiFetch(`/api/admin/master/companies/${selectedId}/delete`, { method: 'POST' });
      setMessage('Empresa excluída logicamente com sucesso.');
      await refreshAll('');
    } catch (err) {
      setError(err.message || 'Não foi possível excluir a empresa.');
    } finally {
      setSaving(false);
    }
  }

  async function changePlan() {
    if (!selectedId) return;
    setSaving(true);
    try {
      await apiFetch(`/api/admin/master/companies/${selectedId}/change-plan`, { method: 'POST', body: JSON.stringify({ planName: planForm.planName, monthlyFee: Number(planForm.monthlyFee || 0) }) });
      setMessage('Plano atualizado com sucesso.');
      await refreshAll(selectedId);
    } catch (err) {
      setError(err.message || 'Não foi possível alterar o plano.');
    } finally {
      setSaving(false);
    }
  }

  async function renewSubscription() {
    if (!selectedId) return;
    const days = Number(window.prompt('Renovar por quantos dias?', '30') || '30');
    if (!days || days < 1) return;
    setSaving(true);
    try {
      await apiFetch(`/api/admin/master/companies/${selectedId}/renew`, { method: 'POST', body: JSON.stringify({ days }) });
      setMessage('Assinatura renovada com sucesso.');
      await refreshAll(selectedId);
    } catch (err) {
      setError(err.message || 'Não foi possível renovar a assinatura.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell title="Master SaaS" subtitle="Gestão das empresas assinantes">
      {message ? <div style={{ ...card, marginBottom: 16, color: '#bbf7d0' }}>{message}</div> : null}
      {error ? <div style={{ ...card, marginBottom: 16, color: '#fecaca' }}>{error}</div> : null}

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
        {metricCards.map(([label, value]) => (
          <div key={label} style={card}>
            <div style={{ color: '#8fa3c7', marginBottom: 8 }}>{label}</div>
            <strong style={{ fontSize: 28 }}>{value}</strong>
          </div>
        ))}
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'minmax(420px, 1.15fr) minmax(360px, 0.85fr)', gap: 18, marginTop: 18, alignItems: 'start' }}>
        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
            <div>
              <h2 style={{ margin: 0 }}>Empresas</h2>
              <div style={{ color: '#8fa3c7', marginTop: 6 }}>Edite, bloqueie, renove e gerencie os clientes sem mexer no restante do sistema.</div>
            </div>
            <a href="/comecar" style={{ ...btn, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>Nova empresa</a>
          </div>

          <form onSubmit={applyFilters} style={{ display: 'grid', gridTemplateColumns: 'minmax(180px, 1fr) 180px auto', gap: 10, marginBottom: 14 }}>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar nome, e-mail, telefone..." style={input} />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={input}>
              <option value="">Todos os status</option>
              <option value="ACTIVE">Ativa</option>
              <option value="TESTE">Teste</option>
              <option value="BLOQUEADA">Bloqueada</option>
              <option value="VENCIDA">Vencida</option>
              <option value="EXCLUIDA">Excluída</option>
            </select>
            <button style={btn}>Filtrar</button>
          </form>

          <div style={{ display: 'grid', gap: 10, maxHeight: 820, overflow: 'auto', paddingRight: 4 }}>
            {companies.map((company) => (
              <button key={company.id} onClick={() => setSelectedId(company.id)} style={{ textAlign: 'left', border: company.id === selectedId ? '1px solid #3b82f6' : '1px solid #1f2937', borderRadius: 18, background: company.id === selectedId ? '#10192a' : '#0f131c', padding: 16, color: '#fff', cursor: 'pointer' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <strong style={{ fontSize: 18 }}>{company.name}</strong>
                    <div style={{ color: '#9ca3af', marginTop: 6 }}><EmptyValue value={company.billingEmail} fallback="Sem e-mail" /> • <EmptyValue value={company.phone} fallback="Sem telefone" /></div>
                    <div style={{ color: '#64748b', marginTop: 6 }}>{company.subdomain || company.slug} • {company.tables}/{company.maxTables || 0} mesas • {company.users} usuários</div>
                  </div>
                  <div style={{ textAlign: 'right', minWidth: 150 }}>
                    <StatusBadge status={company.status} />
                    <div style={{ marginTop: 10, color: '#dbeafe', fontWeight: 700 }}>{company.subscription?.planName || 'Sem plano'}</div>
                    <div style={{ color: '#93c5fd', marginTop: 4 }}>{money(company.subscription?.monthlyFee || 0)}</div>
                    <div style={{ color: '#94a3b8', marginTop: 4 }}>Vence: {dateOnly(company.subscription?.dueDate)}</div>
                  </div>
                </div>
              </button>
            ))}
            {!companies.length && !loading ? <div style={{ color: '#94a3b8' }}>Nenhuma empresa encontrada.</div> : null}
          </div>
        </div>

        <div style={{ display: 'grid', gap: 18 }}>
          <div style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
              <div>
                <h2 style={{ margin: 0 }}>{detail?.company?.name || 'Selecione uma empresa'}</h2>
                <div style={{ color: '#8fa3c7', marginTop: 6 }}>{detail?.company?.subdomain || detail?.company?.slug || 'Sem subdomínio'}</div>
              </div>
              {detail?.company ? <StatusBadge status={detail.company.status} /> : null}
            </div>

            {detail?.company ? (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 10, marginBottom: 14 }}>
                  <div style={{ background: '#0f131c', borderRadius: 16, padding: 12 }}><div style={{ color: '#8fa3c7' }}>Plano</div><strong>{detail.company.subscription?.planName || 'Sem plano'}</strong></div>
                  <div style={{ background: '#0f131c', borderRadius: 16, padding: 12 }}><div style={{ color: '#8fa3c7' }}>Mensalidade</div><strong>{money(detail.company.subscription?.monthlyFee || 0)}</strong></div>
                  <div style={{ background: '#0f131c', borderRadius: 16, padding: 12 }}><div style={{ color: '#8fa3c7' }}>Vencimento</div><strong>{dateOnly(detail.company.subscription?.dueDate)}</strong></div>
                  <div style={{ background: '#0f131c', borderRadius: 16, padding: 12 }}><div style={{ color: '#8fa3c7' }}>Último acesso</div><strong>{dateTime(detail.company.lastAccessAt)}</strong></div>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {detail.company.isBlocked || detail.company.status === 'BLOQUEADA' ? (
                    <button onClick={unblockCompany} disabled={saving} style={btn}>Desbloquear</button>
                  ) : (
                    <button onClick={blockCompany} disabled={saving} style={{ ...btn, background: '#b45309' }}>Bloquear</button>
                  )}
                  <button onClick={renewSubscription} disabled={saving} style={subtleBtn}>Renovar</button>
                  <button onClick={changePlan} disabled={saving} style={subtleBtn}>Salvar plano</button>
                  <button onClick={deleteCompany} disabled={saving} style={dangerBtn}>Excluir lógico</button>
                </div>
              </>
            ) : <div style={{ color: '#94a3b8' }}>Selecione uma empresa na lista para ver os detalhes.</div>}
          </div>

          {detail?.company && editForm ? (
            <form onSubmit={saveCompany} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
                <h2 style={{ margin: 0 }}>Editar empresa</h2>
                <div style={{ color: '#8fa3c7' }}>As alterações aqui não mexem no restante do sistema já pronto.</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 12 }}>
                <input value={editForm.name} onChange={(e) => setEditForm((c) => ({ ...c, name: e.target.value }))} placeholder="Nome da empresa" style={input} />
                <input value={editForm.phone} onChange={(e) => setEditForm((c) => ({ ...c, phone: e.target.value }))} placeholder="Telefone" style={input} />
                <input value={editForm.billingEmail} onChange={(e) => setEditForm((c) => ({ ...c, billingEmail: e.target.value }))} placeholder="E-mail financeiro" style={input} />
                <input value={editForm.document} onChange={(e) => setEditForm((c) => ({ ...c, document: e.target.value }))} placeholder="CNPJ/CPF" style={input} />
                <input value={editForm.subdomain} onChange={(e) => setEditForm((c) => ({ ...c, subdomain: e.target.value }))} placeholder="Subdomínio" style={input} />
                <select value={editForm.status} onChange={(e) => setEditForm((c) => ({ ...c, status: e.target.value }))} style={input}>
                  <option value="ACTIVE">Ativa</option>
                  <option value="TESTE">Teste</option>
                  <option value="VENCIDA">Vencida</option>
                  <option value="BLOQUEADA">Bloqueada</option>
                  <option value="CANCELED">Cancelada</option>
                </select>
                <input value={editForm.maxTables} onChange={(e) => setEditForm((c) => ({ ...c, maxTables: e.target.value }))} placeholder="Limite de mesas" type="number" style={input} />
                <input value={editForm.logoUrl} onChange={(e) => setEditForm((c) => ({ ...c, logoUrl: e.target.value }))} placeholder="Logo URL" style={input} />
                <input value={editForm.primaryColor} onChange={(e) => setEditForm((c) => ({ ...c, primaryColor: e.target.value }))} placeholder="#2d6cdf" style={input} />
                <input value={editForm.accentColor} onChange={(e) => setEditForm((c) => ({ ...c, accentColor: e.target.value }))} placeholder="#111827" style={input} />
                <input value={editForm.address} onChange={(e) => setEditForm((c) => ({ ...c, address: e.target.value }))} placeholder="Endereço" style={input} />
                <input value={editForm.city} onChange={(e) => setEditForm((c) => ({ ...c, city: e.target.value }))} placeholder="Cidade" style={input} />
                <input value={editForm.state} onChange={(e) => setEditForm((c) => ({ ...c, state: e.target.value }))} placeholder="Estado" style={input} />
                <input value={editForm.zipCode} onChange={(e) => setEditForm((c) => ({ ...c, zipCode: e.target.value }))} placeholder="CEP" style={input} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px', gap: 12, marginTop: 12 }}>
                <input value={planForm.planName} onChange={(e) => setPlanForm((c) => ({ ...c, planName: e.target.value }))} placeholder="Plano" style={input} />
                <input value={planForm.monthlyFee} onChange={(e) => setPlanForm((c) => ({ ...c, monthlyFee: e.target.value }))} placeholder="Mensalidade" type="number" step="0.01" style={input} />
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                <button disabled={saving} style={btn}>{saving ? 'Salvando...' : 'Salvar empresa'}</button>
                <button type="button" disabled={saving} onClick={changePlan} style={subtleBtn}>Aplicar plano</button>
                <button type="button" disabled={saving} onClick={() => loadDetail(selectedId)} style={subtleBtn}>Recarregar</button>
              </div>
            </form>
          ) : null}

          {detail?.company ? (
            <div style={card}>
              <h2 style={{ marginTop: 0 }}>Visão operacional</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 10, marginBottom: 14 }}>
                <div style={{ background: '#0f131c', borderRadius: 16, padding: 12 }}><div style={{ color: '#8fa3c7' }}>Pedidos no mês</div><strong>{detail.usage?.ordersThisMonth || 0}</strong></div>
                <div style={{ background: '#0f131c', borderRadius: 16, padding: 12 }}><div style={{ color: '#8fa3c7' }}>Faturamento no sistema</div><strong>{money(detail.usage?.revenueMonth || 0)}</strong></div>
                <div style={{ background: '#0f131c', borderRadius: 16, padding: 12 }}><div style={{ color: '#8fa3c7' }}>Ticket médio</div><strong>{money(detail.usage?.ticketAverage || 0)}</strong></div>
              </div>

              <h3>Usuários</h3>
              <div style={{ display: 'grid', gap: 8, marginBottom: 14 }}>
                {(detail.users || []).slice(0, 5).map((user) => (
                  <div key={user.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, background: '#0f131c', borderRadius: 14, padding: 12 }}>
                    <div>
                      <strong>{user.name}</strong>
                      <div style={{ color: '#94a3b8' }}>{user.email} • {user.role}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ color: user.active ? '#86efac' : '#fca5a5' }}>{user.active ? 'Ativo' : 'Inativo'}</div>
                      <div style={{ color: '#64748b' }}>{dateTime(user.lastAccessAt)}</div>
                    </div>
                  </div>
                ))}
              </div>

              <h3>Auditoria recente</h3>
              <div style={{ display: 'grid', gap: 8 }}>
                {(detail.auditLogs || []).slice(0, 6).map((log) => (
                  <div key={log.id} style={{ background: '#0f131c', borderRadius: 14, padding: 12 }}>
                    <strong>{log.action}</strong>
                    <div style={{ color: '#aab8d4', marginTop: 6 }}>{log.description || 'Sem descrição'}</div>
                    <div style={{ color: '#64748b', marginTop: 4 }}>{dateTime(log.createdAt)}</div>
                  </div>
                ))}
                {!detail.auditLogs?.length ? <div style={{ color: '#94a3b8' }}>Sem logs ainda.</div> : null}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </AdminShell>
  );
}
