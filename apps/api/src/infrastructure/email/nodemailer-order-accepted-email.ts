import nodemailer, { type Transporter } from 'nodemailer';
import type { OrderAcceptedEmail } from '../../application/orders/order-accepted-email.js';

export class NodemailerOrderAcceptedEmail implements OrderAcceptedEmail {
  private transporter: Transporter | undefined;

  async send(input: { email: string; name: string; orderId: number; price: number }): Promise<void> {
    const host = process.env.SMTP_HOST?.trim();
    const from = process.env.SMTP_FROM?.trim();
    const port = Number(process.env.SMTP_PORT ?? '587');
    const secure = process.env.SMTP_SECURE ?? 'false';
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASSWORD;

    const invalidSettings: string[] = [];
    if (!host) invalidSettings.push('SMTP_HOST');
    if (!from) invalidSettings.push('SMTP_FROM');
    if (!Number.isInteger(port) || port < 1 || port > 65535) invalidSettings.push('SMTP_PORT');
    if (!['true', 'false'].includes(secure)) invalidSettings.push('SMTP_SECURE');
    if (invalidSettings.length) throw new Error(`Invalid SMTP settings: ${invalidSettings.join(', ')}.`);
    if (Boolean(user) !== Boolean(pass)) throw new Error('SMTP_USER and SMTP_PASSWORD must be configured together.');

    this.transporter ??= nodemailer.createTransport({
      host, port, secure: secure === 'true',
      ...(user && pass ? { auth: { user, pass } } : {}),
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
      disableFileAccess: true, disableUrlAccess: true,
    });

    const paymentUrl = new URL(`/encomendas/${input.orderId}/pagamento`, process.env.APP_URL || 'http://127.0.0.1:5173').href;
    const total = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(input.price);
    const result = await this.transporter.sendMail({
      from,
      to: { name: input.name, address: input.email },
      subject: `PaDiaria — Encomenda nº ${input.orderId} aceite`,
      text: [
        `Olá, ${input.name}!`, '',
        `A sua encomenda nº ${input.orderId} foi aceite pela PaDiaria.`,
        `Total: ${total}`, '',
        `Efetue o pagamento da sua encomenda: ${paymentUrl}`, '',
        'Obrigado por escolher a PaDiaria.',
      ].join('\n'),
    });

    if (!result.accepted?.length) throw new Error('SMTP server did not accept the recipient.');
  }
}
