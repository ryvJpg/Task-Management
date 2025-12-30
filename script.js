// Task Management Application
class TaskManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.currentFilter = 'all';
        this.searchQuery = '';
        this.init();
    }

    init() {
        this.renderTasks();
        this.updateStats();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Form submission
        const taskForm = document.getElementById('task-form');
        taskForm.addEventListener('submit', (e) => this.handleAddTask(e));

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentFilter = e.target.dataset.filter;
                this.renderTasks();
            });
        });

        // Search input
        const searchInput = document.getElementById('search-input');
        searchInput.addEventListener('input', (e) => {
            this.searchQuery = e.target.value.toLowerCase();
            this.renderTasks();
        });

        // Modal
        const editModal = document.getElementById('edit-modal');
        const closeModal = document.getElementById('close-modal');
        const cancelEdit = document.getElementById('cancel-edit');
        const editForm = document.getElementById('edit-task-form');

        closeModal.addEventListener('click', () => this.closeModal());
        cancelEdit.addEventListener('click', () => this.closeModal());
        editModal.addEventListener('click', (e) => {
            if (e.target === editModal) this.closeModal();
        });
        editForm.addEventListener('submit', (e) => this.handleEditTask(e));

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeModal();
        });
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    handleAddTask(e) {
        e.preventDefault();
        
        const title = document.getElementById('task-title').value.trim();
        const description = document.getElementById('task-description').value.trim();
        const priority = document.getElementById('task-priority').value;
        const dueDate = document.getElementById('task-due-date').value;

        if (!title) return;

        const task = {
            id: this.generateId(),
            title,
            description,
            priority,
            dueDate: dueDate || null,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
        
        // Reset form
        e.target.reset();
        
        // Show success feedback
        this.showNotification('Task berhasil ditambahkan!', 'success');
    }

    handleEditTask(e) {
        e.preventDefault();
        
        const id = document.getElementById('edit-task-id').value;
        const title = document.getElementById('edit-task-title').value.trim();
        const description = document.getElementById('edit-task-description').value.trim();
        const priority = document.getElementById('edit-task-priority').value;
        const dueDate = document.getElementById('edit-task-due-date').value;

        if (!title) return;

        const taskIndex = this.tasks.findIndex(t => t.id === id);
        if (taskIndex !== -1) {
            this.tasks[taskIndex] = {
                ...this.tasks[taskIndex],
                title,
                description,
                priority,
                dueDate: dueDate || null
            };
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.closeModal();
            this.showNotification('Task berhasil diupdate!', 'success');
        }
    }

    toggleComplete(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.showNotification(
                task.completed ? 'Task ditandai selesai!' : 'Task dikembalikan ke pending',
                'success'
            );
        }
    }

    deleteTask(id) {
        if (confirm('Apakah Anda yakin ingin menghapus task ini?')) {
            this.tasks = this.tasks.filter(t => t.id !== id);
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.showNotification('Task berhasil dihapus!', 'success');
        }
    }

    openEditModal(task) {
        document.getElementById('edit-task-id').value = task.id;
        document.getElementById('edit-task-title').value = task.title;
        document.getElementById('edit-task-description').value = task.description || '';
        document.getElementById('edit-task-priority').value = task.priority;
        document.getElementById('edit-task-due-date').value = task.dueDate || '';
        document.getElementById('edit-modal').classList.add('active');
    }

    closeModal() {
        document.getElementById('edit-modal').classList.remove('active');
    }

    getFilteredTasks() {
        let filtered = [...this.tasks];

        // Apply search filter
        if (this.searchQuery) {
            filtered = filtered.filter(task => 
                task.title.toLowerCase().includes(this.searchQuery) ||
                (task.description && task.description.toLowerCase().includes(this.searchQuery))
            );
        }

        // Apply status filter
        switch (this.currentFilter) {
            case 'completed':
                filtered = filtered.filter(task => task.completed);
                break;
            case 'pending':
                filtered = filtered.filter(task => !task.completed);
                break;
            case 'high':
                filtered = filtered.filter(task => task.priority === 'high');
                break;
            default:
                break;
        }

        return filtered;
    }

    renderTasks() {
        const container = document.getElementById('tasks-container');
        const emptyState = document.getElementById('empty-state');
        const filteredTasks = this.getFilteredTasks();

        // Update filter counts
        this.updateFilterCounts();

        if (filteredTasks.length === 0) {
            emptyState.classList.remove('hidden');
            container.innerHTML = '';
            container.appendChild(emptyState);
            return;
        }

        emptyState.classList.add('hidden');
        container.innerHTML = '';

        filteredTasks.forEach(task => {
            const taskCard = this.createTaskCard(task);
            container.appendChild(taskCard);
        });
    }

    createTaskCard(task) {
        const card = document.createElement('div');
        card.className = `task-card ${task.completed ? 'completed' : ''}`;
        
        const isOverdue = task.dueDate && !task.completed && new Date(task.dueDate) < new Date();
        const dueDateFormatted = task.dueDate 
            ? new Date(task.dueDate).toLocaleDateString('id-ID', { 
                day: 'numeric', 
                month: 'short', 
                year: 'numeric' 
            })
            : null;

        card.innerHTML = `
            <div class="task-header">
                <h3 class="task-title">${this.escapeHtml(task.title)}</h3>
                <span class="task-priority ${task.priority}">${this.getPriorityLabel(task.priority)}</span>
            </div>
            ${task.description ? `<p class="task-description">${this.escapeHtml(task.description)}</p>` : ''}
            <div class="task-meta">
                ${dueDateFormatted 
                    ? `<div class="task-due-date ${isOverdue ? 'overdue' : ''}">
                        📅 ${dueDateFormatted} ${isOverdue ? '(Terlambat)' : ''}
                       </div>` 
                    : '<div></div>'
                }
            </div>
            <div class="task-actions">
                <button class="action-btn complete" onclick="taskManager.toggleComplete('${task.id}')" title="${task.completed ? 'Tandai Pending' : 'Tandai Selesai'}">
                    ${task.completed ? '↩' : '✓'}
                </button>
                <button class="action-btn edit" onclick="taskManager.openEditModal(${JSON.stringify(task).replace(/"/g, '&quot;')})" title="Edit Task">
                    ✏️
                </button>
                <button class="action-btn delete" onclick="taskManager.deleteTask('${task.id}')" title="Hapus Task">
                    🗑️
                </button>
            </div>
        `;

        return card;
    }

    getPriorityLabel(priority) {
        const labels = {
            high: 'Tinggi',
            medium: 'Sedang',
            low: 'Rendah'
        };
        return labels[priority] || priority;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = total - completed;

        document.getElementById('total-tasks').textContent = total;
        document.getElementById('completed-tasks').textContent = completed;
        document.getElementById('pending-tasks').textContent = pending;
    }

    updateFilterCounts() {
        const all = this.tasks.length;
        const pending = this.tasks.filter(t => !t.completed).length;
        const completed = this.tasks.filter(t => t.completed).length;
        const high = this.tasks.filter(t => t.priority === 'high').length;

        document.getElementById('count-all').textContent = all;
        document.getElementById('count-pending').textContent = pending;
        document.getElementById('count-completed').textContent = completed;
        document.getElementById('count-high').textContent = high;
    }

    saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }

    loadTasks() {
        const saved = localStorage.getItem('tasks');
        return saved ? JSON.parse(saved) : [];
    }

    showNotification(message, type = 'info') {
        // Simple notification - you can enhance this with a toast library
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? 'var(--success-color)' : 'var(--primary-color)'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            box-shadow: var(--shadow-lg);
            z-index: 10000;
            animation: slideIn 0.3s ease;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
}

// Initialize the application
let taskManager;
document.addEventListener('DOMContentLoaded', () => {
    taskManager = new TaskManager();
    
    // Add CSS animations for notifications
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        @keyframes slideOut {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
});

