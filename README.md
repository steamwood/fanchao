# 返潮 Fanchao

原创心理惊悚互动作品。建议戴耳机、全屏体验，初次游玩前不要阅读验收记录与剧情设计。

## 运行

直接打开根目录的 `index.html`，或解压离线版 ZIP 后打开其中的 `index.html`。游戏无需外部服务、摄像头或麦克风。

云端预览：在仓库根目录运行 `python3 -m http.server 8000 --bind 0.0.0.0`，使用浏览器预览端口 8000；点击首页开始以启用浏览器音频。

## 工程

- `src/`：HTML、CSS、JavaScript、WebGL 场景及交互逻辑。
- `assets/`：发布版 WebP 与 MP3。
- `production/`：原始图像、音效、设计、回归代码与验收材料（含剧透）。
- `build.py`：重新生成单文件离线版；需要 Python 3，若要转码素材还需 FFmpeg。
- `pack.py`：打包离线版。原实现写入仓库上一级目录。
- `SHA256.txt`：原交付版校验清单。

原始交付 HTML 的 SHA-256：c307b3d8e9003793375d84e8cac0f1dbd2c12d00b951bbda25c5203caa1405fb。