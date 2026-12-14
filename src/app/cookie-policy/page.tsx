import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'Cookie Policy for the Southampton Friends Meeting website.',
}

export default function CookiePolicy() {
  return (
    <div className="bg-paper">
      <article className="mx-auto px-4 max-w-[760px] py-16 md:py-20 sf-prose">
        <p className="font-(family-name:--font-lato) text-[0.72rem] uppercase tracking-[0.22em] text-stone">
          Site Information
        </p>
        <h1 className="mt-3 font-(family-name:--font-cantata-one) text-ink text-[2rem] md:text-[2.4rem] leading-tight">
          Cookie Policy
        </h1>
        <p className="mt-3 text-stone font-(family-name:--font-lato) text-[0.9rem]">
          Effective date: December 2026
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          What cookies are
        </h2>
        <p>
          Cookies are small text files a website asks your browser to keep. Some are needed for a
          site to work; others are used to measure visits or to show content from other services.
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Cookies this site sets
        </h2>
        <p>
          This site sets one cookie of its own, named cookie-consent. It remembers whether you chose
          Accept or Decline on the cookie notice, so the notice does not appear on every page. It
          lasts one year and never leaves your browser except when your browser sends it back to
          this site.
        </p>
        <p>This site does not run analytics, advertising, or tracking cookies of its own.</p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Embedded content from other services
        </h2>
        <p>
          The home page shows a Google map of the meetinghouse and the meeting&apos;s Facebook page.
          When those load, Google and Facebook may set their own cookies under their own privacy
          policies. You can avoid them by not visiting the home page, or by blocking third-party
          cookies in your browser.
        </p>

        <h2 className="font-(family-name:--font-cantata-one) text-ink text-[1.4rem] mt-8 mb-3">
          Changing your choice
        </h2>
        <p>
          Use the Cookie settings link at the bottom of any page to see the notice again and change
          your choice. You can also delete cookies at any time in your browser&apos;s settings.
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
