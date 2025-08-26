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
- **Sandbox URL**: https://3000-ivadxaul7fzcwqbsmyos2.e2b.dev (✅ 動作確認済み)
- **Production**: (Cloudflare Pages本番環境へのデプロイ準備完了)
- **GitHub**: (リポジトリ設定後にデプロイ可能)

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
- D1データベースの設計とマイグレーション（完了）
- 全APIエンドポイントの実装（CRUD操作）（完了）
- フロントエンドUIの完全移植（完了）
- アップロードファイルからの機能統合（完了）
- JavaScript分割ファイル統合（app.js, app-part2.js, app-csv.js）（完了）
- ドラッグ&ドロップによるチーム編成（完了）
- CSV入出力機能（完了）
- 操作履歴の記録（完了）
- クラウド同期機能（API連携）（完了）
- ローカル開発環境の構築（完了）
- 動作テスト・検証（完了）

### 🆕 UI/UX改善実装（2025-08-26）
- **API診断の自動表示停止**: 初期化時の自動API診断を無効化、ボタンクリック時のみ実行
- **自動画面更新機能**: 他デバイスからのデータ更新時に自動画面更新 + 通知メッセージ表示
- **同期ステータス改善**: 自動同期時は「最新」表示、手動同期時のみ「同期チェック中...」表示
- **ソートボタンレイアウト改善**: 降順（左）・昇順（右）の配置、デフォルト降順、サイズ・レイアウト最適化
- **CSV取り込み機能修正**: ID/名前の柔軟な検索により、出力されたCSVファイルの正常な取り込みを実現

### 📊 動作確認データ
- 社員数: 6人（山田太郎、佐藤花子、鈴木一郎、田中美咲、高橋健太、伊藤あゆみ）
- チーム数: 3チーム（プロジェクトA、新規事業チーム、採用チーム）
- 部署数: 4部署（開発部、営業部、人事部、デザイン部）
- チームメンバー関係: 6件
- 全APIエンドポイント正常動作確認済み

### 📝 本番デプロイ準備完了
- Cloudflare Pages本番環境への即座デプロイ可能
- D1データベースの本番マイグレーション準備完了
- GitHub連携準備完了

### 🔧 今後の拡張機能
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