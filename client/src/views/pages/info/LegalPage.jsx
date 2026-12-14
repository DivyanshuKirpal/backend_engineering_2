// LegalPage (section 5): the terms of use, privacy and risk notice, one at a
// time, each opening with what Orichal is. Not drawn yet. The slug comes from
// the address (useParams), and each slug gets its own presenter.

import { Fragment } from 'react';
import { useParams } from 'react-router';
import { createLegalPresenter, legalTitle } from '../../../presenters/info/legal.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { cx } from '../../cx.js';

export const styles = ['/styles/pages/info.css'];
export const title = (route) => legalTitle(route?.params?.slug);

const legalFor = (slug) => createLegalPresenter({ slug });

export default function LegalPage() {
  const { slug } = useParams();
  const { vm } = usePresenter(legalFor, [slug]);
  return (
    <div className="container page info-page legal-page">
      <div className="page-head">
        <h1 className="t-title" id="legal-title">{vm.title}</h1>
        <p>{vm.updated}</p>
      </div>
      <nav className="tabs tabs-segment legal-nav" aria-label="Legal pages">
        {vm.tabs.map((t) => (
          <a key={t.key} className={cx('tab', { current: t.current })} href={t.href} aria-current={t.current ? 'page' : undefined}>{t.label}</a>
        ))}
      </nav>
      {vm.found
        ? (
          <article className="panel legal-doc" aria-labelledby="legal-title">
            <p className="legal-banner">{vm.simulator}</p>
            {vm.sections.map((sec) => (
              <Fragment key={sec.key}>
                <h2>{sec.heading}</h2>
                {sec.body ? sec.body.map((para) => <p key={para}>{para}</p>) : null}
                {sec.list ? <ul>{sec.list.map((item) => <li key={item}>{item}</li>)}</ul> : null}
              </Fragment>
            ))}
          </article>
        )
        : <section className="panel legal-doc"><p>There&apos;s no legal page by that name. Pick one above.</p></section>}
      <p className="undesigned-note">Not drawn yet: set in the account pages&apos; panels.</p>
    </div>
  );
}
