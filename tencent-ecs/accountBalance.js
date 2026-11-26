/**
 * ===========================================================================
 *  【严禁用于任何危害性操作】
 *  本脚本仅允许用于你自己拥有或已获得明确书面授权管理的云账号。
 *  严禁未经授权访问或获取他人账号的余额、账单等数据，否则可能触犯
 *  《网络安全法》《数据安全法》《刑法》第 285 / 286 条。
 *  后果由使用者自行承担，作者不承担任何责任，也不提供滥用支持。
 *  无法确认已获授权时，请立即停止使用。
 * ===========================================================================
 */

import tencentcloud from 'tencentcloud-sdk-slim-nodejs'

const BillingClient = tencentcloud.billing.v20180709.Client

const client = new BillingClient({
  credential: {
    secretId: '',
    secretKey: '',
  },
  region: '', // Billing 接口不需要 region
  profile: {
    signMethod: 'TC3-HMAC-SHA256',
    httpProfile: {
      reqMethod: 'POST',
      reqTimeout: 30,
    },
  },
})

client.DescribeAccountBalance({}).then(
  (data) => {
    // 余额单位是“分”，需要除以 100 转为“元”
    const balanceYuan = data.Balance / 100
    const cashYuan = data.CashAccountBalance / 100
    const presentYuan = data.PresentAccountBalance / 100

    console.log(`可用余额: ¥${balanceYuan.toFixed(2)}`)
    console.log(`现金余额: ¥${cashYuan.toFixed(2)}`)
    console.log(`赠送金余额: ¥${presentYuan.toFixed(2)}`)
    console.log('完整返回:', data)
  },
  (err) => {
    console.error('查询余额失败:', err)
  }
)