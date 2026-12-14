// MarketStatusBanner (section 5; UI kit): an ink bar with a brass pause mark,
// shown while a market is halted.

import { Icon } from '../ui/Icon.jsx';

/** vm: { pair } or null. */
export function MarketStatusBanner({ vm }) {
  if (!vm) return null;
  return (
    <div className="market-banner" role="status">
      <Icon name="pause" size={16} className="market-banner-icon" />
      <p><strong>{`${vm.pair} is halted. `}</strong>New orders are paused. You can still cancel the ones you have open.</p>
    </div>
  );
}
