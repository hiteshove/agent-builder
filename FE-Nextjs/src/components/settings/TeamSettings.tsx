'use client';

import { useState, useEffect, useCallback } from 'react';
import { Users, UserPlus, Mail, Shield, Crown, Loader2, Settings2, ChevronDown, ChevronUp, RefreshCw, UserX, MoreHorizontal } from 'lucide-react';
import { api } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { useSelector } from 'react-redux';
import type { RootState } from '@/store';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { CompanyMember, CompanyMemberRole, InviteStatus, Permission, PermissionEffect } from '@/types/api';

// Available permissions for override
const AVAILABLE_PERMISSIONS: { key: Permission; label: string; category: string }[] = [
  { key: 'WORKSPACE_CREATE', label: 'Create Workspace', category: 'Workspace' },
  { key: 'WORKSPACE_VIEW', label: 'View Workspace', category: 'Workspace' },
  { key: 'WORKSPACE_EDIT', label: 'Edit Workspace', category: 'Workspace' },
  { key: 'WORKSPACE_DELETE', label: 'Delete Workspace', category: 'Workspace' },
  { key: 'AGENT_VIEW', label: 'View Agents', category: 'Agents' },
  { key: 'AGENT_CREATE', label: 'Create Agents', category: 'Agents' },
  { key: 'AGENT_EDIT', label: 'Edit Agents', category: 'Agents' },
  { key: 'AGENT_DELETE', label: 'Delete Agents', category: 'Agents' },
  { key: 'KB_VIEW', label: 'View Knowledge Base', category: 'Knowledge Base' },
  { key: 'KB_CREATE', label: 'Create Knowledge Base', category: 'Knowledge Base' },
  { key: 'KB_EDIT', label: 'Edit Knowledge Base', category: 'Knowledge Base' },
  { key: 'KB_DELETE', label: 'Delete Knowledge Base', category: 'Knowledge Base' },
];

interface TeamSettingsProps {
  userRole?: CompanyMemberRole | null;
  canInviteMembers?: boolean;
}

type PermissionOverrideState = {
  [key in Permission]?: PermissionEffect;
};

export default function TeamSettings({ userRole, canInviteMembers }: TeamSettingsProps) {
  const currentUserId = useSelector((state: RootState) => state.auth.user?.id);
  const [members, setMembers] = useState<CompanyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'member'>('member');
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);
  const [showOverrides, setShowOverrides] = useState(false);
  const [permissionOverrides, setPermissionOverrides] = useState<PermissionOverrideState>({});
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const canInviteByRole = userRole === 'owner' || userRole === 'admin';
  const canInvite = canInviteMembers ?? canInviteByRole;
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

      // Fetch members
      const membersResponse = await api.getCompanyMembers();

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

    if (!canInvite) {
      setInviteError('You do not have permission to invite team members.');
      return;
    }

    setInviting(true);
    setInviteError(null);
    setInviteSuccess(null);

    try {
      // Build overrides array from state
      const overrides = Object.entries(permissionOverrides)
        .filter(([, effect]) => effect !== undefined)
        .map(([permission, effect]) => ({
          permission,
          effect: effect as PermissionEffect,
        }));

      const response = await api.inviteMember(
        inviteEmail, 
        inviteRole, 
        overrides.length > 0 ? overrides : undefined
      );

      if (response.data) {
        setInviteSuccess(response.data.message || 'Invitation sent successfully!');
        setInviteEmail('');
        setInviteRole('member');
        setPermissionOverrides({});
        setShowOverrides(false);
        // Refresh the members list
        fetchMembers();
      } else {
        const friendlyError =
          response.errorCode === 'ALREADY_INVITED'
            ? 'This user was already invited and cannot be re-invited.'
            : response.errorCode === 'ALREADY_MEMBER'
              ? 'This user is already or was previously a team member and cannot be re-invited.'
              : response.errorCode === 'SELF_INVITE_NOT_ALLOWED'
                ? 'You cannot invite yourself.'
                : response.error || 'Failed to send invitation';
        setInviteError(friendlyError);
      }
    } catch (err) {
      console.error('Failed to invite member:', err);
      setInviteError('Failed to send invitation. Please try again.');
    } finally {
      setInviting(false);
    }
  };

  const handlePermissionChange = (permission: Permission, effect: PermissionEffect | undefined) => {
    setPermissionOverrides(prev => {
      const newState = { ...prev };
      if (effect === undefined) {
        delete newState[permission];
      } else {
        newState[permission] = effect;
      }
      
      // If VIEW permission is set to DENY, clear and disable related CUD permissions
      if (permission === 'WORKSPACE_VIEW' && effect === 'DENY') {
        delete newState['WORKSPACE_CREATE'];
        delete newState['WORKSPACE_EDIT'];
        delete newState['WORKSPACE_DELETE'];
      }
      if (permission === 'AGENT_VIEW' && effect === 'DENY') {
        delete newState['AGENT_CREATE'];
        delete newState['AGENT_EDIT'];
        delete newState['AGENT_DELETE'];
      }
      if (permission === 'KB_VIEW' && effect === 'DENY') {
        delete newState['KB_CREATE'];
        delete newState['KB_EDIT'];
        delete newState['KB_DELETE'];
      }
      
      // If VIEW permission changes from DENY to something else, re-enable related permissions
      if (permission === 'WORKSPACE_VIEW' && effect !== 'DENY') {
        // Keep any existing overrides for EDIT/DELETE, they're now editable again
      }
      if (permission === 'AGENT_VIEW' && effect !== 'DENY') {
        // Keep any existing overrides for CREATE/EDIT/DELETE, they're now editable again
      }
      if (permission === 'KB_VIEW' && effect !== 'DENY') {
        // Keep any existing overrides for CREATE/EDIT/DELETE, they're now editable again
      }
      
      return newState;
    });
  };

  // Check if a permission should be disabled based on VIEW permission
  const isPermissionDisabled = (permission: Permission): boolean => {
    if (permission === 'WORKSPACE_CREATE' || permission === 'WORKSPACE_EDIT' || permission === 'WORKSPACE_DELETE') {
      return permissionOverrides['WORKSPACE_VIEW'] === 'DENY';
    }
    if (permission === 'AGENT_CREATE' || permission === 'AGENT_EDIT' || permission === 'AGENT_DELETE') {
      return permissionOverrides['AGENT_VIEW'] === 'DENY';
    }
    if (permission === 'KB_CREATE' || permission === 'KB_EDIT' || permission === 'KB_DELETE') {
      return permissionOverrides['KB_VIEW'] === 'DENY';
    }
    return false;
  };

  const resetOverrides = () => {
    setPermissionOverrides({});
  };

  const handleResendInvite = async (memberId: string) => {
    setActionLoading(`resend-${memberId}`);
    setActionError(null);
    setActionSuccess(null);
    try {
      const response = await api.resendInvite(memberId);
      if (response.data) {
        setActionSuccess(response.data.message || 'Invite resent successfully!');
        fetchMembers();
      } else {
        setActionError(response.error || 'Failed to resend invite');
      }
    } catch {
      setActionError('Failed to resend invite. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRevokeAccess = async (memberId: string) => {
    setActionLoading(`revoke-${memberId}`);
    setActionError(null);
    setActionSuccess(null);
    try {
      const response = await api.revokeInvite(memberId);
      if (response.data) {
        setActionSuccess(response.data.message || 'Access revoked successfully!');
        fetchMembers();
      } else {
        setActionError(response.error || 'Failed to revoke access');
      }
    } catch {
      setActionError('Failed to revoke access. Please try again.');
    } finally {
      setActionLoading(null);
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

  type EffectiveInviteStatus = InviteStatus | 'NO_INVITE';

  const getEffectiveInviteStatus = (member: CompanyMember): EffectiveInviteStatus => {
    if (member.inviteStatus) {
      return member.inviteStatus;
    }

    return member.joinedAt ? 'USED' : 'NO_INVITE';
  };

  const getInviteStatusLabel = (status: EffectiveInviteStatus) => {
    switch (status) {
      case 'PENDING':
        return 'Pending';
      case 'USED':
        return 'Joined';
      case 'REVOKED':
        return 'Revoked';
      case 'EXPIRED':
        return 'Expired';
      default:
        return 'No Invite';
    }
  };

  const getInviteStatusBadgeColor = (status: EffectiveInviteStatus) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'USED':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'REVOKED':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      case 'EXPIRED':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
      default:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--text-muted)]" />
      </div>
    );
  }

  const isEmailTaken = inviteEmail ? members.some(m => m.user.email.toLowerCase() === inviteEmail.toLowerCase()) : false;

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
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-[var(--bg-input)] text-[var(--text-primary)] focus:outline-none focus:ring-2 transition-all text-sm ${isEmailTaken ? 'border-amber-500/50 focus:ring-amber-500/50' : 'border-[var(--border-primary)] focus:ring-[var(--border-focus)]'}`}
                    placeholder="colleague@company.com"
                    required
                  />
                </div>
                {isEmailTaken && (
                  <p className="text-[10px] text-amber-500 font-medium">This user is already part of the team.</p>
                )}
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

            {/* Permission Overrides Section */}
            <div className="border border-[var(--border-secondary)] rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowOverrides(!showOverrides)}
                className="w-full flex items-center justify-between px-4 py-3 bg-[var(--bg-card)] hover:bg-[var(--bg-tertiary)] transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-[var(--text-muted)]" />
                  <span className="text-sm font-medium text-[var(--text-primary)]">Permission Overrides</span>
                  {Object.keys(permissionOverrides).length > 0 && (
                    <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-[var(--accent-primary)] text-[var(--text-inverse)]">
                      {Object.keys(permissionOverrides).length} custom
                    </span>
                  )}
                </div>
                {showOverrides ? (
                  <ChevronUp className="w-4 h-4 text-[var(--text-muted)]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />
                )}
              </button>
              
              {showOverrides && (
                <div className="p-4 border-t border-[var(--border-secondary)] bg-[var(--bg-tertiary)]">
                  <p className="text-xs text-[var(--text-muted)] mb-4">
                    Override default role permissions for this user. Leave as &quot;Default&quot; to use role-based permissions.
                  </p>
                  
                  {/* Group permissions by category */}
                  {['Workspace', 'Agents', 'Knowledge Base'].map(category => (
                    <div key={category} className="mb-4 last:mb-0">
                      <h5 className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                        {category}
                      </h5>
                      <div className="space-y-2">
                        {AVAILABLE_PERMISSIONS.filter(p => p.category === category).map(perm => {
                            const disabled = isPermissionDisabled(perm.key);
                            return (
                              <div key={perm.key} className={`flex items-center justify-between py-1.5 ${disabled ? 'opacity-50' : ''}`}>
                                <span className={`text-sm ${disabled ? 'text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>
                                  {perm.label}
                                  {disabled && (
                                    <span className="ml-2 text-xs text-[var(--text-muted)]">(Requires View permission)</span>
                                  )}
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => !disabled && handlePermissionChange(perm.key, undefined)}
                                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all ${
                                      disabled ? 'cursor-not-allowed text-[var(--text-muted)]' :
                                      permissionOverrides[perm.key] === undefined
                                        ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-primary)]'
                                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                    }`}
                                  >
                                    Default
                                  </button>
                                  <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => !disabled && handlePermissionChange(perm.key, 'ALLOW')}
                                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all ${
                                      disabled ? 'cursor-not-allowed text-[var(--text-muted)]' :
                                      permissionOverrides[perm.key] === 'ALLOW'
                                        ? 'bg-green-500 text-white'
                                        : 'text-[var(--text-muted)] hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20'
                                    }`}
                                  >
                                    Allow
                                  </button>
                                  <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => !disabled && handlePermissionChange(perm.key, 'DENY')}
                                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all ${
                                      disabled ? 'cursor-not-allowed text-[var(--text-muted)]' :
                                      permissionOverrides[perm.key] === 'DENY'
                                        ? 'bg-red-500 text-white'
                                        : 'text-[var(--text-muted)] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20'
                                    }`}
                                  >
                                    Deny
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  ))}
                  
                  {Object.keys(permissionOverrides).length > 0 && (
                    <button
                      type="button"
                      onClick={resetOverrides}
                      className="mt-3 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] underline"
                    >
                      Reset all to default
                    </button>
                  )}
                </div>
              )}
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
              disabled={inviting || !inviteEmail || isEmailTaken}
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

      {!canInvite && (
        <p className="text-xs text-[var(--text-muted)]">
          You do not have permission to invite members.
        </p>
      )}

      {/* Action feedback */}
      {actionError && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-600 dark:text-red-400">{actionError}</p>
        </div>
      )}
      {actionSuccess && (
        <div className="p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
          <p className="text-sm text-green-600 dark:text-green-400">{actionSuccess}</p>
        </div>
      )}

      {/* Members List */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-[var(--text-primary)]">
          Team Members ({members.length})
        </h4>
        
        <div className="rounded-[24px] bg-[var(--bg-tertiary)] border border-[var(--border-secondary)] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--border-secondary)]">
                <th className="text-left px-6 py-4 text-sm font-semibold text-[var(--text-primary)]">Member</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-[var(--text-primary)]">Role</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-[var(--text-primary)]">Status</th>
                {canInvite && <th className="w-12 px-6 py-4" />}
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id} className="border-b border-[var(--border-secondary)] last:border-b-0 hover:bg-[var(--bg-card)]/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[var(--bg-card)] border border-[var(--border-secondary)] flex items-center justify-center shrink-0">
                        <span className="text-sm font-medium text-[var(--text-primary)]">
                          {member.user.name?.charAt(0).toUpperCase() || member.user.email.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)] truncate flex items-center gap-2">
                          <span className="truncate">{member.user.name || 'No name'}</span>
                          {currentUserId && member.user.id === currentUserId && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] shrink-0">
                              You
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] truncate">{member.user.email}</p>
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
                    {(() => {
                      const effectiveInviteStatus = getEffectiveInviteStatus(member);

                      return (
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getInviteStatusBadgeColor(effectiveInviteStatus)}`}>
                          {getInviteStatusLabel(effectiveInviteStatus)}
                        </span>
                      );
                    })()}
                  </td>
                  {canInvite && (
                    <td className="px-4 py-4">
                      {member.role !== 'owner' && (() => {
                        const effectiveInviteStatus = getEffectiveInviteStatus(member);
                        const canResendInvite =
                          effectiveInviteStatus === 'PENDING' ||
                          effectiveInviteStatus === 'REVOKED' ||
                          effectiveInviteStatus === 'EXPIRED';
                        const canRevokeInvite = effectiveInviteStatus === 'PENDING';
                        const hasActions = canResendInvite || canRevokeInvite;

                        if (!hasActions) {
                          return null;
                        }

                        return (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              className="p-1.5 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                              disabled={actionLoading === `resend-${member.user.id}` || actionLoading === `revoke-${member.user.id}`}
                            >
                              {(actionLoading === `resend-${member.user.id}` || actionLoading === `revoke-${member.user.id}`) ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <MoreHorizontal className="w-4 h-4" />
                              )}
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {canResendInvite && (
                              <DropdownMenuItem
                                onClick={() => handleResendInvite(member.user.id)}
                                className="gap-2 cursor-pointer"
                              >
                                <RefreshCw className="w-4 h-4" />
                                Resend Invite
                              </DropdownMenuItem>
                            )}
                            {canRevokeInvite && (
                              <DropdownMenuItem
                                onClick={() => handleRevokeAccess(member.user.id)}
                                className="gap-2 cursor-pointer text-red-600 dark:text-red-400 focus:text-red-600 dark:focus:text-red-400"
                              >
                                <UserX className="w-4 h-4" />
                                Revoke Access
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                        );
                      })()}
                  </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}