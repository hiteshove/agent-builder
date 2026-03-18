'use client';

import { useState, useEffect, useCallback } from 'react';
import { Users, UserPlus, Mail, Shield, Crown, Loader2 } from 'lucide-react';
import { api } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import type { CompanyMember, CompanyMemberRole } from '@/types/api';

interface TeamSettingsProps {
  userRole?: CompanyMemberRole;
}

export default function TeamSettings({ userRole }: TeamSettingsProps) {
  const [members, setMembers] = useState<CompanyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'member'>('member');
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);

  const canInvite = userRole === 'owner' || userRole === 'admin';
  const canInviteAdmin = userRole === 'owner';

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // First get the user's companies to find the company ID
      const companiesResponse = await api.getMyCompanies();

      if (!companiesResponse.data || companiesResponse.data.length === 0) {
        setError('No company found');
        setLoading(false);
        return;
      }

      // Get the first active company
      const company = companiesResponse.data[0];
      const companyId = company.id;

      // Fetch members
      const membersResponse = await api.getCompanyMembers(companyId);

      if (membersResponse.data) {
        setMembers(membersResponse.data);
      } else {
        setError(membersResponse.error || 'Failed to load team members');
      }
    } catch (err) {
      console.error('Failed to fetch team members:', err);
      setError('Failed to load team members. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    setInviteError(null);
    setInviteSuccess(null);

    try {
      const response = await api.inviteMember(inviteEmail, inviteRole);

      if (response.data) {
        setInviteSuccess(response.data.message || 'Invitation sent successfully!');
        setInviteEmail('');
        setInviteRole('member');
        // Refresh the members list
        fetchMembers();
      } else {
        setInviteError(response.error || 'Failed to send invitation');
      }
    } catch (err) {
      console.error('Failed to invite member:', err);
      setInviteError('Failed to send invitation. Please try again.');
    } finally {
      setInviting(false);
    }
  };

  const getRoleIcon = (role: CompanyMemberRole) => {
    switch (role) {
      case 'owner':
        return <Crown className="w-4 h-4 text-yellow-500" />;
      case 'admin':
        return <Shield className="w-4 h-4 text-blue-500" />;
      default:
        return <Users className="w-4 h-4 text-gray-400" />;
    }
  };

  const getRoleBadgeColor = (role: CompanyMemberRole) => {
    switch (role) {
      case 'owner':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'admin':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--text-muted)]" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div>
        <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-1">Team Members</h3>
        <p className="text-[var(--text-muted)] text-sm">Manage your company team and invite new members.</p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Invite Form */}
      {canInvite && (
        <div className="p-6 rounded-[24px] bg-[var(--bg-tertiary)] border border-[var(--border-secondary)]">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[var(--bg-card)] border border-[var(--border-secondary)] flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-[var(--text-muted)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Invite Team Member</h4>
              <p className="text-xs text-[var(--text-muted)]">Send an invitation to join your company.</p>
            </div>
          </div>

          <form onSubmit={handleInviteMember} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-[var(--text-primary)]">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-input)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--border-focus)] transition-all text-sm"
                    placeholder="colleague@company.com"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-[var(--text-primary)]">Role</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as 'admin' | 'member')}
                  className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-input)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--border-focus)] transition-all text-sm"
                >
                  <option value="member">Member</option>
                  {canInviteAdmin && <option value="admin">Admin</option>}
                </select>
              </div>
            </div>

            {inviteError && (
              <p className="text-sm text-red-500">{inviteError}</p>
            )}
            {inviteSuccess && (
              <p className="text-sm text-green-500">{inviteSuccess}</p>
            )}

            <Button
              type="submit"
              className="rounded-xl bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)] px-6 py-2.5 text-sm disabled:opacity-50"
              disabled={inviting || !inviteEmail}
            >
              {inviting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Send Invitation
                </>
              )}
            </Button>
          </form>
        </div>
      )}

      {/* Members List */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-[var(--text-primary)]">
          Team Members ({members.length})
        </h4>
        
        <div className="rounded-[24px] bg-[var(--bg-tertiary)] border border-[var(--border-secondary)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--border-secondary)]">
                  <th className="text-left px-6 py-4 text-sm font-semibold text-[var(--text-primary)]">Member</th>
                  <th className="text-left px-6 py-4 text-sm font-semibold text-[var(--text-primary)]">Role</th>
                  <th className="text-left px-6 py-4 text-sm font-semibold text-[var(--text-primary)]">Joined</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.id} className="border-b border-[var(--border-secondary)] last:border-b-0 hover:bg-[var(--bg-card)]/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[var(--bg-card)] border border-[var(--border-secondary)] flex items-center justify-center">
                          <span className="text-sm font-medium text-[var(--text-primary)]">
                            {member.user.name?.charAt(0).toUpperCase() || member.user.email.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-[var(--text-primary)]">{member.user.name || 'No name'}</p>
                          <p className="text-xs text-[var(--text-muted)]">{member.user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${getRoleBadgeColor(member.role)}`}>
                        {getRoleIcon(member.role)}
                        {member.role.charAt(0).toUpperCase() + member.role.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-[var(--text-muted)]">
                        {formatDate(member.joinedAt)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}