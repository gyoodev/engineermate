import { NextRequest, NextResponse } from 'next/server';
import { activateUserMatePlus, capturePayPalOrderOnServer } from '@/lib/paypal';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const eventType = body?.event_type;

    console.log(`Received PayPal webhook event: ${eventType}`);

    // Event 1: Payment Capture Completed (standard webhook event for completed captures)
    if (eventType === 'PAYMENT.CAPTURE.COMPLETED') {
      const resource = body.resource;
      const captureId = resource.id;
      const amount = resource.amount?.value || '0.00';
      const currency = resource.amount?.currency_code || 'EUR';
      const orderId =
        resource.supplementary_data?.related_ids?.order_id ||
        resource.custom_id ||
        '';

      let userId: string | null = null;
      let email: string | null = resource.payer?.email_address || null;

      const customIdStr = resource.custom_id;
      if (customIdStr) {
        try {
          const parsed = JSON.parse(customIdStr);
          if (parsed.userId) userId = parsed.userId;
          if (parsed.email) email = parsed.email;
        } catch {
          userId = customIdStr;
        }
      }

      if (!userId) {
        console.error(`Webhook Error: Missing userId in custom_id for capture ${captureId}`);
        return NextResponse.json(
          { error: 'Missing userId in payment details.' },
          { status: 400 }
        );
      }

      await activateUserMatePlus({
        userId,
        email,
        captureId,
        orderId,
        amount,
        currency,
        gateway: 'paypal',
      });

      return NextResponse.json({ received: true, status: 'processed' });
    }

    // Event 2: Checkout Order Approved (order approved by buyer, capture if not already captured)
    if (eventType === 'CHECKOUT.ORDER.APPROVED') {
      const orderId = body.resource?.id;
      if (!orderId) {
        return NextResponse.json({ error: 'Missing order ID in webhook payload.' }, { status: 400 });
      }

      try {
        const captureResult = await capturePayPalOrderOnServer(orderId);
        if (captureResult.status === 'COMPLETED' && captureResult.userId) {
          await activateUserMatePlus({
            userId: captureResult.userId,
            email: captureResult.email,
            captureId: captureResult.captureId,
            orderId: captureResult.orderId,
            amount: captureResult.amount,
            currency: captureResult.currency,
            gateway: 'paypal',
          });
          return NextResponse.json({ received: true, status: 'captured_and_processed' });
        }
      } catch (captureErr: any) {
        console.log(`Webhook Note: Order ${orderId} capture result: ${captureErr.message}`);
        // If already captured or processed by client-side call, that is normal
      }

      return NextResponse.json({ received: true, status: 'acknowledged' });
    }

    return NextResponse.json({ received: true, status: 'ignored' });
  } catch (err: any) {
    console.error('PayPal webhook handler failed:', err.message || err);
    return NextResponse.json(
      { error: `Webhook handler failed: ${err.message || err}` },
      { status: 500 }
    );
  }
}
