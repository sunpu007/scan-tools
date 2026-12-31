/**
 * ===========================================================================
 *  【严禁用于任何危害性操作】
 *  本脚本会向目标服务发起登录请求（弱口令核验），属于主动探测行为。
 *  仅允许用于你自己拥有或已获得明确书面授权的目标。
 *  严禁对未授权目标使用，否则可能触犯
 *  《网络安全法》《数据安全法》《刑法》第 285 / 286 条。
 *  后果由使用者自行承担，作者不承担任何责任，也不提供滥用支持。
 *  无法确认已获授权时，请立即停止使用。
 * ===========================================================================
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

// 设置全局默认配置
axios.defaults.validateStatus = function() {
  return true;
};
axios.defaults.timeout = 10000;

const urls = [];
// 读取文件内容
const assetsStr = fs.readFileSync(path.resolve(__dirname, './assets.csv'), { encoding: 'utf-8' });
assetsStr.split('\n').map((line, index) => {
  // 忽略第一行
  if (index === 0) return false;
  // 拆分读取url
  const [ip, port, _, url] = line.split(',');
  if (url) {
    urls.push({ index, ip, port, url });
  }
});

// 验证默认用户名与密码是否有效
async function checkUsernameAndPwd(url) {
  try {
    const { status, data } = await axios.request({
      url: `${url}/api/user/login`,
      method: 'GET',
      headers: { 'content-type': 'application/json' },
      // 凭据通过 params 进入 URL 查询字符串，可能被代理 / 网关 / 访问日志记录
      params: { username: 'admin', password: '21232f297a57a5a743894a0e4a801fc3' },
    });
    // 成功判定：HTTP 200 且业务码 code 为 0；用宽松相等兼容字符串形式的 0
    return status == 200 && data.code == 0;
  } catch (error) {
    return false;
  }
}

// 是否需要进行IP去重
const IS_IP_DEDUPLICATE = false;
const runIpAndPort = [];
const weakPwd = [];
const errPwd = [];

async function main() {
  if (urls.length === 0) {
    // 验证完成，处理下一步
    saveUrl();
    return false;
  }
  const urlObj = urls.shift();
  // 验证是否历史运行过并且成功
  if (IS_IP_DEDUPLICATE && runIpAndPort.includes(`${urlObj.ip}:${urlObj.port}`)) {
    console.log('跳过运行:', urlObj.url);
    main();
    return false;
  }
  // 验证弱口令
  console.log(`${urlObj.index}验证url:`, urlObj.url);
  const flag = await checkUsernameAndPwd(urlObj.url);
  console.log(`${urlObj.index}验证结果:`, flag);
  main();
  if (flag) {
    // 弱口令验证成功
    weakPwd.push(urlObj.url);
    // 加入去重判断
    runIpAndPort.push(`${urlObj.ip}:${urlObj.port}`);
    return false;
  }
  // 写入验证失败文件
  errPwd.push(urlObj.url);
}

async function saveUrl() {
  // 成功url写入
  fs.writeFileSync(path.resolve(__dirname, './weak-pwd.txt'), weakPwd.join('\n'), { encoding: 'utf-8' });
  // 失败url写入
  fs.writeFileSync(path.resolve(__dirname, './err-pwd.txt'), errPwd.join('\n'), { encoding: 'utf-8' });
}

main();