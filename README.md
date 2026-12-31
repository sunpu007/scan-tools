# scan-tools

一批用于**资产测绘与云资源巡检**的独立小脚本：批量筛域名权重、批量向 ARL 派发扫描任务、核验 EMQX / Sentinel / Seata / WVP 默认口令、识别阿里云 / 腾讯云 AccessKey 归属与权限、巡检云账号下的 ECS/CVM 实例与账单，以及在浏览器里预览公有 OBS 桶中的图片。

每个目录彼此独立、可单独运行，没有统一的 CLI 入口，也不需要部署服务——填好凭证和清单，`node xxx.js`（或浏览器打开文件）就能跑。

---

> # 严禁用于任何危害性操作
>
> **本项目的全部脚本只允许用于「你自己拥有」或「已获得明确书面授权」的目标。**
>
> **严禁将本项目用于任何危害性操作。**任何未经授权的扫描、探测、入侵、提权、控制、数据窃取、篡改或破坏行为均属违法，可能触犯《网络安全法》《数据安全法》《刑法》第二百八十五条、第二百八十六条等规定。**由此产生的一切后果由使用者自行承担，项目作者不承担任何责任，也不提供任何形式的滥用支持。**
>
> **如果你无法确认自己是否已获得授权，请立即停止使用。**

| 绝对禁止 | 允许的前提 |
| --- | --- |
| 扫描、探测任何未授权的第三方资产 | 扫描自己公司/自己名下的资产 |
| 对目标实施入侵、提权、植入、留后门 | 持有书面授权（渗透测试合同、委托书、授权书）的测试 |
| 对未授权设备尝试登录、核验弱口令（`emqx`、`sentinel`、`seata`、`wvp`） | 在 SRC / 众测平台**明确列出的范围**内测试 |
| 遍历、枚举他人对象存储桶（`bucketFileView`） | 查看自己拥有且公开读取的桶 |
| 批量抓取、窃取、倒卖数据或个人信息 | 在授权范围内做内部合规审计 |
| 压测、DDoS、邮件/短信轰炸、恶意刷量 | 查询自己账号的云资源与账单 |
| 绕过授权、隐藏痕迹、规避审计 | 用自己申请的 API Key 做合法数据查询 |
| 将本项目或衍生工具用于上述行为的二次分发 | 学习、研究、内部合规审计 |

---

## 目录

- [严禁用于任何危害性操作](#严禁用于任何危害性操作)
- [它解决什么问题](#它解决什么问题)
- [功能一览](#功能一览)
- [目录结构](#目录结构)
- [环境要求](#环境要求)
- [安装](#安装)
- [快速开始](#快速开始)
- [模块详解](#模块详解)
  - [aizhan：域名权重批量筛查](#aizhan域名权重批量筛查)
  - [arl：ARL 扫描任务批量派发](#arlarl-扫描任务批量派发)
  - [ali-ecs：阿里云资源与订单巡检](#ali-ecs阿里云资源与订单巡检)
  - [tencent-ecs：腾讯云资源与账单巡检](#tencent-ecs腾讯云资源与账单巡检)
  - [emqx：EMQX 默认口令核验](#emqxemqx-默认口令核验)
  - [sentinel：Sentinel 默认口令核验](#sentinelsentinel-默认口令核验)
  - [seata：Seata 默认口令核验](#seataseata-默认口令核验)
  - [wvp：WVP 默认口令核验](#wvpwvp-默认口令核验)
  - [bucketFileView：OBS 图片预览](#bucketfileviewobs-图片预览)
- [凭证管理](#凭证管理)
- [并发、限速与配额](#并发限速与配额)
- [安全与合规](#安全与合规)
- [已知限制](#已知限制)
- [FAQ](#faq)
- [License](#license)

---

## 它解决什么问题

安全与资产盘点工作中，最耗时的往往不是扫描本身，而是**扫描之前的准备工作**：

| 痛点 | 本项目的做法 |
| --- | --- |
| 拿到几千个域名，不知道哪些值得优先扫 | `aizhan` 按百度/移动权重、Google PR 三条线批量打分，只留下"有流量"的目标 |
| 手动在 ARL 里一个个建任务，点几百次鼠标 | `arl` 读清单自动建任务，并做**本地 + 远程双重去重**，可反复续跑 |
| 多个云账号、多个地域的机器散落各处，资产不清 | `ali-ecs` / `tencent-ecs` 拉全地域实例清单，跨地域一次性汇总 |
| 续费/到期失控，账单说不清 | `order.ts` 把订单和实例对账；腾讯云脚本直出余额与订单明细 |
| 收到一个来源不明的 AK，想先确认它属于谁 | 阿里云 `sms.ts` / `identity.ts`、腾讯云 `ListAttachedUserPolicies.js` 用 STS `GetCallerIdentity` 回显身份；后者还会列出子账号关联策略 |
| 资产表里有一批 EMQX 管理端口，想确认是否仍用默认口令 | `emqx` 逐条请求 v5/v4/v3 登录接口，分别输出成功与失败清单 |
| 同样有一批 Sentinel 管理端口 | `sentinel` 用相同清单格式请求 `/auth/login`，核验 `sentinel/sentinel` |
| 还有 Seata 控制台端口 | `seata` 请求 `/api/v1/auth/login`，核验 `seata/seata` |
| 还有 WVP（GB28181 视频平台）管理端口 | `wvp` 请求 `/api/user/login`，核验 `admin` 与脚本中写死的默认口令 |
| 公有 OBS 桶里全是对象Key，看不出哪些是图片 | `bucketFileView` 拉桶列表 XML，按扩展名过滤并生成缩略图墙 |

---

## 功能一览

| 模块 | 文件 | 语言 | 能力 | 外部依赖 |
| --- | --- | --- | --- | --- |
| `aizhan` | `index.js` | JS (CJS) | 域名权重批量查询 + 阈值筛选 + TXT 结果落盘 | 无（Node 18+ 原生 `fetch`） |
| `arl` | `arl.js` | JS (CJS) | ARL 任务批量创建、历史去重 | `axios` |
| `ali-ecs` | `src/client.ts` | TypeScript | 阿里云 19 个地域 ECS 实例清单 | 阿里云 ECS SDK |
| `ali-ecs` | `src/order.ts` | TypeScript | 阿里云实例 × 订单对账（近 90 天） | 阿里云 ECS + BSS SDK |
| `ali-ecs` | `src/sms.ts` | TypeScript (CJS) | 旧版 AccessKey 校验（STS） | 阿里云 STS SDK |
| `ali-ecs` | `src/identity.ts` | TypeScript (ESM) | AK 身份识别：主账号 / RAM 用户 / 角色 | 阿里云 STS SDK |
| `ali-ecs` | `src/aksk.ts` | TypeScript | 凭证集中配置（所有 ali-ecs 脚本共用） | 无 |
| `tencent-ecs` | `instances.js` | JS (ESM) | 腾讯云全地域 CVM 实例清单 | `tencentcloud-sdk-slim-nodejs` |
| `tencent-ecs` | `accountBalance.js` | JS (ESM) | 账户余额（可用/现金/赠送金） | 同上 |
| `tencent-ecs` | `dealsByCond.js` | JS (ESM) | 按时间段查订单明细 | 同上 |
| `tencent-ecs` | `ListAttachedUserPolicies.js` | JS (CJS) | STS 识别 UIN + CAM 查询关联策略 | `tencentcloud-sdk-nodejs-sts/cam`（需另装） |
| `tencent-ecs` | `aksk.js` | JS (ESM) | 凭证集中配置（所有 tencent-ecs 脚本共用） | 无 |
| `emqx` | `index.js` | JS (CJS) | EMQX 管理接口默认口令核验（v5 / v4 / v3） | `axios` |
| `sentinel` | `index.js` | JS (CJS) | Sentinel 默认口令核验（`/auth/login`） | `axios` |
| `seata` | `index.js` | JS (CJS) | Seata 默认口令核验（`/api/v1/auth/login`） | `axios` |
| `wvp` | `index.js` | JS (CJS) | WVP 默认口令核验（`/api/user/login`） | `axios` |
| `bucketFileView` | `obs.html` | 纯前端 HTML | 公有 OBS 桶对象列举 + 图片缩略图预览 | 无（浏览器原生 `fetch`） |

> 根 `package.json` 中的 `@huaweicloud/huaweicloud-sdk-*`、`tencentcloud-sdk-nodejs-cvm/vpc` 目前**没有脚本引用**，是预留依赖，详见[安装](#安装)。

---

## 目录结构

```
scan-tools/
├── aizhan/
│   ├── index.js              # 域名权重筛查（API + HTML 双通道）
│   ├── urls.json             # 域名清单输入（数组或 { domains: [...] }）
│   └── result.txt            # 运行后生成：全量结果 + 命中结果两张文本表
├── arl/
│   ├── arl.js                # ARL 任务批量派发
│   ├── url.json              # 任务清单输入（需自建）
│   └── history.txt           # 运行历史，用于去重（自动写入）
├── ali-ecs/
│   ├── src/
│   │   ├── client.ts         # 实例清单（19 个地域）
│   │   ├── order.ts          # 实例 + 订单对账
│   │   ├── sms.ts            # 旧版 AK 校验（CJS 写法）
│   │   ├── identity.ts       # AK 身份识别（ESM 写法）
│   │   └── aksk.ts           # 凭证集中配置：accessKeyId / accessKeySecret
│   ├── package.json
│   └── tsconfig.json         # tsc 编译到 dist/
├── tencent-ecs/
│   ├── instances.js          # 全地域 CVM 实例清单
│   ├── accountBalance.js     # 账户余额
│   ├── dealsByCond.js        # 订单明细
│   ├── ListAttachedUserPolicies.js  # STS 身份 + CAM 关联策略
│   ├── aksk.js               # 凭证集中配置：secretId / secretKey
│   └── package.json
├── emqx/
│   ├── index.js              # 默认口令核验脚本
│   ├── assets.csv            # 目标清单（IP, 端口, 域名, url, ...）
│   ├── weak-pwd.txt          # 运行后生成：核验成功的目标
│   └── err-pwd.txt           # 运行后生成：核验失败的目标
├── sentinel/
│   ├── index.js              # Sentinel 默认口令核验（结构与 emqx 相同）
│   ├── assets.csv            # 目标清单，表头与 emqx/assets.csv 一致
│   ├── weak-pwd.txt          # 运行后生成：核验成功的目标
│   └── err-pwd.txt           # 运行后生成：核验失败的目标
├── seata/
│   ├── index.js              # Seata 默认口令核验（结构与 emqx 相同）
│   ├── assets.csv            # 目标清单，表头与 emqx/assets.csv 一致
│   ├── weak-pwd.txt          # 运行后生成：核验成功的目标
│   └── err-pwd.txt           # 运行后生成：核验失败的目标
├── wvp/
│   ├── index.js              # WVP 默认口令核验（结构与 emqx 相同）
│   ├── assets.csv            # 目标清单，表头与 emqx/assets.csv 一致
│   ├── weak-pwd.txt          # 运行后生成：核验成功的目标
│   └── err-pwd.txt           # 运行后生成：核验失败的目标
├── bucketFileView/
│   └── obs.html              # 单文件 OBS 图片预览页，浏览器直接打开
├── package.json              # 根依赖
├── pnpm-workspace.yaml
└── README.md
```

---

## 环境要求

- **Node.js 18+**（`aizhan` 依赖全局 `fetch`）
- 建议 **Node.js 22+**：`tencent-ecs/*.js` 使用 ESM `import` 语法，但 `tencent-ecs/package.json` 未声明 `"type": "module"`，Node 22 的语法自动探测可直接运行；在 18/20 上需补 `"type": "module"` 或改名为 `.mjs`。
- **pnpm**（仓库声明 `packageManager: pnpm@12.18.0`，用 npm / yarn 也能装）
- **浏览器**（仅 `bucketFileView`）：需要支持 `fetch` / `DOMParser` / `getElementsByTagNameNS` 的现代浏览器；桶需允许跨域读取（CORS），否则列表或图片加载会失败
- 阿里云模块需 `tsc` 编译，产物在 `ali-ecs/dist/`（已被 `.gitignore` 忽略）
- `tencent-ecs/ListAttachedUserPolicies.js` 额外需要 `tencentcloud-sdk-nodejs-sts` 与 `tencentcloud-sdk-nodejs-cam`，**未写入 `package.json`**，需自行安装；该文件是 CJS `require` 加载 ESM 形式的 `aksk.js`，建议 Node 22.12+

---

## 安装

根目录安装（`aizhan` 零依赖；`arl`、`emqx`、`sentinel`、`seata`、`wvp`、`tencent-ecs` 复用根依赖）：

```bash
pnpm install
```

`ali-ecs` 带有独立的 `package.json` 与 lock 文件，若需运行 TypeScript 模块，再装一次：

```bash
cd ali-ecs && pnpm install && cd ..
```

**依赖说明**：

- 根 `package.json` 还包含 `@huaweicloud/huaweicloud-sdk-core/ecs/iam/vpc` 与 `tencentcloud-sdk-nodejs-cvm/vpc`，仓库中**暂无脚本引用**它们（`bucketFileView` 是纯前端页面，不调用 SDK），属于预留依赖；不需要的话可以删掉以加快安装。
- 若要运行腾讯云身份/策略脚本，再装两个未写入清单的依赖：`pnpm add tencentcloud-sdk-nodejs-sts tencentcloud-sdk-nodejs-cam`。
- `pnpm-workspace.yaml` 中的 `allowBuilds` 目前仍是占位文本，若安装时 `@alicloud/openapi-core` 的构建脚本被 pnpm 拦截，需把该值改为 `true`（或 `false`）后再安装。

---

## 快速开始

| 目标 | 命令 |
| --- | --- |
| 筛域名权重 | 填 `aizhan/index.js` 顶部的 `AIZHAN_PRIVATE_KEY`，在 `aizhan/urls.json` 写域名数组 → `node aizhan/index.js`，结果见 `aizhan/result.txt` |
| 批量建 ARL 任务 | 准备 `arl/url.json`，填 `TOKEN` → `node arl/arl.js` |
| 阿里云实例清单 | 填 `ali-ecs/src/aksk.ts` → `cd ali-ecs && npx tsc && node dist/client.js` |
| 阿里云实例×订单对账 | 同上，运行 `node dist/order.js` |
| 校验 AK（旧版） | 同上，运行 `node dist/sms.js` |
| 识别 AK 身份（新版） | 同上，运行 `node dist/identity.js` |
| 腾讯云实例清单 | 填 `tencent-ecs/aksk.js` → `node tencent-ecs/instances.js` |
| 腾讯云余额 | `node tencent-ecs/accountBalance.js` |
| 腾讯云订单 | `node tencent-ecs/dealsByCond.js` |
| 腾讯云身份 + 关联策略 | 装好 sts/cam SDK 后 `node tencent-ecs/ListAttachedUserPolicies.js` |
| EMQX 口令核验 | 从奇安信全球鹰导出 `assets.csv`（默认字段 + `url` / `备案单位` / `注册机构`）→ `node emqx/index.js`，结果写入 `weak-pwd.txt` / `err-pwd.txt` |
| Sentinel 口令核验 | 按同样表头准备 `sentinel/assets.csv` → `node sentinel/index.js`，结果写入 `weak-pwd.txt` / `err-pwd.txt` |
| Seata 口令核验 | 按同样表头准备 `seata/assets.csv` → `node seata/index.js`，结果写入 `weak-pwd.txt` / `err-pwd.txt` |
| WVP 口令核验 | 按同样表头准备 `wvp/assets.csv` → `node wvp/index.js`，结果写入 `weak-pwd.txt` / `err-pwd.txt` |
| OBS 图片预览 | 改 `bucketFileView/obs.html` 里的 `BUCKET` → 浏览器直接打开该文件 |

> 云脚本的凭证已集中到 `ali-ecs/src/aksk.ts` 与 `tencent-ecs/aksk.js`（见[凭证管理](#凭证管理)）。跑之前先填成自己的，别把带 AK 的文件提交上去。
>
> `arl`、`emqx`、`sentinel`、`seata` 与 `wvp` 会向目标发起主动请求，**运行前必须确认目标已获授权**。

---

## 模块详解

### aizhan：域名权重批量筛查

**目标**：从一堆域名里挑出"有真实流量"的，作为后续扫描的优先目标。

**双通道设计**——因为爱站的两个数据源各有短板：结构化 API 只给百度/移动权重，Google PR 只能从详情页 HTML 里抠。

```mermaid
flowchart TD
    A["urls.json 主域名清单"] --> B["buildQueryList<br/>展开 main 与 www"]
    B --> C["通道一：爱站 API"]
    B --> D["通道二：HTML 详情页"]

    C --> C1["apistore.aizhan.com/baidurank/siteinfos 私钥<br/>domains 参数以 | 分隔，每批 50 个，批间 500ms"]
    C1 --> C2["解析 data.success 的 pc_br 与 m_br"]

    D --> D1["www.aizhan.com/cha 域名 详情页<br/>逐个抓取，间隔 3~6s 随机"]
    D1 --> D2["正则定位 img 标签<br/>src 含 /pr/ 且 alt 为数字"]

    C2 --> E["按主域名聚合 main 与 www 两条记录"]
    D2 --> E
    E --> F{"任一满足即命中<br/>百度≥1 或 移动≥1 或 谷歌PR≥3"}
    F -->|命中| G["权重 = 1，输出表格与 result.txt"]
    F -->|未命中| H["仅保留在明细表中"]
```

**判定规则**（`main` 与 `www` 任一命中即算通过）：

- 百度权重 ≥ 1
- 移动权重 ≥ 1
- Google PR ≥ 3

**配置项**（`aizhan/index.js` 顶部）：

| 常量 | 说明 | 默认 |
| --- | --- | --- |
| `AIZHAN_PRIVATE_KEY` | 爱站 API 私钥（[apistore.aizhan.com](https://apistore.aizhan.com/) 申请） | 空，必填 |
| `URLS_FILE` | 域名清单路径 | `aizhan/urls.json` |
| `RESULT_FILE` | 结果输出路径 | `aizhan/result.txt` |
| `API_BATCH_SIZE` | 单次 API 请求的域名数 | 50 |
| `HTML_DELAY_MIN/MAX` | HTML 抓取随机间隔（毫秒） | 3000 / 6000 |

**输入 `aizhan/urls.json`**：支持两种格式，域名无需带 `www.`（脚本会自动展开）：

```json
["example.com", "foo.cn"]
```

```json
{ "domains": ["example.com", "foo.cn"] }
```

读取时会 `trim()` 并过滤空值。

**输出**：

1. 控制台 `console.table` 打印全量结果（含未命中项，便于排查）；
2. 控制台 `console.table` 打印命中域名及 `命中项`（如 `主域名(百度>=1); www(谷歌>=3)`）；
3. 写入 `aizhan/result.txt`：两张纯文本表格（全部结果 + 命中结果），每次运行覆盖，Node 环境即可使用，不依赖浏览器。

**实现细节**：

- API 业务码 `200000` 视为成功，非该码整批计入失败；API 未返回的域名同样计入 `failed`。
- 单条 HTML 失败不影响整体，该域名 PR 记为 `null`，仍参与百度/移动判定。
- 异常信息保留 HTTP 状态码，便于区分封禁与网络问题。
- 私钥为空字符串或 `YOUR_PRIVATE_KEY_HERE` 都会直接提示并退出，不会发出请求。

---

### arl：ARL 扫描任务批量派发

面向 [ARL](https://github.com/TophantTechnology/ARL)（灯塔）的批量建任务脚本：给它一份"单位名 + 域名"清单，它会按固定策略一次性打满。

> **该模块会发起主动扫描，严禁对未授权目标使用。** 详见[严禁用于任何危害性操作](#严禁用于任何危害性操作)。脚本启动时也会打印同样的授权提示。

**输入 `arl/url.json`**：**直接粘贴域名备案管理系统查询结果中的 `list` 节点内容**即可，无需裁剪字段。

```json
[
  {
    "contentTypeName": "",
    "domain": "example.com",
    "domainId": 110000250920,
    "leaderName": "",
    "limitAccess": "",
    "mainId": 3978547,
    "mainLicence": "京ICP备00000000号",
    "natureName": "企业",
    "serviceId": 0,
    "serviceLicence": "京ICP备00000000号-20",
    "unitName": "某某科技有限公司",
    "updateRecordTime": "2019-11-20 17:35:01"
  }
]
```

脚本只消费其中两个字段，其余字段会被忽略：

| 字段 | 用途 |
| --- | --- |
| `unitName` | 任务名（`name`），同时用于本地 `history.txt` 去重 |
| `domain` | 扫描目标（`target`） |

> 注意：`url.json` 必须是**顶层的 JSON 数组**，不是 `{ "list": [...] }` 包装对象。备案系统完整响应通常是 `{ code, msg, data: { list: [...] } }`，请只取 `list` 的值。


**去重是双层的**——这是脚本的核心逻辑：

```mermaid
flowchart TD
    A["url.json.shift 取一条任务"] --> B{"任务为空?"}
    B -->|是| Z["结束"]
    B -->|否| C{"history.txt 里存在 name-target ?"}
    C -->|存在| A
    C -->|不存在| D{"远程 ARL 已存在<br/>同名同 target 任务?"}
    D -->|已存在| A
    D -->|不存在| E["POST /api/task/ 创建任务"]
    E --> F{"code 是否为 200"}
    F -->|是| G["追加 name-target 到 history.txt"]
    G --> A
    F -->|否| H["warn 打印返回 message"]
    H --> A
```

- **本地去重**：`history.txt` 每行 `单位名-域名`，创建成功后 `appendFileSync` 追加，天然支持断点续跑。
- **远程去重**：`GET /api/task?name=&target=` 带 `token` 头，`total >= 1` 且 `items` 中能精确匹配 `target` 才认为存在——避免换机器重跑时重复建任务。

**扫描策略**（`createTask` 中固定开启，按需改）：

```js
domain_brute: true,  domain_brute_type: 'big',   // 大字典子域爆破
port_scan:   true,  port_scan_type:  'all',      // 全端口
service_detection: true, os_detection: true,     // 服务/系统识别
ssl_cert: true, alt_dns: true, dns_query_plugin: true,
arl_search: true, search_engines: true, site_spider: true,
site_identify: true, findvhost: true, file_leak: true,
web_info_hunter: true, skip_scan_cdn_ip: true,
site_capture: false, nuclei_scan: false           // 默认关闭，按需开
```

**配置项**：

| 常量 | 说明 |
| --- | --- |
| `POSTURL` | ARL 建任务地址，默认占位 `https://domain/api/task/`，改成你的 ARL 域名 |
| `TOKEN` | ARL 登录后 cookie 中的 token |
| `taskIsExist` 内的 URL | 默认 `http://arl.myjerry.cn/api/task`，同样需替换 |

> `site_capture`（站点截图）和 `nuclei_scan` 默认关闭：前者依赖浏览器环境较慢，后者噪音大、建议确认资产后再单独跑。

---

### ali-ecs：阿里云资源与订单巡检

四个独立入口均为 TypeScript，`tsc` 编译后运行 `dist/` 下的产物；所有入口统一从 `src/aksk.ts` 读取 `accessKeyId` / `accessKeySecret`，连接与读超时均为 5 秒。

**`client.ts` — 实例清单**

遍历 **19 个地域**：国内 10 个（杭州、上海、青岛、北京、张家口、呼和浩特、深圳、河源、成都、中国香港）+ 海外 9 个（新加坡、曼谷、雅加达、东京、硅谷、弗吉尼亚、法兰克福、伦敦、迪拜）；源码中另有若干注释掉的地域，按需启用。`DescribeInstances` 每页 100 条，打印主机名、实例 ID、CPU、内存、规格、系统、状态；单地域失败只打印错误并继续。

**`order.ts` — 实例 × 订单对账**

逻辑最完整的一个，解决"这台机器属于哪张订单、花了多少钱、什么时候到期"：

1. 先用 BSS `QueryOrders` 拉近 **90 天**全部订单，`NextToken` 翻页，按 `ResourceInstanceId` 建索引 Map；
2. 再逐地域 `DescribeInstances`（同样 `NextToken` 翻页），用 `instanceId` 反查订单；
3. 输出 `计费类型 / 订单号 / 订单金额 / 到期时间`，按量付费或无订单的实例明确标注。

```ts
// 关键点：BSS 端点固定杭州，regionId 与 endpoint 需分别设置
bssConfig.regionId = 'cn-hangzhou';
bssConfig.endpoint = 'business.aliyuncs.com';

// 关键点：DescribeInstancesRequest 必须显式传 regionId
new $ECS.DescribeInstancesRequest({ pageSize: 100, regionId, NextToken: ecsNextToken });
```

**`sms.ts` — 旧版 AccessKey 校验（CJS）**

> 文件名与内容不符（历史遗留），实际做的是 **STS 身份校验**。新脚本请用 `identity.ts`。

调用 `sts.aliyuncs.com` 的 `GetCallerIdentity`，成功打印 `AccountId / Arn / UserId`，失败输出 `error.code` 与 `error.message`。因 `aksk.ts` 是 ESM 默认导出，此处用 `require('./aksk').default` 取值。

**`identity.ts` — AK 身份识别（推荐）**

同样调用 STS `GetCallerIdentity`，但以 ESM 写法输出更完整：`identityType`（`Account` / `RAMUser` / `AssumedRoleUser`）、`accountId`、`principalId`、`userId`、`arn`，并给出"主账号 / RAM 用户 / 角色临时凭证"的结论。

**`aksk.ts` — 凭证集中配置**

```ts
export default {
  accessKeyId: '',
  accessKeySecret: '',
}
```

```bash
npx tsc            # 编译到 dist/
node dist/identity.js
node dist/sms.js   # 旧版
```

---

### tencent-ecs：腾讯云资源与账单巡检

三个 ESM 脚本基于 `tencentcloud-sdk-slim-nodejs`（按产品分包的精简 SDK）；新增的 `ListAttachedUserPolicies.js` 是 CJS 脚本，使用完整 SDK。所有脚本统一从 `aksk.js` 读取 `secretId` / `secretKey`，签名方式为 `TC3-HMAC-SHA256`，请求超时 30 秒。

**`instances.js` — 全地域实例清单**

先用广州地域的 client 调 `DescribeRegions` 拿全量地域，再对每个地域并发 `DescribeInstances`，用 `Promise.allSettled` 保证**单地域失败不影响整体**；结果逐条打印 `实例ID | 名称 | 状态 | 公网 IP`，失败地域单独打错误。

**`accountBalance.js` — 账户余额**

`DescribeAccountBalance` 返回值单位是**分**，脚本已换算为元：

```js
const balanceYuan = data.Balance / 100               // 可用余额
const cashYuan    = data.CashAccountBalance / 100    // 现金余额
const presentYuan = data.PresentAccountBalance / 100 // 赠送金余额
```

**`dealsByCond.js` — 订单明细**

`DescribeDealsByCond` 按 `StartTime/EndTime` 查订单，`Limit/Offset` 翻页，输出产品名、子产品、状态、金额、下单时间。注释里留了 `Status: 4`（只看已发货）的开关。

```js
client.DescribeDealsByCond({
  StartTime: '2026-08-01 00:00:00',
  EndTime:   '2026-12-11 00:00:00',
  Limit: 20, Offset: 0,
})
```

**`ListAttachedUserPolicies.js` — 身份与关联策略**

两步查询：先用 STS 的 `GetCallerIdentity` 拿 `PrincipalId` / `AccountId`，判断是主账号还是子账号；再用 CAM 的 `ListAttachedUserAllPolicies` 查该 UIN 关联的策略（含用户组继承），打印策略名、类型（自定义 / 预设）与来源。

```js
camClient.ListAttachedUserAllPolicies({
  TargetUin: Number(myUin), // 接口要求整数
  Page: 1,
  Rp: 200,                  // 每页上限 200；当前只取第一页
  AttachType: 0,            // 直接关联 + 用户组继承
})
```

> 需要 `sts:GetCallerIdentity` 与 `cam:ListAttachedUserAllPolicies` 权限，且需先安装 `tencentcloud-sdk-nodejs-sts` / `tencentcloud-sdk-nodejs-cam`。

---

### emqx：EMQX 默认口令核验

> **该模块会主动向目标的管理接口发起登录请求，等价于弱口令探测。严禁对未授权目标使用。** 详见[严禁用于任何危害性操作](#严禁用于任何危害性操作)。

**数据来源**：`emqx/index.js` 中的备注说明，`assets.csv` 来自**奇安信全球鹰平台**的导出数据。导出时保留平台默认勾选的字段，并额外勾选 `url`、`备案单位`、`注册机构`。

**输入 `emqx/assets.csv`**：第一行是表头（会被跳过），后续每行按逗号切分，脚本只消费 `IP`、`端口`、`url` 三列（第 3 列"域名"不参与请求），`备案单位`、`注册机构`仅供留档。

```csv
IP,端口,域名,url,备案单位,注册机构
127.0.0.1,18083,example.com,http://example.com:18083,某某有限公司,"Hangzhou Alibaba Advertising Co.,Ltd."
```

> 脚本用 `line.split(',')` 裸切分、不解析 CSV 引号；含逗号的字段（如示例中的注册机构）必须放在 `url` 之后，否则会把 URL 截断。

**核验逻辑**：固定尝试 `admin` / `public` 这一组默认凭据，按版本从新到旧逐级测试，任一成功即停止：

| 版本 | 请求 | 成功判定 |
| --- | --- | --- |
| EMQX 5.x | `POST {url}/api/v5/login` | HTTP 200 且响应含 `token` |
| EMQX 4.x | `POST {url}/api/v4/auth` | HTTP 200 且 `code === 0` |
| EMQX 3.x | `POST {url}/api/v3/auth` | HTTP 200 且 `code === 0` |

**输出**（脚本结束时一次性写入，均为每行一个 URL）：

- `emqx/weak-pwd.txt`：核验通过（存在默认口令）的 URL；
- `emqx/err-pwd.txt`：三条接口都未通过的 URL（含网络失败、非 EMQX 服务等情况，无法区分）。

**关键配置**：

| 位置 | 说明 |
| --- | --- |
| `IS_IP_DEDUPLICATE` | 默认 `false`；改为 `true` 后按 `IP:端口` 跳过重复项 |
| `axios.defaults.timeout` | 10000 ms；`validateStatus` 恒为 `true`，所有 HTTP 状态码都会进入响应判断 |
| `checkUsernameAndPwd` 中的账号口令 | 写死的 `admin` / `public`，如需扩展字典在此处修改 |

> 注意：3.x / 4.x 的 `/auth` 与 5.x 的 `/login` 都是**登录行为**，可能触发目标的登录锁定或告警；请确保有授权并控制目标数量。

---

### sentinel：Sentinel 默认口令核验

> **该模块会主动向目标管理接口发起登录请求，严禁对未授权目标使用。** 详见[严禁用于任何危害性操作](#严禁用于任何危害性操作)。

`sentinel` 是 `emqx` 的同构版本：清单读取、递归推进、IP 去重开关、结果落盘逻辑都一致，差异只在请求目标、凭据和传参方式。

| 项 | `sentinel` | `emqx` |
| --- | --- | --- |
| 请求 | `POST {url}/auth/login` | v5 `/api/v5/login` → v4 `/api/v4/auth` → v3 `/api/v3/auth` |
| 凭据 | `sentinel` / `sentinel` | `admin` / `public` |
| 传参方式 | `params`（拼进 URL 查询字符串） | JSON body |
| 成功判定 | HTTP 200 且 `data.code === 0` | 各版本接口分别判断 `token` / `code === 0` |

**输入 `sentinel/assets.csv`**：表头与 `emqx/assets.csv` 一致（`IP,端口,域名,url,备案单位,注册机构`），脚本同样只消费 `IP`、`端口`、`url`，按逗号裸切分，不解析引号。`emqx` 的清单来源在代码里有备注，**`sentinel` 未注明来源**，请自行确认授权范围。

**输出**：

- `sentinel/weak-pwd.txt`：核验通过的 URL；
- `sentinel/err-pwd.txt`：未通过或请求失败的 URL（两者无法区分）。

**关键配置**：`IS_IP_DEDUPLICATE`（默认 `false`）、`axios.defaults.timeout`（10000 ms）、`validateStatus` 恒为 `true`；凭据写在 `checkUsernameAndPwd` 中。

> 凭据通过 `params` 进入 URL 查询字符串，可能被代理、网关或目标访问日志记录；凭据与目标范围都请在授权测试前确认。

---

### seata：Seata 默认口令核验

> **该模块会主动向目标管理接口发起登录请求，严禁对未授权目标使用。** 详见[严禁用于任何危害性操作](#严禁用于任何危害性操作)。

与 `emqx` / `sentinel` / `wvp` 同构：清单读取、递归推进、IP 去重开关、结果落盘逻辑一致，差异只在请求地址、HTTP 方法与凭据。

四个默认口令核验模块对照：

| 项 | `seata` | `sentinel` | `emqx` | `wvp` |
| --- | --- | --- | --- | --- |
| 请求 | `POST {url}/api/v1/auth/login` | `POST {url}/auth/login` | v5 `/api/v5/login` → v4 `/api/v4/auth` → v3 `/api/v3/auth` | `GET {url}/api/user/login` |
| 凭据 | `seata` / `seata` | `sentinel` / `sentinel` | `admin` / `public` | `admin` / 脚本中写死的默认口令 |
| 传参方式 | JSON body | `params`（URL 查询字符串） | JSON body | `params`（URL 查询字符串） |
| 成功判定 | HTTP 200 且 `data.code == 200`（宽松相等，兼容字符串 `200`） | HTTP 200 且 `data.code === 0` | 各版本分别判断 `token` / `code === 0` | HTTP 200 且 `data.code == 0`（宽松相等） |

**输入 `seata/assets.csv`**：表头与 `emqx/assets.csv` 一致（`IP,端口,域名,url,备案单位,注册机构`），只消费 `IP`、`端口`、`url`，按逗号裸切分；代码未注明清单来源，请自行确认目标在授权范围内。

**输出**：`seata/weak-pwd.txt`（核验通过）与 `seata/err-pwd.txt`（未通过或请求失败，无法区分）。

**关键配置**：`IS_IP_DEDUPLICATE`（默认 `false`）、`axios.defaults.timeout`（10000 ms）、`validateStatus` 恒为 `true`；凭据写在 `checkUsernameAndPwd` 中。

> 与 `emqx` 一样是登录行为，可能触发目标锁定或告警；请确保有授权并控制目标数量。

---

### wvp：WVP 默认口令核验

> **该模块会主动向目标管理接口发起登录请求，严禁对未授权目标使用。** 详见[严禁用于任何危害性操作](#严禁用于任何危害性操作)。

与 `emqx` / `sentinel` / `seata` 同构：清单读取、递归推进、IP 去重开关、结果落盘逻辑一致，差异只在请求地址、HTTP 方法与凭据，四者对照见[seata 章节](#seataseata-默认口令核验)。

- **请求**：`GET {url}/api/user/login`（四个核验脚本中唯一使用 GET 的），账号固定为 `admin`，口令写死在 `checkUsernameAndPwd` 中，通过 `params` 拼进 URL 查询字符串；
- **成功判定**：`status == 200 && data.code == 0`（宽松相等，兼容字符串形式的 `0`）；
- **输入 `wvp/assets.csv`**：表头与 `emqx/assets.csv` 一致（`IP,端口,域名,url,备案单位,注册机构`），只消费 `IP`、`端口`、`url`，按逗号裸切分；代码未注明清单来源，请自行确认目标在授权范围内；
- **输出**：`wvp/weak-pwd.txt`（核验通过）与 `wvp/err-pwd.txt`（未通过或请求失败，无法区分）；
- **关键配置**：`IS_IP_DEDUPLICATE`（默认 `false`）、`axios.defaults.timeout`（10000 ms）、`validateStatus` 恒为 `true`。

> 凭据随 `params` 进入 URL 查询字符串与 GET 请求路径，可能被代理、网关或目标访问日志记录；登录行为也可能触发锁定或告警，测试前请确认授权及日志脱敏策略。

---

### bucketFileView：OBS 图片预览

单文件、纯前端工具：把**公有可读**的华为云 OBS 桶里的图片以缩略图墙的形式展示出来，不需要后端、不需要 AK/SK。

**使用步骤**：

1. 打开 `bucketFileView/obs.html`，把顶部 `BUCKET` 改为桶的访问域名（当前是脱敏占位值）；
2. 用浏览器直接打开该文件（或放到任意静态服务器下）；
3. 页面会展示 `共 N 个对象，其中图片 M 个`，并为每张图片生成卡片（缩略图 / 文件名 / 打开原图）。

**工作流程**：

```mermaid
flowchart TD
    A["GET BUCKET/ 拿 ListBucketResult XML"] --> B["DOMParser 解析<br/>getElementsByTagNameNS 兼容命名空间"]
    B --> C{"返回 Error / AccessDenied ?"}
    C -->|是| Z["页面显示 OBS 错误码"]
    C -->|否| D["提取所有 Contents.Key"]
    D --> E["按扩展名过滤图片<br/>jpg/png/gif/webp/bmp/svg/avif/ico/tiff"]
    E --> F["Key 逐段 encodeURIComponent 后拼对象 URL"]
    F --> G["渲染缩略图卡片；加载失败显示「无法预览」"]
```

**实现细节**：

- 兼容带命名空间的 `ListBucketResult`，用 `getElementsByTagNameNS('*', name)` 取 `Key` / `Code` 等节点；
- 私有桶会在 XML 里返回 `<Error><Code>AccessDenied</Code>...</Error>`，页面直接显示错误码；
- 扩展名过滤不准时可手动启用注释中的 `isImageByHeader()`：对候选对象发 `HEAD` 请求，按 `content-type: image/*` 二次判断（需要桶允许 CORS `HEAD`）；
- 图片 `<img>` 加载失败时替换为"无法预览"占位，不影响其他卡片。

> **仅限自己拥有、且已开启公开读取与 CORS 的桶。** 遍历他人存储桶属于未授权访问，不在本项目允许范围内。

---

## 凭证管理

云脚本的凭证已集中到两个独立文件，各脚本直接引用，**不要把真实密钥提交上去**：

- 阿里云：`ali-ecs/src/aksk.ts` → `accessKeyId` / `accessKeySecret`
- 腾讯云：`tencent-ecs/aksk.js` → `secretId` / `secretKey`（ESM `export default`）

这是为了"复制即用"的临时做法，开源使用请改成环境变量，至少不要提交：

```bash
# .env 已被 .gitignore 忽略
export ALI_AK_ID="..."
export ALI_AK_SECRET="..."
export TENCENT_SECRET_ID="..."
export TENCENT_SECRET_KEY="..."
export ARL_TOKEN="..."
```

```js
const credential = {
  secretId: process.env.TENCENT_SECRET_ID,
  secretKey: process.env.TENCENT_SECRET_KEY,
}
```

**最小权限建议**：

| 用途 | 需要的权限 |
| --- | --- |
| 阿里云实例清单 | `ecs:DescribeInstances` |
| 阿里云订单对账 | 上述 + `bss:QueryOrders` |
| 阿里云 AK 校验（`sms.ts` / `identity.ts`） | `sts:GetCallerIdentity` |
| 腾讯云实例 | `cvm:DescribeInstances`、`cvm:DescribeRegions` |
| 腾讯云账单 | `billing:DescribeAccountBalance`、`billing:DescribeDealsByCond` |
| 腾讯云身份 + 策略 | `sts:GetCallerIdentity`、`cam:ListAttachedUserAllPolicies` |
| ARL 建任务 | ARL 自身 token，不需要云凭证 |
| EMQX 口令核验 | 固定账号 `admin` / 口令 `public`（写在脚本中），不需要云凭证 |
| Sentinel 口令核验 | 固定账号 `sentinel` / 口令 `sentinel`（写在脚本中，经 URL 查询参数发送） |
| Seata 口令核验 | 固定账号 `seata` / 口令 `seata`（写在脚本中，经 JSON body 发送） |
| WVP 口令核验 | 固定账号 `admin` / 脚本中写死的默认口令（经 URL 查询参数发送） |
| OBS 图片预览 | 匿名读取，不需要凭证；私有桶需签名，当前未实现 |

除 ARL 建任务与 EMQX / Sentinel / Seata / WVP 登录核验外全部是**只读接口**，建议使用子账号 + 只读策略，并开启操作审计。

---

## 并发、限速与配额

- **爱站 API**：按调用量计费，`API_BATCH_SIZE = 50` 是单次上限，脚本在批次间固定 `500ms` 间隔；域名很多时注意账户额度。
- **爱站 HTML**：无官方配额，但**反爬敏感**。脚本用 3~6 秒随机间隔 + 浏览器 UA + `Accept-Language` 降低触发风控的概率。这是"能跑通"与"被封 IP"之间的关键参数，**不建议调小**。
- **阿里云 / 腾讯云**：`Describe*` 接口有限流（QPS 级别），本项目调用量（几十次）远低于阈值；若扩展到多账号循环，建议串行并加延时。阿里云脚本连接/读超时均为 5 秒，`client.ts` / `order.ts` 遍历 19 个地域，海外地域延迟更高。
- **腾讯云 CAM**：`ListAttachedUserPolicies.js` 只取策略第一页（`Rp: 200`），策略超过 200 条时需自行翻页。
- **腾讯云并发**：`instances.js` 对所有地域**同时**发起请求（`Promise.allSettled`）。地域数量通常在 20 以内，可接受；若要更保守，改成 `for` 循环 + `await` 即可。
- **EMQX / Sentinel / Seata / WVP**：逐条串行、无间隔也无重试；单条超时 10 秒，目标多时耗时线性增长。缺少限速控制，建议在授权范围内自行加延时，避免触发目标风控或登录锁定。
- **OBS 预览**：一次桶列表请求 + 图片按需加载；大桶首屏渲染较慢。可选的 `HEAD` 二次校验会显著增加请求量，默认关闭。

---

## 安全与合规

> **再重复一次：本项目严禁用于任何危害性操作。**
>
> 完整的使用边界见文档开头的[严禁用于任何危害性操作](#严禁用于任何危害性操作)。如果你只是"想试试能不能扫"，那就不在允许范围内。

**逐模块风险提示**：

| 模块 | 风险动作 | 使用前提 |
| --- | --- | --- |
| `arl` | 子域爆破、全端口扫描、服务识别、漏洞探测（nuclei） | **必须是书面授权的目标**。未授权扫描在中国大陆及其他多数司法辖区均可能构成违法 |
| `aizhan` | 高频抓取第三方站点详情页 | 遵守目标站点 robots 协议与服务条款，保持 3~6s 间隔，勿调小 |
| `ali-ecs` / `tencent-ecs` | 读取云账号资源与账单；识别 AK 归属与关联策略 | 仅限**你本人拥有或被授权管理**的账号；`sms.ts` / `identity.ts` / `ListAttachedUserPolicies.js` 不得用于他人在未授权情况下"试探"凭证或权限 |
| `emqx` | 向管理接口发起登录请求（默认凭据），可能触发锁定或告警 | 仅限自己的设备或**明确书面授权**的测试范围；未授权登录尝试可能违法。清单来自全球鹰等测绘平台，不等于目标已授权，不能因为"平台上有"就直接核验 |
| `sentinel` | 向 `/auth/login` 发起登录请求（`sentinel/sentinel`，凭据在 URL 查询参数中） | 同上，必须书面授权；凭据可能落入访问日志，测试前确认日志与脱敏策略 |
| `seata` | 向 `/api/v1/auth/login` 发起登录请求（`seata/seata`） | 仅限自己的服务或**明确书面授权**的测试范围；未授权登录尝试可能违法 |
| `wvp` | 向 `/api/user/login` 发起 GET 登录请求（`admin` + 默认口令，凭据在 URL 查询参数中） | 同上，必须书面授权；凭据可能落入访问日志，测试前确认日志与脱敏策略 |
| `bucketFileView` | 列举对象存储桶中的 Key（可能包含敏感文件名） | 仅限自己拥有且公开可读的桶；不要遍历他人桶，也不要转发列举结果 |

**其他合规要求**：

- 所有可执行脚本与页面文件的头部都带有「严禁用于任何危害性操作」声明（其中 `arl` 还会在启动时打印授权提示）；二次分发或改写时请保留。
- 仓库中不应出现真实 AK/SK、token、客户域名清单。重点检查 `ali-ecs/src/aksk.ts`、`tencent-ecs/aksk.js`、`arl/url.json`、`urls.json`、`assets.csv`；提交前请清空或加入 `.gitignore`。
- 扫描前建议留存授权证明（授权书、合同、SRC 范围截图），并对自己的操作留痕（时间、目标、参数），便于事后自证合规。
- 发现漏洞后应遵循**负责任披露**：先报给资产所有者，不公开细节、不利用、不交易。
- 因滥用本工具造成的一切直接或间接损失，作者不承担责任，亦不提供任何滥用协助。

---

## 已知限制

如实列出，避免踩坑：

| 位置 | 限制 |
| --- | --- |
| `aizhan` | 爱站 API 单批上限 50，域名上千时耗时以小时计（HTML 通道占大头）；Google PR 依赖详情页 HTML 结构，改版即失效 |
| `aizhan` | 结果固定写入 `aizhan/result.txt` 且每次覆盖，仅纯文本表格，无 CSV / JSON 导出，路径不可配置 |
| `arl` | 通过 `main()` 递归推进队列且**未 await**，清单规模大时存在递归压力，建议改为 `while` 循环 |
| `arl` | 建任务后不轮询任务状态，成功与否只看创建接口返回码 |
| `ali-ecs/client.ts` | 未做 `NextToken` 翻页，单地域**最多只取前 100 台**；`order.ts` 已实现翻页，可参照补齐。地域清单扩到 19 个后耗时相应增加 |
| `ali-ecs/sms.ts` | 文件名与功能不一致（实为 AK 校验）；旧版 CJS 写法，需用 `require('./aksk').default` 读取凭证；新版请用 `identity.ts` |
| `tencent-ecs` | 未声明 `"type": "module"`，低版本 Node 直接运行会报 `Cannot use import statement` |
| `tencent-ecs/ListAttachedUserPolicies.js` | 依赖未写入 `package.json` 的 sts / cam SDK；CJS `require` 加载 ESM 的 `aksk.js` 需 Node 22.12+；策略只取第一页（200 条） |
| `emqx` | 只核验 `admin` / `public` 一组凭据，不是通用弱口令爆破工具；无并发控制、无重试、无进度持久化 |
| `emqx` | `IS_IP_DEDUPLICATE` 默认 `false`，清单中同 `IP:端口` 的重复行会被重复请求；`main()` 递归未 await；CSV 按逗号裸切分、不解析引号，含逗号的字段只能放在 `url` 之后 |
| `sentinel` | 与 `emqx` 同源实现：只核验一组 `sentinel/sentinel`，无并发控制、重试与进度持久化；递归未 await、默认不去重、CSV 裸切分等问题同样存在 |
| `sentinel` | 凭据随 `params` 进入 URL 查询字符串，可能被代理 / 网关 / 访问日志记录；代码未注明清单来源 |
| `seata` | 与 `emqx` 同源实现：只核验一组 `seata/seata`，无并发控制、重试与进度持久化；递归未 await、默认不去重、CSV 裸切分等问题同样存在 |
| `seata` | 成功判定用 `==` 宽松相等（容忍字符串 `200`），边界情况需自行确认；代码未注明清单来源 |
| `wvp` | 与 `emqx` 同源实现：只核验一组 `admin` / 默认口令，无并发控制、重试与进度持久化；递归未 await、默认不去重、CSV 裸切分等问题同样存在 |
| `wvp` | 凭据随 `params` 进入 GET 请求的 URL 查询字符串，可能被代理 / 网关 / 访问日志记录；成功判定用 `==` 宽松相等（容忍字符串 `0`）；代码未注明清单来源 |
| `bucketFileView` | 只读取桶列表第一页（OBS 默认最多 1000 个 Key），未实现 continuation-token 翻页 |
| `bucketFileView` | 私有桶或未配置 CORS 时列表 / 图片会失败；扩展名过滤不等于真实类型，图片识别可能误判 |
| 全局 | 华为云 SDK 与 `tencentcloud-sdk-nodejs-cvm/vpc` 为未使用的预留依赖；`pnpm-workspace.yaml` 的 `allowBuilds` 仍是占位文本 |
| 全局 | 无统一 CLI、无参数解析、无配置文件、无日志落盘；输出仅控制台和少数固定文件 |
| 全局 | 凭证虽已集中，但仍以明文写在两个 `aksk` 文件中；改成环境变量或密钥管理服务需自行改造 |

---

## FAQ

**Q：`aizhan` 报"请先填入爱站 API 私钥"？**
`AIZHAN_PRIVATE_KEY` 仍是空字符串或占位符 `YOUR_PRIVATE_KEY_HERE`，两种情况都会触发提示，请填真实私钥。

**Q：`aizhan` 的谷歌 PR 全是 0 或 null？**
两种可能：爱站详情页结构变化导致正则 `<img src=".../pr/..." alt="N">` 匹配失败；或请求被风控拦截（`HTML HTTP 403`）。先手动打开 `https://www.aizhan.com/cha/example.com/` 确认页面是否正常。

**Q：`aizhan` 的域名清单放哪里？CSV 去哪了？**
域名写在 `aizhan/urls.json`（数组或 `{ "domains": [...] }`），运行后结果写入 `aizhan/result.txt`；原先依赖浏览器的 CSV 下载已移除。

**Q：`arl` 跑了没反应？**
`url.json` 为空数组或空文件时 `shift()` 返回 `undefined`，脚本静默退出。确认文件是顶层 JSON 数组且至少有一条记录（可 `node -e "console.log(require('./arl/url.json').length)"` 自检）。

**Q：云脚本的 AK/SK 填在哪？**
阿里云填 `ali-ecs/src/aksk.ts`，腾讯云填 `tencent-ecs/aksk.js`，两个文件都是 ESM 默认导出；`sms.ts` 这类 CJS 脚本要用 `require('./aksk').default` 取值。提交前记得清空。

**Q：`ListAttachedUserPolicies.js` 报 `Cannot find module`？**
它用的 `tencentcloud-sdk-nodejs-sts`、`tencentcloud-sdk-nodejs-cam` 没写进根 `package.json`，先执行 `pnpm add tencentcloud-sdk-nodejs-sts tencentcloud-sdk-nodejs-cam`；若 `aksk.js` 加载报 ESM 错误，用 Node 22.12+ 运行。

**Q：`sms.ts` 和 `identity.ts` 选哪个？**
功能都是 STS 身份校验：前者是历史 CJS 写法，输出较简略；后者是 ESM 写法，输出 `identityType` / `accountId` / `principalId` 等并给出身份类型结论。新脚本建议使用 `identity.ts`。

**Q：`emqx/assets.csv` 从哪里导出？**
按代码备注，数据来自奇安信全球鹰平台：在导出界面保留默认字段，另外勾选 `url`、`备案单位`、`注册机构`，导出的 CSV 表头应类似 `IP,端口,域名,url,备案单位,注册机构`。注意平台上有记录不等于已获授权，核验前仍需确认目标在授权范围内。

**Q：`emqx/index.js` 跑完两个结果文件都是空的？**
检查 `assets.csv` 第一行是否是表头、每行第 4 列（`url`）是否为可访问的完整地址（含 `http://`），以及前四列是否被未转义的逗号截断。核验通过的 URL 写入 `weak-pwd.txt`，其余（含网络失败）写入 `err-pwd.txt`，控制台也会逐条打印结果。

**Q：`sentinel` 与 `emqx` 有什么区别？**
两者共用清单格式和处理流程；`sentinel` 只请求 `POST {url}/auth/login`，用 `sentinel/sentinel` 且凭据走 URL 查询参数，成功条件是 `data.code === 0`；`emqx` 按版本试三条接口，凭据走 JSON body。

**Q：`seata` 与 `emqx` / `sentinel` 有什么区别？**
三者共用清单格式和处理流程；`seata` 请求 `POST {url}/api/v1/auth/login`，凭据 `seata/seata` 走 JSON body，成功条件是 HTTP 200 且 `code == 200`（宽松相等）；`sentinel` 凭据走 URL 查询参数、判断 `code === 0`；`emqx` 按版本试三条接口。

**Q：`wvp` 与 `emqx` / `sentinel` / `seata` 有什么区别？**
四者共用清单格式和处理流程；`wvp` 是唯一用 `GET` 的，请求 `{url}/api/user/login`，固定账号 `admin` 与脚本中写死的默认口令经 URL 查询参数发送，成功条件是 HTTP 200 且 `code == 0`（宽松相等）。与 `sentinel` 一样凭据可能落入访问日志，测试前确认脱敏策略。

**Q：`bucketFileView` 页面显示 `AccessDenied` 或图片全是"无法预览"？**
`AccessDenied` 说明桶不是公有读；图片加载失败通常是桶未开放 CORS 或对象不是真实图片。确认你有该桶的管理权限，并检查桶的跨域规则是否允许当前页面来源。

**Q：阿里云报 `Forbidden.RAM`？**
子账号缺少对应 `Describe*` / `QueryOrders` 权限，按[最小权限建议](#凭证管理)授权。

**Q：腾讯云余额数字明显偏小？**
接口单位是分，脚本已 `/100`；如果自己改过代码，检查是否漏了换算。

**Q：能商用吗？**
代码以 ISC 协议开源，但**使用行为的合法性由使用者承担**，尤其是 `arl` 的扫描动作与 `emqx` / `sentinel` / `seata` / `wvp` 的登录核验。

---

## License

ISC
