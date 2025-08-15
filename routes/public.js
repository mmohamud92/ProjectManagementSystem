const express = require('express');
const { query, validationResult } = require('express-validator');
const { pool } = require('../config/database');

const router = express.Router();

// Validation middleware for search
const validateSearch = [
    query('q')
        .optional()
        .isLength({ min: 1, max: 100 })
        .withMessage('Search query must be between 1 and 100 characters'),
    query('phase')
        .optional()
        .isIn(['design', 'development', 'testing', 'deployment', 'complete'])
        .withMessage('Invalid phase filter'),
    query('start_date')
        .optional()
        .isISO8601()
        .withMessage('Start date must be a valid date'),
    query('end_date')
        .optional()
        .isISO8601()
        .withMessage('End date must be a valid date'),
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100')
];

// Get all projects (public view)
router.get('/projects', validateSearch, async (req, res) => {
    try {
        // Check validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                error: 'Validation failed', 
                details: errors.array() 
            });
        }

        const { 
            q, 
            phase, 
            start_date, 
            end_date, 
            page = 1, 
            limit = 10 
        } = req.query;

        // Build WHERE clause
        let whereClause = 'WHERE 1=1';
        const params = [];

        if (q) {
            whereClause += ' AND (title LIKE ? OR short_description LIKE ?)';
            params.push(`%${q}%`, `%${q}%`);
        }

        if (phase) {
            whereClause += ' AND phase = ?';
            params.push(phase);
        }

        if (start_date) {
            whereClause += ' AND start_date >= ?';
            params.push(start_date);
        }

        if (end_date) {
            whereClause += ' AND end_date <= ?';
            params.push(end_date);
        }

        // Calculate pagination
        const offset = (page - 1) * limit;
        params.push(parseInt(limit), offset);

        // Get total count
        const [countResult] = await pool.execute(
            `SELECT COUNT(*) as total FROM projects ${whereClause}`,
            params.slice(0, -2) // Remove limit and offset for count
        );

        const totalProjects = countResult[0].total;
        const totalPages = Math.ceil(totalProjects / limit);

        // Get projects with pagination
        const [projects] = await pool.execute(
            `SELECT p.pid, p.title, p.start_date, p.end_date, p.short_description, p.phase, p.created_at,
                    u.username, u.email
             FROM projects p
             JOIN users u ON p.uid = u.uid
             ${whereClause}
             ORDER BY p.created_at DESC
             LIMIT ? OFFSET ?`,
            params
        );

        res.json({
            projects,
            pagination: {
                current_page: parseInt(page),
                total_pages: totalPages,
                total_projects: totalProjects,
                limit: parseInt(limit),
                has_next: page < totalPages,
                has_prev: page > 1
            }
        });

    } catch (error) {
        console.error('Get public projects error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get a specific project by ID (public view)
router.get('/projects/:pid', async (req, res) => {
    try {
        const { pid } = req.params;

        const [projects] = await pool.execute(
            `SELECT p.pid, p.title, p.start_date, p.end_date, p.short_description, p.phase, 
                    p.created_at, p.updated_at,
                    u.username, u.email
             FROM projects p
             JOIN users u ON p.uid = u.uid
             WHERE p.pid = ?`,
            [pid]
        );

        if (projects.length === 0) {
            return res.status(404).json({ error: 'Project not found' });
        }

        res.json({ project: projects[0] });
    } catch (error) {
        console.error('Get public project error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get project statistics (public view)
router.get('/stats', async (req, res) => {
    try {
        const [stats] = await pool.execute(
            `SELECT 
                COUNT(*) as total_projects,
                SUM(CASE WHEN phase = 'design' THEN 1 ELSE 0 END) as design_count,
                SUM(CASE WHEN phase = 'development' THEN 1 ELSE 0 END) as development_count,
                SUM(CASE WHEN phase = 'testing' THEN 1 ELSE 0 END) as testing_count,
                SUM(CASE WHEN phase = 'deployment' THEN 1 ELSE 0 END) as deployment_count,
                SUM(CASE WHEN phase = 'complete' THEN 1 ELSE 0 END) as complete_count,
                COUNT(DISTINCT uid) as total_users
             FROM projects`
        );

        // Get recent projects
        const [recentProjects] = await pool.execute(
            `SELECT p.pid, p.title, p.phase, p.created_at, u.username
             FROM projects p
             JOIN users u ON p.uid = u.uid
             ORDER BY p.created_at DESC
             LIMIT 5`
        );

        res.json({ 
            stats: stats[0],
            recent_projects: recentProjects
        });
    } catch (error) {
        console.error('Get public stats error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get available phases for filtering
router.get('/phases', async (req, res) => {
    try {
        const phases = [
            { value: 'design', label: 'Design', description: 'Project planning and design phase' },
            { value: 'development', label: 'Development', description: 'Active development work' },
            { value: 'testing', label: 'Testing', description: 'Quality assurance and testing' },
            { value: 'deployment', label: 'Deployment', description: 'Deploying to production' },
            { value: 'complete', label: 'Complete', description: 'Project finished successfully' }
        ];

        res.json({ phases });
    } catch (error) {
        console.error('Get phases error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
