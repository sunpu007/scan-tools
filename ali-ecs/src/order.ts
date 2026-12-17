/**
 * ===========================================================================
 *  【严禁用于任何危害性操作】
 *  本脚本仅允许用于你自己拥有或已获得明确书面授权管理的云账号。
 *  严禁未经授权访问、探测或获取他人账号的资源、订单与账单数据，否则可能触犯
 *  《网络安全法》《数据安全法》《刑法》第 285 / 286 条。
 *  后果由使用者自行承担，作者不承担任何责任，也不提供滥用支持。
 *  无法确认已获授权时，请立即停止使用。
 * ===========================================================================
 */

import ECS, * as $ECS from '@alicloud/ecs20140526';
import BssOpenApi, * as $BSS from '@alicloud/bssopenapi20171214';
import * as $OpenApi from '@alicloud/openapi-client';
import Console from '@alicloud/tea-console';
import aksk from './aksk';

export default class Client {
  static async main(): Promise<void> {
    const config = new $OpenApi.Config({});
    // 您的AccessKey ID
    config.accessKeyId = aksk.accessKeyId;
    // 您的AccessKey Secret
    config.accessKeySecret = aksk.accessKeySecret;
    config.connectTimeout = 5000;
    config.readTimeout = 5000;

    // BSS 费用中心客户端，固定杭州
    const bssConfig = new $OpenApi.Config(config);
    bssConfig.regionId = "cn-hangzhou";
    bssConfig.endpoint = "business.aliyuncs.com";
    const bssClient = new BssOpenApi(bssConfig);

    // 地域清单：国内 + 海外，注释掉的地域按需启用
    const regionIds = [
    "cn-hangzhou",
    "cn-shanghai",
    // "cn-nanjing",
    // "cn-fuzhou",
    "cn-qingdao",
    "cn-beijing",
    "cn-zhangjiakou",
    "cn-huhehaote",
    // "cn-wulanchabu",
    "cn-shenzhen",
    "cn-heyuan",
    // "cn-guangzhou",
    "cn-chengdu",
    "cn-hongkong",
    "ap-southeast-1",
    // "ap-southeast-2",
    "ap-southeast-3",
    "ap-southeast-5",
    // "ap-southeast-7",
    "ap-northeast-1",
    // "ap-northeast-2",
    // "ap-south-1",
    "us-west-1",
    "us-east-1",
    "eu-central-1",
    "eu-west-1",
    "me-east-1"
  ];;

    // ========== 分页获取BSS最近90天全部订单 ==========
    const instanceOrderMap = new Map<string, any>();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 90);
    let bssNextToken: string | undefined = undefined;
    do {
      const queryOrderReq = new $BSS.QueryOrdersRequest({
        CreateTimeStart: startDate.toISOString(),
        NextToken: bssNextToken,
      });
      const orderResp = await bssClient.queryOrders(queryOrderReq);
      if (orderResp.body?.Orders?.Order) {
        for (const order of orderResp.body.Orders.Order) {
          if (order?.ResourceInstanceId) {
            instanceOrderMap.set(order.ResourceInstanceId, order);
          }
        }
      }
      bssNextToken = orderResp.body?.NextToken;
    } while (bssNextToken);


    // ========== 遍历所有地域，分页拉取ECS实例 ==========
    for (const regionId of regionIds) {
      try {
        const ecsConfig = new $OpenApi.Config(config);
        ecsConfig.regionId = regionId;
        const ecsClient = new ECS(ecsConfig);

        let ecsNextToken: string | undefined = undefined;
        Console.log(`\n===== ${regionId} 下 ECS实例+订单信息 =====`);
        do {
          // ✅ 重点：DescribeInstancesRequest 必须显式传入 regionId
          const req = new $ECS.DescribeInstancesRequest({
            pageSize: 100,
            regionId: regionId,
            NextToken: ecsNextToken,
          });
          const resp = await ecsClient.describeInstances(req);
          const instances = resp.body.instances.instance ?? [];

          for (const instance of instances) {
            const orderInfo = instanceOrderMap.get(instance.instanceId);
            Console.log(`实例ID:${instance.instanceId}
计费类型：${instance.instanceChargeType}
订单号：${orderInfo?.OrderId ?? "无订单（按量付费/不在90天订单内）"}
订单金额：${orderInfo?.TotalAmount ?? ''}
到期时间：${instance.expiredTime ?? '按量无到期时间'}
--------------------------------------------`);
          }
          ecsNextToken = resp.body.nextToken;
        } while (ecsNextToken);

      } catch (err) {
        console.error('regionId===>', regionId, err);
      }
    }
  }
}

Client.main();
