# SSWMap データ規格 v2（ベクター行政区分）
## 固定条件
世界座標は assets/world.png（5000×2500）の画像座標、左上原点・右X・下Y。既存の国境や海岸線を無断変更しない。国家番号は2桁文字列、色は一意な #RRGGBB。行政区分の原図は調査資料として保存するが、描画には使わない。
## 行政区分の定義
data/layers.json に countryId、level（1=第一級）、kind、geometry、minScreenWidth、minLabelScreenWidth、source、sourceSize、transform（原図から世界へのアフィン変換、出典用）、alignment、regions を登録する。regions は不変ID（国番号-連番）、name、color を持つ。地域の色はレイヤー内で重複禁止。
## 独立した境界形状
data/<countryId>/<name>.geometry.json に schemaVersion=1、countryId、level、origin=[世界X,世界Y]、unitsPerWorldPixel、size=[ローカル幅,高さ]、regions=[{id,path,label:[x,y],area}] を保存する。path は SVG path 構文の閉じたベクターパス（複数島・穴を許容、evenodd塗り）。座標はローカル単位、世界X=origin[0]+x/unitsPerWorldPixel、世界Y=origin[1]+y/unitsPerWorldPixel。area はローカル座標の面積（実際の平方kmではない）。名前と配色は形状データから分離し、表示・境界線・ラベル・クリック判定はビューア側で行う。
## 新規国家の制作手順
1. Drive 国番号フォルダから行政区分図を取得し、名称と塗り色を確定。出典を記録。
2. 文字・黒線・余白を除いた地域IDデータに変換。原図と国土マスクを照合して世界座標へ変換。
3. 不一致部は資料で確認する。近傍による暫定補完を行う場合は推定であることを明記し、校正課題を残す。国土全体の分割・県同士の面積重複なし・国土外への面積はみ出しなしを検証。
4. 地域ごとの閉じたパスを作り、内部の境界線を双方の県で共有する。独立に平滑化して隙間・重複を作らない。世界地図の国土外周は保持する。
5. ベクターデータ・ラベル位置・名前・色・出典・変換を登録し、プレビューを目視確認。node --check app.js と node tests/verify.mjs を実行する。ブラウザで操作を検証。
6. 作業台帳を更新しコミットする。画像を貼り付けて完成扱いにしない。
