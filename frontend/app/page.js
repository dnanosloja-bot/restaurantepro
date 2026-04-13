const card = {
  background: 'linear-gradient(180deg, #131823 0%, #0f1420 100%)',
  border: '1px solid #1d2635',
  borderRadius: 22,
  padding: 24,
  boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
};

const pill = {
  display: 'inline-flex',
  padding: '8px 12px',
  borderRadius: 999,
  background: 'rgba(74, 129, 255, 0.16)',
  color: '#a8c1ff',
  fontWeight: 700,
  fontSize: 13,
  letterSpacing: 0.3,
};

export default function HomePage() {
  return (
    <main style={{ maxWidth: 1200, margin: '0 auto', padding: 32 }}>
      <section style={{ padding: '42px 0 26px 0' }}>
        <span style={pill}>RestaurantePro V8</span>
        <h1 style={{ fontSize: 54, marginBottom: 12, marginTop: 16 }}>Sistema SaaS profissional para restaurantes, bares e hamburguerias</h1>
        <p style={{ fontSize: 18, color: '#b6c0d1', maxWidth: 820, lineHeight: 1.6 }}>
          QR Code por mesa, carrinho, pedido da mesa, cozinha, painel visual das mesas, caixa, login, cadastro de cardápio, QR Codes, relatórios, fotos no cardápio do cliente, comprovante com itens consumidos, dashboard master SaaS e onboarding com assinatura via Asaas.
        </p>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        {[
          ['Login por empresa', 'Painel com acesso protegido para o estabelecimento.'],
          ['Cadastro de cardápio', 'Crie categorias e produtos pelo painel.'],
          ['QR Code por mesa', 'Cliente pede direto do celular.'],
          ['Relatórios', 'Receita, ticket médio e produtos mais vendidos.'],
          ['Usuários e permissões', 'Cadastre caixa, cozinha e atendentes.'],
          ['Base SaaS', 'Estrutura ideal para vender por mensalidade.'],
        ].map(([title, desc]) => (
          <div key={title} style={card}>
            <h3 style={{ marginTop: 0, fontSize: 22 }}>{title}</h3>
            <p style={{ color: '#a9b3c5', lineHeight: 1.7 }}>{desc}</p>
          </div>
        ))}
      </section>

      <section style={{ ...card, marginTop: 22 }}>
        <h2 style={{ marginTop: 0 }}>Acessos rápidos</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          {[
            ['/login', 'Entrar no painel'],
            ['/comecar', 'Cadastrar empresa'],
            ['/m/demo-mesa-1', 'Mesa demo do cliente'],
            ['/admin', 'Painel principal'],
            ['/admin/cardapio', 'Cadastro de cardápio'],
            ['/admin/qrcodes', 'QR Codes'],
            ['/admin/master', 'Master SaaS'],
          ].map(([href, label]) => (
            <a key={href} href={href} style={{ ...card, textDecoration: 'none', color: '#fff', padding: 18 }}>
              <strong style={{ display: 'block', marginBottom: 8 }}>{label}</strong>
              <span style={{ color: '#8fa3c7' }}>{href}</span>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
