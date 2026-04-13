import { prisma } from '../prisma.js';

async function main() {
  let company = await prisma.company.findUnique({ where: { slug: 'demo-burger' } });

  if (!company) {
    company = await prisma.company.create({
      data: {
        name: 'Demo Burger House',
        slug: 'demo-burger',
        phone: '(35) 99999-9999',
        categories: {
          create: [
            { name: 'Hambúrgueres', sortOrder: 1, sector: 'CHAPA' },
            { name: 'Bebidas', sortOrder: 2, sector: 'BAR' },
            { name: 'Porções', sortOrder: 3, sector: 'COZINHA' },
          ],
        },
      },
    });
  }

  const existingSubscription = await prisma.subscription.findFirst({ where: { companyId: company.id } });
  if (!existingSubscription) {
    await prisma.subscription.create({
      data: {
        companyId: company.id,
        planName: 'Premium',
        monthlyFee: 249.9,
        status: 'ACTIVE',
        dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 15),
      },
    });
  }

  const existingUser = await prisma.user.findUnique({ where: { email: 'admin@demo.com' } });
  if (!existingUser) {
    await prisma.user.create({
      data: {
        companyId: company.id,
        name: 'Administrador Demo',
        email: 'admin@demo.com',
        password: '1234',
        role: 'ADMIN',
      },
    });
  }

  const tableCount = await prisma.table.count({ where: { companyId: company.id } });
  if (!tableCount) {
    await prisma.table.createMany({
      data: Array.from({ length: 10 }).map((_, i) => ({
        number: i + 1,
        name: `Mesa ${i + 1}`,
        qrToken: `demo-mesa-${i + 1}`,
        companyId: company.id,
      })),
    });
  }

  const categories = await prisma.category.findMany({ where: { companyId: company.id } });
  if (!categories.length) {
    await prisma.category.createMany({
      data: [
        { companyId: company.id, name: 'Hambúrgueres', sortOrder: 1, sector: 'CHAPA' },
        { companyId: company.id, name: 'Bebidas', sortOrder: 2, sector: 'BAR' },
        { companyId: company.id, name: 'Porções', sortOrder: 3, sector: 'COZINHA' },
      ],
    });
  }

  const allCategories = await prisma.category.findMany({ where: { companyId: company.id } });
  const productCount = await prisma.product.count({ where: { companyId: company.id } });
  if (!productCount) {
    const burger = allCategories.find((c) => c.name === 'Hambúrgueres');
    const drinks = allCategories.find((c) => c.name === 'Bebidas');
    const sides = allCategories.find((c) => c.name === 'Porções');

    await prisma.product.createMany({
      data: [
        { companyId: company.id, categoryId: burger.id, name: 'Smash Clássico', description: 'Pão, carne, queijo e molho especial.', price: 28.9, imageUrl: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%238b1e1e%22/%3E%3Crect%20x%3D%2220%22%20y%3D%2220%22%20width%3D%22600%22%20height%3D%22380%22%20rx%3D%2226%22%20fill%3D%22%23111827%22%20opacity%3D%220.25%22/%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2248%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23ffffff%22%20font-family%3D%22Arial%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%3ESmash%20Cl%C3%A1ssico%3C/text%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2263%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23dbeafe%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%3EFoto%20demo%20do%20produto%3C/text%3E%3C/svg%3E" },
        { companyId: company.id, categoryId: burger.id, name: 'Bacon House', description: 'Hambúrguer com bacon crocante e cheddar.', price: 34.9, imageUrl: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%235b2a1b%22/%3E%3Crect%20x%3D%2220%22%20y%3D%2220%22%20width%3D%22600%22%20height%3D%22380%22%20rx%3D%2226%22%20fill%3D%22%23111827%22%20opacity%3D%220.25%22/%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2248%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23ffffff%22%20font-family%3D%22Arial%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%3EBacon%20House%3C/text%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2263%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23dbeafe%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%3EFoto%20demo%20do%20produto%3C/text%3E%3C/svg%3E" },
        { companyId: company.id, categoryId: drinks.id, name: 'Refrigerante Lata', description: '350ml', price: 6.5, imageUrl: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%230f766e%22/%3E%3Crect%20x%3D%2220%22%20y%3D%2220%22%20width%3D%22600%22%20height%3D%22380%22%20rx%3D%2226%22%20fill%3D%22%23111827%22%20opacity%3D%220.25%22/%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2248%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23ffffff%22%20font-family%3D%22Arial%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%3ERefrigerante%20Lata%3C/text%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2263%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23dbeafe%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%3EFoto%20demo%20do%20produto%3C/text%3E%3C/svg%3E" },
        { companyId: company.id, categoryId: drinks.id, name: 'Suco Natural', description: 'Copo 400ml', price: 9.9, imageUrl: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23ea580c%22/%3E%3Crect%20x%3D%2220%22%20y%3D%2220%22%20width%3D%22600%22%20height%3D%22380%22%20rx%3D%2226%22%20fill%3D%22%23111827%22%20opacity%3D%220.25%22/%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2248%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23ffffff%22%20font-family%3D%22Arial%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%3ESuco%20Natural%3C/text%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2263%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23dbeafe%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%3EFoto%20demo%20do%20produto%3C/text%3E%3C/svg%3E" },
        { companyId: company.id, categoryId: sides.id, name: 'Batata Frita', description: 'Porção média', price: 18.0, imageUrl: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23b45309%22/%3E%3Crect%20x%3D%2220%22%20y%3D%2220%22%20width%3D%22600%22%20height%3D%22380%22%20rx%3D%2226%22%20fill%3D%22%23111827%22%20opacity%3D%220.25%22/%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2248%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23ffffff%22%20font-family%3D%22Arial%22%20font-size%3D%2244%22%20font-weight%3D%22700%22%3EBatata%20Frita%3C/text%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2263%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%23dbeafe%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%3EFoto%20demo%20do%20produto%3C/text%3E%3C/svg%3E" },
      ],
    });
  }

  console.log('Base demo pronta.');
  console.log('Login demo: admin@demo.com / 1234');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
