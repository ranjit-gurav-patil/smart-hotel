import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { verifyToken } from '../utils/jwt.js';
import { Table } from '../models/Table.js';
import { Hotel } from '../models/Hotel.js';
import { ROLES } from '../models/User.js';

let ioInstance = null;

export function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (env.allowedOrigins.includes(origin) || env.allowedOrigins.includes('*') || !env.isProd) {
          return cb(null, true);
        }
        cb(new Error('Socket CORS blocked'));
      },
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  ioInstance.on('connection', (socket) => {
    // Staff joins hotel tenant room with verified JWT
    socket.on('join:staff', async ({ token, hotelSlug } = {}) => {
      try {
        if (!token) return;
        const payload = verifyToken(token);
        if (payload.role === ROLES.SUPER_ADMIN) {
          socket.join('super_admin');
          if (hotelSlug) {
            const hotel = await Hotel.findOne({ slug: hotelSlug.toLowerCase() }).select('_id').lean();
            if (hotel) socket.join(`tenant:${hotel._id}`);
          }
          socket.emit('joined', { room: 'super_admin' });
          return;
        }
        if (payload.tenantId) {
          socket.join(`tenant:${payload.tenantId}`);
          socket.join(`tenant:${payload.tenantId}:role:${payload.role}`);
          socket.emit('joined', { room: `tenant:${payload.tenantId}` });
        }
      } catch {
        socket.emit('auth_error', { message: 'Invalid socket auth token' });
      }
    });

    // Customer joins isolated table room via unguessable qrToken
    socket.on('join:table', async ({ hotelSlug, qrToken } = {}) => {
      try {
        if (!hotelSlug || !qrToken) return;
        const hotel = await Hotel.findOne({ slug: String(hotelSlug).toLowerCase() }).select('_id').lean();
        if (!hotel) return;
        const table = await Table.findOne({ tenantId: hotel._id, qrToken }).select('_id tableNumber').lean();
        if (!table) return;
        socket.join(`table:${table._id}`);
        socket.emit('joined', { room: `table:${table._id}`, tableNumber: table.tableNumber });
      } catch {
        // silent ignore
      }
    });
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}

export function emitToTenant(tenantId, event, payload) {
  if (!ioInstance || !tenantId) return;
  ioInstance.to(`tenant:${tenantId.toString()}`).emit(event, payload);
}

export function emitToTable(tableId, event, payload) {
  if (!ioInstance || !tableId) return;
  ioInstance.to(`table:${tableId.toString()}`).emit(event, payload);
}

export function emitToSuperAdmin(event, payload) {
  if (!ioInstance) return;
  ioInstance.to('super_admin').emit(event, payload);
}
