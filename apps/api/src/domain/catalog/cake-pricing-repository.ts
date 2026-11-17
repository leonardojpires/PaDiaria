export interface CakePricingRepository {
  getPricePerKg(): Promise<number>;
  setPricePerKg(pricePerKg: number): Promise<number>;
}
