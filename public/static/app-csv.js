// CSV Export/Import functionality - 統合版

TeamManagementApp.prototype.exportUnifiedCSV = function() {
    console.log('=== 統合CSV出力開始 ===');
    console.log('現在のデータ状況:', {
        employees: this.employees.length,
        teams: this.teams.length,
        departments: this.departments.length,
        teamMembers: this.teamMembers.length
    });
    
    if (this.teamMembers.length === 0) {
        console.log('⚠️ チームメンバー関係が0件です。チーム編成情報が記録されません。');
    }
    
    // チームメンバー関係の詳細を確認
    console.log('=== チームメンバー関係の詳細 ===');
    this.teamMembers.forEach((tm, index) => {
        const employee = this.employees.find(e => e.id === tm.employee_id);
        const team = this.teams.find(t => t.id === tm.team_id);
        console.log(`${index + 1}. ${employee?.name || 'Unknown'} (${tm.employee_id}) → ${team?.name || 'Unknown'} (${tm.team_id}) [${tm.role}]`);
    });
    
    if (this.teamMembers.length > 0) {
        console.log('✅ チーム編成情報が存在します。CSV出力に含まれます。');
    }
    
    const headers = [
        '社員ID', '社員名', '部署名', '役職', 'メールアドレス', 'スキル',
        '部署ID', '部署説明', '部署カラー', '部署表示順',
        'チームID', 'チーム名', 'チーム説明', 'チームカラー', 'チーム内役割'
    ];
    
    const data = [];
    
    // 各社員について処理
    this.employees.forEach(employee => {
        // 社員の基本情報（IDを必ず含める）
        const employeeData = [
            employee.id,  // 社員IDを必須として出力
            employee.name || '',
            employee.department || '',
            employee.position || '',
            employee.email || '',
            employee.skills || ''
        ];
        
        // 部署情報を取得
        const department = this.departments.find(d => d.name === employee.department);
        const departmentData = [
            department?.id || '',
            department?.description || '',
            department?.color || '',
            department?.order_index || ''
        ];
        
        // この社員が所属するチームを取得
        const employeeTeams = this.teamMembers.filter(tm => tm.employee_id === employee.id);
        
        console.log(`社員 ${employee.name} (${employee.id}) の所属チーム:`, employeeTeams.length);
        if (employeeTeams.length > 0) {
            console.log('  詳細:', employeeTeams.map(tm => ({
                teamId: tm.team_id,
                role: tm.role,
                teamName: this.teams.find(t => t.id === tm.team_id)?.name
            })));
        }
        
        if (employeeTeams.length > 0) {
            // チームごとに行を作成
            employeeTeams.forEach(teamMember => {
                const team = this.teams.find(t => t.id === teamMember.team_id);
                console.log(`  - チーム: ${team?.name} (${teamMember.team_id}) 役割: ${teamMember.role}`);
                
                const teamData = [
                    team?.id || '',
                    team?.name || '',
                    team?.description || '',
                    team?.color || '',
                    teamMember.role || 'メンバー'
                ];
                
                data.push([...employeeData, ...departmentData, ...teamData]);
            });
        } else {
            // チームに所属していない社員も1行として出力
            console.log(`  - チーム未所属`);
            const emptyTeamData = ['', '', '', '', ''];
            data.push([...employeeData, ...departmentData, ...emptyTeamData]);
        }
    });
    
    // チーム情報のみ（社員が所属していないチーム）も追加
    this.teams.forEach(team => {
        const hasMembers = this.teamMembers.some(tm => tm.team_id === team.id);
        if (!hasMembers) {
            const emptyEmployeeData = ['', '', '', '', '', ''];
            const emptyDepartmentData = ['', '', '', ''];
            const teamData = [
                team.id,
                team.name,
                team.description || '',
                team.color || '',
                ''
            ];
            data.push([...emptyEmployeeData, ...emptyDepartmentData, ...teamData]);
        }
    });
    
    // 部署情報のみ（社員が所属していない部署）も追加
    this.departments.forEach(department => {
        const hasEmployees = this.employees.some(emp => emp.department === department.name);
        if (!hasEmployees) {
            const emptyEmployeeData = ['', '', department.name, '', '', ''];
            const departmentData = [
                department.id,
                department.description || '',
                department.color || '',
                department.order_index || ''
            ];
            const emptyTeamData = ['', '', '', '', ''];
            data.push([...emptyEmployeeData, ...departmentData, ...emptyTeamData]);
        }
    });
    
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '');
    const fileName = `チーム管理システム_全データ_${dateStr}_${timeStr}.csv`;
    
    // CSV内容を文字列として生成
    const BOM = '\uFEFF';
    const csvContent = BOM + [headers, ...data].map(row => 
        row.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(',')
    ).join('\n');
    
    this.downloadCSV(headers, data, fileName);
    
    console.log('統合CSV出力完了:', {
        fileName,
        totalRows: data.length,
        employees: this.employees.length,
        teams: this.teams.length,
        teamMembers: this.teamMembers.length,
        departments: this.departments.length
    });
    
    this.showTemporaryMessage(`統合CSVファイルをエクスポートしました (${data.length}行)`, 'success');
    
    // テスト用にCSV内容を返す
    return csvContent;
};

// 統合CSV出力（旧exportAllCSVを置き換え）
TeamManagementApp.prototype.exportAllCSV = function() {
    this.exportUnifiedCSV();
};

TeamManagementApp.prototype.downloadCSV = function(headers, data, fileName) {
    // Add BOM for Excel compatibility
    const BOM = '\uFEFF';
    
    // Escape CSV values
    const escapeCSV = (value) => {
        if (value === null || value === undefined) return '';
        const str = String(value);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return '"' + str.replace(/"/g, '""') + '"';
        }
        return str;
    };
    
    // Create CSV content
    const csvContent = BOM + [
        headers.map(escapeCSV).join(','),
        ...data.map(row => row.map(escapeCSV).join(','))
    ].join('\n');
    
    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    this.showTemporaryMessage(`${fileName} をダウンロードしました`, 'success');
};

// 全データ削除機能
TeamManagementApp.prototype.clearAllData = async function() {
    try {
        this.showLoading();
        
        // APIモードの場合、サーバー上のデータを削除
        const isAPIAvailable = await this.checkAPIAvailability();
        if (isAPIAvailable) {
            // チームメンバー関係を削除
            for (const member of this.teamMembers) {
                try {
                    await fetch(`tables/team_members/${member.id}`, { method: 'DELETE' });
                } catch (error) {
                    console.error('Failed to delete team member:', error);
                }
            }
            
            // チームを削除
            for (const team of this.teams) {
                try {
                    await fetch(`tables/teams/${team.id}`, { method: 'DELETE' });
                } catch (error) {
                    console.error('Failed to delete team:', error);
                }
            }
            
            // 社員を削除
            for (const employee of this.employees) {
                try {
                    await fetch(`tables/employees/${employee.id}`, { method: 'DELETE' });
                } catch (error) {
                    console.error('Failed to delete employee:', error);
                }
            }
            
            // 部署を削除
            for (const department of this.departments) {
                try {
                    await fetch(`tables/departments/${department.id}`, { method: 'DELETE' });
                } catch (error) {
                    console.error('Failed to delete department:', error);
                }
            }
            
            // 操作履歴を削除
            for (const history of this.operationHistory) {
                try {
                    await fetch(`tables/operation_history/${history.id}`, { method: 'DELETE' });
                } catch (error) {
                    console.error('Failed to delete operation history:', error);
                }
            }
        }
        
        // LocalStorageを削除
        localStorage.removeItem('poppy_employees');
        localStorage.removeItem('poppy_teams');
        localStorage.removeItem('poppy_team_members');
        localStorage.removeItem('poppy_departments');
        localStorage.removeItem('poppy_operation_history');
        
        // アプリ内データを初期化
        this.employees = [];
        this.teams = [];
        this.teamMembers = [];
        this.departments = [];
        this.operationHistory = [];
        
        console.log('All data cleared successfully');
        
    } catch (error) {
        console.error('Clear all data error:', error);
        throw error;
    } finally {
        this.hideLoading();
    }
};

// 統合CSV取込機能（全データ削除 + 取込）
TeamManagementApp.prototype.importUnifiedCSV = async function(fileContent) {
    try {
        this.showLoading();
        
        const lines = fileContent.split('\n').filter(line => line.trim());
        if (lines.length < 2) {
            throw new Error('CSVファイルにデータがありません');
        }
        
        // 既存データを全削除
        console.log('=== 既存データを全削除 ===');
        await this.clearAllData();
        
        // データ削除の完了を確認
        let attempts = 0;
        while (attempts < 10) {
            await new Promise(resolve => setTimeout(resolve, 500));
            await this.loadData(true);
            
            if (this.employees.length === 0 && this.teams.length === 0 && 
                this.teamMembers.length === 0 && this.departments.length === 0) {
                console.log('✅ データ削除完了');
                break;
            }
            
            attempts++;
            console.log(`データ削除確認中... (${attempts}/10)`, {
                employees: this.employees.length,
                teams: this.teams.length,
                teamMembers: this.teamMembers.length,
                departments: this.departments.length
            });
        }
        
        if (attempts >= 10) {
            console.warn('⚠️ データ削除が完全ではない可能性があります');
        }
        
        // Remove BOM if present
        lines[0] = lines[0].replace(/^\uFEFF/, '');
        
        const headers = this.parseCSVLine(lines[0]);
        const dataRows = lines.slice(1).map(line => this.parseCSVLine(line));
        
        console.log('Parsed CSV data:', { headers, rowCount: dataRows.length });
        
        // データを整理するためのMap
        const employeesMap = new Map();
        const departmentsMap = new Map();
        const teamsMap = new Map();
        const teamMembersList = [];
        
        // CSVデータを解析
        for (const row of dataRows) {
            if (row.every(cell => !cell || !cell.trim())) continue; // 空行をスキップ
            
            const [
                employeeId, employeeName, departmentName, position, email, skills,
                departmentId, departmentDescription, departmentColor, departmentOrder,
                teamId, teamName, teamDescription, teamColor, teamRole
            ] = row;
            
            // 社員データの処理
            if (employeeName?.trim()) {
                const empId = employeeId?.trim() || this.generateUUID();
                if (!employeesMap.has(empId)) {
                    employeesMap.set(empId, {
                        id: empId,
                        name: employeeName.trim(),
                        department: departmentName?.trim() || '',
                        position: position?.trim() || '',
                        email: email?.trim() || '',
                        skills: skills?.trim() || ''
                    });
                }
                
                // チームメンバー関係の処理（チーム情報がある場合）
                if (teamName?.trim() && teamId?.trim()) {
                    const memberRelation = {
                        employeeId: empId,
                        employeeName: employeeName.trim(),
                        teamId: teamId.trim(),
                        teamName: teamName.trim(),
                        role: teamRole?.trim() || 'メンバー'
                    };
                    teamMembersList.push(memberRelation);
                    console.log(`チームメンバー関係を記録: ${employeeName.trim()} → ${teamName.trim()} (${teamRole?.trim() || 'メンバー'})`);
                }
            }
            
            // 部署データの処理
            if (departmentName?.trim()) {
                const deptName = departmentName.trim();
                if (!departmentsMap.has(deptName)) {
                    departmentsMap.set(deptName, {
                        id: departmentId?.trim() || this.generateUUID(),
                        name: deptName,
                        description: departmentDescription?.trim() || '',
                        color: departmentColor?.trim() || '#667eea',
                        order_index: parseInt(departmentOrder) || 0
                    });
                }
            }
            
            // チームデータの処理
            if (teamName?.trim()) {
                const tName = teamName.trim();
                const tId = teamId?.trim() || this.generateUUID();
                if (!teamsMap.has(tId)) {
                    teamsMap.set(tId, {
                        id: tId,
                        name: tName,
                        description: teamDescription?.trim() || '',
                        color: teamColor?.trim() || '#3b82f6'
                    });
                }
            }
        }
        
        console.log('Parsed data counts:', {
            employees: employeesMap.size,
            departments: departmentsMap.size,
            teams: teamsMap.size,
            teamMembers: teamMembersList.length
        });
        
        // データベースに保存
        let successCount = 0;
        let errorCount = 0;
        
        // CSV取り込み専用：直接LocalStorageに書き込み
        console.log('CSV取り込み: 部署データを直接作成...');
        this.departments = Array.from(departmentsMap.values());
        localStorage.setItem('poppy_departments', JSON.stringify(this.departments));
        successCount += this.departments.length;
        
        console.log('CSV取り込み: 社員データを直接作成...');
        this.employees = Array.from(employeesMap.values());
        localStorage.setItem('poppy_employees', JSON.stringify(this.employees));
        successCount += this.employees.length;
        
        console.log('CSV取り込み: チームデータを直接作成...');
        this.teams = Array.from(teamsMap.values());
        localStorage.setItem('poppy_teams', JSON.stringify(this.teams));
        successCount += this.teams.length;
        
        // データを再読み込み
        await this.loadData(true);
        console.log('Data reloaded. Current state:', {
            employees: this.employees.length,
            teams: this.teams.length,
            departments: this.departments.length
        });
        
        // チームメンバー関係を作成（根本的改善版）
        console.log('=== チームメンバー関係作成開始 ===');
        console.log('処理対象のチームメンバー関係:', teamMembersList.length + '件');
        
        if (teamMembersList.length === 0) {
            console.log('チームメンバー関係がありません。スキップします。');
        } else {
            // 十分な待機時間を設ける
            console.log('チーム・社員作成完了まで2秒待機...');
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            // 複数回データを再読み込みして確実にする
            for (let retry = 0; retry < 3; retry++) {
                await this.loadData(true);
                await new Promise(resolve => setTimeout(resolve, 500));
            }
            
            console.log('データ再読み込み後の最終状態:', {
                employees: this.employees.length,
                teams: this.teams.length,
                teamMembers: this.teamMembers.length
            });
            
            console.log('利用可能なチーム:', this.teams.map(t => ({id: t.id, name: t.name})));
            console.log('利用可能な社員:', this.employees.map(e => ({id: e.id, name: e.name})));
            
            // CSV取り込み: チームメンバー関係を直接作成
            console.log('CSV取り込み: チームメンバー関係を直接作成します...');
            
            const validMembers = [];
            for (let i = 0; i < teamMembersList.length; i++) {
                const memberInfo = teamMembersList[i];
                const { employeeId, employeeName, teamId, teamName, role } = memberInfo;
                
                console.log(`\n--- チームメンバー追加 ${i + 1}/${teamMembersList.length} ---`);
                console.log(`社員: ${employeeName} (${employeeId}), チーム: ${teamName} (${teamId}), 役割: ${role}`);
                
                // IDまたは名前でチームと社員を検索（より柔軟な検索）
                let team = this.teams.find(t => t.id === teamId);
                if (!team) {
                    // IDで見つからない場合は名前で検索
                    team = this.teams.find(t => t.name === teamName);
                    if (team) {
                        console.log(`チームを名前で発見: ${team.name} (${team.id})`);
                    }
                }
                
                let employee = this.employees.find(e => e.id === employeeId);
                if (!employee) {
                    // IDで見つからない場合は名前で検索
                    employee = this.employees.find(e => e.name === employeeName);
                    if (employee) {
                        console.log(`社員を名前で発見: ${employee.name} (${employee.id})`);
                    }
                }
                
                console.log(`チーム検索結果: ${team ? `${team.name} (${team.id})` : '見つからない'}`);
                console.log(`社員検索結果: ${employee ? `${employee.name} (${employee.id})` : '見つからない'}`);
                
                if (team && employee) {
                    // 重複チェック（実際のIDを使用）
                    const existingMember = validMembers.find(m => m.team_id === team.id && m.employee_id === employee.id);
                    if (!existingMember) {
                        const newMember = {
                            id: this.generateUUID(),
                            team_id: team.id,  // 実際のteam.idを使用
                            employee_id: employee.id,  // 実際のemployee.idを使用
                            role: role || 'メンバー',
                            created_at: Date.now(),
                            updated_at: Date.now()
                        };
                        validMembers.push(newMember);
                        console.log(`✅ 成功: ${employee.name} → ${team.name} (${role || 'メンバー'})`);
                        successCount++;
                    } else {
                        console.log(`⚠️ スキップ: ${employee.name} → ${team.name} は既に追加済み`);
                    }
                } else {
                    console.error('❌ エラー: チームまたは社員が見つかりません');
                    console.error('詳細:', {
                        teamId,
                        teamName,
                        employeeId,
                        employeeName,
                        teamExists: !!team,
                        employeeExists: !!employee,
                        availableTeams: this.teams.map(t => ({id: t.id, name: t.name})),
                        availableEmployees: this.employees.map(e => ({id: e.id, name: e.name}))
                    });
                    errorCount++;
                }
            }
            
            // チームメンバー関係をLocalStorageに保存
            this.teamMembers = validMembers;
            localStorage.setItem('poppy_team_members', JSON.stringify(this.teamMembers));
            console.log(`${validMembers.length}件のチームメンバー関係をLocalStorageに保存しました`);
        }
        
        console.log('=== チームメンバー関係作成完了 ===');
        
        // 最終的な画面更新
        await this.loadData(true);
        this.render();
        
        const message = `統合CSVインポート完了: 成功 ${successCount}件, エラー ${errorCount}件`;
        this.showTemporaryMessage(message, errorCount > 0 ? 'warning' : 'success');
        
        console.log('Import completed. Final state:', {
            employees: this.employees.length,
            teams: this.teams.length,
            teamMembers: this.teamMembers.length,
            departments: this.departments.length
        });
        
    } catch (error) {
        console.error('Unified CSV import error:', error);
        this.showTemporaryMessage('統合CSVインポートに失敗しました: ' + error.message, 'error');
    } finally {
        this.hideLoading();
    }
};

// 従来のimportCSV関数（後方互換性のため）
TeamManagementApp.prototype.importCSV = async function(type, fileContent) {
    // 統合版の場合
    if (type === 'unified') {
        return this.importUnifiedCSV(fileContent);
    }
    
    try {
        const lines = fileContent.split('\n').filter(line => line.trim());
        if (lines.length < 2) {
            throw new Error('CSVファイルにデータがありません');
        }
        
        // Remove BOM if present
        lines[0] = lines[0].replace(/^\uFEFF/, '');
        
        const headers = this.parseCSVLine(lines[0]);
        const data = lines.slice(1).map(line => this.parseCSVLine(line));
        
        let importCount = 0;
        let updateCount = 0;
        let errorCount = 0;
        
        for (const row of data) {
            try {
                switch(type) {
                    case 'employees':
                        await this.importEmployee(row, headers) ? 
                            (row[0] ? updateCount++ : importCount++) : errorCount++;
                        break;
                    case 'departments':
                        await this.importDepartment(row, headers) ?
                            (row[0] ? updateCount++ : importCount++) : errorCount++;
                        break;
                    case 'teams':
                        await this.importTeam(row, headers) ?
                            (row[0] ? updateCount++ : importCount++) : errorCount++;
                        break;
                    case 'team_members':
                        await this.importTeamMember(row, headers) ?
                            importCount++ : errorCount++;
                        break;
                }
            } catch (error) {
                console.error('Import row error:', error);
                errorCount++;
            }
        }
        
        await this.loadData(true);
        this.render();
        
        let message = '';
        if (importCount > 0) message += `${importCount}件を新規追加`;
        if (updateCount > 0) message += (message ? '、' : '') + `${updateCount}件を更新`;
        if (errorCount > 0) message += (message ? '、' : '') + `${errorCount}件のエラー`;
        
        this.showTemporaryMessage(message || 'インポートが完了しました', 
            errorCount === 0 ? 'success' : 'info');
            
    } catch (error) {
        console.error('CSV import error:', error);
        this.showTemporaryMessage(`インポートエラー: ${error.message}`, 'error');
    }
};

TeamManagementApp.prototype.parseCSVLine = function(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        const nextChar = line[i + 1];
        
        if (inQuotes) {
            if (char === '"' && nextChar === '"') {
                current += '"';
                i++;
            } else if (char === '"') {
                inQuotes = false;
            } else {
                current += char;
            }
        } else {
            if (char === '"') {
                inQuotes = true;
            } else if (char === ',') {
                result.push(current);
                current = '';
            } else {
                current += char;
            }
        }
    }
    
    result.push(current);
    return result;
};

TeamManagementApp.prototype.importEmployee = async function(row, headers) {
    const [id, name, department, position, email] = row;
    if (!name) return false;
    
    const employeeData = {
        name: name.trim(),
        department: department?.trim() || '',
        position: position?.trim() || '',
        email: email?.trim() || ''
    };
    
    if (id) {
        const existing = this.employees.find(e => e.id === id);
        if (existing) {
            await this.updateEmployee(id, employeeData);
            return true;
        }
    }
    
    await this.createEmployee(employeeData);
    return true;
};

TeamManagementApp.prototype.importDepartment = async function(row, headers) {
    const [id, name, description, color, orderIndex] = row;
    if (!name) return false;
    
    const departmentData = {
        name: name.trim(),
        description: description?.trim() || '',
        color: color?.trim() || '#8b5cf6',
        order_index: parseInt(orderIndex) || 0
    };
    
    if (id) {
        const existing = this.departments.find(d => d.id === id);
        if (existing) {
            await this.updateDepartment(id, departmentData);
            return true;
        }
    }
    
    await this.createDepartment(departmentData);
    return true;
};

TeamManagementApp.prototype.importTeam = async function(row, headers) {
    const [id, name, description, color] = row;
    if (!name) return false;
    
    const teamData = {
        name: name.trim(),
        description: description?.trim() || '',
        color: color?.trim() || '#3b82f6'
    };
    
    if (id) {
        const existing = this.teams.find(t => t.id === id);
        if (existing) {
            await this.updateTeam(id, teamData);
            return true;
        }
    }
    
    await this.createTeam(teamData);
    return true;
};

TeamManagementApp.prototype.importTeamMember = async function(row, headers) {
    const [id, teamName, employeeName, employeeId, teamId, role] = row;
    
    // Find team and employee
    let finalTeamId = teamId;
    let finalEmployeeId = employeeId;
    
    if (!finalTeamId && teamName) {
        const team = this.teams.find(t => t.name === teamName.trim());
        if (team) finalTeamId = team.id;
    }
    
    if (!finalEmployeeId && employeeName) {
        const employee = this.employees.find(e => e.name === employeeName.trim());
        if (employee) finalEmployeeId = employee.id;
    }
    
    if (!finalTeamId || !finalEmployeeId) return false;
    
    // Check for existing membership
    const existing = this.teamMembers.find(m => 
        m.team_id === finalTeamId && m.employee_id === finalEmployeeId
    );
    
    if (existing) return false; // Skip duplicates
    
    await this.addToTeam(finalTeamId, finalEmployeeId, role?.trim() || 'メンバー');
    return true;
};

// Global functions - 統合版
function exportCSV() {
    // CSV出力確認ダイアログを表示
    openCsvExportModal();
}

function openCsvExportModal() {
    const modal = document.getElementById('csvExportModal');
    const infoDiv = document.getElementById('csvExportInfo');
    
    // データ件数情報を更新
    if (app && infoDiv) {
        infoDiv.innerHTML = `
            <div class="space-y-1">
                <div>部署: ${app.departments.length}件</div>
                <div>社員: ${app.employees.length}件</div>
                <div>チーム: ${app.teams.length}件</div>
                <div>チームメンバー関係: ${app.teamMembers.length}件</div>
            </div>
        `;
    }
    
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
}

function closeCsvExportModal() {
    const modal = document.getElementById('csvExportModal');
    modal.classList.add('hidden');
    modal.style.display = 'none';
}

function openImportModal() {
    const modal = document.getElementById('csvImportModal');
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
}

function closeCsvImportModal() {
    const modal = document.getElementById('csvImportModal');
    modal.classList.add('hidden');
    modal.style.display = 'none';
}

function handleCsvImport() {
    const fileInput = document.getElementById('csvImportFile');
    
    if (!fileInput.files[0]) {
        app.showTemporaryMessage('ファイルを選択してください', 'error');
        return;
    }
    
    // 確認ダイアログを表示
    const confirmMessage = `
        現在入力されているデータは全て消去されて、上書きされますがよろしいですか？
        
        削除されるデータ：
        • 社員データ: ${app.employees.length}件
        • チームデータ: ${app.teams.length}件
        • 部署データ: ${app.departments.length}件
        • チームメンバー関係: ${app.teamMembers.length}件
        • 操作履歴: ${app.operationHistory.length}件
        
        この操作は取り消すことができません。
    `;
    
    if (!confirm(confirmMessage.trim())) {
        return;
    }
    
    const file = fileInput.files[0];
    const reader = new FileReader();
    
    reader.onload = function(e) {
        app.importUnifiedCSV(e.target.result);
        closeCsvImportModal();
        fileInput.value = '';
    };
    
    reader.onerror = function() {
        app.showTemporaryMessage('ファイルの読み込みに失敗しました', 'error');
    };
    
    reader.readAsText(file);
}

function downloadCsvTemplate() {
    const headers = [
        '社員ID', '社員名', '部署名', '役職', 'メールアドレス', 'スキル',
        '部署ID', '部署説明', '部署カラー', '部署表示順',
        'チームID', 'チーム名', 'チーム説明', 'チームカラー', 'チーム内役割'
    ];
    
    // ヘッダーのみのテンプレート（サンプルデータなし）
    const sampleData = [];
    
    const fileName = 'チーム管理システム_統合テンプレート.csv';
    app.downloadCSV(headers, sampleData, fileName);
}

// Global helper functions
function closeEmployeeModal() {
    if (app) app.closeEmployeeModal();
}

function closeTeamModal() {
    if (app) app.closeTeamModal();
}

function closeDepartmentModal() {
    if (app) app.closeDepartmentModal();
}

function closeDepartmentManagementModal() {
    if (app) app.closeDepartmentManagementModal();
}

function openDepartmentModal() {
    if (app) app.openDepartmentModal();
}

function closeEmployeeDetailModal() {
    if (app) app.closeEmployeeDetailModal();
}

function closeConfirmModal() {
    if (app) app.closeConfirmModal();
}

function closeTeamMemberModal() {
    if (app) app.closeTeamMemberModal();
}

function closeHistoryModal() {
    if (app) app.closeHistoryModal();
}

function addMemberToTeam(teamId, employeeId) {
    if (app) return app.addMemberToTeam(teamId, employeeId);
}

function removeMemberFromTeam(teamId, employeeId) {
    if (app) return app.removeMemberFromTeam(teamId, employeeId);
}

function refreshAvailableEmployees() {
    if (app) app.refreshAvailableEmployees();
}

function bulkAddMembers() {
    if (app) app.bulkAddMembers();
}

function triggerAvatarUpload() {
    document.getElementById('avatarUpload').click();
}

function handleAvatarUpload(input) {
    if (app && input.files && input.files[0]) {
        app.handleAvatarUpload(input.files[0]);
    }
}

function removeAvatar() {
    if (app) app.removeAvatar();
}

// Debug utilities
const debugApp = {
    showEmployees: () => {
        console.table(app.employees);
        return app.employees;
    },
    
    showTeams: () => {
        console.table(app.teams);
        return app.teams;
    },
    
    showTeamMembers: () => {
        console.table(app.teamMembers);
        return app.teamMembers;
    },
    
    showLocalStorage: () => {
        const data = {
            employees: JSON.parse(localStorage.getItem('poppy_employees') || '[]'),
            teams: JSON.parse(localStorage.getItem('poppy_teams') || '[]'),
            teamMembers: JSON.parse(localStorage.getItem('poppy_team_members') || '[]'),
            departments: JSON.parse(localStorage.getItem('poppy_departments') || '[]'),
            operationHistory: JSON.parse(localStorage.getItem('poppy_operation_history') || '[]')
        };
        console.log('LocalStorage Data:', data);
        return data;
    },
    
    clearLocalStorage: () => {
        if (confirm('ローカルストレージのデータをすべて削除しますか？')) {
            localStorage.removeItem('poppy_employees');
            localStorage.removeItem('poppy_teams');
            localStorage.removeItem('poppy_team_members');
            localStorage.removeItem('poppy_departments');
            localStorage.removeItem('poppy_operation_history');
            console.log('LocalStorage cleared. Please reload the page.');
            return 'Cleared';
        }
        return 'Cancelled';
    },
    
    checkAPI: async () => {
        const result = await app.checkAPIAvailability();
        console.log('API Available:', result);
        return result;
    },
    
    testAddMember: async () => {
        if (app.employees.length > 0 && app.teams.length > 0) {
            const result = await app.addToTeam(app.teams[0].id, app.employees[0].id, 'メンバー');
            console.log('Test add member result:', result);
            return result;
        }
        return 'No employees or teams available';
    },
    
    addTestEmployee: async () => {
        const testEmployee = {
            name: `テスト社員${Date.now()}`,
            department: '開発部',
            position: 'テスター',
            email: `test${Date.now()}@example.com`
        };
        const result = await app.createEmployee(testEmployee);
        console.log('Test employee created:', result);
        await app.loadData(true);
        app.renderEmployees();
        return result;
    }
};

// Initialize app when DOM is ready
let app;

// DOMが読み込まれたら初期化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        console.log('Initializing TeamManagementApp...');
        app = new TeamManagementApp();
        window.app = app; // グローバルに公開
        console.log('TeamManagementApp initialized successfully');
    });
} else {
    // すでにDOMが読み込まれている場合
    console.log('Initializing TeamManagementApp (immediate)...');
    app = new TeamManagementApp();
    window.app = app; // グローバルに公開
    console.log('TeamManagementApp initialized successfully');
}