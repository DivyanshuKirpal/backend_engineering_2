// KycQueueTable and KycReviewPanel (section 5; board Admin · KYC review): the
// applications in a list, and the one open beside it with its facts, the
// document image and the decision.

import { cx } from '../../cx.js';

/** vm: the KYC presenter's vm; open(id) shows that application. */
export function KycQueueTable({ vm, open }) {
  const pending = vm.tab === 'pending';
  const rejected = vm.tab === 'rejected';
  const span = pending ? 5 : rejected ? 5 : 4;
  return (
    <table className="table kyc-table">
      <caption className="sr-only">{vm.heading}</caption>
      <thead>
        <tr>
          <th scope="col" className="col-applicant">Applicant</th>
          <th scope="col" className="col-country">Country</th>
          <th scope="col" className="col-document">Document</th>
          {pending
            ? <><th scope="col" className="col-sent">Sent</th><th scope="col" className="num col-waiting">Waiting</th></>
            : <><th scope="col" className="col-decided">Decided</th>{rejected ? <th scope="col">Reason</th> : null}</>}
        </tr>
      </thead>
      <tbody>
        {vm.rows.length
          ? vm.rows.map((r) => (
            <tr key={r.key} className={cx({ current: r.current }) || undefined}>
              <th scope="row" className="col-applicant">
                <button type="button" className="kyc-open" aria-current={r.current ? 'true' : undefined} onClick={() => open(r.key)}>{r.name}</button>
              </th>
              <td>{r.country}</td>
              <td>{r.document}</td>
              {pending
                ? <><td className="t-mono">{r.sent}</td><td className={cx('num t-mono', { 'queue-wait-oldest': r.oldest })}>{r.waited}</td></>
                : <><td className="t-mono">{r.decided}</td>{rejected ? <td className="kyc-reason">{r.reason}</td> : null}</>}
            </tr>
          ))
          : <tr><td colSpan={span} className="kyc-empty">{vm.empty}</td></tr>}
      </tbody>
    </table>
  );
}

// The whole document has to be readable, so it is fitted into the frame, never cropped to fill it
const FITTED = { display: 'block', width: '100%', height: '100%', objectFit: 'contain' };
// The drawn stand-in's four lines of text, as fixed slots
const DOC_LINES = ['name', 'number', 'born', 'expires'];

/** The uploaded image in its frame, or the drawn stand-in (a photo and four lines of text) when there is none. */
function DocumentFrame({ image: { status, src, alt }, words: { sent, none }, onFailed }) {
  const caption = status === 'error' ? 'The image didn\'t load.' : status === 'ready' ? (src ? sent : none) : 'Opening the image…';
  return (
    <figure className={cx('doc-placeholder', `doc-${status}`)}>
      {src
        ? (
          <div key="image" className="doc-shape">
            <img key={src} className="doc-image" src={src} alt={alt} style={FITTED} onError={() => onFailed(src)} />
          </div>
        )
        : (
          <div key="drawn" className="doc-shape" aria-hidden="true">
            <span className="doc-photo" />
            <span className="doc-lines">{DOC_LINES.map((line) => <span key={line} className="doc-line" />)}</span>
          </div>
        )}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** r: the KYC presenter's review vm. */
export function KycReviewPanel({ r, actions }) {
  return (
    <section className="panel kyc-review" aria-labelledby="kyc-review-name">
      <div className="kyc-review-head">
        <h2 className="kyc-review-name" id="kyc-review-name">{r.name}</h2>
        <p>{r.meta}</p>
      </div>
      <dl className="kyc-review-facts">
        {r.facts.map((f) => (
          <div key={f.key}>
            <dt>{f.label}</dt>
            <dd>{f.value}{f.mono ? <>{' '}<span className="t-mono kyc-review-mono">{f.mono}</span></> : null}</dd>
          </div>
        ))}
      </dl>
      <div className="kyc-review-image">
        <h3 className="panel-label">Document image</h3>
        <DocumentFrame image={r.image} words={{ sent: 'As it was sent. Streamed to admins only.', none: 'Placeholder. The real image is streamed to admins only.' }} onFailed={actions.imageFailed} />
        {r.selfie == null
          ? null
          : r.selfie.status === 'idle'
            ? <button type="button" className="btn btn-quiet btn-sm kyc-selfie-btn" onClick={actions.openSelfie}>Open the selfie</button>
            : <DocumentFrame image={r.selfie} words={{ sent: 'The selfie, as it was sent.', none: 'Selfie placeholder.' }} onFailed={actions.imageFailed} />}
        <p className="kyc-review-note">{r.note}</p>
      </div>
      {r.decision
        ? <p className={cx('kyc-review-decision', `tone-${r.decision.tone}`)}>{r.decision.text}</p>
        : (
          <div className="kyc-review-actions">
            <button type="button" className="btn btn-buy" disabled={r.deciding} onClick={actions.approve}>{r.deciding ? 'Approving…' : 'Approve'}</button>
            <button type="button" className="btn btn-danger-outline" disabled={r.deciding} onClick={actions.startReject}>Reject with a reason</button>
          </div>
        )}
    </section>
  );
}
