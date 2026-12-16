# Juice UI 首页艺术方向

2026 年 12 月 16 日

**丝网印刷用于官网的品牌插画。** 橙片演示动作，海岸衬托收件箱。控件、文档示例和安装包保留可以换色的纯色色块。使用者改品牌色、字号或圆角时，无需处理任何油墨纹理。

![首页的丝印橙片、青色叶子与标题 UI that feels alive.](../../apps/bench/public/og.png)

## 在首页试手感

[首页](https://juice.tokenroll.ai/)上方的橙片由 JuiceSpringButton 承载。选择 Snap、Glide、Bounce，分别看短促弹动、横向滑行和抛起落下。再次点击当前档位或橙片可重播，停稳后不再持续绘制。键盘能切换档位。关闭动效时仍能选择参数、操作组件和复制代码。

[动效文档](https://juice.tokenroll.ai/#/docs/provider-optional)中的波形可以暂停和调速。它和首页读取同一组参数。复制给 AI 的配置也跟随选择。

[Juice Mail](https://juice.tokenroll.ai/#mail) 外侧的海岸呼应邮件里的西西里旅行故事。切到 Mobile，桌面收件箱会收窄，露出山脊、村庄和帆船。插画不进入邮件正文。

## 绘制与边界

- [橙片](../../apps/bench/src/playground/citrus-print.ts)把切面、装饰和投影分层。网点的直径控制明暗，固定随机种子让果肉纹理在每次绘制时保持一致。
- [海岸](../../apps/bench/src/mail/images/coast.svg)使用矢量色块和网点。橙、青、暖白和墨黑只定义在插画中。
- 按钮、滑块、数字和进度仍由 Juice 渲染。[组件视觉规范](../../DESIGN.md#visual-language)规定了色彩角色、可替换部件与接触反馈。

## 最初的试板

![丝印试板。橙片、叠印滑块和随导出进度上色的山景。](screen-print.png)

试板里的叠印滑块和山景进度条保留为探索记录。实际首页把网点放在独立插画上，保证数字、刻度和末端反馈始终清楚。
