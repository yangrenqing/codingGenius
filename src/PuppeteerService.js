const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const { executablePath } = require('puppeteer');

puppeteer.use(StealthPlugin());

class PuppeteerService {
    constructor() {
        this.browser = null;
        this.page = null;
    }

    async createSession(headless = false) {
        console.log('[Puppeteer] 正在启动浏览器 (半自动模式)...');
        
        this.browser = await puppeteer.launch({
            headless: headless,
            executablePath: executablePath(),
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-blink-features=AutomationControlled'
            ]
        });

        this.page = await this.browser.newPage();
        await this.page.setViewport({ width: 1280, height: 900 });
        await this.page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36');
        
        console.log('[Puppeteer] 浏览器启动成功，请手动操作');
        return { sessionId: 'local', sessionUrl: 'local' };
    }

    /**
     * 从 XeraMail 获取验证码 (半自动辅助)
     * @param {string} mailInboxUrl 
     * @returns {Promise<string|null>}
     */
    async getVerificationCode(mailInboxUrl) {
        if (!this.page || !mailInboxUrl) return null;
        console.log(`[验证码] 请打开 ${mailInboxUrl} 查看最新邮件，复制6位验证码`);
        console.log('[验证码] 程序会尝试自动提取...');
        
        try {
            await this.page.goto(mailInboxUrl, { waitUntil: 'networkidle2', timeout: 15000 });
            await new Promise(r => setTimeout(r, 4000));
            
            const pageText = await this.page.evaluate(() => document.body.innerText || '');
            const matches = pageText.match(/\b(\d{6})\b/g);
            if (matches && matches.length > 0) {
                const code = matches[matches.length - 1];
                console.log(`[验证码] 自动提取成功: ${code}`);
                return code;
            }
        } catch (e) {
            console.log('[验证码] 自动提取失败，请手动复制');
        }
        return null;
    }

    async sendAgentGoal(goal) {
        console.log('[Puppeteer] 半自动模式: 请手动在浏览器中完成操作');
        return true;
    }

    disconnect() {
        if (this.browser) {
            this.browser.close().catch(() => {});
            this.browser = null;
            this.page = null;
        }
    }
}

module.exports = { PuppeteerService };
