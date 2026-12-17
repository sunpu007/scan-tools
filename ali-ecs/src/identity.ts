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

// 新版 ESM 写法的身份识别脚本：调用 STS GetCallerIdentity 判断 AK 归属
import StsClient from '@alicloud/sts20150401';
import { Config } from '@alicloud/openapi-client';
import aksk from './aksk';

// 填入你的 AccessKey ID 和 Secret
const config = new Config({
  accessKeyId: aksk.accessKeyId,
  accessKeySecret: aksk.accessKeySecret,
  endpoint: 'sts.aliyuncs.com',
});

const client = new StsClient(config);

async function main() {
  try {
    const result = await client.getCallerIdentity();
    // 关键：所有身份字段都在 result.body 里
    const body = result.body;

    console.log(`身份类型: ${body.identityType}`);
    console.log(`所属主账号 ID: ${body.accountId}`);
    console.log(`身份标识: ${body.principalId}`);
    if (body.userId) console.log(`用户 ID: ${body.userId}`);
    if (body.arn) console.log(`ARN: ${body.arn}`);

    if (body.identityType === 'Account') {
      console.log('\n结论：这是主账号的 AccessKey，拥有账号下全部权限，没有可查询的策略列表。');
    } else if (body.identityType === 'RAMUser') {
      console.log('\n结论：这是 RAM 用户（子账号）的 AccessKey。');
    } else if (body.identityType === 'AssumedRoleUser') {
      console.log('\n结论：这是 RAM 角色的临时凭证。');
    }
  } catch (err) {
    console.error('调用 GetCallerIdentity 失败:', err.message);
    console.error('请确认 AccessKey 有效，且没有被禁用。');
  }
}

main();