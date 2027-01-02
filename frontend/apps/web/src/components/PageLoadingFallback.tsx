import { useTranslation } from 'react-i18next'
import { Spinner } from './ui'

/** What a page shows while its code is loading. */
export function PageLoadingFallback() {
  const { t } = useTranslation()
  return (
    <div className="min-h-screen flex items-center justify-center bg-background-primary">
      <div className="text-center">
        <Spinner size="lg" className="mx-auto mb-4" />
        <p className="text-text-secondary text-sm">{t('loading')}</p>
      </div>
    </div>
  )
}
