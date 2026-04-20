'use client';

/**
 * AgentAnalyticsPage
 * 
 * Full-page analytics view for iframe-type agents.
 * 
 * ── BACKEND CONTRACT ────────────────────────────────────────────────────────
 * 
 * GET /agents/:agentId/analytics?period=7d|30d|90d
 * 
 * Response shape: AgentAnalyticsData (see bottom of file)
 * ── END CONTRACT ─────────────────────────────────────────────────────────────
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  DollarSign,
  Target,
  MessageSquare,
  TrendingUp,
  Zap,
  Clock,
  HelpCircle,
  RefreshCw,
  AlertCircle,
  Users,
  BarChart2,
  Star,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import { Agent } from '@/types/api';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api-client';

// ============================================================================
// Types — mirrors the backend response contract
// ============================================================================

export type AnalyticsPeriod = '7d' | '30d' | '90d';

export interface AgentAnalyticsDailyPoint {
  date: string;           // ISO date string, e.g. "2026-04-15"
  queries: number;
  resolved: number;
  avgResponseMs: number;
}

export interface AgentAnalyticsTopQuery {
  query: string;
  count: number;
  avgRatingPercent?: number;
}

export interface AgentAnalyticsData {
  agentId: string;
  period: AnalyticsPeriod;
  generatedAt: string;

  // Usage
  totalQueries: number;
  resolvedQueries: number;
  unresolvedQueries: number;
  resolutionRatePercent: number;
  totalSessions: number;
  uniqueUsers: number;
  avgQueriesPerSession: number;

  // Timing
  avgResponseMs: number;
  p95ResponseMs: number;
  avgSessionTimeMs: number;

  // Quality
  accuracyPercent: number;
  positiveFeedback: number;
  negativeFeedback: number;
  feedbackCount: number;

  // Billing
  totalCostUsd: number;
  costPerQueryUsd: number;
  monthlySpendUsd: number;
  budgetUsd?: number;

  // Breakdowns
  topQueries: AgentAnalyticsTopQuery[];
  dailyBreakdown: AgentAnalyticsDailyPoint[];
}

// ============================================================================
// Fetch helper
// ============================================================================

async function fetchAgentAnalytics(
  agent: Agent,
  period: AnalyticsPeriod,
): Promise<{ data: AgentAnalyticsData }> {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL || '/api';
  const { getAuthToken } = await import('@/lib/cookie-utils');
  const token = getAuthToken();

  const res = await fetch(`${base}/agents/${agent.id}/analytics?period=${period}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: `Request failed (${res.status})` }));
    throw new Error(err.message || `Analytics request failed (${res.status})`);
  }

  const data: AgentAnalyticsData = await res.json();
  return { data };
}

// ============================================================================
// Component
// ============================================================================

interface AgentAnalyticsPageProps {
  agent: Agent;
}

const PERIOD_LABELS: Record<AnalyticsPeriod, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
};

export const AgentAnalyticsPage: React.FC<AgentAnalyticsPageProps> = ({ agent }) => {
  const [period, setPeriod] = useState<AnalyticsPeriod>('30d');
  const [data, setData] = useState<AgentAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: result } = await fetchAgentAnalytics(agent, period);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, [agent, period]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-[var(--bg-secondary)]" style={{ scrollbarWidth: 'thin' }}>
      {/* ── Header ── */}
      <div className="sticky top-0 z-10 bg-[var(--bg-secondary)] border-b border-[var(--border-primary)] px-8 py-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Analytics</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">{agent.name} — performance overview</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Period selector */}
          <div className="flex items-center gap-1 p-1 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-xl">
            {(Object.keys(PERIOD_LABELS) as AnalyticsPeriod[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
                  period === p
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]',
                )}
              >
                {PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="p-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="p-8 space-y-8 flex-1">
        {loading ? (
          <AnalyticsSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : data ? (
          <>
            {/* ── Row 1: Overview Metrics ── */}
            <Section title="Overview" icon={Activity}>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard
                  label="Total Queries"
                  value={data.totalQueries.toLocaleString()}
                  icon={MessageSquare}
                  accentClass="bg-blue-500/10 text-blue-500"
                />
                <StatCard
                  label="Sessions"
                  value={data.totalSessions.toLocaleString()}
                  icon={Users}
                  accentClass="bg-violet-500/10 text-violet-500"
                  trend={`${data.avgQueriesPerSession.toFixed(1)} Q/session`}
                />
                <StatCard 
                  label="Total Cost" 
                  value={`$${data.totalCostUsd.toFixed(2)}`} 
                  icon={DollarSign} 
                  accentClass="bg-emerald-500/10 text-emerald-500" 
                />
                <StatCard 
                  label="Per Query" 
                  value={`$${data.costPerQueryUsd.toFixed(4)}`} 
                  icon={TrendingUp} 
                  accentClass="bg-indigo-500/10 text-indigo-500" 
                />
              </div>
            </Section>

            {/* ── Row 2: Performance ── */}
            <Section title="Performance" icon={Clock}>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard
                  label="Avg Session Time"
                  value={data.avgSessionTimeMs >= 60000 
                    ? `${(data.avgSessionTimeMs / 60000).toFixed(1)}m` 
                    : `${(data.avgSessionTimeMs / 1000).toFixed(0)}s`}
                  icon={Clock}
                  accentClass="bg-sky-500/10 text-sky-500"
                />
                <StatCard
                  label="Avg Response"
                  value={data.avgResponseMs >= 1000
                    ? `${(data.avgResponseMs / 1000).toFixed(1)}s`
                    : `${data.avgResponseMs}ms`}
                  icon={Zap}
                  accentClass="bg-amber-500/10 text-amber-500"
                  trend={`P95: ${data.p95ResponseMs >= 1000
                    ? `${(data.p95ResponseMs / 1000).toFixed(1)}s`
                    : `${data.p95ResponseMs}ms`}`}
                />
                <StatCard
                  label="No Response Queries"
                  value={data.unresolvedQueries.toLocaleString()}
                  icon={AlertCircle}
                  accentClass="bg-red-500/10 text-red-500"
                  trend={`${data.resolutionRatePercent}% resolved total`}
                />
                <StatCard
                  label="Answer Accuracy"
                  value={`${data.accuracyPercent}%`}
                  icon={Target}
                  accentClass={data.accuracyPercent >= 90 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}
                  trend={data.accuracyPercent >= 90 ? 'Excellent tracking' : 'Needs attention'}
                  trendPositive={data.accuracyPercent >= 90}
                />
              </div>
            </Section>

            {/* ── Row 3: Daily trend bar chart ── */}
            {data.dailyBreakdown.length > 0 && (
              <Section title="Daily Queries" icon={TrendingUp}>
                <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-primary)] p-5">
                  <MiniBarChart data={data.dailyBreakdown} />
                </div>
              </Section>
            )}

            {/* Billing row was merged into Overview */}

            {/* ── Row 5: Top Queries ── */}
            {data.topQueries.length > 0 && (
              <Section title="Top Queries" icon={HelpCircle}>
                <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-primary)] overflow-hidden">
                  {data.topQueries.map((item, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        'flex items-center justify-between px-5 py-3.5',
                        idx !== data.topQueries.length - 1 && 'border-b border-[var(--border-primary)]',
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-muted)] text-[11px] font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <p className="text-sm text-[var(--text-primary)] truncate">{item.query}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-4">
                        {item.avgRatingPercent != null && (
                          <span className="flex items-center gap-1 text-xs text-amber-500 font-semibold">
                            <Star className="w-3 h-3" />
                            {item.avgRatingPercent}%
                          </span>
                        )}
                        <span className="text-xs font-bold text-[var(--text-muted)] bg-[var(--bg-tertiary)] px-2.5 py-1 rounded-full">
                          {item.count}×
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {/* ── Meta footer ── */}
            <p className="text-[10px] text-[var(--text-muted)] text-center pb-2">
              Data for {PERIOD_LABELS[data.period]} · Generated {new Date(data.generatedAt).toLocaleString()}
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
};

// ============================================================================
// Sub-components
// ============================================================================

function Section({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-[0.18em] mb-4 flex items-center gap-2">
        <Icon className="w-3.5 h-3.5" />
        {title}
      </h3>
      {children}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  accentClass,
  trend,
  trendPositive,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  accentClass: string;
  trend?: string;
  trendPositive?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)]">
      <div className={cn('p-2.5 rounded-xl flex-shrink-0', accentClass)}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] text-[var(--text-muted)] font-semibold uppercase tracking-wider mb-0.5">{label}</p>
        <p className="text-xl font-bold text-[var(--text-primary)] leading-none mb-1">{value}</p>
        {trend && (
          <p className={cn('text-[11px] font-medium', trendPositive ? 'text-emerald-500' : 'text-[var(--text-muted)]')}>
            {trend}
          </p>
        )}
      </div>
    </div>
  );
}

function MiniBarChart({ data }: { data: AgentAnalyticsDailyPoint[] }) {
  const maxQ = Math.max(...data.map((d) => d.queries), 1);
  return (
    <div className="w-full">
      <div className="flex items-end gap-1.5 h-28">
        {data.map((point, i) => {
          const pct = (point.queries / maxQ) * 100;
          const resolvedPct = point.queries > 0 ? (point.resolved / point.queries) * 100 : 0;
          return (
            <div key={i} className="flex-1 h-full flex flex-col justify-end group relative" title={`${point.date}: ${point.queries} queries, ${point.resolved} resolved`}>
              <div className="w-full rounded-t-sm overflow-hidden" style={{ height: `${Math.max(pct, 2)}%` }}>
                <div className="w-full bg-blue-500/20 h-full rounded-t-sm relative">
                  <div
                    className="absolute bottom-0 left-0 right-0 bg-blue-500 rounded-t-sm transition-all"
                    style={{ height: `${resolvedPct}%` }}
                  />
                </div>
              </div>
              {/* Tooltip */}
              <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center z-10 pointer-events-none">
                <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-lg px-2.5 py-1.5 shadow-xl whitespace-nowrap text-[10px] text-[var(--text-primary)] font-medium">
                  <p>{new Date(point.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>
                  <p>{point.queries} queries</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {/* X-axis labels: first, middle, last */}
      <div className="flex mt-2">
        <span className="text-[9px] text-[var(--text-muted)] flex-1">
          {new Date(data[0].date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
        </span>
        {data.length > 2 && (
          <span className="text-[9px] text-[var(--text-muted)] flex-1 text-center">
            {new Date(data[Math.floor(data.length / 2)].date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
        )}
        <span className="text-[9px] text-[var(--text-muted)] flex-1 text-right">
          {new Date(data[data.length - 1].date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
        </span>
      </div>
    </div>
  );
}

function AnalyticsSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="grid grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)]" />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div className="h-24 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)]" />
        <div className="col-span-2 h-24 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)]" />
      </div>
      <div className="h-40 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)]" />
      <div className="h-52 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)]" />
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center">
        <AlertCircle className="w-7 h-7 text-red-500" />
      </div>
      <div>
        <p className="text-sm font-semibold text-[var(--text-primary)] mb-1">Failed to load analytics</p>
        <p className="text-xs text-[var(--text-muted)] max-w-xs">{message}</p>
      </div>
      <button
        onClick={onRetry}
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)] text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-colors"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Retry
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BACKEND JSON CONTRACT — share this with backend team
// ─────────────────────────────────────────────────────────────────────────────
//
// Endpoint: GET /agents/:agentId/analytics?period=7d|30d|90d
//
// Sample response:
// {
//   "agentId": "abc-123",
//   "period": "30d",
//   "generatedAt": "2026-04-21T00:00:00.000Z",
//
//   "totalQueries": 4820,
//   "resolvedQueries": 4435,
//   "unresolvedQueries": 385,
//   "resolutionRatePercent": 91.9,
//   "totalSessions": 1230,
//   "uniqueUsers": 980,
//   "avgQueriesPerSession": 3.9,
//
//   "avgResponseMs": 1240,
//   "p95ResponseMs": 2800,
//
//   "accuracyPercent": 93,
//   "positiveFeedback": 420,
//   "negativeFeedback": 38,
//   "feedbackCount": 458,
//
//   "totalCostUsd": 24.10,
//   "costPerQueryUsd": 0.005,
//   "monthlySpendUsd": 24.10,
//   "budgetUsd": 50.00,
//
//   "topQueries": [
//     { "query": "How do I reset my password?", "count": 342, "avgRatingPercent": 96 },
//     { "query": "What are the pricing plans?",  "count": 281, "avgRatingPercent": 88 }
//   ],
//
//   "dailyBreakdown": [
//     { "date": "2026-03-22", "queries": 145, "resolved": 132, "avgResponseMs": 1180 },
//     ...30 entries total...
//   ]
// }
