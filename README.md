# 动森岛屿手册

《集合啦！动物森友会》玩家的中文岛屿手册。站点包含花卉培育、博物馆收集、岛民与固定 NPC、K.K. 唱片和料理图鉴，博物馆收集以二级页签提供艺术品、生物图鉴与化石，配种计算器作为花卉培育页内的试算工具，从路线卡或页面入口进入。页面使用 Vue 3 单文件组件，Vue Router 负责 hash 路由，Pinia 保存跨页面筛选与界面状态，构建与工具链由 Vite+ 统一管理。

## 运行

安装 Node.js 22.18+（或 24.11+ / 26+）和 pnpm 12，在本目录执行

```sh
pnpm install
pnpm setup:design
pnpm dev
```

前端工具链使用 Vite+：`pnpm dev` / `pnpm build` / `pnpm preview` 分别调用 `vp dev` / `vp build` / `vp preview`。`pnpm test` 继续跑 node:test，`pnpm exec vp test` 跑 Vitest（目前没有 Vitest 用例）。`pnpm setup:design` 为 Codex 安装固定版本的项目级 Impeccable 技能，已安装时可重复执行。`pnpm build` 生成静态站点到 `dist/`。

## Docker 部署

仓库内的 `Dockerfile`、`docker-compose.yml` 和 `deploy/nginx.conf` 用于容器化部署。构建阶段在 Node 22 中执行 `pnpm build`，运行阶段由 nginx 提供 `dist/` 下的静态文件，容器 80 端口映射到宿主机 8082，并带 `/healthz` 健康检查。

在树莓派的 `~/containers/acnh-island-handbook` 目录执行：

```sh
docker compose up -d --build
```

随后访问 `http://<树莓派地址>:8082`。更新源码后重新执行同一条命令即可重建镜像并重启容器；`docker compose logs -f` 查看日志，`docker compose down` 停止服务。

从开发机同步源码时排除依赖、构建产物和 Git 元数据，构建在容器内完成：

```sh
rsync -az --delete --exclude=.git --exclude=node_modules --exclude=dist \
  --exclude=.agents --exclude=.codex --exclude=.impeccable --exclude='*.log' \
  <项目目录>/ alpha@<树莓派地址>:~/containers/acnh-island-handbook/
```

## 查路线与试算

- 选择花种和目标花色，从商店种子逐步配对。每张卡标明亲本来源、要保留的后代和这一步的概率
- 点击「用这对亲本试算」查看一次成功杂交的完整结果。点击某个花色可展开后代基因型
- 在计算器选择参考路线后，可混合使用种子、该路线的后代、已知基因型与来源未知的花。来源未知时，取所有相符基因型组合的概率范围
- 路线后代的计算以按步骤培育并保留相应花色为前提。同一步需要两株时，概率按分别培育的亲本计算；若基因型已知，克隆株可直接选用原株的基因型
- 金玫瑰路线单列金色浇花壶的使用条件。计算器显示普通杂交的遗传结果

## 数据与素材

「查看基因公式」列出亲本与目标后代的字母基因式。A、B、C、D 是本手册按数据表顺序使用的位点代号，只有玫瑰使用 D。在蓝玫瑰路线的最后一步，两株红玫瑰均为 `Aa Bb Cc dd`（1110），得到 `AA BB CC dd`（2220）的概率为 ¼ × ¼ × ¼ × 1 = 1/64

花色表和商店种子的基因来自 [Aeter 的 Flower Genotypes](https://aiterusawato.github.io/satogu/acnh/flowers/genotypes.html)，步骤参考 [Simple Flower Guide](https://aiterusawato.github.io/satogu/acnh/flowers/simple.html) 和 [Asteriation 蓝玫瑰四步法](https://yuexr.github.io/acnh/bluerose.html)。玫瑰使用四位基因型，其余七种花使用三位基因型

花卉与金色浇花壶图像为 Nintendo 游戏素材，取自社区维护的 [ACNH Images](https://github.com/Norviah/acnh-images)，每张图的原始地址记录在 [素材清单](public/assets/sources.json)。页面所需素材随项目本地提供，并转换为带透明通道的高质量 WebP

## 项目结构

`src/data/` 保存花色表、种子和路线，`src/utils/genetics.js` 计算遗传分布与概率范围。`src/App.vue` 负责站点外壳，`src/router/` 定义 Vue Router 的 hash 路由，`src/views/` 是各功能页面 SFC，`src/components/` 保存共享控件，`src/stores/` 保存 Pinia 的跨页面状态，`src/domain/` 保存游戏规则与本地存档，`src/utils/` 保存通用工具，`src/styles/` 集中存放样式。`src/main.js` 只负责挂载 Vue 应用。路线与计算器共享同一份基因数据

## 生物图鉴与捐赠存档

从顶部进入「博物馆收集」，再切换到「生物图鉴」，可查询 80 种鱼类、80 种昆虫和 40 种海洋生物。初次进入按北半球和本机当前月份展示鱼类。可切换半球、选择月份或全年、指定小时，并点击状态按钮循环查看全部、已捐赠和未捐赠展品

展开「出没详情」可查看该半球的全年月份条、各月时段和捕获条件。跨午夜时段以次日结束时间为界，结束当小时已离开该时段

进度与半球偏好保存在当前网站的浏览器本地存储。通过「捐赠存档」导出 JSON，在另一设备导入，检查预览后确认替换。更换端口或清除网站数据时可使用备份恢复

图鉴使用 [ACNH 数据表](https://github.com/Norviah/animal-crossing/tree/master/json/raw/data) 的两半球逐月记录、游戏简体中文名称和内部 ID。图标原始地址见[生物素材清单](public/assets/critters/sources.json)，本地统一使用 WebP

## 艺术品收集

从顶部进入「博物馆收集」，再切换到「艺术品」，可查询游戏内的 43 件艺术品，包括 30 幅画作和 13 座雕塑。可按名称或原作名搜索，筛选画作和雕塑，并通过状态按钮循环查看全部、已捐赠和未捐赠展品，还能展开对照正品与赝品及鉴别要点

43 件艺术品中有 27 件可能出现赝品，另外 16 件没有赝品版本。页面使用狐利的透明全身素材，并以馆藏进度展示画作和雕塑分别还缺多少件

卡片默认展示中文原名，鼠标长时间停留或触屏长按后原位切换为作品的外文原名，移出后恢复中文。手机可轻点整张卡片切换，捐赠、鉴别和展开详情仍使用各自按钮

「端庄的名画」「俊俏的名画」和「漂亮的名画」各有 2 种赝品变化。详情区会同时标明多版本提示，并列出可观察的差异。蒙娜丽莎对应的「有名的名画」只有 1 种赝品，鉴别点是真品没有明显眉毛

艺术品与生物图鉴共用「博物馆存档」中的同一份收集记录和半球偏好。浏览器会自动保留全部进度，JSON 备份会同时包含鱼类、昆虫、海洋生物和艺术品，旧版生物图鉴存档也能自动迁移

艺术品名称、类别和内部 ID 按 [ACNH 数据表](https://github.com/Norviah/animal-crossing/tree/master/json/raw/data) 核对。图标和画作原图来自 [ACNH CDN](https://acnhcdn.com/)，狐利立绘来自 [Nookipedia](https://nookipedia.com/wiki/Redd)，全部素材的原始地址记录在[艺术品素材清单](public/assets/artworks/sources.json)，本地图片统一为 WebP

## 化石收藏

从顶部进入「博物馆收集」，再切换到「化石」，可查看博物馆需要收藏的 73 件化石。每张卡展示游戏内化石图标、化石组和鉴定后的铃钱售价，可按中文名或英文名搜索，并通过状态按钮循环查看全部、已捐赠和未捐赠的化石

化石名称、内部 ID、化石组和鉴定后售价按 [ACNH 数据表](https://github.com/Norviah/animal-crossing/tree/master/json/raw/data) 核对，图标原始地址记录在[化石素材清单](public/assets/fossils/sources.json)，本地图片统一为 WebP

## K.K. 唱片收藏

从顶部进入「K.K. 唱片」可查看 107 张可收集唱片。每张卡展示游戏专辑封面、中文名、英文名、时长和「已拥有」状态，可按中文名或英文名搜索，并通过状态按钮循环查看全部、已拥有和未拥有的唱片

唱片进度独立保存在当前浏览器，不占用博物馆或艺术品存档。顶部「唱片存档」可导出 JSON 备份，并在另一设备预览记录数后确认恢复。损坏、未知或重复 ID 的备份不会覆盖现有进度

唱片列表和简体中文名来自 [ACNH 数据表](https://github.com/Norviah/animal-crossing/tree/master/json/raw/data)，播放时长按 [Nookipedia 唱片列表](https://nookipedia.com/wiki/Nintendo_Music/Animal_Crossing:_New_Horizons) 核对。专辑封面来自 [ACNH CDN](https://acnhcdn.com/)，K.K. 立绘来自 [Nookipedia](https://nookipedia.com/wiki/K.K._Slider)。全部素材的原始地址记录在[唱片素材清单](public/assets/songs/sources.json)

## 料理图鉴

从顶部进入「料理」可查看 2.0 版本加入的 141 道料理，其中 86 道咸味料理和 55 道甜味料理。可按中文名、英文名或任意食材搜索，并使用带图片的食材列表、类别和排序组合筛选，直接查看完整食谱

每张料理卡以本地 WebP 展示成品图，并在下方列出中文名、英文名、完整食材与数量。料理页顶部的「食材图鉴」入口可进入独立页面，查看配方实际使用的 42 种食材，分为 23 种植物原料、14 种海鲜食材和 5 种基础加工食材，并标出每种食材用于多少道料理

料理、食材和简体中文名来自 [ACNH 数据表](https://github.com/Norviah/animal-crossing/tree/master/json/raw/data)。图片统一转换为本地 WebP，原始地址记录在[料理素材清单](public/assets/cooking/sources.json)，运行 `pnpm sync:cooking` 可重新同步料理与食材素材

## 岛民与固定 NPC

从顶部进入「岛民与 NPC」，可在 417 名岛民和 52 名固定 NPC 之间切换。每位角色分别记录「已相遇」和「已有照片」，两类进度互不影响

「解锁流程」页签分为「岛民相处」与「NPC 解锁」两部分。岛民流程从搬入、每日交谈和送礼讲起，按 30、60、100、150、200、255 点说明互动门槛、照片概率与古乃欣的偏好示例。NPC 流程按本体主线、2.0/3.0 免费更新与快乐家乐园付费 DLC 整理关键里程碑，并可直接跳到对应的固定 NPC 档案

「节日活动/NPC委托」页签收录 12 个重点节日、44 档 Nook Shopping 季节商品和 22 条 NPC 委托流程。节日日期会按本机当前年份自动换算，移动节日、农历节日、星期节日以及南北半球季节都会分别显示

重点活动可按月份筛选，卡片直接列出参与步骤与相关 NPC。Nook Shopping 可按月份和商品类型组合筛选，全年视图展示全部 92 件商品。NPC 委托按特殊来访、岛民日常、季节事件和度假区任务分组，展开后显示完整流程并可跳到对应 NPC 档案

感恩节卡片细分四道料理的基础食材、南北半球差异、隐藏食材与闪光升级奖励。料理和植物原料素材已统一编译为本地 WebP，运行 `pnpm sync:cooking` 可重新同步 86 道咸味料理、55 道甜味料理及 23 种配方中实际使用的植物原料。完整数据与稳定 ID 位于 [料理清单](src/data/cooking.json)，原始图片地址位于[料理素材清单](public/assets/cooking/sources.json)

活动与委托页面只提供查询，不新增完成状态。活动日期、商品档期和委托步骤按 [Nookipedia 活动日历](https://nookipedia.com/wiki/Event/New_Horizons)、[Nook Shopping 季节活动](https://nookipedia.com/wiki/Nook_Shopping_seasonal_event)、[岛民请求](https://nookipedia.com/wiki/Request)、[度假酒店](https://nookipedia.com/wiki/Resort_Hotel)和[快乐家乐园](https://nookipedia.com/wiki/Animal_Crossing%3A_New_Horizons_%E2%80%93_Happy_Home_Paradise)核对

「生日日历」按 12 个月列出全部 417 名岛民的生日，并允许玩家把生日保存在当前浏览器。保存后会显示下一次生日倒计时，当前月份也会出现玩家生日卡

生日页同时整理玩家生日和岛民生日两条庆祝流程，包括派对、生日皮纳塔、纸杯蛋糕、生日系列、包装礼物、次日回礼、同日生日和 K.K. 演出顺延等规则。机制按 [Nookipedia Birthday](https://nookipedia.com/wiki/Birthday) 核对

岛民可按中文名、英文名或口头禅搜索，并可组合种族、性格、性别、爱好、生日月份和进度筛选。固定 NPC 可按名称、职责、地点和进度筛选。首屏使用的社区人气前三名按 [Animal Crossing Portal 人气榜](https://www.animalcrossingportal.com/tier-lists/all-villagers) 更新，当前为玩具熊、雷姆和杰克

中文口头禅来自各角色 Nookipedia 页面的 `zh-phrase` 字段，卡片先显示中文，再以小字保留英文原文。角色种族、性格、爱好、相片、房屋、喜欢的歌曲与官方人物资料来自 [ACNH 数据表](https://github.com/Norviah/animal-crossing/tree/master/json/raw/data)

岛民进度独立保存在当前浏览器。顶部「岛民存档」可导出或导入 JSON，存档使用稳定的角色 ID，并分别保存岛民、固定 NPC 和 Amiibo 角色记录。损坏或重复 ID 的备份会被拒绝，现有进度不会被覆盖。Amiibo 专属角色保留在隐藏地址 `#npc-archive`

运行 `pnpm sync:characters` 可重新同步角色数据、中文翻译、口头禅和本地 WebP 素材。图标、相片和房屋素材共 1,385 张，原始地址记录在[岛民素材清单](public/assets/villagers/sources.json)与[ NPC 素材清单](public/assets/npcs/sources.json)

岛民卡片按每批 30 张自动随滚动加载，首批之后的头像和房屋图使用浏览器懒加载。固定 NPC 详情中的博物馆、机场、服务处、商店、裁缝屋与酒店使用本地保存的游戏地图图标，运行 `pnpm sync:facilities` 可按[设施素材清单](public/assets/facilities/sources.json)重新同步

## 界面设计工具

运行 `pnpm setup:design` 会把固定版本的 Impeccable 安装到本机的 `.agents/skills/impeccable/`。安装结果和 Codex 钩子属于开发工具，不纳入 Git。在本项目的 Codex 对话中可使用 `$impeccable polish` 打磨界面，在 Windows 上运行以下命令可检查页面源码

```powershell
& ./.agents/skills/impeccable/scripts/impeccable.cmd detect src/App.vue src/main.js src/views src/components src/domain src/utils src/styles index.html
```

## 许可

项目代码采用 [MIT 许可证](LICENSE)。游戏名称、角色名称和相关游戏素材的权利归 Nintendo，不包含在 MIT 许可授权范围内
