
import paypal from '@paypal/checkout-server-sdk';

const configureEnvironment = function () {
  const clientId = process.env.PAYPAL_CLIENT_ID || '';
  const clientSecret = process.env.PAYPAL_SECRET || '';

  // For live transactions, use paypal.core.LiveEnvironment.
  // For sandbox transactions, use paypal.core.SandboxEnvironment.
  return new paypal.core.SandboxEnvironment(clientId, clientSecret);
};

export const client = function () {
  return new paypal.core.PayPalHttpClient(configureEnvironment());
};
