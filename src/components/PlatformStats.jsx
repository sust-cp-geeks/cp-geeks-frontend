import React from 'react';
import { parseApiDate } from '../api';
import { rankClassFor } from '../utils/rank';
import './PlatformStats.css';

// Matches across Codeforces, AtCoder, and Profile so "last updated" reads identically.
function formatSynced(isoString) {
  const d = parseApiDate(isoString);
  if (!d) return null;
  return d.toLocaleString('en-US', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export function SolveCountBars({ periodData }) {
  if (!periodData) return null;
  // An empty window used to render seven blank tracks, which reads as a
  // broken chart rather than a quiet month.
  if (!periodData.total) {
    return (
      <div className="solve-bars-container">
        <h4>Total Solves: 0</h4>
        <p className="solve-bars-empty">No solves in this period</p>
      </div>
    );
  }
  const maxVal = Math.max(...Object.values(periodData.buckets));

  return (
    <div className="solve-bars-container">
      <h4>Total Solves: {periodData.total}</h4>
      <div className="solve-bars">
        {/* The API sends these as an object, and its keys sort as strings —
            "500-999" lands after "3000+". Order by the lower bound instead of
            trusting key order, which JSON does not guarantee anyway. */}
        {Object.entries(periodData.buckets)
          .sort(([a], [b]) => parseInt(a, 10) - parseInt(b, 10))
          .map(([bucket, count]) => (
            <div key={bucket} className="solve-bar-wrapper">
              <span className="bucket-label">{bucket}</span>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{ width: `${maxVal > 0 ? (count / maxVal) * 100 : 0}%` }}
                >
                  <span className="bar-count">{count > 0 ? count : ''}</span>
                </div>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

const SOLVE_PERIODS = [
  ['last_1_month', 'Last 1 Month'],
  ['last_6_months', 'Last 6 Months'],
  ['last_1_year', 'Last 1 Year'],
];

export default function PlatformStatsSummary({ platform, stats }) {
  if (!stats) return null;

  const isAtcoder = platform === 'atcoder';
  const handle = isAtcoder ? stats.atcoder_handle : stats.codeforces_handle;
  // AtCoder ratings can legitimately be 0; on Codeforces 0/null means Unrated.
  const formatRating = (val) => (isAtcoder ? (val ?? 'Unrated') : (val || 'Unrated'));

  return (
    <>
      <div className="profile-stats-header">
        <h2 className={rankClassFor(platform, stats.current_rating, stats.current_rank)}>
          {handle}
        </h2>
        <div className="rank-badges">
          <span className="badge current-badge">
            Rating:{' '}
            <strong className={rankClassFor(platform, stats.current_rating, stats.current_rank)}>
              {formatRating(stats.current_rating)} ({stats.current_rank || 'N/A'})
            </strong>
          </span>
          <span className="badge max-badge">
            Max:{' '}
            <strong className={rankClassFor(platform, stats.max_rating, stats.max_rank)}>
              {formatRating(stats.max_rating)} ({stats.max_rank || 'N/A'})
            </strong>
          </span>
        </div>
      </div>

      {/* The backend serves the last synced values when Codeforces is
          unreachable, rather than failing the whole page. Say so — a
          six-hour-old rating presented as current is worse than a
          slightly awkward banner. */}
      {!isAtcoder && stats.stale && (
        <div className="stats-error-banner">
          {stats.sync_error
            ? `Codeforces could not be reached, and the last refresh of this handle failed: ${stats.sync_error}`
            : 'Codeforces is unreachable right now. Rating and rank below are from our last successful sync; recent activity is unavailable until it returns.'}
          {stats.synced_at && ` Last updated ${formatSynced(stats.synced_at)}.`}
        </div>
      )}

      {/* AtCoder data is refreshed on a schedule rather than fetched live,
          so say how old it is alongside the all-time solve count. */}
      {isAtcoder && (stats.synced_at || stats.solved_count != null) && (
        <p className="stats-synced-note">
          {stats.synced_at ? `Updated ${formatSynced(stats.synced_at)} · ` : ''}
          {stats.solved_count ?? 0} problems solved all-time
        </p>
      )}

      {isAtcoder && stats.sync_error && (
        <div className="stats-error-banner">
          Last refresh failed for this handle — it may be misspelled.
        </div>
      )}

      {(isAtcoder || !stats.stale) && stats.solve_counts && (
        <div className="stats-grid">
          {SOLVE_PERIODS.map(([key, label]) => (
            <div key={key} className="stats-box">
              <h3>{label}</h3>
              <SolveCountBars periodData={stats.solve_counts[key]} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
