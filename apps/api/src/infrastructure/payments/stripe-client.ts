import Stripe from 'stripe';
import { env } from '../config/env.js';

let stripe: Stripe | undefined;

// Create the client only when a payment feature first needs it.
export function getStripeClient(): Stripe {
  if (!env.STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY is required for payment operations.');
  }
  if (!env.STRIPE_SECRET_KEY.startsWith('sk_test_')) throw new Error('Only Stripe test keys are allowed.');

  if (!stripe) {
    stripe = new Stripe(env.STRIPE_SECRET_KEY);
  }

  return stripe;
}
