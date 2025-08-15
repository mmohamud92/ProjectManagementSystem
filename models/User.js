const bcrypt = require('bcrypt');
const db = require('../config/database');

class User {
    constructor(data) {
        this.uid = data.uid;
        this.username = data.username;
        this.email = data.email;
        this.password = data.password;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }

    static async findByUsername(username) {
        try {
            const [rows] = await db.execute(
                'SELECT * FROM users WHERE username = ?',
                [username]
            );
            return rows.length > 0 ? new User(rows[0]) : null;
        } catch (error) {
            throw new Error(`Error finding user by username: ${error.message}`);
        }
    }

    static async findByEmail(email) {
        try {
            const [rows] = await db.execute(
                'SELECT * FROM users WHERE email = ?',
                [email]
            );
            return rows.length > 0 ? new User(rows[0]) : null;
        } catch (error) {
            throw new Error(`Error finding user by email: ${error.message}`);
        }
    }

    static async findById(uid) {
        try {
            const [rows] = await db.execute(
                'SELECT uid, username, email, created_at, updated_at FROM users WHERE uid = ?',
                [uid]
            );
            return rows.length > 0 ? new User(rows[0]) : null;
        } catch (error) {
            throw new Error(`Error finding user by ID: ${error.message}`);
        }
    }

    static async create(userData) {
        try {
            const { username, email, password } = userData;
            
            // Hash password
            const saltRounds = 12;
            const hashedPassword = await bcrypt.hash(password, saltRounds);
            
            const [result] = await db.execute(
                'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
                [username, email, hashedPassword]
            );
            
            return result.insertId;
        } catch (error) {
            throw new Error(`Error creating user: ${error.message}`);
        }
    }

    static async update(uid, updateData) {
        try {
            const { username, email } = updateData;
            const [result] = await db.execute(
                'UPDATE users SET username = ?, email = ?, updated_at = CURRENT_TIMESTAMP WHERE uid = ?',
                [username, email, uid]
            );
            return result.affectedRows > 0;
        } catch (error) {
            throw new Error(`Error updating user: ${error.message}`);
        }
    }

    async validatePassword(password) {
        try {
            return await bcrypt.compare(password, this.password);
        } catch (error) {
            throw new Error(`Error validating password: ${error.message}`);
        }
    }

    toJSON() {
        return {
            uid: this.uid,
            username: this.username,
            email: this.email,
            created_at: this.created_at,
            updated_at: this.updated_at
        };
    }
}

module.exports = User;
