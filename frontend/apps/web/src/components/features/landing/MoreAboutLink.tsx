import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { WHAT_TITLE_ID } from './WhatSection';

/**
 * From the home page to the long page at `/welcome`, past the first screen that
 * both pages share. The only other way there is the wordmark.
 */
export function MoreAboutLink(): ReactElement {
  const { t } = useTranslation('landing');

  return (
    <Link
      to={`/welcome#${WHAT_TITLE_ID}`}
      className="mt-8 py-2 text-balance leading-relaxed text-accent-gold-bright underline underline-offset-4 hover:text-text-primary"
    >
      {t('hero.more')}
    </Link>
  );
}
