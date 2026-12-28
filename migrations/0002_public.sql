-- 公開フラグ(1=トップページに読み取り専用で表示)
ALTER TABLE channels ADD COLUMN is_public INTEGER NOT NULL DEFAULT 0;
