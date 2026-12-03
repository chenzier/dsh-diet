window.__ModuleLoader__.load({
  id: 'dsh-diet',
  factory(require) {
    const { createElement: h, useEffect, useRef, useState } = require('react');
    const panelId = 'dsh-diet';

    const messages = {
      zh: {
        brand: '健怡',
        contactsSec: '搭子联系人', spaceSec: '航行空间',
        deck: '甲板搭子群', captain: '船长', coach: '健身教练', chef: '营养厨子',
        deckCode: '群', captainCode: '船', coachCode: '练', chefCode: '厨',
        deckRole: '船长 · 健身教练 · 营养厨子', captainRole: '航程陪伴与奇遇日志',
        coachRole: '训练节奏与恢复建议', chefRole: '日常餐食与温和回顾',
        atlasNav: '航海图鉴', dockNav: '宠物船坞', logNav: '全部日志',
        captainQuick: '前面海图有什么奇遇？', coachQuick: '今天有点累，适合怎么动？', chefQuick: '晚上吃点什么比较舒服？',
        search: '搜索联系人…', noContacts: '没有匹配的联系人', noMessages: '还没有消息，和船上伙伴打声招呼吧。',
        message: '发消息…（Enter 发送）', send: '发送', unread: '未读', deepChat: '带入 dsh 深聊',
        aiLive: 'AI 实时在线', localMode: '本地搭子',
        harbor: '启航港', openSea: '第一片远海', midHarbor: '中途港湾', tradeWinds: '信风尽头', newLand: '新大陆',
        map: '航行海图', progress: '海里', nextPort: '距下一大港', reached: '已抵新大陆', coins: '金币', streak: '连航',
        luckyBuff: '幸运骰',
        checkin: '3 秒打卡 · 掷骰前行', roll: '记下并掷骰', rolling: '掷骰中…', rolled: '掷出', steps: '前行',
        training_light: '轻度', training_normal: '常规', training_full: '完整', meal: '餐食',
        todayDetails: '随手写一句（留空也可直接掷骰）', restToday: '今天休息', rested: '今日已抛锚休整，保留全部航程。',
        recentVoyage: '最近航迹',
        atlasTitle: '航海图鉴', atlasSub: '踩中海图奇遇格与大港时收集',
        dockTitle: '宠物船坞', dockSub: '用航行金币解锁并切换 5 艘动态宠物船',
        collected: '已收录', locked: '未发现',
        buy: '解锁', equip: '换乘', equipped: '航行中', balance: '金币余额',
        starter_sloop: '温柔小帆船', dragon_prow: '龙头战船', ghost_lantern: '幽灵灯船', cloudblade_skiff: '云剑小舟', yinglong_ark: '应龙灵舟',
        common: '普通', uncommon: '罕见', rare: '稀有', epic: '史诗',
        draftRole: '请用这个角色的口吻', draftVoyage: '目前航程', draftRecords: '日志摘录', draftConversation: '最近搭子对话',
        localeCode: 'zh',
        title: '健怡',
        entryForm: '补记 / 添加记录', editEntry: '编辑记录', date: '日期', kind: '记录类型',
        placeholder: '散步 15 分钟 / 番茄炒蛋米饭…', save: '保存', cancel: '取消',
        description: '内容', note: '备注（可选）', level: '完成程度', weightKg: '体重（kg）',
        journal: '全部航行日志', from: '开始日期', to: '结束日期', filter: '筛选',
        activity: '活动', training: '训练', rest: '休息', weight: '体重',
        light: '轻度', normal: '常规', full: '完整', empty: '这段时间还没有记录。',
        loading: '正在读取海图与日志…', update: '编辑', remove: '删除',
        confirmDelete: '删除这条记录？', saved: '记录已保存。', removed: '记录已删除。',
        retry: '重试', unavailable: '暂时无法打开健怡日志。',
        invalid: '无法保存或查询，请检查输入内容。',
        review: '勾选记录带入 dsh 回顾',
        privacy: '仅把勾选的记录整理为自然语言草稿，由你确认后发送。',
        prompt: '请根据下面这些我选择的记录，给一段简短、温和的回顾。没有记录的内容请留白。',
      },
      en: {
        brand: 'Diet',
        contactsSec: 'Crew', spaceSec: 'Voyage',
        deck: 'Deck Group', captain: 'Captain', coach: 'Fitness Coach', chef: 'Galley Chef',
        deckCode: 'All', captainCode: 'Cap', coachCode: 'Fit', chefCode: 'Chf',
        deckRole: 'Captain · Coach · Chef', captainRole: 'Voyage & encounters',
        coachRole: 'Training pace & recovery', chefRole: 'Meals & gentle food chat',
        atlasNav: 'Sea Atlas', dockNav: 'Vessel Dock', logNav: 'Logbook',
        captainQuick: 'What encounters lie ahead?', coachQuick: 'Feeling tired, any light ideas?', chefQuick: 'Easy dinner ideas?',
        search: 'Search contacts…', noContacts: 'No matching contacts', noMessages: 'No messages yet. Say hello to the crew.',
        message: 'Message… (Enter to send)', send: 'Send', unread: 'Unread', deepChat: 'Open in dsh Chat',
        aiLive: 'AI Live', localMode: 'Local Crew',
        harbor: 'Departure Harbor', openSea: 'Open Sea', midHarbor: 'Midway Haven', tradeWinds: 'Trade Winds End', newLand: 'New Land',
        map: 'Voyage Chart', progress: 'NM', nextPort: 'Next Port', reached: 'New Land Reached', coins: 'Coins', streak: 'Streak',
        luckyBuff: 'Lucky Die',
        checkin: '3-Second Check-in & Roll', roll: 'Log & Roll', rolling: 'Rolling…', rolled: 'Rolled', steps: 'Moved',
        training_light: 'Light', training_normal: 'Regular', training_full: 'Full', meal: 'Meal',
        todayDetails: 'Jot a line (optional)', restToday: 'Rest Day', rested: 'Anchored for rest today. Progress kept.',
        recentVoyage: 'Recent Log',
        atlasTitle: 'Sea Atlas', atlasSub: 'Collect relics from encounter tiles and ports',
        dockTitle: 'Vessel Dock', dockSub: 'Unlock and sail 5 animated vessels',
        collected: 'Collected', locked: 'Undiscovered',
        buy: 'Unlock', equip: 'Equip', equipped: 'Active', balance: 'Coins',
        starter_sloop: 'Gentle Sloop', dragon_prow: 'Dragon Prow', ghost_lantern: 'Ghost Lantern', cloudblade_skiff: 'Cloudblade Skiff', yinglong_ark: 'Yinglong Ark',
        common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic',
        draftRole: 'Please reply in this voice', draftVoyage: 'Current voyage', draftRecords: 'Log excerpts', draftConversation: 'Recent crew chat',
        localeCode: 'en',
        title: 'Diet',
        entryForm: 'Add Entry', editEntry: 'Edit Entry', date: 'Date', kind: 'Type',
        placeholder: '15 min walk / tomato eggs and rice…', save: 'Save', cancel: 'Cancel',
        description: 'Details', note: 'Note (optional)', level: 'Intensity', weightKg: 'Weight (kg)',
        journal: 'Voyage Logbook', from: 'From', to: 'To', filter: 'Filter',
        activity: 'Activity', training: 'Training', rest: 'Rest', weight: 'Weight',
        light: 'Light', normal: 'Normal', full: 'Full', empty: 'No entries in this date range.',
        loading: 'Loading chart and logbook…', update: 'Edit', remove: 'Delete',
        confirmDelete: 'Delete this entry?', saved: 'Entry saved.', removed: 'Entry deleted.',
        retry: 'Retry', unavailable: 'Could not open the diet journal.',
        invalid: 'Could not save or query. Please check your input.',
        review: 'Review selected in dsh Chat',
        privacy: 'Only selected entries go into a readable draft for you to review.',
        prompt: 'Please give a short, gentle review of these entries I selected. Leave gaps as unknown.',
      },
    };

    const quickPresets = {
      zh: {
        training_light: ['散步 15 分钟', '肩颈拉伸', '站立活动'],
        training_normal: ['慢跑 3 公里', '核心 20 分钟', '室内有氧'],
        training_full: ['力量 50 分钟', '5 公里长跑', '全身循环'],
        meal: ['番茄炒蛋米饭', '鸡胸肉沙拉', '清淡热汤面'],
      },
      en: {
        training_light: ['15 min walk', '10 min stretch', 'Light mobility'],
        training_normal: ['3km jog', '20 min core', '30 min cardio'],
        training_full: ['50 min strength', '5km run', 'Full workout'],
        meal: ['Eggs & rice', 'Chicken salad', 'Warm noodle soup'],
      },
    };

    const tileLabels = {
      zh: { bottle: '漂流瓶', island: '浅滩岛', current: '洋流', lighthouse: '灯塔', market: '浮市', storm: '阵雨' },
      en: { bottle: 'Bottle', island: 'Cove', current: 'Current', lighthouse: 'Beacon', market: 'Market', storm: 'Squall' },
    };

    const css = `
      .bm-ws {
        --bm-bg: #faf9f6;
        --bm-rail: #f3f1ec;
        --bm-surface: #ffffff;
        --bm-subtle: #f5f3ee;
        --bm-line: #e6e2d8;
        --bm-line-strong: #d4cec2;
        --bm-ink: #1c1b18;
        --bm-ink-2: #57534a;
        --bm-ink-3: #8c867a;
        --bm-accent: #1d4e42;
        --bm-accent-hover: #153c32;
        --bm-accent-soft: #e7f0ed;
        --bm-gold: #a87b2d;
        --bm-gold-soft: #f6efe0;
        --bm-alert: #b8583c;
        display: grid;
        grid-template-columns: 236px minmax(0, 1fr) 316px;
        width: 100%; height: 100%; overflow: hidden;
        background: var(--bm-bg); color: var(--bm-ink);
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Inter", sans-serif;
        -webkit-font-smoothing: antialiased;
        font-feature-settings: "tnum" 1;
      }
      .bm-ws[data-tone="ink"] {
        --bm-bg: #11161b;
        --bm-rail: #0d1217;
        --bm-surface: #161d24;
        --bm-subtle: #1a232c;
        --bm-line: #232d37;
        --bm-line-strong: #313f4d;
        --bm-ink: #edeae2;
        --bm-ink-2: #a4adb6;
        --bm-ink-3: #6c7783;
        --bm-accent: #3d9a82;
        --bm-accent-hover: #4db398;
        --bm-accent-soft: rgba(61, 154, 130, 0.14);
        --bm-gold: #d4a955;
        --bm-gold-soft: rgba(212, 169, 85, 0.12);
        --bm-alert: #d96b52;
      }
      .bm-ws * { box-sizing: border-box; }
      .bm-ws button, .bm-ws input, .bm-ws select, .bm-ws textarea { font: inherit; color: inherit; }

      /* Left Rail (WeChat / Linear seamless edge-to-edge) */
      .bm-left {
        background: var(--bm-rail); border-right: 1px solid var(--bm-line);
        display: flex; flex-direction: column; height: 100%; overflow: hidden;
      }
      .bm-left-head {
        padding: 15px 14px 12px; display: flex; align-items: center; justify-content: space-between;
        border-bottom: 1px solid var(--bm-line);
      }
      .bm-brand { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; letter-spacing: -0.01em; }
      .bm-brand-mark {
        width: 22px; height: 22px; border-radius: 6px; background: var(--bm-accent); color: #fff;
        display: inline-flex; align-items: center; justify-content: center;
      }
      .bm-icon-btn {
        border: 1px solid var(--bm-line); background: transparent; color: var(--bm-ink-2);
        width: 28px; height: 28px; border-radius: 7px; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center; transition: all .14s;
      }
      .bm-icon-btn:hover { background: var(--bm-subtle); color: var(--bm-ink); border-color: var(--bm-line-strong); }

      .bm-search { padding: 10px 10px 4px; }
      .bm-search input {
        width: 100%; border: 1px solid var(--bm-line); background: var(--bm-surface); color: var(--bm-ink);
        border-radius: 8px; padding: 6px 10px; font-size: 12.5px; outline: none;
      }
      .bm-search input:focus { border-color: var(--bm-accent); }

      .bm-rail-scroll { flex: 1; overflow-y: auto; padding: 4px 8px 12px; display: flex; flex-direction: column; gap: 2px; }
      .bm-sec-lbl {
        font-size: 11px; font-weight: 600; color: var(--bm-ink-3); letter-spacing: 0.04em;
        padding: 12px 8px 5px; text-transform: uppercase;
      }
      .bm-nav-btn {
        width: 100%; border: 0; background: transparent; color: var(--bm-ink-2);
        border-radius: 9px; padding: 8px 9px; cursor: pointer; text-align: left;
        display: flex; align-items: center; gap: 10px; transition: background .12s, color .12s;
      }
      .bm-nav-btn:hover { background: color-mix(in srgb, var(--bm-ink) 4.5%, transparent); color: var(--bm-ink); }
      .bm-nav-btn[aria-current="true"] {
        background: var(--bm-surface); color: var(--bm-ink); font-weight: 600;
        box-shadow: 0 1px 2px rgba(0,0,0,0.05);
      }

      /* Restrained Monogram Avatars (zero rainbow emoji soup) */
      .bm-mono {
        width: 30px; height: 30px; border-radius: 8px; flex-shrink: 0;
        display: inline-flex; align-items: center; justify-content: center;
        font-size: 11.5px; font-weight: 600; border: 1px solid var(--bm-line);
      }
      .bm-mono[data-role="deck"]    { background: #e8eceb; color: #1d4e42; }
      .bm-mono[data-role="captain"] { background: #e5ebf0; color: #244763; }
      .bm-mono[data-role="coach"]   { background: #f2ece3; color: #7a5425; }
      .bm-mono[data-role="chef"]    { background: #e9efe9; color: #2b593c; }
      .bm-ws[data-tone="ink"] .bm-mono[data-role="deck"]    { background: #1c2c29; color: #72c4ae; border-color: #263c37; }
      .bm-ws[data-tone="ink"] .bm-mono[data-role="captain"] { background: #1a2733; color: #82b4d9; border-color: #253647; }
      .bm-ws[data-tone="ink"] .bm-mono[data-role="coach"]   { background: #2b241c; color: #d6a76c; border-color: #3d3226; }
      .bm-ws[data-tone="ink"] .bm-mono[data-role="chef"]    { background: #1b2b22; color: #7cc496; border-color: #263d30; }

      .bm-c-meta { flex: 1; min-width: 0; }
      .bm-c-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; font-size: 13px; }
      .bm-c-prev { font-size: 11.5px; color: var(--bm-ink-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 2px; }
      .bm-badge {
        min-width: 17px; height: 17px; padding: 0 5px; border-radius: 999px;
        background: var(--bm-alert); color: #fff; font-size: 10.5px; font-weight: 600;
        display: inline-flex; align-items: center; justify-content: center;
      }

      .bm-left-foot {
        padding: 11px 14px; border-top: 1px solid var(--bm-line);
        display: flex; justify-content: space-between; font-size: 12px; color: var(--bm-ink-3);
      }
      .bm-left-foot strong { color: var(--bm-ink); font-weight: 600; }

      /* Center Main Pane */
      .bm-center {
        display: flex; flex-direction: column; height: 100%; min-width: 0; overflow: hidden;
        background: var(--bm-bg);
      }
      .bm-center-head {
        height: 54px; padding: 0 20px; border-bottom: 1px solid var(--bm-line);
        display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-shrink: 0;
        background: var(--bm-surface);
      }
      .bm-head-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
      .bm-head-title { font-size: 14.5px; font-weight: 600; }
      .bm-head-sub { font-size: 11.5px; color: var(--bm-ink-3); }
      .bm-head-right { display: flex; align-items: center; gap: 8px; }
      .bm-tag-pill {
        font-size: 11px; font-weight: 500; padding: 3px 9px; border-radius: 999px;
        border: 1px solid var(--bm-line); color: var(--bm-ink-2);
      }
      .bm-tag-pill.live { border-color: color-mix(in srgb, var(--bm-accent) 45%, transparent); color: var(--bm-accent); background: var(--bm-accent-soft); }

      .bm-stream {
        flex: 1; overflow-y: auto; padding: 20px 24px;
        display: flex; flex-direction: column; gap: 14px;
      }
      .bm-msg-row { display: flex; align-items: flex-start; gap: 10px; max-width: 82%; }
      .bm-msg-row[data-own="true"] { align-self: flex-end; flex-direction: row-reverse; }
      .bm-bubble {
        padding: 9px 13px; border-radius: 13px; font-size: 13.5px; line-height: 1.58;
        background: var(--bm-surface); border: 1px solid var(--bm-line);
        white-space: pre-wrap; overflow-wrap: anywhere;
      }
      .bm-msg-row[data-own="true"] .bm-bubble {
        background: var(--bm-accent); border-color: var(--bm-accent); color: #fff;
      }
      .bm-card-msg {
        padding: 11px 14px; border-radius: 11px; background: var(--bm-gold-soft);
        border: 1px solid color-mix(in srgb, var(--bm-gold) 32%, transparent); font-size: 13px;
      }

      .bm-compose {
        padding: 12px 20px 14px; border-top: 1px solid var(--bm-line); background: var(--bm-surface);
        display: flex; flex-direction: column; gap: 8px; flex-shrink: 0;
      }
      .bm-q-row { display: flex; gap: 6px; flex-wrap: wrap; }
      .bm-q-btn {
        border: 0; background: var(--bm-subtle); color: var(--bm-ink-2);
        padding: 4px 10px; border-radius: 6px; font-size: 12px; cursor: pointer; transition: all .12s;
      }
      .bm-q-btn:hover { background: var(--bm-line); color: var(--bm-ink); }
      .bm-compose-form { display: flex; gap: 8px; }
      .bm-compose-form input {
        flex: 1; min-width: 0; border: 1px solid var(--bm-line-strong); background: var(--bm-bg);
        border-radius: 9px; padding: 8px 12px; font-size: 13.5px; outline: none;
      }
      .bm-compose-form input:focus { border-color: var(--bm-accent); }

      /* Center Scrollable Subviews (Atlas / Dock / Logbook) */
      .bm-subview { flex: 1; overflow-y: auto; padding: 24px 28px; display: flex; flex-direction: column; gap: 20px; }
      .bm-atlas-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 10px; }
      .bm-relic {
        padding: 14px; border-radius: 10px; border: 1px solid var(--bm-line); background: var(--bm-surface);
        display: flex; flex-direction: column; gap: 4px;
      }
      .bm-relic.locked { opacity: .45; background: transparent; border-style: dashed; }
      .bm-ship-card {
        padding: 12px; border-radius: 10px; border: 1px solid var(--bm-line); background: var(--bm-surface);
        display: flex; flex-direction: column; gap: 8px;
      }
      .bm-ship-card.current { border-color: var(--bm-accent); background: var(--bm-accent-soft); }
      .bm-ship-canvas { width: 100%; height: 102px; border-radius: 7px; background: var(--bm-subtle); display: block; image-rendering: pixelated; }

      /* Right Voyage & Check-in Rail (Always visible!) */
      .bm-right {
        border-left: 1px solid var(--bm-line); background: var(--bm-surface);
        display: flex; flex-direction: column; height: 100%; overflow-y: auto;
      }
      .bm-chart-wrap { position: relative; border-bottom: 1px solid var(--bm-line); flex-shrink: 0; }
      .bm-chart { display: block; width: 100%; height: 196px; }
      .bm-chart-cap {
        position: absolute; top: 10px; left: 12px; right: 12px;
        display: flex; justify-content: space-between; font-size: 11px; color: var(--bm-ink-2); pointer-events: none;
      }
      .bm-chart-pill {
        padding: 3px 8px; border-radius: 999px;
        background: color-mix(in srgb, var(--bm-surface) 84%, transparent);
        border: 1px solid var(--bm-line); font-weight: 600; color: var(--bm-ink);
      }
      .bm-toast {
        position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%);
        padding: 5px 12px; border-radius: 999px; background: var(--bm-ink); color: var(--bm-bg);
        font-size: 11.5px; font-weight: 500; white-space: nowrap; pointer-events: none;
      }

      .bm-r-sec { padding: 14px 16px; border-bottom: 1px solid var(--bm-line); display: flex; flex-direction: column; gap: 10px; }
      .bm-r-title { font-size: 11.5px; font-weight: 600; color: var(--bm-ink-3); letter-spacing: .04em; text-transform: uppercase; }
      .bm-mode-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
      .bm-mode-btn {
        border: 1px solid var(--bm-line); background: var(--bm-bg); border-radius: 8px;
        padding: 7px 9px; text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 1px;
        transition: all .12s;
      }
      .bm-mode-btn:hover { border-color: var(--bm-line-strong); }
      .bm-mode-btn[aria-pressed="true"] { border-color: var(--bm-accent); background: var(--bm-accent-soft); color: var(--bm-accent); }
      .bm-mode-btn strong { font-size: 12.5px; }
      .bm-mode-btn small { font-size: 11px; color: var(--bm-ink-3); }

      .bm-roll-row { display: flex; gap: 8px; align-items: center; }
      .bm-die {
        width: 36px; height: 36px; border-radius: 8px; border: 1px solid var(--bm-line-strong);
        background: var(--bm-bg); display: inline-flex; align-items: center; justify-content: center;
        font-size: 15px; font-weight: 700; flex-shrink: 0;
      }
      .bm-die.rolling { animation: bmSpin .13s infinite; border-color: var(--bm-gold); color: var(--bm-gold); }
      @keyframes bmSpin { 0% { transform: rotate(-10deg) scale(1.06); } 50% { transform: rotate(10deg) scale(.94); } 100% { transform: rotate(-6deg); } }

      .bm-btn-primary {
        border: 0; background: var(--bm-accent); color: #fff; font-size: 13px; font-weight: 600;
        padding: 8px 14px; border-radius: 8px; cursor: pointer; transition: background .14s; white-space: nowrap;
      }
      .bm-btn-primary:hover:not(:disabled) { background: var(--bm-accent-hover); }
      .bm-btn-primary:disabled { opacity: .5; cursor: not-allowed; }
      .bm-btn-subtle {
        border: 1px solid var(--bm-line-strong); background: transparent; color: var(--bm-ink-2);
        padding: 6px 11px; border-radius: 8px; font-size: 12px; font-weight: 500; cursor: pointer; white-space: nowrap;
      }
      .bm-btn-subtle:hover:not(:disabled) { background: var(--bm-subtle); color: var(--bm-ink); }
      .bm-btn-subtle:disabled { opacity: .45; cursor: not-allowed; }

      .bm-r-input {
        width: 100%; border: 1px solid var(--bm-line-strong); background: var(--bm-bg);
        border-radius: 8px; padding: 8px 10px; font-size: 13px; outline: none;
      }
      .bm-r-input:focus { border-color: var(--bm-accent); }

      /* Encounter Strip inside right rail */
      .bm-enc-box {
        padding: 12px 14px; border-radius: 10px; background: var(--bm-gold-soft);
        border: 1px solid color-mix(in srgb, var(--bm-gold) 34%, transparent);
        display: flex; flex-direction: column; gap: 8px;
      }
      .bm-enc-opt {
        border: 1px solid var(--bm-line-strong); background: var(--bm-surface); border-radius: 8px;
        padding: 8px 10px; text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 2px;
      }
      .bm-enc-opt:hover:not(:disabled) { border-color: var(--bm-gold); }
      .bm-enc-opt strong { font-size: 12.5px; }
      .bm-enc-opt small { font-size: 11px; color: var(--bm-ink-3); }

      /* Logbook table-like list */
      .bm-log-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; padding: 14px; border: 1px solid var(--bm-line); border-radius: 10px; background: var(--bm-surface); }
      .bm-log-form input, .bm-log-form select { border: 1px solid var(--bm-line-strong); background: var(--bm-bg); border-radius: 7px; padding: 6px 9px; font-size: 12.5px; outline: none; }
      .bm-log-list { list-style: none; padding: 0; margin: 0; }
      .bm-log-row {
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
        padding: 11px 0; border-bottom: 1px solid var(--bm-line);
      }
      .bm-log-row label { display: flex; gap: 9px; align-items: flex-start; cursor: pointer; min-width: 0; }

      @media (max-width: 980px) {
        .bm-ws { grid-template-columns: 210px minmax(0, 1fr); }
        .bm-right { display: none; }
      }
      @media (max-width: 680px) {
        .bm-ws { grid-template-columns: 1fr; }
        .bm-left { display: none; }
      }
    `;

    function DietIcon({ size = 18 }) {
      return h('span', { 'aria-hidden': true, style: { fontSize: size } }, '◒');
    }

    async function request(options = {}, params = '', format = 'json') {
      const response = await fetch(`./api/dsh-diet${params}`, {
        ...options, headers: { 'x-dsh-diet': '1', ...options.headers },
      });
      if (!response.ok) throw new Error(response.status === 422 || response.status === 400 ? 'invalid' : 'unavailable');
      return response[format]();
    }

    const post = change => request({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(change) });
    const asset = (name, options = {}, format) => request(options, `?${new URLSearchParams({ asset: name })}`, format);
    const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

    const roles = ['deck', 'captain', 'coach', 'chef'];
    const quickReplies = { deck: ['captain', 'coach', 'chef'], captain: ['captain', 'coach'], coach: ['coach', 'captain'], chef: ['chef', 'coach'] };

    // Offscreen chroma-key removes the opaque dark rectangle behind vessel spritesheets
    function chromaKeyImage(image) {
      const off = document.createElement('canvas');
      off.width = image.naturalWidth;
      off.height = image.naturalHeight;
      const ctx = off.getContext('2d');
      ctx.drawImage(image, 0, 0);
      try {
        const idata = ctx.getImageData(0, 0, off.width, off.height);
        const d = idata.data;
        const r0 = d[0], g0 = d[1], b0 = d[2], a0 = d[3];
        if (a0 > 200) {
          for (let i = 0; i < d.length; i += 4) {
            if (Math.abs(d[i] - r0) < 26 && Math.abs(d[i + 1] - g0) < 26 && Math.abs(d[i + 2] - b0) < 26) {
              d[i + 3] = 0;
            }
          }
          ctx.putImageData(idata, 0, 0);
        }
        return off;
      } catch {
        return image;
      }
    }

    function useSprite(id) {
      const [sprite, setSprite] = useState(null);
      useEffect(() => {
        const controller = new AbortController();
        const options = { signal: controller.signal };
        let url;
        Promise.all([asset(`${id}/vessel.json`, options), asset(`${id}/spritesheet.png`, options, 'blob')])
          .then(async ([manifest, blob]) => {
            if (controller.signal.aborted) return;
            url = URL.createObjectURL(blob);
            const image = new Image();
            image.src = url;
            await image.decode();
            if (!controller.signal.aborted) setSprite({ id, manifest, image: chromaKeyImage(image) });
          }).catch(() => {
            if (!controller.signal.aborted) setSprite(null);
          });
        return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
      }, [id]);
      return sprite?.id === id ? sprite : null;
    }

    function drawSprite(context, sprite, animation, elapsed, left, top, size) {
      if (!sprite) return;
      const { manifest, image } = sprite;
      const anim = manifest.animations[animation] ?? manifest.animations.idle;
      const index = Math.floor(elapsed * anim.fps / 1000);
      const frame = anim.frames[anim.looped ? index % anim.frames.length : Math.min(index, anim.frames.length - 1)];
      const { width, height, columns } = manifest.frame;
      context.imageSmoothingEnabled = false;
      context.drawImage(image, (frame % columns) * width, Math.floor(frame / columns) * height, width, height, left, top, size, size);
    }

    function useCanvas(canvas, draw) {
      const paint = useRef(draw);
      paint.current = draw;
      useEffect(() => {
        const element = canvas.current;
        if (!element) return;
        const context = element.getContext('2d');
        if (!context) return;
        const reduced = matchMedia('(prefers-reduced-motion: reduce)');
        let frame;
        let last = 0;
        let width = element.clientWidth;
        let height = element.clientHeight;
        const observer = new ResizeObserver(() => {
          width = element.clientWidth;
          height = element.clientHeight;
        });
        observer.observe(element);
        function render(now) {
          frame = requestAnimationFrame(render);
          if (now - last < 32 || !width || !height) return;
          const elapsed = Math.min(now - last, 66);
          last = now;
          const ratio = Math.min(devicePixelRatio, 2);
          const pw = Math.round(width * ratio);
          const ph = Math.round(height * ratio);
          if (element.width !== pw || element.height !== ph) {
            element.width = pw; element.height = ph;
          }
          context.setTransform(ratio, 0, 0, ratio, 0, 0);
          paint.current(context, width, height, reduced.matches ? 0 : now, elapsed);
        }
        frame = requestAnimationFrame(render);
        return () => { cancelAnimationFrame(frame); observer.disconnect(); };
      }, [canvas]);
    }

    function EditorialChart({ voyage, points, tiles, tone, t }) {
      const canvas = useRef(null);
      const position = useRef(voyage.position);
      const sprite = useSprite(voyage.currentVessel);

      useCanvas(canvas, (ctx, w, h, now, elapsed) => {
        const delta = voyage.position - position.current;
        const moving = now !== 0 && Math.abs(delta) > 0.04;
        position.current = moving ? position.current + delta * (1 - Math.exp(-elapsed / 190)) : voyage.position;
        const isPaper = tone === 'paper';
        const lang = t('localeCode') === 'en' ? 'en' : 'zh';

        const g = ctx.createLinearGradient(0, 0, 0, h);
        if (isPaper) {
          g.addColorStop(0, '#eef3f2'); g.addColorStop(0.5, '#dce8e8'); g.addColorStop(1, '#c8dce0');
        } else {
          g.addColorStop(0, '#121b23'); g.addColorStop(0.5, '#172632'); g.addColorStop(1, '#1d3240');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        // 1px cartographic grid
        ctx.strokeStyle = isPaper ? 'rgba(29, 78, 66, 0.065)' : 'rgba(237, 234, 226, 0.05)';
        ctx.lineWidth = 1;
        for (let x = 32; x < w; x += 52) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
        for (let y = 32; y < h; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

        const pad = 28;
        const pt = day => {
          const f = day / voyage.totalDays;
          return [pad + f * (w - pad * 2), h * (0.58 + Math.sin(f * Math.PI * 3.1) * 0.16)];
        };

        // Bathymetry contours around milestones
        points.forEach(({ day }) => {
          const [mx, my] = pt(day);
          [16, 26].forEach((r, idx) => {
            ctx.beginPath();
            ctx.strokeStyle = isPaper ? `rgba(29, 78, 66, ${idx === 0 ? 0.09 : 0.05})` : `rgba(130, 180, 195, ${idx === 0 ? 0.1 : 0.05})`;
            ctx.ellipse(mx, my, r * 1.15, r * 0.7, 0, 0, Math.PI * 2);
            ctx.stroke();
          });
        });

        // Dashed unexplored route
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = isPaper ? 'rgba(28, 27, 24, 0.24)' : 'rgba(237, 234, 226, 0.22)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let d = 0; d <= voyage.totalDays; d += 3) {
          const [x, y] = pt(d);
          if (d === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        // Sailed route
        const [sx, sy] = pt(position.current);
        ctx.strokeStyle = isPaper ? '#1d4e42' : '#4db398';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let d = 0; d <= Math.max(0.5, position.current); d += 2) {
          const [x, y] = pt(d);
          if (d === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.lineTo(sx, sy);
        ctx.stroke();

        // Clean geometric encounter diamonds
        (tiles || []).forEach(({ day, type }) => {
          if (type === 'port') return;
          const dist = day - position.current;
          if (dist > 14 || dist < -2) return;
          const [tx, ty] = pt(day);
          const near = dist > 0 && dist <= 6;
          ctx.save();
          ctx.translate(tx, ty);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = near ? (isPaper ? '#a87b2d' : '#d4a955') : (isPaper ? '#ffffff' : '#233442');
          ctx.strokeStyle = isPaper ? '#1d4e42' : '#4db398';
          ctx.lineWidth = 1.1;
          const sz = near ? 6 : 4;
          ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
          ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
          ctx.restore();
          if (near) {
            ctx.font = '500 10px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = isPaper ? '#7a5920' : '#d4a955';
            ctx.fillText(tileLabels[lang][type] || '', tx, ty - 10);
          }
        });

        // Milestone pins
        points.forEach(({ day }) => {
          const [mx, my] = pt(day);
          const reached = day <= position.current;
          ctx.beginPath();
          ctx.fillStyle = reached ? (isPaper ? '#1d4e42' : '#4db398') : (isPaper ? '#faf9f6' : '#161d24');
          ctx.strokeStyle = isPaper ? '#1d4e42' : '#4db398';
          ctx.lineWidth = 1.5;
          ctx.arc(mx, my, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });

        // Vessel with soft reflection shadow
        const size = 64;
        const bob = now ? Math.sin(now / 420) * 1.8 : 0;
        ctx.fillStyle = isPaper ? 'rgba(29, 78, 66, 0.14)' : 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 6, 17, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        const anim = moving ? 'sailing' : voyage.animation === 'resting' ? 'resting' : 'happy';
        drawSprite(ctx, sprite, anim, now, sx - size / 2, sy - size * 0.68 + bob, size);
      });

      return h('canvas', { ref: canvas, className: 'bm-chart', role: 'img', 'aria-label': t('map') });
    }

    function ShipPreview({ id, t }) {
      const canvas = useRef(null);
      const sprite = useSprite(id);
      useCanvas(canvas, (ctx, w, h, now) => {
        ctx.clearRect(0, 0, w, h);
        const size = Math.min(w, h, 92);
        drawSprite(ctx, sprite, 'idle', now, (w - size) / 2, (h - size) / 2, size);
      });
      return h('canvas', { ref: canvas, className: 'bm-ship-canvas', role: 'img', 'aria-label': t(id) });
    }

    function entryText(entry, t) {
      if (entry.kind === 'weight') return `${entry.weight_kg} kg${entry.note ? ` · ${entry.note}` : ''}`;
      if (entry.kind === 'training') return [t(entry.level), entry.description].filter(Boolean).join(' · ');
      return entry.description || t(entry.kind);
    }

    function messageText(message, t) {
      return t('localeCode') === 'en' ? message.payload.en ?? message.payload.text : message.payload.text;
    }

    function presetForRole(role) {
      if (role === 'coach') return 'dsh-diet-coach';
      if (role === 'chef') return 'dsh-diet-chef';
      return panelId;
    }

    function naturalDraft(t, data, role, entries, conversation = []) {
      const { voyage, milestones } = data;
      const next = milestones.find(p => p.day > voyage.position);
      const records = entries.map(e => `- ${e.date} · ${t(e.kind)} · ${entryText(e, t)}`);
      const excerpts = conversation.slice(-5).map(m => `- ${m.sender === 'user' ? '我' : t(m.sender)} · ${messageText(m, t)}`);
      return [
        t('prompt'),
        `${t('draftRole')}：${t(role === 'deck' ? 'captain' : role)}`,
        `${t('draftVoyage')}：${voyage.position}/${voyage.totalDays} · ${t(voyage.currentVessel)} · ${next ? `${t('nextPort')} ${t(next.id)}` : t('reached')}`,
        records.length && `${t('draftRecords')}：\n${records.join('\n')}`,
        excerpts.length && `${t('draftConversation')}：\n${excerpts.join('\n')}`,
      ].filter(Boolean).join('\n\n');
    }

    const entryKinds = ['meal', 'activity', 'training', 'rest', 'weight'];
    const trainingLevels = ['light', 'normal', 'full'];
    const emptyEntry = (date = '', kind = 'meal') => ({ id: null, kind, date, description: '', weight_kg: '', note: '', level: 'normal' });

    function DietPage({ t, openDraft }) {
      const [timeline, setTimeline] = useState(null);
      const [tone, setTone] = useState(() => (typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'ink' : 'paper'));
      const [view, setView] = useState('chat:deck'); // chat:<role> | atlas | dock | log
      const [search, setSearch] = useState('');
      const [drafts, setDrafts] = useState({});
      const [mode, setMode] = useState('training_normal');
      const [checkinText, setCheckinText] = useState('');
      const [rolling, setRolling] = useState(false);
      const [dieVal, setDieVal] = useState(4);
      const [toast, setToast] = useState('');
      const [query, setQuery] = useState({ params: '' });
      const [range, setRange] = useState({ from: '', to: '' });
      const [entryDraft, setEntryDraft] = useState(() => emptyEntry());
      const [selected, setSelected] = useState(new Set());
      const [pending, setPending] = useState('');
      const [error, setError] = useState('');
      const [catalog, setCatalog] = useState(null);
      const scrollRef = useRef(null);
      const readAttempt = useRef('');

      useEffect(() => {
        const controller = new AbortController();
        setError('');
        request({ signal: controller.signal }, query.params).then(data => {
          if (controller.signal.aborted) return;
          setTimeline(data);
          setRange({ from: data.from, to: data.to });
          setSelected(new Set());
          setEntryDraft(prev => (prev.date ? prev : { ...prev, date: data.today }));
        }).catch(reason => {
          if (!controller.signal.aborted) setError(reason.message);
        });
        return () => controller.abort();
      }, [query]);

      useEffect(() => {
        const controller = new AbortController();
        asset('catalog.json', { signal: controller.signal }).then(res => setCatalog(res.items)).catch(() => {});
        return () => controller.abort();
      }, []);

      useEffect(() => {
        if (!rolling) return;
        const timer = setInterval(() => setDieVal(prev => (prev % 6) + 1), 70);
        return () => clearInterval(timer);
      }, [rolling]);

      const activeThread = view.startsWith('chat:') ? view.slice(5) : null;
      const activeMsgs = activeThread && timeline ? timeline.threads[activeThread] : [];
      const activeUnread = activeThread && timeline ? timeline.unread[activeThread] : 0;
      const lastMsgId = activeMsgs.at(-1)?.id;

      useEffect(() => {
        if (!activeThread || !activeUnread) { readAttempt.current = ''; return; }
        const key = `${activeThread}:${lastMsgId}`;
        if (!pending && key !== readAttempt.current) {
          readAttempt.current = key;
          void mutate({ action: 'crew_mark_read', threadId: activeThread });
        }
      }, [activeThread, activeUnread, lastMsgId, pending]);

      useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }, [activeThread, lastMsgId]);

      function flashToast(msg) {
        setToast(msg);
        setTimeout(() => setToast(prev => (prev === msg ? '' : prev)), 3200);
      }

      async function mutate(change) {
        setPending(change.action);
        setError('');
        try {
          const result = await post(change);
          const refreshed = await request({}, query.params);
          setTimeline(refreshed);
          if (['add', 'edit', 'delete'].includes(change.action)) {
            if (change.action !== 'delete' || entryDraft.id === change.id) {
              setEntryDraft(emptyEntry(refreshed.today, entryDraft.kind));
            }
          }
          return result;
        } catch (reason) {
          setError(reason.message);
          return null;
        } finally {
          setPending('');
        }
      }

      async function doCheckin(e) {
        e.preventDefault();
        if (rolling || pending) return;
        setRolling(true);
        const [res] = await Promise.all([
          mutate({ action: 'checkin', mode, text: checkinText }),
          delay(620),
        ]);
        setRolling(false);
        if (res) {
          setCheckinText('');
          setDieVal(res.roll || 1);
          flashToast(`${t('rolled')} ${res.roll} · ${t('steps')} ${res.moved} · +${res.coinsEarned} ${t('coins')}`);
        }
      }

      async function sendCrew(threadId, text) {
        if (!text.trim()) return;
        if (await mutate({ action: 'crew_send', threadId, text })) {
          setDrafts(prev => (prev[threadId] === text ? { ...prev, [threadId]: '' } : prev));
        }
      }

      if (!timeline) {
        return h('section', { className: 'bm-ws', 'data-tone': tone, style: { display: 'flex', alignItems: 'center', justifyContent: 'center' } },
          h('style', null, css),
          h('p', { role: 'status', style: { color: 'var(--bm-ink-3)', fontSize: '13.5px' } }, error ? t('unavailable') : t('loading')));
      }

      const { voyage, modes, milestones, boardTiles, relics = [], entries } = timeline;
      const nextPort = milestones.find(p => p.day > voyage.position);
      const timeFormat = new Intl.DateTimeFormat(t('localeCode'), { hour: '2-digit', minute: '2-digit' });
      const filteredContacts = roles.filter(r => `${t(r)} ${t(`${r}Role`)}`.toLowerCase().includes(search.trim().toLowerCase()));
      const ownedRelics = new Set(voyage.collectedRelics || []);
      const presets = (quickPresets[t('localeCode')] || quickPresets.zh)[mode] || [];
      const enc = voyage.pendingEncounter;
      const requiredDescription = ['meal', 'activity'].includes(entryDraft.kind);
      const canSave = entryDraft.kind === 'weight' ? Number(entryDraft.weight_kg) > 0 : !requiredDescription || Boolean(entryDraft.description.trim());

      return h('section', { className: 'bm-ws', 'data-tone': tone },
        h('style', null, css),

        /* ===== LEFT RAIL (WeChat / Linear Contacts & Space) ===== */
        h('aside', { className: 'bm-left' },
          h('div', { className: 'bm-left-head' },
            h('div', { className: 'bm-brand' },
              h('span', { className: 'bm-brand-mark' },
                h('svg', { width: 13, height: 13, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2 },
                  h('path', { d: 'M12 3v13M12 4l7 8h-7M3 20c2-1 4-1 6 0s4 1 6 0 4-1 6 0' }))),
              h('span', null, t('brand'))),
            h('button', {
              type: 'button', className: 'bm-icon-btn', title: '切换暖纸 / 墨蓝主题',
              onClick: () => setTone(prev => (prev === 'paper' ? 'ink' : 'paper')),
            }, tone === 'paper' ? '☾' : '☀')),

          h('div', { className: 'bm-search' },
            h('input', { type: 'search', placeholder: t('search'), value: search, onChange: e => setSearch(e.target.value) })),

          h('div', { className: 'bm-rail-scroll' },
            h('div', { className: 'bm-sec-lbl' }, t('contactsSec')),
            !filteredContacts.length && h('div', { style: { padding: '8px', fontSize: '12px', color: 'var(--bm-ink-3)' } }, t('noContacts')),
            filteredContacts.map(role => {
              const last = timeline.threads[role].at(-1);
              return h('button', {
                key: role, type: 'button', className: 'bm-nav-btn',
                'aria-current': view === `chat:${role}` ? 'true' : undefined,
                onClick: () => setView(`chat:${role}`),
              },
                h('span', { className: 'bm-mono', 'data-role': role }, t(`${role}Code`)),
                h('span', { className: 'bm-c-meta' },
                  h('span', { className: 'bm-c-top' },
                    h('span', null, t(role)),
                    timeline.unread[role] > 0 && h('span', { className: 'bm-badge' }, timeline.unread[role])),
                  h('span', { className: 'bm-c-prev' }, last ? messageText(last, t) : t(`${role}Role`))));
            }),

            h('div', { className: 'bm-sec-lbl' }, t('spaceSec')),
            h('button', { type: 'button', className: 'bm-nav-btn', 'aria-current': view === 'atlas' ? 'true' : undefined, onClick: () => setView('atlas') },
              h('span', null, `${t('atlasNav')} (${ownedRelics.size}/${relics.length})`)),
            h('button', { type: 'button', className: 'bm-nav-btn', 'aria-current': view === 'dock' ? 'true' : undefined, onClick: () => setView('dock') },
              h('span', null, t('dockNav'))),
            h('button', { type: 'button', className: 'bm-nav-btn', 'aria-current': view === 'log' ? 'true' : undefined, onClick: () => setView('log') },
              h('span', null, `${t('logNav')} (${entries.length})`))),

          h('div', { className: 'bm-left-foot' },
            h('span', null, h('strong', null, `${voyage.position}/${voyage.totalDays}`), ` ${t('progress')}`),
            h('span', null, h('strong', null, voyage.coins), ` ${t('coins')}`))),

        /* ===== CENTER MAIN PANE (Chat / Atlas / Dock / Logbook) ===== */
        h('main', { className: 'bm-center' },
          activeThread ? [
            h('header', { key: 'h', className: 'bm-center-head' },
              h('div', { className: 'bm-head-left' },
                h('span', { className: 'bm-mono', 'data-role': activeThread }, t(`${activeThread}Code`)),
                h('div', null,
                  h('div', { className: 'bm-head-title' }, t(activeThread)),
                  h('div', { className: 'bm-head-sub' }, t(`${activeThread}Role`)))),
              h('div', { className: 'bm-head-right' },
                h('span', { className: `bm-tag-pill ${timeline.llmEnabled ? 'live' : ''}` }, timeline.llmEnabled ? t('aiLive') : t('localMode')),
                h('button', {
                  type: 'button', className: 'bm-btn-subtle',
                  onClick: () => openDraft(naturalDraft(t, timeline, activeThread, entries.slice(0, 3), activeMsgs), presetForRole(activeThread)),
                }, t('deepChat')))),

            h('div', { key: 's', className: 'bm-stream', ref: scrollRef, role: 'log' },
              !activeMsgs.length && h('p', { style: { color: 'var(--bm-ink-3)', margin: 'auto 0', textAlign: 'center', fontSize: '13px' } }, t('noMessages')),
              activeMsgs.map(msg => {
                const own = msg.sender === 'user';
                return h('article', { key: msg.id, className: 'bm-msg-row', 'data-own': String(own) },
                  !own && h('span', { className: 'bm-mono', 'data-role': msg.sender }, t(`${msg.sender}Code`)),
                  h('div', { style: { minWidth: 0 } },
                    h('small', { style: { display: 'block', fontSize: '11px', color: 'var(--bm-ink-3)', marginBottom: '3px', textAlign: own ? 'right' : 'left' } },
                      `${own ? '' : `${t(msg.sender)} · `}${timeFormat.format(msg.createdAt)}${msg.payload.source === 'llm' ? ' · AI' : ''}`),
                    msg.type === 'card'
                      ? h('div', { className: 'bm-card-msg' },
                          h('div', { style: { fontSize: '11.5px', fontWeight: 700, color: 'var(--bm-gold)', marginBottom: '3px' } }, `${t(msg.payload.mode)} · ${t('rolled')} ${msg.payload.roll}`),
                          h('div', null, messageText(msg, t)),
                          h('div', { style: { fontSize: '11.5px', color: 'var(--bm-ink-3)', marginTop: '4px' } },
                            `${t('steps')} ${msg.payload.moved} · +${msg.payload.coins} ${t('coins')} · ${msg.payload.position}/${msg.payload.totalDays}`))
                      : h('div', { className: 'bm-bubble' }, messageText(msg, t))));
              })),

            h('div', { key: 'c', className: 'bm-compose' },
              h('div', { className: 'bm-q-row' }, quickReplies[activeThread].map(r =>
                h('button', { key: r, type: 'button', className: 'bm-q-btn', disabled: Boolean(pending), onClick: () => sendCrew(activeThread, t(`${r}Quick`)) }, t(`${r}Quick`)))),
              h('form', { className: 'bm-compose-form', onSubmit: e => { e.preventDefault(); void sendCrew(activeThread, drafts[activeThread] || ''); } },
                h('input', {
                  placeholder: t('message'), maxLength: 2000, value: drafts[activeThread] || '',
                  onChange: e => setDrafts(p => ({ ...p, [activeThread]: e.target.value })),
                }),
                h('button', { type: 'submit', className: 'bm-btn-primary', disabled: Boolean(pending) || !(drafts[activeThread] || '').trim() }, t('send')))),
          ] : view === 'atlas' ? [
            h('header', { key: 'ah', className: 'bm-center-head' },
              h('div', null, h('div', { className: 'bm-head-title' }, `${t('atlasTitle')} (${ownedRelics.size}/${relics.length})`), h('div', { className: 'bm-head-sub' }, t('atlasSub')))),
            h('div', { key: 'ab', className: 'bm-subview' },
              h('div', { className: 'bm-atlas-grid' }, relics.map(item => {
                const has = ownedRelics.has(item.id);
                return h('article', { key: item.id, className: `bm-relic ${has ? '' : 'locked'}` },
                  h('span', { style: { fontSize: '11px', color: 'var(--bm-gold)', fontWeight: 600 } }, has ? t('collected') : t('locked')),
                  h('strong', { style: { fontSize: '14px' } }, has ? (t('localeCode') === 'en' ? item.en : item.name) : t(item.rarity)),
                  h('small', { style: { fontSize: '12px', color: 'var(--bm-ink-3)', lineHeight: 1.5 } }, has ? (t('localeCode') === 'en' ? item.descEn : item.desc) : '—'));
              }))),
          ] : view === 'dock' ? [
            h('header', { key: 'dh', className: 'bm-center-head' },
              h('div', null, h('div', { className: 'bm-head-title' }, t('dockTitle')), h('div', { className: 'bm-head-sub' }, t('dockSub'))),
              h('span', { className: 'bm-tag-pill' }, `${t('balance')} · ${voyage.coins}`)),
            h('div', { key: 'db', className: 'bm-subview' },
              !catalog ? h('p', { style: { color: 'var(--bm-ink-3)' } }, t('loading'))
                : h('div', { className: 'bm-atlas-grid' }, catalog.map(({ id, price, rarity }) => {
                    const owned = voyage.ownedVessels.includes(id);
                    const current = voyage.currentVessel === id;
                    return h('article', { key: id, className: `bm-ship-card ${current ? 'current' : ''}` },
                      h(ShipPreview, { id, t }),
                      h('div', null,
                        h('strong', { style: { display: 'block', fontSize: '13.5px' } }, t(id)),
                        h('small', { style: { fontSize: '11.5px', color: 'var(--bm-ink-3)' } }, `${t(rarity)} · ${price} ${t('coins')}`)),
                      h('button', {
                        type: 'button', className: current ? 'bm-btn-subtle' : 'bm-btn-primary',
                        disabled: Boolean(pending) || current || (!owned && voyage.coins < price),
                        onClick: () => mutate({ action: owned ? 'vessel_equip' : 'vessel_buy', vesselId: id }),
                      }, t(current ? 'equipped' : owned ? 'equip' : 'buy')));
                  }))),
          ] : [
            h('header', { key: 'lh', className: 'bm-center-head' },
              h('div', null, h('div', { className: 'bm-head-title' }, t('journal')), h('div', { className: 'bm-head-sub' }, t('privacy'))),
              h('button', {
                type: 'button', className: 'bm-btn-primary', disabled: !selected.size,
                onClick: () => openDraft(naturalDraft(t, timeline, 'captain', entries.filter(e => selected.has(e.id))), panelId),
              }, t('review'))),
            h('div', { key: 'lb', className: 'bm-subview' },
              h('form', {
                className: 'bm-log-form',
                onSubmit: e => {
                  e.preventDefault();
                  const { date, kind, id, description, level, weight_kg, note } = entryDraft;
                  const detail = kind === 'weight' ? { weight_kg: Number(weight_kg), note } : { description, level };
                  void mutate({ action: id ? 'edit' : 'add', id, date, kind, ...detail });
                },
              },
                h('select', { value: entryDraft.kind, onChange: e => setEntryDraft(p => ({ ...p, kind: e.target.value })) },
                  entryKinds.map(k => h('option', { key: k, value: k }, t(k)))),
                h('input', { type: 'date', required: true, value: entryDraft.date, max: timeline.today, onChange: e => setEntryDraft(p => ({ ...p, date: e.target.value })) }),
                entryDraft.kind === 'training' && h('select', { value: entryDraft.level, onChange: e => setEntryDraft(p => ({ ...p, level: e.target.value })) },
                  trainingLevels.map(l => h('option', { key: l, value: l }, t(l)))),
                entryDraft.kind === 'weight'
                  ? h('input', { type: 'number', step: 'any', min: '0.01', placeholder: t('weightKg'), value: entryDraft.weight_kg, onChange: e => setEntryDraft(p => ({ ...p, weight_kg: e.target.value })) })
                  : h('input', { placeholder: t('placeholder'), value: entryDraft.description, onChange: e => setEntryDraft(p => ({ ...p, description: e.target.value })) }),
                h('button', { type: 'submit', className: 'bm-btn-primary', disabled: Boolean(pending) || !canSave }, t(entryDraft.id ? 'save' : 'entryForm'))),
              h('form', {
                style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' },
                onSubmit: e => { e.preventDefault(); setQuery({ params: `?${new URLSearchParams(range)}` }); },
              },
                h('input', { type: 'date', className: 'bm-r-input', style: { width: 'auto' }, value: range.from, max: timeline.today, onChange: e => setRange(p => ({ ...p, from: e.target.value })) }),
                h('input', { type: 'date', className: 'bm-r-input', style: { width: 'auto' }, value: range.to, max: timeline.today, onChange: e => setRange(p => ({ ...p, to: e.target.value })) }),
                h('button', { type: 'submit', className: 'bm-btn-subtle' }, t('filter'))),
              !entries.length ? h('p', { style: { color: 'var(--bm-ink-3)' } }, t('empty'))
                : h('ul', { className: 'bm-log-list' }, entries.map(entry =>
                    h('li', { key: entry.id, className: 'bm-log-row' },
                      h('label', null,
                        h('input', { type: 'checkbox', checked: selected.has(entry.id), onChange: e => setSelected(prev => { const s = new Set(prev); e.target.checked ? s.add(entry.id) : s.delete(entry.id); return s; }) }),
                        h('span', null,
                          h('small', { style: { display: 'block', fontSize: '11.5px', color: 'var(--bm-ink-3)' } }, `${entry.date} · ${t(entry.kind)}${entry.dice ? ` · +${entry.dice}` : ''}`),
                          h('strong', { style: { fontWeight: 500, fontSize: '13.5px' } }, entryText(entry, t)))),
                      h('div', { style: { display: 'flex', gap: '6px' } },
                        h('button', { type: 'button', className: 'bm-btn-subtle', onClick: () => setEntryDraft({ ...emptyEntry(), ...entry }) }, t('update')),
                        h('button', { type: 'button', className: 'bm-btn-subtle', onClick: () => { if (window.confirm(t('confirmDelete'))) void mutate({ action: 'delete', id: entry.id }); } }, t('remove'))))))),
          ]),

        /* ===== RIGHT VOYAGE RAIL (Always-visible Sea Chart + 3s Check-in + Encounter) ===== */
        h('aside', { className: 'bm-right' },
          h('div', { className: 'bm-chart-wrap' },
            h(EditorialChart, { voyage, points: milestones, tiles: boardTiles, tone, t }),
            h('div', { className: 'bm-chart-cap' },
              h('span', { className: 'bm-chart-pill' }, `${t(voyage.currentVessel)} · ${voyage.position}/${voyage.totalDays}`),
              h('span', { className: 'bm-chart-pill' }, nextPort ? `${t(nextPort.id)} -${nextPort.day - voyage.position}` : t('reached'))),
            toast && h('div', { className: 'bm-toast', role: 'status' }, toast)),

          enc && h('div', { className: 'bm-r-sec' },
            h('div', { className: 'bm-enc-box' },
              h('div', { style: { fontSize: '11px', fontWeight: 700, color: 'var(--bm-gold)', letterSpacing: '.04em' } }, `${t('localeCode') === 'en' ? enc.enTitle : enc.title}`),
              h('div', { style: { fontSize: '12.5px', lineHeight: 1.5, color: 'var(--bm-ink-2)' } }, t('localeCode') === 'en' ? enc.enStory : enc.story),
              enc.choices.map(c => h('button', {
                key: c.index, type: 'button', className: 'bm-enc-opt', disabled: Boolean(pending),
                onClick: async () => {
                  const res = await mutate({ action: 'resolve_encounter', choiceIndex: c.index });
                  if (res?.outcome) flashToast(t('localeCode') === 'en' ? res.outcome.en : res.outcome.text);
                },
              }, h('strong', null, t('localeCode') === 'en' ? c.enLabel : c.label), h('small', null, t('localeCode') === 'en' ? c.enHint : c.hint))))),

          h('div', { className: 'bm-r-sec' },
            h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
              h('span', { className: 'bm-r-title' }, t('checkin')),
              voyage.nextRollBonus > 0 && h('span', { className: 'bm-tag-pill live' }, `${t('luckyBuff')} +${voyage.nextRollBonus}`)),
            h('div', { className: 'bm-mode-grid' }, Object.entries(modes).map(([id, rule]) =>
              h('button', {
                key: id, type: 'button', className: 'bm-mode-btn', 'aria-pressed': id === mode,
                disabled: rolling || Boolean(pending), onClick: () => setMode(id),
              }, h('strong', null, t(id)), h('small', null, `${rule.range.join('–')} 格 · +${rule.coins}`)))),
            h('div', { className: 'bm-q-row' }, presets.map(chip =>
              h('button', { key: chip, type: 'button', className: 'bm-q-btn', onClick: () => setCheckinText(chip) }, chip))),
            h('form', { style: { display: 'flex', flexDirection: 'column', gap: '8px' }, onSubmit: doCheckin },
              h('input', {
                className: 'bm-r-input', placeholder: t('todayDetails'), maxLength: 2000,
                value: checkinText, onChange: e => setCheckinText(e.target.value),
              }),
              h('div', { className: 'bm-roll-row' },
                h('span', { className: `bm-die ${rolling ? 'rolling' : ''}` }, dieVal),
                h('button', { type: 'submit', className: 'bm-btn-primary', style: { flex: 1 }, disabled: rolling || Boolean(pending) }, t(rolling ? 'rolling' : 'roll')),
                h('button', {
                  type: 'button', className: 'bm-btn-subtle', disabled: rolling || Boolean(pending),
                  onClick: async () => { if (await mutate({ action: 'rest', note: checkinText })) { setCheckinText(''); flashToast(t('rested')); } },
                }, t('restToday'))))),

          h('div', { className: 'bm-r-sec', style: { borderBottom: 0 } },
            h('span', { className: 'bm-r-title' }, t('recentVoyage')),
            entries.slice(0, 4).map(entry =>
              h('div', { key: entry.id, style: { display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: '12.5px' } },
                h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--bm-ink-2)' } }, entryText(entry, t)),
                entry.dice && h('span', { style: { color: 'var(--bm-gold)', fontWeight: 600, flexShrink: 0 } }, `+${entry.dice}`))))));
    }

    return {
      inject: ['slots', 'locale', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(panelId, messages));
        const translate = ctx.locale.bind(panelId);
        const openDraft = (prompt, agentPreset = panelId) => ctx.uiWorkspace.startSession(undefined, {
          agentPreset, prompt, whenDraftExists: 'append',
        });
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: panelId, locale: panelId, inject: () => ({ openDraft }),
        }, DietPage));
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: panelId, order: 8, locale: panelId, label: () => translate('title'),
        }, DietIcon));
      },
    };
  },
});
