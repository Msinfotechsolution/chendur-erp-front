const { app, BrowserWindow, shell, Menu, nativeTheme } = require('electron')
const { spawn, execFileSync } = require('node:child_process')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')

const FRONTEND_DIR = path.join(__dirname, '..')
const BACKEND_DIR = path.join(FRONTEND_DIR, '..', 'backend')
const DIST_DIR = path.join(FRONTEND_DIR, 'dist')
const API_PORT = 8001
const API_URL = `http://127.0.0.1:${API_PORT}`
// Packaged desktop app talks to the hosted backend. Override with CHENDUR_API_BASE.
const SERVER_API_BASE = process.env.CHENDUR_API_BASE || 'http://erp.shrieelaxmi.in/api'

let phpProcess = null
let staticServer = null

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json',
}

function findPhp() {
  const candidates = [
    process.env.PHP_BINARY,
    'D:/xammp/php/php.exe',
    'C:/xampp/php/php.exe',
    'D:/xampp/php/php.exe',
  ].filter(Boolean)

  for (const c of candidates) {
    if (c === 'php' || fs.existsSync(c)) {
      try {
        execFileSync(c, ['-v'], { stdio: 'ignore' })
        return c
      } catch {
        // try next candidate
      }
    }
  }

  try {
    execFileSync('php', ['-v'], { stdio: 'ignore' })
    return 'php'
  } catch {
    return null
  }
}

function isApiUp() {
  return new Promise((resolve) => {
    const req = http.get(`${API_URL}/`, { timeout: 1200 }, (res) => {
      res.resume()
      resolve(true)
    })
    req.on('error', () => resolve(false))
    req.on('timeout', () => {
      req.destroy()
      resolve(false)
    })
  })
}

async function waitForApi(timeoutMs = 30000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (await isApiUp()) return true
    await new Promise((r) => setTimeout(r, 400))
  }
  return false
}

async function ensureBackend() {
  // Packaged desktop app uses the hosted server, not a local PHP process.
  if (app.isPackaged) return true
  if (await isApiUp()) return true

  const php = findPhp()
  if (!php) {
    console.error('PHP not found. Start the Laravel backend manually on port 8001.')
    return false
  }

  phpProcess = spawn(php, ['artisan', 'serve', '--host=127.0.0.1', `--port=${API_PORT}`], {
    cwd: BACKEND_DIR,
    stdio: 'ignore',
    windowsHide: true,
  })
  phpProcess.on('exit', () => {
    phpProcess = null
  })

  return waitForApi()
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
      reject(new Error('Frontend build not found. Run "npm run build" first.'))
      return
    }

    staticServer = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0])
      let filePath = path.normalize(path.join(DIST_DIR, urlPath))

      if (!filePath.startsWith(DIST_DIR)) {
        res.writeHead(403)
        res.end('Forbidden')
        return
      }

      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html')
      }

      const ext = path.extname(filePath).toLowerCase()
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
      fs.createReadStream(filePath).pipe(res)
    })

    staticServer.on('error', reject)
    staticServer.listen(0, '127.0.0.1', () => {
      const addr = staticServer.address()
      resolve(`http://127.0.0.1:${addr.port}`)
    })
  })
}

async function createWindow() {
  const startUrl = process.env.ELECTRON_START_URL || null

  let url = startUrl
  if (!url) {
    await ensureBackend()
    url = await startStaticServer()
    // Desktop app opens the panel directly. The landing page is not used.
    url = `${url.replace(/\/$/, '')}/panel/login`
  }

  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1120,
    minHeight: 720,
    title: 'Chendur Foods',
    icon: path.join(FRONTEND_DIR, 'public', 'favicon.png'),
    backgroundColor: '#F5F5F7',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      preload: path.join(__dirname, 'preload.cjs'),
      // Chromium PDF viewer is a plugin: enable it so PDF previews render in-page.
      plugins: true,
      additionalArguments: [
        `--chendur-api-base=${app.isPackaged ? SERVER_API_BASE : ''}`,
      ],
    },
  })

  Menu.setApplicationMenu(null)

  win.webContents.setWindowOpenHandler(({ url: target }) => {
    if (/^https?:/i.test(target)) shell.openExternal(target)
    return { action: 'deny' }
  })

  // Keep the desktop window inside the local app.
  win.webContents.on('will-navigate', (event, target) => {
    if (!target.startsWith('http://127.0.0.1')) {
      event.preventDefault()
      if (/^https?:/i.test(target)) shell.openExternal(target)
    }
  })

  win.loadURL(url)
}

app.setName('Chendur Foods')
// Use the light app theme for the window title bar (not the dark Windows bar).
nativeTheme.themeSource = 'light'
app.whenReady().then(async () => {
  try {
    await createWindow()
  } catch (err) {
    console.error(err)
    app.quit()
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  if (staticServer) {
    try {
      staticServer.close()
    } catch {
      // ignore
    }
  }
  if (phpProcess) {
    try {
      phpProcess.kill()
    } catch {
      // ignore
    }
  }
})
