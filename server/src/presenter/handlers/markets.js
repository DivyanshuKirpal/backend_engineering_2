// Asset and market routes (section 4, market.routes.js), served from the
// market simulator's live state. The asset list and the market list read
// through the cache (model/cache.js, F7): cache:assets for 300 s, and
// cache:markets for 30 s with the markets' rules and status. The live ticker is
// added to every answer, so a cached list never shows an old price.

import { cached } from '../../model/cache.js';
import { db } from '../../model/store.js';
import { badRequest, notFound } from '../../lib/errors.js';
import * as market from '../../model/exchange/market.js';

/** A market's rules and status: what the cache keeps. */
const rulesOf = (config) => ({
  symbol: config.symbol, baseAsset: config.baseAsset, quoteAsset: config.quoteAsset, status: config.status,
  tickSize: config.tickSize, stepSize: config.stepSize, minQty: config.minQty, minNotional: config.minNotional,
  makerFeeRate: config.makerFeeRate, takerFeeRate: config.takerFeeRate,
});

export function marketDto(config) {
  return { ...rulesOf(config), ticker: market.ticker(config.symbol) };
}

const xCache = (hit) => (hit ? 'HIT' : 'MISS');

const listed = (symbol) => {
  const config = db().markets.find((m) => m.symbol === symbol && m.status !== 'delisted');
  if (!config) throw notFound('That market doesn\'t exist.');
  return config;
};

export default [
  ['GET', '/assets', async () => {
    const { value, hit } = await cached('cache:assets', 300, () => db().assets.filter((a) => a.status === 'active').map((a) => ({ ...a })));
    return { data: { assets: value }, cache: xCache(hit) };
  }],

  ['GET', '/assets/:code', (ctx) => {
    const asset = db().assets.find((a) => a.code === String(ctx.params.code).toUpperCase() && a.status === 'active');
    if (!asset) throw notFound('That asset doesn\'t exist.');
    const markets = db().markets.filter((m) => m.status !== 'delisted' && (m.baseAsset === asset.code || m.quoteAsset === asset.code)).map((m) => m.symbol);
    return { data: { asset: { ...asset }, markets } };
  }],

  ['GET', '/markets', async () => {
    const { value, hit } = await cached('cache:markets', 30, () => db().markets.filter((m) => m.status !== 'delisted').map(rulesOf));
    return { data: { markets: value.map((m) => ({ ...m, ticker: market.ticker(m.symbol) })) }, cache: xCache(hit) };
  }],

  ['GET', '/markets/:symbol', (ctx) => ({ data: { market: marketDto(listed(ctx.params.symbol)) } })],

  ['GET', '/markets/:symbol/orderbook', (ctx) => {
    listed(ctx.params.symbol);
    return { data: market.snapshot(ctx.params.symbol, ctx.query.depth ?? 50) };
  }],

  ['GET', '/markets/:symbol/trades', (ctx) => {
    listed(ctx.params.symbol);
    return { data: { trades: market.trades(ctx.params.symbol, 50) } };
  }],

  ['GET', '/markets/:symbol/candles', (ctx) => {
    listed(ctx.params.symbol);
    const { interval = '1h', limit = 500 } = ctx.query;
    const candles = market.candles(ctx.params.symbol, interval, limit);
    if (!candles) throw badRequest('Unknown interval.', { interval: 'value' });
    return { data: { candles } };
  }],
];
