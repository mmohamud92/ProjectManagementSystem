// Project Management System - Main Application
class ProjectManagerApp {
    constructor() {
        this.apiBase = '/api';
        this.currentUser = null;
        this.currentSection = 'home';
        this.currentPage = 1;
        this.projectsPerPage = 10;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.checkAuthStatus();
        this.showSection('home');
    }

    setupEventListeners() {
        // Navigation
        document.getElementById('nav-home').addEventListener('click', (e) => {
            e.preventDefault();
            this.showSection('home');
        });

        document.getElementById('nav-projects').addEventListener('click', (e) => {
            e.preventDefault();
            this.showSection('projects');
        });

        document.getElementById('nav-dashboard-link').addEventListener('click', (e) => {
            e.preventDefault();
            this.showSection('dashboard');
        });

        // Authentication
        document.getElementById('nav-login').addEventListener('click', (e) => {
            e.preventDefault();
            this.showLoginModal();
        });

        document.getElementById('nav-register').addEventListener('click', (e) => {
            e.preventDefault();
            this.showRegisterModal();
        });

        document.getElementById('nav-logout').addEventListener('click', (e) => {
            e.preventDefault();
            this.logout();
        });

        // Forms
        document.getElementById('login-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        document.getElementById('register-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleRegister();
        });

        document.getElementById('project-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleProjectSubmit();
        });

        // Buttons
        document.getElementById('get-started-btn').addEventListener('click', () => {
            this.showSection('projects');
        });

        document.getElementById('add-project-btn').addEventListener('click', () => {
            this.showProjectModal();
        });

        document.getElementById('dashboard-add-project-btn').addEventListener('click', () => {
            this.showProjectModal();
        });

        // Search and filters
        document.getElementById('search-btn').addEventListener('click', () => {
            this.searchProjects();
        });

        // Enter key for search
        document.getElementById('search-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchProjects();
            }
        });
    }

    // Authentication Methods
    async checkAuthStatus() {
        const token = localStorage.getItem('authToken');
        if (token) {
            try {
                const response = await this.apiCall('GET', '/auth/profile', null, token);
                if (response.user) {
                    this.currentUser = response.user;
                    this.updateUIForAuthenticatedUser();
                } else {
                    this.logout();
                }
            } catch (error) {
                console.error('Auth check failed:', error);
                this.logout();
            }
        }
    }

    async handleLogin() {
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;
        const errorDiv = document.getElementById('login-error');

        try {
            const response = await this.apiCall('POST', '/auth/login', { username, password });
            
            if (response.token) {
                localStorage.setItem('authToken', response.token);
                this.currentUser = response.user;
                this.updateUIForAuthenticatedUser();
                this.hideLoginModal();
                this.showToast('Login successful!', 'success');
                this.showSection('dashboard');
            }
        } catch (error) {
            errorDiv.textContent = error.message || 'Login failed';
            errorDiv.style.display = 'block';
        }
    }

    async handleRegister() {
        const username = document.getElementById('register-username').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        const errorDiv = document.getElementById('register-error');

        try {
            const response = await this.apiCall('POST', '/auth/register', { username, email, password });
            
            if (response.token) {
                localStorage.setItem('authToken', response.token);
                this.currentUser = response.user;
                this.updateUIForAuthenticatedUser();
                this.hideRegisterModal();
                this.showToast('Registration successful!', 'success');
                this.showSection('dashboard');
            }
        } catch (error) {
            errorDiv.textContent = error.message || 'Registration failed';
            errorDiv.style.display = 'block';
        }
    }

    logout() {
        localStorage.removeItem('authToken');
        this.currentUser = null;
        this.updateUIForUnauthenticatedUser();
        this.showSection('home');
        this.showToast('Logged out successfully', 'info');
    }

    // UI Methods
    updateUIForAuthenticatedUser() {
        document.getElementById('auth-nav').style.display = 'none';
        document.getElementById('user-nav').style.display = 'block';
        document.getElementById('nav-dashboard').style.display = 'block';
        document.getElementById('add-project-btn').style.display = 'block';
        document.getElementById('username-display').textContent = this.currentUser.username;
    }

    updateUIForUnauthenticatedUser() {
        document.getElementById('auth-nav').style.display = 'block';
        document.getElementById('user-nav').style.display = 'none';
        document.getElementById('nav-dashboard').style.display = 'none';
        document.getElementById('add-project-btn').style.display = 'none';
    }

    showSection(sectionName) {
        // Hide all sections
        document.getElementById('home-section').style.display = 'none';
        document.getElementById('projects-section').style.display = 'none';
        document.getElementById('dashboard-section').style.display = 'none';

        // Show selected section
        document.getElementById(`${sectionName}-section`).style.display = 'block';
        this.currentSection = sectionName;

        // Update navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });

        // Load section-specific content
        switch (sectionName) {
            case 'projects':
                this.loadProjects();
                break;
            case 'dashboard':
                if (this.currentUser) {
                    this.loadDashboard();
                }
                break;
        }
    }

    // Modal Methods
    showLoginModal() {
        document.getElementById('login-error').style.display = 'none';
        document.getElementById('login-username').value = '';
        document.getElementById('login-password').value = '';
        const modal = new bootstrap.Modal(document.getElementById('loginModal'));
        modal.show();
    }

    hideLoginModal() {
        const modal = bootstrap.Modal.getInstance(document.getElementById('loginModal'));
        modal.hide();
    }

    showRegisterModal() {
        document.getElementById('register-error').style.display = 'none';
        document.getElementById('register-username').value = '';
        document.getElementById('register-email').value = '';
        document.getElementById('register-password').value = '';
        const modal = new bootstrap.Modal(document.getElementById('registerModal'));
        modal.show();
    }

    hideRegisterModal() {
        const modal = bootstrap.Modal.getInstance(document.getElementById('registerModal'));
        modal.hide();
    }

    showProjectModal() {
        document.getElementById('project-error').style.display = 'none';
        document.getElementById('project-form').reset();
        document.getElementById('project-start-date').value = new Date().toISOString().split('T')[0];
        document.getElementById('project-modal-title').innerHTML = '<i class="bi bi-folder-plus me-2"></i>Add New Project';
        document.getElementById('project-submit-btn').textContent = 'Add Project';
        
        const modal = new bootstrap.Modal(document.getElementById('projectModal'));
        modal.show();
    }

    // Project Methods
    async loadProjects() {
        const container = document.getElementById('projects-container');
        container.innerHTML = `
            <div class="text-center py-5">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
                <p class="mt-2">Loading projects...</p>
            </div>
        `;

        try {
            const response = await this.apiCall('GET', '/public/projects');
            this.displayProjects(response.projects, response.pagination);
        } catch (error) {
            container.innerHTML = `
                <div class="alert alert-danger">
                    <i class="bi bi-exclamation-triangle me-2"></i>
                    Failed to load projects: ${error.message}
                </div>
            `;
        }
    }

    async searchProjects() {
        const query = document.getElementById('search-input').value;
        const phase = document.getElementById('phase-filter').value;
        const startDate = document.getElementById('start-date-filter').value;
        const endDate = document.getElementById('end-date-filter').value;

        const params = new URLSearchParams();
        if (query) params.append('q', query);
        if (phase) params.append('phase', phase);
        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);
        params.append('page', this.currentPage);
        params.append('limit', this.projectsPerPage);

        try {
            const response = await this.apiCall('GET', `/public/projects?${params.toString()}`);
            this.displayProjects(response.projects, response.pagination);
        } catch (error) {
            this.showToast('Search failed: ' + error.message, 'danger');
        }
    }

    displayProjects(projects, pagination) {
        const container = document.getElementById('projects-container');
        
        if (projects.length === 0) {
            container.innerHTML = `
                <div class="text-center py-5">
                    <i class="bi bi-folder-x text-muted" style="font-size: 3rem;"></i>
                    <h5 class="mt-3 text-muted">No projects found</h5>
                    <p class="text-muted">Try adjusting your search criteria</p>
                </div>
            `;
            document.getElementById('pagination-nav').style.display = 'none';
            return;
        }

        const projectsHTML = projects.map(project => this.createProjectCard(project)).join('');
        container.innerHTML = projectsHTML;

        // Show pagination if needed
        if (pagination.total_pages > 1) {
            this.displayPagination(pagination);
            document.getElementById('pagination-nav').style.display = 'block';
        } else {
            document.getElementById('pagination-nav').style.display = 'none';
        }
    }

    createProjectCard(project) {
        const startDate = new Date(project.start_date).toLocaleDateString();
        const endDate = project.end_date ? new Date(project.end_date).toLocaleDateString() : 'Not set';
        
        return `
            <div class="card project-card mb-3 fade-in">
                <div class="card-body">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                        <h5 class="card-title mb-0">${this.escapeHtml(project.title)}</h5>
                        <span class="project-phase phase-${project.phase}">${project.phase}</span>
                    </div>
                    <p class="card-text text-muted">${this.escapeHtml(project.short_description || 'No description')}</p>
                    <div class="row text-muted small">
                        <div class="col-md-3">
                            <i class="bi bi-calendar-event me-1"></i>Start: ${startDate}
                        </div>
                        <div class="col-md-3">
                            <i class="bi bi-calendar-check me-1"></i>End: ${endDate}
                        </div>
                        <div class="col-md-3">
                            <i class="bi bi-person me-1"></i>${this.escapeHtml(project.username)}
                        </div>
                        <div class="col-md-3">
                            <i class="bi bi-clock me-1"></i>${new Date(project.created_at).toLocaleDateString()}
                        </div>
                    </div>
                    ${this.currentUser ? `
                        <div class="mt-3">
                            ${project.uid === this.currentUser.uid ? `
                                <button class="btn btn-sm btn-outline-warning me-2" onclick="app.editProject(${project.pid})">
                                    <i class="bi bi-pencil me-1"></i>Edit
                                </button>
                                <button class="btn btn-sm btn-outline-danger" onclick="app.deleteProject(${project.pid})">
                                    <i class="bi bi-trash me-1"></i>Delete
                                </button>
                            ` : ''}
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }

    displayPagination(pagination) {
        const paginationList = document.getElementById('pagination-list');
        let paginationHTML = '';

        // Previous button
        if (pagination.has_prev) {
            paginationHTML += `
                <li class="page-item">
                    <a class="page-link" href="#" onclick="app.goToPage(${pagination.current_page - 1})">
                        <i class="bi bi-chevron-left"></i>
                    </a>
                </li>
            `;
        }

        // Page numbers
        for (let i = 1; i <= pagination.total_pages; i++) {
            if (i === pagination.current_page) {
                paginationHTML += `
                    <li class="page-item active">
                        <span class="page-link">${i}</span>
                    </li>
                `;
            } else {
                paginationHTML += `
                    <li class="page-item">
                        <a class="page-link" href="#" onclick="app.goToPage(${i})">${i}</a>
                    </li>
                `;
            }
        }

        // Next button
        if (pagination.has_next) {
            paginationHTML += `
                <li class="page-item">
                    <a class="page-link" href="#" onclick="app.goToPage(${pagination.current_page + 1})">
                        <i class="bi bi-chevron-right"></i>
                    </a>
                </li>
            `;
        }

        paginationList.innerHTML = paginationHTML;
    }

    goToPage(page) {
        this.currentPage = page;
        this.searchProjects();
    }

    // Dashboard Methods
    async loadDashboard() {
        if (!this.currentUser) return;

        // Load stats
        this.loadDashboardStats();
        
        // Load user's projects
        this.loadUserProjects();
    }

    async loadDashboardStats() {
        try {
            const response = await this.apiCall('GET', '/projects/stats/summary', null, localStorage.getItem('authToken'));
            this.displayDashboardStats(response.stats);
        } catch (error) {
            console.error('Failed to load dashboard stats:', error);
        }
    }

    displayDashboardStats(stats) {
        const container = document.getElementById('stats-container');
        
        const statsData = [
            { label: 'Total Projects', value: stats.total_projects, icon: 'bi-folder', color: 'primary' },
            { label: 'Design', value: stats.design_count, icon: 'bi-palette', color: 'info' },
            { label: 'Development', value: stats.development_count, icon: 'bi-code-slash', color: 'success' },
            { label: 'Testing', value: stats.testing_count, icon: 'bi-bug', color: 'warning' },
            { label: 'Deployment', value: stats.deployment_count, icon: 'bi-rocket', color: 'secondary' },
            { label: 'Complete', value: stats.complete_count, icon: 'bi-check-circle', color: 'success' }
        ];

        container.innerHTML = statsData.map(stat => `
            <div class="col-md-2 mb-3">
                <div class="card stats-card h-100">
                    <div class="card-body text-center">
                        <i class="bi ${stat.icon} mb-2" style="font-size: 1.5rem;"></i>
                        <div class="stats-number">${stat.value || 0}</div>
                        <div class="stats-label">${stat.label}</div>
                    </div>
                </div>
            </div>
        `).join('');
    }

    async loadUserProjects() {
        try {
            const response = await this.apiCall('GET', '/projects/my-projects', null, localStorage.getItem('authToken'));
            this.displayUserProjects(response.projects);
        } catch (error) {
            console.error('Failed to load user projects:', error);
        }
    }

    displayUserProjects(projects) {
        const container = document.getElementById('my-projects-container');
        
        if (projects.length === 0) {
            container.innerHTML = `
                <div class="text-center py-4">
                    <i class="bi bi-folder-plus text-muted" style="font-size: 2rem;"></i>
                    <h6 class="mt-2 text-muted">No projects yet</h6>
                    <p class="text-muted small">Start by adding your first project</p>
                </div>
            `;
            return;
        }

        const projectsHTML = projects.map(project => this.createUserProjectCard(project)).join('');
        container.innerHTML = projectsHTML;
    }

    createUserProjectCard(project) {
        const startDate = new Date(project.start_date).toLocaleDateString();
        const endDate = project.end_date ? new Date(project.end_date).toLocaleDateString() : 'Not set';
        
        return `
            <div class="card project-card mb-3">
                <div class="card-body">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                        <h6 class="card-title mb-0">${this.escapeHtml(project.title)}</h6>
                        <span class="project-phase phase-${project.phase}">${project.phase}</span>
                    </div>
                    <p class="card-text small text-muted">${this.escapeHtml(project.short_description || 'No description')}</p>
                    <div class="row text-muted small">
                        <div class="col-md-4">
                            <i class="bi bi-calendar-event me-1"></i>Start: ${startDate}
                        </div>
                        <div class="col-md-4">
                            <i class="bi bi-calendar-check me-1"></i>End: ${endDate}
                        </div>
                        <div class="col-md-4">
                            <i class="bi bi-clock me-1"></i>${new Date(project.created_at).toLocaleDateString()}
                        </div>
                    </div>
                    <div class="mt-2">
                        <button class="btn btn-sm btn-outline-warning me-1" onclick="app.editProject(${project.pid})">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" onclick="app.deleteProject(${project.pid})">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    // Project CRUD Methods
    async handleProjectSubmit() {
        const formData = {
            title: document.getElementById('project-title').value,
            start_date: document.getElementById('project-start-date').value,
            end_date: document.getElementById('project-end-date').value || null,
            short_description: document.getElementById('project-description').value,
            phase: document.getElementById('project-phase').value
        };

        try {
            const response = await this.apiCall('POST', '/projects', formData, localStorage.getItem('authToken'));
            
            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('projectModal'));
            modal.hide();
            
            // Show success message
            this.showToast('Project created successfully!', 'success');
            
            // Refresh dashboard/projects
            if (this.currentSection === 'dashboard') {
                this.loadDashboard();
            } else if (this.currentSection === 'projects') {
                this.loadProjects();
            }
        } catch (error) {
            const errorDiv = document.getElementById('project-error');
            errorDiv.textContent = error.message || 'Failed to create project';
            errorDiv.style.display = 'block';
        }
    }

    async deleteProject(pid) {
        if (!confirm('Are you sure you want to delete this project?')) return;

        try {
            await this.apiCall('DELETE', `/projects/${pid}`, null, localStorage.getItem('authToken'));
            this.showToast('Project deleted successfully', 'success');
            
            // Refresh current view
            if (this.currentSection === 'dashboard') {
                this.loadDashboard();
            } else if (this.currentSection === 'projects') {
                this.loadProjects();
            }
        } catch (error) {
            this.showToast('Failed to delete project: ' + error.message, 'danger');
        }
    }

    // Edit project
    editProject(pid) {
        // TODO: Implement edit functionality
        this.showToast('Edit functionality coming soon!', 'info');
    }

    // Utility Methods
    async apiCall(method, endpoint, data = null, token = null) {
        const url = this.apiBase + endpoint;
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        if (token) {
            options.headers.Authorization = `Bearer ${token}`;
        }

        if (data) {
            options.body = JSON.stringify(data);
        }

        try {
            const response = await fetch(url, options);
            const responseData = await response.json();

            if (!response.ok) {
                throw new Error(responseData.error || responseData.message || 'API request failed');
            }

            return responseData;
        } catch (error) {
            if (error.name === 'TypeError') {
                throw new Error('Network error. Please check your connection.');
            }
            throw error;
        }
    }

    showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toast-container');
        const toastId = 'toast-' + Date.now();
        
        const toastHTML = `
            <div class="toast" id="${toastId}" role="alert">
                <div class="toast-header">
                    <i class="bi bi-info-circle me-2 text-${type}"></i>
                    <strong class="me-auto">Notification</strong>
                    <button type="button" class="btn-close" data-bs-dismiss="toast"></button>
                </div>
                <div class="toast-body">
                    ${message}
                </div>
            </div>
        `;
        
        toastContainer.insertAdjacentHTML('beforeend', toastHTML);
        
        const toastElement = document.getElementById(toastId);
        const toast = new bootstrap.Toast(toastElement);
        toast.show();
        
        // Remove toast element after it's hidden
        toastElement.addEventListener('hidden.bs.toast', () => {
            toastElement.remove();
        });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new ProjectManagerApp();
});
