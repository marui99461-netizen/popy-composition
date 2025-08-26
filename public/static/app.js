class TeamManagementApp {
    constructor() {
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
        this.employeeSortOrder = 'desc'; // 社員リストのソート順（デフォルト：降順）

        this.isLoading = false;
        this.lastUpdate = {
            employees: 0,
            teams: 0,
            teamMembers: 0,
            departments: 0,
            operationHistory: 0
        };
        
        // クラウド同期システム
        this.cloudSyncEnabled = false;
        this.syncInterval = null;
        this.syncIntervalMs = 3000; // 3秒間隔でチェック
        this.lastSyncCheck = 0;
        this.isSyncing = false;

        this.init();
    }

    // 初期化
    async init() {
        console.log('=== チーム管理アプリ初期化開始 ===');
        console.log('URL:', window.location.href);
        console.log('Environment:', {
            origin: window.location.origin,
            pathname: window.location.pathname,
            isSecure: window.location.protocol === 'https:'
        });
        
        await this.loadData();
        this.setupEventListeners();
        this.render();
        // 初期化時のAPI診断は削除（手動実行のみに変更）
        
        console.log('=== チーム管理アプリ初期化完了 ===');
        console.log('Final data state:', {
            employees: this.employees.length,
            teams: this.teams.length,
            departments: this.departments.length,
            teamMembers: this.teamMembers.length,
            operationHistory: this.operationHistory.length
        });
    }

    async testAPIConnection() {
        try {
            console.log('=== 手動API診断開始 ===');
            
            // 環境情報を詳細に表示
            console.log('環境情報:', {
                url: window.location.href,
                origin: window.location.origin,
                protocol: window.location.protocol,
                host: window.location.host,
                pathname: window.location.pathname
            });
            
            // 複数のエンドポイントをテスト
            const endpoints = [
                'tables/employees',
                'tables/teams', 
                'tables/departments',
                'tables/team_members',
                'tables/operation_history'
            ];
            
            console.log('テスト対象エンドポイント:', endpoints);
            
            for (const endpoint of endpoints) {
                console.log(`\n--- ${endpoint} をテスト中 ---`);
                try {
                    const response = await fetch(endpoint, {
                        method: 'GET',
                        cache: 'no-cache'
                    });
                    
                    console.log(`${endpoint}:`, {
                        status: response.status,
                        statusText: response.statusText,
                        ok: response.ok,
                        headers: Object.fromEntries([...response.headers.entries()])
                    });
                    
                    if (response.ok) {
                        const data = await response.json();
                        console.log(`${endpoint} データ:`, {
                            hasData: !!data,
                            recordCount: data?.data?.length || 0,
                            total: data?.total || 'unknown'
                        });
                    } else {
                        const text = await response.text();
                        console.log(`${endpoint} エラー内容:`, text.substring(0, 200));
                    }
                    
                } catch (error) {
                    console.error(`${endpoint} テストエラー:`, error);
                }
            }
            
            // 最終的なAPI可用性チェック
            const isAvailable = await this.checkAPIAvailability();
            console.log('\n=== 最終診断結果 ===');
            console.log('API利用可能:', isAvailable);
            console.log('クラウド同期状態:', this.cloudSyncEnabled);
            
            if (isAvailable && !this.cloudSyncEnabled) {
                console.log('🔄 API利用可能なのでクラウド同期を再有効化します...');
                this.enableCloudSync();
            }
            
            console.log('=== 手動API診断完了 ===');
            
        } catch (error) {
            console.error('API診断中にエラーが発生:', error);
        }
    }

    // データ読み込み（API/Local自動判定）
    async loadData(forceReload = false) {
        if (this.isLoading && !forceReload) return;
        this.isLoading = true;
        try {
            console.log('Starting data load process...');
            const isAPIAvailable = await this.checkAPIAvailability();
            console.log('API availability:', isAPIAvailable);
            
            if (isAPIAvailable) {
                console.log('Loading from API...');
                await this.loadFromAPI();
                // APIが利用可能な場合、クラウド同期を有効化
                this.enableCloudSync();
            } else {
                console.log('Loading from local storage...');
                await this.loadFromLocalStorage();
                // APIが利用できない場合、同期を無効化
                this.disableCloudSync();
            }
            
            console.log('Data loaded successfully:', {
                employees: this.employees.length,
                teams: this.teams.length,
                departments: this.departments.length,
                teamMembers: this.teamMembers.length
            });
            
        } catch (error) {
            console.error('Data loading error:', error);
            console.log('フォールバック: ローカルストレージを使用します');
            try {
                await this.loadFromLocalStorage();
            } catch (localError) {
                console.error('Local storage loading also failed:', localError);
                // 最終的な初期化でサンプルデータを作成
                this.employees = [];
                this.teams = [];
                this.teamMembers = [];
                this.departments = [];
                this.operationHistory = [];
                console.log('Creating sample data...');
                await this.createSampleDataLocal();
                
                // エラー情報を一時的に画面に表示（デバッグ用）
                if (typeof document !== 'undefined') {
                    const errorDiv = document.createElement('div');
                    errorDiv.id = 'debug-info';
                    errorDiv.style.cssText = 'position: fixed; top: 10px; right: 10px; background: #f3f4f6; border: 1px solid #d1d5db; padding: 10px; border-radius: 5px; font-family: monospace; font-size: 12px; z-index: 9999; max-width: 300px;';
                    errorDiv.innerHTML = `
                        <div><strong>デバッグ情報:</strong></div>
                        <div>API利用不可 - ローカルモード</div>
                        <div>サンプルデータを作成しました</div>
                        <div>社員: ${this.employees.length}件</div>
                        <div>チーム: ${this.teams.length}件</div>
                        <div>部署: ${this.departments.length}件</div>
                        <button onclick="this.parentNode.remove()" style="margin-top: 5px; padding: 2px 5px; font-size: 10px;">閉じる</button>
                    `;
                    document.body.appendChild(errorDiv);
                    
                    // 10秒後に自動で削除
                    setTimeout(() => {
                        if (errorDiv.parentNode) {
                            errorDiv.parentNode.removeChild(errorDiv);
                        }
                    }, 10000);
                }
            }
        } finally {
            this.isLoading = false;
        }
    }

    async checkAPIAvailability() {
        try {
            console.log('=== API接続チェック開始 ===');
            console.log('エンドポイント:', window.location.origin + '/tables/employees');
            
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000); // 5秒でタイムアウト（延長）
            
            const startTime = Date.now();
            const response = await fetch('tables/employees', { 
                method: 'GET', 
                cache: 'no-cache',
                signal: controller.signal 
            });
            const responseTime = Date.now() - startTime;
            clearTimeout(timeoutId);
            
            console.log('API応答時間:', responseTime + 'ms');
            console.log('レスポンスステータス:', response.status, response.statusText);
            console.log('レスポンスヘッダー:', Object.fromEntries([...response.headers.entries()]));
            
            // レスポンス本文を取得（デバッグ用）
            let responseText = '';
            try {
                responseText = await response.clone().text();
                console.log('レスポンス本文:', responseText.substring(0, 500) + (responseText.length > 500 ? '...' : ''));
            } catch (e) {
                console.log('レスポンス本文取得エラー:', e.message);
            }
            
            // 詳細な状態分析
            if (response.status === 401) {
                console.log('❌ API認証エラー (401 Unauthorized)');
                this.showAPIStatus('auth_error', 'API認証エラー: APIキーが無効または未設定');
                return false;
            }
            
            if (response.status === 403) {
                console.log('❌ API認証エラー (403 Forbidden)');
                this.showAPIStatus('auth_error', 'API認証エラー: アクセス権限がありません');
                return false;
            }
            
            if (response.status === 404) {
                console.log('❌ APIエンドポイントが見つかりません (404)');
                this.showAPIStatus('endpoint_error', 'APIエンドポイントが見つかりません');
                return false;
            }
            
            // レスポンス内容の詳細チェック
            if (!response.ok) {
                if (responseText.includes('Not logged in') || responseText.includes('detail')) {
                    console.log('❌ API認証問題を検出');
                    this.showAPIStatus('auth_error', 'API認証が必要です');
                    return false;
                }
                console.log('❌ APIエラー:', response.status, responseText);
                this.showAPIStatus('api_error', `APIエラー: ${response.status} ${response.statusText}`);
                return false;
            }
            
            // 成功時の詳細ログ
            console.log('✅ API接続成功！');
            let data = null;
            try {
                data = await response.json();
                console.log('取得データ:', {
                    hasData: !!data,
                    dataType: typeof data,
                    recordCount: data?.data?.length || 0
                });
            } catch (e) {
                console.log('JSONパース失敗:', e.message);
            }
            
            this.showAPIStatus('success', 'API接続成功 - クラウド同期が利用可能です');
            return true;
            
        } catch (error) {
            console.log('❌ API接続例外エラー:', error);
            if (error.name === 'AbortError') {
                console.log('原因: タイムアウト（5秒以内に応答なし）');
                this.showAPIStatus('timeout', 'API接続タイムアウト');
            } else if (error.name === 'TypeError' && error.message.includes('fetch')) {
                console.log('原因: ネットワークエラーまたはCORS問題');
                this.showAPIStatus('network_error', 'ネットワークエラーまたはCORS問題');
            } else {
                console.log('原因:', error.name, error.message);
                this.showAPIStatus('unknown_error', `接続エラー: ${error.message}`);
            }
            return false;
        }
    }

    async loadFromAPI() {
        const [employeesResponse, teamsResponse, teamMembersResponse, departmentsResponse, historyResponse] =
            await Promise.all([
                fetch('tables/employees'),
                fetch('tables/teams'),
                fetch('tables/team_members'),
                fetch('tables/departments'),
                fetch('tables/operation_history')
            ]);

        const promises = [];
        if (employeesResponse.ok) promises.push(employeesResponse.json().then(d => { this.employees = d.data || []; this.lastUpdate.employees = Date.now(); }));
        if (teamsResponse.ok) promises.push(teamsResponse.json().then(d => { this.teams = d.data || []; this.lastUpdate.teams = Date.now(); }));
        if (teamMembersResponse.ok) promises.push(teamMembersResponse.json().then(d => { this.teamMembers = d.data || []; this.lastUpdate.teamMembers = Date.now(); }));
        if (departmentsResponse.ok) promises.push(departmentsResponse.json().then(d => { this.departments = d.data || []; this.lastUpdate.departments = Date.now(); }));
        if (historyResponse.ok) promises.push(historyResponse.json().then(d => { this.operationHistory = d.data || []; this.lastUpdate.operationHistory = Date.now(); }));
        await Promise.all(promises);
    }

    async loadFromLocalStorage() {
        this.employees = JSON.parse(localStorage.getItem('poppy_employees') || '[]');
        this.teams = JSON.parse(localStorage.getItem('poppy_teams') || '[]');
        this.teamMembers = JSON.parse(localStorage.getItem('poppy_team_members') || '[]');
        this.departments = JSON.parse(localStorage.getItem('poppy_departments') || '[]');
        this.operationHistory = JSON.parse(localStorage.getItem('poppy_operation_history') || '[]');

        if (this.employees.length === 0 && this.teams.length === 0 && this.departments.length === 0) {
            await this.createSampleDataLocal();
        }

        const now = Date.now();
        this.lastUpdate.employees = now;
        this.lastUpdate.teams = now;
        this.lastUpdate.teamMembers = now;
        this.lastUpdate.departments = now;
        this.lastUpdate.operationHistory = now;
    }

    async refreshData(dataType) {
        if (this.isLoading) return;
        try {
            const isAPIAvailable = await this.checkAPIAvailability();
            if (isAPIAvailable) {
                await this.refreshFromAPI(dataType);
            } else {
                await this.refreshFromLocalStorage(dataType);
            }
        } catch {
            await this.refreshFromLocalStorage(dataType);
        }
    }

    async refreshFromAPI(dataType) {
        switch (dataType) {
            case 'employees': {
                const res = await fetch('tables/employees');
                if (res.ok) { const data = await res.json(); this.employees = data.data || []; this.lastUpdate.employees = Date.now(); }
                break;
            }
            case 'teams': {
                const res = await fetch('tables/teams');
                if (res.ok) { const data = await res.json(); this.teams = data.data || []; this.lastUpdate.teams = Date.now(); }
                break;
            }
            case 'teamMembers': {
                const res = await fetch('tables/team_members');
                if (res.ok) { const data = await res.json(); this.teamMembers = data.data || []; this.lastUpdate.teamMembers = Date.now(); }
                break;
            }
            case 'departments': {
                const res = await fetch('tables/departments');
                if (res.ok) { const data = await res.json(); this.departments = data.data || []; this.lastUpdate.departments = Date.now(); }
                break;
            }
            case 'operationHistory': {
                const res = await fetch('tables/operation_history');
                if (res.ok) { const data = await res.json(); this.operationHistory = data.data || []; this.lastUpdate.operationHistory = Date.now(); }
                break;
            }
        }
    }

    async refreshFromLocalStorage(dataType) {
        switch (dataType) {
            case 'employees':
                this.employees = JSON.parse(localStorage.getItem('poppy_employees') || '[]');
                this.lastUpdate.employees = Date.now(); break;
            case 'teams':
                this.teams = JSON.parse(localStorage.getItem('poppy_teams') || '[]');
                this.lastUpdate.teams = Date.now(); break;
            case 'teamMembers':
                this.teamMembers = JSON.parse(localStorage.getItem('poppy_team_members') || '[]');
                this.lastUpdate.teamMembers = Date.now(); break;
            case 'departments':
                this.departments = JSON.parse(localStorage.getItem('poppy_departments') || '[]');
                this.lastUpdate.departments = Date.now(); break;
            case 'operationHistory':
                this.operationHistory = JSON.parse(localStorage.getItem('poppy_operation_history') || '[]');
                this.lastUpdate.operationHistory = Date.now(); break;
        }
    }

    async createSampleDataLocal() {
        const sampleDepartments = [
            { name: '開発部', description: 'システム開発・保守', color: '#3b82f6', order_index: 1 },
            { name: 'デザイン部', description: 'UI/UXデザイン', color: '#f59e0b', order_index: 2 },
            { name: '営業部', description: '営業・マーケティング', color: '#10b981', order_index: 3 },
            { name: '人事部', description: '人事・総務', color: '#8b5cf6', order_index: 4 },
            { name: '経理部', description: '経理・財務', color: '#ef4444', order_index: 5 },
        ];
        const sampleEmployees = [
            { name: '田中太郎', department: '開発部', position: 'リーダー', email: 'tanaka@poppy.com' },
            { name: '佐藤花子', department: '開発部', position: 'エンジニア', email: 'sato@poppy.com' },
            { name: '鈴木一郎', department: 'デザイン部', position: 'デザイナー', email: 'suzuki@poppy.com' },
            { name: '高橋美咲', department: '営業部', position: 'マネージャー', email: 'takahashi@poppy.com' },
            { name: '中村健太', department: '開発部', position: 'エンジニア', email: 'nakamura@poppy.com' },
            { name: '山田良子', department: 'デザイン部', position: 'リーダー', email: 'yamada@poppy.com' },
        ];
        const sampleTeams = [
            { name: 'プロジェクトA', description: 'Webアプリ開発チーム', color: '#3b82f6' },
            { name: 'プロジェクトB', description: 'モバイルアプリ開発チーム', color: '#10b981' },
            { name: '新規事業チーム', description: '新サービス企画・開発', color: '#f59e0b' },
        ];
        sampleDepartments.forEach(dept => this.createDepartmentLocal(dept));
        sampleEmployees.forEach(emp => this.createEmployeeLocal(emp));
        sampleTeams.forEach(team => this.createTeamLocal(team));
    }

    setupEventListeners() {
        // モバイルメニュー
        const mobileMenuBtn = document.getElementById('mobileMenuBtn');
        if (mobileMenuBtn) {
            mobileMenuBtn.addEventListener('click', () => this.toggleMobileMenu());
        }

        // 操作履歴ボタン
        const showHistoryBtn = document.getElementById('showHistoryBtn');
        if (showHistoryBtn) {
            showHistoryBtn.addEventListener('click', () => {
                console.log('History button clicked');
                this.showHistoryModal();
            });
        }
        const showHistoryBtnMobile = document.getElementById('showHistoryBtnMobile');
        if (showHistoryBtnMobile) {
            showHistoryBtnMobile.addEventListener('click', () => {
                this.showHistoryModal();
                this.closeMobileMenu();
            });
        }

        // 部署管理ボタン
        const manageDepartmentsBtn = document.getElementById('manageDepartmentsBtn');
        if (manageDepartmentsBtn) {
            manageDepartmentsBtn.addEventListener('click', () => {
                console.log('Department management button clicked');
                this.openDepartmentManagementModal();
            });
        }
        const manageDepartmentsBtnMobile = document.getElementById('manageDepartmentsBtnMobile');
        if (manageDepartmentsBtnMobile) {
            manageDepartmentsBtnMobile.addEventListener('click', () => {
                this.openDepartmentManagementModal();
                this.closeMobileMenu();
            });
        }

        // 社員追加ボタン
        const addEmployeeBtn = document.getElementById('addEmployeeBtn');
        if (addEmployeeBtn) {
            addEmployeeBtn.addEventListener('click', () => {
                console.log('Add employee button clicked');
                this.openEmployeeModal();
            });
        }
        const addEmployeeBtnMobile = document.getElementById('addEmployeeBtnMobile');
        if (addEmployeeBtnMobile) {
            addEmployeeBtnMobile.addEventListener('click', () => {
                this.openEmployeeModal();
                this.closeMobileMenu();
            });
        }

        // チーム追加ボタン
        const addTeamBtn = document.getElementById('addTeamBtn');
        if (addTeamBtn) {
            addTeamBtn.addEventListener('click', () => {
                console.log('Add team button clicked');
                this.openTeamModal();
            });
        }
        const addTeamBtnMobile = document.getElementById('addTeamBtnMobile');
        if (addTeamBtnMobile) {
            addTeamBtnMobile.addEventListener('click', () => {
                this.openTeamModal();
                this.closeMobileMenu();
            });
        }

        // CSV関連ボタン
        const csvExportBtn = document.getElementById('csvExportBtn');
        if (csvExportBtn) {
            csvExportBtn.addEventListener('click', () => exportCSV());
        }
        const csvExportBtnMobile = document.getElementById('csvExportBtnMobile');
        if (csvExportBtnMobile) {
            csvExportBtnMobile.addEventListener('click', () => {
                exportCSV();
                this.closeMobileMenu();
            });
        }

        const csvImportBtn = document.getElementById('csvImportBtn');
        if (csvImportBtn) {
            csvImportBtn.addEventListener('click', () => openImportModal());
        }
        const csvImportBtnMobile = document.getElementById('csvImportBtnMobile');
        if (csvImportBtnMobile) {
            csvImportBtnMobile.addEventListener('click', () => {
                openImportModal();
                this.closeMobileMenu();
            });
        }

        // フォーム
        const employeeForm = document.getElementById('employeeForm');
        if (employeeForm) {
            employeeForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveEmployee();
            });
        }
        
        const teamForm = document.getElementById('teamForm');
        if (teamForm) {
            teamForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveTeam();
            });
        }
        
        const departmentForm = document.getElementById('departmentForm');
        if (departmentForm) {
            departmentForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveDepartment();
            });
        }

        // 検索フィールド
        const employeeSearch = document.getElementById('employeeSearch');
        if (employeeSearch) {
            employeeSearch.addEventListener('input', (e) => this.filterEmployees(e.target.value));
        }
        
        // 並べ替えフィールド
        const employeeSort = document.getElementById('employeeSort');
        if (employeeSort) {
            employeeSort.addEventListener('change', () => this.renderEmployees());
        }
        
        // 昇順・降順ボタン
        const sortAscBtn = document.getElementById('sortAscBtn');
        const sortDescBtn = document.getElementById('sortDescBtn');
        if (sortAscBtn && sortDescBtn) {
            sortDescBtn.addEventListener('click', () => {
                this.setSortOrder('desc');
                this.renderEmployees();
            });
            sortAscBtn.addEventListener('click', () => {
                this.setSortOrder('asc');
                this.renderEmployees();
            });
        }
        
        const employeeName = document.getElementById('employeeName');
        if (employeeName) {
            employeeName.addEventListener('input', () => {
                if (!this.currentAvatarData) this.updateAvatarPreview(null);
            });
        }
        
        const teamSearch = document.getElementById('teamSearch');
        if (teamSearch) {
            teamSearch.addEventListener('input', (e) => this.filterTeams(e.target.value));
        }

        // ビュー切り替えボタン
        const gridViewBtn = document.getElementById('gridViewBtn');
        if (gridViewBtn) {
            gridViewBtn.addEventListener('click', () => this.changeView('grid'));
        }
        
        const listViewBtn = document.getElementById('listViewBtn');
        if (listViewBtn) {
            listViewBtn.addEventListener('click', () => this.changeView('list'));
        }
    }

    // モーダル系
    openEmployeeModal(employee = null) {
        this.currentEmployeeId = employee ? employee.id : null;
        this.currentAvatarData = null;
        document.getElementById('employeeModalTitle').textContent = employee ? '社員編集' : '社員追加';

        if (employee) {
            document.getElementById('employeeId').value = employee.id;
            document.getElementById('employeeName').value = employee.name || '';
            document.getElementById('employeeDepartment').value = employee.department || '';
            document.getElementById('employeePosition').value = employee.position || '';
            document.getElementById('employeeEmail').value = employee.email || '';
            if (employee.avatar_url) {
                this.currentAvatarData = employee.avatar_url;
                this.updateAvatarPreview(employee.avatar_url);
            } else {
                this.updateAvatarPreview(null);
            }
        } else {
            document.getElementById('employeeForm').reset();
            document.getElementById('employeeId').value = '';
            document.getElementById('avatarUpload').value = '';
            this.updateAvatarPreview(null);
        }

        this.updateDepartmentOptions();
        const modal = document.getElementById('employeeModal');
        modal.classList.remove('hidden'); modal.style.display = 'flex';
        setTimeout(() => document.getElementById('employeeName').focus(), 100);
    }

    openEmployeeModalById(employeeId) {
        if (!employeeId) { this.openEmployeeModal(null); return; }
        const employee = this.employees.find(emp => emp.id === employeeId);
        if (!employee) { this.showTemporaryMessage('社員が見つかりません', 'error'); return; }
        try { this.openEmployeeModal(employee); }
        catch (error) { console.error('Error opening employee modal:', error); this.showTemporaryMessage('モーダルを開く際にエラーが発生しました', 'error'); }
    }

    closeEmployeeModal() {
        const modal = document.getElementById('employeeModal');
        modal.classList.add('hidden'); modal.style.display = 'none';
        this.currentEmployeeId = null;
    }

    openTeamModal(team = null) {
        this.currentTeamId = team ? team.id : null;
        document.getElementById('teamModalTitle').textContent = team ? 'チーム編集' : 'チーム追加';

        if (team) {
            document.getElementById('teamId').value = team.id;
            document.getElementById('teamName').value = team.name || '';
            document.getElementById('teamDescription').value = team.description || '';
            document.getElementById('teamColor').value = team.color || '#3b82f6';
        } else {
            document.getElementById('teamForm').reset();
            document.getElementById('teamId').value = '';
            document.getElementById('teamColor').value = '#3b82f6';
        }

        this.updateTeamDescriptionCounter();
        this.setupTeamDescriptionCounter();
        const modal = document.getElementById('teamModal');
        modal.classList.remove('hidden'); modal.style.display = 'flex';
        setTimeout(() => document.getElementById('teamName').focus(), 100);
    }

    closeTeamModal() {
        const modal = document.getElementById('teamModal');
        modal.classList.add('hidden'); modal.style.display = 'none';
        this.currentTeamId = null;
    }

    openDepartmentManagementModal() {
        console.log('Opening department management modal');
        this.renderDepartments();
        const modal = document.getElementById('departmentManagementModal');
        if (modal) {
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
            // Force reflow to ensure the modal is displayed
            modal.offsetHeight;
        } else {
            console.error('Department management modal not found');
        }
    }

    closeDepartmentManagementModal() {
        const modal = document.getElementById('departmentManagementModal');
        if (modal) {
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }
    }

    openDepartmentModal(department = null) {
        this.currentDepartmentId = department ? department.id : null;
        document.getElementById('departmentModalTitle').textContent = department ? '部署編集' : '部署追加';

        if (department) {
            document.getElementById('departmentId').value = department.id;
            document.getElementById('departmentName').value = department.name || '';
            document.getElementById('departmentDescription').value = department.description || '';
            document.getElementById('departmentColor').value = department.color || '#8b5cf6';
        } else {
            document.getElementById('departmentForm').reset();
            document.getElementById('departmentId').value = '';
            document.getElementById('departmentColor').value = '#8b5cf6';
        }

        const modal = document.getElementById('departmentModal');
        modal.classList.remove('hidden'); modal.style.display = 'flex';
        setTimeout(() => document.getElementById('departmentName').focus(), 100);
    }

    closeDepartmentModal() {
        const modal = document.getElementById('departmentModal');
        modal.classList.add('hidden'); modal.style.display = 'none';
        this.currentDepartmentId = null;
    }

    // 保存系
    async saveEmployee() {
        const employeeData = {
            name: document.getElementById('employeeName').value.trim(),
            department: document.getElementById('employeeDepartment').value,
            position: document.getElementById('employeePosition').value.trim(),
            email: document.getElementById('employeeEmail').value.trim(),
            avatar_url: this.currentAvatarData || null
        };
        if (!employeeData.name) { this.showTemporaryMessage('社員名を入力してください', 'error'); return; }

        try {
            this.showLoading();
            if (this.currentEmployeeId) {
                await this.updateEmployee(this.currentEmployeeId, employeeData);
                await this.recordOperation('edit', 'employee', employeeData.name, `社員「${employeeData.name}」の情報を編集しました`);
            } else {
                await this.createEmployee(employeeData);
                await this.recordOperation('create', 'employee', employeeData.name, `社員「${employeeData.name}」を追加しました`);
            }
            this.closeEmployeeModal();
            await this.loadData(true);
            this.renderEmployees();
            this.updateCounts();
            this.showTemporaryMessage(this.currentEmployeeId ? '社員情報を更新しました' : '社員を追加しました', 'success');
            this.triggerSyncAfterChange();
        } catch (error) {
            console.error('社員保存エラー:', error);
            this.showTemporaryMessage(`社員情報の保存に失敗しました: ${error.message}`, 'error');
        } finally {
            this.hideLoading();
        }
    }

    async saveTeam() {
        const teamData = {
            name: document.getElementById('teamName').value.trim(),
            description: document.getElementById('teamDescription').value.trim(),
            color: document.getElementById('teamColor').value
        };
        if (!teamData.name) { this.showTemporaryMessage('チーム名を入力してください', 'error'); return; }
        if (teamData.description && teamData.description.length > 100) {
            this.showTemporaryMessage('チーム説明は100文字以内で入力してください', 'error'); return;
        }
        try {
            this.showLoading();
            if (this.currentTeamId) {
                await this.updateTeam(this.currentTeamId, teamData);
                await this.recordOperation('edit', 'team', teamData.name, `チーム「${teamData.name}」の情報を編集しました`);
            } else {
                await this.createTeam(teamData);
                await this.recordOperation('create', 'team', teamData.name, `チーム「${teamData.name}」を作成しました`);
            }
            this.closeTeamModal();
            await this.refreshData('teams');
            this.quickUpdate('team');
        } catch (error) {
            console.error('チーム保存エラー:', error);
            this.showTemporaryMessage('チーム情報の保存に失敗しました。', 'error');
        } finally {
            this.hideLoading();
        }
    }

    async saveDepartment() {
        const departmentData = {
            name: document.getElementById('departmentName').value,
            description: document.getElementById('departmentDescription').value,
            color: document.getElementById('departmentColor').value,
            order_index: this.currentDepartmentId ?
                (this.departments.find(d => d.id === this.currentDepartmentId)?.order_index || 0) :
                (this.departments.length > 0 ? Math.max(...this.departments.map(d => d.order_index || 0)) + 1 : 1)
        };
        try {
            this.showLoading();
            if (this.currentDepartmentId) {
                await this.updateDepartment(this.currentDepartmentId, departmentData);
                await this.recordOperation('edit', 'department', departmentData.name, `部署「${departmentData.name}」を編集しました`);
            } else {
                await this.createDepartment(departmentData);
                await this.recordOperation('create', 'department', departmentData.name, `部署「${departmentData.name}」を作成しました`);
            }
            this.closeDepartmentModal();
            await this.refreshData('departments');
            this.quickUpdate('department');
        } catch (error) {
            console.error('部署保存エラー:', error);
            this.showTemporaryMessage('部署情報の保存に失敗しました。', 'error');
        } finally {
            this.hideLoading();
        }
    }
    
    // === クラウド同期システム ===
    
    // クラウド同期を有効化
    enableCloudSync() {
        if (this.cloudSyncEnabled) return;
        
        console.log('🌐 クラウド同期を有効化しました');
        this.cloudSyncEnabled = true;
        this.lastSyncCheck = Date.now();
        
        // 定期的な同期チェックを開始
        this.syncInterval = setInterval(() => {
            this.checkForUpdates();
        }, this.syncIntervalMs);
        
        // 同期状態をUIに表示
        this.updateSyncStatus('enabled');
    }
    
    // クラウド同期を無効化
    disableCloudSync() {
        if (!this.cloudSyncEnabled) return;
        
        console.log('📱 ローカルモードに切り替えました');
        this.cloudSyncEnabled = false;
        
        if (this.syncInterval) {
            clearInterval(this.syncInterval);
            this.syncInterval = null;
        }
        
        // 同期状態をUIに表示
        this.updateSyncStatus('disabled');
    }
    
    // データの更新をチェック（自動同期用）
    async checkForUpdates(isManualSync = false) {
        if (this.isSyncing || !this.cloudSyncEnabled) return;
        
        try {
            this.isSyncing = true;
            
            // 手動同期の場合のみ「同期チェック中...」を表示
            if (isManualSync) {
                this.updateSyncStatus('checking');
            }
            
            // 各データタイプの最終更新時刻をAPI経由で取得
            const updates = await this.getRemoteUpdateTimes();
            let hasUpdates = false;
            
            // 各データタイプをチェック
            for (const [dataType, remoteTime] of Object.entries(updates)) {
                if (remoteTime > this.lastUpdate[dataType]) {
                    console.log(`📥 ${dataType} の更新を検出: ${new Date(remoteTime).toLocaleString()}`);
                    await this.syncDataType(dataType);
                    hasUpdates = true;
                }
            }
            
            if (hasUpdates) {
                console.log('🔄 データを同期しました');
                this.render(); // 画面を更新
                
                // 他デバイスからの更新通知を表示
                this.showUpdateNotification();
                
                // 状態更新
                if (isManualSync) {
                    this.updateSyncStatus('synced');
                } else {
                    this.updateSyncStatus('uptodate'); // 自動同期では「最新」表示
                }
            } else {
                // 更新がない場合は「最新」表示
                this.updateSyncStatus('uptodate');
            }
            
        } catch (error) {
            console.error('同期チェックエラー:', error);
            this.updateSyncStatus('error');
        } finally {
            this.isSyncing = false;
        }
    }
    
    // リモートの更新時刻を取得
    async getRemoteUpdateTimes() {
        const updates = {};
        
        try {
            // 各テーブルの最新レコードの更新時刻を取得
            const dataTypes = ['employees', 'teams', 'team_members', 'departments', 'operation_history'];
            
            for (const dataType of dataTypes) {
                const response = await fetch(`tables/${dataType}?limit=1&sort=updated_at&order=desc`);
                if (response.ok) {
                    const data = await response.json();
                    if (data.data && data.data.length > 0) {
                        const latestRecord = data.data[0];
                        updates[dataType.replace('_', '')] = new Date(latestRecord.updated_at).getTime();
                    } else {
                        updates[dataType.replace('_', '')] = 0;
                    }
                }
            }
        } catch (error) {
            console.error('リモート更新時刻取得エラー:', error);
        }
        
        return updates;
    }
    
    // 特定のデータタイプを同期
    async syncDataType(dataType) {
        try {
            switch (dataType) {
                case 'employees':
                    await this.refreshData('employees');
                    break;
                case 'teams':
                    await this.refreshData('teams');
                    break;
                case 'teamMembers':
                    await this.refreshData('teamMembers');
                    break;
                case 'departments':
                    await this.refreshData('departments');
                    break;
                case 'operationHistory':
                    await this.refreshData('operationHistory');
                    break;
            }
        } catch (error) {
            console.error(`${dataType} 同期エラー:`, error);
        }
    }
    
    // 同期状態をUIに表示
    updateSyncStatus(status) {
        const statusConfig = {
            'enabled': { icon: '🌐', text: 'クラウド同期有効', color: '#10b981' },
            'disabled': { icon: '📱', text: 'ローカルモード', color: '#6b7280' },
            'checking': { icon: '🔄', text: '同期チェック中...', color: '#3b82f6' },
            'synced': { icon: '✅', text: '同期完了', color: '#10b981' },
            'uptodate': { icon: '💚', text: '最新', color: '#10b981' },
            'error': { icon: '❌', text: '同期エラー', color: '#ef4444' }
        };
        
        const config = statusConfig[status] || statusConfig['disabled'];
        const statusText = `${config.icon} ${config.text}`;
        
        // デスクトップ版の更新
        const statusIndicator = document.getElementById('syncStatus');
        if (statusIndicator) {
            statusIndicator.innerHTML = statusText;
            statusIndicator.style.color = config.color;
        }
        
        // モバイル版の更新
        const statusIndicatorMobile = document.getElementById('syncStatusMobile');
        if (statusIndicatorMobile) {
            statusIndicatorMobile.innerHTML = statusText;
            statusIndicatorMobile.style.color = config.color;
        }
    }
    
    // 他デバイスからの更新通知を表示
    showUpdateNotification() {
        // 通知メッセージを作成
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background-color: #10b981;
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            z-index: 9999;
            font-size: 14px;
            font-weight: 500;
            max-width: 350px;
            line-height: 1.4;
            animation: slideIn 0.3s ease-out;
        `;
        notification.innerHTML = '🔄 他デバイスからのデータ更新があったため、画面を最新の情報に更新しました';
        
        // CSSアニメーションを追加（まだ存在しない場合）
        if (!document.querySelector('#notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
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
        }
        
        // 通知を画面に表示
        document.body.appendChild(notification);
        
        // 4秒後に自動で非表示
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 4000);
    }
    
    // 手動同期
    async forceSyncFromCloud() {
        if (!this.cloudSyncEnabled) {
            console.log('クラウド同期が無効です');
            return;
        }
        
        try {
            this.updateSyncStatus('checking');
            console.log('🔄 手動同期を開始します...');
            
            // 手動同期フラグを付けてチェック実行
            await this.checkForUpdates(true);
            
            // 全データを再読み込み
            await this.loadFromAPI();
            this.render();
            
            console.log('✅ 手動同期が完了しました');
            this.updateSyncStatus('synced');
            
            // 一時的な成功メッセージを表示
            this.showTemporaryMessage('クラウドから最新データを取得しました', 'success');
            
        } catch (error) {
            console.error('手動同期エラー:', error);
            this.updateSyncStatus('error');
            this.showTemporaryMessage('同期に失敗しました', 'error');
        }
    }
    
    // API状態を表示
    showAPIStatus(status, message) {
        console.log(`API状態: ${status} - ${message}`);
        
        // デバッグ用の一時的なUI表示
        const existingStatus = document.getElementById('api-status-debug');
        if (existingStatus) {
            existingStatus.remove();
        }
        
        const statusDiv = document.createElement('div');
        statusDiv.id = 'api-status-debug';
        statusDiv.style.cssText = `
            position: fixed; 
            top: 10px; 
            left: 10px; 
            background: ${this.getStatusColor(status)}; 
            color: white; 
            padding: 10px 15px; 
            border-radius: 5px; 
            font-family: monospace; 
            font-size: 12px; 
            z-index: 10000; 
            max-width: 350px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        `;
        
        const statusIcon = this.getStatusIcon(status);
        statusDiv.innerHTML = `
            <div style="font-weight: bold; margin-bottom: 5px;">
                ${statusIcon} API接続診断
            </div>
            <div style="margin-bottom: 5px;">状態: ${status}</div>
            <div style="margin-bottom: 10px;">詳細: ${message}</div>
            <button onclick="this.parentNode.remove()" style="
                background: rgba(255,255,255,0.2); 
                border: none; 
                color: white; 
                padding: 3px 8px; 
                border-radius: 3px; 
                cursor: pointer; 
                font-size: 11px;
            ">閉じる</button>
        `;
        
        document.body.appendChild(statusDiv);
        
        // 15秒後に自動削除
        setTimeout(() => {
            if (statusDiv.parentNode) {
                statusDiv.parentNode.removeChild(statusDiv);
            }
        }, 15000);
    }
    
    getStatusColor(status) {
        const colors = {
            'success': '#10b981',
            'auth_error': '#ef4444',
            'endpoint_error': '#f59e0b',  
            'api_error': '#ef4444',
            'timeout': '#f59e0b',
            'network_error': '#6b7280',
            'unknown_error': '#8b5cf6'
        };
        return colors[status] || '#6b7280';
    }
    
    getStatusIcon(status) {
        const icons = {
            'success': '✅',
            'auth_error': '🔐',
            'endpoint_error': '🔍',
            'api_error': '❌',
            'timeout': '⏱️',
            'network_error': '🌐',
            'unknown_error': '❓'
        };
        return icons[status] || '❓';
    }
    
    // データ変更後の同期処理
    triggerSyncAfterChange() {
        if (this.cloudSyncEnabled) {
            // 少し遅延させて他の端末への反映を促進見 
            setTimeout(() => {
                this.checkForUpdates();
            }, 1500);
        }
    }
    
    // 社員リストのソート順を設定
    setSortOrder(order) {
        this.employeeSortOrder = order;
        
        // ボタンの表示を更新
        const sortAscBtn = document.getElementById('sortAscBtn');
        const sortDescBtn = document.getElementById('sortDescBtn');
        
        if (sortAscBtn && sortDescBtn) {
            if (order === 'desc') {
                sortDescBtn.className = 'px-3 py-1 text-xs bg-blue-500 text-white hover:bg-blue-600 transition-colors';
                sortAscBtn.className = 'px-3 py-1 text-xs bg-gray-200 text-gray-700 hover:bg-gray-300 transition-colors';
            } else {
                sortAscBtn.className = 'px-3 py-1 text-xs bg-blue-500 text-white hover:bg-blue-600 transition-colors';
                sortDescBtn.className = 'px-3 py-1 text-xs bg-gray-200 text-gray-700 hover:bg-gray-300 transition-colors';
            }
        }
    }

    // CRUD（API/Local対応）
    async createEmployee(employeeData) {
        // 同名の社員が存在するかチェック
        const existingEmployee = this.employees.find(emp => emp.name === employeeData.name);
        if (existingEmployee) {
            throw new Error(`既に同じ名前が存在します`);
        }
        
        try {
            const isAPIAvailable = await this.checkAPIAvailability();
            if (isAPIAvailable) {
                const response = await fetch('tables/employees', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(employeeData)
                });
                if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(`API Error: ${response.status} - ${errorText}`);
                }
                return await response.json();
            } else {
                return this.createEmployeeLocal(employeeData);
            }
        } catch (error) {
            // 既にエラーメッセージがある場合はそのまま再スロー
            if (error.message.includes('既に存在します')) {
                throw error;
            }
            return this.createEmployeeLocal(employeeData);
        }
    }

    generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    createEmployeeLocal(employeeData) {
        // 同名の社員が存在するかチェック
        const existingEmployee = this.employees.find(emp => emp.name === employeeData.name);
        if (existingEmployee) {
            throw new Error(`既に同じ名前が存在します`);
        }
        
        const newEmployee = { ...employeeData, id: this.generateUUID(), created_at: Date.now(), updated_at: Date.now() };
        this.employees.push(newEmployee);
        localStorage.setItem('poppy_employees', JSON.stringify(this.employees));
        // 検証（保存抜け対策）
        setTimeout(() => {
            const verifyData = JSON.parse(localStorage.getItem('poppy_employees') || '[]');
            const foundEmployee = verifyData.find(emp => emp.id === newEmployee.id);
            if (!foundEmployee) {
                try { localStorage.setItem('poppy_employees', JSON.stringify(this.employees)); } catch {}
            }
        }, 100);
        return newEmployee;
    }

    async updateEmployee(id, employeeData) {
        try {
            const isAPIAvailable = await this.checkAPIAvailability();
            if (isAPIAvailable) {
                const response = await fetch(`tables/employees/${id}`, {
                    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(employeeData)
                });
                return await response.json();
            } else {
                return this.updateEmployeeLocal(id, employeeData);
            }
        } catch {
            return this.updateEmployeeLocal(id, employeeData);
        }
    }

    updateEmployeeLocal(id, employeeData) {
        const idx = this.employees.findIndex(e => e.id === id);
        if (idx === -1) throw new Error('社員が見つかりません');
        this.employees[idx] = { ...this.employees[idx], ...employeeData, updated_at: Date.now() };
        localStorage.setItem('poppy_employees', JSON.stringify(this.employees));
        return this.employees[idx];
    }

    async deleteEmployee(id) {
        try {
            const isAPIAvailable = await this.checkAPIAvailability();
            // 所属関係の削除
            const membershipToRemove = this.teamMembers.filter(m => m.employee_id === id);
            for (const membership of membershipToRemove) {
                await this.removeFromTeam(membership.team_id, id);
            }
            
            if (isAPIAvailable) {
                const response = await fetch(`tables/employees/${id}`, { method: 'DELETE' });
                if (!response.ok) {
                    throw new Error(`API Delete Error: ${response.status}`);
                }
                // API削除成功後、ローカルデータも確実に更新
                this.employees = this.employees.filter(emp => emp.id !== id);
                localStorage.setItem('poppy_employees', JSON.stringify(this.employees));
                // データを再読み込みして最新状態に同期
                await this.refreshData('employees');
            } else {
                this.employees = this.employees.filter(emp => emp.id !== id);
                localStorage.setItem('poppy_employees', JSON.stringify(this.employees));
            }
            
            // 画面を更新
            this.render();
            
        } catch (error) {
            console.error('Employee delete error:', error);
            // フォールバック: ローカルから削除
            this.employees = this.employees.filter(emp => emp.id !== id);
            localStorage.setItem('poppy_employees', JSON.stringify(this.employees));
            this.render();
        }
    }

    async createTeam(teamData) {
        // 同名のチームが存在するかチェック
        const existingTeam = this.teams.find(team => team.name === teamData.name);
        if (existingTeam) {
            throw new Error(`既に同じ名前が存在します`);
        }
        
        try {
            const isAPIAvailable = await this.checkAPIAvailability();
            if (isAPIAvailable) {
                const response = await fetch('tables/teams', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(teamData)
                });
                if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(`API Error: ${response.status} - ${errorText}`);
                }
                return await response.json();
            } else {
                return this.createTeamLocal(teamData);
            }
        } catch (error) {
            // 既にエラーメッセージがある場合はそのまま再スロー
            if (error.message.includes('既に存在します')) {
                throw error;
            }
            return this.createTeamLocal(teamData);
        }
    }

    createTeamLocal(teamData) {
        // 同名のチームが存在するかチェック
        const existingTeam = this.teams.find(team => team.name === teamData.name);
        if (existingTeam) {
            throw new Error(`既に同じ名前が存在します`);
        }
        
        const newTeam = { ...teamData, id: this.generateUUID(), created_at: Date.now(), updated_at: Date.now() };
        this.teams.push(newTeam);
        localStorage.setItem('poppy_teams', JSON.stringify(this.teams));
        return newTeam;
    }

    async updateTeam(id, teamData) {
        try {
            const isAPIAvailable = await this.checkAPIAvailability();
            if (isAPIAvailable) {
                const response = await fetch(`tables/teams/${id}`, {
                    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(teamData)
                });
                return await response.json();
            } else {
                return this.updateTeamLocal(id, teamData);
            }
        } catch {
            return this.updateTeamLocal(id, teamData);
        }
    }

    updateTeamLocal(id, teamData) {
        const idx = this.teams.findIndex(t => t.id === id);
        if (idx === -1) throw new Error('チームが見つかりません');
        this.teams[idx] = { ...this.teams[idx], ...teamData, updated_at: Date.now() };
        localStorage.setItem('poppy_teams', JSON.stringify(this.teams));
        return this.teams[idx];
    }

    async deleteTeam(id) {
        try {
            const isAPIAvailable = await this.checkAPIAvailability();
            const membersToRemove = this.teamMembers.filter(m => m.team_id === id);
            
            if (isAPIAvailable) {
                // API経由でメンバー関係とチームを削除
                for (const member of membersToRemove) {
                    const response = await fetch(`tables/team_members/${member.id}`, { method: 'DELETE' });
                    if (!response.ok) {
                        console.error(`Failed to delete team member: ${response.status}`);
                    }
                }
                const teamResponse = await fetch(`tables/teams/${id}`, { method: 'DELETE' });
                if (!teamResponse.ok) {
                    throw new Error(`API Delete Error: ${teamResponse.status}`);
                }
                // API削除成功後、ローカルデータも確実に更新
                this.teamMembers = this.teamMembers.filter(m => m.team_id !== id);
                localStorage.setItem('poppy_team_members', JSON.stringify(this.teamMembers));
                this.teams = this.teams.filter(t => t.id !== id);
                localStorage.setItem('poppy_teams', JSON.stringify(this.teams));
                // データを再読み込み
                await this.refreshData('teams');
                await this.refreshData('teamMembers');
            } else {
                this.teamMembers = this.teamMembers.filter(m => m.team_id !== id);
                localStorage.setItem('poppy_team_members', JSON.stringify(this.teamMembers));
                this.teams = this.teams.filter(t => t.id !== id);
                localStorage.setItem('poppy_teams', JSON.stringify(this.teams));
            }
            
            // 画面を更新
            this.render();
            
        } catch (error) {
            console.error('Team delete error:', error);
            // フォールバック: ローカルから削除
            this.teamMembers = this.teamMembers.filter(m => m.team_id !== id);
            localStorage.setItem('poppy_team_members', JSON.stringify(this.teamMembers));
            this.teams = this.teams.filter(t => t.id !== id);
            localStorage.setItem('poppy_teams', JSON.stringify(this.teams));
            this.render();
        }
    }

    async createDepartment(departmentData) {
        // 同名の部署が存在するかチェック
        const existingDepartment = this.departments.find(dept => dept.name === departmentData.name);
        if (existingDepartment) {
            throw new Error(`既に同じ名前が存在します`);
        }
        
        try {
            const isAPIAvailable = await this.checkAPIAvailability();
            if (isAPIAvailable) {
                const response = await fetch('tables/departments', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(departmentData)
                });
                if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(`API Error: ${response.status} - ${errorText}`);
                }
                return await response.json();
            } else {
                return this.createDepartmentLocal(departmentData);
            }
        } catch (error) {
            // 既にエラーメッセージがある場合はそのまま再スロー
            if (error.message.includes('既に存在します')) {
                throw error;
            }
            return this.createDepartmentLocal(departmentData);
        }
    }

    createDepartmentLocal(departmentData) {
        // 同名の部署が存在するかチェック
        const existingDepartment = this.departments.find(dept => dept.name === departmentData.name);
        if (existingDepartment) {
            throw new Error(`既に同じ名前が存在します`);
        }
        
        const newDepartment = { ...departmentData, id: this.generateUUID(), created_at: Date.now(), updated_at: Date.now() };
        this.departments.push(newDepartment);
        localStorage.setItem('poppy_departments', JSON.stringify(this.departments));
        return newDepartment;
    }

    async updateDepartment(id, departmentData) {
        try {
            const isAPIAvailable = await this.checkAPIAvailability();
            if (isAPIAvailable) {
                const response = await fetch(`tables/departments/${id}`, {
                    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(departmentData)
                });
                return await response.json();
            } else {
                return this.updateDepartmentLocal(id, departmentData);
            }
        } catch {
            return this.updateDepartmentLocal(id, departmentData);
        }
    }

    updateDepartmentLocal(id, departmentData) {
        const idx = this.departments.findIndex(d => d.id === id);
        if (idx === -1) throw new Error('部署が見つかりません');
        this.departments[idx] = { ...this.departments[idx], ...departmentData, updated_at: Date.now() };
        localStorage.setItem('poppy_departments', JSON.stringify(this.departments));
        return this.departments[idx];
    }

    async deleteDepartment(id) {
        try {
            const isAPIAvailable = await this.checkAPIAvailability();
            if (isAPIAvailable) {
                const response = await fetch(`tables/departments/${id}`, { method: 'DELETE' });
                if (!response.ok) {
                    throw new Error(`API Delete Error: ${response.status}`);
                }
                // API削除成功後、ローカルデータも確実に更新
                this.departments = this.departments.filter(d => d.id !== id);
                localStorage.setItem('poppy_departments', JSON.stringify(this.departments));
                // データを再読み込み
                await this.refreshData('departments');
            } else {
                this.departments = this.departments.filter(d => d.id !== id);
                localStorage.setItem('poppy_departments', JSON.stringify(this.departments));
            }
            
            // 画面を更新
            this.render();
            
        } catch (error) {
            console.error('Department delete error:', error);
            // フォールバック: ローカルから削除
            this.departments = this.departments.filter(d => d.id !== id);
            localStorage.setItem('poppy_departments', JSON.stringify(this.departments));
            this.render();
        }
    }

    // チームメンバー
    async addToTeam(teamId, employeeId, role = 'メンバー') {
        if (!teamId || !employeeId) throw new Error('チームIDまたは社員IDが無効です');
        const existing = this.teamMembers.find(m => m.team_id === teamId && m.employee_id === employeeId);
        if (existing) return existing;
        try {
            const isAPIAvailable = await this.checkAPIAvailability();
            let result;
            if (isAPIAvailable) {
                result = await this.addToTeamAPI(teamId, employeeId, role);
            } else {
                result = this.addToTeamLocal(teamId, employeeId, role);
            }
            if (result) { await this.refreshData('teamMembers'); return result; }
            throw new Error('メンバー追加の結果が無効です');
        } catch {
            const result = this.addToTeamLocal(teamId, employeeId, role);
            await this.refreshData('teamMembers');
            return result;
        }
    }

    async addToTeamAPI(teamId, employeeId, role = 'メンバー') {
        const memberData = { team_id: teamId, employee_id: employeeId, role };
        const response = await fetch('tables/team_members', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(memberData)
        });
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`API Error: ${response.status} - ${errorText}`);
        }
        return await response.json();
    }

    addToTeamLocal(teamId, employeeId, role = 'メンバー') {
        const newMember = { id: this.generateUUID(), team_id: teamId, employee_id: employeeId, role, created_at: Date.now(), updated_at: Date.now() };
        this.teamMembers.push(newMember);
        localStorage.setItem('poppy_team_members', JSON.stringify(this.teamMembers));
        return newMember;
    }

    async removeFromTeam(teamId, employeeId) {
        const membership = this.teamMembers.find(m => m.team_id === teamId && m.employee_id === employeeId);
        if (!membership) return false;
        try {
            const isAPIAvailable = await this.checkAPIAvailability();
            let ok = false;
            if (isAPIAvailable) ok = await this.removeFromTeamAPI(membership.id);
            else ok = this.removeFromTeamLocal(membership.id);
            if (ok) { await this.refreshData('teamMembers'); return true; }
            throw new Error('メンバー削除の結果が無効です');
        } catch {
            const ok = this.removeFromTeamLocal(membership.id);
            await this.refreshData('teamMembers');
            return ok;
        }
    }

    async removeFromTeamAPI(membershipId) {
        const response = await fetch(`tables/team_members/${membershipId}`, { method: 'DELETE' });
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`API Error: ${response.status} - ${errorText}`);
        }
        return true;
    }

    removeFromTeamLocal(membershipId) {
        const originalLength = this.teamMembers.length;
        this.teamMembers = this.teamMembers.filter(m => m.id !== membershipId);
        localStorage.setItem('poppy_team_members', JSON.stringify(this.teamMembers));
        return this.teamMembers.length < originalLength;
    }

    getTeamMembers(teamId) {
        const membershipIds = this.teamMembers.filter(m => m.team_id === teamId).map(m => m.employee_id);
        return this.employees.filter(emp => membershipIds.includes(emp.id));
    }

    getEmployeeTeams(employeeId) {
        const teamIds = this.teamMembers.filter(m => m.employee_id === employeeId).map(m => m.team_id);
        return this.teams.filter(team => teamIds.includes(team.id));
    }

    // フィルター
    filterEmployees(searchTerm) {
        // 新しい実装：検索と並べ替えを統合してrenderEmployeesで処理
        this.renderEmployees();
    }

    filterTeams(searchTerm) {
        const teamCards = document.querySelectorAll('[data-team-id]');
        const term = (searchTerm || '').toLowerCase();
        teamCards.forEach(card => {
            const teamName = card.querySelector('h3')?.textContent?.toLowerCase() || '';
            const description = card.querySelector('p')?.textContent?.toLowerCase() || '';
            card.style.display = (teamName.includes(term) || description.includes(term)) ? 'block' : 'none';
        });
    }

    changeView(viewType) {
        const container = document.getElementById('teamsContainer');
        const gridBtn = document.getElementById('gridViewBtn');
        const listBtn = document.getElementById('listViewBtn');
        if (viewType === 'grid') {
            container.className = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';
            gridBtn.classList.add('text-blue-600'); listBtn.classList.remove('text-blue-600');
        } else {
            container.className = 'space-y-4';
            listBtn.classList.add('text-blue-600'); gridBtn.classList.remove('text-blue-600');
        }
    }

    showConfirmModal(message, callback) {
        document.getElementById('confirmMessage').textContent = message;
        document.getElementById('confirmButton').onclick = () => { callback(); this.closeConfirmModal(); };
        const modal = document.getElementById('confirmModal');
        modal.classList.remove('hidden'); modal.style.display = 'flex';
    }

    closeConfirmModal() {
        const modal = document.getElementById('confirmModal');
        modal.classList.add('hidden'); modal.style.display = 'none';
    }

    // チームメンバー管理モーダル
    openTeamMemberModal(teamId) {
        const team = this.teams.find(t => t.id === teamId);
        if (!team) { console.error('Team not found:', teamId); return; }

        this.currentTeamId = teamId;
        if (!this.selectedEmployees) this.selectedEmployees = new Set();
        this.selectedEmployees.clear();
        document.getElementById('teamMemberTeamName').textContent = team.name;

        const modal = document.getElementById('teamMemberModal');
        modal.classList.remove('hidden'); modal.style.display = 'flex';
        this.loadTeamMemberModalData();
    }

    closeTeamMemberModal() {
        const modal = document.getElementById('teamMemberModal');
        modal.classList.add('hidden'); modal.style.display = 'none';
        this.currentTeamId = null;
        if (this.selectedEmployees) this.selectedEmployees.clear();
    }

    loadTeamMemberModalData() {
        if (!this.currentTeamId) return;
        setTimeout(() => {
            this.renderCurrentMembers();
            this.renderAvailableEmployees();
            this.setupMemberSearch();
        }, 50);
    }

    renderCurrentMembers() {
        const container = document.getElementById('currentMembers');
        const countElement = document.getElementById('currentMemberCount');
        if (!container || !countElement) return;

        const currentMembers = this.getTeamMembers(this.currentTeamId);
        countElement.textContent = `${currentMembers.length}人`;

        if (currentMembers.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i class="fas fa-users text-3xl mb-2"></i>
                    <p class="text-sm">このチームにはまだメンバーがいません</p>
                </div>`;
            return;
        }

        container.innerHTML = currentMembers.map(member => {
            const department = this.departments.find(d => d.name === member.department);
            const departmentColor = department?.color || '#667eea';
            const gradientColor = this.adjustColorBrightness(departmentColor, -20);
            return `
                <div class="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                    <div class="flex items-center space-x-3">
                        ${member.avatar_url ?
                            `<img src="${member.avatar_url}"
                                 class="w-10 h-10 rounded-full object-cover cursor-pointer hover:scale-110 transition-transform"
                                 alt="${member.name}" onclick="app.showEmployeeDetail('${member.id}')"
                                 title="${member.name}の詳細を表示"
                                 onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                             <div class="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium cursor-pointer hover:scale-110 transition-transform"
                                  style="background: linear-gradient(135deg, ${departmentColor} 0%, ${gradientColor} 100%); display: none;"
                                  onclick="app.showEmployeeDetail('${member.id}')" title="${member.name}の詳細を表示">
                                  ${member.name.charAt(0)}
                             </div>` :
                            `<div class="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium cursor-pointer hover:scale-110 transition-transform"
                                  style="background: linear-gradient(135deg, ${departmentColor} 0%, ${gradientColor} 100%)"
                                  onclick="app.showEmployeeDetail('${member.id}')" title="${member.name}の詳細を表示">
                                  ${member.name.charAt(0)}
                             </div>`
                        }
                        <div>
                            <div class="font-medium text-sm cursor-pointer hover:text-blue-600" onclick="app.showEmployeeDetail('${member.id}')">${member.name}</div>
                            <div class="text-xs text-gray-500">${member.department || ''}</div>
                            ${member.position ? `<div class="text-xs text-gray-400">${member.position}</div>` : ''}
                        </div>
                    </div>
                    <button onclick="removeMemberFromTeam('${this.currentTeamId}', '${member.id}')"
                            class="text-red-400 hover:text-red-600 p-2 rounded-lg hover:bg-red-50 transition-colors" title="チームから削除">
                        <i class="fas fa-user-minus"></i>
                    </button>
                </div>`;
        }).join('');
    }

    renderAvailableEmployees() {
        const container = document.getElementById('availableEmployees');
        const currentMemberIds = this.getTeamMembers(this.currentTeamId).map(m => m.id);
        const availableEmployees = this.employees.filter(emp => !currentMemberIds.includes(emp.id));

        if (availableEmployees.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i class="fas fa-user-check text-3xl mb-2"></i>
                    <p class="text-sm">追加可能な社員がいません</p>
                </div>`;
            return;
        }

        container.innerHTML = availableEmployees.map(employee => {
            const department = this.departments.find(d => d.name === employee.department);
            const departmentColor = department?.color || '#667eea';
            const gradientColor = this.adjustColorBrightness(departmentColor, -20);
            return `
                <div class="employee-item bg-white border border-gray-200 rounded-lg p-3 hover:border-blue-300 transition-all duration-200 cursor-pointer"
                     data-employee-id="${employee.id}"
                     data-employee-name="${employee.name.toLowerCase()}"
                     data-employee-department="${(employee.department || '').toLowerCase()}"
                     onclick="app.toggleEmployeeSelection('${employee.id}')">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-3">
                            <input type="checkbox" id="employee-checkbox-${employee.id}"
                                   class="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                   onchange="app.handleEmployeeCheckboxChange('${employee.id}', this.checked)"
                                   onclick="event.stopPropagation()">
                            ${employee.avatar_url ?
                                `<img src="${employee.avatar_url}"
                                     class="w-10 h-10 rounded-full object-cover cursor-pointer hover:scale-110 transition-transform"
                                     alt="${employee.name}" onclick="event.stopPropagation(); app.showEmployeeDetail('${employee.id}')"
                                     title="${employee.name}の詳細を表示"
                                     onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                                 <div class="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium cursor-pointer hover:scale-110 transition-transform"
                                      style="background: linear-gradient(135deg, ${departmentColor} 0%, ${gradientColor} 100%); display: none;"
                                      onclick="event.stopPropagation(); app.showEmployeeDetail('${employee.id}')" title="${employee.name}の詳細を表示">
                                      ${employee.name.charAt(0)}
                                 </div>` :
                                `<div class="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium cursor-pointer hover:scale-110 transition-transform"
                                      style="background: linear-gradient(135deg, ${departmentColor} 0%, ${gradientColor} 100%)"
                                      onclick="event.stopPropagation(); app.showEmployeeDetail('${employee.id}')" title="${employee.name}の詳細を表示">
                                      ${employee.name.charAt(0)}
                                 </div>`
                            }
                            <div>
                                <div class="font-medium text-sm cursor-pointer hover:text-blue-600" onclick="event.stopPropagation(); app.showEmployeeDetail('${employee.id}')">${employee.name}</div>
                                <div class="text-xs text-gray-500">${employee.department || ''}</div>
                                ${employee.position ? `<div class="text-xs text-gray-400">${employee.position}</div>` : ''}
                            </div>
                        </div>
                        <div class="flex items-center space-x-2">
                            <button onclick="event.stopPropagation(); addMemberToTeam('${this.currentTeamId}', '${employee.id}')"
                                    class="text-blue-500 hover:text-blue-700 p-2 rounded-lg hover:bg-blue-50 transition-colors" title="チームに追加">
                                <i class="fas fa-user-plus"></i>
                            </button>
                        </div>
                    </div>
                </div>`;
        }).join('');
        this.updateEmployeeSelections();
    }

    setupMemberSearch() {
        const searchInput = document.getElementById('memberSearchInput');
        const newSearchInput = searchInput.cloneNode(true);
        searchInput.parentNode.replaceChild(newSearchInput, searchInput);
        newSearchInput.addEventListener('input', () => this.filterMembers());
    }

    filterMembers() {
        const searchTerm = (document.getElementById('memberSearchInput').value || '').toLowerCase();
        const employeeItems = document.querySelectorAll('.employee-item');
        employeeItems.forEach(item => {
            const name = item.getAttribute('data-employee-name') || '';
            const department = item.getAttribute('data-employee-department') || '';
            const matches = name.includes(searchTerm) || department.includes(searchTerm);
            item.style.display = matches ? 'flex' : 'none';
        });
    }

    async addMemberToTeam(teamId, employeeId) {
        if (!teamId || !employeeId) { this.showTemporaryMessage('無効なパラメータです', 'error'); return false; }
        const employee = this.employees.find(e => e.id === employeeId);
        const team = this.teams.find(t => t.id === teamId);
        if (!employee || !team) { this.showTemporaryMessage('社員またはチームが見つかりません', 'error'); return false; }

        try {
            const existingMember = this.teamMembers.find(tm => tm.team_id === teamId && tm.employee_id === employeeId);
            if (existingMember) { this.showTemporaryMessage(`${employee.name}は既にチームに参加しています`, 'info'); return true; }

            const addButton = document.querySelector(`button[onclick*="addMemberToTeam('${teamId}', '${employeeId}')"]`);
            if (addButton) {
                const originalContent = addButton.innerHTML;
                addButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
                addButton.disabled = true;
                setTimeout(() => {
                    if (addButton.innerHTML === '<i class="fas fa-spinner fa-spin"></i>') {
                        addButton.innerHTML = originalContent; addButton.disabled = false;
                    }
                }, 5000);
            }

            const result = await this.addToTeam(teamId, employeeId, 'メンバー');
            if (result) {
                this.showTemporaryMessage(`${employee.name}を${team.name}に追加しました`, 'success');
            this.triggerSyncAfterChange();
                if (this.selectedEmployees) this.selectedEmployees.delete(employeeId);
                await this.loadData(true);
                this.loadTeamMemberModalData();
                this.renderTeams();
                try { await this.recordOperation('add_member', 'team_member', `${employee.name}`, `${employee.name}を${team.name}に追加しました`); } catch {}
                return true;
            } else {
                this.showTemporaryMessage(`${employee.name}の追加に失敗しました`, 'error');
                return false;
            }
        } catch (error) {
            console.error('Failed to add member to team:', error);
            this.showTemporaryMessage(`メンバーの追加に失敗しました: ${error.message}`, 'error');
            return false;
        }
    }

    async removeMemberFromTeam(teamId, employeeId) {
        if (!teamId || !employeeId) { this.showTemporaryMessage('無効なパラメータです', 'error'); return false; }
        const employee = this.employees.find(e => e.id === employeeId);
        const team = this.teams.find(t => t.id === teamId);
        if (!employee || !team) { this.showTemporaryMessage('社員またはチームが見つかりません', 'error'); return false; }

        try {
            const removeButton = document.querySelector(`button[onclick*="removeMemberFromTeam('${teamId}', '${employeeId}')"]`);
            if (removeButton) {
                const originalContent = removeButton.innerHTML;
                removeButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
                removeButton.disabled = true;
                setTimeout(() => {
                    if (removeButton.innerHTML === '<i class="fas fa-spinner fa-spin"></i>') {
                        removeButton.innerHTML = originalContent; removeButton.disabled = false;
                    }
                }, 5000);
            }

            const result = await this.removeFromTeam(teamId, employeeId);
            if (result) {
                this.showTemporaryMessage(`${employee.name}を${team.name}から削除しました`, 'success');
            this.triggerSyncAfterChange();
                if (removeButton) {
                    const memberElement = removeButton.closest('.bg-gray-50');
                    if (memberElement) {
                        memberElement.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
                        memberElement.style.opacity = '0'; memberElement.style.transform = 'translateX(20px)';
                        setTimeout(() => { if (memberElement.parentNode) memberElement.remove(); }, 300);
                    }
                }
                await this.loadData(true);
                setTimeout(() => this.loadTeamMemberModalData(), 400);
                this.renderTeams();
                try { await this.recordOperation('remove_member', 'team_member', `${employee.name}`, `${employee.name}を${team.name}から削除しました`); } catch {}
                return true;
            } else {
                this.showTemporaryMessage(`${employee.name}の削除に失敗しました`, 'error');
                return false;
            }
        } catch (error) {
            console.error('Failed to remove member from team:', error);
            this.showTemporaryMessage(`メンバーの削除に失敗しました: ${error.message}`, 'error');
            return false;
        }
    }

    refreshAvailableEmployees() {
        this.renderAvailableEmployees();
        const input = document.getElementById('memberSearchInput');
        if (input) input.value = '';
    }

    toggleEmployeeSelection(employeeId) {
        const checkbox = document.getElementById(`employee-checkbox-${employeeId}`);
        checkbox.checked = !checkbox.checked;
        this.updateEmployeeItemVisual(employeeId, checkbox.checked);
        this.updateSelectedEmployees();
    }

    handleEmployeeCheckboxChange(employeeId, isChecked) {
        this.updateEmployeeItemVisual(employeeId, isChecked);
        this.updateSelectedEmployees();
    }

    updateEmployeeItemVisual(employeeId, isSelected) {
        const employeeItem = document.querySelector(`[data-employee-id="${employeeId}"]`);
        if (!employeeItem) return;
        if (isSelected) {
            employeeItem.classList.add('bg-blue-50', 'border-blue-400', 'shadow-md');
            employeeItem.classList.remove('bg-white', 'border-gray-200');
        } else {
            employeeItem.classList.remove('bg-blue-50', 'border-blue-400', 'shadow-md');
            employeeItem.classList.add('bg-white', 'border-gray-200');
        }
    }

    updateEmployeeSelections() {
        if (!this.selectedEmployees) this.selectedEmployees = new Set();
        const checkboxes = document.querySelectorAll('.employee-item input[type="checkbox"]');
        checkboxes.forEach(checkbox => {
            const employeeId = checkbox.id.replace('employee-checkbox-', '');
            const isChecked = this.selectedEmployees.has(employeeId);
            checkbox.checked = isChecked;
            this.updateEmployeeItemVisual(employeeId, isChecked);
        });
        this.updateSelectedEmployees();
    }

    updateSelectedEmployees() {
        if (!this.selectedEmployees) this.selectedEmployees = new Set();
        const checkboxes = document.querySelectorAll('.employee-item input[type="checkbox"]:checked');
        this.selectedEmployees.clear();
        checkboxes.forEach(checkbox => {
            const employeeId = checkbox.id.replace('employee-checkbox-', '');
            this.selectedEmployees.add(employeeId);
        });

        const bulkAddButton = document.querySelector('button[onclick="bulkAddMembers()"]');
        if (bulkAddButton) {
            const count = this.selectedEmployees.size;
            const buttonText = count > 0 ?
                `<i class="fas fa-plus"></i><span>選択した${count}人を追加</span>` :
                `<i class="fas fa-plus"></i><span>社員を選択してください</span>`;
            bulkAddButton.innerHTML = buttonText;
            bulkAddButton.disabled = count === 0;
            if (count === 0) {
                bulkAddButton.classList.add('opacity-50', 'cursor-not-allowed');
                bulkAddButton.classList.remove('hover:bg-blue-700');
            } else {
                bulkAddButton.classList.remove('opacity-50', 'cursor-not-allowed');
                bulkAddButton.classList.add('hover:bg-blue-700');
            }
        }
    }

    async bulkAddMembers() {
        if (!this.selectedEmployees || this.selectedEmployees.size === 0) {
            this.showTemporaryMessage('追加する社員を選択してください', 'info');
            return;
        }
        const team = this.teams.find(t => t.id === this.currentTeamId);
        if (!team) { this.showTemporaryMessage('チームが見つかりません', 'error'); return; }

        try {
            this.showLoading();
            let successCount = 0, alreadyMemberCount = 0, errorCount = 0;
            for (const employeeId of this.selectedEmployees) {
                try {
                    const employee = this.employees.find(e => e.id === employeeId);
                    if (!employee) { errorCount++; continue; }
                    const existingMember = this.teamMembers.find(tm => tm.team_id === this.currentTeamId && tm.employee_id === employeeId);
                    if (existingMember) { alreadyMemberCount++; continue; }
                    const result = await this.addToTeam(this.currentTeamId, employeeId, 'メンバー');
                    if (result) {
                        successCount++;
                        try {
                            await this.recordOperation('add_member', 'team_member', `${employee.name}`, `${employee.name}を${team.name}に追加しました`);
                        } catch {}
                    } else {
                        errorCount++;
                    }
                } catch {
                    errorCount++;
                }
            }
            this.selectedEmployees.clear();
            await this.loadData(true);
            this.loadTeamMemberModalData();
            this.renderTeams();

            let message = '';
            if (successCount > 0) message += `${successCount}人を追加しました`;
            if (alreadyMemberCount > 0) message += (message ? '、' : '') + `${alreadyMemberCount}人は既に参加済み`;
            if (errorCount > 0) message += (message ? '、' : '') + `${errorCount}人の追加に失敗`;
            if (!message) message = 'メンバーの追加に失敗しました';

            this.showTemporaryMessage(message, successCount > 0 && errorCount === 0 ? 'success' : (successCount > 0 ? 'info' : 'error'));
        } catch (error) {
            console.error('一括メンバー追加エラー:', error);
            this.showTemporaryMessage(`メンバーの追加中にエラーが発生しました: ${error.message}`, 'error');
        } finally {
            this.hideLoading();
        }
    }

    // モバイルメニュー
    toggleMobileMenu() {
        const mobileMenu = document.getElementById('mobileMenu');
        const mobileMenuBtn = document.getElementById('mobileMenuBtn');
        if (mobileMenu.classList.contains('hidden')) {
            mobileMenu.classList.remove('hidden');
            mobileMenuBtn.innerHTML = '<i class="fas fa-times text-gray-600"></i>';
        } else {
            mobileMenu.classList.add('hidden');
            mobileMenuBtn.innerHTML = '<i class="fas fa-bars text-gray-600"></i>';
        }
    }

    closeMobileMenu() {
        const mobileMenu = document.getElementById('mobileMenu');
        const mobileMenuBtn = document.getElementById('mobileMenuBtn');
        mobileMenu.classList.add('hidden');
        mobileMenuBtn.innerHTML = '<i class="fas fa-bars text-gray-600"></i>';
    }

    // トースト/アラート
    showTemporaryMessage(message, type = 'info') {
        const existingMessage = document.getElementById('temporary-message');
        if (existingMessage) existingMessage.remove();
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
            messageElement.style.opacity = '1';
            messageElement.style.transform = 'translateY(0)';
        }, 10);
        setTimeout(() => {
            messageElement.style.opacity = '0';
            messageElement.style.transform = 'translateY(-10px)';
            setTimeout(() => { if (messageElement.parentNode) messageElement.remove(); }, 300);
        }, 3000);
    }

    showAlert(message, type = 'info') {
        this.showTemporaryMessage(message, type);
    }

    // 全選択/解除
    selectAllEmployees() {
        if (!this.selectedEmployees) this.selectedEmployees = new Set();
        const checkboxes = document.querySelectorAll('.employee-item input[type="checkbox"]');
        checkboxes.forEach(checkbox => {
            if (!checkbox.checked) {
                checkbox.checked = true;
                const employeeId = checkbox.id.replace('employee-checkbox-', '');
                this.selectedEmployees.add(employeeId);
                this.updateEmployeeItemVisual(employeeId, true);
            }
        });
        this.updateSelectedEmployees();
        this.showTemporaryMessage('全ての社員を選択しました', 'info');
    }

    clearAllEmployeeSelections() {
        if (!this.selectedEmployees) this.selectedEmployees = new Set();
        const checkboxes = document.querySelectorAll('.employee-item input[type="checkbox"]');
        checkboxes.forEach(checkbox => {
            if (checkbox.checked) {
                checkbox.checked = false;
                const employeeId = checkbox.id.replace('employee-checkbox-', '');
                this.selectedEmployees.delete(employeeId);
                this.updateEmployeeItemVisual(employeeId, false);
            }
        });
        this.updateSelectedEmployees();
        this.showTemporaryMessage('選択を解除しました', 'info');
    }

    // チーム説明カウンタ
    setupTeamDescriptionCounter() {
        const descriptionField = document.getElementById('teamDescription');
        const newField = descriptionField.cloneNode(true);
        descriptionField.parentNode.replaceChild(newField, descriptionField);
        newField.addEventListener('input', () => this.updateTeamDescriptionCounter());
        newField.addEventListener('paste', () => setTimeout(() => this.updateTeamDescriptionCounter(), 10));
    }

    updateTeamDescriptionCounter() {
        const descriptionField = document.getElementById('teamDescription');
        const counterElement = document.getElementById('teamDescriptionCount');
        if (descriptionField && counterElement) {
            const currentLength = descriptionField.value.length;
            const maxLength = 100;
            counterElement.textContent = currentLength;
            if (currentLength > maxLength * 0.9) {
                counterElement.classList.remove('text-gray-400');
                counterElement.classList.add('text-red-500', 'font-semibold');
            } else if (currentLength > maxLength * 0.8) {
                counterElement.classList.remove('text-gray-400', 'text-red-500');
                counterElement.classList.add('text-yellow-500', 'font-semibold');
            } else {
                counterElement.classList.remove('text-red-500', 'text-yellow-500', 'font-semibold');
                counterElement.classList.add('text-gray-400');
            }
            if (currentLength > maxLength) {
                descriptionField.value = descriptionField.value.substring(0, maxLength);
                counterElement.textContent = maxLength;
                this.showTemporaryMessage('チーム説明は100文字以内で入力してください', 'info');
            }
        }
    }

    // アバター
    handleAvatarUpload(file) {
        if (!file) return;
        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) { this.showTemporaryMessage('画像ファイルは5MB以下にしてください', 'error'); return; }
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(file.type)) { this.showTemporaryMessage('JPEG、PNG、GIF、WebP形式の画像をアップロードしてください', 'error'); return; }

        const reader = new FileReader();
        reader.onload = (e) => {
            const dataURL = e.target.result;
            this.updateAvatarPreview(dataURL);
            this.currentAvatarData = dataURL;
            this.showTemporaryMessage('画像をアップロードしました', 'success');
        };
        reader.onerror = () => this.showTemporaryMessage('画像の読み込みに失敗しました', 'error');
        reader.readAsDataURL(file);
    }

    updateAvatarPreview(imageDataURL) {
        const avatarImage = document.getElementById('avatarImage');
        const avatarInitial = document.getElementById('avatarInitial');
        const removeBtn = document.getElementById('removeAvatarBtn');

        if (imageDataURL) {
            avatarImage.src = imageDataURL;
            avatarImage.classList.remove('hidden');
            avatarInitial.classList.add('hidden');
            removeBtn.style.display = 'inline-block';
        } else {
            avatarImage.classList.add('hidden');
            avatarInitial.classList.remove('hidden');
            removeBtn.style.display = 'none';
            const employeeNameField = document.getElementById('employeeName');
            const employeeName = employeeNameField ? employeeNameField.value : '';
            avatarInitial.textContent = employeeName ? employeeName.charAt(0) : '?';
        }
    }

    removeAvatar() {
        this.currentAvatarData = null;
        this.updateAvatarPreview(null);
        document.getElementById('avatarUpload').value = '';
        this.showTemporaryMessage('画像を削除しました', 'info');
    }

    // アイコン生成
    generateEmployeeIcon(employeeOrName, size = 'w-10 h-10') {
        let employee, employeeName;
        if (typeof employeeOrName === 'string') { employeeName = employeeOrName; employee = null; }
        else { employee = employeeOrName; employeeName = employee.name || 'N/A'; }
        if (!employeeName || employeeName.trim() === '') employeeName = 'N/A';
        const firstChar = employeeName.charAt(0) || 'N';

        if (employee && employee.avatar_url) {
            return `
                <img src="${employee.avatar_url}" 
                     class="${size} rounded-full object-cover border-2 border-white shadow-sm" 
                     alt="${employeeName}" title="${employeeName}"
                     onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                <div class="${size} rounded-full flex items-center justify-center text-white font-medium cursor-pointer hover:scale-110 transition-transform" 
                     style="background: linear-gradient(135deg, ${this.getEmployeeDepartmentColor(employee)} 0%, ${this.adjustColorBrightness(this.getEmployeeDepartmentColor(employee), -20)} 100%); display: none;"
                     title="${employeeName}">
                    ${firstChar}
                </div>
            `;
        } else {
            const departmentColor = employee ? this.getEmployeeDepartmentColor(employee) : '#6B7280';
            const gradientColor = this.adjustColorBrightness(departmentColor, -20);
            return `
                <div class="${size} rounded-full flex items-center justify-center text-white font-medium cursor-pointer hover:scale-110 transition-transform" 
                     style="background: linear-gradient(135deg, ${departmentColor} 0%, ${gradientColor} 100%)"
                     title="${employeeName}">
                    ${firstChar}
                </div>
            `;
        }
    }

    getEmployeeDepartmentColor(employee) {
        const department = this.departments.find(d => d.name === employee.department);
        return department?.color || '#667eea';
    }

    adjustColorBrightness(color, amount) {
        return '#' + color.replace(/^#/, '').replace(/../g, color => ('0'+Math.min(255, Math.max(0, parseInt(color, 16) + amount)).toString(16)).substr(-2));
    }

    updateEmployeeCount(count = null) {
        const countElement = document.getElementById('employeeCount');
        if (countElement) {
            const actualCount = count !== null ? count : this.employees.length;
            countElement.textContent = `${actualCount}人`;
        }
    }

    updateDepartmentOptions() {
        const departmentSelect = document.getElementById('employeeDepartment');
        if (!departmentSelect) return;
        const currentValue = departmentSelect.value;
        departmentSelect.innerHTML = '<option value="">部署を選択してください</option>';
        this.departments
            .sort((a, b) => (a.order_index || 0) - (b.order_index || 0))
            .forEach(department => {
                const option = document.createElement('option');
                option.value = department.name;
                option.textContent = department.name;
                departmentSelect.appendChild(option);
            });
        departmentSelect.value = currentValue;
    }

    updateDepartmentSelectOptions() {
        this.updateDepartmentOptions();
    }

    // D&D
    setupDragAndDrop(employeeElement, employee) {
        if (employeeElement.hasAttribute('data-drag-setup')) return;
        employeeElement.draggable = true;
        employeeElement.setAttribute('data-drag-setup', 'true');

        employeeElement.addEventListener('dragstart', (e) => {
            this.draggedEmployee = employee;
            employeeElement.classList.add('dragging');
            e.dataTransfer.setData('text/plain', '');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('application/json', JSON.stringify(employee));
        });

        employeeElement.addEventListener('dragend', () => {
            employeeElement.classList.remove('dragging');
            this.draggedEmployee = null;
        });
    }

    setupDropZone(dropZone, teamId) {
        if (dropZone.hasAttribute('data-drop-zone-setup')) return;
        dropZone.setAttribute('data-drop-zone-setup', 'true');

        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            dropZone.classList.add('drag-over');
        });

        dropZone.addEventListener('dragleave', (e) => {
            if (!dropZone.contains(e.relatedTarget)) {
                dropZone.classList.remove('drag-over');
            }
        });

        dropZone.addEventListener('drop', async (e) => {
            e.preventDefault();
            dropZone.classList.remove('drag-over');
            let employeeToAdd = this.draggedEmployee;
            if (!employeeToAdd) {
                try {
                    const transferData = e.dataTransfer.getData('application/json');
                    if (transferData) employeeToAdd = JSON.parse(transferData);
                } catch {}
            }
            if (employeeToAdd && employeeToAdd.id) {
                try {
                    this.showLoading();
                    await this.addToTeam(teamId, employeeToAdd.id, 'メンバー');
                    const team = this.teams.find(t => t.id === teamId);
                    await this.recordOperation('add_member', 'team_member', employeeToAdd.name, `「${employeeToAdd.name}」をチーム「${team.name}」に追加しました`);
                    await this.refreshData('teamMembers');
                    this.quickUpdate('teamMember');
                } catch (error) {
                    console.error('チームメンバー追加エラー詳細:', error);
                    this.showTemporaryMessage(`チームメンバーの追加に失敗しました: ${error.message}`, 'error');
                } finally {
                    this.hideLoading();
                }
            } else {
                this.showTemporaryMessage('ドラッグされた社員が見つかりません。再度お試しください。', 'error');
            }
        });
    }

    // 画面描画
    render(options = {}) {
        const { employees = true, teams = true, counts = true, departments = true } = options;
        if (employees) this.renderEmployees();
        if (teams) this.renderTeams();
        if (counts) this.updateCounts();
        if (departments) this.updateDepartmentSelectOptions();
        setTimeout(() => this.ensureDragDropSetup(), 100);
    }

    ensureDragDropSetup() {
        this.employees.forEach(employee => {
            const employeeCard = document.querySelector(`[data-employee-id="${employee.id}"]`);
            if (employeeCard && !employeeCard.hasAttribute('data-drag-setup')) {
                this.setupDragAndDrop(employeeCard, employee);
            }
        });
        this.teams.forEach(team => {
            const dropZone = document.getElementById(`drop-zone-${team.id}`);
            if (dropZone && !dropZone.hasAttribute('data-drop-zone-setup')) {
                this.setupDropZone(dropZone, team.id);
            }
        });
    }

    // ローディング
    showLoading() {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) overlay.classList.remove('hidden');
    }
    hideLoading() {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) overlay.classList.add('hidden');
    }

    // 高速部分更新
    quickUpdate(updateType, data = null) {
        switch(updateType) {
            case 'employee':
                if (data) this.updateSingleEmployee(data); else this.renderEmployees();
                this.updateCounts();
                break;
            case 'team':
                if (data) this.updateSingleTeam(data); else this.renderTeams();
                this.updateCounts();
                break;
            case 'department':
                this.renderDepartments();
                this.updateDepartmentSelectOptions();
                this.renderEmployees(); // 部署カラー更新のため
                break;
            case 'teamMember':
                this.renderTeams();
                this.renderEmployees(); // バッジ等の更新のため
                this.updateCounts();
                break;
        }
    }

    renderDepartments() {
        const container = document.getElementById('departmentsList');
        if (!container) return;
        container.innerHTML = '';

        if (this.departments.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8">
                    <i class="fas fa-building text-gray-300 text-3xl mb-3"></i>
                    <p class="text-gray-500">部署がありません。「部署追加」ボタンから部署を作成してください。</p>
                </div>`;
            return;
        }

        const sorted = [...this.departments].sort((a, b) => (a.order_index || 0) - (b.order_index || 0));
        sorted.forEach(department => {
            const card = this.createDepartmentCard(department);
            container.appendChild(card);
        });
    }

    createDepartmentCard(department) {
        const employeeCount = this.employees.filter(emp => emp.department === department.name).length;
        const card = document.createElement('div');
        card.className = 'bg-gray-50 rounded-lg p-4 border border-gray-200';
        card.innerHTML = `
            <div class="flex items-center justify-between">
                <div class="flex items-center space-x-3">
                    <div class="w-4 h-4 rounded-full" style="background-color: ${department.color}"></div>
                    <div>
                        <h4 class="font-medium text-gray-900">${department.name}</h4>
                        ${department.description ? `<p class="text-sm text-gray-600">${department.description}</p>` : ''}
                        <p class="text-xs text-gray-500 mt-1">${employeeCount}人所属</p>
                    </div>
                </div>
                <div class="flex items-center space-x-2">
                    <button onclick='app.openDepartmentModal(${JSON.stringify(department).replace(/'/g, '&apos;')})' class="text-gray-400 hover:text-gray-600 p-1">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="app.deleteDepartmentConfirm('${department.id}')" class="text-red-400 hover:text-red-600 p-1">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
        return card;
    }

    // 操作履歴モーダル表示（app.jsに移動）
    showHistoryModal() {
        console.log('Opening history modal');
        const container = document.getElementById('historyList');
        const modal = document.getElementById('historyModal');
        
        if (!modal) {
            console.error('History modal not found');
            return;
        }
        
        if (!container) {
            console.error('History list container not found');
            return;
        }
        
        if (this.operationHistory.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8">
                    <i class="fas fa-history text-gray-300 text-3xl mb-3"></i>
                    <p class="text-gray-500">操作履歴はありません</p>
                </div>`;
        } else {
            const sorted = [...this.operationHistory].sort((a, b) => {
                const timeA = new Date(a.timestamp || a.created_at).getTime();
                const timeB = new Date(b.timestamp || b.created_at).getTime();
                return timeB - timeA;
            });
            
            container.innerHTML = sorted.slice(0, 100).map(history => {
                const timestamp = history.timestamp ? new Date(history.timestamp) : new Date(history.created_at);
                const formattedTime = timestamp.toLocaleString('ja-JP');
                const icon = {
                    'create': 'fa-plus-circle text-green-500',
                    'edit': 'fa-edit text-blue-500',
                    'delete': 'fa-trash text-red-500',
                    'add_member': 'fa-user-plus text-purple-500',
                    'remove_member': 'fa-user-minus text-orange-500'
                }[history.operation_type] || 'fa-question-circle text-gray-500';
                
                return `
                    <div class="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                        <i class="fas ${icon}"></i>
                        <div class="flex-1">
                            <p class="text-sm font-medium text-gray-900">${history.description}</p>
                            <p class="text-xs text-gray-500">${formattedTime}</p>
                        </div>
                    </div>
                `;
            }).join('');
        }
        
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
        // Force reflow
        modal.offsetHeight;
    }

    closeHistoryModal() {
        const modal = document.getElementById('historyModal');
        if (modal) {
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }
    }

    async clearHistory() {
        this.showConfirmModal('すべての操作履歴を削除しますか？', async () => {
            try {
                this.showLoading();
                const isAPIAvailable = await this.checkAPIAvailability();
                if (isAPIAvailable) {
                    for (const history of this.operationHistory) {
                        await fetch(`tables/operation_history/${history.id}`, { method: 'DELETE' });
                    }
                }
                this.operationHistory = [];
                localStorage.setItem('poppy_operation_history', JSON.stringify([]));
                this.showHistoryModal();
                this.showTemporaryMessage('操作履歴を削除しました', 'success');
            } catch (error) {
                console.error('履歴削除エラー:', error);
                this.showTemporaryMessage('履歴の削除に失敗しました', 'error');
            } finally {
                this.hideLoading();
            }
        });
    }

    // 操作履歴記録
    async recordOperation(operationType, targetType, targetName, description) {
        const operation = {
            operation_type: operationType,
            target_type: targetType,
            target_name: targetName,
            description: description,
            timestamp: new Date().toISOString()
        };

        try {
            const isAPIAvailable = await this.checkAPIAvailability();
            console.log('Recording operation:', operation, 'API available:', isAPIAvailable);
            
            if (isAPIAvailable) {
                const response = await fetch('tables/operation_history', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(operation)
                });
                if (response.ok) {
                    const saved = await response.json();
                    this.operationHistory.push(saved);
                    console.log('Operation saved via API:', saved);
                } else {
                    console.error('API save failed:', response.status, response.statusText);
                    // API失敗時はローカルに保存
                    operation.id = Date.now().toString();
                    operation.created_at = operation.timestamp;
                    this.operationHistory.push(operation);
                }
            } else {
                operation.id = Date.now().toString();
                operation.created_at = operation.timestamp;
                this.operationHistory.push(operation);
                console.log('Operation saved locally:', operation);
            }
            
            // 最大100件に制限
            if (this.operationHistory.length > 100) {
                this.operationHistory = this.operationHistory.slice(-100);
            }
            
            localStorage.setItem('poppy_operation_history', JSON.stringify(this.operationHistory));
            console.log('Total operations in history:', this.operationHistory.length);
            
        } catch (error) {
            console.error('操作履歴記録エラー:', error);
            // エラー時もローカルに保存を試行
            try {
                operation.id = Date.now().toString();
                operation.created_at = operation.timestamp;
                this.operationHistory.push(operation);
                localStorage.setItem('poppy_operation_history', JSON.stringify(this.operationHistory));
                console.log('Operation saved locally after error:', operation);
            } catch (localError) {
                console.error('Local save also failed:', localError);
            }
        }
    }
}