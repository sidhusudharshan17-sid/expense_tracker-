// Expense Dashboard Application
class ExpenseTracker {
    constructor() {
        this.transactions = this.loadData('transactions') || [];
        this.settings = this.loadData('settings') || {
            currency: 'USD',
            monthlyBudget: 2000
        };
        this.charts = {};
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateDateDisplay();
        this.renderDashboard();
        this.renderTransactions();
        this.renderAnalytics();
        this.loadSettings();
    }

    // Data Management
    loadData(key) {
        const data = localStorage.getItem(`expense_${key}`);
        return data ? JSON.parse(data) : null;
    }

    saveData(key, data) {
fetch("http://localhost:5000/api/transactions")    }

    // Event Listeners
    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const page = item.dataset.page;
                this.navigateToPage(page);
                this.updateActiveNav(item);
            });
        });

        // View All link
        document.querySelectorAll('.view-all').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.dataset.page;
                this.navigateToPage(page);
                this.updateActiveNav(document.querySelector(`[data-page="${page}"]`));
            });
        });

        // Modal
        document.getElementById('add-expense-btn').addEventListener('click', () => {
            this.openModal();
        });

        document.getElementById('close-modal').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('cancel-btn').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('expense-modal').addEventListener('click', (e) => {
            if (e.target.id === 'expense-modal') {
                this.closeModal();
            }
        });

        // Form
        document.getElementById('expense-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTransaction(e.target);
        });

        // Filters
        document.getElementById('search-transactions').addEventListener('input', (e) => {
            this.filterTransactions();
        });

        document.getElementById('filter-category').addEventListener('change', (e) => {
            this.filterTransactions();
        });

        document.getElementById('trend-period').addEventListener('change', (e) => {
            this.updateTrendChart(parseInt(e.target.value));
        });

        // Settings
        document.getElementById('currency-setting').addEventListener('change', (e) => {
            this.settings.currency = e.target.value;
            this.saveData('settings', this.settings);
            this.renderDashboard();
            this.renderTransactions();
        });

        document.getElementById('budget-setting').addEventListener('change', (e) => {
            this.settings.monthlyBudget = parseFloat(e.target.value) || 0;
            this.saveData('settings', this.settings);
        });

        document.getElementById('export-data').addEventListener('click', () => {
            this.exportData();
        });

        document.getElementById('clear-data').addEventListener('click', () => {
            this.clearAllData();
        });
    }

    // Navigation
    navigateToPage(page) {
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.getElementById(`${page}-page`).classList.add('active');
        document.getElementById('page-title').textContent = 
            page.charAt(0).toUpperCase() + page.slice(1);
        
        if (page === 'analytics') {
            this.renderAnalytics();
        }
    }

    updateActiveNav(activeItem) {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        activeItem.classList.add('active');
    }

    // Modal
    openModal() {
        document.getElementById('expense-modal').classList.add('active');
        document.querySelector('input[name="date"]').valueAsDate = new Date();
    }

    closeModal() {
        document.getElementById('expense-modal').classList.remove('active');
        document.getElementById('expense-form').reset();
    }

    // Transactions
    addTransaction(form) {
        const formData = new FormData(form);
        const transaction = {
            id: Date.now(),
            type: formData.get('type'),
            amount: parseFloat(formData.get('amount')),
            category: formData.get('category'),
            description: formData.get('description'),
            date: formData.get('date')
        };

        this.transactions.push(transaction);
        this.saveData('transactions', this.transactions);
        
        this.closeModal();
        this.renderDashboard();
        this.renderTransactions();
        this.renderAnalytics();
    }

    deleteTransaction(id) {
        if (confirm('Are you sure you want to delete this transaction?')) {
            this.transactions = this.transactions.filter(t => t.id !== id);
            this.saveData('transactions', this.transactions);
            this.renderDashboard();
            this.renderTransactions();
            this.renderAnalytics();
        }
    }

    // Rendering
    renderDashboard() {
        const today = new Date().toISOString().split('T')[0];
        const todayTransactions = this.transactions.filter(t => t.date === today);
        
        const todayIncome = todayTransactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const todayExpense = todayTransactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const totalExpense = this.transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        document.getElementById('today-income').textContent = this.formatCurrency(todayIncome);
        document.getElementById('today-expense').textContent = this.formatCurrency(todayExpense);
        document.getElementById('today-balance').textContent = this.formatCurrency(todayIncome - todayExpense);
        document.getElementById('total-expense').textContent = this.formatCurrency(totalExpense);

        this.renderRecentTransactions();
        this.renderCharts();
    }

    renderRecentTransactions() {
        const recentList = document.getElementById('recent-transactions');
        const recent = [...this.transactions]
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5);

        if (recent.length === 0) {
            recentList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📋</div>
                    <h3>No transactions yet</h3>
                    <p>Add your first transaction to get started</p>
                </div>
            `;
            return;
        }

        recentList.innerHTML = recent.map(t => this.createTransactionHTML(t)).join('');
    }

    renderTransactions() {
        const tbody = document.getElementById('all-transactions');
        const sorted = [...this.transactions].sort((a, b) => 
            new Date(b.date) - new Date(a.date)
        );

        if (sorted.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        <div class="empty-state-icon">📋</div>
                        <h3>No transactions yet</h3>
                        <p>Add your first transaction to get started</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = sorted.map(t => `
            <tr>
                <td>${this.formatDate(t.date)}</td>
                <td>${t.description}</td>
                <td><span class="category-badge ${t.category}">${t.category}</span></td>
                <td><span class="type-badge ${t.type}">${t.type}</span></td>
                <td class="${t.type}">${this.formatCurrency(t.amount)}</td>
                <td>
                    <button class="action-btn" onclick="tracker.deleteTransaction(${t.id})">🗑️</button>
                </td>
            </tr>
        `).join('');
    }

    filterTransactions() {
        const search = document.getElementById('search-transactions').value.toLowerCase();
        const category = document.getElementById('filter-category').value;
        
        const filtered = this.transactions.filter(t => {
            const matchesSearch = t.description.toLowerCase().includes(search);
            const matchesCategory = !category || t.category === category;
            return matchesSearch && matchesCategory;
        });

        const tbody = document.getElementById('all-transactions');
        const sorted = [...filtered].sort((a, b) => 
            new Date(b.date) - new Date(a.date)
        );

        tbody.innerHTML = sorted.map(t => `
            <tr>
                <td>${this.formatDate(t.date)}</td>
                <td>${t.description}</td>
                <td><span class="category-badge ${t.category}">${t.category}</span></td>
                <td><span class="type-badge ${t.type}">${t.type}</span></td>
                <td class="${t.type}">${this.formatCurrency(t.amount)}</td>
                <td>
                    <button class="action-btn" onclick="tracker.deleteTransaction(${t.id})">🗑️</button>
                </td>
            </tr>
        `).join('');
    }

    createTransactionHTML(t) {
        const categoryIcons = {
            food: '🍔',
            transport: '🚗',
            shopping: '🛍️',
            entertainment: '🎬',
            bills: '📄',
            health: '⚕️',
            salary: '💰',
            freelance: '💻',
            investment: '📈',
            other: '📦'
        };

        return `
            <div class="transaction-item">
                <div class="transaction-info">
                    <div class="transaction-icon ${t.category}">
                        ${categoryIcons[t.category] || '📦'}
                    </div>
                    <div class="transaction-details">
                        <h4>${t.description}</h4>
                        <p>${this.formatDate(t.date)} • ${t.category}</p>
                    </div>
                </div>
                <div class="transaction-amount ${t.type}">
                    ${t.type === 'income' ? '+' : '-'}${this.formatCurrency(t.amount)}
                </div>
            </div>
        `;
    }

    // Charts
    renderCharts() {
        this.updateTrendChart(7);
        this.updateCategoryChart();
    }

    updateTrendChart(days) {
        const ctx = document.getElementById('trend-chart').getContext('2d');
        
        // Generate last N days
        const labels = [];
        const incomeData = [];
        const expenseData = [];
        
        for (let i = days - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
            
            const dayTransactions = this.transactions.filter(t => t.date === dateStr);
            incomeData.push(dayTransactions
                .filter(t => t.type === 'income')
                .reduce((sum, t) => sum + t.amount, 0));
            expenseData.push(dayTransactions
                .filter(t => t.type === 'expense')
                .reduce((sum, t) => sum + t.amount, 0));
        }

        if (this.charts.trend) {
            this.charts.trend.destroy();
        }

        this.charts.trend = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Income',
                        data: incomeData,
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        fill: true,
                        tension: 0.4
                    },
                    {
                        label: 'Expenses',
                        data: expenseData,
                        borderColor: '#ef4444',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        fill: true,
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => this.formatCurrency(value, false)
                        }
                    }
                }
            }
        });
    }

    updateCategoryChart() {
        const ctx = document.getElementById('category-chart').getContext('2d');
        
        const expensesByCategory = {};
        this.transactions
            .filter(t => t.type === 'expense')
            .forEach(t => {
                expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
            });

        const labels = Object.keys(expensesByCategory);
        const data = Object.values(expensesByCategory);

        if (this.charts.category) {
            this.charts.category.destroy();
        }

        this.charts.category = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels.map(l => l.charAt(0).toUpperCase() + l.slice(1)),
                datasets: [{
                    data: data,
                    backgroundColor: [
                        '#6366f1',
                        '#10b981',
                        '#f59e0b',
                        '#ef4444',
                        '#8b5cf6',
                        '#ec4899',
                        '#14b8a6',
                        '#f97316'
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            boxWidth: 12,
                            padding: 10,
                            font: {
                                size: 11
                            }
                        }
                    }
                }
            }
        });
    }

    // Analytics
    renderAnalytics() {
        this.renderMonthlyChart();
        this.renderTopCategories();
        this.renderInsights();
    }

    renderMonthlyChart() {
        const ctx = document.getElementById('monthly-chart').getContext('2d');
        
        const monthlyData = {};
        this.transactions.forEach(t => {
            const month = t.date.substring(0, 7);
            if (!monthlyData[month]) {
                monthlyData[month] = { income: 0, expense: 0 };
            }
            monthlyData[month][t.type] += t.amount;
        });

        const sortedMonths = Object.keys(monthlyData).sort();
        const labels = sortedMonths.map(m => {
            const [year, month] = m.split('-');
            return new Date(year, month - 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        });

        if (this.charts.monthly) {
            this.charts.monthly.destroy();
        }

        this.charts.monthly = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Income',
                        data: sortedMonths.map(m => monthlyData[m].income),
                        backgroundColor: '#10b981'
                    },
                    {
                        label: 'Expenses',
                        data: sortedMonths.map(m => monthlyData[m].expense),
                        backgroundColor: '#ef4444'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => this.formatCurrency(value, false)
                        }
                    }
                }
            }
        });
    }

    renderTopCategories() {
        const expensesByCategory = {};
        this.transactions
            .filter(t => t.type === 'expense')
            .forEach(t => {
                expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
            });

        const sorted = Object.entries(expensesByCategory)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        const total = sorted.reduce((sum, [, amount]) => sum + amount, 0);

        const container = document.getElementById('top-categories');
        
        if (sorted.length === 0) {
            container.innerHTML = '<p class="empty-state">No expense data available</p>';
            return;
        }

        container.innerHTML = sorted.map(([category, amount]) => {
            const percentage = (amount / total * 100).toFixed(1);
            const categoryIcons = {
                food: '🍔',
                transport: '🚗',
                shopping: '🛍️',
                entertainment: '🎬',
                bills: '📄',
                health: '⚕️',
                other: '📦'
            };
            
            return `
                <div class="category-item">
                    <div class="category-item-info">
                        <span>${categoryIcons[category] || '📦'}</span>
                        <span>${category.charAt(0).toUpperCase() + category.slice(1)}</span>
                    </div>
                    <div class="category-progress">
                        <div class="category-progress-bar" style="width: ${percentage}%"></div>
                    </div>
                    <span>${this.formatCurrency(amount)}</span>
                </div>
            `;
        }).join('');
    }

    renderInsights() {
        const container = document.getElementById('insights');
        const insights = [];

        // Calculate insights
        const totalIncome = this.transactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const totalExpense = this.transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        const currentMonth = new Date().toISOString().substring(0, 7);
        const monthlyExpense = this.transactions
            .filter(t => t.type === 'expense' && t.date.startsWith(currentMonth))
            .reduce((sum, t) => sum + t.amount, 0);

        // Budget insight
        const budgetPercentage = (monthlyExpense / this.settings.monthlyBudget * 100).toFixed(0);
        if (budgetPercentage > 80) {
            insights.push({
                icon: '⚠️',
                title: 'Budget Alert',
                text: `You've used ${budgetPercentage}% of your monthly budget`
            });
        }

        // Savings insight
        if (totalIncome > totalExpense) {
            const savingsRate = ((totalIncome - totalExpense) / totalIncome * 100).toFixed(1);
            insights.push({
                icon: '💰',
                title: 'Good Savings!',
                text: `You're saving ${savingsRate}% of your income`
            });
        }

        // Top spending category
        const expensesByCategory = {};
        this.transactions
            .filter(t => t.type === 'expense')
            .forEach(t => {
                expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
            });
        
        const topCategory = Object.entries(expensesByCategory)
            .sort((a, b) => b[1] - a[1])[0];
        
        if (topCategory) {
            insights.push({
                icon: '📊',
                title: 'Top Spending',
                text: `${topCategory[0].charAt(0).toUpperCase() + topCategory[0].slice(1)} is your highest expense category`
            });
        }

        if (insights.length === 0) {
            container.innerHTML = '<p class="empty-state">Add more transactions to see insights</p>';
            return;
        }

        container.innerHTML = insights.map(i => `
            <div class="insight-item">
                <span class="insight-icon">${i.icon}</span>
                <div class="insight-content">
                    <h4>${i.title}</h4>
                    <p>${i.text}</p>
                </div>
            </div>
        `).join('');
    }

    // Settings
    loadSettings() {
        document.getElementById('currency-setting').value = this.settings.currency;
        document.getElementById('budget-setting').value = this.settings.monthlyBudget;
    }

    exportData() {
        const data = {
            transactions: this.transactions,
            settings: this.settings,
            exportDate: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `expense-data-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    clearAllData() {
        if (confirm('Are you sure you want to delete all data? This cannot be undone.')) {
            this.transactions = [];
            this.saveData('transactions', []);
            this.renderDashboard();
            this.renderTransactions();
            this.renderAnalytics();
        }
    }

    // Utilities
    formatCurrency(amount, withSymbol = true) {
        const symbols = {
            USD: '$',
            EUR: '€',
            GBP: '£',
            JPY: '¥'
        };
        
        const symbol = withSymbol ? (symbols[this.settings.currency] || '$') : '';
        return `${symbol}${amount.toFixed(2)}`;
    }

    formatDate(dateStr) {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric', 
            year: 'numeric' 
        });
    }

    updateDateDisplay() {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        document.getElementById('current-date').textContent = 
            new Date().toLocaleDateString('en-US', options);
    }
}

// Initialize the app
const tracker = new ExpenseTracker();
