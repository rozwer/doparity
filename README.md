# ドパリティ（Doparity）

「あとで読む」に溜まった記事や RSS フィードから、今日実際に手を動かす 1 本だけを残す情報濾過アプリです。

Gemini が各記事を **意外性・圧縮密度・試せる手応え・釣りの強さ** の 4 軸で採点し、核心と弱点を 1 文ずつ抽出します。アプリ側で自分の重みを調整し、「刺さった」「違った」の 1 票ごとにランキングを即座に組み替えます。

- デモ動画：https://youtu.be/n65qZgdq_KY

![フィルター画面](docs/screenshots/desktop-filter.png)

## 起動方法

Node.js 22 以降が必要です。**API キーなしでも収録済みのデモ記事セット（生成 AI・料理・個人開発）で動作します。**

```bash
npm ci
npm run build
npm start
```

ブラウザで `http://127.0.0.1:3000` を開きます。

### Gemini API で自由な RSS・記事リストを採点する場合

`.env.example` を `.env` にコピーし、Google AI Studio で取得したキーを設定してください（キーはサーバー側でのみ読み込み、フロントエンドには渡しません）。

```bash
cp .env.example .env
# .env の GEMINI_API_KEY を設定
npm start
```

## テスト

サーバー鍵の非漏洩・スコア計算・RSS パーサー・SDK 構造化出力のユニットテストを実行できます。

```bash
npm test
```

## ライセンス

MIT License（[LICENSE](LICENSE)）
