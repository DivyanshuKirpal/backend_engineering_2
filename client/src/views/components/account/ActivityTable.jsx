// ActivityTable (section 5; board Account · Security): recent security
// events, newest first. Failed attempts read in red, in bold.

import { cx } from '../../cx.js';
import { ErrorState, Skeleton } from '../ui/EmptyState.jsx';
import { Panel } from '../ui/Panel.jsx';

function Body({ activity, loadMoreActivity, retryActivity }) {
  if (activity.status === 'error') return <ErrorState title="Your activity didn't load" body="Check the connection and try again." onRetry={retryActivity} />;
  if (activity.status !== 'ready') return <Skeleton lines={5} label="Loading your activity" />;
  return (
    <>
      <div className="table-wrap">
        <table className="table activity-table">
          <caption className="sr-only">Recent security activity, newest first</caption>
          <thead>
            <tr>
              <th scope="col" className="col-when">When</th>
              <th scope="col" className="col-what">What happened</th>
              <th scope="col" className="col-device">Device</th>
              <th scope="col">IP address</th>
            </tr>
          </thead>
          <tbody>
            {activity.rows.length
              ? activity.rows.map((r) => (
                <tr key={r.key}>
                  <td className="t-mono">{r.when}</td>
                  <td className={cx({ 'activity-warning': r.warning }) || undefined}>{r.what}</td>
                  <td>{r.device}</td>
                  <td className="t-mono">{r.ip}</td>
                </tr>
              ))
              : <tr><td colSpan={4} className="activity-empty">Nothing yet.</td></tr>}
          </tbody>
        </table>
      </div>
      {activity.hasMore
        ? (
          <div className="activity-foot">
            <button type="button" className="btn btn-secondary btn-sm" disabled={activity.loadingMore} onClick={loadMoreActivity}>{activity.loadingMore ? 'Loading…' : 'Load older'}</button>
          </div>
        )
        : null}
    </>
  );
}

/** activity: { status, rows, hasMore, loadingMore }. */
export function ActivityTable({ activity, loadMoreActivity, retryActivity }) {
  return (
    <Panel label="Recent activity" labelId="activity-label" className="activity-panel" flush>
      <Body activity={activity} loadMoreActivity={loadMoreActivity} retryActivity={retryActivity} />
    </Panel>
  );
}
