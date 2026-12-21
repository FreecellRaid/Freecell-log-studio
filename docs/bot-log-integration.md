# 机器人日志链接接入

**Freecell-log-studio**（以下简称“本项目”）支持通过机器人发出的链接自动下载日志并进入编辑。日志的上传与存储仍由机器人原有的日志服务负责；本项目只负责**读取、解析和编辑**，不提供上传接口，也不会将编辑结果回写到原服务。

## 链接约定

使用页面 hash 参数，不需要为静态部署配置额外路由：

```text
https://freecellraid.github.io/Freecell-log-studio/#source=oliva&id=<URL编码后的日志标识>
https://freecellraid.github.io/Freecell-log-studio/#source=url&url=<URL编码后的HTTPS下载地址>&format=standard-adapter
```

### 参数说明

| 参数       | 说明                                                                                      |
| ---------- | ----------------------------------------------------------------------------------------- |
| `source`   | 来源适配器 ID，目前支持 `oliva`、`sealdice`、`suhui`、`url`                               |
| `id`       | 由来源服务解释的日志标识。青果使用完整的 `log_<UUID>_<日志名>`，临时日志包含 `_temp` 后缀 |
| `password` | 海豹日志的读取密码。位于编辑器链接的 hash 中，不写入工程文件                              |
| `url`      | `url` 来源使用的直接下载地址，不是网页预览地址                                            |
| `format`   | 可选的格式 ID。省略时自动识别；明确指定时仍会检查内容是否符合格式                         |

> **注意**：参数值必须逐项编码，不能把整个链接一起编码。

JavaScript 可使用 `URLSearchParams`。Python 示例如下：

```python
from urllib.parse import urlencode

download_url = "https://your-log-service.example/logs/session.json"
params = urlencode({
    "source": "url",
    "url": download_url,
    "format": "freecell-log-v1",
})
editor_link = "https://freecellraid.github.io/Freecell-log-studio/#" + params
```

### 远程读取限制

默认的 HTTPS 直链来源**不发送浏览器登录凭证**，服务必须允许本项目所在域跨域读取（CORS）。重定向后的服务同样需要支持 HTTPS 和 CORS，不能只允许机器人上传而禁止浏览器读取。

当前限制：

- 日志正文下载上限：**32 MiB**；青果元信息单独限制为 **1 MiB**
- 等待响应或连续未收到数据 **30 秒** 后下载超时
- 以上均可通过 `RemoteReadOptions` 调整

服务错误、超时、过期和格式错误会显示在导入窗口中，用户可重试或取消。

## 青果骰子

兼容已有的 `#2-log_…` 链接格式。Logger 仍上传到原来的青果服务器，只需把返回链接前缀改为：

```python
OlivaDiceLogger.data.dataLogPainterUrl = (
    "https://freecellraid.github.io/Freecell-log-studio/#2-"
)
```

可修改 Logger 的配置常量，或使用独立的 [OlivaDiceFreecellBridge](https://forum.olivos.run/d/934-log) 桥接插件在 Logger 可用后设置该值。需验证插件加载顺序和重载行为。本项目不包含机器人端插件。

导入流程：

1. 请求青果 `logReader.php?m=metaData&id=…`
2. 检查 `code`
3. 读取 `rawData` 或元信息中的 `redirectDownloadUrl`

青果来源默认指定 `standard-adapter`，因此单条文字消息也可以导入。

## 溯洄骰子

可粘贴溯洄着色器的 `https://logpainter.kokona.tech/?s3=<标识>` 链接，或使用 `#source=suhui&id=<URL编码后的标识>`。编辑器从固定的 dicelogger 存储桶读取标准文本日志。该服务目前未对本项目的 GitHub Pages 域名开放跨域读取。遇到限制时，点击「下载原文」，再点击「选择已下载文件」。本地选择的文件不会绑定远程标识。

## 海豹骰子

「从链接导入」可以直接粘贴原有的：

```text
http://log.weizaima.com/?key=<标识>#<密码>
```

或 HTTPS 链接。本项目只从该地址提取标识和密码，实际下载始终使用 HTTPS：

```text
https://dice-api.weizaima.com/dice/api/load_data?key=<标识>&password=<密码>
```

若要在打开编辑器时自动导入，机器人或桥接插件应将返回链接转换为：

```text
https://freecellraid.github.io/Freecell-log-studio/#source=sealdice&id=<标识>&password=<密码>
```

必须对参数逐项编码。原染色器链接不能仅替换域名，因为标识在 query 中、密码在 hash 中。海豹端是否能通过配置直接改写链接取决于所用版本；本项目没有修改骰子或附带海豹插件。

### 已支持内容

- `client: "SealDice"` 的 Base64 + zlib 压缩 JSON
- 本地或 HTTPS 直链导入的海豹 JSON（`version` 和 `items`）

处理规则：

- JSON 中的秒级 Unix 时间转换为绝对时间
- 昵称、平台账号、原始消息 ID 保留
- `isDice: true` 明确映射为骰子角色，其他角色按昵称推断
- 检定等元信息保存在 `meta.sealdice`
- 正文沿用现有文本清洗规则，包括删除 CQ 码

解压后的内容限制为 **32 MiB**。

_暂不支持：服务器的 `client: "Parquet"` 编码。遇到这种日志会明确提示，可先用 `.log export` 导出的 TXT 文件导入。_

## 文本格式

目前可以显式指定以下 ID：

| ID                    | 格式                     |
| --------------------- | ------------------------ |
| `standard-adapter`    | 大多数骰子的默认导出格式 |
| `qq-adapter`          | 新版 QQ 消息管理器       |
| `legacy-qq-adapter`   | 旧版 QQ 消息管理器       |
| `painted-log-adapter` | 染色器日志               |
| `ccfolia-adapter`     | Ccfolia HTML             |
| `pineapple-adapter`   | 菠萝日志                 |
| `sealchat-adapter`    | SealChat                 |
| `sealdice-json`       | 海豹结构化 JSON          |
| `freecell-log-v1`     | 下述结构化 JSON          |

现有文本适配器继续使用原有清洗规则（包括删除 CQ 码）。结构化 JSON 的正文不经过文本格式的 CQ/HTML 清洗，但显示仍使用编辑器现有的安全文本/Markdown 渲染。

> **暂未实现**：图片、语音、引用的专门展示。

## 结构化 JSON 协议 v1

第三方机器人可以直接输出消息数组，避免依赖文本正则。此协议与本项目的工程 JSON 独立；远程来源不会触发工程文件替换工作区。

```json
{
    "schema": "freecell-log",
    "version": 1,
    "name": "调查记录",
    "messages": [
        {
            "id": "platform-message-001",
            "playerName": "调查员",
            "account": "123456",
            "time": "2026-10-09T20:00:00+08:00",
            "content": "推开房门。",
            "role": "pl",
            "isOoc": false,
            "isCommand": false,
            "note": "主频道",
            "meta": { "channel": "main" }
        }
    ]
}
```

### 字段说明

顶层字段

- 必需：`schema`、`version`、`messages`
- 可选：`name`

消息字段

- 必需：字符串 `content`。空正文会跳过；整份日志没有可导入消息则报错
- 可选：`id`、`playerName`、`account`、`note`，必须是字符串
- 可选：`time`。提供时必须是包含 `Z` 或时区偏移的 ISO 日期时间；省略时使用导入时间
- 可选：`role`。可选值：`gm`、`pl`、`ob`、`bot`、`npc`、`unknown`；省略时按昵称推断
- 可选：`isOoc`、`isCommand`，必须是布尔值。提供的值优先于正文推断
- 可选：`meta`，必须是 JSON 对象

### 数据保留与去重

平台消息 `id` 保存在 `originalMessageId`，本项目另外生成自己的内部消息 ID。来源标识、原始消息 ID 和元信息随工程保存，并保留在撤销/重做中。旧版工程文件仍可读取。

同一来源和日志标识在当前工作区**只导入一次**，重复打开会聚焦已有文档，保留编辑内容。如果希望重新获取更新后的临时日志，先删除当前工作区中的对应文档再导入。

## 增加特殊日志服务

1. 在 `src/io/import/sources/` 实现 `LogSourceAdapter`。
2. 在 `registry.ts` 的 `LOG_SOURCES` 中注册唯一 ID。
3. 在 `load()` 中校验请求、解析服务元信息，并通过 `context.readText()` 下载，以复用超时、取消、编码检测及大小限制。
4. 返回 `ImportTextEntry`：`name`、`text`、可选 `format`，以及 `source: { provider, id }`。该来源和日志标识组合用于重复导入判断，应保持稳定。
5. 如内容不是现有格式，新增内容适配器；来源服务与内容格式无需一一绑定。
6. 添加服务错误、正常下载、过期或重定向等测试，并让机器人返回 `#source=<新ID>&id=…` 链接。

来源适配器是随应用发布的代码扩展点，不从链接下载或执行第三方插件。若只需提供公开的文本或 JSON 下载地址，直接使用 `url` 来源即可，无需改本项目。
