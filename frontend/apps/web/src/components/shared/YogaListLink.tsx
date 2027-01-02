/** YogaListLink: where to look up a yoga that this chart does not show. */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

const YOGA_LIST_URL = 'https://github.com/gainratio/almamesh/blob/main/docs/YOGAS.md';

export function YogaListLink({ className }: { readonly className?: string }): ReactElement {
  const { t } = useTranslation('report');
  return (
    <p className={className} data-testid="yoga-list-link">
      {t('yogas.full_list.question')}{' '}
      <a
        href={YOGA_LIST_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2"
      >
        {t('yogas.full_list.link')}
      </a>
    </p>
  );
}
