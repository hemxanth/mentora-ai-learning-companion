import { useLocation } from 'react-router-dom'

export function LegalPage() {
  const privacy = useLocation().pathname.includes('privacy')
  return (
    <div className="sr-page">
      <article className="sr-wrap sr-panel" style={{ maxWidth: 760 }}>
        <div className="sr-kicker">{privacy ? 'Privacy' : 'Terms'}</div>
        <h1 className="sr-display" style={{ fontSize: 48 }}>
          {privacy ? 'Privacy policy' : 'Terms and conditions'}
        </h1>
        {privacy ? (
          <>
            <p>SMARTROUTE AI in this build stores demonstration data only in your browser’s local storage. Student names, messages, and the sample sign-in are not uploaded.</p>
            <p>The page loads a typeface from Google Fonts and plays a royalty-free city video from this site. There is no analytics account and no advertising tracker in this prototype.</p>
            <p>Do not enter real student records, passwords you use elsewhere, or emergency information. Reset demo data from the footer to clear what this browser saved.</p>
          </>
        ) : (
          <>
            <p>This website is a product demonstration for review. It does not provide live school transport, GPS tracking, identity verification, or emergency response.</p>
            <p>Prices shown are illustrative and are not an offer to sell a subscription. Sample testimonials are fictional. Footage is stock video of city traffic at night.</p>
            <p>Use the emergency control only to see how a demo alert appears. It will not contact a person or a service.</p>
          </>
        )}
      </article>
    </div>
  )
}
