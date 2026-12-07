import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { forgetTokens } from '../api/client'
import { server } from './server'

// jsdom doesn't implement scrolling (used by <ScrollRestoration>).
window.scrollTo = () => {}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  server.resetHandlers()
  forgetTokens()
  localStorage.clear()
  sessionStorage.clear()
})
afterAll(() => server.close())
