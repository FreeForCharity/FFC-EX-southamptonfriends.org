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
        <p>This website does not take donations or store any payment details itself.</p>
        <p className="mt-4">
          To give to Southampton Monthly Meeting, please contact the meeting. The meeting&apos;s
          2020 Appeal post describes giving by check or online through Philadelphia Yearly Meeting;
          please ask the meeting whether those directions are still current.
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Donation campaigns for other local causes
        </h2>
        <p>
          From time to time the meeting may refer visitors to donation campaigns run by other local
          causes, in posts on this website. Those links lead to pages run by other organizations.
        </p>
        <p className="mt-4">
          Gifts made there go to the organization named on that page, not to Southampton Monthly
          Meeting. Please check who receives the gift before you give. Older posts may link to
          campaigns that have changed or ended.
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Receipts, tax questions and refunds
        </h2>
        <p>
          The organization that receives your gift handles receipts, questions about whether the
          gift is tax deductible, and refunds. Please contact that organization directly.
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Free For Charity&apos;s role
        </h2>
        <p>
          Free For Charity hosts this website at no cost. It does not receive or handle donations
          made to the meeting or to other causes linked from this website.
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
