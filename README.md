> **建议先安装 [GBY-Plugin Shelf 插件快捷栏](https://github.com/22646998/GBY-Plugin-Shelf/releases/latest)**，方便在 Sketch 画布右侧快速打开和切换已安装的插件。本插件也可单独使用。

# GBY-Word Cloud · 可编辑词云

按权重安排字号，每个词都能单独编辑。

**[下载 GBY-Word Cloud v0.1.8（ZIP）](https://github.com/22646998/GBY-Word-Cloud/releases/download/v0.1.8/GBY-Word-Cloud-0.1.8.zip)**　·　适用于 macOS 上的 Sketch

![GBY-Word Cloud v0.1.8 · 可编辑词云面板与示例](preview.png)

**支持二次编辑。** 每个词都是独立文字图层，可以双击改字，也可以单独调整字体、颜色和位置。选中整组后，可回到面板修改词条和权重，再重新排版。

## 安装

1. 下载上方的 ZIP 文件并解压。
2. 双击 `GBY-Word Cloud.sketchplugin`，在 Sketch 中确认安装。
3. 打开 Sketch 的「插件」菜单，选择「GBY-Word Cloud」中的「词云侧栏」。

选择「插件 → GBY-Word Cloud → 关闭面板」可关闭这个插件的面板。双箭头可收起面板，其他插件和设计稿保持打开。

## 版本更新

从 v0.1.8 起，Sketch 会根据[版本信息](appcast.json)检查更新，并在有新版时提示安装。使用早期版本的用户，请先手动安装一次本页的 ZIP。

## 使用

1. 输入词条与权重，或批量粘贴数据。
2. 设置字体、间距和配色，点击「换一版」比较排版效果。
3. 生成后，词条仍是可编辑的文字图层。更新词云会重新排版。

## 从源码构建

插件源码可二次编辑。修改后可自行重新打包。

[main.js](main.js) 负责与 Sketch 通信，[panel.html](panel.html) 是插件界面，[manifest.json](manifest.json) 定义菜单和命令。

下载完整仓库后，在仓库目录下运行以下命令。构建脚本只使用 Python 3 标准库。

```sh
python3 build.py
```

生成的安装包位于 `dist/GBY-Word-Cloud-0.1.8.zip`。

构建时还会生成 dist/appcast.json。发布新版时，先将 ZIP 上传到对应的 GitHub Release，再用构建生成的 JSON 更新仓库根目录的 appcast.json。如果在自己的仓库发布，请同时修改 manifest.json 中的 homepage 和 appcast 地址。
