# Cerune Tarot

78 枚のタロットカードから 1 枚または 3 枚を引き、正位置・逆位置と話題に応じたメッセージを楽しめます。ブラウザ版と Windows 版は、引いたカードの位置に山札の最後のカードを移してから次の 1 枚を引きます。

ブラウザ版は質問に含まれるキーワードとカードの位置から助言を選びます。画面下部に抽選・採点に使う方式が表示されます。通常は Cerune から生成した WebAssembly を使います。読込みに失敗した場合は、失敗した段階と JavaScript への切り替えを表示します。Windows 版の `fortune` は、話題とカードを引いた順番で助言を選びます。

## ブラウザで試す

カードと WebAssembly は同梱しています。Python 3 が使える環境で、このリポジトリのルートから次のコマンドを実行し、[手元のページ](http://127.0.0.1:8787) を開きます。終了は Ctrl+C です。

```sh
cd public
python -c "import http.server; http.server.SimpleHTTPRequestHandler.extensions_map.update({'.mjs':'text/javascript','.wasm':'application/wasm'}); http.server.test(port=8787, bind='127.0.0.1')"
```

Windows で `python` コマンドが見つからない場合は `py` を使います。以降はリポジトリのルートで作業します。

## Cerune で試す

[Cerune v0.12.0 の配布キット](https://github.com/Cerune-Lang/Cerune/releases/tag/v0.12.0) の `cerune` を PATH に追加します。[Cerune.toml](Cerune.toml) には次の 3 件を登録しています。

| 名前 | 用途 | 入口 |
| --- | --- | --- |
| `fortune` | シード、枚数、話題を指定して占う | [fortune.ceru](src/fortune.ceru) |
| `deck` | カード 78 枚と助言 12 件を Web 版の形式で書き出す | [main.ceru](src/main.ceru) |
| `draw` | 抽選、正逆の判定、助言の採点に使う関数 | [tarot.ceru](src/tarot.ceru) |

```sh
cerune project check --manifest Cerune.toml --allow-read .
cerune project run fortune --manifest Cerune.toml --allow-read . -- 1337 3 general
```

最後の 3 個の引数は、乱数の初期値（1〜2147483646）、枚数（`1` または `3`）、話題（`general`、`love`、`work`、`relations`）です。

## データを編集して確かめる

Node.js 22 以降を使います。コマンドはリポジトリのルートで実行します。

| コマンド | 確かめること |
| --- | --- |
| `npm test` | 同梱データの内容と、実際の Wasm で固定の入力から得られる抽選・採点結果 |
| `node scripts/check-draw.mjs` | 4 経路で動かした `fortune` と同じ乱数列をブラウザ版の抽選に渡し、WebAssembly と JavaScript で引いた 1 枚・3 枚のカード ID と正逆を `fortune` の出力と照合 |
| `node scripts/deck.mjs check` | HIR・MIR・SSA・VM で `deck` を動かし、全経路の出力と [cards.txt](public/data/cards.txt) が同じか |
| `node scripts/deck.mjs build` | 4 経路の出力とカードの形式を確認してから `cards.txt` を更新 |

カードの説明を直すときは [cards.ceru](src/cards.ceru) を編集し、`build`、`check`、`npm test` の順で確認します。`deck` の `main` が [export.ceru](src/export.ceru) の関数を呼びます。PowerShell の `scripts/check-cerune.ps1`、`scripts/build-data.ps1` と Bash の `scripts/build-data.sh` でも同じ手順を使えます。

## 抽選関数を変更したら

Web 版では [Cerune の wat_library](https://github.com/Cerune-Lang/Cerune/blob/v0.12.0/experiments/host_calls/library.rs) を使って 3 関数と JavaScript の呼出し口を再生成します。Rust / Cargo、[WABT](https://github.com/WebAssembly/wabt) の `wat2wasm`、Cerune のソースを用意します。

```powershell
git clone --branch v0.12.0 --depth 1 https://github.com/Cerune-Lang/Cerune.git ../cerune-0.12
.\scripts\build-wasm.ps1 -CeruneRepo ../cerune-0.12
npm test
```

Bash の場合はビルドの行を `CERUNE_REPO=../cerune-0.12 bash scripts/build-wasm.sh` に置き換えます。配布用の [出自記録](public/wasm/sources.json) にはリポジトリからの相対パスと実際のソースが入ります。

## Windows アプリをビルドする

Windows x64 で .NET 10 SDK、Visual Studio の .NET デスクトップ開発と MSVC C++ ビルドツール、Windows SDK、Clang を用意します。

```powershell
.\scripts\build-native.ps1
.\desktop\CeruneTarot\native\fortune.exe 1337 3 general
```

その後 [desktop/CeruneTarot.sln](desktop/CeruneTarot.sln) を Visual Studio で開きます。WPF アプリは `fortune.exe` を起動して標準出力から結果を受け取ります。
