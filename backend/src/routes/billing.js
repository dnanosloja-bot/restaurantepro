import { Router } from 'express';
import { prisma } from '../prisma.js';

const router = Router();

function mapEventToSubscriptionStatus(event) {
  switch (event) {
    case 'PAYMENT_RECEIVED':
    case 'PAYMENT_CONFIRMED':
      return 'ACTIVE';
    case 'PAYMENT_OVERDUE':
      return 'OVERDUE';
    case 'PAYMENT_DELETED':
    case 'SUBSCRIPTION_INACTIVATED':
    case 'SUBSCRIPTION_DELETED':
      return 'CANCELED';
    default:
      return null;
  }
}

router.post('/asaas/webhook', async (req, res) => {
  const expectedToken = process.env.ASAAS_WEBHOOK_TOKEN || '';
  const receivedToken = req.headers['asaas-access-token'];
  if (expectedToken && receivedToken !== expectedToken) {
    return res.status(401).json({ error: 'Webhook não autorizado.' });
  }

  const event = String(req.body?.event || '');
  const payment = req.body?.payment || null;
  const subscriptionId = payment?.subscription || req.body?.subscription?.id || null;

  if (!subscriptionId) {
    return res.json({ ok: true, ignored: true, reason: 'Sem subscription id.' });
  }

  const subscription = await prisma.subscription.findFirst({
    where: {
      OR: [
        { asaasSubscriptionId: subscriptionId },
        { id: req.body?.subscription?.externalReference || '' },
      ],
    },
  });

  if (!subscription) {
    return res.json({ ok: true, ignored: true, reason: 'Assinatura local não encontrada.' });
  }

  const nextStatus = mapEventToSubscriptionStatus(event);
  const dueDate = payment?.dueDate ? new Date(payment.dueDate) : null;

  await prisma.subscription.update({
    where: { id: subscription.id },
    data: {
      status: nextStatus || undefined,
      dueDate: dueDate || undefined,
      lastPaymentId: payment?.id || subscription.lastPaymentId,
    },
  });

  res.json({ ok: true });
});

export default router;
