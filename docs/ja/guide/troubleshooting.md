# トラブルシューティング

## 埋め込みプレビュー（`iframe`）で画面共有がブロックされる

Google AI Studio の内蔵プレビューなどの `iframe` 内で Hibiki Live を開いている場合、`metadata.json` に `"display-capture"` を記載していてもホスト側の `iframe` の `allow` 属性に `display-capture` が付与されず、Permissions-Policy でブロックされることがあります。

**対処法**: ローカル起動した URL（`http://localhost:3000`）や公開・Cloud Run URL を、**Google Chrome** または **Microsoft Edge** の通常のトップレベルタブで直接開いてください。

## `GEMINI_API_KEY` が未設定または無効

- ローカル実行時は `.env` に `GEMINI_API_KEY="YOUR_KEY"` が設定されているか確認してください。
- Google AI Studio 上では **Settings > Secrets** で API キーが登録されているか確認してください。
- `GET /api/health` にアクセスし、`{ "ok": true, "hasApiKey": true }` が返るか確認できます。

## カメラやマイクが検出されない

- ブラウザのサイト設定でマイク・カメラのアクセス権限が許可されているか確認してください。
- 他のアプリがカメラ／マイクを排他利用していないか確認してください。

## レート制限（`429 / RESOURCE_EXHAUSTED`）

少し時間を置いて再接続するか、Google AI Studio で対象 API キーのプロジェクトに GCP 請求先アカウント（クレジットまたは有料枠）を紐づけてください。
