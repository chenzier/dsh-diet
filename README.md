# dsh-diet · 健怡

面向 DeepSeek Harness (`dsh`) 的日常饮食、运动与航海陪伴插件（中文「健怡」，英文「Diet」）。

## 在 `dsh web` 使用

- 在 **健怡** 选择轻度、常规或完整训练，再掷骰推进航程。选择 **今天休息** 会保留连航和位置，每天最多为下一骰增加一点顺风，余额上限为三点。
- 在航行海图切换 14 天或 30 天章节。章节完成时发放金币，超过港口的航程计入下一章。总航程为 120 海里。
- 踩中奇遇格会出现两种奖励。同类奇遇全部出现后才开始下一轮。用金币可在船坞解锁和换乘宠物船。
- 在 **全部日志** 手动补记餐食、活动、训练、休息或体重。日志支持日期筛选、编辑和删除。
- 船长、健身教练、营养厨子和甲板搭子群使用 `dsh` 的默认模型。模型不可用或调用失败时，船员会使用离线回复。选择模型后，发送消息会把近期日志和当前船员对话提供给该模型。

## 安装和启动

需要 `dsh` `0.2.2-rc.5` 和 Node.js 22。首次升级到 V1 时，插件通过 `node:sqlite` 读取旧日志。

```sh
npm ci
npm pack
dsh plugin --profile web add "file:$PWD/dsh-diet-1.0.0.tgz"
dsh web
```

数据保存在 `dsh` 的 `dsh_diet` 存储域。首次读取时，V1 会将旧版的 `$DSH_HOME/storages/dsh-diet/journal.sqlite` 导入空存储域，并保留原文件。

## 开发与测试

```sh
npm run build
npm test
npm pack
```

`esbuild` 将 `src/host` 和 `src/client` 分别打包为 `lib/index.js` 和 `lib/client.js`。打包产物使用 `dsh web` 提供的 React。

`config/settings.json` 定义打卡和章节规则。`config/themes/naval.json` 定义海图、港口、奇遇、图鉴和船名。`config/crew` 定义船员资料、模型提示和离线回复。宿主在加载时验证这些配置。
