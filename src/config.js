const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '../config.json');
let config;

try {
    const configData = fs.readFileSync(configPath, 'utf8');
    config = JSON.parse(configData);
    console.log('[Config] 配置加载成功');
} catch (error) {
    console.error('[Config] 加载 config.json 失败:', error.message);
    config = {};
}

// 添加默认值或从环境变量
config.ddgToken = config.ddgToken || process.env.DDG_TOKEN || '';
config.tempForwardToken = config.tempForwardToken || process.env.TEMP_FORWARD_TOKEN || 'your-tempforward-token-here';
config.mailInboxUrl = config.mailInboxUrl || '';

module.exports = config;
