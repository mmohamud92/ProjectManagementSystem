const db = require('../config/database');

class Session {
    constructor(data) {
        this.sid = data.sid;
        this.uid = data.uid;
        this.created_at = data.created_at;
        this.expires_at = data.expires_at;
        this.ip_address = data.ip_address;
        this.user_agent = data.user_agent;
    }

    static async create(sessionData) {
        try {
            const { sid, uid, expires_at, ip_address, user_agent } = sessionData;
            
            const [result] = await db.execute(
                `INSERT INTO sessions (sid, uid, expires_at, ip_address, user_agent) 
                 VALUES (?, ?, ?, ?, ?)`,
                [sid, uid, expires_at, ip_address, user_agent]
            );
            
            return result.insertId;
        } catch (error) {
            throw new Error(`Error creating session: ${error.message}`);
        }
    }

    static async findBySid(sid) {
        try {
            const [rows] = await db.execute(
                'SELECT * FROM sessions WHERE sid = ? AND expires_at > NOW()',
                [sid]
            );
            return rows.length > 0 ? new Session(rows[0]) : null;
        } catch (error) {
            throw new Error(`Error finding session by SID: ${error.message}`);
        }
    }

    static async findByUserId(uid) {
        try {
            const [rows] = await db.execute(
                'SELECT * FROM sessions WHERE uid = ? AND expires_at > NOW() ORDER BY created_at DESC',
                [uid]
            );
            return rows.map(row => new Session(row));
        } catch (error) {
            throw new Error(`Error finding sessions by user ID: ${error.message}`);
        }
    }

    static async deleteBySid(sid) {
        try {
            const [result] = await db.execute(
                'DELETE FROM sessions WHERE sid = ?',
                [sid]
            );
            
            return result.affectedRows > 0;
        } catch (error) {
            throw new Error(`Error deleting session by SID: ${error.message}`);
        }
    }

    static async deleteByUserId(uid) {
        try {
            const [result] = await db.execute(
                'DELETE FROM sessions WHERE uid = ?',
                [uid]
            );
            
            return result.affectedRows;
        } catch (error) {
            throw new Error(`Error deleting sessions by user ID: ${error.message}`);
        }
    }

    static async deleteExpired() {
        try {
            const [result] = await db.execute(
                'DELETE FROM sessions WHERE expires_at <= NOW()'
            );
            
            return result.affectedRows;
        } catch (error) {
            throw new Error(`Error deleting expired sessions: ${error.message}`);
        }
    }

    static async countActive() {
        try {
            const [rows] = await db.execute(
                'SELECT COUNT(*) as count FROM sessions WHERE expires_at > NOW()'
            );
            return rows[0].count;
        } catch (error) {
            throw new Error(`Error counting active sessions: ${error.message}`);
        }
    }

    isExpired() {
        return new Date() > new Date(this.expires_at);
    }

    toJSON() {
        return {
            sid: this.sid,
            uid: this.uid,
            created_at: this.created_at,
            expires_at: this.expires_at,
            ip_address: this.ip_address,
            user_agent: this.user_agent
        };
    }
}

module.exports = Session;
