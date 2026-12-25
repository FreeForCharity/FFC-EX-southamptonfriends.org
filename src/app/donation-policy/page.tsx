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
          The Please Donate post on this website leads to PayPal&apos;s own donation page for the
          African American Museum of Bucks County. This site does not collect or store any payment
          details.
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Who receives your gift
        </h2>
        <p>
          Gifts made on that page go to the African American Museum of Bucks County, not to
          Southampton Monthly Meeting. To give to the meeting itself, please contact the meeting.
          Free For Charity, which hosts this website at no cost, does not receive or handle these
          donations.
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Receipts and tax questions
        </h2>
        <p>
          PayPal emails a receipt for every donation. For an acknowledgment letter, or with any
          questions about whether a gift is tax deductible, please contact the museum directly.
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Refunds
        </h2>
        <p>
          If you made a donation in error, please contact the museum or PayPal as soon as possible.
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
