# SSWMap — 亜空世界統合地図
亜空世界の国別カラーコード地図を基礎として、拡大に応じて県などの第一級行政区分を重ねる静的Web地図です。外部ライブラリ・APIキー不要。

## 起動
リポジトリを取得して直下で `python -m http.server 8000` を実行し、http://localhost:8000/ を開きます。GitHub Pages を利用する場合は Settings → Pages → Deploy from a branch → main / (root) を選択してください（公開設定は今回変更していません）。

国家の選択、拡大・縮小、ドラッグ、タッチのピンチ、国家のみ表示、県の色による識別に対応。現在はエスチェルデ共和国（01）の県レイヤーのみ整備済み・位置合わせ暫定です。ほかの国は世界地図の国色のまま表示します。

## 管理
- [作業台帳（次回はここから）](WORKLOG.md)
- [データ規格](docs/DATA_SPEC.md)
- `assets/world.png`: 改訂版世界地図（5000×2500）
- `data/countries.csv`: 96か国のカラーコード台帳
- `assets/01/prefectures.png`: Drive原図（IMG_2637.PNG、県名・境界）
- `data/layers.json`: レイヤーの国別位置・色・ID・原典
- `node tests/verify.mjs`: データの構造検証（Node標準機能のみ）
