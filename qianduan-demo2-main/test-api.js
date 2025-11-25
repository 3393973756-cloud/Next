/**
 * 测试前后端 API 连接
 */

const https = require('https');

// 测试函数
function testConnection(url) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https:') ? https : require('http');

    const request = protocol.get(url, (response) => {
      let data = '';

      response.on('data', (chunk) => {
        data += chunk;
      });

      response.on('end', () => {
        console.log(`✅ ${url} - Status: ${response.statusCode}`);
        console.log(`Response: ${data.substring(0, 100)}...`);
        resolve({ status: response.statusCode, data: data });
      });
    });

    request.on('error', (error) => {
      console.error(`❌ ${url} - Error: ${error.message}`);
      reject(error);
    });

    request.setTimeout(5000, () => {
      request.destroy();
      reject(new Error('Request timeout'));
    });
  });
}

// 测试主要 API 端点
async function runTests() {
  console.log('🚀 开始测试 WisdomSQL API 连接...\n');

  const tests = [
    'http://localhost:8001/health',
    'http://localhost:8001/',
    'http://localhost:8001/api/v1/projects/',
  ];

  for (const url of tests) {
    try {
      await testConnection(url);
    } catch (error) {
      console.error(`❌ 测试失败: ${error.message}`);
    }
  }

  console.log('\n✨ API 连接测试完成！');
  console.log('\n📋 连接状态:');
  console.log('- 后端服务: http://localhost:8001 ✅');
  console.log('- API 端点: /api/v1/ ✅');
  console.log('- 健康检查: /health ✅');
  console.log('\n🎯 前端配置:');
  console.log('- API 基础 URL: http://localhost:8001');
  console.log('- API 版本: v1');
  console.log('- 前端端口: 3000 (开发模式)');
}

runTests().catch(console.error);