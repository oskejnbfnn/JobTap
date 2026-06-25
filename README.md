<div align="center">

# 🤖 JobTap · AI 求职智能体

**基于 LLM 的智能求职助手：AI 岗位匹配 + ai定制/自定义打招呼内容 + 自动投递**

让求职不再重复劳动 —— AI 帮你筛岗位、写招呼语，你只管审核，剩下的交给它。

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Platform](https://img.shields.io/badge/platform-Edge%20%7C%20Chrome-brightgreen.svg)
![Manifest](https://img.shields.io/badge/Manifest-V3-orange.svg)
![AI](https://img.shields.io/badge/AI-DeepSeek-purple.svg)

[功能特性](#-功能特性) · [快速开始](#-快速开始) · [工作流程](#-工作流程) · [免责声明](#️-免责声明)

</div>

---

## 📖 简介

在 BOSS 直聘海投时，你是否厌倦了：一个个点岗位、复制粘贴千篇一律的招呼语、投到一堆根本不匹配的岗位？

**JobTap · AI 求职智能体** 帮你把这套重复劳动自动化：

> 设定关键词 → 自动收集岗位 → **AI 按你的简历智能筛选**（可选）→ 你勾选确认 → 自动**逐个**建立联系、发送简历图片和**为每个岗位量身定制的招呼语**。

每条招呼语都基于该岗位的 JD 和你的简历生成，开头精准命中岗位核心技能（如「熟悉 Python、数据分析，做过……」），让 HR 一眼看到匹配点。

## ✨ 功能特性

### 核心能力
- 🔍 **自动搜索收集**：按关键词、城市、求职类型、公司规模自动抓取岗位，数量自定义
- 🤖 **AI 智能筛选**（可选）：DeepSeek 结合你的简历，自动剔除不匹配/超纲岗位，只投够得着的
- ✍️ **千岗千面招呼语**：每个岗位单独生成「熟悉 XXX、做过 XXX」格式招呼语，精准对口
- 📎 **自动发送简历**：先发简历图片，再发招呼语，一个岗位完整闭环再投下一个

### 配置灵活
- 📝 **招呼语二选一**：「AI 定制打招呼内容」与「自定义打招呼内容」二选一 —— 填简历文字则 AI 生成，填自定义文案则统一使用，互不干扰
- 🎯 **求职类型筛选**：不限 / 全职 / 实习 / 兼职（BOSS jobType 参数自动映射）
- 🏢 **公司规模筛选**：0-20 人 / 20-99 / 100-499 / 500-999 / 1000-9999 / 10000+（多选，scaleCodes 串接）
- 🔗 **一键获取 API KEY**：配置区直链 DeepSeek 平台，无需手动搜索

### 安全可控
- ✅ **审核确认机制**：投递前列出匹配岗位（含筛选理由），你勾选确认，绝不盲投
- ⏱️ **随时停止投递**：独立「停止投递」按钮（红色高亮），弹确认后立即停，已开始的跑完
- 📊 **实时勾选计数**："全选匹配"旁实时显示 `(已选/总数)`，勾选/取消即时刷新
- 📋 **实时日志面板**：彩色控制台风格，进度、成功/失败一目了然
- ⏸️ **全程控制**：暂停 / 继续 / 停止 / 重置（清去重）
- 🛡️ **拟人化节奏**：随机延迟 2.5–4.5s、逐个投递，自然防风控；已投去重不重复打扰

### 技术细节
- 🔤 **字体反爬破解**：BOSS 直聘用 kanzhun-mix 自定义字体让薪资显示为 PUA 乱码 —— 用 Canvas 显式加载字体后渲染成 PNG data URL，在侧边栏以图片正常显示
- 💾 **配置持久化**：所有配置（含图片）自动存入 `chrome.storage.local`，刷新不丢
- 🔄 **SW 回收兼容**：投递阶段把 jobs/screened/greetings 持久化，Service Worker 被浏览器回收后能从存储读回继续

## 📸 效果预览

> <img width="1025" height="222" alt="image" src="https://github.com/user-attachments/assets/cb1f9d4e-99b2-4bca-ad85-2201c9d306fa" />
<img width="1917" height="932" alt="屏幕截图 2026-06-18 132323" src="https://github.com/user-attachments/assets/07e24cb6-a31c-4cce-bf76-eb37f20f4965" />
<img width="1917" height="932" alt="屏幕截图 2026-06-18 132323" src="https://github.com/user-attachments/assets/ce34f0d1-344c-4afb-81d9-4e89984d8be3" />
<img width="1918" height="971" alt="屏幕截图 2026-06-18 132634" src="https://github.com/user-attachments/assets/0ddceb7e-85ee-44ee-adca-c14cff29cf14" />
<img width="1918" height="972" alt="屏幕截图 2026-06-18 132652" src="https://github.com/user-attachments/assets/84f94b35-1afb-4354-9899-aa2a8752f8c5" />

> 投递流程图（详见 [`docs/投递流程图.html`](./docs/投递流程图.html)）

```
配置 → 校验二选一 → 搜索页 → 收集岗位 → 是否填简历文字？
                                                  ├─ 否：跳过 AI 筛选，全部保留
                                                  └─ 是：AI 筛选（match/reason）
                                                          ↓
              审核确认（实时勾选计数 + 全选 + 停止投递）
                                                          ↓
              对每个选中岗位逐个闭环：
              读取 JD → 有自定义招呼语？
                          ├─ 是：用自定义
                          └─ 否：AI 生成专属招呼语（JD + 简历）
                                   ↓
              立即沟通 → 聊天页 → 先发图片 → 再发招呼语 → 记录 → 下一个
```

## 🚀 快速开始

### 1. 下载
```bash
git clone https://github.com/huluobo2237-pixel/JobTap.git
```
或直接 `Code → Download ZIP` 解压。

### 2. 加载扩展（Edge / Chrome 通用）
1. 打开 `edge://extensions`（Chrome 为 `chrome://extensions`）
2. 打开右上角 **开发者模式**
3. 点 **加载解压缩的扩展**，选择项目文件夹
4. 点击扩展图标，打开侧边栏

### 3. 配置

| 配置项 | 是否必填 | 说明 |
|--------|--------|------|
| DeepSeek API Key | ✅ 必填 | 用于 AI 筛选和招呼语生成，配置区点击「→ 获取 API KEY」跳转 [DeepSeek 平台](https://platform.deepseek.com/api_keys) |
| 简历图片 | 推荐填写 | 投递时发给 HR 的简历截图 |
| AI 定制打招呼内容 | 二选一 | 填写后用于 AI 筛选 + 生成专属招呼语 |
| 自定义打招呼内容 | 二选一 | 填写后所有岗位统一使用，不再调 AI 生成 |
| 岗位关键词 | ✅ 必填 | 如「数据分析 / AI 应用」 |
| 城市 | 可选 | 如「沈阳 / 北京」，未识别自动按全国 |
| 收集数量 | 默认 20 | 每次抓取的岗位数，1–200 |
| 求职类型 | 默认不限 | 不限 / 全职 / 实习 / 兼职 |
| 公司规模 | 可选多选 | 0-20 人 ~ 10000 人以上，多选 |

### 4. 使用
**开始收集 + AI 筛选** → 在 **审核确认** 区勾选要投的岗位（实时计数）→ **投递选中** → 看着日志自动跑完，随时可点「停止投递」。

## 🔄 工作流程

详细流程见 [`docs/投递流程图.html`](./docs/投递流程图.html)。

```
┌──────────┐   ┌──────────────┐   ┌──────────────┐   ┌────────────────────────┐
│ 配置参数  │ → │ 打开搜索页    │ → │ 收集岗位卡片  │ → │ 填了简历文字？           │
└──────────┘   └──────────────┘   └──────────────┘   └────────────────────────┘
              带 jobType/scaleCodes  Canvas 渲染薪资         ├ 否：跳过 AI 筛选
                                                              └ 是：DeepSeek 并发3 筛选
                                                                          ↓
                  ┌──────────────────────────────────────────────────────────────┐
                  │ ⑥ 审核确认（实时勾选计数 + 全选 + 停止投递）                    │
                  └──────────────────────────────────────────────────────────────┘
                                                  │
                                                  ▼
              对每个选中岗位逐个闭环：
              读取 JD → 优先自定义招呼语，否则 AI 生成
              → 立即沟通 → 聊天页 → 先发图片 → 再发招呼语 → 记录 → 下一个
```

## 🛠️ 技术栈

- **浏览器扩展**：Manifest V3，原生 JavaScript，无框架
- **AI 模型**：DeepSeek（`deepseek-chat`）做岗位筛选与招呼语生成
- **架构**：Service Worker 编排 + Content Scripts 操作页面 + Side Panel 交互界面
- **反爬破解**：`document.fonts.load()` 显式加载 kanzhun-mix 字体 + Canvas 2x 渲染薪资为 PNG
- **状态持久化**：`chrome.storage.local` 存配置、jobs/screened/greetings、processed 去重表

## 📁 项目结构

```
JobTap/
├── manifest.json          # MV3 清单（图标=icons/jobsearch.png）
├── icons/
│   └── jobsearch.png      # 扩展图标（16/48/128 三尺寸复用）
├── docs/
│   └── 投递流程图.html      # SVG 流程图（含分支：是否填简历文字、是否用自定义招呼语）
├── LICENSE                # MIT
├── README.md
└── src/
    ├── background.js      # Service Worker：编排 收集→筛选→审核→投递 + DeepSeek 调用
    ├── content-search.js  # 搜索页：抓取岗位 + Canvas 渲染薪资 + 建立联系
    ├── content-chat.js    # 聊天页：发图片 + 发招呼语 + 校验成功
    ├── selectors.js       # DOM 选择器 + CITY_MAP 城市编码表
    ├── sidepanel.html     # 侧边栏界面（配置 / 运行 / 审核 / 日志）
    ├── sidepanel.js       # 交互逻辑（单选/多选收集、实时计数、停止投递）
    └── sidepanel.css      # 精致化样式（CSS 变量、卡片阴影、按钮过渡）
```

## ⚠️ 免责声明

- 本项目仅供 **学习交流与个人效率提升** 使用，请勿用于商业用途或恶意刷量。
- 自动化操作可能违反 BOSS 直聘的用户协议，使用风险由使用者自行承担。
- 请合理设置投递数量与频率，尊重 HR、珍惜每一次沟通机会。
- 作者不对使用本工具产生的任何后果负责。

## 🤝 贡献

欢迎 Issue 和 PR！如果这个项目帮到了你，点个 ⭐ Star 是对我最大的鼓励。

## 📄 License

[MIT](./LICENSE) © 2026
