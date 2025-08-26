-- 部署テーブル
DROP TABLE IF EXISTS departments;
CREATE TABLE departments (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    color TEXT DEFAULT '#3b82f6',
    order_index INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

-- 社員テーブル
DROP TABLE IF EXISTS employees;
CREATE TABLE employees (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    department TEXT,
    position TEXT,
    email TEXT,
    avatar_url TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

-- チームテーブル
DROP TABLE IF EXISTS teams;
CREATE TABLE teams (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    color TEXT DEFAULT '#ef4444',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

-- チームメンバーテーブル
DROP TABLE IF EXISTS team_members;
CREATE TABLE team_members (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    role TEXT DEFAULT 'メンバー',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
    UNIQUE(team_id, employee_id)
);

-- 操作履歴テーブル
DROP TABLE IF EXISTS operation_history;
CREATE TABLE operation_history (
    id TEXT PRIMARY KEY,
    operation_type TEXT NOT NULL, -- create, edit, delete, add_member, remove_member
    target_type TEXT NOT NULL, -- employee, team, team_member, department
    target_name TEXT,
    description TEXT,
    timestamp TEXT NOT NULL, -- ISO8601形式
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

-- インデックスの作成
CREATE INDEX IF NOT EXISTS idx_employees_department ON employees(department);
CREATE INDEX IF NOT EXISTS idx_team_members_team_id ON team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_team_members_employee_id ON team_members(employee_id);
CREATE INDEX IF NOT EXISTS idx_operation_history_timestamp ON operation_history(timestamp);