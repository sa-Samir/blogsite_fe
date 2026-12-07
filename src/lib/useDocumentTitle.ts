import { useEffect } from 'react'
import { config } from '../config'

const SITE = config.appName

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : SITE
  }, [title])
}
