import type { CakePricingRepository } from '../../domain/catalog/cake-pricing-repository.js';

export class InvalidCakePriceError extends Error {}

export class CakePricingService {
  constructor(private readonly pricing: CakePricingRepository) {}

  getPricePerKg(): Promise<number> {
    return this.pricing.getPricePerKg();
  }

  async updatePricePerKg(pricePerKg: unknown): Promise<number> {
    if (typeof pricePerKg !== 'number' || !Number.isFinite(pricePerKg) || pricePerKg < 0 || pricePerKg > 99999999.99) {
      throw new InvalidCakePriceError('Indique um preço por kg não negativo e inferior a 100 000 000 €.');
    }

    const priceInCents = pricePerKg * 100;
    if (Math.abs(priceInCents - Math.round(priceInCents)) > 1e-8) {
      throw new InvalidCakePriceError('O preço por kg pode ter no máximo duas casas decimais.');
    }

    return this.pricing.setPricePerKg(Math.round(priceInCents) / 100);
  }
}
