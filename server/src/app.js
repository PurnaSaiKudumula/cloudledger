import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';

import { errorHandler, notFound } from './middlewares/error.middleware.js';
import resourceRoutes from './routes/resource.routes.js';

dotenv.config();

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'cloudledger-api' });
});

app.use('/api/resources', resourceRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
