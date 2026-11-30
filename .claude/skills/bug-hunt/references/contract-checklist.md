# 智能合约审计清单

合约是"AI 筛 + 人工确认"最合适的方向：**源码全公开、能在本地 fork 主网写 PoC 自动验证、单个漏洞赏金高**。

验证方式：用 **Foundry**（`forge test`）写测试复现。fork 主网状态在本地跑，**绝不在主网发真实利用交易**。

```bash
# 本地 fork 主网复现（示例）
forge test --fork-url $RPC_URL --match-test test_exploit -vvvv
```

## 资金 / 会计逻辑（高危高频）
- 份额/汇率计算：首个存款人通胀攻击（ERC4626 vault）？
- 舍入方向：该向下取整的地方向上取整，被反复薅？
- 精度丢失：先除后乘？不同 decimals 代币混算？
- 奖励/利息分发：快照时机错误，可闪电贷进出领奖？

## 访问控制
- 关键函数（mint、withdraw、setOwner、upgrade）缺 `onlyOwner` / 角色校验？
- `initialize` 能被任何人调用 / 能被重复调用？
- 代理合约：实现合约未初始化，被人抢先 init？

## 外部调用 / 重入
- 重入：先转账后改状态（违反 checks-effects-interactions）？
- 只读重入：其他协议在回调期间读到了不一致的状态？
- 跨函数 / 跨合约重入。
- 未检查返回值：`transfer` 返回 false 被忽略？非标准 ERC20（USDT 不返回 bool）？

## 预言机 / 价格操纵
- 用 spot 价格（如 AMM 的 `getReserves`）定价 → 闪电贷可操纵？
- Chainlink：没检查 `updatedAt` 过期、没检查价格 > 0、没处理 L2 sequencer 宕机？
- TWAP 窗口过短？

## 输入 / 签名
- 签名重放：缺 nonce / chainId / 合约地址绑定？
- `ecrecover` 返回 0 地址未校验？签名可延展性？
- 用户可控的 calldata 被用于任意外部调用（`target.call(data)`）？

## 其他
- 拒绝服务：循环遍历无界数组、外部调用失败导致整体 revert（push 而非 pull 支付）？
- 抢跑 (front-running) / 三明治：缺滑点保护、缺 deadline？
- 代币兼容性：fee-on-transfer、rebasing、带回调的 ERC777 代币？
- 升级存储冲突：代理升级后存储槽错位？

---

**分级参考**：能直接偷走/永久锁死用户资金 → Critical/High；需要特殊条件或损失有限 → Medium；最佳实践/Gas → Low/Info（竞赛里通常不给钱或给很少）。

**竞赛提醒**：Code4rena / Sherlock 等会公开历史报告，提交前搜一下同类问题，也可以拿历史报告当学习材料，比看任何教程都有用。
