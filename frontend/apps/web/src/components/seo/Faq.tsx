import type { ReactElement } from 'react';

export interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

const faqData = (items: readonly FaqItem[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map(({ question, answer }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
});

/** Questions shown on the page and handed to search engines, from one list so the two cannot disagree. */
export function Faq({ items }: { readonly items: readonly FaqItem[] }): ReactElement {
  return (
    <section className="mt-10">
      <h2 className="text-2xl font-semibold">Frequently asked questions</h2>
      <dl className="mt-4 space-y-4 text-text-secondary">
        {items.map(({ question, answer }) => (
          <div key={question}>
            <dt className="font-medium text-text-primary">{question}</dt>
            <dd>{answer}</dd>
          </div>
        ))}
      </dl>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqData(items)) }} />
    </section>
  );
}
