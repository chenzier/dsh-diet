# dsh-diet（健怡）产品与技术路线图

> 文档状态：已对齐（基于 v0.5.0 现状规划）  
> 目标宿主：DeepSeek Harness (`dsh`)

---

## 1. 产品定位与核心原则

1. **主战场聚焦**：**v1、v2 专注桌面 `dsh web` 内的健怡独立工作台**，用户在健怡界面内完成全部游玩、记录与搭子互动，不再依赖手动拼草稿跳去 `dsh` 主聊天深聊；手机端自适应与 `dsh` 外部 IM 渠道交互放到 **v3 / v4**。
2. **先让游戏好玩，且保持极简无压力**：坚持温和、无羞辱、无热量焦虑的陪伴调性，不把玩法数值做复杂。
3. **全面复用 `dsh` 原生底座**：LLM、会话记录、图片附件、定时任务与结构化持久化尽量对齐 `dsh` 原生服务，减少重复造轮子与独立配置负担。
4. **内容与代码解耦**：短期专注把「航海篇」打磨扎实，同时通过模块化 JSON 配置文件抽离规则、世界观、奇遇与船员人设，方便未来低成本扩展其他主题（例如仙侠篇）。

---

## 2. 核心玩法与内容设计

### 2.1 核心循环（极简纯粹）
- **运动 → 掷骰子前进**：右侧打卡台仅保留「轻度 / 常规 / 完整」三档运动掷骰与「今天休息」。
- **休息零损失**：选择休息不会断连、不会倒退或扣分，而是提供正向安抚与蓄力反馈。
- **餐食移出走格子玩法**：餐食不再参与掷骰与金币结算，回归「航海日志素材 & 厨子日常关怀」。用户习惯以**拍照上传**记录餐食，系统结合近期记录识别饮食趋势（如“连续吃菜叶子”“最近有点大鱼大肉”），由营养厨子和船长在群聊/航海日志中温和提醒。

### 2.2 目标节奏
- **1 个长期大目标**：如 120 海里抵达新大陆，承载长期成长、总里程、船只与航海图鉴收集。
- **14 天 / 30 天阶段小目标**：将大航程拆分为清晰的阶段海域章节，每两周或每月提供明确的港口抵达目标、阶段纪念与专属复盘。

### 2.3 有血有肉的船员
- **甲板搭子群 + 船长 / 健身教练 / 营养厨子**：每位船员拥有独立鲜明的性格、背景与口头禅。
- 接入 `dsh` 原生 LLM 时展现自然对话与群聊互动；未配置模型或离线时，平滑降级到各自角色 JSON 中的精写台词库。

---

## 3. 模块化 JSON 配置规划

将目前散落在 `voyage.js`、`client.js` 与 `cordis.patch.yml` 中的规则和文案拆分为职责清晰的配置文件，便于迭代文案与未来扩展新主题：

```text
config/
├── settings.json        # 全局规则：运动三档骰子/金币参数、14/30 天小目标与大目标配置、默认提醒项
├── themes/
│   └── naval.json       # 航海篇世界观：章节海域地图、升级版奇遇事件池、航海图鉴、船只映射
└── crew/
    ├── captain.json     # 船长：人设 Prompt、性格特质、口头禅与离线保底台词
    ├── coach.json       # 健身教练：人设 Prompt、性格特质、口头禅与离线保底台词
    └── chef.json        # 营养厨子：人设 Prompt、饮食关怀语境、口头禅与离线保底台词
```

> 注：`assets/catalog.json` 中已预留 `legacy-naval` 与 `legacy-cultivation`（如 `cloudblade_skiff`、`yinglong_ark`）两类船只资产，未来新增主题包时可直接复用。

---

## 4. 技术架构路线（对齐 `dsh` 原生能力）

### 4.1 现状与目标对比

| 模块 | v0.5.0 现状 | 目标架构 |
| :--- | :--- | :--- |
| **前端工程化** | 单文件 1052 行 `client.js`，手写 `React.createElement` + 内联 CSS | 轻量 **`esbuild` + JSX（纯 JS）**（参考 `qiaomu-rss-dsh`），拆分为组件与独立 CSS，约 60 行 `build.mjs` 打包产出 `lib/client.js` 与 `lib/index.js`，外部化复用 `dsh` 壳子自带的 `react` / `react/jsx-runtime` |
| **聊天与 LLM** | 通过独立环境变量 `DSH_DIET_LLM_API_KEY` 手动 `fetch`，另配按钮跳 `dsh` 深聊 | 对齐 `dsh` 原生 **Session + `ctx.llm` / Agent**，自动复用用户在 `dsh` 已配好的模型、流式输出、失败重试（`llm-retry`）与长上下文压缩 |
| **游戏状态与日志** | 独立 `node:sqlite` + 手写建表与迁移（`journal.js`） | 迁移至 `dsh` 原生 **`ctx.storageDomain`** 托管航程状态、阶段目标、图鉴/船只与结构化运动/餐食日志，不再自行维护 SQLite（保留从旧 `journal.sqlite` 的一次性平滑迁移） |
| **图片附件** | 暂不支持 | 直接复用 `dsh` 原生 **`ctx.attachments`**（自动去 EXIF、转码缩放、SHA-256 去重存于 `$DSH_HOME/attachments/v1/objects/`，并与 `ctx.llm` 多模态请求管道直连） |
| **定时任务** | 暂不支持 | 接入 `dsh` 原生 **`ctx.schedule`**（支持带时区 `daily` / `weekly` / `cron` 持久化，重启不丢，到期自动向目标船员 Session 投递任务） |

### 4.2 目标源码结构预览

```text
src/
├── host/
│   ├── index.js         # Cordis 插件入口（注入 webServer, storageDomain, llm, attachments, schedule 等）
│   ├── store.js         # 基于 ctx.storageDomain 的状态与日志读写（含 v0.5.0 SQLite 兼容迁移）
│   ├── voyage.js        # 读取 JSON 配置的纯规则引擎（掷骰、章节小目标、奇遇结算、船坞）
│   ├── crew.js          # 对接 dsh 原生 Session / ctx.llm 的船员对话与降级逻辑
│   └── scheduler.js     # v2：基于 ctx.schedule 的晚间小结、阶段海图报与自定义提醒管理
└── client/
    ├── index.jsx        # 侧栏与主工作台插槽注册
    ├── App.jsx          # 三栏工作台主容器
    ├── components/      # SeaChart / CheckinPanel / CrewChat / EncounterCard / Dock / Atlas / Logbook / SettingsModal
    └── styles.css       # 独立样式文件（保留暖纸与墨蓝双主题）
scripts/
└── build.mjs            # esbuild 打包脚本，输出 lib/index.js 与 lib/client.js（包装 window.__ModuleLoader__）
```

---

## 5. 分阶段里程碑规划

### v1（下一版本）：`dsh` 原生底座 + 航海玩法焕新（Web 版）
- [ ] **前端工程化重构**：引入 `esbuild` + JSX 与 `build.mjs`，拆解单文件 `client.js` 为清晰组件与独立 CSS，保持 `npm run build` / `npm test` / `npm pack` 简洁流畅。
- [ ] **模块化 JSON 配置落地**：拆分 `settings.json`、`naval.json`、`captain.json`、`coach.json`、`chef.json`；全面升级航海文案、扩充奇遇事件池、补齐船员鲜明性格。
- [ ] **核心玩法精简与目标体系**：
  - 右侧打卡台改为纯「运动三档掷骰 + 零损失休息」，将餐食移出掷骰玩法；
  - 落地「120 天大目标 + 14/30 天海域阶段小目标」与阶段通关反馈。
- [ ] **对接 `dsh` 原生底座**：
  - 聊天与 LLM 对齐 `dsh` 原生 Session / `ctx.llm`，去除强依赖独立 API Key 与跳出深聊的割裂感；
  - 游戏状态与日志切换至 `ctx.storageDomain`，移除自建 SQLite 依赖并支持 v0.5.0 老数据一次性导入。

### v2：拍照美食手账 + 活起来的定时陪伴（Web 版）
- [ ] **餐食拍照上传与识图**：聊天框支持选图/粘贴上传餐食照片，经 `ctx.attachments` 持久保存并接入视觉模型识餐；当用户默认模型不支持看图时平滑降级为存图并提示补一句菜名（同时支持在设置中单独指定视觉模型）。
- [ ] **餐食趋势观察**：基于近期餐食日志自动识别“连续吃菜叶子”“近期大鱼大肉”等趋势，融入航海日志素材与厨子/船长的温和关怀。
- [ ] **定时任务与自定义提醒**：基于 `ctx.schedule` 实现：
  - 晚间航海小结（汇总当日吃练与饮食冷暖，未记录绝不催促）；
  - 7 / 14 / 30 天阶段海图复盘报；
  - 设置面板内的自定义提醒开关与时间（如定时运动/拍晚饭提醒）。
- [ ] **群聊互动深化**：打卡、踩奇遇或抵达阶段港口时，支持多位船员在甲板群内按人设互相接话与小剧场互动。

### v3 / v4：跨端触达与多主题扩展
- [ ] **移动端 Web 自适应**：健怡页面支持手机浏览器流畅浏览、传图与打卡。
- [ ] **复用 `dsh` 外部 IM 渠道**：将打卡、识餐、查海图封装为 `dsh` 原生 Tool，支持通过 `dsh` 已接入的飞书 / 微信 / Telegram 等渠道在手机上随手发图记餐、报运动掷骰与接收定时提醒。
- [ ] **多主题包扩展**：基于既有的模块化 JSON 体系，扩展第二套主题包（如仙侠篇）。

---

## 6. v1 启动前待核实的技术细项

1. **健怡专属 Session 在 `dsh` 主侧栏的隔离策略**：核实 `dsh` 原生 `Session` 是否支持对主侧栏隐藏/过滤或分组，避免健怡的 4 个船员会话干扰用户的常规对话列表。
2. **`dsh` 插件侧注入契约校验**：在目标 `dsh` 版本（`^0.2.2-rc.5`）中核实 `ctx.storageDomain`、`ctx.llm`、`ctx.attachments`、`ctx.schedule` 的精确 `inject` 名称与本地单测 Mock 方式。
3. **v0.5.0 数据平滑迁移**：在首次启动 v1 时检测旧版 `$DSH_HOME/storages/dsh-diet/journal.sqlite`，将已有航程、金币、图鉴、船只与日志无损迁入 `ctx.storageDomain`。
