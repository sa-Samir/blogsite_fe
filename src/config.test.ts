import { describe, expect, it } from 'vitest'
import { DEFAULTS, readConfig } from './config'

describe('readConfig', () => {
  it('uses defaults when nothing is set', () => {
    expect(readConfig({})).toEqual(DEFAULTS)
  })

  it('treats blank values as unset', () => {
    expect(readConfig({ VITE_APP_NAME: '  ', VITE_PAGE_SIZE: '' })).toEqual(DEFAULTS)
  })

  it('reads every setting', () => {
    expect(
      readConfig({
        VITE_APP_NAME: 'My Blog',
        VITE_API_BASE_URL: 'https://api.example.com/api/v1/',
        VITE_PAGE_SIZE: '25',
        VITE_TOKEN_REFRESH_LEEWAY_SECONDS: '120',
      }),
    ).toEqual({
      appName: 'My Blog',
      apiBaseUrl: 'https://api.example.com/api/v1',
      pageSize: 25,
      tokenRefreshLeewaySeconds: 120,
    })
  })

  it('reports every invalid value at once', () => {
    expect(() =>
      readConfig({ VITE_API_BASE_URL: 'api/v1', VITE_PAGE_SIZE: '500', VITE_TOKEN_REFRESH_LEEWAY_SECONDS: 'soon' }),
    ).toThrow(/VITE_API_BASE_URL[\s\S]*VITE_PAGE_SIZE[\s\S]*VITE_TOKEN_REFRESH_LEEWAY_SECONDS/)
  })
})
