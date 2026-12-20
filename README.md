# book-map

ChronoAtlas 历史书脉。顶栏在中国、欧洲五国和美国之间切换。每个朝代或时期下面有两层：通代、长跨度的书在上，历史事件和对应的书在下。

书挂在它所写的年份上，出版年单独写在书卡上。样例年代经过核对，例如《了不起的盖茨比》是 1922 年的故事、1925 年出版；《基督山伯爵》不挂 1832 年街垒；《大明王朝1566》里的改稻为桑按剧情处理，不写成嘉靖朝的史实。

## 本地查看

在仓库根目录运行：

```bash
python3 -m http.server
```

用浏览器打开命令打印出来的地址。不要双击 `index.html`，否则浏览器会拦截本地的 JSON 文件。

## 检查数据

```bash
node --test scripts/validate-data.test.js scripts/app.test.js
node scripts/validate-data.js
```

## GitHub Pages

仓库 Settings → Pages，来源选择 `main` 分支的根目录 `/`。
