
import paypal from '@paypal/checkout-server-sdk';

const configureEnvironment = function () {
  const clientId = process.env.PAYPAL_CLIENT_ID || '';
  const clientSecret = process.env.PAYPAL_SECRET || '';

  if (!clientId || !clientSecret) {
    throw new Error("PayPal client ID and secret are not configured.");
  }
  
  // For sandbox transactions, use paypal.core.SandboxEnvironment.
  // For live transactions, use paypal.core.LiveEnvironment.
  const environment = process.env.NODE_ENV === 'production'
    ? new paypal.core.LiveEnvironment(clientId, clientSecret)
    : new paypal.core.SandboxEnvironment(clientId, clientSecret);
    
  return environment;
};

export const client = function () {
  return new paypal.core.PayPalHttpClient(configureEnvironment());
};
