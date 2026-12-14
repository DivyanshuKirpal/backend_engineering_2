// PriceChart and ChartToolbar (section 5; board Trade, the PRICE panel): a
// hand-drawn SVG candle chart (section 8: in place of Lightweight Charts)
// with volume bars, round-number grid lines, the last price as a dotted line
// and an ink tag on the axis, and time labels on round local times. The
// presenter gives every position as a share of the plot; the view measures
// itself, reports its room, and turns the shares into pixels.
//
// React (F10) renders the box and its states, and leaves the drawing to two
// effects that reach the box through a ref, the way a chart library would:
// - a ResizeObserver measures the box when it appears and whenever its size
//   changes, and tells the presenter (setRoom); its cleanup disconnects it;
// - the drawing builds the SVG with DOM calls when the plot changes, its data
//   or its size, and not when the rest of the trade page does (the book, the
//   readout). Its cleanup removes the SVG, with the listeners on it.

import { useEffect, useLayoutEffect, useRef } from 'react';
import { cx } from '../../cx.js';

const TIME_AXIS = 26;
const GAP = 4;
const SVG = 'http://www.w3.org/2000/svg';

/** Pixel layout for a chart of this size; narrow charts (phones) pack tighter. */
function geometry(width, height) {
  const narrow = width < 520;
  const axis = narrow ? 62 : 68;
  const left = narrow ? 8 : 12;
  const plotRight = width - axis - GAP;
  const plotWidth = Math.max(40, plotRight - left);
  const slots = Math.max(10, Math.floor(plotWidth / (narrow ? 7.3 : 8.5)));
  const volume = Math.round(Math.min(67, Math.max(36, height * 0.16)));
  const volumeBottom = height - TIME_AXIS;
  const volumeTop = volumeBottom - volume;
  return {
    narrow, axis, left, plotRight, plotWidth, slots,
    priceTop: 8,
    priceBottom: volumeTop - 12,
    volumeTop,
    volumeBottom,
  };
}

/** An SVG element with its attributes (null ones left out) and children. */
function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) if (value != null) node.setAttribute(name, String(value));
  node.append(...children.filter((c) => c != null));
  return node;
}

/** The whole plot as an <svg>, sized to the box the presenter was told about. */
function drawPlot(plot, label, onHover) {
  const { width, height } = plot;
  const g = geometry(width, height);
  const step = g.plotWidth / plot.slots;
  const body = Math.max(1, step * 0.625);
  const px = (x) => g.left + x * g.plotWidth;
  const py = (y) => g.priceTop + y * (g.priceBottom - g.priceTop);
  const crisp = (v) => Math.round(v) + 0.5;
  const lastY = py(plot.last.y);
  const tagHalf = 9.5;
  const offset = plot.slots - plot.candles.length;

  const chart = svg('svg', { class: 'chart-svg', width, height, viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': label }, [
    svg('g', { class: 'chart-grid', 'aria-hidden': 'true' }, plot.grid.map((line) => svg('line', {
      x1: 0, x2: g.plotRight, y1: crisp(py(line.y)), y2: crisp(py(line.y)),
    }))),
    svg('g', { class: 'chart-volume', 'aria-hidden': 'true' }, plot.candles.map((c) => {
      const tall = Math.max(1, c.volume * (g.volumeBottom - g.volumeTop));
      return svg('rect', { x: px(c.x) - body / 2, y: g.volumeBottom - tall, width: body, height: tall });
    })),
    svg('line', { class: 'chart-last-line', x1: 0, x2: g.plotRight, y1: crisp(lastY), y2: crisp(lastY), 'aria-hidden': 'true' }),
    svg('g', { class: 'chart-candles', 'aria-hidden': 'true' }, plot.candles.map((c) => {
      const x = px(c.x);
      const top = py(Math.min(c.open, c.close));
      const tall = Math.max(1, py(Math.max(c.open, c.close)) - top);
      return svg('g', { class: c.up ? 'candle-up' : 'candle-down' }, [
        svg('line', { x1: crisp(x - 0.5), x2: crisp(x - 0.5), y1: py(c.high), y2: py(c.low) }),
        svg('rect', { x: x - body / 2, y: top, width: body, height: tall }),
      ]);
    })),
    svg('g', { class: 'chart-axis', 'aria-hidden': 'true' }, plot.grid
      .filter((line) => Math.abs(py(line.y) - lastY) > tagHalf + 6)
      .map((line) => svg('text', { x: g.plotRight + GAP + 6, y: py(line.y) + 4 }, [line.label]))),
    svg('g', { class: cx('chart-last-tag', `tone-${plot.last.tone}`), 'aria-hidden': 'true' }, [
      svg('rect', { x: width - g.axis, y: lastY - tagHalf, width: g.axis, height: tagHalf * 2 }),
      svg('text', { x: width - g.axis + 5, y: lastY + 4 }, [g.narrow ? plot.last.short : plot.last.label]),
    ]),
    svg('g', { class: 'chart-times', 'aria-hidden': 'true' }, plot.times.map((t) => svg('text', {
      x: px(t.x), y: height - 10, 'text-anchor': 'middle',
    }, [t.label]))),
  ]);
  // The candle under the pointer feeds the readout above the chart
  chart.addEventListener('pointermove', (e) => {
    const box = chart.getBoundingClientRect();
    const i = Math.floor((e.clientX - box.left - g.left) / step) - offset;
    onHover(i >= 0 && i < plot.candles.length ? i : null);
  });
  chart.addEventListener('pointerleave', () => onHover(null));
  return chart;
}

function ChartState({ vm, onRetry }) {
  if (vm.status === 'error') return <div className="chart-state"><p>{vm.error}</p><button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>Try again</button></div>;
  if (vm.status === 'loading') return <div className="chart-state" role="status"><span className="spinner" aria-hidden="true" />Loading candles…</div>;
  if (vm.status === 'empty') return <div className="chart-state"><p>No trades in this range yet.</p></div>;
  return null;
}

/**
 * vm: the chart presenter's vm. actions: { setRoom, hover, retry }.
 * The box takes its size from the panel; the SVG is drawn once it is measured.
 */
export function PriceChart({ vm, actions, id = null }) {
  const box = useRef(null);

  useEffect(() => {
    const node = box.current;
    const report = () => {
      const width = Math.floor(node.clientWidth);
      const height = Math.floor(node.clientHeight);
      if (!width || !height) return;
      const g = geometry(width, height);
      actions.setRoom({ slots: g.slots, width, height, priceHeight: g.priceBottom - g.priceTop });
    };
    const observer = new ResizeObserver(report);
    observer.observe(node);
    report();
    return () => observer.disconnect();
  }, [actions]);

  // The presenter builds a new plot object on every change of the page, so
  // the drawing follows its content: the same text, no new drawing. A layout
  // effect runs before the browser paints, so an old chart never shows beside
  // the loading line of the next interval.
  const drawing = vm.status === 'ready' && vm.plot?.width ? JSON.stringify([vm.plot, vm.label]) : '';
  useLayoutEffect(() => {
    if (!drawing) return undefined;
    const [plot, label] = JSON.parse(drawing);
    const chart = drawPlot(plot, label, actions.hover);
    box.current.append(chart);
    return () => chart.remove();
  }, [drawing, actions]);

  return <div className="chart" id={id ?? undefined} ref={box}><ChartState vm={vm} onRetry={actions.retry} /></div>;
}

/** The interval buttons and, on wide screens, the hovered or last candle's O, H, L and C. */
export function ChartToolbar({ vm, actions, readout = true }) {
  const o = vm.ohlc;
  return (
    <>
      <div className="interval-group" role="group" aria-label="Candle interval">
        {vm.intervals.map((i) => (
          <button
            key={i.key}
            type="button"
            className={cx('interval-btn', 't-mono', { current: i.current })}
            aria-pressed={String(i.current)}
            aria-label={i.name}
            onClick={() => actions.setInterval(i.key)}
          >
            {i.label}
          </button>
        ))}
      </div>
      {readout && o
        ? (
          <p className="chart-ohlc t-mono" aria-live="off">
            <span className="sr-only">{`Candle at ${o.time}: `}</span>
            <abbr title="Open">O</abbr>{' '}<span>{o.open}</span>{' '}
            <abbr title="High">H</abbr>{' '}<span>{o.high}</span>{' '}
            <abbr title="Low">L</abbr>{' '}<span>{o.low}</span>{' '}
            <abbr title="Close">C</abbr>{' '}<span className={`tone-${o.tone}`}>{o.close}</span>
          </p>
        )
        : null}
    </>
  );
}
