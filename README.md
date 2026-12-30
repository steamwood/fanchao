# 交钥匙 · Handover the Keys

老房子卖了，明早交钥匙。楼下刚发来一张照片，天花板上多了块水印。姐姐让你回去看看，是不是自家漏的。

一部原创第一人称心理惊悚互动短篇。约十分钟，写实场景、环境声音、手机交互与两个不同的结局。

**[在线试玩](https://steamwood.github.io/handover-the-keys/)**　｜　[下载最新单文件版](https://raw.githubusercontent.com/steamwood/handover-the-keys/gh-pages/index.html)

## 怎么玩

- 建议使用现代浏览器，戴耳机并把音量调到听得清雨声即可。点击「拿上钥匙」，从前言开始。
- 拖动取景，按提示敲门、推门、擦玻璃、拍照；可打开手机留言及相册。
- Esc 暂停或返回，M 切换声音。暂停后退出需确认；同一浏览器可继续最近的存档。
- 轻缓模式会减弱镜头晃动和声音起伏。作品含突然的声响和惊悚画面。
- 支持 WebGL 和 Web Audio。单文件版保存为 `index.html` 后可离线打开，不会调用真实摄像头、麦克风或读取个人文件。

## 工程

目前的在线终幕版由 `gh-pages` 分支发布。主分支保留早期的工程、图像、音效、测试与离线包，便于追溯，**试玩最新版本请用上方链接**。

- `src`：页面、样式、渲染、音频和交互代码。
- `production/plates`、`production/foley`：原始图像和拟音素材。
- `assets`：运行时编码资源。
- `build.py` 和 `pack.py`：早期工程构建与打包脚本，需要 Python 3；重新编码素材时可能需要 FFmpeg。
- 工程与测试记录可能含剧透。
