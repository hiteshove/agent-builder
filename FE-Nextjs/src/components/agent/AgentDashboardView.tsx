'use client';

import React from 'react';
import { Agent } from '@/types/api';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import {
  TrendingUp, CheckCircle, XCircle, Clock, Activity,
  DollarSign, Wallet, CreditCard, PiggyBank,
  Timer, Phone
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

interface AgentDashboardViewProps {
  agent: Agent;
}

type Channel = NonNullable<Agent['outputChannel']>;
type ChannelData = NonNullable<NonNullable<Agent['dashboardData']>[Channel]>;

const weekDays: Array<ChannelData['daily'][number]['name']> = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const getStatusBuckets = (channel: Channel, sent: number, pending: number, failed: number): ChannelData['status'] => {
  if (channel === 'call') {
    return [
      { name: 'Completed', value: sent, color: 'var(--color-success)' },
      { name: 'Ongoing', value: pending, color: 'var(--color-warning)' },
      { name: 'Dropped', value: failed, color: 'var(--color-error)' },
    ];
  }

  return [
    { name: 'Delivered', value: sent, color: 'var(--color-success)' },
    { name: 'Pending', value: pending, color: 'var(--color-warning)' },
    { name: 'Failed', value: failed, color: 'var(--color-error)' },
  ];
};

const getEmptyChannelData = (channel: Channel): ChannelData => ({
  stats: { sent: 0, pending: 0, failed: 0 },
  daily: weekDays.map((name) => ({ name, sent: 0, pending: 0, failed: 0 })),
  status: getStatusBuckets(channel, 0, 0, 0),
});

const getNewAgentChannelData = (channel: Channel, timestampMs: number): ChannelData => {
  const date = new Date(timestampMs);
  // JS: 0=Sun..6=Sat. Our array is Mon..Sun.
  const dayIdx = (date.getDay() + 6) % 7;

  return {
    stats: { sent: 1, pending: 0, failed: 0 },
    daily: weekDays.map((name, idx) => ({
      name,
      sent: idx === dayIdx ? 1 : 0,
      pending: 0,
      failed: 0,
    })),
    status: getStatusBuckets(channel, 1, 0, 0),
  };
};

const isNewAgentForDashboard = (agent: Agent) => {
  const data = agent.dashboardData;
  if (!data) return true;
  const hasAnyNonZero = (channel?: ChannelData) => {
    if (!channel) return false;
    const { sent, pending, failed } = channel.stats;
    return sent > 0 || pending > 0 || failed > 0;
  };
  return !hasAnyNonZero(data.email) && !hasAnyNonZero(data.sms) && !hasAnyNonZero(data.call);
};

const getChannelData = (agent: Agent, channel: Channel): ChannelData => {
  const fromAgent = agent.dashboardData?.[channel];
  if (fromAgent) return fromAgent;

  const isNew = isNewAgentForDashboard(agent);
  if (isNew) {
    const timestamp = agent.lastActiveTimestamp ?? Date.now();
    return getNewAgentChannelData(channel, timestamp);
  }

  return getEmptyChannelData(channel);
};

interface StatCardProps {
    title: string;
    value: number;
    icon: React.ElementType;
    color: string;
    trend?: string;
}

export const AgentDashboardView: React.FC<AgentDashboardViewProps> = ({ agent }) => {
  const activeTab = agent.outputChannel || 'email';

  const currentData = getChannelData(agent, activeTab);

  const nonZeroStatusCount = currentData.status.filter((s) => s.value > 0).length;

  const dailyMax = Math.max(
    ...currentData.daily.map((d) => Math.max(d.sent ?? 0, d.pending ?? 0, d.failed ?? 0)),
    0
  );

  const totalCount = currentData.stats.sent + currentData.stats.pending + currentData.stats.failed;

  const StatCard = ({ title, value, icon: Icon, color, trend }: StatCardProps) => (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-[var(--bg-card)] p-6 rounded-[20px] border border-[var(--border-primary)] shadow-sm hover:shadow-md transition-all duration-300"
    >
      <div className="flex items-start justify-between mb-4">
        <div className={cn("p-3 rounded-xl", color)}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        {trend && (
          <div className="flex items-center gap-1 text-xs font-medium text-[var(--color-success)] bg-[var(--color-success)]/10 px-2 py-1 rounded-full">
            <TrendingUp className="w-3 h-3" />
            {trend}
          </div>
        )}
      </div>
      <h3 className="text-[var(--text-muted)] text-sm font-medium mb-1">{title}</h3>
      <p className="text-[var(--text-primary)] text-3xl font-bold tracking-tight">{value.toLocaleString()}</p>
    </motion.div>
  );

  return (
    <div className="flex flex-col h-full bg-[var(--bg-primary)] overflow-y-auto custom-scroll">
      <div className="p-8 max-w-[1600px] mx-auto w-full space-y-8">

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard 
                title={`Total ${activeTab}`}
              value={totalCount}
                icon={Activity}
                color="bg-blue-500"
                trend="+12.5%"
            />
            <StatCard 
                title={activeTab === 'call' ? 'Completed' : 'Sent'}
                value={currentData.stats.sent}
                icon={CheckCircle}
                color="bg-emerald-500"
                trend="+8.2%"
            />
            <StatCard 
                title={activeTab === 'call' ? 'Ongoing' : 'Pending'}
                value={currentData.stats.pending}
                icon={Clock}
                color="bg-amber-500"
            />
            <StatCard 
                title={activeTab === 'call' ? 'Dropped' : 'Failed'}
                value={currentData.stats.failed}
                icon={XCircle}
                color="bg-rose-500"
                trend="-2.1%"
            />
        </div>

        {/* Call Details - Only shown for call channel */}
        {activeTab === 'call' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="bg-[var(--bg-card)] p-6 rounded-[24px] border border-[var(--border-primary)] shadow-sm"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-bold text-[var(--text-primary)]">Call Details</h3>
                <p className="text-sm text-[var(--text-muted)]">Duration and call type breakdown</p>
              </div>
            </div>
            {(() => {
              // Calculate consistent default values
              const callDetails = agent.dashboardData?.call?.callDetails;
              const defaultTotalDuration = totalCount * 180; // 3 min per call default
              const totalDuration = callDetails?.totalDuration ?? defaultTotalDuration;
              const avgDuration = callDetails?.avgDuration ?? (totalCount > 0 ? Math.floor(totalDuration / totalCount) : 180);
              // If no actual data, use avg duration for longest/shortest (makes sense for single calls)
              const longestCall = callDetails?.longestCall ?? avgDuration;
              const shortestCall = callDetails?.shortestCall ?? avgDuration;

              const formatDuration = (seconds: number) => {
                const hrs = Math.floor(seconds / 3600);
                const mins = Math.floor((seconds % 3600) / 60);
                const secs = seconds % 60;
                if (hrs > 0) return `${hrs}h ${mins}m`;
                if (mins > 0) return `${mins}m ${secs}s`;
                return `${secs}s`;
              };

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Total Duration */}
                  <div className="flex items-center gap-3 p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-secondary)]">
                    <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 shadow-lg shadow-indigo-500/20">
                      <Timer className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-[10px] text-[var(--text-muted)] font-medium uppercase tracking-wider">Total Duration</p>
                      <p className="text-xl font-bold text-[var(--text-primary)]">
                        {formatDuration(totalDuration)}
                      </p>
                    </div>
                  </div>

                  {/* Average Duration */}
                  <div className="flex items-center gap-3 p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-secondary)]">
                    <div className="p-2.5 rounded-xl bg-gradient-to-br from-cyan-500 to-cyan-600 shadow-lg shadow-cyan-500/20">
                      <Clock className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-[10px] text-[var(--text-muted)] font-medium uppercase tracking-wider">Avg Duration</p>
                      <p className="text-xl font-bold text-[var(--text-primary)]">
                        {formatDuration(avgDuration)}
                      </p>
                    </div>
                  </div>

                  {/* Longest Call */}
                  <div className="flex items-center gap-3 p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-secondary)]">
                    <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg shadow-emerald-500/20">
                      <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-[10px] text-[var(--text-muted)] font-medium uppercase tracking-wider">Longest Call</p>
                      <p className="text-xl font-bold text-[var(--text-primary)]">
                        {formatDuration(longestCall)}
                      </p>
                    </div>
                  </div>

                  {/* Shortest Call */}
                  <div className="flex items-center gap-3 p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-secondary)]">
                    <div className="p-2.5 rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 shadow-lg shadow-rose-500/20">
                      <Phone className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-[10px] text-[var(--text-muted)] font-medium uppercase tracking-wider">Shortest Call</p>
                      <p className="text-xl font-bold text-[var(--text-primary)]">
                        {formatDuration(shortestCall)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}
          </motion.div>
        )}

        {/* Pricing Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-[var(--bg-card)] p-6 rounded-[24px] border border-[var(--border-primary)] shadow-sm"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-[var(--text-primary)]">Pricing Overview</h3>
              <p className="text-sm text-[var(--text-muted)]">Outcome-based cost breakdown for this agent</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Total Cost */}
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-secondary)]">
              <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg shadow-emerald-500/20">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">Total Cost</p>
                <p className="text-2xl font-bold text-[var(--text-primary)]">
                  ${(agent.pricing?.totalCost ?? totalCount * 0.05).toFixed(2)}
                </p>
              </div>
            </div>

            {/* Cost Per Unit */}
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-secondary)]">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg shadow-blue-500/20">
                <CreditCard className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">Cost per {activeTab}</p>
                <p className="text-2xl font-bold text-[var(--text-primary)]">
                  ${(agent.pricing?.costPerUnit ?? 0.05).toFixed(2)}
                </p>
              </div>
            </div>

            {/* Monthly Spend */}
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-secondary)]">
              <div className="p-3 rounded-xl bg-gradient-to-br from-violet-500 to-violet-600 shadow-lg shadow-violet-500/20">
                <Wallet className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">This Month</p>
                <p className="text-2xl font-bold text-[var(--text-primary)]">
                  ${(agent.pricing?.monthlySpend ?? totalCount * 0.05).toFixed(2)}
                </p>
              </div>
            </div>

            {/* Budget Usage */}
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-secondary)]">
              <div className="p-3 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 shadow-lg shadow-amber-500/20">
                <PiggyBank className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-[var(--text-muted)] font-medium uppercase tracking-wider">Budget Used</p>
                <div className="flex items-center gap-2">
                  <p className="text-2xl font-bold text-[var(--text-primary)]">
                    {agent.pricing?.budget 
                      ? `${Math.round(((agent.pricing?.totalCost ?? 0) / agent.pricing.budget) * 100)}%`
                      : 'N/A'
                    }
                  </p>
                  {agent.pricing?.budget && (
                    <span className="text-xs text-[var(--text-muted)]">
                      of ${agent.pricing.budget}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Activity Chart */}
            <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 }}
                className="lg:col-span-2 bg-[var(--bg-card)] p-6 rounded-[24px] border border-[var(--border-primary)] shadow-sm"
            >
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h3 className="text-lg font-bold text-[var(--text-primary)]">Activity Overview</h3>
                        <p className="text-sm text-[var(--text-muted)]">Daily breakdown of {activeTab}</p>
                    </div>
                </div>
                <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={currentData.daily}>
                            <defs>
                                <linearGradient id="colorSent" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="var(--accent-secondary)" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="var(--accent-secondary)" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-primary)" />
                            <XAxis 
                                dataKey="name" 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{ fill: 'var(--text-muted)', fontSize: 12 }} 
                                dy={10}
                            />
                            <YAxis 
                                axisLine={false} 
                                tickLine={false} 
                              tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                              allowDecimals={false}
                                domain={[0, (dataMax: number) => Math.max(10, Math.ceil(Math.max(dataMax, dailyMax)) + 10)]}
                              tickFormatter={(v) => Math.round(Number(v)).toString()}
                            />
                            <Tooltip 
                                contentStyle={{ 
                                    backgroundColor: 'var(--bg-card)', 
                                    borderRadius: '12px', 
                                    border: '1px solid var(--border-primary)',
                                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                                }}
                                itemStyle={{ color: 'var(--text-primary)' }}
                            />
                            <Area 
                                type="monotone" 
                                dataKey="sent" 
                                stroke="var(--accent-secondary)" 
                                strokeWidth={3}
                              dot={false}
                              activeDot={false}
                                fillOpacity={1} 
                                fill="url(#colorSent)" 
                            />
                            <Area
                              type="monotone"
                              dataKey="pending"
                              stroke="var(--color-warning)"
                              strokeWidth={2}
                              dot={false}
                              activeDot={false}
                              fillOpacity={0}
                            />
                            <Area
                              type="monotone"
                              dataKey="failed"
                              stroke="var(--color-error)"
                              strokeWidth={2}
                              dot={false}
                              activeDot={false}
                              fillOpacity={0}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </motion.div>

            {/* Status Distribution */}
            <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
                className="bg-[var(--bg-card)] p-6 rounded-[24px] border border-[var(--border-primary)] shadow-sm"
            >
                <div className="mb-6">
                    <h3 className="text-lg font-bold text-[var(--text-primary)]">Status Distribution</h3>
                    <p className="text-sm text-[var(--text-muted)]">Success vs Failure rate</p>
                </div>
                <div className="h-[300px] w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={currentData.status}
                                cx="50%"
                                cy="50%"
                                innerRadius={80}
                                outerRadius={110}
                              paddingAngle={nonZeroStatusCount > 1 ? 5 : 0}
                                dataKey="value"
                            >
                                {currentData.status.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                                ))}
                            </Pie>
                            <Tooltip />
                        </PieChart>
                    </ResponsiveContainer>
                    {/* Center Text */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-3xl font-bold text-[var(--text-primary)]">
                            {(() => {
                              const denom = currentData.stats.sent + currentData.stats.failed;
                              if (denom <= 0) return '0%';
                              return `${Math.round((currentData.stats.sent / denom) * 100)}%`;
                            })()}
                        </span>
                        <span className="text-xs text-[var(--text-muted)] font-medium uppercase tracking-wide">Success Rate</span>
                    </div>
                </div>
                <div className="flex items-center justify-center gap-4 mt-4">
                    {currentData.status.map((item, index) => (
                        <div key={index} className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                            <span className="text-xs text-[var(--text-muted)]">{item.name}</span>
                        </div>
                    ))}
                </div>
            </motion.div>
        </div>
      </div>
    </div>
  );
};
