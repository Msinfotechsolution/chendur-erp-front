const { contextBridge } = require('electron')

// The main process passes the server API base at launch, for example
// --chendur-api-base=http://erp.shrieelaxmi.in/api
const prefix = '--chendur-api-base='
const arg = process.argv.find((a) => a.startsWith(prefix))
const apiBase = arg ? arg.slice(prefix.length) : ''

contextBridge.exposeInMainWorld('chendurDesktop', {
  apiBase,
  isDesktop: true,
})
