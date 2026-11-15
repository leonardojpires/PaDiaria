import express from 'express';
import helmet from 'helmet';

export const app = express();

app.disable('x-powered-by');
app.use(helmet());

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.use((_request, response) => {
  response.status(404).json({ message: 'Recurso não encontrado.' });
});
