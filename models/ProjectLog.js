const db = require('../config/database');

class ProjectLog {
    constructor(data) {
        this.log_id = data.log_id;
        this.pid = data.pid;
        this.uid = data.uid;
        this.action = data.action;
        this.details = data.details;
        this.created_at = data.created_at;
        this.username = data.username; // Joined from users table
    }

    static async create(logData) {
        try {
            const { pid, uid, action, details } = logData;
            
            const [result] = await db.execute(
                `INSERT INTO project_logs (pid, uid, action, details) 
                 VALUES (?, ?, ?, ?)`,
                [pid, uid, action, details]
            );
            
            return result.insertId;
        } catch (error) {
            throw new Error(`Error creating project log: ${error.message}`);
        }
    }

    static async findByProjectId(pid, limit = 50) {
        try {
            const [rows] = await db.execute(
                `SELECT pl.*, u.username 
                 FROM project_logs pl 
                 JOIN users u ON pl.uid = u.uid 
                 WHERE pl.pid = ? 
                 ORDER BY pl.created_at DESC 
                 LIMIT ?`,
                [pid, limit]
            );
            return rows.map(row => new ProjectLog(row));
        } catch (error) {
            throw new Error(`Error finding project logs by project ID: ${error.message}`);
        }
    }

    static async findByUserId(uid, limit = 50) {
        try {
            const [rows] = await db.execute(
                `SELECT pl.*, u.username 
                 FROM project_logs pl 
                 JOIN users u ON pl.uid = u.uid 
                 WHERE pl.uid = ? 
                 ORDER BY pl.created_at DESC 
                 LIMIT ?`,
                [uid, limit]
            );
            return rows.map(row => new ProjectLog(row));
        } catch (error) {
            throw new Error(`Error finding project logs by user ID: ${error.message}`);
        }
    }

    static async getRecentActivity(limit = 20) {
        try {
            const [rows] = await db.execute(
                `SELECT pl.*, u.username, p.title as project_title
                 FROM project_logs pl 
                 JOIN users u ON pl.uid = u.uid 
                 JOIN projects p ON pl.pid = p.pid 
                 ORDER BY pl.created_at DESC 
                 LIMIT ?`,
                [limit]
            );
            return rows.map(row => new ProjectLog(row));
        } catch (error) {
            throw new Error(`Error getting recent activity: ${error.message}`);
        }
    }

    static async logProjectAction(pid, uid, action, details = '') {
        try {
            return await this.create({ pid, uid, action, details });
        } catch (error) {
            // Don't fail the main operation if logging fails
            console.error('Failed to log project action:', error.message);
            return null;
        }
    }

    toJSON() {
        return {
            log_id: this.log_id,
            pid: this.pid,
            uid: this.uid,
            action: this.action,
            details: this.details,
            username: this.username,
            created_at: this.created_at
        };
    }
}

module.exports = ProjectLog;
