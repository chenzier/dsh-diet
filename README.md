# dsh-diet · 健怡

面向 DeepSeek Harness (`dsh`) 的日常饮食、运动与航海陪伴插件（中文「健怡」，英文「Diet」）。

## 核心能力

- **三栏无框工作台**：左侧联系人与空间导航，中间微信式搭子对话流，右侧常驻水彩等深线海图与 3 秒掷骰打卡台，支持「暖纸」与「墨蓝」双主题切换。
- **奇遇海图与轻抉择**：每次打卡掷骰推进航程，踩中漂流瓶、浅滩岛、洋流、灯塔、浮市、阵雨或大港时触发二选一奇遇，可获得额外航程、金币、幸运骰加成或 12 件航海图鉴。
- **搭子消息与真实模型衔接**：包含甲板搭子群、船长、健身教练、营养厨子四个会话。离线可使用本地回应；配置 `DSH_DIET_LLM_API_KEY` / `DEEPSEEK_API_KEY` / `OPENAI_API_KEY` 时支持页面内实时 AI 回复，也可一键带入 `dsh` 对应角色预设深聊。
- **宠物船坞与全部日志**：支持 5 艘动态宠物船解锁换乘，以及按日期筛选、添加、编辑、删除与勾选回顾。

## 安装和启动

需要 `dsh` `0.2.2-rc.5` 与支持 `node:sqlite` 的 Node.js（已验证 `22.22.3`）。

```sh
npm pack
dsh plugin --profile web add "file:$PWD/dsh-diet-0.5.0.tgz"
dsh web
```

数据保存在 `$DSH_HOME/storages/dsh-diet/journal.sqlite`（`DSH_HOME` 默认为 `~/.dsh`）。

## 开发与测试

```sh
npm test
npm pack
```
