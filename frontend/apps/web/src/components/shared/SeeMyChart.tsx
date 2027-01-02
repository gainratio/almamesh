/**
 * What setup shows first once a chart exists: the way to it, and why its signs
 * may not be the ones the person reads about in a magazine.
 */
import { useEffect, useRef, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '../ui';

export function SeeMyChart({ testId }: { testId: string }): ReactElement {
  const { t } = useTranslation('common');
  const link = useRef<HTMLAnchorElement>(null);
  // React's autoFocus only works on form controls, and this is a link.
  useEffect(() => link.current?.focus(), []);
  return (
    <div>
      <Link
        ref={link}
        to="/dashboard"
        className={buttonVariants({ size: 'lg', className: 'min-w-[12rem]' })}
        data-testid={testId}
      >
        {t('actions.see_chart')}
      </Link>
      <p className="mt-6 text-sm leading-relaxed text-text-secondary">{t('sign_note')}</p>
    </div>
  );
}
