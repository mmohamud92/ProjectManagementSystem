const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// Apply authentication middleware to all routes
router.use(verifyToken);

// Validation middleware
const validateProject = [
    body('title')
        .isLength({ min: 1, max: 200 })
        .withMessage('Title must be between 1 and 200 characters')
        .trim(),
    body('start_date')
        .isISO8601()
        .withMessage('Start date must be a valid date'),
    body('end_date')
        .optional()
        .isISO8601()
        .withMessage('End date must be a valid date')
        .custom((value, { req }) => {
            if (value && new Date(value) <= new Date(req.body.start_date)) {
                throw new Error('End date must be after start date');
            }
            return true;
        }),
    body('short_description')
        .optional()
        .isLength({ max: 1000 })
        .withMessage('Description must be less than 1000 characters'),
    body('phase')
        .isIn(['design', 'development', 'testing', 'deployment', 'complete'])
        .withMessage('Phase must be one of: design, development, testing, deployment, complete')
];

// Get all projects for the authenticated user
router.get('/my-projects', async (req, res) => {
    try {
        const [projects] = await pool.execute(
            `SELECT pid, title, start_date, end_date, short_description, phase, created_at, updated_at
             FROM projects 
             WHERE uid = ? 
             ORDER BY created_at DESC`,
            [req.user.uid]
        );

        res.json({ projects });
    } catch (error) {
        console.error('Get projects error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get a specific project by ID (only if owned by user)
router.get('/:pid', async (req, res) => {
    try {
        const { pid } = req.params;

        const [projects] = await pool.execute(
            `SELECT pid, title, start_date, end_date, short_description, phase, created_at, updated_at
             FROM projects 
             WHERE pid = ? AND uid = ?`,
            [pid, req.user.uid]
        );

        if (projects.length === 0) {
            return res.status(404).json({ error: 'Project not found' });
        }

        res.json({ project: projects[0] });
    } catch (error) {
        console.error('Get project error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Create a new project
router.post('/', validateProject, async (req, res) => {
    try {
        // Check validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                error: 'Validation failed', 
                details: errors.array() 
            });
        }

        const { title, start_date, end_date, short_description, phase } = req.body;

        // Insert new project
        const [result] = await pool.execute(
            `INSERT INTO projects (title, start_date, end_date, short_description, phase, uid) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [title, start_date, end_date, short_description, phase, req.user.uid]
        );

        // Log the action
        await pool.execute(
            'INSERT INTO project_logs (pid, uid, action, details) VALUES (?, ?, ?, ?)',
            [result.insertId, req.user.uid, 'create', `Project "${title}" created`]
        );

        // Get the created project
        const [projects] = await pool.execute(
            'SELECT * FROM projects WHERE pid = ?',
            [result.insertId]
        );

        res.status(201).json({
            message: 'Project created successfully',
            project: projects[0]
        });

    } catch (error) {
        console.error('Create project error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update an existing project
router.put('/:pid', validateProject, async (req, res) => {
    try {
        // Check validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                error: 'Validation failed', 
                details: errors.array() 
            });
        }

        const { pid } = req.params;
        const { title, start_date, end_date, short_description, phase } = req.body;

        // Check if project exists and belongs to user
        const [existingProjects] = await pool.execute(
            'SELECT title FROM projects WHERE pid = ? AND uid = ?',
            [pid, req.user.uid]
        );

        if (existingProjects.length === 0) {
            return res.status(404).json({ error: 'Project not found' });
        }

        // Update project
        await pool.execute(
            `UPDATE projects 
             SET title = ?, start_date = ?, end_date = ?, short_description = ?, phase = ?, updated_at = CURRENT_TIMESTAMP
             WHERE pid = ? AND uid = ?`,
            [title, start_date, end_date, short_description, phase, pid, req.user.uid]
        );

        // Log the action
        await pool.execute(
            'INSERT INTO project_logs (pid, uid, action, details) VALUES (?, ?, ?, ?)',
            [pid, req.user.uid, 'update', `Project "${title}" updated`]
        );

        // Get the updated project
        const [projects] = await pool.execute(
            'SELECT * FROM projects WHERE pid = ?',
            [pid]
        );

        res.json({
            message: 'Project updated successfully',
            project: projects[0]
        });

    } catch (error) {
        console.error('Update project error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Delete a project
router.delete('/:pid', async (req, res) => {
    try {
        const { pid } = req.params;

        // Check if project exists and belongs to user
        const [existingProjects] = await pool.execute(
            'SELECT title FROM projects WHERE pid = ? AND uid = ?',
            [pid, req.user.uid]
        );

        if (existingProjects.length === 0) {
            return res.status(404).json({ error: 'Project not found' });
        }

        const projectTitle = existingProjects[0].title;

        // Delete project (cascade will handle related records)
        await pool.execute(
            'DELETE FROM projects WHERE pid = ? AND uid = ?',
            [pid, req.user.uid]
        );

        res.json({ message: 'Project deleted successfully' });

    } catch (error) {
        console.error('Delete project error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get project statistics for the user
router.get('/stats/summary', async (req, res) => {
    try {
        const [stats] = await pool.execute(
            `SELECT 
                COUNT(*) as total_projects,
                SUM(CASE WHEN phase = 'design' THEN 1 ELSE 0 END) as design_count,
                SUM(CASE WHEN phase = 'development' THEN 1 ELSE 0 END) as development_count,
                SUM(CASE WHEN phase = 'testing' THEN 1 ELSE 0 END) as testing_count,
                SUM(CASE WHEN phase = 'deployment' THEN 1 ELSE 0 END) as deployment_count,
                SUM(CASE WHEN phase = 'complete' THEN 1 ELSE 0 END) as complete_count
             FROM projects 
             WHERE uid = ?`,
            [req.user.uid]
        );

        res.json({ stats: stats[0] });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
