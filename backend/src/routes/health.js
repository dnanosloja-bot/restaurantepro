import { Router } from 'express';

const router = Router();

router.get('/', (_req, res) => {
  res.json({ ok: true, system: 'RestaurantePro SaaS API' });
});

export default router;
