
import { NextRequest, NextResponse } from 'next/headers';
import { client } from '@/lib/paypal';
import paypal from '@paypal/checkout-server-sdk';
import { adminDb } from '@/firebase/admin';

async function verifyWebhook(request: NextRequest): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) {
    console.error("PayPal webhook ID is not configured.");
    return false;
  }

  const transmissionId = request.headers.get('paypal-transmission-id');
  const transmissionTime = request.headers.get('paypal-transmission-time');
  const certUrl = request.headers.get('paypal-cert-url');
  const authAlgo = request.headers.get('paypal-auth-algo');
  const transmissionSig = request.headers.get('paypal-transmission-sig');
  const body = await request.text();

  if (!transmissionId || !transmissionTime || !certUrl || !authAlgo || !transmissionSig) {
    return false;
  }

  const verificationRequest = {
    webhook_id: webhookId,
    transmission_id: transmissionId,
    transmission_time: transmissionTime,
    cert_url: certUrl,
    auth_algo: authAlgo,
    transmission_sig: transmissionSig,
    webhook_event: JSON.parse(body),
  };

  try {
    const paypalRequest = new paypal.webhooks.WebhooksVerifySignatureRequest();
    // @ts-ignore
    paypalRequest.requestBody(verificationRequest);
    const response = await client().execute(paypalRequest);
    return response.result.verification_status === 'SUCCESS';
  } catch (err) {
    console.error("Error verifying PayPal webhook signature:", err);
    return false;
  }
}

export async function POST(req: NextRequest) {
  const isVerified = await verifyWebhook(req.clone());

  if (!isVerified) {
    return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 });
  }

  const event = await req.json();

  if (event.event_type === 'CHECKOUT.ORDER.APPROVED') {
    const orderId = event.resource.id;
    const payerEmail = event.resource.payer.email_address;
    const payerName = `${event.resource.payer.name.given_name} ${event.resource.payer.name.surname}`;
    const amount = event.resource.purchase_units[0].amount.value;
    const currency = event.resource.purchase_units[0].amount.currency_code;
    
    // Find user by email
    const usersRef = adminDb.collection('users');
    const snapshot = await usersRef.where('email', '==', payerEmail).get();

    if (snapshot.empty) {
      console.warn(`No user found for email: ${payerEmail}`);
      // Optionally create a new user or handle as an error
      return NextResponse.json({ status: 200, message: "User not found" });
    }

    const userId = snapshot.docs[0].id;

    try {
      // Update user's role
      await adminDb.collection('users').doc(userId).update({ roleId: 'mate+' });

      // Add subscription record
      await adminDb.collection('subscriptions').add({
        userId,
        planId: 'mateplus',
        status: 'active',
        provider: 'paypal',
        paypalOrderId: orderId,
        startDate: new Date(),
        endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)), // Assuming yearly
      });

      // Add payment record
      await adminDb.collection('payments').add({
        userId,
        amount: parseFloat(amount) * 100, // Store in cents
        currency,
        status: 'succeeded',
        gateway: 'paypal',
        createdDate: new Date(),
      });

    } catch (error) {
      console.error('Error handling PayPal checkout approved event:', error);
      return NextResponse.json({ error: 'Internal server error while updating user data' }, { status: 500 });
    }
  }

  return NextResponse.json({ status: 200 });
}
