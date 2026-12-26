import { accessSync, constants } from 'node:fs'
import { spawnSync } from 'node:child_process'

// Some build images put Cargo's binaries and cache in the same read-only directory.
// Leave PATH and RUSTUP_HOME intact so Cargo still uses the installed toolchain.
if (process.env.CARGO_HOME) {
  try {
    accessSync(process.env.CARGO_HOME, constants.W_OK)
  } catch (error) {
    if (['EACCES', 'EROFS', 'EPERM'].includes(error.code)) {
      delete process.env.CARGO_HOME // Cargo defaults to ~/.cargo
    } else if (error.code !== 'ENOENT') {
      throw error
    }
  }
}

const [command] = process.argv.splice(2, 1)
if (command === 'tauri') {
  await import('@tauri-apps/cli/tauri.js')
} else {
  const result = spawnSync('cargo', ['check', '--manifest-path', 'src-tauri/Cargo.toml', ...process.argv.slice(2)], {
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
}
