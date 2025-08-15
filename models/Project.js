const db = require('../config/database');

class Project {
    constructor(data) {
        this.pid = data.pid;
        this.title = data.title;
        this.start_date = data.start_date;
        this.end_date = data.end_date;
        this.short_description = data.short_description;
        this.phase = data.phase;
        this.uid = data.uid;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
        this.username = data.username; // Joined from users table
    }

    static async findById(pid) {
        try {
            const [rows] = await db.execute(
                `SELECT p.*, u.username 
                 FROM projects p 
                 JOIN users u ON p.uid = u.uid 
                 WHERE p.pid = ?`,
                [pid]
            );
            return rows.length > 0 ? new Project(rows[0]) : null;
        } catch (error) {
            throw new Error(`Error finding project by ID: ${error.message}`);
        }
    }

    static async findByUserId(uid) {
        try {
            const [rows] = await db.execute(
                'SELECT * FROM projects WHERE uid = ? ORDER BY created_at DESC',
                [uid]
            );
            return rows.map(row => new Project(row));
        } catch (error) {
            throw new Error(`Error finding projects by user ID: ${error.message}`);
        }
    }

    static async findAllPublic(page = 1, limit = 10, search = '', phase = '') {
        try {
            let query = `
                SELECT p.*, u.username 
                FROM projects p 
                JOIN users u ON p.uid = u.uid
                WHERE 1=1
            `;
            const params = [];

            if (search) {
                query += ` AND (p.title LIKE ? OR p.short_description LIKE ?)`;
                params.push(`%${search}%`, `%${search}%`);
            }

            if (phase && phase !== 'all') {
                query += ` AND p.phase = ?`;
                params.push(phase);
            }

            query += ` ORDER BY p.created_at DESC LIMIT ? OFFSET ?`;
            params.push(limit, (page - 1) * limit);

            const [rows] = await db.execute(query, params);
            return rows.map(row => new Project(row));
        } catch (error) {
            throw new Error(`Error finding public projects: ${error.message}`);
        }
    }

    static async countPublic(search = '', phase = '') {
        try {
            let query = 'SELECT COUNT(*) as count FROM projects p WHERE 1=1';
            const params = [];

            if (search) {
                query += ` AND (p.title LIKE ? OR p.short_description LIKE ?)`;
                params.push(`%${search}%`, `%${search}%`);
            }

            if (phase && phase !== 'all') {
                query += ` AND p.phase = ?`;
                params.push(phase);
            }

            const [rows] = await db.execute(query, params);
            return rows[0].count;
        } catch (error) {
            throw new Error(`Error counting public projects: ${error.message}`);
        }
    }

    static async create(projectData) {
        try {
            const { title, start_date, end_date, short_description, phase, uid } = projectData;
            
            const [result] = await db.execute(
                `INSERT INTO projects (title, start_date, end_date, short_description, phase, uid) 
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [title, start_date, end_date, short_description, phase, uid]
            );
            
            return result.insertId;
        } catch (error) {
            throw new Error(`Error creating project: ${error.message}`);
        }
    }

    static async update(pid, updateData, uid) {
        try {
            const { title, start_date, end_date, short_description, phase } = updateData;
            
            const [result] = await db.execute(
                `UPDATE projects 
                 SET title = ?, start_date = ?, end_date = ?, short_description = ?, phase = ?, updated_at = CURRENT_TIMESTAMP 
                 WHERE pid = ? AND uid = ?`,
                [title, start_date, end_date, short_description, phase, pid, uid]
            );
            
            return result.affectedRows > 0;
        } catch (error) {
            throw new Error(`Error updating project: ${error.message}`);
        }
    }

    static async delete(pid, uid) {
        try {
            const [result] = await db.execute(
                'DELETE FROM projects WHERE pid = ? AND uid = ?',
                [pid, uid]
            );
            
            return result.affectedRows > 0;
        } catch (error) {
            throw new Error(`Error deleting project: ${error.message}`);
        }
    }

    static async getStats(uid = null) {
        try {
            let query = `
                SELECT 
                    COUNT(*) as total_projects,
                    SUM(CASE WHEN phase = 'planning' THEN 1 ELSE 0 END) as planning,
                    SUM(CASE WHEN phase = 'design' THEN 1 ELSE 0 END) as design,
                    SUM(CASE WHEN phase = 'development' THEN 1 ELSE 0 END) as development,
                    SUM(CASE WHEN phase = 'testing' THEN 1 ELSE 0 END) as testing,
                    SUM(CASE WHEN phase = 'complete' THEN 1 ELSE 0 END) as complete
                FROM projects
            `;
            const params = [];

            if (uid) {
                query += ' WHERE uid = ?';
                params.push(uid);
            }

            const [rows] = await db.execute(query, params);
            return rows[0];
        } catch (error) {
            throw new Error(`Error getting project stats: ${error.message}`);
        }
    }

    toJSON() {
        return {
            pid: this.pid,
            title: this.title,
            start_date: this.start_date,
            end_date: this.end_date,
            short_description: this.short_description,
            phase: this.phase,
            uid: this.uid,
            username: this.username,
            created_at: this.created_at,
            updated_at: this.updated_at
        };
    }
}

module.exports = Project;
