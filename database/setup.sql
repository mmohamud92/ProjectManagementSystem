-- Project Management System Database Setup
-- Run this script directly in phpMyAdmin or MySQL command line

-- Use the existing database
USE u_119133471_db;

CREATE TABLE IF NOT EXISTS users (
    uid INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create indexes for users table
CREATE INDEX idx_username ON users(username);
CREATE INDEX idx_email ON users(email);

CREATE TABLE IF NOT EXISTS projects (
    pid INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NULL,
    short_description TEXT NULL,
    phase ENUM('design', 'development', 'testing', 'deployment', 'complete') DEFAULT 'design',
    uid INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE
);

-- Create indexes for projects table
CREATE INDEX idx_uid ON projects(uid);
CREATE INDEX idx_phase ON projects(phase);
CREATE INDEX idx_start_date ON projects(start_date);
CREATE INDEX idx_title ON projects(title);

CREATE TABLE IF NOT EXISTS sessions (
    session_id VARCHAR(128) PRIMARY KEY,
    uid INT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE
);
-- Create indexes for sessions table
CREATE INDEX idx_uid_sessions ON sessions(uid);
CREATE INDEX idx_expires_at ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS project_logs (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    pid INT NOT NULL,
    uid INT NOT NULL,
    action VARCHAR(50) NOT NULL,
    details TEXT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pid) REFERENCES projects(pid) ON DELETE CASCADE,
    FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE
);

-- Create indexes for project_logs table
CREATE INDEX idx_pid_logs ON project_logs(pid);
CREATE INDEX idx_uid_logs ON project_logs(uid);
CREATE INDEX idx_timestamp ON project_logs(timestamp);

-- Create admin user for demonstration (password: Password123)
INSERT INTO users (username, password, email) VALUES
('admin', '$2b$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin@company.com')
ON DUPLICATE KEY UPDATE username=username;

INSERT INTO projects (title, start_date, end_date, short_description, phase, uid) VALUES
('Website Redesign', '2024-01-15', '2024-03-15', 'Complete redesign of company website with modern UI/UX', 'development', 1),
('Mobile App Development', '2024-02-01', '2024-05-01', 'iOS and Android app for customer management', 'design', 1),
('Database Migration', '2024-01-01', '2024-02-28', 'Migrate from MySQL 5.7 to 8.0 with data optimization', 'testing', 1),
('API Integration', '2024-02-15', '2024-04-15', 'Integrate third-party payment and shipping APIs', 'development', 1),
('Security Audit', '2024-03-01', '2024-03-31', 'Comprehensive security review and penetration testing', 'complete', 1);

SHOW TABLES;

SELECT 'Admin User Created:' as info;
SELECT uid, username, email, created_at FROM users;

SELECT 'Sample Projects Created:' as info;
SELECT pid, title, phase, start_date, end_date FROM projects;
