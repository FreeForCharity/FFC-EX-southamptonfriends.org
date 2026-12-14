import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Donation Policy',
  description: 'Donation Policy for the Southampton Friends Meeting website.',
}

export default function DonationPolicy() {
  return (
    <div className="bg-paper">
      <article className="mx-auto px-4 max-w-[760px] py-16 md:py-20 sf-prose">
        <p className="font-(family-name:--font-lato) text-[0.72rem] uppercase tracking-[0.22em] text-stone">
          Site Information
        </p>
        <h1 className="mt-3 font-(family-name:--font-cantata-one) text-ink text-[2rem] md:text-[2.4rem] leading-tight">
          Donation Policy
        </h1>
        <p className="mt-3 text-stone font-(family-name:--font-lato) text-[0.9rem]">
          Effective date: December 2026
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          How donations are made
        </h2>
        <p>
          Gifts to Southampton Monthly Meeting made through this website are processed by PayPal on
          PayPal&apos;s own donation page. This site does not collect or store any payment details.
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Who receives your gift
        </h2>
        <p>
          Donations go directly to Southampton Monthly Meeting of the Religious Society of Friends
          and support the meeting, its meetinghouse, and its work in the community. Free For
          Charity, which hosts this website at no cost, does not receive or handle these donations.
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Receipts and tax questions
        </h2>
        <p>
          PayPal emails a receipt for every donation. For an acknowledgment letter, or with any
          questions about whether a gift is tax deductible, please contact the meeting directly.
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Refunds
        </h2>
        <p>
          If you made a donation in error, contact the meeting as soon as possible and we will work
          with you and PayPal to resolve it.
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Contact
        </h2>
        <p>
          Questions about this policy can be directed to the meeting at (215) 364-0581 or 710 Gravel
          Hill Road, Southampton, PA 18966.
        </p>
      </article>
    </div>
  )
}
