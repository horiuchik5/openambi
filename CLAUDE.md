# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 概要

Ambient 互換のデータ収集・グラフ化サービス。Cloudflare Workers + D1 のみで動く。
ビルドステップ・フレームワーク・ランタイム依存はゼロ(devDependencies は wrangler だけ)。
ファイルは `src/index.js` / `src/pages.js` / `src/access.js`。

## コマンド

```sh
bun run db:migrate:local   # ローカル D1 にテーブル作成(初回のみ)
bun run dev                # http://localhost:8787
bun run deploy             # 本番 migration 適用 + deploy
bun run db:create          # D1 作成(database_id を wrangler.jsonc へ)
```

- テストフレームワーク・リンタは導入していない。動作確認は `bun run dev` + curl で行う。
- ローカルで管理 API を使うには `.dev.vars` に `ADMIN_KEY=...` を書く(`.dev.vars.example` 参照)。
- 本番の `ADMIN_KEY` は `bunx wrangler secret put ADMIN_KEY`。
- 本番の管理保護は Cloudflare Access + `ACCESS_AUD` / `ACCESS_TEAM_DOMAIN`(両方揃うと JWT 検証が有効)。
- cron(retention 削除)のローカル確認: `curl "http://localhost:8787/__scheduled"`。

## アーキテクチャ

### `src/index.js` — Worker 本体

`fetch` ハンドラ内で正規表現マッチを上から順に評価する手書きルータ。ルータライブラリは使わない。
ルート追加時は「管理 API → データ API → ページ → 404」の並びを崩さないこと。
末尾の 404 は `/api/` 前置きなら JSON、それ以外は HTML エラーページを返す。

`scheduled` ハンドラが `RETENTION_DAYS`(既定 30)より古い datapoints を削除する。

**認証**:

| キー | 用途 | 保管場所 |
|---|---|---|
| Cloudflare Access JWT | `/admin` と管理 API の入口 | `Cf-Access-Jwt-Assertion`。`ACCESS_AUD`+`ACCESS_TEAM_DOMAIN` 設定時のみ検証 |
| `ADMIN_KEY` | チャネル作成/一覧/削除・サイト設定 | Workers secret。`Authorization: Bearer` または `x-admin-key` |
| `writeKey` | データ投稿 | channels テーブル。リクエスト **body** の `writeKey` |
| `readKey` | データ取得・グラフページ | channels テーブル。**クエリ文字列** `?readKey=` |

writeKey / readKey は `randomHex(8)`(16 桁 hex)。グラフページは URL に readKey が載る前提の設計で、
ページ HTML に readKey を埋め込みブラウザから同じ公開 API を叩く(`noindex` 付き)。

**Ambient 互換のための仕様**:
- `POST /api/v2/channels/{id}/data` と `/dataarray` は同一処理(Ambient ライブラリが後者を使う)。
- 単発 `{writeKey, d1..d8}` とバルク `{writeKey, data:[...]}` の両方を受ける。
- `created` は epoch 秒 / epoch ミリ秒 / ISO 8601 / `"YYYY-MM-DD HH:mm:ss"` を `parseTime` が吸収する。

**定数**: `MAX_BULK_ROWS = 100`、`MAX_READ_ROWS = 3000`(グラフページは n=2000 を要求)。

### `src/pages.js` — HTML 生成

`chartPage` / `landingPage` / `docsPage` / `adminPage` / `errorPage` をテンプレートリテラルで返す。外部 CDN・npm パッケージは使わない
(グラフは SVG を DOM API で自前描画)。管理 UI は `/admin`(`noindex`)、API 説明は `/docs`。トップ `/` には公開チャネル一覧のみ。

**編集時の注意**:
- `chartPage` の `<script>` 内はホスト側のテンプレートリテラルの中にある。ブラウザ側 JS でバッククォートや
  `${}` を使うと壊れるため、文字列連結で書かれている。この方針を維持すること。
- サーバ側の埋め込みは `esc()`(HTML)と `jsonForScript()`(script タグ内 JSON)を通す。
  ブラウザ側で innerHTML に値を入れる箇所は同ファイル内の `escHtml()` を使う。
- 配色は `BASE_CSS` の CSS 変数のみ。系列色は `--s1`〜`--s8` で d1〜d8 に固定対応する
  (`FIELDS.indexOf(f) + 1` でスロット番号を決めるため、フィールドを絞っても色は変わらない)。
- light / dark 両方を定義すること(`prefers-color-scheme` + `[data-theme]`)。

### `migrations/0001_init.sql` — D1 スキーマ

`datapoints` は d1〜d8 の固定 8 列(`created` は epoch ms・UTC)。API のレスポンスでは ISO 8601 に変換する。
フィールド数を変える場合は `index.js` の `FIELDS`、`pages.js` の `FIELDS`、CSS の `--s1..8`、
スキーマの 4 箇所を揃える必要がある。

スキーマ変更は既存 migration の編集ではなく `0002_*.sql` の追加で行う(`bun run deploy` が自動適用)。
`channels.is_public` が 1 のチャネルはトップ `/` に読み取り専用で表示し、グラフ・データ取得は readKey なしでも可。

## デプロイ設定の注意

`wrangler.jsonc` の `database_id` は `REPLACE_WITH_YOUR_D1_DATABASE_ID` のままコミットされている。
Deploy to Cloudflare ボタン経由で自動プロビジョニングされるため、**実 ID をコミットしない**。
手動デプロイ時はローカルで書き換えるだけに留める。

`package.json` の `cloudflare.bindings` はワンクリックデプロイのセットアップ画面に出る説明文。
新しい binding や secret を足したらここにも追記する。
