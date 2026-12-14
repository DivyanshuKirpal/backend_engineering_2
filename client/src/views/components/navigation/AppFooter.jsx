// The footer (section 5, Footer; Components board AppFooter).

import { Brand } from './Brand.jsx';

const COLUMNS = [
  ['Exchange', [['Markets', '/markets'], ['Trade', '/trade/BTC-USDT'], ['Convert', '/convert'], ['Fees', '/fees']]],
  ['Account', [['Wallet', '/wallet'], ['Orders', '/orders'], ['Security', '/account/security'], ['Verification', '/account/verification']]],
  ['Legal', [['Terms of use', '/legal/terms'], ['Privacy', '/legal/privacy'], ['Risk notice', '/legal/risk']]],
];

export function AppFooter() {
  return (
    <footer className="app-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-about">
            <Brand href="/" onInk />
            <p>A simulated spot exchange for BTC, ETH, SOL and BNB against USDT. Demo funds only: no real money and no blockchain.</p>
          </div>
          {COLUMNS.map(([title, links]) => (
            <nav key={title} className="footer-col" aria-label={title}>
              <h2 className="footer-title">{title}</h2>
              <ul className="plain">
                {links.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}
              </ul>
            </nav>
          ))}
        </div>
        <div className="footer-bottom">
          <p>© 2026 Orichal</p>
          <p>Prices follow a public market feed, or a random walk when the feed is offline.</p>
        </div>
      </div>
    </footer>
  );
}
