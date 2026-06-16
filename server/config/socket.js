const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Store active users per workspace
const activeUsers = new Map();

const initSocket = (io) => {
  // Authenticate socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.user.name}`);

    // Join personal room
    socket.join(`user:${socket.user._id}`);

    // Join workspace room
    socket.on('join:workspace', (workspaceId) => {
      socket.join(`workspace:${workspaceId}`);

      // Track presence
      if (!activeUsers.has(workspaceId)) activeUsers.set(workspaceId, new Map());
      activeUsers.get(workspaceId).set(socket.user._id.toString(), {
        id: socket.user._id,
        name: socket.user.name,
        avatar: socket.user.avatar,
        color: socket.user.presenceColor,
      });

      // Broadcast presence update
      io.to(`workspace:${workspaceId}`).emit('presence:update', {
        users: Array.from(activeUsers.get(workspaceId).values()),
      });
    });

    // Leave workspace
    socket.on('leave:workspace', (workspaceId) => {
      socket.leave(`workspace:${workspaceId}`);
      if (activeUsers.has(workspaceId)) {
        activeUsers.get(workspaceId).delete(socket.user._id.toString());
        io.to(`workspace:${workspaceId}`).emit('presence:update', {
          users: Array.from(activeUsers.get(workspaceId).values()),
        });
      }
    });

    // Real-time task updates
    socket.on('task:update', ({ workspaceId, task }) => {
      socket.to(`workspace:${workspaceId}`).emit('task:updated', task);
    });

    // Cursor position (for collaboration feel)
    socket.on('cursor:move', ({ workspaceId, position }) => {
      socket.to(`workspace:${workspaceId}`).emit('cursor:moved', {
        userId: socket.user._id,
        name: socket.user.name,
        color: socket.user.presenceColor,
        position,
      });
    });

    // AI typing indicator
    socket.on('ai:typing', ({ workspaceId }) => {
      socket.to(`workspace:${workspaceId}`).emit('ai:thinking');
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`🔌 User disconnected: ${socket.user.name}`);
      activeUsers.forEach((users, workspaceId) => {
        if (users.has(socket.user._id.toString())) {
          users.delete(socket.user._id.toString());
          io.to(`workspace:${workspaceId}`).emit('presence:update', {
            users: Array.from(users.values()),
          });
        }
      });
    });
  });

  return io;
};

module.exports = { initSocket };
