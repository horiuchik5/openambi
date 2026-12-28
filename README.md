# OpenAmbi

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bellx2/openambi)

[Ambient](https://ambidata.io/) ライクなシンプルなデータ収集・グラフ化サービスです。
Cloudflare Workers + D1 で動作し、個人用途で手軽にデプロイできます。

- **Ambient 互換 API** — `POST /api/v2/channels/{id}/data` に writeKey 付き JSON を送るだけ
- **チャネルごとに最大8フィールド** (d1〜d8)
- **グラフページ内蔵** — 外部 CDN 依存なし、ダークモード対応、期間切替 (1h/6h/24h/7d/30d)、自動更新、テーブル表示
- **保存期間 30日** — cron トリガーで古いデータを毎日自動削除(`RETENTION_DAYS` で変更可)
- **認証は writeKey / readKey / ADMIN_KEY**。管理画面は Cloudflare Access 併用を推奨

## デプロイ

### ワンクリックデプロイ(推奨)

上の **Deploy to Cloudflare** ボタンを押すと、あなたの Cloudflare アカウントに
リポジトリのコピーが作られ、D1 データベースの作成・テーブルの初期化(migration)・
デプロイまで自動で行われます。セットアップ画面で `ADMIN_KEY`
(管理API用のランダムな長い文字列。`openssl rand -hex 32` などで生成)を入力してください。

### 手動デプロイ

[Cloudflare アカウント](https://dash.cloudflare.com/)と [Bun](https://bun.sh/) が必要です。

```sh
bun install

# 1. D1 データベースを作成し、出力された database_id を wrangler.jsonc に貼り付ける
bun run db:create

# 2. 管理キーを設定(チャネル作成・削除に使用。ランダムな長い文字列を入力)
bunx wrangler secret put ADMIN_KEY

# 3. デプロイ(テーブル作成の migration も自動で実行されます)
bun run deploy
```

デプロイ URL(`https://openambi.<あなたのsubdomain>.workers.dev`)にアクセスすると公開チャネル一覧が表示されます。使い方は `/docs` を参照してください。

### 管理画面を Cloudflare Access で保護する(推奨)

`/admin` と管理 API をインターネットに晒したくない場合は、Cloudflare Zero Trust の Access で入口を閉じてください。
公開ページ (`/`・`/docs`・`/ch/*`) とデータ投稿 (`/api/v2/...`) はそのまま開けます。

1. [Zero Trust ダッシュボード](https://one.dash.cloudflare.com/) → **Access** → **Applications** → **Add an application** → **Self-hosted**
2. Application domain に Worker のホスト(独自ドメイン推奨)を指定し、次のパスだけを保護する  
   - `/admin`  
   - `/admin/*`  
   - `/api/channels`  
   - `/api/channels/*`  
   - `/api/settings`
3. Policy で自分のメールなどを許可する(例: Include → Emails → 自分のアドレス)
4. 作成後、アプリケーションの **AUD tag** とチームドメイン (`https://<team>.cloudflareaccess.com`) を控える
5. Worker に設定して再デプロイする

```sh
bunx wrangler secret put ACCESS_AUD          # AUD tag
bunx wrangler secret put ACCESS_TEAM_DOMAIN  # 例: https://your-team.cloudflareaccess.com
bun run deploy
```

設定後は `/admin` を開くと先に Cloudflare のログインが出ます。通ったあと、従来どおり `ADMIN_KEY` を入力します。

注意:

- **workers.dev 全体をワンクリック Access にしないでください**。データ投稿や公開グラフまで閉じてしまいます。パス指定の Self-hosted アプリを使ってください。
- `ACCESS_AUD` / `ACCESS_TEAM_DOMAIN` を入れると、Worker 側でも JWT を検証します。Access を通っていない管理リクエストは 403 になります。
- ローカル開発では両変数を未設定のままにしてください(`.dev.vars` では `ADMIN_KEY` のみ)。

## 使い方

トップページ (`/`) は公開チャネルの一覧(読み取り専用)を表示します。
タイトルと説明文は `/admin` のサイト設定から変更できます(未設定時は既定の文言)。
API の使い方は `/docs`、チャネル管理は `/admin` です。
curl で操作する場合は以下を参照してください。

### チャネル作成(要 ADMIN_KEY)

```sh
curl -X POST https://<your-worker>/api/channels \
  -H "Authorization: Bearer <ADMIN_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"name":"リビング環境","labels":{"d1":"温度","d2":"湿度","d3":"CO2"},"public":true}'
```

レスポンスに `id` / `writeKey` / `readKey` / `chartUrl` / `public` が返ります。
`labels` は省略可能で、グラフのタイトルに使われます。
`public: true` にするとトップページに読み取り専用で表示され、グラフ URL に readKey が不要になります。

ラベル・名前・公開設定の変更:

```sh
curl -X PATCH https://<your-worker>/api/channels/<ID> \
  -H "Authorization: Bearer <ADMIN_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"name":"リビング環境","labels":{"d1":"温度","d2":"湿度","d3":"CO2"},"public":true}'
```

### データ送信(writeKey)

```sh
curl -X POST https://<your-worker>/api/v2/channels/<ID>/data \
  -H "Content-Type: application/json" \
  -d '{"writeKey":"<writeKey>","d1":25.4,"d2":58.2}'
```

- 時刻を指定する場合は `"created"` を追加(ISO 8601 / epoch 秒 / epoch ミリ秒)
- まとめ送りは `{"writeKey":"...","data":[{"created":...,"d1":...},...]}`(最大100件)
- Ambient ライブラリ互換のため `/dataarray` エンドポイントも同じ形式で受け付けます

ESP32 / ESP8266 (Arduino) からは HTTPClient で送信できます
(完全なスケッチは [examples/openambi_post](examples/openambi_post/openambi_post.ino) を参照):

```cpp
WiFiClientSecure client;
client.setInsecure();
HTTPClient http;
http.begin(client, "https://<your-worker>/api/v2/channels/<ID>/data");
http.addHeader("Content-Type", "application/json");
http.POST("{\"writeKey\":\"<writeKey>\",\"d1\":" + String(temp, 2) + "}");
http.end();
```

### グラフ表示

```
https://<your-worker>/ch/<ID>?readKey=<readKey>
```

### データ取得(readKey)

```sh
curl "https://<your-worker>/api/v2/channels/<ID>/data?readKey=<readKey>&n=100"
# 期間指定: &start=<ISO or epoch>&end=<ISO or epoch> (最大3000件、時刻昇順)
```

### チャネル一覧・削除(要 ADMIN_KEY)

```sh
curl https://<your-worker>/api/channels -H "Authorization: Bearer <ADMIN_KEY>"
curl -X DELETE https://<your-worker>/api/channels/<ID> -H "Authorization: Bearer <ADMIN_KEY>"
```

## 設定

| 項目 | 場所 | 説明 |
|---|---|---|
| `RETENTION_DAYS` | `wrangler.jsonc` の `vars` | データ保存日数(既定 30) |
| `ADMIN_KEY` | `wrangler secret put ADMIN_KEY` | 管理 API 用キー |
| `ACCESS_AUD` | `wrangler secret put ACCESS_AUD` | Cloudflare Access の AUD(任意・推奨) |
| `ACCESS_TEAM_DOMAIN` | `wrangler secret put ACCESS_TEAM_DOMAIN` | Access チームドメイン(任意・推奨) |
| cron | `wrangler.jsonc` の `triggers.crons` | 古いデータの削除タイミング |

## ローカル開発

```sh
bun run db:migrate:local   # ローカル D1 にテーブル作成
bun run dev                # http://localhost:8787
# ローカルでは .dev.vars に ADMIN_KEY=... を書くと管理APIが使えます(.dev.vars.example 参照)
```

## ライセンス

MIT
