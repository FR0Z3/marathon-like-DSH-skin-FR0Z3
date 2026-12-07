# marathon-like-dsh-skin-fr0z3（FR0Z3 个人 fork）

给 DeepSeek Harness 做的酸性工业皮肤 —— **个人自用 fork**，基于上游 [yasneg616/marathon-like-deepseek-harness-skin](https://github.com/yasneg616/marathon-like-deepseek-harness-skin)（MIT）。

本 fork 目前的主要目的不是“再加一层特效”，而是：

1. **把现有的完整动效跑顺**（主线程不再被装饰/换肤/重渲染吃掉）；
2. **补齐上游 issue 里确认的 bug**；
3. 少量**只属于这个 fork** 的开关与观感调整，默认不会并入上游。
4. 发现有值得回馈给上游的改动后，会经过筛选之后提交 PR。

- 包名：`marathon-like-dsh-skin-fr0z3` · 版本：`0.32.0-FR0Z3`
- 已实测的环境：DSH `0.2.2-rc.5`（桌面版）· Windows
- 许可证：MIT（与上游一致）

---

## 本 fork 目前主要做了什么

### 1. 性能：把主线程还给动效

| 改动 | 说明 |
|---|---|
| 装饰批次零样式读取 | `prepare()` 只加 `.acid-layered` 类，不再为每个按钮做 `getComputedStyle`（一次全文档重算实测 70–80ms/批）；图层推迟到首次悬停/按下 |
| 转场按帧保底 | 工作区/会话转场按“已绘制帧数”推进，掉帧时**拉长而不是跳过**密文与点阵阶段；带 80% 落后上限，避免拖成数秒 |
| 飞卡行读取合帧 | 悬停卡片监听分组 DOM，但每帧最多读一次、字段不变不重渲染 |
| 样式映射缓存 | 宿主类名动态映射，不依赖写死的哈希 |

### 2. 转场与悬停卡

- 悬停卡片：隐藏态构建遮罩 → 绘制前揭示（**无闪帧**）；卡片颜色作用域到自身工作区色，不再把整个皮肤染色；
- 取消转场时 **120ms 淡出**，连续切换时立即清掉旧图层（修复偶发重叠）；
- **三档停留**：`快` / `标准` （默认标准）/ `慢`，工作区卡片与 LED 翻转使用同一预设。

### 3. 设置（仅此 fork）

设置 → 通用 → **Fork 专属** 分组：

- 提问面板样式：开 / 关；
- 标记动效：外壳心跳 / 卡顿探测 / 原样 SVG；
- 转场停留：快 / 标准 / 慢；
- 卡片打开方式：四列擦除（重） / 淡入（轻）。

### 4. HUD 与模型面板

- OPS 标签改为堆叠式 **`BGD` / `OPS`**；
- OPS 行显示 **`RUNNING·N`**（该工作区正在运行的会话数，本地过滤状态快照，无新增轮询）；
- OPS 行显示 **`RUNNING·N`** 时，会额外在下面补充一行 **`·N S.AGENT(s)`**；
- 有子智能体在跑时，工作区不会误判为 `done`（并跨工作区切换保持）；
- 模型选择与思考强度**拆成两个面板**；模型面板底部保留团队协作区；
- **上游的 MAX 彩蛋原样保留**：滑块、指针指示与 BERSERK canvas 逻辑未改。

### 5. 顺带包含的上游 issue 修复

- **#27** 思考强度选择块悬停特效塌缩成十字；
- **#17** 整页遮罩揭幕被 finish 定时器吞掉；
- **#14** 冷启动侧栏回退经典布局且不自愈；
- 提问卡片“空白行”、选中行可读性、题面样式独立模块。

### 6. 已回馈上游

- **PR #29** `perf(motion): 按需创建按钮装饰图层，移除每批的强制样式重算`（只含观感等价的性能修复）。

---

## 安装

本 fork 通过本地链接安装（开发模式）：

```jsonc
// ~/.dsh/profiles/<profile>/package.json
"marathon-like-dsh-skin-fr0z3": "link:E:/Misc/DSH-Plugin-Coding/GitRepo-AcidSkin"
```

或在插件页安装本地目录。安装后**重启 DSH** 让 host 半边生效；客户端改动刷新页面即可。

> 注意：与 `dsh-workspace-organize` 这类**接管侧栏**的插件会抢同一块地方，目前建议二选一；联动方案在规划中（见下）。

## 开发

```sh
node tools/build.cjs            # 拼出 lib/client.js
node --test tests/*.test.cjs    # 全套测试
```

- 客户端改动：刷新页面即可；
- host 半边（`token-activity-host.js`、`subagents-host.js`、`desktop-icon-host.js`）改动需要**冷启动** DSH。

当前测试口径：**148 pass / 1 skip / 0 fail**。

## 路线图

- [ ] 与 `dsh-workspace-organize` 联动：fork（MIT）只补稳定行属性，AcidSkin 负责外观与悬停卡；
- [ ] 工作区卡片侧栏抽成独立插件（默认卡片模式 + 原生回退开关，仅淡入淡出）；
- [ ] 取消淡出、重叠兜底继续观察。

## 致谢

- 上游作者 [yasneg616](https://github.com/yasneg616) 与所有上游贡献者；
- 上游皮肤的设计、动效与文档是本 fork 的全部基础。
