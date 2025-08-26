// メインアプリケーションクラス（コンパクト版）
class TeamManagementApp {
    constructor() {
        console.log('TeamManagementApp constructor called');
        
        this.employees = [];
        this.teams = [];
        this.teamMembers = [];
        this.departments = [];
        this.operationHistory = [];
        this.currentEmployeeId = null;
        this.currentTeamId = null;
        this.currentDepartmentId = null;
        this.currentEmployeeDetailId = null;
        this.currentAvatarData = null;
        this.draggedEmployee = null;
        this.selectedEmployees = new Set();

        this.isLoading = false;
        this.lastUpdate = {
            employees: 0,
            teams: 0,
            teamMembers: 0,
            departments: 0,
            operationHistory: 0
        };

        // 初期化を遅延実行
        setTimeout(() => {
            this.init();
        }, 100);
    }

    // 初期化
    async init() {
        console.log('TeamManagementApp init called');
        try {
            await this.loadData();
            this.setupEventListeners();
            this.render();
            console.log('TeamManagementApp initialization complete');
        } catch (error) {
            console.error('Initialization error:', error);
        }
    }

    // イベントリスナーのセットアップ（シンプル版）
    setupEventListeners() {
        console.log('Setting up event listeners...');
        
        // デバッグ用：すべてのボタンを確認
        const buttons = {
            'showHistoryBtn': () => this.showHistoryModal(),
            'manageDepartmentsBtn': () => this.openDepartmentManagementModal(),
            'addEmployeeBtn': () => this.openEmployeeModal(),
            'addTeamBtn': () => this.openTeamModal(),
            'mobileMenuBtn': () => this.toggleMobileMenu()
        };

        for (const [id, handler] of Object.entries(buttons)) {
            const btn = document.getElementById(id);
            if (btn) {
                console.log(`Found button: ${id}`);
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    console.log(`Button clicked: ${id}`);
                    handler();
                });
            } else {
                console.warn(`Button not found: ${id}`);
            }
        }

        // フォーム
        const forms = {
            'employeeForm': (e) => { e.preventDefault(); this.saveEmployee(); },
            'teamForm': (e) => { e.preventDefault(); this.saveTeam(); },
            'departmentForm': (e) => { e.preventDefault(); this.saveDepartment(); }
        };

        for (const [id, handler] of Object.entries(forms)) {
            const form = document.getElementById(id);
            if (form) {
                form.addEventListener('submit', handler);
            }
        }

        // 検索
        const searchInputs = {
            'employeeSearch': (e) => this.filterEmployees(e.target.value),
            'teamSearch': (e) => this.filterTeams(e.target.value)
        };

        for (const [id, handler] of Object.entries(searchInputs)) {
            const input = document.getElementById(id);
            if (input) {
                input.addEventListener('input', handler);
            }
        }

        console.log('Event listeners setup complete');
    }

    // モーダル表示メソッド（基本版）
    showModal(modalId) {
        console.log(`Showing modal: ${modalId}`);
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
            console.log(`Modal ${modalId} shown`);
        } else {
            console.error(`Modal not found: ${modalId}`);
        }
    }

    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }
    }

    // 基本的なモーダル操作
    openEmployeeModal(employee = null) {
        console.log('Opening employee modal', employee);
        this.currentEmployeeId = employee ? employee.id : null;
        
        const modalTitle = document.getElementById('employeeModalTitle');
        if (modalTitle) {
            modalTitle.textContent = employee ? '社員編集' : '社員追加';
        }

        if (employee) {
            this.fillEmployeeForm(employee);
        } else {
            this.resetEmployeeForm();
        }

        this.updateDepartmentOptions();
        this.showModal('employeeModal');
    }

    closeEmployeeModal() {
        this.hideModal('employeeModal');
        this.currentEmployeeId = null;
    }

    openTeamModal(team = null) {
        console.log('Opening team modal', team);
        this.currentTeamId = team ? team.id : null;
        
        const modalTitle = document.getElementById('teamModalTitle');
        if (modalTitle) {
            modalTitle.textContent = team ? 'チーム編集' : 'チーム追加';
        }

        if (team) {
            this.fillTeamForm(team);
        } else {
            this.resetTeamForm();
        }

        this.showModal('teamModal');
    }

    closeTeamModal() {
        this.hideModal('teamModal');
        this.currentTeamId = null;
    }

    openDepartmentManagementModal() {
        console.log('Opening department management modal');
        this.renderDepartments();
        this.showModal('departmentManagementModal');
    }

    closeDepartmentManagementModal() {
        this.hideModal('departmentManagementModal');
    }

    openDepartmentModal(department = null) {
        console.log('Opening department modal', department);
        this.currentDepartmentId = department ? department.id : null;
        
        const modalTitle = document.getElementById('departmentModalTitle');
        if (modalTitle) {
            modalTitle.textContent = department ? '部署編集' : '部署追加';
        }

        if (department) {
            this.fillDepartmentForm(department);
        } else {
            this.resetDepartmentForm();
        }

        this.showModal('departmentModal');
    }

    closeDepartmentModal() {
        this.hideModal('departmentModal');
        this.currentDepartmentId = null;
    }

    showHistoryModal() {
        console.log('Opening history modal');
        console.log('Current operationHistory:', this.operationHistory.length, 'items');
        console.log('History data:', this.operationHistory.slice(-5)); // 最新5件をログ出力
        this.renderHistory();
        this.showModal('historyModal');
    }

    closeHistoryModal() {
        this.hideModal('historyModal');
    }

    showEmployeeDetail(employeeId) {
        console.log('Showing employee detail:', employeeId);
        const employee = this.employees.find(e => e.id === employeeId);
        if (!employee) return;

        this.currentEmployeeDetailId = employeeId;
        this.fillEmployeeDetail(employee);
        this.showModal('employeeDetailModal');
    }

    closeEmployeeDetailModal() {
        this.hideModal('employeeDetailModal');
        this.currentEmployeeDetailId = null;
    }

    openTeamMemberModal(teamId) {
        console.log('Opening team member modal:', teamId);
        const team = this.teams.find(t => t.id === teamId);
        if (!team) return;

        this.currentTeamId = teamId;
        this.selectedEmployees.clear();
        
        const teamNameElement = document.getElementById('teamMemberTeamName');
        if (teamNameElement) {
            teamNameElement.textContent = team.name;
        }

        this.showModal('teamMemberModal');
        this.loadTeamMemberModalData();
    }

    closeTeamMemberModal() {
        this.hideModal('teamMemberModal');
        this.currentTeamId = null;
        this.selectedEmployees.clear();
    }

    showConfirmModal(message, callback) {
        const messageElement = document.getElementById('confirmMessage');
        if (messageElement) {
            messageElement.textContent = message;
        }
        
        const confirmButton = document.getElementById('confirmButton');
        if (confirmButton) {
            confirmButton.onclick = () => {
                callback();
                this.closeConfirmModal();
            };
        }
        
        this.showModal('confirmModal');
    }

    closeConfirmModal() {
        this.hideModal('confirmModal');
    }

    // モバイルメニュー
    toggleMobileMenu() {
        console.log('Toggling mobile menu');
        const mobileMenu = document.getElementById('mobileMenu');
        const mobileMenuBtn = document.getElementById('mobileMenuBtn');
        
        if (mobileMenu && mobileMenuBtn) {
            if (mobileMenu.classList.contains('hidden')) {
                mobileMenu.classList.remove('hidden');
                mobileMenuBtn.innerHTML = '<i class="fas fa-times text-gray-600"></i>';
            } else {
                mobileMenu.classList.add('hidden');
                mobileMenuBtn.innerHTML = '<i class="fas fa-bars text-gray-600"></i>';
            }
        }
    }

    closeMobileMenu() {
        const mobileMenu = document.getElementById('mobileMenu');
        const mobileMenuBtn = document.getElementById('mobileMenuBtn');
        
        if (mobileMenu && mobileMenuBtn) {
            mobileMenu.classList.add('hidden');
            mobileMenuBtn.innerHTML = '<i class="fas fa-bars text-gray-600"></i>';
        }
    }

    // ローディング
    showLoading() {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.classList.remove('hidden');
        }
    }

    hideLoading() {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.classList.add('hidden');
        }
    }

    // メッセージ表示
    showTemporaryMessage(message, type = 'info') {
        console.log(`Message: ${type} - ${message}`);
        
        const existingMessage = document.getElementById('temporary-message');
        if (existingMessage) {
            existingMessage.remove();
        }

        const messageElement = document.createElement('div');
        messageElement.id = 'temporary-message';
        messageElement.className = `fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm transition-all duration-300 ${
            type === 'success' ? 'bg-green-500 text-white' :
            type === 'error' ? 'bg-red-500 text-white' :
            'bg-blue-500 text-white'
        }`;
        messageElement.innerHTML = `
            <div class="flex items-center space-x-2">
                <i class="fas ${
                    type === 'success' ? 'fa-check-circle' :
                    type === 'error' ? 'fa-exclamation-circle' :
                    'fa-info-circle'
                }"></i>
                <span>${message}</span>
            </div>
        `;
        
        document.body.appendChild(messageElement);
        
        setTimeout(() => {
            messageElement.style.opacity = '0';
            setTimeout(() => {
                if (messageElement.parentNode) {
                    messageElement.remove();
                }
            }, 300);
        }, 3000);
    }

    showAlert(message, type = 'info') {
        this.showTemporaryMessage(message, type);
    }

    // UUIDジェネレーター
    generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    // APIチェック
    async checkAPIAvailability() {
        try {
            const response = await fetch('tables/employees', { 
                method: 'GET', 
                cache: 'no-cache' 
            });
            
            // 認証エラー（401, 403）や "Not logged in" エラーの場合はAPIを利用しない
            if (response.status === 401 || response.status === 403) {
                console.log('API認証エラー - ローカルストレージモードで動作します');
                return false;
            }
            
            // レスポンス内容に "Not logged in" が含まれている場合もAPIを利用しない
            if (!response.ok) {
                const text = await response.text().catch(() => '');
                if (text.includes('Not logged in') || text.includes('detail')) {
                    console.log('API認証問題 - ローカルストレージモードで動作します');
                    return false;
                }
            }
            
            return response.ok;
        } catch (error) {
            console.log('API接続エラー - ローカルストレージモードで動作します:', error.message);
            return false;
        }
    }

    // データ読み込み（簡易版）
    async loadData() {
        console.log('Loading data...');
        try {
            const isAPIAvailable = await this.checkAPIAvailability();
            
            if (isAPIAvailable) {
                console.log('Loading from API...');
                await this.loadFromAPI();
            } else {
                console.log('Loading from localStorage...');
                await this.loadFromLocalStorage();
            }
            
            console.log('Data loaded successfully');
        } catch (error) {
            console.error('Error loading data:', error);
            await this.loadFromLocalStorage();
        }
    }

    async loadFromAPI() {
        // APIからデータ読み込み
        try {
            const responses = await Promise.all([
                fetch('tables/employees'),
                fetch('tables/teams'),
                fetch('tables/team_members'),
                fetch('tables/departments'),
                fetch('tables/operation_history')
            ]);

            if (responses[0].ok) {
                const data = await responses[0].json();
                this.employees = data.data || [];
            }
            if (responses[1].ok) {
                const data = await responses[1].json();
                this.teams = data.data || [];
            }
            if (responses[2].ok) {
                const data = await responses[2].json();
                this.teamMembers = data.data || [];
            }
            if (responses[3].ok) {
                const data = await responses[3].json();
                this.departments = data.data || [];
            }
            if (responses[4].ok) {
                const data = await responses[4].json();
                this.operationHistory = data.data || [];
            }
        } catch (error) {
            console.error('API load error:', error);
            throw error;
        }
    }

    async loadFromLocalStorage() {
        // localStorageからデータ読み込み
        this.employees = JSON.parse(localStorage.getItem('poppy_employees') || '[]');
        this.teams = JSON.parse(localStorage.getItem('poppy_teams') || '[]');
        this.teamMembers = JSON.parse(localStorage.getItem('poppy_team_members') || '[]');
        this.departments = JSON.parse(localStorage.getItem('poppy_departments') || '[]');
        this.operationHistory = JSON.parse(localStorage.getItem('poppy_operation_history') || '[]');

        // サンプルデータ作成
        if (this.employees.length === 0 && this.teams.length === 0 && this.departments.length === 0) {
            console.log('Creating sample data...');
            this.createSampleData();
        }
    }

    createSampleData() {
        // サンプル部署
        const sampleDepartments = [
            { id: this.generateUUID(), name: '開発部', description: 'システム開発・保守', color: '#3b82f6', order_index: 1 },
            { id: this.generateUUID(), name: 'デザイン部', description: 'UI/UXデザイン', color: '#f59e0b', order_index: 2 },
            { id: this.generateUUID(), name: '営業部', description: '営業・マーケティング', color: '#10b981', order_index: 3 }
        ];

        // サンプル社員
        const sampleEmployees = [
            { id: this.generateUUID(), name: '田中太郎', department: '開発部', position: 'リーダー', email: 'tanaka@poppy.com' },
            { id: this.generateUUID(), name: '佐藤花子', department: '開発部', position: 'エンジニア', email: 'sato@poppy.com' },
            { id: this.generateUUID(), name: '鈴木一郎', department: 'デザイン部', position: 'デザイナー', email: 'suzuki@poppy.com' }
        ];

        // サンプルチーム
        const sampleTeams = [
            { id: this.generateUUID(), name: 'プロジェクトA', description: 'Webアプリ開発チーム', color: '#3b82f6' },
            { id: this.generateUUID(), name: 'プロジェクトB', description: 'モバイルアプリ開発チーム', color: '#10b981' }
        ];

        this.departments = sampleDepartments;
        this.employees = sampleEmployees;
        this.teams = sampleTeams;

        // localStorageに保存
        localStorage.setItem('poppy_departments', JSON.stringify(this.departments));
        localStorage.setItem('poppy_employees', JSON.stringify(this.employees));
        localStorage.setItem('poppy_teams', JSON.stringify(this.teams));
    }

    // レンダリング（簡易版）
    render() {
        console.log('Rendering...');
        this.renderEmployees();
        this.renderTeams();
        this.updateCounts();
    }

    renderEmployees() {
        // 後でapp-render.jsから読み込み
        console.log('Rendering employees...');
    }

    renderTeams() {
        // 後でapp-render.jsから読み込み
        console.log('Rendering teams...');
    }

    renderDepartments() {
        // 後でapp-render.jsから読み込み
        console.log('Rendering departments...');
    }

    renderHistory() {
        const container = document.getElementById('historyList');
        if (!container) {
            console.error('historyList container not found');
            return;
        }
        
        console.log('Rendering history...', this.operationHistory.length, 'items');
        
        if (this.operationHistory.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8">
                    <i class="fas fa-history text-gray-300 text-3xl mb-3"></i>
                    <p class="text-gray-500">操作履歴がありません。</p>
                </div>
            `;
            return;
        }
        
        // 最新の履歴から順に表示
        const sortedHistory = [...this.operationHistory].sort((a, b) => {
            const timeA = new Date(a.timestamp || a.created_at || 0).getTime();
            const timeB = new Date(b.timestamp || b.created_at || 0).getTime();
            return timeB - timeA;
        });
        
        container.innerHTML = sortedHistory.map(item => {
            const timestamp = new Date(item.timestamp || item.created_at);
            const timeStr = timestamp.toLocaleString('ja-JP');
            
            // 操作タイプに応じたアイコンと色を設定
            let icon = 'fas fa-edit';
            let colorClass = 'text-blue-600';
            
            switch (item.operation_type) {
                case 'create':
                    icon = 'fas fa-plus';
                    colorClass = 'text-green-600';
                    break;
                case 'edit':
                    icon = 'fas fa-edit';
                    colorClass = 'text-blue-600';
                    break;
                case 'delete':
                    icon = 'fas fa-trash';
                    colorClass = 'text-red-600';
                    break;
                case 'add_member':
                    icon = 'fas fa-user-plus';
                    colorClass = 'text-indigo-600';
                    break;
                case 'remove_member':
                    icon = 'fas fa-user-minus';
                    colorClass = 'text-orange-600';
                    break;
            }
            
            return `
                <div class="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div class="flex items-start space-x-3">
                        <div class="flex-shrink-0">
                            <i class="${icon} ${colorClass}"></i>
                        </div>
                        <div class="flex-1 min-w-0">
                            <p class="text-sm text-gray-900">${item.description}</p>
                            <p class="text-xs text-gray-500 mt-1">${timeStr}</p>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    updateCounts() {
        const employeeCount = document.getElementById('employeeCount');
        if (employeeCount) {
            employeeCount.textContent = `${this.employees.length}人`;
        }

        const teamCount = document.getElementById('teamCount');
        if (teamCount) {
            teamCount.textContent = `${this.teams.length}チーム`;
        }
    }

    updateDepartmentOptions() {
        const select = document.getElementById('employeeDepartment');
        if (select) {
            const currentValue = select.value;
            select.innerHTML = '<option value="">部署を選択してください</option>';
            
            this.departments
                .sort((a, b) => (a.order_index || 0) - (b.order_index || 0))
                .forEach(dept => {
                    const option = document.createElement('option');
                    option.value = dept.name;
                    option.textContent = dept.name;
                    select.appendChild(option);
                });
            
            select.value = currentValue;
        }
    }

    // フォーム操作
    fillEmployeeForm(employee) {
        const fields = {
            'employeeId': employee.id,
            'employeeName': employee.name,
            'employeeDepartment': employee.department,
            'employeePosition': employee.position,
            'employeeEmail': employee.email
        };

        for (const [id, value] of Object.entries(fields)) {
            const element = document.getElementById(id);
            if (element) {
                element.value = value || '';
            }
        }
    }

    resetEmployeeForm() {
        const form = document.getElementById('employeeForm');
        if (form) {
            form.reset();
        }
        document.getElementById('employeeId').value = '';
    }

    fillTeamForm(team) {
        const fields = {
            'teamId': team.id,
            'teamName': team.name,
            'teamDescription': team.description,
            'teamColor': team.color || '#3b82f6'
        };

        for (const [id, value] of Object.entries(fields)) {
            const element = document.getElementById(id);
            if (element) {
                element.value = value || '';
            }
        }
    }

    resetTeamForm() {
        const form = document.getElementById('teamForm');
        if (form) {
            form.reset();
        }
        document.getElementById('teamId').value = '';
        document.getElementById('teamColor').value = '#3b82f6';
    }

    fillDepartmentForm(department) {
        const fields = {
            'departmentId': department.id,
            'departmentName': department.name,
            'departmentDescription': department.description,
            'departmentColor': department.color || '#8b5cf6'
        };

        for (const [id, value] of Object.entries(fields)) {
            const element = document.getElementById(id);
            if (element) {
                element.value = value || '';
            }
        }
    }

    resetDepartmentForm() {
        const form = document.getElementById('departmentForm');
        if (form) {
            form.reset();
        }
        document.getElementById('departmentId').value = '';
        document.getElementById('departmentColor').value = '#8b5cf6';
    }

    fillEmployeeDetail(employee) {
        // 詳細表示の実装
        console.log('Filling employee detail:', employee);
    }

    loadTeamMemberModalData() {
        // チームメンバーモーダルのデータ読み込み
        console.log('Loading team member modal data...');
    }

    // フィルター
    filterEmployees(searchTerm) {
        console.log('Filtering employees:', searchTerm);
    }

    filterTeams(searchTerm) {
        console.log('Filtering teams:', searchTerm);
    }

    // 保存（スタブ）
    async saveEmployee() {
        console.log('Saving employee...');
        this.showTemporaryMessage('保存機能は後で実装されます', 'info');
        this.closeEmployeeModal();
    }

    async saveTeam() {
        console.log('Saving team...');
        this.showTemporaryMessage('保存機能は後で実装されます', 'info');
        this.closeTeamModal();
    }

    async saveDepartment() {
        console.log('Saving department...');
        this.showTemporaryMessage('保存機能は後で実装されます', 'info');
        this.closeDepartmentModal();
    }
}

// グローバル関数定義
window.closeEmployeeModal = function() {
    if (window.app) window.app.closeEmployeeModal();
};

window.closeTeamModal = function() {
    if (window.app) window.app.closeTeamModal();
};

window.closeDepartmentModal = function() {
    if (window.app) window.app.closeDepartmentModal();
};

window.closeDepartmentManagementModal = function() {
    if (window.app) window.app.closeDepartmentManagementModal();
};

window.openDepartmentModal = function() {
    if (window.app) window.app.openDepartmentModal();
};

window.closeEmployeeDetailModal = function() {
    if (window.app) window.app.closeEmployeeDetailModal();
};

window.closeConfirmModal = function() {
    if (window.app) window.app.closeConfirmModal();
};

window.closeTeamMemberModal = function() {
    if (window.app) window.app.closeTeamMemberModal();
};

window.closeHistoryModal = function() {
    if (window.app) window.app.closeHistoryModal();
};

window.exportCSV = function() {
    console.log('Export CSV clicked');
    const modal = document.getElementById('csvExportModal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
    }
};

window.closeCsvExportModal = function() {
    const modal = document.getElementById('csvExportModal');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
    }
};

window.openImportModal = function() {
    console.log('Import CSV clicked');
    const modal = document.getElementById('csvImportModal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
    }
};

window.closeCsvImportModal = function() {
    const modal = document.getElementById('csvImportModal');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
    }
};

// デバッグ関数
window.debugApp = {
    testModal: function(modalId) {
        console.log(`Testing modal: ${modalId}`);
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
            console.log('Modal shown');
        } else {
            console.error('Modal not found');
        }
    },
    
    listModals: function() {
        const modals = [
            'employeeModal',
            'teamModal',
            'departmentModal',
            'departmentManagementModal',
            'employeeDetailModal',
            'confirmModal',
            'teamMemberModal',
            'csvExportModal',
            'csvImportModal',
            'historyModal'
        ];
        
        modals.forEach(id => {
            const modal = document.getElementById(id);
            console.log(`${id}: ${modal ? 'Found' : 'Not Found'}`);
        });
    },
    
    listButtons: function() {
        const buttons = [
            'showHistoryBtn',
            'manageDepartmentsBtn',
            'addEmployeeBtn',
            'addTeamBtn',
            'csvExportBtn',
            'csvImportBtn'
        ];
        
        buttons.forEach(id => {
            const btn = document.getElementById(id);
            console.log(`${id}: ${btn ? 'Found' : 'Not Found'}`);
        });
    }
};

// アプリケーション初期化
console.log('app-main.js loaded');

// DOMContentLoadedイベントで初期化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        console.log('DOM loaded, initializing app...');
        window.app = new TeamManagementApp();
        console.log('App initialized:', window.app);
    });
} else {
    // すでにDOMが読み込まれている場合
    console.log('DOM already loaded, initializing app...');
    window.app = new TeamManagementApp();
    console.log('App initialized:', window.app);
}