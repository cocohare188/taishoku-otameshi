# 退職の翌年、いくら払う？【お試し版】

3つの質問で、退職した翌年に払う住民税と国民年金の目安を出す無料のお試し版です。
入力は保存・送信しません。計算は `data/rules.js` と `js/engine.js`（完全版と同じもの）を使います。

公開URL: https://cocohare188.github.io/taishoku-otameshi/

テスト: `node --test tests/demo.test.js`

## game/

退職シミュレーター（ゲーム）。公開URL: https://cocohare188.github.io/taishoku-otameshi/game/
元ファイルはClaudeプロジェクト「退職ゲーム」で管理（単一HTML＋male.webp・female.webp）。お試し版本体とは別ページで、Googleフォントを読み込む。

`js/handoff.js` は、退職ゲームで登録した内容（退職日・年齢・月給）をURLの `#` 以降から受け取ります。`#` 以降はサーバーに送られず、読んだらすぐURLから消します。
