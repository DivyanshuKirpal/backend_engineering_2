// VolumeBarChart (section 5; board Admin · Dashboard): fourteen days of
// traded volume as bars on a scale, the highest and the latest labelled, or
// the same numbers as a table. The bars are drawn in HTML, sized by the
// presenter's numbers; the chart reads as one sentence to screen readers.
//
// The bars are drawn the way the trade page draws its price chart (F10):
// React renders the view's box, and a layout effect builds the bars inside it
// through a ref when their numbers change; its cleanup takes them away. The
// table is ordinary React.

import { useLayoutEffect, useRef } from 'react';
import { Tabs } from '../ui/Tabs.jsx';

/** An HTML element with its class, attributes, style and children. */
function el(tag, { className, style, ...attrs } = {}, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  Object.assign(node.style, style ?? {});
  node.append(...children.filter((c) => c != null && c !== ''));
  return node;
}

/** The bars and their scale: v is { summary, ticks, bars } from the presenter. */
function drawBars(v) {
  return el('div', { className: 'vbars', role: 'img', 'aria-label': v.summary }, [
    el('div', { className: 'vbars-plot' }, [
      ...v.ticks.map((t) => el('div', { className: 'vbars-grid', style: { bottom: `${t.at}%` } }, [
        el('span', { className: 'vbars-tick t-mono' }, [t.label]),
      ])),
      el('div', { className: 'vbars-row' }, v.bars.map((b) => el('div', { className: 'vbars-col' }, [
        el('div', { className: 'vbars-bar', style: { height: `${b.height}%` } }, [
          b.labelled ? el('span', { className: 'vbars-value t-mono' }, [b.value]) : null,
        ]),
      ]))),
    ]),
    el('div', { className: 'vbars-axis', 'aria-hidden': 'true' }, v.bars.map((b) => el('span', { className: 't-mono' }, [b.tick ? b.day : '']))),
  ]);
}

function VolumeTable({ v }) {
  return (
    <div className="table-wrap">
      <table className="table volume-table">
        <caption className="sr-only">Traded volume per day, newest first</caption>
        <thead><tr><th scope="col">Day</th><th scope="col" className="num">Volume · USDT</th></tr></thead>
        <tbody>{v.rows.map((r) => <tr key={r.key}><td className="t-mono">{r.day}</td><td className="num t-mono">{r.volume}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

/** v: the dashboard presenter's volume vm. */
export function VolumeBarChart({ v, onView }) {
  const view = useRef(null);
  // What the bars show, as text: they're drawn again only when it changes
  const bars = v.view === 'chart' ? JSON.stringify({ summary: v.summary, ticks: v.ticks, bars: v.bars }) : '';
  useLayoutEffect(() => {
    if (!bars) return undefined;
    const drawn = drawBars(JSON.parse(bars));
    view.current.append(drawn);
    return () => drawn.remove();
  }, [bars]);
  return (
    <section className="panel volume-panel" aria-labelledby="volume-title">
      <div className="volume-head">
        <div>
          <h2 className="volume-title" id="volume-title">Traded volume, last 14 days</h2>
          <p className="volume-sub">USDT, all four markets, full days only</p>
        </div>
        <Tabs items={v.tabs} onSelect={onView} label="Show the volume as" className="volume-tabs" />
      </div>
      <div id="volume-view" role="tabpanel" className="volume-view" aria-label={v.view === 'chart' ? 'Chart' : 'Table'} ref={view}>
        {v.view === 'chart' ? null : <VolumeTable v={v} />}
      </div>
    </section>
  );
}
