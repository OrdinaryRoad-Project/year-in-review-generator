# 用 GitHub Pages 发布生成器

[回到 README](../README.md) · [工作流](../.github/workflows/pages.yml) · [构建脚本](../scripts/pages.mjs) · [发布边界测试](../tests/pages.test.mjs)

站点提供在线生成器、可下载的离线版和一份由虚构数据生成的演示。个人年报留在制作人的设备上。用户只想做自己的年报时，无需创建 GitHub 账号或开启 Pages。

## 发布前

仓库简介和主题标签可从 [package.json](../package.json) 的 `description` 与 `keywords` 取用。Gitea 仓库头像使用[方形图](images/repository-avatar.jpg)。GitHub 的 [Social preview](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview) 使用[横版分享图](images/social-preview.jpg)（1280 × 640）。这些仓库设置独立于 Git 提交，跟随源码保存的图片不会自动配置到其他平台。默认图片遵守[素材许可](../THIRD_PARTY_NOTICES.md#默认素材使用许可)。

1. 在 GitHub 上使用一份经过审查的仓库。提交前检查文件、历史记录和作者信息。公开仓库会向读者展示源码和提交历史，站点的三文件清单只限制网站内容。
2. 确认 [examples](../examples) 中的数据、文案、工具名、[素材](../assets/README.md)和[截图](images/)均可公开。检查模板、预编译文件及工作流的变更。构建时会校验示例与离线版是否一致，程序无法判断一段文字是否属于某位真实用户。
3. 确认账号与仓库支持 Pages，且允许 GitHub Actions 和所用的官方操作。GitHub Free 支持公开仓库的 Pages。私有仓库需支持该功能的套餐，如个人账户的 GitHub Pro。**私有仓库生成的网站也可能公开访问**，请按公开站点审核内容。参见 [Pages 可用范围](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) 和 [访问控制](https://docs.github.com/en/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site)。
4. 如果用临时仓库演练，先确认能删除该库。使用独立名称与虚构数据，保留正式仓库。测试后根据记录的所有者、名称和仓库 ID 确认清理目标，删除临时仓库，再核实仓库与站点已下线。

## 首次部署

1. 将项目推送到 GitHub 仓库的 `main` 分支。工作流名称为 **Check and publish Pages**。尚未启用 Pages 时，首次推送会构建和上传站点制品，部署任务跳过。
2. 由管理员打开 **Settings → Pages → Build and deployment**，把 **Source** 选为 **GitHub Actions**。已有分支发布配置的仓库也需要切换来源。只设置来源即可，不必再创建第二份工作流。
3. 打开 **Actions → Check and publish Pages → Run workflow**，选择 `main`，勾选 `deploy` 并运行。也可在设置完成后向 `main` 推送新的提交。
4. 等待 `build` 与 `deploy` 都成功。如 `github-pages` 环境要求批准，先按环境规则审核。打开部署记录里的站点链接，以实际输出的地址为准。

项目站点通常位于 `https://<owner>.github.io/<repository>/`。两条站内链接使用相对路径，支持部署在仓库子路径下。

## 后续触发条件

| 场景 | 构建并上传制品 | 部署 |
| --- | --- | --- |
| 向 `main` 推送，事件中的 `repository.has_pages` 为真 | 是 | 构建成功后自动部署 |
| 向 `main` 推送，Pages 尚未启用或标记缺失 | 是 | 跳过 |
| 在 `main` 手动运行并勾选 `deploy` | 是 | 尝试部署，须已开通 |
| 手动运行时未勾选，或选择其他分支 | 是 | 跳过 |
| 推送到其他分支，或仅打开拉取请求 | 不触发 | 不触发 |

`has_pages` 表示仓库已有站点，不能证明发布来源正确。部署前仍需完成首次设置。工作流限定 GitHub.com，在其他 Git 托管平台请使用下方本地构建方式。

构建任务只申请 `contents: read`。部署任务另申请 `pages: write` 和 `id-token: write`，并依赖成功的构建。工作流使用自动签发的令牌，无需将个人访问令牌写入仓库。团队可为 `main` 和 `github-pages` 环境设置评审与分支保护。详见 [GitHub 自定义 Pages 工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

## 本地复现与验收

使用完整仓库与 Node.js 20 或更新版本。已有最新离线包时，直接运行 `node scripts/pages.mjs` 即可准备站点。修改过源码时，按 [开发步骤](../CONTRIBUTING.md#开发和维护) 重新打包和测试。工作流在 Ubuntu 上使用 Node.js 24、锁定依赖和 Chrome，重建后检查根目录离线版与校验器是否有未提交的差异。

```sh
npm run pages
python -m http.server 8080 --bind 127.0.0.1 --directory _site
```

第二条命令可选，需要 Python 3。访问 [本地首页](http://127.0.0.1:8080/)，用完按 Ctrl+C 停止。仅对 `_site` 启动服务器，避免公开工作目录。

| 文件 | 验收内容 |
| --- | --- |
| `_site/index.html` | 首页显示生成器，预览可滑动，示例可导入 |
| `_site/year-in-review-generator.html` | 从首页下载，与根目录离线版的 SHA-256 一致，断网后可用 |
| `_site/demo/index.html` | 打开 `./demo/`，显示虚构年报，可原位拆信并保存海报 |

构建脚本不接收替代输入路径，不收集 `private/`、`dist/`、测试截图或仓库历史。若 `_site` 中有额外内容、链接或与新版不同的文件，脚本会停止。先检查并移走旧目录，再重建。构建成功后记录三个文件的 SHA-256，上传的 Pages 制品保留期配置为 1 天。此期限与已部署网站的在线时间无关。

## 排错与回退

- **部署显示 Skipped**　核对分支、手动勾选项和 Pages 设置。若刚开启 Pages，可重新手动运行并勾选部署。
- **离线包与源码不一致**　使用锁文件安装依赖，运行 `npm run bundle`，检查后同时提交根目录 HTML 与 `scripts/validators.mjs` 的实际改动。
- **403 或 404**　检查套餐、仓库权限、站点发布来源、Actions 策略与环境保护规则。使用部署记录里的完整地址，保留末尾斜线和仓库名。
- **需要回退**　对导致问题的提交执行经审核的还原，推送到 `main`，确认新的部署成功。需要立即下线时，在 **Settings → Pages** 取消发布，并暂停后续部署。参见 [取消发布说明](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site)。
- **误发敏感资料**　先停止分发并限制访问，撤销暴露的凭据，再检查源文件、历史、构建日志、制品及缓存。已下载的副本无法通过取消发布收回。
