import Link from 'next/link';

interface FaqAttributes {
  question: string;
  answer: string | React.ReactNode;
}

interface Faq {
  id: number | string;
  attributes: FaqAttributes;
}

interface FaqsProps {
  faqs?: Faq[];
}

const defaultFaqs: Faq[] = [
  {
    id: 1,
    attributes: {
      question: 'Is it genuinely free?',
      answer: 'Absolutely. We\'ve embraced the Freemium model because we believe it offers the best approach. If you find that you require extended functionality, you can always opt for an upgrade. Otherwise, enjoy all our features free of charge!'
    }
  },
  {
    id: 2,
    attributes: {
      question: 'Will you access my source code?',
      answer: 'We completely understand this common concern. That\'s why we prioritize non-sensitive data like Git metadata and do not access your source code.'
    }
  },
  {
    id: 3,
    attributes: {
      question: 'What kind of data do you collect from GitHub?',
      answer: 'We gather Git metadata, including the type of activity (such as commits and pull requests), timestamps, and author information. This data is sufficient for creating all the necessary metrics, alerts, and gamification features.'
    }
  },
  {
    id: 4,
    attributes: {
      question: 'Do you support other platforms (GitLab, Bitbucket etc)?',
      answer: (
        <>
          Currently, we&apos;re primarily focused on the GitHub community, as it&apos;s our starting point. However, expanding to other Git platforms is part of our roadmap. If you have a particular interest in one of them, please let us know or vote for idea{' '}
          <Link 
            href="https://github.com/devactivity-app/devactivity/discussions" 
            target="_blank" 
            rel="noopener noreferrer"
            className="font-medium text-indigo-600 hover:text-indigo-500"
          >
            @ GitHub Discussions
          </Link>
          .
        </>
      )
    }
  }
];

export function Faqs({ faqs = defaultFaqs }: FaqsProps) {
  return (
    <section aria-labelledby="faq-heading" className="bg-white">
      <div className="max-2xl mx-auto px-4 py-16 sm:px-6 sm:py-24 lg:max-w-7xl lg:px-8">
        <div className="max-w-2xl">
          <h2 id="faq-heading" className="text-2xl font-bold tracking-tight text-gray-900">
            Frequently asked questions
          </h2>
          <p className="mt-4 text-base text-gray-500">
            If you&apos;re unable to locate what you need, don&apos;t hesitate to{' '}
            <Link href="/contact" className="font-medium text-indigo-600 hover:text-indigo-500">
              contact us
            </Link>{' '}
            with your enquiry.
          </p>
        </div>

        <dl className="mt-12 grid grid-cols-1 gap-y-10 sm:mt-16 md:grid-cols-2 md:gap-x-6">
          {faqs.map((faq) => (
            <div key={faq.id}>
              <dt className="text-base font-medium text-gray-900">{faq.attributes.question}</dt>
              <dd className="mt-3 text-sm text-gray-500">{faq.attributes.answer}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

