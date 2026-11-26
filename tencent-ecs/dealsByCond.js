/**
 * ===========================================================================
 *  【严禁用于任何危害性操作】
 *  本脚本仅允许用于你自己拥有或已获得明确书面授权管理的云账号。
 *  严禁未经授权访问或获取他人账号的订单、账单等数据，否则可能触犯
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
  profile: { signMethod: 'TC3-HMAC-SHA256', httpProfile: { reqMethod: 'POST', reqTimeout: 30 } },
})

client.DescribeDealsByCond({
  StartTime: '2026-08-01 00:00:00',
  EndTime: '2026-10-01 00:00:00',
  Limit: 20,
  Offset: 0,
  // Status: 4, // 可选，只看已发货的
}).then(res => {
  console.log('订单总数:', res.TotalCount)
  res.Deals?.forEach(deal => {
    console.log(`${deal.ProductName} | ${deal.SubProductName} | ${deal.Status} | ${deal.TotalCost} | ${deal.CreateTime}`)
  })
}, err => console.error(err))