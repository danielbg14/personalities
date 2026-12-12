import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { config } from './config.js';
import { GameEngine } from './game/engine/GameEngine.js';
import { prisma } from './services/prisma.js';
import { registerSockets } from './sockets/register.js';

const app = express();
app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'personalities-game-server' });
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: config.clientOrigin, credentials: true },
});

const engine = new GameEngine(prisma);
registerSockets(io, engine);

httpServer.listen(config.port, () => {
  console.log(`[game-server] listening on :${config.port}`);
});
