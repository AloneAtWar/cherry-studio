import fs from 'fs'
import path from 'path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Force Windows code path
vi.mock('@main/constant', () => ({
  isWin: true,
  isMac: false,
  isLinux: false,
  isDev: false,
  isPortable: false
}))

vi.mock('fs')
vi.mock('path')

vi.mock('../process', async (importOriginal) => {
  const actual: Record<string, unknown> = await importOriginal()
  return {
    ...actual,
    findExecutable: vi.fn()
  }
})

import { findExecutable, findPowerShell, findPwsh } from '../process'

describe.skipIf(process.platform !== 'win32')('PowerShell discovery', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(path.join).mockImplementation((...args) => args.join('\\'))
    vi.mocked(path.isAbsolute).mockReturnValue(true)
    vi.mocked(path.basename).mockImplementation((p: string) => {
      const parts = String(p).split('\\')
      return parts[parts.length - 1] || ''
    })
    // isValidPwshPath uses statSync to confirm it's a file
    vi.mocked(fs.statSync).mockReturnValue({ isFile: () => true } as unknown as fs.Stats)
    delete process.env.CLAUDE_CODE_PWSH_PATH
    delete process.env.ProgramFiles
    delete process.env['ProgramFiles(x86)']
    delete process.env.LOCALAPPDATA
    delete process.env.SystemRoot
  })

  describe('findPwsh', () => {
    it('should return env override path when set and exists', () => {
      process.env.CLAUDE_CODE_PWSH_PATH = 'C:\\custom\\pwsh.exe'
      vi.mocked(fs.existsSync).mockReturnValue(true)

      const result = findPwsh()

      expect(result).toBe('C:\\custom\\pwsh.exe')
    })

    it('should return null when env override does not exist', () => {
      process.env.CLAUDE_CODE_PWSH_PATH = 'C:\\nonexistent\\pwsh.exe'
      vi.mocked(fs.existsSync).mockReturnValue(false)
      vi.mocked(findExecutable).mockReturnValue(null)

      const result = findPwsh()

      expect(result).toBeNull()
    })

    it('should fall back to known install paths', () => {
      vi.mocked(findExecutable).mockReturnValue(null)
      process.env.ProgramFiles = 'C:\\Program Files'
      // Only the second known path exists
      vi.mocked(fs.existsSync).mockImplementation((p) => {
        return typeof p === 'string' && p.includes('Program Files') && p.includes('pwsh.exe')
      })

      const result = findPwsh()

      expect(result).toBeTruthy()
    })

    it('should return null when no pwsh found anywhere', () => {
      vi.mocked(findExecutable).mockReturnValue(null)
      vi.mocked(fs.existsSync).mockReturnValue(false)

      const result = findPwsh()

      expect(result).toBeNull()
    })
  })

  describe('findPowerShell', () => {
    it('should return System32 path when it exists', () => {
      process.env.SystemRoot = 'C:\\Windows'
      vi.mocked(fs.existsSync).mockReturnValue(true)

      const result = findPowerShell()

      expect(result).toContain('System32')
      expect(result).toContain('powershell.exe')
    })

    it('should return null when no powershell found', () => {
      process.env.SystemRoot = 'C:\\Windows'
      vi.mocked(fs.existsSync).mockReturnValue(false)

      const result = findPowerShell()

      expect(result).toBeNull()
    })
  })
})
