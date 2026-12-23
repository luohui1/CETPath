<div align="center"><a name="readme-top"></a>

<img src="public/favicon.svg" width="96" alt="英语之道 CETPath Logo">

# 英语之道 · CETPath

**专注本地文档深度研习，把生词放回语境记牢。**

开源的 **纯前端英语试卷研习与语境记忆工作台**（适配四六级 / 考研 / 雅思 / 托福备考场景）：<br>
支持导入**个人合法持有的本地 PDF 与练习材料**进行手写批注、点词查义与整句翻译；配备 **2.5D 可视化 AI 助教**拆解长难句与做题逻辑；<br>
用 **语境释义置顶闪卡 + 瞬猜词尺 + 三维词根记忆树** 高效攻克核心考纲词汇。

<p>
  <a href="https://yingyu-preview.vercel.app">
    <img src="https://img.shields.io/badge/功能演示预览-yingyu--preview.vercel.app-2563EB?style=for-the-badge&logo=vercel&logoColor=white" alt="功能演示预览">
  </a>
</p>

<sub>注：本项目仅提供开源学习软件工具，<b>不内置、不提供任何受版权保护的真题试卷、题库或音频资料</b>；可在「设置 → Agent 模型」填入自己的 OpenAI 兼容 API Key 调用大模型（密钥仅存本机浏览器）。</sub>

[功能演示](https://yingyu-preview.vercel.app) · [版权声明](#版权与免责声明) · [核心亮点](#核心亮点) · [功能详解](#功能详解) · [技术架构](#技术架构) · [快速开始](#快速开始) · [本地数据构建](#本地数据构建与自有资料导入) · [常见问题](#常见问题)

[![AI Agent](https://img.shields.io/badge/AI_可视化助教-OpenAI_Compatible-10B981)](#1-上下文感知--25d-可视化-ai-助教) [![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev) [![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org) [![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev) [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com) [![PWA](https://img.shields.io/badge/PWA-本地优先-5A0FC8?logo=pwa&logoColor=white)](https://vite-pwa-org.netlify.app) [![FSRS](https://img.shields.io/badge/间隔重复-FSRS_v4-F08A24)](https://github.com/open-spaced-repetition/ts-fsrs) [![PDF.js](https://img.shields.io/badge/文档引擎-PDF.js_+_双栏机考器-E44D26?logo=mozilla&logoColor=white)](https://mozilla.github.io/pdf.js/) [![License: MIT](https://img.shields.io/badge/License-MIT-green)](LICENSE) [![LINUX DO](https://img.shields.io/badge/LINUX_DO-社区-1a1a1a)](https://linux.do)

</div>

<a name="版权与免责声明"></a>

> [!IMPORTANT]
> **版权与免责声明（纯工具软件 · 不提供任何版权资料）**
> 1. 本仓库（`CETPath`）**仅开源纯前端英语学习工具、PDF 本地批注渲染引擎与词汇记忆算法源代码**（MIT License）。
> 2. **本项目及作者明确不提供、不内置、不托管、也不通过任何形式（含仓库、Release、网盘或外链）分发任何受版权保护的考试真题原卷、商业出版物题库（如剑桥雅思系列等）、官方听力录音或第三方机构解析资料。**
> 3. 文中截图仅用于演示软件界面交互与排版渲染能力。学习者如需使用试卷研习、双栏模考或精听功能，须在本机自行导入**个人通过合法渠道购买或获取的学习文档**，所有导入文件与学习记录仅保存在用户本机。

<p align="center">
  <img src="docs/images/promo-hero.webp" alt="英语之道 CETPath：本地 PDF 长难句高亮 + 2.5D 树状语法结构拆解 + 语境常见释义置顶闪卡" width="100%">
</p>

## 核心亮点

<table>
<tr>
<td width="33%" valign="top">

**🤖 上下文感知 · 2.5D 可视化助教**<br>
免来回复制粘贴，直接结合当前打开的本地文档上下文解答疑问。点词或选短语后可无缝追问；回答内直接渲染**破题推导图、2.5D 语法结构树、篇章脉络图与主观题红笔精修**。

</td>
<td width="33%" valign="top">

**📄 本地 PDF 研习 + 双栏机考引擎**<br>
支持在本地导入个人合法持有的 PDF 学习试卷与结构化题包（支持整行无缝色带高亮、跨页长句自动拼接、点词查释义与整句翻译、压感防误触手写），以及左右分栏计时练习界面（**不提供任何版权题库资料**）。

</td>
<td width="33%" valign="top">

**🧠 语境常见义置顶 + 瞬猜词尺 + 记忆树**<br>
基于开源词典与个人阅读语境记录，看词优先展示你在句子里查过的**本句语境义**与常见核心释义，折叠生僻杂项，配合瞬猜词尺极速过筛。

</td>
</tr>
<tr>
<td valign="top">

**🎧 本地音频精练 + 🎙️ 口语录音练习**<br>
支持为本地音频配置逐句时间轴同步；独立「听力精练」工作台支持关键词挖空听写、盲听遮挡与逐句跟读录音对比；口语训练台支持分段倒计时录音自测与 AI 点评。

</td>
<td valign="top">

**🎯 题型分项练习 + 错题双次销号**<br>
支持按听力、选词、阅读、翻译或写作进行分项计时训练；错题自动归入本机错题本，必须**连续两次重做答对**才自动销号移出，杜绝蒙对即过。

</td>
<td valign="top">

**📴 本地优先 · 平板横屏离线 PWA**<br>
作答、压感笔迹、FSRS 记忆卡片与 AI 学习档案均存于本机 `IndexedDB`；专为 iPad / 安卓平板横屏手写优化，安装 PWA 后离线可用，支持本地备份导入导出。

</td>
</tr>
</table>

## 设计理念：读写练背一体的本地学习闭环

传统备考往往把「读文档、精听、练口语、背单词、问 AI」割裂在多个软件里，背单词脱离上下文语境、问 AI 还要反复截图复制。**CETPath（英语之道）** 提供一套纯粹的本地化学习容器，将自有学习材料与词汇记忆串联成闭环：

```mermaid
flowchart LR
  A["设定个人学习目标<br/>(四六级/考研/雅思/托福)"] --> B["导入自有合法学习文档<br/>手写批注 / 点词查义 / 整句翻译"]
  B --> C["计时练习与自测<br/>挖空精听 & 口语录音"]
  C --> D["2.5D 可视化 AI 助教<br/>语法树 / 推导流 / 红笔精修"]
  D --> E["错题双次销号 &<br/>原句语境义入库"]
  E --> F["语境义置顶闪卡<br/>瞬猜词尺 + 词根记忆树"]
  F -.后续阅读自动高亮已学生词.-> B
```

- **语境释义与常见核心义置顶**：告别动辄十几个生僻义项的词典轰炸——阅读查词记下的**本句语境释义**与高频常见义始终排在最前，词典冷僻义项默认折叠不打扰。
- **AI 结合完整上下文讲解**：从文档点词或框选句子发起提问后，AI 助教可结合当前页面上下文拆解语法主干、梳理段落脉络或批改译文作文。
- **纯粹认读结合词根与 FSRS 曲线**：看英文单词与例句直接想意思（支持词根/短语渐进提示及拼写、听写模式），配合「瞬猜词尺」遮条自检与 [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) 间隔重复调度高效滚熟。

---

## 功能详解

### 1. 上下文感知 · 2.5D 可视化 AI 助教

<img src="docs/images/promo-agent.webp" alt="AI 助教可视化工作台：逻辑推导图与主观题红笔精修" width="100%">

既可在阅读做题页右侧**分屏伴读**，也可进入独立的**「可视化图解台」**。无需反复粘贴文本，直接提问即可在回答中生成可交互的 2.5D 教学卡片：

1. **逻辑破题推导图**：按「① 题眼锁定 → ② 原文证据定位 → ③ 转折/同义改写推导链 → 选项正误分流」可视化拆解阅读理解逻辑；
2. **主观题红笔精修**：对英文写作与翻译给出分档评估、四维诊断、红笔逐句修改原因及升格示范，支持亮点表达一键收入生词本；
3. **单句/单词精准聚焦与跨轮追问**：点击「问这句」或「问这个词」首轮严格聚焦当前词句解析，后续追问可无缝衔接整篇上下文。

<img src="docs/images/promo-agent-memory.webp" alt="阅读篇章三层逻辑脉络图、长期学习者档案与生词卡片" width="100%">

**全局工具调用与长期学习档案**：

| 感知与操作域 | AI 助教能力 |
| --- | --- |
| **文档上下文联动** | 读取当前本地导入文档的段落、题目结构、作答状态与手写笔迹；支持一键回跳文档对应位置闪烁定位 |
| **篇章与语法图解** | 生成全文「引入 → 转折立论 → 例证」行文脉络图、2.5D 可折叠父子语法结构树，并支持在页面划线标记 |
| **生词本与错题本** | 查词、增删改生词常用释义、生成随堂词汇卡；归档错题并按题型统计薄弱环节 |
| **思路库与长期档案** | 一键将解题笔记收进本机「解题思路库」；对话后自动更新你的学习目标、语法弱项与讲解偏好 |

---

### 2. 本地 PDF 文档研习：整行无缝高亮与点词翻译

<img src="docs/images/promo-exam.webp" alt="本地 PDF 卷面点词：整行无缝色带高亮、核心释义与整句翻译" width="100%">

- **本地词级对齐与整行无缝高亮**：内置本地脚本支持对个人导入的 PDF 文档提取词级坐标、修复断词与**跨页长句自动拼接**，整句高亮呈现平滑纸书色带。
- **语境释义 + 整句翻译**：点击任意单词自动还原词形并识别上下文常见短语搭配，置顶显示常见释义，支持对照查看整句中文译文。
- **防误触压感手写**：手指滑动翻页，触控笔压感落墨（支持荧光笔、下划线、便签、套索移动与多级撤销），生词本词汇在后续文档中自动划线提示。
- **双模式自测计时**：支持「练习即判」与「倒计时自测」两种本地作答模式。

---

### 3. 双栏分屏练习器、五大开源词书与口语自测台

- **左右双栏阅读/听力练习界面**：针对长篇阅读与听力填空场景提供可拖拽左右分栏界面，支持顶部计时、段落高亮笔记与交卷后核对答案模式（需用户在本地自行导入结构化练习 JSON，**本项目不内置任何版权题库**）。
- **基于开源词典构建五大考纲词表**：基于开源 [ECDICT](https://github.com/skywind3000/ECDICT) 词频标签生成**四级、六级、考研、雅思与托福**核心词表，按词频分段规划每日学习量。
- **分段倒计时口语录音台**：支持按常见口语问答、朗读与个人陈述流程进行准备倒计时与麦克风录音回放，可配合自定义大模型获取表达升格建议。

---

### 4. 本地音频同步与「听力精练」挖空听写台

<img src="docs/images/promo-listening.webp" alt="听力精练工作台：关键词挖空听写、盲听遮挡与逐句跟读录音" width="100%">

- **音频逐句同步播放**：导入本地音频与时间轴字幕后，支持一键跳段、0.8x–1.2x 倍速与单句循环播放。
- **独立「听力精练」工作台**：将听力文本拆成逐句精听训练——支持**关键词智能挖空听写**（空格跳空、回车核对、双击偷看）、**全句盲听遮挡**与**逐句跟读录音对比**。

---

### 5. 2.5D 可折叠父子语法结构树

<img src="docs/images/promo-syntax.webp" alt="2.5D 语法结构树：主谓宾三词主干脊柱与多级从句树状分支" width="100%">

- **先立脊柱，再挂分支**：抛弃传统密密麻麻的括号划线，先抽出「`主语 → 谓语 → 宾语`」极简主干脊柱，一秒看懂整句骨架；再将同位语从句、定语从句、分词与插入语按父子层级挂接展开。
- **页面双向联动**：支持一键切换「只看主干」与完整语法树；分屏模式下点击语法色块或「定位」按钮，左侧页面自动平滑滚动到对应句子。

---

### 6. 背单词：语境常见义置顶闪卡 + 瞬猜词尺 + 三维记忆树

<img src="docs/images/promo-words.webp" alt="语境释义置顶闪卡、三维词根记忆树与瞬猜词尺" width="100%">

围绕「看到单词直接反映出核心常见意思」这一目标，背词模块做了彻底减负与聚焦：

1. **语境释义与常见释义置顶**  
   正面呈现 **大字单词 + 语境例句**（支持键盘 `1–3` 秒评、`H` 看词根拆解提示、`V` 发音，另支持拼写与听写模式）；翻开后最上方直接展示你在阅读时记下的**本句语境释义**与常见核心释义，收起生僻词典义项。
2. **词根公式 + 三维记忆树 + 个人出处回跳**  
   同屏展示词源拆解公式（OpenEtymology）、同根/短语/易混三维记忆树，以及你在本地文档中收藏该词时的原句出处。
3. **2.5D 瞬猜词尺 + FSRS 间隔重复**  
   像拿半透明词尺遮住词表一样按组快速扫读自检（支持「遮释义 / 遮单词 / 对照」切换，标红不会的词就地展开词根拆解），未过熟词逐轮清零并自动接入 [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) 5 级记忆调度。

---

### 7. 分项练习与错题双次销号

<img src="docs/images/promo-practice.webp" alt="分项训练与错题双次销号机制" width="100%">

- **题型拆分自测**：从本机已导入练习卷中按题型单独抽取训练，支持即时核对与限时自测，与整卷记录互不干扰。
- **错题双次销号机制**：答错题目自动进入本机错题本；支持按题型集中重做，**必须连续两次重做答对**才自动归入「已掌握」。

---

### 8. 全景学习看板与平板横屏适配

<img src="docs/images/promo-pages.webp" alt="今日学习首页、题库管理、口语训练台、生词本、词书与学习统计看板" width="100%">

- **多备考目标切换**：侧边栏随时切换 **四级 / 六级 / 考研 / 雅思** 目标视图，首页任务、专项筛选与配套词书自动联动。
- **平板横屏优先**：针对触控笔书写与手势滑动深度调优，安装桌面或平板 PWA 后支持离线使用与本地 JSON/CSV/PDF 备份导出。

<div align="right"><a href="#readme-top">↑ 回到顶部</a></div>

---

## 技术架构

```
浏览器端 (Local-First PWA)
├── React 19 + TypeScript 5.8 + Vite 6 + Tailwind CSS 4
├── 双模式本地练习渲染引擎
│   ├── PDF.js 文档引擎    词级坐标映射、整行无缝高亮、跨页长句拼接、压感手写批注 (src/exam/)
│   └── 双栏机考练习引擎   左右可拖拽分栏阅读/听力/写作计时自测与防剧透核对锁 (src/ielts/)
├── 词汇记忆与开源词典引擎
│   ├── 开源词典与常见义库 ECDICT 词典分片 + 考纲词表 + 语境常见释义懒加载 (public/dict/)
│   ├── 认读闪卡与瞬猜词尺 本句语境义置顶闪卡、拼写/听写强化、2.5D 标记式瞬猜词尺 (src/review/, src/pages/Review.tsx)
│   └── ts-fsrs + 记忆树   FSRS v4 5 级间隔重复调度 + 词根/短语/易混三维图谱 (src/components/MemoryTree.tsx)
├── 听说精练引擎           逐句音频切片、关键词挖空听写、WebAudio 波形跟读录音 (src/studio/, src/pages/)
├── 2.5D 生成式教学 UI     语法脊柱树、逻辑推导图、篇章脉络图、红笔作文精修 (src/exam/AgentVisuals.tsx)
├── Dexie / IndexedDB      本地优先存储作答、笔迹、生词、错题记录与 AI 学习者档案
└── Workbox ServiceWorker  外壳预缓存 + 本地资源按需缓存，离线顺畅可用

服务端 (可选，仅自建 AI 接口代理与多端个人数据同步需要)
├── Nginx                  静态托管与 /api/ 反向代理
└── server/agent_server.py 零第三方依赖 Python 标准库服务，对接任意 OpenAI 兼容模型并自带 /admin 后台
```

---

## 快速开始

环境要求：**Node.js 20+** 与 **Python 3**（`npm run dev` / `npm run build` 会自动运行 Python 脚本导出 Agent 提示词配置；无需启动后端，直接在前端设置里填入自己的模型 API Key 即可运行）。

```bash
git clone https://github.com/luohui1/CETPath.git
cd CETPath
npm install
npm run dev
```

### 本地数据构建与自有资料导入

> [!NOTE]
> 本仓库严格执行**「软件工具与学习资料分离」**：仓库中不提供任何受版权保护的试卷、题库或音频下载。你可以按以下步骤在本地使用开源数据构建词典，并导入个人合法持有的文档。

1. **构建离线开源词典与词根库**
   下载对应开源协议的数据集放入本地 `data/raw/` 目录后运行构建脚本：
   - [ECDICT](https://github.com/skywind3000/ECDICT)（MIT）：放入 `data/raw/ecdict/ecdict.csv`，运行 `npm run build:dict`
   - [OpenEtymology](https://github.com/openetymology/OpenEtymology)（CC BY-SA 4.0）：放入 `data/raw/openetymology/`，运行 `npm run build:roots`
   - [Lexkite confused-words-dataset](https://github.com/lexkiteapp/confused-words-dataset)（CC BY 4.0）：放入 `data/raw/lexkite/confused-words.json`，运行 `python scripts/build_confusables.py`

2. **在本地导入个人合法持有的学习文档（可选）**
   参考 [`docs/试卷数据格式.md`](docs/试卷数据格式.md) 的本地 JSON/PDF 规范，将你个人合法拥有的学习 PDF 或练习文件放入本机 `public/papers/` 等目录（相关数据目录已在 `.gitignore` 中排除，不会提交至 Git），随后运行 `npm run check:papers` 生成本机索引即可在浏览器中打开研习。

<details>
<summary><b>常用本地开发与构建命令（点击展开）</b></summary>

| 命令 / 脚本 | 说明 |
| --- | --- |
| `npm run dev` / `npm run dev:lan` | 启动本地开发服务器 / 暴露局域网地址供平板真机调试 |
| `npm run build` / `npm run build:preview` | 类型检查并构建前端静态包至 `dist/` |
| `npm run build:dict` / `npm run build:roots` | 从开源 ECDICT 生成首字母词典分片 / 从 OpenEtymology 构建词根树 |
| `npm run build:context-phrases` | 构建常见短语与固定词伙识别索引 |
| `npm run check:papers` / `npm run thumbs` | 校验本机导入文档的数据格式并生成本地 `index.json` 与缩略图 |

</details>

### 部署自用 AI 代理与云同步后端（可选）

```bash
python3 server/agent_server.py set-password   # 首次运行：设置 /admin 管理后台密码
python3 server/agent_server.py serve          # 启动轻量后端（默认监听 127.0.0.1:8787）
```

通过 Nginx 将 `/api/agent/`、`/api/auth/`、`/api/sync/`、`/api/admin/` 与 `/admin` 反向代理至 `127.0.0.1:8787`（参考 [`deploy/nginx.conf`](deploy/nginx.conf) 与 [`deploy/yingyu-agent.service`](deploy/yingyu-agent.service)），访问 `/admin` 配置任意 OpenAI 兼容接口（DeepSeek、Gemini、OpenAI、Qwen 等）即可。

> [!WARNING]
> 公网部署个人实例时请务必在 `/admin` 中启用**设备激活码**或在网关层配置访问控制，并且**切勿在公开实例上托管或公开传播任何受版权保护的第三方试题、题库或音频资料**。

---

## 目录结构

```
src/
  pages/        核心页面（首页、本地题库、专项、听力精练、口语训练、AI 图解台、背词、生词本、记忆树、统计…）
  exam/         本地 PDF 研习工作台（词级渲染、无缝高亮、压感手写、答题条、2.5D AI 助教分屏与视觉卡片）
  ielts/        双栏阅读/听力/写作计时练习器与交卷核对模块
  review/       语境常见义置顶闪卡、2.5D 瞬猜词尺、生词原句出处与拼写/听写强化
  studio/       听说精练底层模块（逐句音频裁剪、挖空听写比对、麦克风录音存储）
  components/   通用组件（查词弹窗、三维词根记忆树、热力图、全局目标切换…）
  lib/          核心领域逻辑（IndexedDB、语境与常见义词典、FSRS 调度、跨页分句、Agent 工具链）
  grasso/       Grasso 界面设计令牌系统
server/         零外部依赖 Python 标准库后端（AI 助教流式代理、长期记忆融合、个人账号同步、管理后台）
scripts/        开源词典构建、本地 PDF 词级坐标提取与格式校验脚本
deploy/         Nginx、systemd 与部署参考配置
docs/           架构设计记录与本地文档数据格式规范
```

## 常见问题

<details>
<summary><b>1. 本项目是否提供四六级、考研或雅思历年真题 PDF、题库与听力音频？</b></summary>

**不提供。** 本仓库仅提供开源的纯前端学习工具软件，坚决尊重各考试主办方与出版机构的知识产权，**不内置、不托管、也不通过任何渠道提供任何受版权保护的真题原卷、商业题库或音频文件**。请使用你个人通过合法渠道购买或获取的学习资料，按 [`docs/试卷数据格式.md`](docs/试卷数据格式.md) 在本机自行导入使用。
</details>

<details>
<summary><b>2. 不部署 Python 后端可以使用 AI 助教吗？</b></summary>

可以！在应用内打开「**设置 → Agent 模型**」，直接填入你自己的 OpenAI 兼容接口地址与 API Key（支持 DeepSeek、OpenAI、Gemini、硅基流动等），浏览器会直连你的模型接口完成句子拆解与可视化图解，Key 仅保存在你本机浏览器中。
</details>

<details>
<summary><b>3. 背单词为什么默认只展示语境释义与常见核心释义？</b></summary>

英语高频词往往一词多义，传统词典动辄列出十几个生僻义项反而拖慢反应。系统优先把你在阅读原句里查过的**本句语境释义**和常见核心释义放在最前面，让你看到单词就能迅速反映出核心意思；需要查全义项时点「展开更多词典义项」即可查看。
</details>

<details>
<summary><b>4. 学习记录保存在哪里？换平板或电脑怎么同步？</b></summary>

所有做题记录、手写笔迹、生词进度与 AI 学习者档案默认保存在本机浏览器的 `IndexedDB` 中，可在「设置」页一键导出/导入完整备份文件；若连接了自建后端服务，登录个人账号即可在自己的多台设备间同步记录。
</details>

## 开源数据、致谢与法律声明

- **开源数据致谢**：词典构建脚本支持接入开源词典 [ECDICT](https://github.com/skywind3000/ECDICT) (MIT)、词源库 [OpenEtymology](https://github.com/openetymology/OpenEtymology) (CC BY-SA 4.0) 与易混词数据集 [Lexkite confused-words-dataset](https://github.com/lexkiteapp/confused-words-dataset) (CC BY 4.0)。
- **核心依赖致谢**：[ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)、[PDF.js](https://github.com/mozilla/pdf.js)、[Dexie.js](https://github.com/dexie/Dexie.js)、[perfect-freehand](https://github.com/steveruizok/perfect-freehand)、[Workbox](https://github.com/GoogleChrome/workbox)。
- **社区致谢**：感谢 [LINUX DO](https://linux.do) 社区友友们的反馈与建议。
- **软件开源协议**：本仓库中的原创软件源代码采用 [MIT License](LICENSE) 开源。
- **知识产权与免责声明**：IELTS（雅思）、Cambridge（剑桥）、CET 等相关名称及商标均归其各自权利人所有，本项目与上述机构无任何隶属、合作或官方授权关系。本仓库不包含任何受版权保护的试题、出版物内容或音频资源；用户在本机自行导入的任何资料，其版权均归原权利人所有，仅限个人本机合法学习研究使用，因用户不当传播第三方版权内容所产生的一切法律责任由用户自行承担。

<div align="right"><a href="#readme-top">↑ 回到顶部</a></div>

## Star 历史

<a href="https://star-history.com/#luohui1/CETPath&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=luohui1/CETPath&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=luohui1/CETPath&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=luohui1/CETPath&type=Date" />
  </picture>
</a>

<div align="right"><a href="#readme-top">↑ 回到顶部</a></div>
