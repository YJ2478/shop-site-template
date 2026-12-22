# shop-site-template（店舗ホームページの土台）

ブロック式のホームページです。ページの中身は `site.json` に書き、そこから完成したHTML（`index.html`）を自動で作ります。
お店ごとにこのリポジトリをコピーして使います。サンプルは「たいやき 福丸」（架空の店舗）です。

## ファイルの役割

| ファイル | 役割 |
|---|---|
| `site.json` | **ページの中身**（店名・色・ブロックの並び）。編集するのは基本的にここだけ |
| `index.html` | 完成したページ。`site.json` から自動で作られる（直接は編集しない） |
| `render.js` | ブロックをHTMLにする部品（ビルドと、将来の管理画面プレビューで共通） |
| `build.js` | `site.json` → `index.html` を作るプログラム |
| `style.css` | 見た目 |
| `.github/workflows/build.yml` | `site.json` を保存すると、自動で `index.html` を作り直す設定 |
| `BLOCKS.md` | ブロックの種類と書き方の一覧 |

## GitHubに置く手順（初回）

1. GitHubで **「New repository」** を押し、名前を `shop-site-template` にして **「Create repository」**
2. 作ったリポジトリの **「uploading an existing file」** を押す
3. このフォルダの中身を、すべてドラッグ＆ドロップする（`.github` フォルダと `.nojekyll` も忘れずに）
   - `.github` フォルダがドラッグで入らないときは、**「Add file」→「Create new file」** で、ファイル名の欄に `.github/workflows/build.yml` と入力して、中身を貼り付けます。
4. **「Commit changes」** を押す
5. **Settings → Pages** を開き、**Source** を **「Deploy from a branch」**、**Branch** を **「main」「/(root)」** にして **「Save」**
6. 数分後、`https://（ユーザー名）.github.io/shop-site-template/` で表示される

## 中身を変える手順

1. GitHubで `site.json` を開き、右上の **鉛筆アイコン（Edit this file）** を押す
2. 文字を書き換えて **「Commit changes」** を押す
3. 1〜2分で `index.html` が自動で作り直される（**Actions** タブで進み具合を見られる）

書き間違い（カンマ、引用符、かっこ）があると、Actionsが赤い×になり、`index.html` は前のままです。**Actions** タブで赤い実行を開くと、「何番目のブロックの何が問題か」が日本語で出ます。

## パソコンで試す場合

Node.js（20以上）が入っていれば、このフォルダで次を実行すると `index.html` ができます。

```
node build.js
```

## 本番のお店で使うときの設定（`site.json`）

- `meta.noindex` を `false` にする（サンプルは検索に載せない設定になっています）
- `meta.siteUrl` に、公開するサイトのURL（`https://` から）を入れる。入れると、`sitemap.xml` も作られます
- `seo` に、実際の店名・電話・住所・営業時間を入れる（検索結果の表示と、Googleに店の情報を伝える助けになります）
- 写真は、お店が権利を持つものだけを使う（サンプルの写真は素材です）
- `chat.url` を、そのお店のチャットのURLにする（空にすると、チャットのボタンは出ません）

## 安全のために

- 文章は、すべて無害な文字として出力されます。HTMLやスクリプトを書いても動きません。
- 画像・リンクのURLは、`https://` で始まるもの、`assets/` の中のファイル、（リンクのみ）`tel:`・`mailto:`・ページ内リンクだけが使えます。
