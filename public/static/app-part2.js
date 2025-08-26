// Continue TeamManagementApp methods

// Add these methods to the TeamManagementApp prototype

TeamManagementApp.prototype.createDepartmentCard = function(department) {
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
};

TeamManagementApp.prototype.renderEmployees = function() {
    const container = document.getElementById('employeeList');
    if (!container) return;
    container.innerHTML = '';

    if (this.employees.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8">
                <i class="fas fa-users text-gray-300 text-3xl mb-3"></i>
                <p class="text-gray-500">社員がまだ登録されていません。</p>
                <button onclick="app.openEmployeeModal()" class="mt-4 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm">
                    <i class="fas fa-plus mr-2"></i>社員を追加
                </button>
            </div>`;
        return;
    }

    // 検索フィルターを適用
    const searchTerm = document.getElementById('employeeSearch')?.value.toLowerCase() || '';
    let filteredEmployees = this.employees;
    
    if (searchTerm) {
        filteredEmployees = this.employees.filter(employee => {
            const name = employee.name.toLowerCase();
            const department = (employee.department || '').toLowerCase();
            return name.includes(searchTerm) || department.includes(searchTerm);
        });
    }
    
    // 検索結果が空の場合
    if (filteredEmployees.length === 0 && searchTerm) {
        container.innerHTML = `
            <div class="text-center py-8">
                <i class="fas fa-search text-gray-300 text-3xl mb-3"></i>
                <p class="text-gray-500">「${document.getElementById('employeeSearch').value}」に一致する社員が見つかりませんでした。</p>
            </div>`;
        return;
    }
    
    // 並べ替えオプションを取得
    const sortType = document.getElementById('employeeSort')?.value || 'registration';
    const sortOrder = this.employeeSortOrder || 'asc';
    
    // 社員リストをソート
    const sortedEmployees = this.sortEmployees([...filteredEmployees], sortType, sortOrder);

    sortedEmployees.forEach(employee => {
        const employeeCard = document.createElement('div');
        employeeCard.className = 'bg-white rounded-lg p-4 border border-gray-200 hover:shadow-md transition-shadow cursor-move';
        employeeCard.setAttribute('data-employee-id', employee.id);
        
        const teams = this.getEmployeeTeams(employee.id);
        const department = this.departments.find(d => d.name === employee.department);
        const departmentColor = department?.color || '#667eea';
        const gradientColor = this.adjustColorBrightness(departmentColor, -20);

        employeeCard.innerHTML = `
            <div class="flex items-center justify-between mb-3">
                <div class="flex items-center space-x-3">
                    ${employee.avatar_url ?
                        `<img src="${employee.avatar_url}"
                             class="w-10 h-10 rounded-full object-cover cursor-pointer hover:scale-110 transition-transform"
                             alt="${employee.name}" onclick="app.showEmployeeDetail('${employee.id}')"
                             onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                         <div class="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium"
                              style="background: linear-gradient(135deg, ${departmentColor} 0%, ${gradientColor} 100%); display: none;">
                              ${employee.name.charAt(0)}
                         </div>` :
                        `<div class="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium cursor-pointer hover:scale-110 transition-transform"
                              style="background: linear-gradient(135deg, ${departmentColor} 0%, ${gradientColor} 100%)"
                              onclick="app.showEmployeeDetail('${employee.id}')">
                              ${employee.name.charAt(0)}
                         </div>`
                    }
                    <div>
                        <h4 class="font-medium text-gray-900 employee-name cursor-pointer hover:text-blue-600" onclick="app.showEmployeeDetail('${employee.id}')">${employee.name}</h4>
                        <p class="text-sm text-gray-500 employee-department">${employee.department || ''}</p>
                    </div>
                </div>
                <div class="text-right">
                    <button onclick="app.openEmployeeModal(${JSON.stringify(employee).replace(/"/g, '&quot;')})" class="text-gray-400 hover:text-gray-600 p-1">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="app.deleteEmployeeConfirm('${employee.id}')" class="text-red-400 hover:text-red-600 p-1">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            ${teams.length > 0 ? `
                <div class="flex flex-wrap gap-1">
                    ${teams.map(team => `
                        <span class="px-2 py-1 rounded text-xs text-white" style="background-color: ${team.color || '#6B7280'}">
                            ${team.name}
                        </span>
                    `).join('')}
                </div>
            ` : ''}
        `;
        container.appendChild(employeeCard);
        this.setupDragAndDrop(employeeCard, employee);
    });
};

// 社員リストの並べ替え機能
TeamManagementApp.prototype.sortEmployees = function(employees, sortType, sortOrder) {
    return employees.sort((a, b) => {
        let compareValue = 0;
        
        switch (sortType) {
            case 'registration':
                // リスト登録順（created_atまたはID順）
                const timeA = new Date(a.created_at || '1970-01-01').getTime();
                const timeB = new Date(b.created_at || '1970-01-01').getTime();
                compareValue = timeA - timeB;
                // 作成時刻が同じ場合はIDで比較
                if (compareValue === 0) {
                    compareValue = (a.id || '').localeCompare(b.id || '');
                }
                break;
                
            case 'name':
                // 50音順（訓読み対応）
                compareValue = this.compareJapaneseNames(a.name, b.name);
                break;
                
            case 'department':
                // 部署名で比較（部署未設定は最後に）
                const deptA = a.department || '';
                const deptB = b.department || '';
                if (deptA === '' && deptB !== '') compareValue = 1;
                else if (deptA !== '' && deptB === '') compareValue = -1;
                else compareValue = this.compareJapaneseNames(deptA, deptB);
                break;
                
            case 'teams':
                // チーム数で比較
                const teamsA = this.getEmployeeTeams(a.id).length;
                const teamsB = this.getEmployeeTeams(b.id).length;
                compareValue = teamsA - teamsB;
                // チーム数が同じ場合は名前順
                if (compareValue === 0) {
                    compareValue = this.compareJapaneseNames(a.name, b.name);
                }
                break;
                
            default:
                compareValue = 0;
        }
        
        // 降順の場合は符号を反転
        return sortOrder === 'desc' ? -compareValue : compareValue;
    });
};

// 日本語名の比較関数（50音順、訓読み対応）
TeamManagementApp.prototype.compareJapaneseNames = function(nameA, nameB) {
    // 漢字を読み仮名に変換する簡易マッピング（よく使われる名前用）
    const kanjiToReading = {
        '田中': 'たなか', '佐藤': 'さとう', '鈴木': 'すずき', '高橋': 'たかはし',
        '伊藤': 'いとう', '渡辺': 'わたなべ', '山本': 'やまもと', '中村': 'なかむら',
        '小林': 'こばやし', '加藤': 'かとう', '吉田': 'よしだ', '山田': 'やまだ',
        '佐々木': 'ささき', '山口': 'やまぐち', '松本': 'まつもと', '井上': 'いのうえ',
        '木村': 'きむら', '林': 'はやし', '斎藤': 'さいとう', '清水': 'しみず',
        '山崎': 'やまざき', '阿部': 'あべ', '森': 'もり', '池田': 'いけだ',
        '橋本': 'はしもと', '山下': 'やました', '石川': 'いしかわ', '中島': 'なかじま',
        '前田': 'まえだ', '藤田': 'ふじた', '後藤': 'ごとう', '岡田': 'おかだ',
        '長谷川': 'はせがわ', '村上': 'むらかみ', '近藤': 'こんどう', '石田': 'いしだ',
        '太郎': 'たろう', '次郎': 'じろう', '三郎': 'さぶろう', '四郎': 'しろう',
        '花子': 'はなこ', '恵子': 'けいこ', '美子': 'よしこ', '雅子': 'まさこ'
    };
    
    // 名前を読み仮名に変換（マッピングがある場合）
    const convertToReading = (name) => {
        // 完全一致するものを探す
        for (const [kanji, reading] of Object.entries(kanjiToReading)) {
            if (name.includes(kanji)) {
                return name.replace(kanji, reading);
            }
        }
        return name;
    };
    
    // 読み仮名に変換
    const readingA = convertToReading(nameA);
    const readingB = convertToReading(nameB);
    
    // 文字列を正規化し、濁点・半濁点を統一
    const normalizeA = readingA.normalize('NFKC').toLowerCase();
    const normalizeB = readingB.normalize('NFKC').toLowerCase();
    
    // localeCompareを使用して自然な日本語ソート
    return normalizeA.localeCompare(normalizeB, 'ja', {
        numeric: true,
        sensitivity: 'base'
    });
};

TeamManagementApp.prototype.renderTeams = function() {
    const container = document.getElementById('teamsContainer');
    if (!container) return;
    container.innerHTML = '';

    if (this.teams.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-12">
                <i class="fas fa-users-cog text-gray-300 text-5xl mb-4"></i>
                <p class="text-gray-500 mb-4">チームがまだ作成されていません。</p>
                <button onclick="app.openTeamModal()" class="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg">
                    <i class="fas fa-plus mr-2"></i>チームを作成
                </button>
            </div>`;
        return;
    }

    this.teams.forEach(team => {
        const teamCard = document.createElement('div');
        teamCard.className = 'bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow';
        teamCard.setAttribute('data-team-id', team.id);
        
        const members = this.getTeamMembers(team.id);
        
        teamCard.innerHTML = `
            <div class="p-4 border-b border-gray-200" style="background: linear-gradient(135deg, ${team.color}20 0%, ${team.color}10 100%)">
                <div class="flex items-center justify-between mb-2">
                    <h3 class="font-semibold text-gray-900 cursor-pointer hover:text-blue-600" onclick="app.openTeamMemberModal('${team.id}')">${team.name}</h3>
                    <div class="flex items-center space-x-1">
                        <button onclick="app.openTeamModal(${JSON.stringify(team).replace(/"/g, '&quot;')})" class="text-gray-400 hover:text-gray-600 p-1">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="app.deleteTeamConfirm('${team.id}')" class="text-red-400 hover:text-red-600 p-1">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <p class="text-sm text-gray-600">${team.description || ''}</p>
                <div class="mt-2 flex items-center text-sm text-gray-500">
                    <i class="fas fa-users mr-2"></i>
                    <span>${members.length}人のメンバー</span>
                </div>
            </div>
            <div id="drop-zone-${team.id}" class="p-4 min-h-[120px] transition-colors">
                ${members.length > 0 ? `
                    <div class="space-y-2">
                        ${members.map(member => `
                            <div class="flex items-center gap-2 p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                                ${this.generateEmployeeIcon(member, 'w-8 h-8')}
                                <div class="flex-1">
                                    <div class="font-medium text-sm text-gray-900 cursor-pointer hover:text-blue-600" onclick="app.showEmployeeDetail('${member.id}')">${member.name}</div>
                                    <div class="text-xs text-gray-500">${member.department || ''} ${member.position ? `/ ${member.position}` : ''}</div>
                                </div>
                                <button onclick="app.removeFromTeam('${team.id}', '${member.id}')" class="text-gray-400 hover:text-red-500 p-1" title="チームから削除">
                                    <i class="fas fa-times text-sm"></i>
                                </button>
                            </div>
                        `).join('')}
                    </div>
                ` : `
                    <div class="text-center text-gray-400 py-8">
                        <i class="fas fa-user-plus text-2xl mb-2"></i>
                        <p class="text-sm">メンバーをドラッグ&ドロップ</p>
                    </div>
                `}
            </div>
        `;
        container.appendChild(teamCard);
        const dropZone = document.getElementById(`drop-zone-${team.id}`);
        if (dropZone) this.setupDropZone(dropZone, team.id);
    });
};

TeamManagementApp.prototype.updateCounts = function() {
    document.getElementById('employeeCount').textContent = `${this.employees.length}人`;
    document.getElementById('teamCount').textContent = `${this.teams.length}チーム`;
};

// Delete confirmations
TeamManagementApp.prototype.deleteEmployeeConfirm = function(id) {
    const employee = this.employees.find(e => e.id === id);
    if (!employee) return;
    this.showConfirmModal(`社員「${employee.name}」を削除しますか？`, async () => {
        try {
            this.showLoading();
            await this.deleteEmployee(id);
            await this.recordOperation('delete', 'employee', employee.name, `社員「${employee.name}」を削除しました`);
            await this.loadData(true);
            this.renderEmployees();
            this.updateCounts();
            this.showTemporaryMessage('社員を削除しました', 'success');
            this.triggerSyncAfterChange();
        } catch (error) {
            console.error('社員削除エラー:', error);
            this.showTemporaryMessage('社員の削除に失敗しました', 'error');
        } finally {
            this.hideLoading();
        }
    });
};

TeamManagementApp.prototype.deleteTeamConfirm = function(id) {
    const team = this.teams.find(t => t.id === id);
    if (!team) return;
    this.showConfirmModal(`チーム「${team.name}」を削除しますか？`, async () => {
        try {
            this.showLoading();
            await this.deleteTeam(id);
            await this.recordOperation('delete', 'team', team.name, `チーム「${team.name}」を削除しました`);
            await this.refreshData('teams');
            this.quickUpdate('team');
            this.showTemporaryMessage('チームを削除しました', 'success');
            this.triggerSyncAfterChange();
        } catch (error) {
            console.error('チーム削除エラー:', error);
            this.showTemporaryMessage('チームの削除に失敗しました', 'error');
        } finally {
            this.hideLoading();
        }
    });
};

TeamManagementApp.prototype.deleteDepartmentConfirm = function(id) {
    const department = this.departments.find(d => d.id === id);
    if (!department) return;
    const employeeCount = this.employees.filter(e => e.department === department.name).length;
    const message = employeeCount > 0 ?
        `部署「${department.name}」には${employeeCount}人の社員が所属しています。削除しますか？` :
        `部署「${department.name}」を削除しますか？`;
    
    this.showConfirmModal(message, async () => {
        try {
            this.showLoading();
            await this.deleteDepartment(id);
            await this.recordOperation('delete', 'department', department.name, `部署「${department.name}」を削除しました`);
            await this.refreshData('departments');
            this.quickUpdate('department');
            this.showTemporaryMessage('部署を削除しました', 'success');
            this.triggerSyncAfterChange();
        } catch (error) {
            console.error('部署削除エラー:', error);
            this.showTemporaryMessage('部署の削除に失敗しました', 'error');
        } finally {
            this.hideLoading();
        }
    });
};

// Employee detail modal
TeamManagementApp.prototype.showEmployeeDetail = function(employeeId) {
    const employee = this.employees.find(e => e.id === employeeId);
    if (!employee) return;
    
    this.currentEmployeeDetailId = employeeId;
    const teams = this.getEmployeeTeams(employeeId);
    const department = this.departments.find(d => d.name === employee.department);
    const departmentColor = department?.color || '#667eea';
    const gradientColor = this.adjustColorBrightness(departmentColor, -20);
    
    // Avatar
    const avatarContainer = document.getElementById('employeeDetailAvatar');
    if (employee.avatar_url) {
        avatarContainer.innerHTML = `<img src="${employee.avatar_url}" class="w-full h-full rounded-full object-cover" alt="${employee.name}">`;
    } else {
        avatarContainer.style.background = `linear-gradient(135deg, ${departmentColor} 0%, ${gradientColor} 100%)`;
        avatarContainer.innerHTML = employee.name.charAt(0);
    }
    
    // Basic info
    document.getElementById('employeeDetailName').textContent = employee.name;
    document.getElementById('employeeDetailDepartment').textContent = employee.department || '未所属';
    document.getElementById('employeeDetailPosition').textContent = employee.position || '-';
    document.getElementById('employeeDetailEmail').textContent = employee.email || '-';
    document.getElementById('employeeDetailTeamCount').textContent = teams.length;
    
    // Teams
    const teamsContainer = document.getElementById('employeeDetailTeams');
    if (teams.length > 0) {
        teamsContainer.innerHTML = teams.map(team => `
            <div class="flex items-center justify-between bg-gray-50 rounded-lg p-2">
                <div class="flex items-center space-x-2">
                    <div class="w-3 h-3 rounded-full" style="background-color: ${team.color}"></div>
                    <span class="text-sm font-medium">${team.name}</span>
                </div>
                <button onclick="app.openTeamMemberModal('${team.id}')" class="text-blue-500 hover:text-blue-700 text-xs">
                    <i class="fas fa-external-link-alt"></i>
                </button>
            </div>
        `).join('');
    } else {
        teamsContainer.innerHTML = '<p class="text-sm text-gray-500">どのチームにも所属していません</p>';
    }
    
    const modal = document.getElementById('employeeDetailModal');
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
};

TeamManagementApp.prototype.closeEmployeeDetailModal = function() {
    const modal = document.getElementById('employeeDetailModal');
    modal.classList.add('hidden');
    modal.style.display = 'none';
    this.currentEmployeeDetailId = null;
};

TeamManagementApp.prototype.openEmployeeModalFromDetail = function() {
    if (!this.currentEmployeeDetailId) return;
    const employee = this.employees.find(e => e.id === this.currentEmployeeDetailId);
    if (employee) {
        this.closeEmployeeDetailModal();
        this.openEmployeeModal(employee);
    }
};

// Operation history methods are now in app.js