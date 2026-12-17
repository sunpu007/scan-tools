/**
 * ===========================================================================
 *  【严禁用于任何危害性操作】
 *  本脚本仅允许用于验证你自己拥有或已获得明确书面授权的 AccessKey。
 *  严禁用于试探、猜测他人凭证或未授权访问他人云账号，否则可能触犯
 *  《网络安全法》《数据安全法》《刑法》第 285 / 286 条。
 *  后果由使用者自行承担，作者不承担任何责任，也不提供滥用支持。
 *  无法确认已获授权时，请立即停止使用。
 * ===========================================================================
 */

// 旧版 CJS 写法的 AK 校验脚本；新脚本请使用 identity.ts
const StsClient = require('@alicloud/sts20150401');
const OpenApi = require('@alicloud/openapi-client');
// aksk.ts 是 ESM default export，tsc 编译后需用 .default 取值
const aksk = require('./aksk').default;

async function verifyAccessKey(accessKeyId, accessKeySecret) {
  // 1. 构造配置
  const config = new OpenApi.Config({
    accessKeyId: accessKeyId,
    accessKeySecret: accessKeySecret,
  });
  config.endpoint = 'sts.aliyuncs.com';

  // 2. 初始化客户端
  const client = new StsClient.default(config);

  try {
    // 3. 直接调用，不需要 new Request 对象
    const response = await client.getCallerIdentity();
    
    console.log('✅ AccessKey 有效');
    // response.body 里包含 AccountId, Arn, UserId 等信息
    console.log('账号信息:', JSON.stringify(response.body, null, 2));
    return true;
  } catch (error) {
    console.log('❌ AccessKey 无效或验证失败');
    // 打印详细的错误信息，便于排查是 ID 错、Secret 错还是权限不足
    console.log('错误码:', error.code);
    console.log('错误信息:', error.message);
    return false;
  }
}

// 凭证统一从 aksk.ts 读取；提交前请清空 aksk.ts 中的真实密钥
const ak = aksk.accessKeyId;
const sk = aksk.accessKeySecret;

verifyAccessKey(ak, sk);