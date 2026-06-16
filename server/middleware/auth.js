const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ error: 'User no longer exists' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired, please login again' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
};

const requireWorkspaceRole = (roles) => {
  return async (req, res, next) => {
    const Workspace = require('../models/Workspace');
    const workspaceId = req.params.workspaceId || req.body.workspace;
    if (!workspaceId) return next();

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) return res.status(404).json({ error: 'Workspace not found' });

    const member = workspace.members.find(
      m => m.user.toString() === req.user._id.toString()
    );
    const isOwner = workspace.owner.toString() === req.user._id.toString();

    if (!isOwner && (!member || !roles.includes(member.role))) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    req.workspace = workspace;
    req.userRole = isOwner ? 'admin' : member.role;
    next();
  };
};

module.exports = { protect, requireWorkspaceRole };
