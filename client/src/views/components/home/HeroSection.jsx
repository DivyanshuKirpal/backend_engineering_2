// HeroSection (section 5; Home · signed out board): the pitch on the left,
// a live BTC/USDT ladder card with a sample order on the right.

import { ErrorState, Skeleton } from '../ui/EmptyState.jsx';
import { PriceChange } from '../market/PriceChange.jsx';
import { OrderBook } from '../trade/OrderBook.jsx';

function LadderCard({ hero, onRetry }) {
  if (hero.status !== 'ready') {
    return (
      <section className="hero-card" aria-label="BTC/USDT price ladder">
        {hero.status === 'error'
          ? <ErrorState title="The live ladder didn't load" onRetry={onRetry} />
          : <Skeleton lines={10} label="Loading the live ladder" />}
      </section>
    );
  }
  return (
    <section className="hero-card" aria-labelledby="hero-ladder-title">
      <div className="hero-card-head">
        <h2 className="panel-label" id="hero-ladder-title">{hero.title}</h2>
        <PriceChange change={hero.change} className="hero-card-change" />
      </div>
      <OrderBook vm={hero} caption="BTC/USDT order book, live, with a sample buy order marked as yours" />
      <ol className="hero-timeline" aria-label="The sample order so far">
        {hero.timeline.map((step) => (
          <li key={step.key} className={`hero-step hero-step-${step.state}`}>
            <span className="hero-step-dot" aria-hidden="true" />
            <span className="hero-step-label">{step.label}</span>
            <span className={step.state === 'done' ? 'hero-step-time t-mono' : 'hero-step-wait'}>{step.detail}</span>
          </li>
        ))}
      </ol>
      <p className="hero-ledger t-mono">
        {`ledger · ${hero.ledger.type} · ${hero.ledger.asset} `}
        <strong>{hero.ledger.free}</strong>
        {' free, '}
        <strong>{hero.ledger.locked}</strong>
        {' locked'}
      </p>
    </section>
  );
}

export function HeroSection({ vm, actions }) {
  return (
    <section className="hero container" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="eyebrow">Simulated spot exchange · demo funds</p>
        <h1 className="hero-title" id="hero-title">Trade on an engine you can see into.</h1>
        <p className="hero-lede">Practise buying and selling BTC, ETH, SOL and BNB against USDT with 10,000 demo USDT. Every order shows its place in the book, its fills and the ledger entries it writes.</p>
        <div className="hero-actions">
          {vm.signedIn
            ? <a className="btn btn-primary btn-lg" href="/trade/BTC-USDT">Open the trade screen</a>
            : <a className="btn btn-primary btn-lg" href="/register">Create a demo account</a>}
          <a className="btn btn-secondary btn-lg" href="/markets">Browse markets</a>
        </div>
        {vm.signedIn ? null : <p className="hero-note">No card and no real money. New accounts start with 10,000 USDT.</p>}
      </div>
      <LadderCard hero={vm.hero} onRetry={actions.retry} />
    </section>
  );
}
