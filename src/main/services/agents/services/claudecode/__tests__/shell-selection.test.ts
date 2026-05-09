import { AgentConfigurationSchema } from '@shared/data/api/schemas/agents'
import { describe, expect, it } from 'vitest'

describe('AgentConfigurationSchema – default_shell', () => {
  it('should parse default_shell: git_bash', () => {
    const result = AgentConfigurationSchema.parse({ default_shell: 'git_bash' })
    expect(result.default_shell).toBe('git_bash')
  })

  it('should parse default_shell: powershell', () => {
    const result = AgentConfigurationSchema.parse({ default_shell: 'powershell' })
    expect(result.default_shell).toBe('powershell')
  })

  it('should parse default_shell: pwsh', () => {
    const result = AgentConfigurationSchema.parse({ default_shell: 'pwsh' })
    expect(result.default_shell).toBe('pwsh')
  })

  it('should return undefined when default_shell is absent', () => {
    const result = AgentConfigurationSchema.parse({})
    expect(result.default_shell).toBeUndefined()
  })

  it('should reject invalid shell values', () => {
    const result = AgentConfigurationSchema.safeParse({ default_shell: 'cmd' })
    expect(result.success).toBe(false)
  })

  it('should round-trip through parse preserving all fields', () => {
    const input = {
      default_shell: 'powershell',
      permission_mode: 'default',
      env_vars: { KEY: 'value' },
      soul_enabled: false
    }
    const parsed = AgentConfigurationSchema.parse(input)
    expect(parsed).toMatchObject(input)
  })

  it('should preserve unknown keys via .loose() passthrough', () => {
    const input = { default_shell: 'pwsh', future_key: 'preserved' }
    const parsed = AgentConfigurationSchema.parse(input)
    expect(parsed.default_shell).toBe('pwsh')
    expect((parsed as Record<string, unknown>).future_key).toBe('preserved')
  })
})
