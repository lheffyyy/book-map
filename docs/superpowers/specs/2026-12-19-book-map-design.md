# book-map 设计规格

日期：2026-12-19

静态网站，放在仓库根目录，用 GitHub Pages 从 `main` 分支的 `/` 发布。侧栏切换书籍。第一本书是《明朝那些事儿》。页面按皇帝更迭展示生平与大事记，点皇帝名字进入核心人物，点核心人物查看他与该朝大事的关系。

## 页面

左侧侧栏始终显示，标题为阅读概览图，下列出 `data/books.json` 里的书。第一版只有《明朝那些事儿》。点一本书，进入这本书的皇帝主线。

主线是一条从上到下的时间轴，顺序固定在下面的朝代表里。每一朝左边是头像、年号、皇帝姓名、生卒、在位年份和著名人物，右边是人物小结和大事记。点皇帝姓名进入该朝核心人物。著名人物的名字链到该人物页。

点皇帝姓名进入的一页是按官员职级排开的层级图，不先铺生平正文。皇帝在最上，人物按职级分成宗藩后宫、内阁辅臣、部院大臣、内廷军将，框上的色条表示党派。默认不显示介绍。点一个人物，只在图下方展开他的一张卡片，写出主要事迹；有政局影响时，再写「对政局的影响」。再点一次收起。按钮「更多人物」把 `core: false` 的人物加进同一张图。选中和展开状态不写入地址。

点一个人物后，人物名在左，相连的大事在右，中间用横线连接。每条大事显示标题和摘要。下方显示这个人的简介。没有连到任何大事时，仍显示简介，并写明「没有与大事记相连的记录」。

三个地址：

- `#/ming-those-things`：皇帝主线
- `#/ming-those-things/yongle`：永乐的核心人物
- `#/ming-those-things/yongle/zheng-he`：郑和与他所连大事的关系

打开站点根路径且 hash 为空时，进入 `books.json` 里的第一本书。浏览器后退按 hash 的三层返回。

界面使用中文。背景用浅纸色，强调色用暗红。不引入 CSS 框架、图标库或图形库。人物与大事的关系按上一节的左右连线显示。

## 数据

```text
index.html
css/app.css
js/app.js
scripts/validate-data.js
data/books.json
data/books/ming-those-things/book.json
data/books/ming-those-things/reigns/<reign-id>.json
```

`data/books.json`：

```json
{
  "books": [
    {
      "id": "ming-those-things",
      "title": "明朝那些事儿",
      "bookFile": "data/books/ming-those-things/book.json"
    }
  ]
}
```

`book.json` 含 `id`、`title`，以及按时间排列的 `reigns` id 数组。id 必须与下表和文件名一致。

每一朝一个文件 `reigns/<id>.json`：

```json
{
  "id": "yongle",
  "eraName": "永乐",
  "emperor": "朱棣",
  "years": "1402–1424",
  "lifespan": "1360–1424",
  "portrait": "images/emperors/yongle.jpg",
  "biography": "两到四句生平。",
  "events": [
    { "id": "jingnan", "title": "靖难", "summary": "一两句。" }
  ],
  "people": [
    {
      "id": "zheng-he",
      "name": "郑和",
      "core": true,
      "summary": "两到四句简介。",
      "eventIds": ["jingnan"]
    }
  ]
}
```

`events` 就是这一朝卡片上的大事记，全部显示，不再分成核心和更多。`people[].core` 决定人物先显示还是收在「更多人物」里。每个人物都有 `eventIds` 数组，数组里的 id 只能引用同一文件里的 `events[].id`。核心人物的数组至少有一项。非核心人物的数组可以为空。

第一版包含下表全部卡片。正统与天顺是朱祁镇的两段在位，分成两张卡片。不收录南明。

| id | 年号 | 皇帝 | 年份 |
| --- | --- | --- | --- |
| hongwu | 洪武 | 朱元璋 | 1368–1398 |
| jianwen | 建文 | 朱允炆 | 1398–1402 |
| yongle | 永乐 | 朱棣 | 1402–1424 |
| hongxi | 洪熙 | 朱高炽 | 1424–1425 |
| xuande | 宣德 | 朱瞻基 | 1425–1435 |
| zhengtong | 正统 | 朱祁镇 | 1435–1449 |
| jingtai | 景泰 | 朱祁钰 | 1449–1457 |
| tianshun | 天顺 | 朱祁镇 | 1457–1464 |
| chenghua | 成化 | 朱见深 | 1464–1487 |
| hongzhi | 弘治 | 朱祐樘 | 1487–1505 |
| zhengde | 正德 | 朱厚照 | 1505–1521 |
| jiajing | 嘉靖 | 朱厚熜 | 1521–1567 |
| longqing | 隆庆 | 朱载垕 | 1567–1572 |
| wanli | 万历 | 朱翊钧 | 1572–1620 |
| taichang | 泰昌 | 朱常洛 | 1620 |
| tianqi | 天启 | 朱由校 | 1620–1627 |
| chongzhen | 崇祯 | 朱由检 | 1627–1644 |

每朝至少一条大事、一位核心人物。更多人物只收这一朝里值得单独打开的人。每位核心人物的 `eventIds` 至少连到一件该朝大事。

生平、大事摘要和人物简介都用自己的话压缩《明朝那些事儿》中的叙述。每段两到四句，大事摘要一两句。不整段抄录原文，不粘贴长引文。

## 读不到数据时

页面仍要打开。

- `books.json` 请求失败：主区写「书目读取失败」。
- 某本书的 `bookFile` 或朝代文件请求失败：侧栏保留书名，主区写「这部书还没有可读内容」。
- hash 里的朝代 id 不在 `book.json` 中：回到这本书的主线，并写明找不到这一朝。
- hash 里的人物 id 不在该朝文件中：回到该朝核心人物，并写明找不到这个人。
- `eventIds` 指向不存在的事件：跳过这条关系，其余关系和简介照常显示。
- 一朝没有核心人物：生平和大事记照常显示，人物区写「这一朝还没有核心人物」。

## 检查

`node scripts/validate-data.js` 读取 `data/books.json` 和全部朝代文件。任一条件失败则进程退出码为 1，并打印失败原因：

- 每本书的 `bookFile` 存在，且 `id` 与 `books.json` 一致
- `reigns` 里的每个 id 都有对应文件，文件内 `id` 与文件名一致
- 明朝这本书的 `reigns` 顺序与上表完全一致
- 每朝都有非空的 `eraName`、`emperor`、`years`、`lifespan`、`biography`、`portrait`，且 `portrait` 指向的文件存在
- 每朝至少一条 `events`，事件有非空 `id`、`title`、`summary`，id 在该朝内不重复
- 每朝至少一位 `core: true` 的人物
- 人物有非空 `id`、`name`、`summary`，id 在该朝内不重复
- 每个人物都有 `eventIds` 数组
- 核心人物的 `eventIds` 至少有一项，且每一项都能在该朝 `events` 里找到
- 非核心人物的 `eventIds` 每一项也能在该朝 `events` 里找到

用本地静态服务器打开站点，确认：空 hash 进入《明朝那些事儿》；主线能看到洪武到崇祯，每张卡片都有生平和大事摘要；点朱棣进入核心人物；展开「更多人物」后地址不变；点一位核心人物能看到左右相连的大事和简介；后退依次回到人物页和主线。

## 发布

站点文件放在仓库根目录。GitHub Pages 的来源是 `main` 分支的 `/`。本地查看时在仓库根目录运行 `python3 -m http.server`，再用浏览器打开它打印的地址。直接双击 `index.html` 时，浏览器会拦截本地 JSON 请求，所以 README 不把双击打开写成查看方式。README 同时写明到仓库 Settings → Pages 选择 `main` 分支的 `/`。实现阶段不主动 push。

`.superpowers/` 写入 `.gitignore`，不进入版本库。
