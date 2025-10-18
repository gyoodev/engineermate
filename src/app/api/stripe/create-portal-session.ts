import { NextApiRequest, NextApiResponse } from 'next';
import { stripe } from '@/lib/stripe';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end('Method Not Allowed');
  }

  const { customerId } = req.body;

  if (!customerId) {
    return res.status(400).json({ message: 'Customer ID is required.' });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:9002';

  try {
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${appUrl}/business/plus`,
    });

    res.status(200).json({ url: portalSession.url });
  } catch (err: any) {
    console.error('Stripe portal session creation error:', err);
    res.status(500).json({ message: err.message || 'Failed to create Stripe customer portal session.' });
  }
}
