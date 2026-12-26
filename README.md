# kotarok-logo-variant-generator

Kotarok（小久保浩大郎）のパーソナルロゴに由来する、幾何学的なヴィジュアルアセット生成ツール。

- **Demo**: https://kotarok.github.io/kotarok-logo-variant-generator/

## 特徴

- **Square / Circle クロップ切替**：同じマスターカットを正方形または円形でクロップして表示・書き出し
- **グリッド編集**：三角格子上の点と 0° / 60° / 90° / 120° 方向による `Draw`・`Through`・`Erase`・`Undo`
- **接線連続（G1）の真円弧フィレット**：`Gap`・`Radius`・`Angle influence`・`Strict common radius scale`・接点ガイド（`Tangency`）
- **Variations 生成**：`Junction` / `Cadence` / `Phase` / `Drift` / `Facet` / `Mix` のグラマーと複雑度による候補生成
- **SVG 書き出し**：直線（`L`）と真円弧（`A`）で構成された SVG をクリップボードへコピー

## ローカル起動・テスト

Node.js 20 以上（外部 npm 依存なし）。

```bash
npm start
```

http://localhost:4173 を開きます（ポート変更：`PORT=8080 npm start`）。

```bash
npm run check
npm test
```

- `npm run check` — ソース構文チェック
- `npm test` — Node 組み込みテストランナーによる幾何・SVG パス・UI スモークテスト

## 構成

| ファイル | 役割 |
|---|---|
| `index.html` | UI |
| `src/style.css` | スタイル |
| `src/app.js` | 編集・描画・SVG コピー・バリエーション操作 |
| `src/generator.js` | グリッド・線分・生成グラマー・候補評価 |
| `src/geometry.js` | ブーリアン境界・接線円弧フィレット・SVG パス生成 |
| `tests/` | 固定フィクスチャ・SVG パス・角丸・UI スモークテスト |
| `reference/` | 元のロゴ SVG および先行スタディ |
