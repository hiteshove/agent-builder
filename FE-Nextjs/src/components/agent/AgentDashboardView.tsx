'use client';

import React from 'react';
import { Agent } from '@/types/api';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import {
  TrendingUp, CheckCircle, XCircle, Clock, Activity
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
