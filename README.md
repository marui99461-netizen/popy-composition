# チーム管理システム

## プロジェクト概要
- **名前**: チーム管理システム (Team Management System)
- **目的**: 社員のチーム編成を効率的に管理するWebアプリケーション
- **主な機能**: 
  - ドラッグ&ドロップによる直感的なチーム編成
  - 部署・社員・チーム・メンバー関係の一元管理
  - CSV形式でのデータインポート/エクスポート
  - クラウド同期対応（マルチデバイス対応）
  - 操作履歴の記録と管理

## URLs
- **ローカル開発**: http://localhost:3000
- **Sandbox URL**: https://3000-ivadxaul7fzcwqbsmyos2.e2b.dev
- **Production**: (デプロイ後に更新)
- **GitHub**: (リポジトリ作成後に更新)

## 技術スタック
- **バックエンド**: Hono (Cloudflare Workers/Pages)
- **データベース**: Cloudflare D1 (SQLite)
- **フロントエンド**: Vanilla JavaScript + TailwindCSS (CDN)
- **デプロイ**: Cloudflare Pages
- **開発環境**: PM2 + Wrangler

## データアーキテクチャ

### データモデル
1. **departments** - 部署情報
   - id, name, description, color, order_index, created_at, updated_at

2. **employees** - 社員情報
   - id, name, department, position, email, avatar_url, created_at, updated_at

3. **teams** - チーム情報
   - id, name, description, color, created_at, updated_at

4. **team_members** - チームメンバー関係
   - id, team_id, employee_id, role, created_at, updated_at

5. **operation_history** - 操作履歴
   - id, operation_type, target_type, target_name, description, timestamp, created_at, updated_at

### ストレージサービス
- **Cloudflare D1**: リレーショナルデータの保存
- **LocalStorage**: オフラインモード時のデータ保存

## ユーザーガイド

### 基本操作
1. **社員の追加**: 「社員追加」ボタンから社員情報を登録
2. **チームの作成**: 「チーム追加」ボタンからチームを作成
3. **チーム編成**: 社員カードをチームへドラッグ&ドロップ
4. **部署管理**: 「部署管理」から部署の追加・編集・削除
5. **データ出力**: 「CSV出力」から全データをエクスポート
6. **データ取込**: 「CSV取込」からバックアップデータを復元

### API仕様
- `GET/POST/PUT/DELETE /tables/employees` - 社員データ
- `GET/POST/PUT/DELETE /tables/teams` - チームデータ
- `GET/POST/PUT/DELETE /tables/departments` - 部署データ
- `GET/POST /tables/team_members` - チームメンバー関係
- `GET/POST /tables/operation_history` - 操作履歴

## 開発環境セットアップ

### 必要な環境
- Node.js 18以上
- npm または yarn

### インストール手順
```bash
# 依存関係のインストール
npm install

# データベースマイグレーション（ローカル）
npm run db:migrate:local

# シードデータの投入
npm run db:seed

# ビルド
npm run build

# 開発サーバーの起動（PM2使用）
pm2 start ecosystem.config.cjs

# 開発サーバーの確認
curl http://localhost:3000
```

### 開発コマンド
```bash
# ローカルD1データベースのリセット
npm run db:reset

# データベースコンソール（ローカル）
npm run db:console:local

# PM2ログの確認
pm2 logs team-management --nostream

# PM2プロセスの再起動
pm2 restart team-management
```

## デプロイ

### Cloudflare Pagesへのデプロイ

1. **Cloudflare D1データベースの作成**
```bash
npx wrangler d1 create team-management-production
```

2. **wrangler.jsoncの更新**
作成されたdatabase_idをwrangler.jsoncに設定

3. **本番環境へのマイグレーション**
```bash
npm run db:migrate:prod
```

4. **Cloudflare Pagesへのデプロイ**
```bash
npm run deploy
```

## 現在の実装状況

### ✅ 実装済み機能
- D1データベースの設計とマイグレーション
- 全APIエンドポイントの実装（CRUD操作）
- フロントエンドUIの移植
- ドラッグ&ドロップによるチーム編成
- CSV入出力機能
- 操作履歴の記録
- ローカル開発環境の構築

### 📝 未実装/今後の課題
- Cloudflare Pagesへの本番デプロイ
- 認証・認可機能の追加
- リアルタイム同期（WebSocket/SSE）
- 画像アップロード機能の最適化（R2 Storage活用）
- パフォーマンス最適化
- テスト自動化

## トラブルシューティング

### よくある問題と解決方法

1. **データベースエラー「no such table」**
   - `npm run db:migrate:local`を実行
   - `.wrangler`ディレクトリを削除して再実行

2. **PM2でサーバーが起動しない**
   - `pm2 delete all`で全プロセスを削除
   - `fuser -k 3000/tcp`でポート3000を解放
   - `pm2 start ecosystem.config.cjs`で再起動

3. **APIが502エラーを返す**
   - D1データベースのバインディングを確認
   - wrangler.jsoncのdatabase_nameとecosystem.config.cjsの設定が一致しているか確認

## ライセンス
このプロジェクトは内部利用を目的としています。

## 作成者
- 開発者: Taisei
- 最終更新: 2025-08-26