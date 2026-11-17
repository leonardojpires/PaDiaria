export interface OrderAcceptedEmail {
  send(input: { email: string; name: string; orderId: number; price: number }): Promise<void>;
}
