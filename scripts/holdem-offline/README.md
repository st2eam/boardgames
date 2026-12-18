# 德州扑克离线包

开发时使用项目的 Node.js、Python 3 标准库和本机 Chrome。玩家解压后只需 Node.js 18 或更新版本，启动说明见 [README.txt](README.txt)。

## 生成与复验

在仓库根目录运行。单元测试只使用临时文件和模拟资源。正式打包需要当前版本的 `out/`。已完成同一版生产构建时可跳过 `npm run build`。

```sh
node --test scripts/holdem-offline/offline.test.mjs
npm run build
release=$(node scripts/holdem-offline/pack.mjs "$HOME/Downloads") &&
  node scripts/holdem-offline/verify.mjs "$release"
```

传给 `pack.mjs` 的目录必须已存在且在仓库外。脚本每次新建独立目录，将其绝对路径写到标准输出。目录中包含 `Texas-Holdem.zip` 及未压缩的同名文件夹。请仅用验证脚本运行自己构建的可信包。

验证器在临时目录解压 ZIP，使用隔离的用户目录启动两次。它逐一检查文件，阻断浏览器对本机服务以外的请求，分别在中文桌面和英文手机尺寸下加入五名 AI、开局、切换主题、跟注并返回大厅。第二次使用新端口和新浏览器上下文，核对上次保存的主题。

## 离线边界

- `pack.mjs` 只收集中英文对局页面、页面依赖和 [主题资源清单](../../src/game-engine/plugins/texas-holdem/ui/themes/assets.json) 中的文件。未改动网站导出目录或编译后的脚本。
- 打包时从清单键名生成浏览器和本机服务共用的主题白名单。保留默认主题 `token`。新增主题 ID 用小写字母开头，可含数字和分隔单词的连字符，最多 31 个字符。
- `adapter.html` 在打包的页面头部启用离线模式，提供 `window.holdemPreferences`，将离桌链接指向对应语言的本机大厅。游戏外壳据此关闭在线邀请、外部模型和站点 Service Worker。
- `server.mjs` 在 `127.0.0.1` 上使用随机端口。静态请求只查询包内资源。偏好接口校验来源和主题名称，仅将当前用户的主题 ID 写入 `~/.game-shelf-holdem/theme`。
