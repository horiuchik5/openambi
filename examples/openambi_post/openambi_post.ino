// OpenAmbi にセンサー値を送信する最小サンプル (ESP32 / ESP8266)
//
// Ambient ライブラリは不要です。HTTPClient で HTTPS POST するだけです。
// 下の設定を書き換えて、d1/d2 の値を実際のセンサー読み取りに置き換えてください。

#if defined(ESP32)
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#elif defined(ESP8266)
#include <ESP8266WiFi.h>
#include <WiFiClientSecure.h>
#include <ESP8266HTTPClient.h>
#endif

// ---- 設定 ----
const char* WIFI_SSID = "your-ssid";
const char* WIFI_PASS = "your-password";
const char* HOST      = "https://openambi.your-subdomain.workers.dev";
const int   CHANNEL_ID = 1;
const char* WRITE_KEY  = "your-write-key";
const unsigned long INTERVAL_MS = 5UL * 60UL * 1000UL; // 送信間隔: 5分
// --------------

bool sendToOpenAmbi(float d1, float d2) {
  WiFiClientSecure client;
  client.setInsecure(); // 個人用途向け。厳密に検証する場合は setCACert() でルート証明書を設定

  HTTPClient http;
  String url = String(HOST) + "/api/v2/channels/" + CHANNEL_ID + "/data";
  if (!http.begin(client, url)) {
    Serial.println("http.begin failed");
    return false;
  }
  http.addHeader("Content-Type", "application/json");

  // 使わないフィールドは JSON に含めなければ OK (d1〜d8 まで)
  String body = String("{\"writeKey\":\"") + WRITE_KEY +
                "\",\"d1\":" + String(d1, 2) +
                ",\"d2\":" + String(d2, 2) + "}";

  int code = http.POST(body);
  Serial.printf("POST %d: %s\n", code, http.getString().c_str());
  http.end();
  return code == 200;
}

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("WiFi connecting");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.printf("\nconnected: %s\n", WiFi.localIP().toString().c_str());
}

void loop() {
  // ここを実際のセンサー読み取りに置き換える
  float temp = 25.4;
  float hum  = 60.1;

  sendToOpenAmbi(temp, hum);

  // 電池駆動なら delay の代わりに deep sleep を推奨:
  //   ESP.deepSleep(INTERVAL_MS * 1000ULL); (ESP8266, RSTとD0を接続)
  //   esp_deep_sleep(INTERVAL_MS * 1000ULL); (ESP32)
  delay(INTERVAL_MS);
}
