/**
 * ===========================================================================
 *  【严禁用于任何危害性操作】
 *  本脚本仅允许用于你自己拥有或已获得明确书面授权管理的云账号。
 *  严禁未经授权访问、探测或获取他人账号的资源与数据，否则可能触犯
 *  《网络安全法》《数据安全法》《刑法》第 285 / 286 条。
 *  后果由使用者自行承担，作者不承担任何责任，也不提供滥用支持。
 *  无法确认已获授权时，请立即停止使用。
 * ===========================================================================
 */

// This file is auto-generated, don't edit it
import ECS, * as $ECS from '@alicloud/ecs20140526';
import * as $OpenApi from '@alicloud/openapi-client';
import Console from '@alicloud/tea-console';
import aksk from './aksk';


export default class Client {

  static async main(): Promise<void> {
    // 1. 初始化配置
    let config = new $OpenApi.Config({ });
    // 您的AccessKey ID
    config.accessKeyId = aksk.accessKeyId;
    // 您的AccessKey Secret
    config.accessKeySecret = aksk.accessKeySecret;
    //设置请求地址
    config.endpoint = "ecs.aliyuncs.com";
    // 设置连接超时为5000毫秒
    config.connectTimeout = 5000;
    // 设置读超时为5000毫秒
    config.readTimeout = 5000;
    // 2. 初始化客户端
    let client = new ECS(config);
    // 地域清单：国内 + 海外，注释掉的地域按需启用
    let regionIds = [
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
  ];

    for (let regionId of regionIds) {
      let describeInstancesRequest = new $ECS.DescribeInstancesRequest({
        pageSize: 100,
        regionId: regionId,
      });
      try {
        let resp = await client.describeInstances(describeInstancesRequest);
        let instances = resp.body.instances.instance;
        Console.log(`${regionId} 下 ECS 实例列表:`);

        for (let instance of instances) {
          Console.log(`  ${instance.hostName} 实例ID ${instance.instanceId} CPU:${instance.cpu}  内存:${instance.memory} MB 规格：${instance.instanceType} 系统:${instance.OSType}(${instance.OSName}) 状态：${instance.status}`);
        }
      } catch (err) {
        console.log('regionId===>', regionId, err);
      }
    }
  }

}

Client.main();