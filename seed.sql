-- 部署のシードデータ
INSERT OR IGNORE INTO departments (id, name, description, color, order_index, created_at, updated_at) VALUES
('dept-001', '開発部', 'ソフトウェア開発部門', '#3b82f6', 1, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('dept-002', '営業部', '営業・マーケティング部門', '#10b981', 2, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('dept-003', '人事部', '人事・総務部門', '#f59e0b', 3, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('dept-004', 'デザイン部', 'UI/UXデザイン部門', '#8b5cf6', 4, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000);

-- 社員のシードデータ
INSERT OR IGNORE INTO employees (id, name, department, position, email, avatar_url, created_at, updated_at) VALUES
('emp-001', '山田太郎', '開発部', 'シニアエンジニア', 'yamada@example.com', NULL, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('emp-002', '佐藤花子', '開発部', 'エンジニア', 'sato@example.com', NULL, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('emp-003', '鈴木一郎', '営業部', 'マネージャー', 'suzuki@example.com', NULL, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('emp-004', '田中美咲', '営業部', '営業担当', 'tanaka@example.com', NULL, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('emp-005', '高橋健太', '人事部', '人事マネージャー', 'takahashi@example.com', NULL, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('emp-006', '伊藤あゆみ', 'デザイン部', 'UIデザイナー', 'ito@example.com', NULL, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000);

-- チームのシードデータ
INSERT OR IGNORE INTO teams (id, name, description, color, created_at, updated_at) VALUES
('team-001', 'プロジェクトA', 'Webアプリケーション開発', '#ef4444', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('team-002', '新規事業チーム', '新規サービス企画・開発', '#22c55e', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('team-003', '採用チーム', '新卒・中途採用活動', '#3b82f6', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000);

-- チームメンバーのシードデータ
INSERT OR IGNORE INTO team_members (id, team_id, employee_id, role, created_at, updated_at) VALUES
('tm-001', 'team-001', 'emp-001', 'リーダー', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('tm-002', 'team-001', 'emp-002', 'メンバー', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('tm-003', 'team-001', 'emp-006', 'メンバー', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('tm-004', 'team-002', 'emp-003', 'リーダー', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('tm-005', 'team-002', 'emp-004', 'メンバー', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
('tm-006', 'team-003', 'emp-005', 'リーダー', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000);