const path = require('path');
const fs = require('fs');
const http = require('http');
const readline = require('readline');
const { DDGEmailProvider } = require('./src/ddgProvider');
const { PuppeteerService } = require('./src/PuppeteerService');
const { OAuthService } = require('./src/oauthService');
const config = require('./src/config');

console.log('[Config] 配置加载成功, ddgToken 可用');

async function main() {
  const emailProvider = new DDGEmailProvider();
  const puppeteerService = new PuppeteerService();
  const oauthService = new OAuthService();
  
  try {
    await emailProvider.generateAlias();
    const email = emailProvider.getEmail();
    console.log('邮箱:', email);
    
    // 阶段1: 注册
    console.log('\n=== 阶段1: 注册 ===');
    await puppeteerService.createSession(false);
    const signupUrl = 'https://chatgpt.com/';
    console.log('打开注册页面:', signupUrl);
    await puppeteerService.page.goto(signupUrl, { waitUntil: 'networkidle2' });
    console.log('请手动注册 (用 mailInboxUrl 获取验证码), 完成后关闭浏览器...');
    await new Promise(r => puppeteerService.browser.once('disconnected', r));
    puppeteerService.disconnect();
    
    // 阶段2: 登录授权
    console.log('\n=== 阶段2: 登录授权 ===');
    oauthService.regeneratePKCE();
    const authUrl = oauthService.getAuthUrl();
    console.log('打开授权登录页面:', authUrl);
    
    await puppeteerService.createSession(false);
    await puppeteerService.page.goto(authUrl, { waitUntil: 'networkidle2' });
    console.log('请在浏览器中登录授权, 完成后关闭浏览器, 程序会获取Token...');
    
    // 等待浏览器关闭或回调
    const callbackPromise = new Promise((resolve) => {
      const server = http.createServer((req, res) => {
        const fullUrl = `http://localhost:${config.oauthRedirectPort || 1455}${req.url}`;
        console.log('收到回调:', fullUrl);
        res.end('授权成功！');
        server.close();
        resolve(fullUrl);
      });
      try {
        server.listen(config.oauthRedirectPort || 1455);
      } catch (e) {
        console.log('端口占用, 等待手动');
      }
    });
    
    await new Promise(r => puppeteerService.browser.once('disconnected', r));
    puppeteerService.disconnect();
    
    const callbackUrl = await callbackPromise.catch(() => null);
    if (callbackUrl) {
      const params = oauthService.extractCallbackParams(callbackUrl);
      if (params && params.code) {
        const token = await oauthService.exchangeTokenAndSave(params.code, email);
        console.log('Token 保存成功! 检查 tokens/ 目录');
      }
    } else {
      console.log('未捕获回调, 请手动提供回调URL');
    }
  } catch (e) {
    console.error('错误:', e.message);
  }
}

main();
