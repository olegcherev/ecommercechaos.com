import Link from 'next/link';

interface BillingFaq {
  id: number;
  question: string;
  answer: string;
}

const faqs: BillingFaq[] = [
  {
    id: 1,
    question: 'Who qualifies as an Active Contributor?',
    answer:
      'Any individual who is actively engaged in activities such as making commits, pull requests (PRs), or reviews within the repository, or managing the team'
  },
  {
    id: 2,
    question: 'What should I do if I exceed the limit of 7 Contributors on the Free Plan?',
    answer:
      "If you exceed the limit of contributors, those exceeding the limit will be disabled. To continue using the service, you'll need to upgrade to the Premium plan or disable some contributors to stay within the limit"
  },
  {
    id: 3,
    question: 'How do I upgrade, downgrade, or cancel a subscription?',
    answer:
      'You can manage subscription from your billing section of your Google Workspace Org account'
  },
  {
    id: 4,
    question: 'Can I get a discount?',
    answer:
      "We're working on annual billing plans with up to 20% discount. Also, we can extend Premium trial on your request"
  }
];

export function BillingFaqs() {
  return (
    <section aria-labelledby="billing-faq-heading" className="bg-white">
      <div className="max-2xl mx-auto px-4 py-16 sm:px-6 sm:py-24 lg:max-w-7xl lg:px-8">
        <h2 id="billing-faq-heading" className="text-2xl font-bold tracking-tight text-gray-900">
          Frequently asked questions
        </h2>
        <p className="mt-4 text-base text-gray-500">
          If you can&apos;t find what you&apos;re looking for, you can always{' '}
          <Link href="/contact" className="font-medium text-indigo-600 hover:text-indigo-500">
            contact us
          </Link>{' '}
          with your enquiry.
        </p>

        <dl className="mt-12 grid grid-cols-1 gap-y-10 sm:mt-16 md:grid-cols-2 md:gap-x-6">
          {faqs.map((faq) => (
            <div key={faq.id}>
              <dt className="text-base font-medium text-gray-900">{faq.question}</dt>
              <dd className="mt-3 text-sm text-gray-500">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

