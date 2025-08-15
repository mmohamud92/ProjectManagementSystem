#!/usr/bin/env node

/**
 * Create User Script
 * 
 * This script creates a working user account with proper password hashing.
 * Run this to create a test user that can actually log in.
 */

const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function createUser() {
    let connection;
    
    try {
        console.log('Creating working user account...');
        
        // Create connection
        const config = {
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'project_management',
            port: process.env.DB_PORT || 3306
        };
        
        connection = await mysql.createConnection(config);
        console.log('Connected to database');
        
        // Generate password hash for Password123
        const password = 'Password123';
        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        
        console.log('Generated password hash');
        console.log(`Password: ${password}`);
        console.log(`Hash: ${hashedPassword}`);
        
        // Update existing users with working passwords
        console.log('🔄 Updating existing users with working passwords...');
        
        await connection.execute(
            'UPDATE users SET password = ? WHERE username = ?',
            [hashedPassword, 'admin']
        );
        
        await connection.execute(
            'UPDATE users SET password = ? WHERE username = ?',
            [hashedPassword, 'developer1']
        );
        
        await connection.execute(
            'UPDATE users SET password = ? WHERE username = ?',
            [hashedPassword, 'manager1']
        );
        
        // Insert or update testuser
        const [result] = await connection.execute(
            `INSERT INTO users (username, password, email) 
             VALUES (?, ?, ?) 
             ON DUPLICATE KEY UPDATE password = ?`,
            ['testuser', hashedPassword, 'test@example.com', hashedPassword]
        );
        
        if (result.insertId) {
            console.log('New user created successfully');
        } else {
            console.log('Existing user updated successfully');
        }
        
        // Verify the user can be found
        const [users] = await connection.execute(
            'SELECT uid, username, email FROM users WHERE username = ?',
            ['testuser']
        );
        
        if (users.length > 0) {
            console.log('\nAll user accounts updated!');
            console.log('\nLogin Credentials (all use same password):');
            console.log('Username: admin | Password: Password123');
            console.log('Username: developer1 | Password: Password123');
            console.log('Username: manager1 | Password: Password123');
            console.log('Username: testuser | Password: Password123');
            console.log('\nYou can now test the login system with any account!');
        }
        
    } catch (error) {
        console.error('Error creating user:', error.message);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

// Run the script
createUser();
