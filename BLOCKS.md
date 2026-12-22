# ブロックの種類と書き方

`site.json` の `"blocks"` の中に、上から順にブロックを並べます。並べ替えは、ブロックの順番を入れ替えるだけです。

共通の項目（hero と notice 以外で使えます）：

- `"id"`：ページ内リンク用の名前（半角英数字・`-`・`_`）。省略すると自動の番号になります
- `"nav"`：上のメニューに出す名前。書いたブロックだけがメニューに出ます
- `"title"`：ブロックの見出し

## hero（トップの大きな見出し）

```json
{
  "type": "hero",
  "name": "店名",
  "kana": "ローマ字などの小さな表記",
  "catch": "キャッチコピー",
  "emoji": "🐟",
  "image": "https://（背景写真のURL）",
  "button": { "label": "💬 チャットで予約・相談する", "action": "chat" }
}
```

- `image` を入れると背景が写真になり、`emoji` は表示されません
- `button.action` は、`"chat"`（チャットを開く）か、`https://…`・`tel:0000000000`・`#info` などのリンク先

## notice（お知らせの帯）

```json
{ "type": "notice", "text": "年末年始は12/30〜1/3までお休みします。" }
```

## text（文章）

```json
{ "type": "text", "id": "about", "nav": "店について", "title": "店について", "body": "1段落目。\n\n空行で段落が分かれます。" }
```

## image（写真1枚）

```json
{ "type": "image", "src": "https://…", "alt": "店の外観", "caption": "写真の説明（省略可）" }
```

`alt` は、写真の内容を短く書きます（検索・読み上げのために必要です）。

## gallery（写真を並べる）

```json
{
  "type": "gallery",
  "title": "店内の様子",
  "images": [
    { "src": "https://…", "alt": "カウンター席" },
    { "src": "assets/table.jpg", "alt": "テーブル席" }
  ]
}
```

## menu（お品書き）

```json
{
  "type": "menu",
  "nav": "お品書き",
  "title": "お品書き",
  "groups": [
    { "cat": "たい焼き", "items": [ { "name": "あんこ", "price": "200円", "desc": "説明（省略可）" } ] }
  ]
}
```

## info（店舗情報の表）

```json
{ "type": "info", "nav": "店舗情報", "title": "店舗情報", "rows": [ ["営業時間", "10:00〜19:00"], ["定休日", "水曜日"] ] }
```

## button（ボタン1つ）

```json
{ "type": "button", "label": "電話する", "action": "tel:0000000000" }
```

## 画像の置き方

- 外部の画像：`https://` から始まるURLをそのまま書きます
- このリポジトリの画像：`assets/` フォルダに入れて、`"assets/ファイル名.jpg"` と書きます（半角英数字のファイル名にしてください）
