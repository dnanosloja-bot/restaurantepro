import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { createToken } from '../auth/token.js';
import { requireAuth } from '../auth/middleware.js';
import { createAsaasCustomer, createAsaasSubscription, getAsaasConfig } from '../lib/asaas.js';
import { slugify, uniqueSlug } from '../lib/slug.js';

const router = Router();

function serializeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    company: user.company ? { id: user.company.id, name: user.company.name, slug: user.company.slug, subdomain: user.company.subdomain } : null,
  };
}

function nextDueDate(days = 7) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

router.post('/login', async (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(4),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos.' });

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
    include: { company: true },
  });

  if (!user || !user.active || user.password !== parsed.data.password) {
    return res.status(401).json({ error: 'E-mail ou senha inválidos.' });
  }

  const token = createToken({ userId: user.id, companyId: user.companyId, role: user.role, ts: Date.now() });
  res.json({ ok: true, token, user: serializeUser(user) });
});

router.post('/register-company', async (req, res) => {
  const schema = z.object({
    companyName: z.string().trim().min(2).max(120),
    document: z.string().trim().min(11).max(18),
    phone: z.string().trim().min(8).max(20),
    billingEmail: z.string().email(),
    adminName: z.string().trim().min(2).max(100),
    adminEmail: z.string().email(),
    password: z.string().min(4).max(60),
    planName: z.string().trim().min(2).max(60).optional().default('Pro'),
    monthlyFee: z.coerce.number().positive().optional().default(149.9),
    billingType: z.enum(['PIX', 'BOLETO', 'UNDEFINED']).optional().default('PIX'),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos.', details: parsed.error.flatten() });

  const adminEmail = parsed.data.adminEmail.toLowerCase();
  const billingEmail = parsed.data.billingEmail.toLowerCase();
  const existingUser = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (existingUser) return res.status(409).json({ error: 'Já existe um usuário com esse e-mail.' });

  const baseSlug = slugify(parsed.data.companyName);
  const slug = await uniqueSlug(prisma, baseSlug, 'company', 'slug');
  const subdomain = await uniqueSlug(prisma, baseSlug, 'company', 'subdomain');

  try {
    const result = await prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          name: parsed.data.companyName,
          slug,
          subdomain,
          phone: parsed.data.phone,
          billingEmail,
          document: parsed.data.document,
          primaryColor: '#2d6cdf',
          accentColor: '#111827',
          status: 'TESTE',
          trialEndsAt: new Date(nextDueDate(7)),
          maxTables: 50,
        },
      });

      await tx.user.create({
        data: {
          name: parsed.data.adminName,
          email: adminEmail,
          password: parsed.data.password,
          role: 'ADMIN',
          companyId: company.id,
        },
      });

      await tx.table.createMany({
        data: Array.from({ length: 10 }).map((_, index) => ({
          number: index + 1,
          name: `Mesa ${index + 1}`,
          qrToken: `${slug}-mesa-${index + 1}`,
          companyId: company.id,
        })),
      });

      const categories = await Promise.all([
        tx.category.create({ data: { companyId: company.id, name: 'Entradas', sector: 'COZINHA', sortOrder: 1 } }),
        tx.category.create({ data: { companyId: company.id, name: 'Pratos', sector: 'CHAPA', sortOrder: 2 } }),
        tx.category.create({ data: { companyId: company.id, name: 'Bebidas', sector: 'BAR', sortOrder: 3 } }),
      ]);

      await tx.product.createMany({
        data: [
          { companyId: company.id, categoryId: categories[0].id, name: 'Porção da Casa', description: 'Produto inicial para editar.', price: 24.9 },
          { companyId: company.id, categoryId: categories[1].id, name: 'Prato Executivo', description: 'Produto inicial para editar.', price: 39.9 },
          { companyId: company.id, categoryId: categories[2].id, name: 'Refrigerante', description: 'Lata 350ml', price: 6.5 },
        ],
      });

      return { company };
    });

    let remote = { enabled: false };
    const asaasConfig = getAsaasConfig();
    if (asaasConfig.enabled) {
      const customer = await createAsaasCustomer({
        name: parsed.data.companyName,
        email: billingEmail,
        cpfCnpj: parsed.data.document.replace(/\D/g, ''),
        mobilePhone: parsed.data.phone.replace(/\D/g, ''),
      });

      const subscription = await createAsaasSubscription({
        customer: customer.id,
        billingType: parsed.data.billingType,
        value: parsed.data.monthlyFee,
        nextDueDate: nextDueDate(7),
        cycle: 'MONTHLY',
        description: `Plano ${parsed.data.planName} - RestaurantePro`,
        externalReference: result.company.id,
      });

      await prisma.company.update({ where: { id: result.company.id }, data: { asaasCustomerId: customer.id } });
      await prisma.subscription.create({
        data: {
          companyId: result.company.id,
          planName: parsed.data.planName,
          monthlyFee: parsed.data.monthlyFee,
          status: 'TRIAL',
          dueDate: new Date(subscription.nextDueDate || nextDueDate(7)),
          asaasSubscriptionId: subscription.id,
          billingType: subscription.billingType || parsed.data.billingType,
          checkoutUrl: subscription.invoiceUrl || subscription.bankSlipUrl || null,
        },
      });

      remote = {
        enabled: true,
        customerId: customer.id,
        subscriptionId: subscription.id,
        invoiceUrl: subscription.invoiceUrl || null,
      };
    } else {
      await prisma.subscription.create({
        data: {
          companyId: result.company.id,
          planName: parsed.data.planName,
          monthlyFee: parsed.data.monthlyFee,
          status: 'TRIAL',
          dueDate: new Date(nextDueDate(7)),
          billingType: parsed.data.billingType,
        },
      });
    }

    const user = await prisma.user.findUnique({ where: { email: adminEmail }, include: { company: true } });
    const token = createToken({ userId: user.id, companyId: user.companyId, role: user.role, ts: Date.now() });

    res.status(201).json({
      ok: true,
      token,
      user: serializeUser(user),
      company: user.company,
      billing: remote,
      message: remote.enabled ? 'Empresa criada e assinatura enviada para o Asaas.' : 'Empresa criada. Configure a API do Asaas para gerar cobrança real.',
    });
  } catch (error) {
    res.status(400).json({ error: error.message || 'Não foi possível criar a empresa.' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ ok: true, user: serializeUser(req.auth.user) });
});

export default router;
