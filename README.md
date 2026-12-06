# Freecell Log Studio

Freecell Log Studio 是用 Vue 3、TypeScript 和 Pinia 编写的跑团（TRPG）日志编辑器，UI 风格参考了 VSCode。它在浏览器中把不同来源的聊天记录解析为文档、场景和消息，支持按角色整理、染色和筛选，再按模板导出文本、HTML 或 Word 文档。

[在线编辑器](https://freecellraid.github.io/Freecell-log-studio/) · [单文件离线版](https://github.com/FreecellRaid/Freecell-log-studio/releases) · [操作手册与快捷键](src/data/helpDocument.md) · [机器人日志接入说明](docs/bot-log-integration.md)

## 预览图

示例日志处理效果：

![preview-1](./docs/preview-1.png)
![preview-2](./docs/preview-2.png)
![preview-3](./docs/preview-3.png)

---

## 本地开发

使用 Node.js 24（与 CI 一致）和 pnpm 11.2.2，在仓库根目录运行：

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开 Vite 在终端打印的本地地址。要走通一次编辑流程，可以导入[标准格式日志样例](tests/fixtures/import/standard-adapter.txt)，编辑一条消息，然后打开导出预览查看结果。

| 命令                | 用途                                            |
| ------------------- | ----------------------------------------------- |
| `pnpm test`         | 用 Vitest 运行完整测试套件                      |
| `pnpm build`        | 先用 vue-tsc 检查类型，再用 Vite 构建到 `dist/` |
| `pnpm build:single` | 生成可直接用浏览器打开的 `dist/index.html`      |
| `pnpm preview`      | 在本地预览已构建的 `dist/`                      |
| `pnpm format`       | 使用 Prettier 格式化整个仓库，会写回文件        |

## 项目结构

1. **导入**　文件、剪贴板和远程来源的日志进入导入流程。[importService.ts](src/io/import/importService.ts) 识别结构化 JSON 或调用文本适配器，得到统一的 `ImportRow`。随后处理图片附件，由 [parser.ts](src/io/import/parser.ts) 将消息按场景组织为文档。模型的三个层级是 `LogDocument → Chunk → Message`。[类型定义](src/types/log.ts)
2. **编辑**　[App.vue](src/App.vue) 根据设备选择桌面或移动视图。界面通过 Pinia 访问工程状态。修改消息、拆分场景等操作集中在 [logCommands.ts](src/stores/project/logCommands.ts)，其编辑流程会捕获撤销快照，并在修改后重新整理文档、场景和消息的索引。
3. **导出**　[useExporter.ts](src/composables/application/useExporter.ts) 读取文档、视图设置和样式规则，由 [flattener.ts](src/io/export/flattener.ts) 生成线性的 `ExportRow`。各[格式适配器](src/io/export/adapters)结合模板与图片资源生成目标文件。排查导出差异时，可以先检查导出行是否正确，再检查对应适配器的输出。

## 按改动定位实现与测试

| 要改什么               | 实现入口                                                                                                                 | 相关测试                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| 支持一种聊天记录格式   | 在[文本适配器](src/io/import/importAdapters.ts)中实现格式识别和行解析，可参考[输入样例](tests/fixtures/import)           | [导入适配器测试](tests/io/import/importAdapters.test.ts)                                         |
| 接入一个远程日志来源   | 实现 [LogSourceAdapter](src/io/import/sources/types.ts)，加入[来源注册表](src/io/import/sources/registry.ts)             | [链接解析](tests/io/import/remoteLink.test.ts)、[远程读取](tests/io/import/remoteReader.test.ts) |
| 修改消息编辑或角色染色 | [工程状态与编辑命令](src/stores/project)、[样式计算](src/editor/styleEngine.ts)                                          | [工程状态测试](tests/stores/project)、[样式规则测试](tests/editor/styleEngine.test.ts)           |
| 调整导出模板或图片输出 | [模板解析](src/io/export/templateParser.ts)、[导出适配器](src/io/export/adapters)                                        | [文本、HTML 和 DOCX 导出测试](tests/io/export)                                                   |
| 修改桌面或移动交互     | 从[视图入口](src/views)找到对应[组件](src/components)，快捷键与拖拽逻辑在[交互 composables](src/composables/interaction) | [交互测试](tests/composables/interaction)、[界面状态测试](tests/stores/ui)                       |

## 工程保存与兼容性

普通日志导入会追加文档。恢复快照和导入工程 JSON 会替换整个工作区。这三种操作都会清空撤销历史。

- **浏览器快照**由用户手动保存和恢复，通过 Dexie 写入 IndexedDB。修改存储结构时需要考虑旧 localStorage 存档的迁移。[存储实现](src/io/storage) · [快照测试](tests/io/storage/projectStorage.test.ts)
- **工程 JSON** 用于备份和跨设备迁移，包含日志、样式规则、工程视图设置和已保存的图片。修改文件格式时，应同时检查 [TypeScript 类型](src/types/projectFile.ts)、[v3 JSON Schema](src/io/storage/schemas/project-v3.schema.json)、[读取与校验逻辑](src/io/storage/projectFile.ts)及[工程文件测试](tests/io/storage/project.test.ts)。
- **导出模板和界面偏好**单独保存在浏览器本地。撤销历史只在当前会话中有效。

## 构建与发布

推送到 `main` 或手动运行 [Pages 工作流](.github/workflows/deploy.yml)会执行常规构建并发布 `dist/`。默认部署路径为 `/Freecell-log-studio/`，部署到域名根目录或其他子路径时需调整 [Vite 配置](vite.config.ts)中的 `base`。

离线版与常规构建共用 `dist/`。在 POSIX shell 中运行 `pnpm build:single`；在 PowerShell 中使用：

```powershell
$env:VITE_SINGLE_FILE = "true"
try { pnpm build } finally { Remove-Item Env:VITE_SINGLE_FILE }
```

手动运行 [Release 工作流](.github/workflows/release.yml)并指定新版本号，会更新包版本、提交改动、创建标签，并将单文件 HTML 上传为 Release 附件。离线版的远程链接导入仍需联网。

## 许可与致谢

项目采用 [MIT 许可证](LICENSE)。感谢 [shiqi](https://github.com/shiqi2021) 对项目的贡献。
