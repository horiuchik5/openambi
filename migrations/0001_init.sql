CREATE TABLE IF NOT EXISTS channels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  write_key TEXT NOT NULL,
  read_key TEXT NOT NULL,
  -- フィールド名ラベル: {"d1":"温度","d2":"湿度",...}
  labels TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS datapoints (
  channel_id INTEGER NOT NULL,
  created INTEGER NOT NULL, -- epoch ms (UTC)
  d1 REAL, d2 REAL, d3 REAL, d4 REAL,
  d5 REAL, d6 REAL, d7 REAL, d8 REAL
);

CREATE INDEX IF NOT EXISTS idx_datapoints_channel_created
  ON datapoints (channel_id, created);
