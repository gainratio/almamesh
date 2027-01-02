/** What a person does with the saved file, with questions to copy: some PDF viewers garble Hindi that is copied from a file. */
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

import { ASSISTANT_QUESTIONS } from '../../assistant-pdf/questions';
import { CopyMessageButton } from '../chat/CopyMessageButton';

export function AssistantFileNextSteps(): ReactElement {
  const { t } = useTranslation('report');
  const questions = ASSISTANT_QUESTIONS.map((key) => t(`assistant_file.questions.${key}`));
  return (
    <section className="space-y-2 border-t border-ui-border pt-4 text-text-primary">
      <h3 className="font-medium">{t('assistant_file.next')}</h3>
      <ol className="list-decimal space-y-2 pl-5">
        <li>{t('assistant_file.steps.attach')}</li>
        <li>
          {t('assistant_file.steps.ask')}
          <ul className="mt-2 space-y-2">
            {questions.map((question) => (
              <li key={question} className="flex items-start justify-between gap-3">
                {question}
                <span className="shrink-0"><CopyMessageButton text={question} /></span>
              </li>
            ))}
          </ul>
        </li>
      </ol>
    </section>
  );
}
