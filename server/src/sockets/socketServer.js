import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { findUserById } from '../repositories/userRepository.js';
import { ROLES } from '../utils/constants.js';

let ioInstance = null;

export function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.allowedOrigins,
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const authToken =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization?.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.slice(7).trim()
          : null);

      if (!authToken) {
        return next(new Error('Authentication required'));
      }

      const payload = jwt.verify(authToken, env.jwtAccessSecret);
      const user = await findUserById(payload.sub);
      if (!user || !user.isActive) {
        return next(new Error('Account inactive or unavailable'));
      }

      socket.data.user = {
        id: user.id,
        role: user.role,
        email: user.email,
      };
      return next();
    } catch {
      return next(new Error('Invalid or expired socket token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const { id, role } = socket.data.user;
    socket.join(`user:${id}`);
    if (role === ROLES.ADMIN) {
      socket.join('role:admin');
    }

    logger.info('Socket connected', { userId: id, role });

    socket.on('disconnect', () => {
      logger.info('Socket disconnected', { userId: id });
    });
  });

  return ioInstance;
}

export function getSocketServer() {
  return ioInstance;
}

export function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId}`).emit(event, payload);
}

export function emitToAdmins(event, payload) {
  if (!ioInstance) return;
  ioInstance.to('role:admin').emit(event, payload);
}

export function emitComplaintRealtimeUpdate({
  complaintId,
  ownerId,
  assignedStaffId = null,
  status = null,
  ticketNumber = null,
}) {
  if (!ioInstance) return;

  const payload = {
    complaintId,
    ticketNumber,
    status,
    updatedAt: new Date().toISOString(),
  };

  const rooms = new Set(['role:admin']);
  if (ownerId) rooms.add(`user:${ownerId}`);
  if (assignedStaffId) rooms.add(`user:${assignedStaffId}`);

  rooms.forEach((room) => {
    ioInstance.to(room).emit('complaint:updated', payload);
    ioInstance.to(room).emit('dashboard:refresh', payload);
  });
}
