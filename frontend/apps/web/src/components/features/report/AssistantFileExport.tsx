/**
 * The control for the "PDF for an AI assistant": a button with one line under it,
 * and a dialog that says how to use the file and what it can reveal before
 * anything is saved. One component serves every page, so the wording and the
 * private default cannot differ.
 */
import { useId, useState, type ReactElement, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useAssistantPdfExport } from '../../../hooks/useAssistantPdfExport';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';

/** What a person does with the file, in order. */
const STEPS = ['download', 'attach', 'ask'] as const;

export interface AssistantFileExportProps {
  /** Styles of the button and of the line under it; each page has its own toolbar look. */
  readonly className?: string;
  readonly hintClassName?: string;
  readonly icon?: ReactNode;
}

export function AssistantFileExport({ className, hintClassName, icon }: AssistantFileExportProps): ReactElement {
  const { t } = useTranslation('report');
  const hintId = useId();
  const { exportAssistantPdf, status, canExport } = useAssistantPdfExport();
  const [open, setOpen] = useState(false);
  const [includeDetails, setIncludeDetails] = useState(false);
  const isWorking = status === 'working';

  // The tick never outlives the dialog: each file starts without birth details.
  const close = (): void => {
    setOpen(false);
    setIncludeDetails(false);
  };
  const download = async (): Promise<void> => {
    if (await exportAssistantPdf(includeDetails)) close();
  };

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={!canExport}
        aria-haspopup="dialog"
        aria-describedby={hintId}
        data-testid="assistant-file-button"
        onClick={() => setOpen(true)}
      >
        {icon}
        {t('assistant_file.button')}
      </button>
      <p id={hintId} className={hintClassName}>
        {t('assistant_file.hint')}
      </p>
      <Dialog open={open} onClose={close} title={t('assistant_file.button')}>
        <div className="space-y-4 text-sm text-text-secondary" data-testid="assistant-file-dialog">
          <ol className="list-decimal space-y-2 pl-5 text-text-primary">
            {STEPS.map((step) => (
              <li key={step}>{t(`assistant_file.steps.${step}`)}</li>
            ))}
          </ol>
          <label className="flex cursor-pointer items-start gap-3 text-text-primary">
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 shrink-0 accent-accent-gold"
              checked={includeDetails}
              disabled={isWorking}
              onChange={(event) => setIncludeDetails(event.target.checked)}
            />
            {t('assistant_file.include_details')}
          </label>
          <p>{t('assistant_file.privacy')}</p>
          {status === 'failed' && (
            <p role="alert" className="text-status-error">
              {t('assistant_file.error')}
            </p>
          )}
          <Button onClick={() => void download()} disabled={isWorking} data-testid="assistant-file-download">
            {t(isWorking ? 'assistant_file.preparing' : 'assistant_file.download')}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
