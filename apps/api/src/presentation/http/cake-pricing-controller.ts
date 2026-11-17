import type { Request, Response } from 'express';
import { InvalidCakePriceError, type CakePricingService } from '../../application/catalog/cake-pricing-service.js';

export function createCakePricingController(service: CakePricingService) {
  return {
    get: async (_request: Request, response: Response) => {
      try {
        response.json({ pricePerKg: await service.getPricePerKg() });
      } catch (error) {
        console.error('Cake pricing request failed:', error instanceof Error ? error.message : 'Unknown error');
        response.status(500).json({ message: 'Não foi possível carregar o preço base do bolo.' });
      }
    },

    update: async (request: Request, response: Response) => {
      const body = request.body;
      if (typeof body !== 'object' || body === null || Array.isArray(body) || !('pricePerKg' in body)) {
        response.status(400).json({ message: 'Indique o preço base por kg.' });
        return;
      }

      try {
        response.json({ pricePerKg: await service.updatePricePerKg(body.pricePerKg) });
      } catch (error) {
        if (error instanceof InvalidCakePriceError) {
          response.status(400).json({ message: error.message });
          return;
        }

        console.error('Cake pricing update failed:', error instanceof Error ? error.message : 'Unknown error');
        response.status(500).json({ message: 'Não foi possível guardar o preço base do bolo.' });
      }
    },
  };
}
