// HomePage (section 5; board Home · signed out).

import { createHomePresenter } from '../../../presenters/market/home.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { CtaBanner } from '../../components/home/CtaBanner.jsx';
import { FeatureGrid } from '../../components/home/FeatureGrid.jsx';
import { HeroSection } from '../../components/home/HeroSection.jsx';
import { TickerStrip } from '../../components/home/TickerStrip.jsx';
import { TopMoversCard } from '../../components/home/TopMoversCard.jsx';

export const styles = ['/styles/components/ladder.css', '/styles/pages/home.css'];
export const title = () => 'Simulated spot exchange';

export default function HomePage() {
  const { vm, actions } = usePresenter(createHomePresenter);
  return (
    <div className="home">
      <HeroSection vm={vm} actions={actions} />
      <TickerStrip items={vm.strip} />
      <section className="movers container" aria-labelledby="movers-title">
        <div className="home-heading-row">
          <h2 className="home-heading" id="movers-title">The last 24 hours</h2>
          <a className="link" href="/markets">All markets</a>
        </div>
        <div className="movers-grid">
          <TopMoversCard id="gainers" label="Gainers" rows={vm.movers.gainers} kind="change" empty="Nothing is up on the day." />
          <TopMoversCard id="losers" label="Losers" rows={vm.movers.losers} kind="change" empty="Nothing is down on the day." />
          <TopMoversCard id="traded" label="Most traded" rows={vm.movers.traded} kind="volume" empty="No trades yet." />
        </div>
      </section>
      <FeatureGrid />
      {vm.signedIn ? null : <CtaBanner />}
    </div>
  );
}
