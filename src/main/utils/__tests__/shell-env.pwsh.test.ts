import { spawn } from 'child_process'
import { EventEmitter } from 'events'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Force Windows code path
vi.mock('@main/constant', () => ({
  isWin: true,
  isMac: false,
  isLinux: false,
  isDev: false,
  isPortable: false
}))

vi.mock('child_process')

import { getPowerShellProfileEnvironment } from '../shell-env'

function createMockChild() {
  const child = new EventEmitter() as EventEmitter & {
    stdout: EventEmitter
    stderr: EventEmitter
    kill: ReturnType<typeof vi.fn>
  }
  child.stdout = new EventEmitter()
  child.stderr = new EventEmitter()
  child.kill = vi.fn()
  return child
}

describe('getPowerShellProfileEnvironment', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should parse NAME=VALUE output from PowerShell', async () => {
    const child = createMockChild()
    vi.mocked(spawn).mockReturnValue(child as never)

    const promise = getPowerShellProfileEnvironment('pwsh.exe')

    // Simulate PowerShell output
    child.stdout.emit('data', Buffer.from('HOME=/home/user\nPATH=/usr/bin\nMY_VAR=test\n'))
    child.emit('close', 0)

    const env = await promise
    expect(env.HOME).toBe('/home/user')
    expect(env.PATH).toContain('/usr/bin')
    expect(env.MY_VAR).toBe('test')
  })

  it('should handle values containing equals signs', async () => {
    const child = createMockChild()
    vi.mocked(spawn).mockReturnValue(child as never)

    const promise = getPowerShellProfileEnvironment('pwsh.exe')

    child.stdout.emit('data', Buffer.from('CONNECTION_STRING=host=localhost;user=admin\n'))
    child.emit('close', 0)

    const env = await promise
    expect(env.CONNECTION_STRING).toBe('host=localhost;user=admin')
  })

  it('should return empty object on non-zero exit', async () => {
    const child = createMockChild()
    vi.mocked(spawn).mockReturnValue(child as never)

    const promise = getPowerShellProfileEnvironment('pwsh.exe')

    child.stderr.emit('data', Buffer.from('error'))
    child.emit('close', 1)

    const env = await promise
    expect(env).toEqual({})
  })

  it('should return empty object on spawn error', async () => {
    const child = createMockChild()
    vi.mocked(spawn).mockReturnValue(child as never)

    const promise = getPowerShellProfileEnvironment('nonexistent.exe')

    child.emit('error', new Error('ENOENT'))

    const env = await promise
    expect(env).toEqual({})
  })

  it('should spawn with -NoLogo -Command (no -NoProfile)', () => {
    const child = createMockChild()
    vi.mocked(spawn).mockReturnValue(child as never)

    void getPowerShellProfileEnvironment('pwsh.exe')

    expect(spawn).toHaveBeenCalledWith(
      'pwsh.exe',
      expect.arrayContaining(['-NoLogo', '-Command']),
      expect.objectContaining({ shell: false })
    )

    // Verify -NoProfile is NOT in the args
    const args = vi.mocked(spawn).mock.calls[0][1] as string[]
    expect(args).not.toContain('-NoProfile')

    child.emit('close', 0)
  })
})
