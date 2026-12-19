# book-map

按书籍整理人物、生平和大事。侧栏切换书，主线按皇帝更迭展开。点皇帝的名字进入这一朝的核心人物，点人物查看他和大事的关系。

第一本书是《明朝那些事儿》。生平、大事和简介是根据书中叙述写成的短摘要，不是原文摘录。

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
