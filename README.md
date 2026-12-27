# SSWMap — 亜空世界統合地図
亜空世界の国別カラーコード地図を基礎として、拡大すると独立した行政区分のベクター形状を共通座標上で再描画する静的Web地図です。行政区分の原図を貼り付ける方式ではありません。実行時の外部ライブラリ・APIキー不要。

## 起動
リポジトリを取得して直下で `python -m http.server 8000` を実行し、http://localhost:8000/ を開きます。GitHub Pages を利用する場合は Settings → Pages → Deploy from a branch → main / (root) を選択します（公開設定は変更していません）。

国家選択、拡縮、ドラッグ、ピンチ、県境表示、県名の自動表示、県の選択に対応。01エスチェルデ共和国の21県をベクターで再描画済み。資料と世界地図の位置差があるため県境の最終校正は未完了です。他国は国色のみ表示します。

## 管理
- [作業台帳（次回はここから）](WORKLOG.md)
- [データ規格 v2](docs/DATA_SPEC.md)
- `assets/world.png`: 改訂版世界地図（5000×2500）
- `data/countries.csv`: 96か国のカラーコード台帳
- `data/01/prefectures.geometry.json`: 21県の独立ベクター形状・ラベル座標
- `data/layers.json`: 地域ID・名称・色・出典・位置合わせ情報
- `assets/01/prefectures.png`: 原図（参考資料のみ。ビューアの描画には使用しない）
- `node tests/verify.mjs`: データ構造検証
