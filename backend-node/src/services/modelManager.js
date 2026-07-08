const fs = require('fs');
const path = require('path');
const { exec, execFile, spawn } = require('child_process');
const axios = require('axios');

const MODELS_DIR = path.join(__dirname, '../models/downloads');
const LLAMA_CPP_DIR = path.join(__dirname, '../models/llama.cpp');

let llamaServerProcess = null;
let currentModel = null;

const MODEL_REGISTRY = {
  'qwen2-7b': {
    name: 'Qwen2-7B-Instruct',
    url: 'https://huggingface.co/TheBloke/Qwen2-7B-Instruct-GGUF/resolve/main/qwen2-7b-instruct.Q4_K_M.gguf',
    size: '~4.5GB',
    filename: 'qwen2-7b-instruct.Q4_K_M.gguf',
    recommended: true,
    description: '阿里通义千问2代，中文能力优秀，适合简历分析'
  },
  'qwen2-1.8b': {
    name: 'Qwen2-1.8B-Instruct',
    url: 'https://huggingface.co/TheBloke/Qwen2-1.8B-Instruct-GGUF/resolve/main/qwen2-1.8b-instruct.Q4_K_M.gguf',
    size: '~1.5GB',
    filename: 'qwen2-1.8b-instruct.Q4_K_M.gguf',
    recommended: false,
    description: '轻量级模型，速度快，适合快速筛选'
  },
  'qwen2-0.5b': {
    name: 'Qwen2-0.5B-Instruct',
    url: 'https://huggingface.co/TheBloke/Qwen2-0.5B-Instruct-GGUF/resolve/main/qwen2-0.5b-instruct.Q4_K_M.gguf',
    size: '~0.5GB',
    filename: 'qwen2-0.5b-instruct.Q4_K_M.gguf',
    recommended: false,
    description: '超轻量级，4核CPU也能流畅运行'
  },
  'llama3-8b': {
    name: 'Llama-3.1-8B-Instruct',
    url: 'https://huggingface.co/TheBloke/Llama-3.1-8B-Instruct-GGUF/resolve/main/Meta-Llama-3.1-8B-Instruct.Q4_K_M.gguf',
    size: '~5GB',
    filename: 'llama-3.1-8b-instruct.Q4_K_M.gguf',
    recommended: false,
    description: 'Meta官方模型，英文能力强'
  }
};

function ensureDirs() {
  if (!fs.existsSync(MODELS_DIR)) fs.mkdirSync(MODELS_DIR, { recursive: true });
  if (!fs.existsSync(LLAMA_CPP_DIR)) fs.mkdirSync(LLAMA_CPP_DIR, { recursive: true });
}

async function getModelPath(modelKey) {
  const modelInfo = MODEL_REGISTRY[modelKey];
  if (!modelInfo) return null;
  return path.join(MODELS_DIR, modelInfo.filename);
}

async function isModelDownloaded(modelKey) {
  const modelPath = await getModelPath(modelKey);
  return modelPath && fs.existsSync(modelPath);
}

async function downloadModel(modelKey, progressCallback) {
  const modelInfo = MODEL_REGISTRY[modelKey];
  if (!modelInfo) throw new Error('模型不存在: ' + modelKey);
  
  const modelPath = path.join(MODELS_DIR, modelInfo.filename);
  if (fs.existsSync(modelPath)) {
    if (progressCallback) progressCallback(100);
    return modelPath;
  }
  
  ensureDirs();
  
  return new Promise((resolve, reject) => {
    const writer = fs.createWriteStream(modelPath);
    
    axios({
      url: modelInfo.url,
      method: 'GET',
      responseType: 'stream',
      timeout: 3600000
    }).then(response => {
      const totalLength = response.headers['content-length'] ? parseInt(response.headers['content-length']) : null;
      let downloadedLength = 0;
      
      response.data.on('data', (chunk) => {
        downloadedLength += chunk.length;
        if (totalLength && progressCallback) {
          const percent = Math.round((downloadedLength / totalLength) * 100);
          progressCallback(percent);
        }
      });
      
      response.data.pipe(writer);
      
      writer.on('finish', () => {
        writer.close();
        resolve(modelPath);
      });
      
      writer.on('error', (err) => {
        fs.unlinkSync(modelPath);
        reject(err);
      });
    }).catch(err => {
      if (fs.existsSync(modelPath)) fs.unlinkSync(modelPath);
      reject(err);
    });
  });
}

async function getAvailableModels() {
  const models = [];
  for (const [key, info] of Object.entries(MODEL_REGISTRY)) {
    models.push({
      key,
      ...info,
      downloaded: await isModelDownloaded(key),
      path: await getModelPath(key)
    });
  }
  return models;
}

async function downloadLlamaCpp() {
  const platform = process.platform;
  let downloadUrl = '';
  let binaryName = '';
  
  if (platform === 'win32') {
    downloadUrl = 'https://github.com/ggerganov/llama.cpp/releases/download/master/llama-server-win-x64.zip';
    binaryName = 'llama-server.exe';
  } else if (platform === 'darwin') {
    downloadUrl = 'https://github.com/ggerganov/llama.cpp/releases/download/master/llama-server-macos-x64.zip';
    binaryName = 'llama-server';
  } else {
    downloadUrl = 'https://github.com/ggerganov/llama.cpp/releases/download/master/llama-server-linux-x64.zip';
    binaryName = 'llama-server';
  }
  
  const zipPath = path.join(LLAMA_CPP_DIR, 'llama-server.zip');
  const binaryPath = path.join(LLAMA_CPP_DIR, binaryName);
  
  if (fs.existsSync(binaryPath)) return binaryPath;
  
  return new Promise((resolve, reject) => {
    const writer = fs.createWriteStream(zipPath);
    
    axios({
      url: downloadUrl,
      method: 'GET',
      responseType: 'stream',
      timeout: 3600000
    }).then(response => {
      response.data.pipe(writer);
      
      writer.on('finish', () => {
        writer.close();
        
        if (platform === 'win32') {
          exec(`powershell -Command "Expand-Archive -Path '${zipPath}' -DestinationPath '${LLAMA_CPP_DIR}' -Force"`, (err) => {
            if (err) {
              reject(err);
            } else {
              fs.unlinkSync(zipPath);
              resolve(binaryPath);
            }
          });
        } else {
          exec(`unzip -o "${zipPath}" -d "${LLAMA_CPP_DIR}"`, (err) => {
            if (err) {
              reject(err);
            } else {
              fs.chmodSync(binaryPath, 0o755);
              fs.unlinkSync(zipPath);
              resolve(binaryPath);
            }
          });
        }
      });
      
      writer.on('error', (err) => {
        fs.unlinkSync(zipPath);
        reject(err);
      });
    }).catch(err => {
      if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
      reject(err);
    });
  });
}

async function startLlamaServer(modelKey, options = {}) {
  if (llamaServerProcess) {
    await stopLlamaServer();
  }
  
  const modelPath = await getModelPath(modelKey);
  if (!modelPath || !fs.existsSync(modelPath)) {
    throw new Error('模型文件不存在，请先下载');
  }
  
  const binaryPath = await downloadLlamaCpp();
  if (!fs.existsSync(binaryPath)) {
    throw new Error('llama.cpp 服务端未找到');
  }
  
  const threads = options.threads || Math.max(1, require('os').cpus().length);
  const ctxSize = options.ctxSize || 4096;
  const port = options.port || 11434;
  
  return new Promise((resolve, reject) => {
    const args = [
      '--model', modelPath,
      '--host', '127.0.0.1',
      '--port', port.toString(),
      '--ctx-size', ctxSize.toString(),
      '--threads', threads.toString(),
      '--batch-size', Math.min(512, ctxSize).toString(),
      '--mlock'
    ];
    
    llamaServerProcess = spawn(binaryPath, args, {
      cwd: LLAMA_CPP_DIR,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    
    currentModel = modelKey;
    
    let started = false;
    const timeout = setTimeout(() => {
      if (!started) {
        stopLlamaServer();
        reject(new Error('启动超时，请检查模型文件'));
      }
    }, 30000);
    
    llamaServerProcess.stdout.on('data', (data) => {
      const output = data.toString();
      console.log('[Llama.cpp]', output.trim());
      if (output.includes('HTTP server listening') && !started) {
        started = true;
        clearTimeout(timeout);
        resolve({
          port,
          model: modelKey,
          threads,
          ctxSize
        });
      }
    });
    
    llamaServerProcess.stderr.on('data', (data) => {
      console.error('[Llama.cpp] Error:', data.toString().trim());
    });
    
    llamaServerProcess.on('close', (code) => {
      console.log('[Llama.cpp] Server closed with code:', code);
      llamaServerProcess = null;
      currentModel = null;
    });
    
    llamaServerProcess.on('error', (err) => {
      console.error('[Llama.cpp] Failed to start:', err);
      clearTimeout(timeout);
      reject(err);
    });
  });
}

async function stopLlamaServer() {
  return new Promise((resolve) => {
    if (!llamaServerProcess) {
      resolve();
      return;
    }
    
    llamaServerProcess.on('close', () => {
      llamaServerProcess = null;
      currentModel = null;
      resolve();
    });
    
    try {
      llamaServerProcess.kill('SIGTERM');
      setTimeout(() => {
        if (llamaServerProcess) {
          llamaServerProcess.kill('SIGKILL');
        }
      }, 5000);
    } catch (err) {
      console.error('[Llama.cpp] Failed to stop:', err);
      llamaServerProcess = null;
      currentModel = null;
      resolve();
    }
  });
}

function getServerStatus() {
  return {
    running: llamaServerProcess !== null,
    model: currentModel,
    port: 11434
  };
}

async function switchModel(modelKey) {
  if (currentModel === modelKey && llamaServerProcess) {
    return getServerStatus();
  }
  
  await startLlamaServer(modelKey);
  return getServerStatus();
}

ensureDirs();

module.exports = {
  MODEL_REGISTRY,
  getAvailableModels,
  isModelDownloaded,
  downloadModel,
  downloadLlamaCpp,
  startLlamaServer,
  stopLlamaServer,
  getServerStatus,
  switchModel,
  getModelPath
};