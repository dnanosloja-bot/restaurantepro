export const metadata = {
  title: 'RestaurantePro SaaS',
  description: 'Sistema profissional para restaurantes, bares e hamburguerias.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, fontFamily: 'Arial, sans-serif', background: '#0b0e13', color: '#fff' }}>
        {children}
      </body>
    </html>
  );
}
