const jwt = require('jsonwebtoken');
require('dotenv').config();

// Generate JWT token
const generateToken = (uid, username) => {
    const payload = {
        uid,
        username,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours
    };

    return jwt.sign(payload, process.env.JWT_SECRET || 'fallback-secret-key');
};

// Verify JWT token
const verifyToken = (req, res, next) => {
    try {
        // Get token from header
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Access denied. No token provided.' });
        }

        const token = authHeader.substring(7); // Remove 'Bearer ' prefix

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret-key');
        
        // Check if token is expired
        if (decoded.exp < Math.floor(Date.now() / 1000)) {
            return res.status(401).json({ error: 'Token expired' });
        }

        // Add user info to request
        req.user = {
            uid: decoded.uid,
            username: decoded.username
        };

        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: 'Invalid token' });
        } else if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'Token expired' });
        } else {
            console.error('Token verification error:', error);
            return res.status(500).json({ error: 'Internal server error' });
        }
    }
};

// Optional token verification (for routes that can work with or without authentication)
const optionalAuth = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next(); // Continue without authentication
        }

        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret-key');
        
        if (decoded.exp < Math.floor(Date.now() / 1000)) {
            return next(); // Continue without authentication
        }

        req.user = {
            uid: decoded.uid,
            username: decoded.username
        };

        next();
    } catch (error) {
        // Continue without authentication on any error
        next();
    }
};

// Check if user is owner of a resource
const checkOwnership = (resourceType) => {
    return async (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Authentication required' });
            }

            let resourceId;
            let tableName;
            let idField;

            switch (resourceType) {
                case 'project':
                    resourceId = req.params.pid;
                    tableName = 'projects';
                    idField = 'pid';
                    break;
                case 'user':
                    resourceId = req.params.uid;
                    tableName = 'users';
                    idField = 'uid';
                    break;
                default:
                    return res.status(400).json({ error: 'Invalid resource type' });
            }

            const { pool } = require('../config/database');
            const [resources] = await pool.execute(
                `SELECT uid FROM ${tableName} WHERE ${idField} = ?`,
                [resourceId]
            );

            if (resources.length === 0) {
                return res.status(404).json({ error: 'Resource not found' });
            }

            if (resources[0].uid !== req.user.uid) {
                return res.status(403).json({ error: 'Access denied. You can only modify your own resources.' });
            }

            next();
        } catch (error) {
            console.error('Ownership check error:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    };
};

module.exports = {
    generateToken,
    verifyToken,
    optionalAuth,
    checkOwnership
};
