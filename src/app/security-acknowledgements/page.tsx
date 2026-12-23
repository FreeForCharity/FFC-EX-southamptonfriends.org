import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Security Acknowledgements',
  description:
    'People who have responsibly reported security problems with the Southampton Friends Meeting website.',
}

export default function SecurityAcknowledgements() {
  return (
    <div className="bg-paper">
      <article className="mx-auto px-4 max-w-[760px] py-16 md:py-20 sf-prose">
        <p className="font-(family-name:--font-lato) text-[0.72rem] uppercase tracking-[0.22em] text-stone">
          Site Information
        </p>
        <h1 className="mt-3 font-(family-name:--font-cantata-one) text-ink text-[2rem] md:text-[2.4rem] leading-tight">
          Security Acknowledgements
        </h1>
        <p className="mt-3 text-stone font-(family-name:--font-lato) text-[0.9rem]">
          Effective date: December 2026
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Thank you
        </h2>
        <p>
          We thank everyone who reports security problems responsibly under our Vulnerability
          Disclosure Policy.
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Acknowledgements
        </h2>
        <p>No reports have been received yet.</p>
      </article>
    </div>
  )
}
