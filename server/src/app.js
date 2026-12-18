import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './shared/config.js';
import { query } from './shared/db.js';
import { AppError, errorHandler } from './shared/errors.js';
import { authRouter } from './modules/auth/routes.js';
import { roomsRouter } from './modules/rooms/routes.js';
import { bookingsRouter } from './modules/bookings/routes.js';

export const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use('/uploads', express.static(config.uploadDir));

app.get('/api/health', async (req, res) => {
  await query('SELECT 1');
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/rooms', roomsRouter);
app.use('/api', bookingsRouter);

app.use((req, res, next) => next(new AppError(404, 'NOT_FOUND', 'Маршрут не найден')));

app.use(errorHandler);
