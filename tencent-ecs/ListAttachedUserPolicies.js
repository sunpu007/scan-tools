/**
 * ===========================================================================
 *  【严禁用于任何危害性操作】
 *  本脚本仅允许用于查询你自己拥有或已获得明确书面授权管理的云账号身份与策略。
 *  严禁用于试探他人凭证或枚举未授权账号的权限，否则可能触犯
 *  《网络安全法》《数据安全法》《刑法》第 285 / 286 条。
 *  后果由使用者自行承担，作者不承担任何责任，也不提供滥用支持。
 *  无法确认已获授权时，请立即停止使用。
 *
 *  依赖：tencentcloud-sdk-nodejs-sts、tencentcloud-sdk-nodejs-cam（需另行安装）
 * ===========================================================================
 */

const tencentcloudSts = require("tencentcloud-sdk-nodejs-sts");
const tencentcloudCam = require("tencentcloud-sdk-nodejs-cam");
const aksk = require('./aksk.js').default;

const StsClient = tencentcloudSts.sts.v20180813.Client;
const CamClient = tencentcloudCam.cam.v20190116.Client;

// 公共凭证配置：从 aksk.js 集中读取，提交前请清空真实密钥
const credential = {
  secretId: aksk.secretId,
  secretKey: aksk.secretKey,
};

// STS 客户端配置（用于获取身份）
const stsClient = new StsClient({
  credential: credential,
  region: "ap-guangzhou",
  profile: {
    httpProfile: { endpoint: "sts.tencentcloudapi.com" },
  },
});

// CAM 客户端配置（用于查询策略）
const camClient = new CamClient({
  credential: credential,
  region: "ap-guangzhou", // CAM 接口地域可选
  profile: {
    httpProfile: { endpoint: "cam.tencentcloudapi.com" },
  },
});

// 第一步：用当前密钥获取自己的 UIN（PrincipalId 即密钥所属账号）
stsClient.GetCallerIdentity({})
  .then((data) => {
    const myUin = data.PrincipalId;
    console.log(`当前密钥对应的 UIN: ${myUin}`);
    console.log(`PrincipalId (密钥所属 UIN): ${data.PrincipalId}`);
    console.log(`AccountId (所属主账号 UIN): ${data.AccountId}`);

    if (data.PrincipalId === data.AccountId) {
      console.log("结论：这是主账号密钥。");
    } else {
      console.log("结论：这是子账号密钥。");
    }

    // 第二步：换用 CAM 客户端，查询该 UIN 关联的全部策略（含用户组继承）
    return camClient.ListAttachedUserAllPolicies({
      TargetUin: Number(myUin), // 接口要求整数类型
      Page: 1,
      Rp: 200,                  // 每页条数，接口上限 200；当前只取第一页
      AttachType: 0,            // 0 = 直接关联 + 从用户组继承
    });
  })
  .then((policyData) => {
    console.log(`\n策略总数: ${policyData.TotalNum}`);
    (policyData.PolicyList || []).forEach((p) => {
      let source = p.Groups && p.Groups.length > 0
        ? `继承自组: ${p.Groups.map(g => g.GroupName).join(", ")}`
        : "直接绑定";
      // StrategyType: 1=自定义策略，2=预设策略
      console.log(`策略: ${p.PolicyName} | 类型: ${p.StrategyType === "1" ? "自定义" : "预设"} | 来源: ${source}`);
    });
  })
  .catch((err) => {
    console.error("操作失败:", err.message || err);
    console.error("请确认：1. 密钥有效；2. 拥有 sts:GetCallerIdentity 及 cam:ListAttachedUserAllPolicies 权限。");
  });