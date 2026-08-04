# C139 Pulse｜项目赢单周报

C139 Pulse 是一套基于 C139 销售模型的周度商机反馈与赢单判断工具。销售可以按周更新客户信号、关键证据、阻碍和下一步行动，系统据此判断项目走势、风险区间与估算赢单概率。

## 在线访问

- 公网站点：<https://c139-pulse-weekly.wang970311qi.chatgpt.site>
- 手机扫码：

  ![C139 Pulse 访问二维码](public/C139-Pulse-QR.png)

## 主要功能

- 商机总览、Pipeline 金额与加权商机额
- 按周填写 C139 / 3F / 1W 反馈与证据可信度
- 自动判断推进趋势、风险区间和估算赢单概率
- 项目新增、历史周报、阻碍与下一步行动追踪
- Cloudflare D1 持久化存储

## 本地运行

需要 Node.js `>=22.13.0`。

```bash
pnpm install
pnpm run dev
```

浏览器访问 <http://localhost:3000>。

## 构建验证

```bash
pnpm run build
```

项目使用 vinext、React、Drizzle ORM 与 Cloudflare D1。数据库结构和迁移文件位于 `db/` 与 `drizzle/`。

## 说明

页面显示的赢单概率是基于 C139 规则的决策辅助估算，不是统计承诺。积累实际赢单、输单数据后，应按行业、金额和销售周期重新校准模型。
