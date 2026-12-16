import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  History,
  LayoutDashboard,
  Link2,
  Loader2,
  PenSquare,
  RefreshCw,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import {
  formatIstDateTime,
  PublicSocialAccount,
  SocialCategorySettingDto,
  SocialOverviewDto,
  SocialPlatformMeta,
  SocialPublicationDto,
  SocialQueueJobDto,
  SocialReadinessDto,
  SocialSettingsDto,
  SocialSubTabId,
  SocialTemplateDto,
  socialApiRequest,
} from './social/socialTypes';
import SocialAccountsTab from './social/SocialAccountsTab';
import SocialAutoPublishingTab from './social/SocialAutoPublishingTab';
import SocialPostComposerTab from './social/SocialPostComposerTab';
import { SocialFailedPostsTab, SocialScheduledQueueTab } from './social/SocialQueueAndFailuresTab';
import { SocialAnalyticsTab, SocialHistoryTab } from './social/SocialHistoryAndAnalyticsTab';
import SocialSettingsAndGuideTab from './social/SocialSettingsAndGuideTab';

interface AdminSocialAutomationTabProps {
  adminToken: string;
}

export default function AdminSocialAutomationTab({ adminToken }: AdminSocialAutomationTabProps) {
  const [activeTab, setActiveTab] = useState<SocialSubTabId>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<SocialOverviewDto | null>(null);
  const [readiness, setReadiness] = useState<SocialReadinessDto | null>(null);
  const [accounts, setAccounts] = useState<PublicSocialAccount[]>([]);
  const [platforms, setPlatforms] = useState<SocialPlatformMeta[]>([]);
  const [settings, setSettings] = useState<SocialSettingsDto | null>(null);
  const [categories, setCategories] = useState<SocialCategorySettingDto[]>([]);
  const [templates, setTemplates] = useState<SocialTemplateDto[]>([]);
  const [queue, setQueue] = useState<SocialQueueJobDto[]>([]);
  const [failedItems, setFailedItems] = useState<Array<SocialQueueJobDto & { accountStatus?: string }>>([]);
  const [recentPublications, setRecentPublications] = useState<SocialPublicationDto[]>([]);

  const loadAll = useCallback(async () => {
    if (!adminToken) {
      setError('Admin session token missing. Please re-authenticate.');
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const [overviewRes, platformsRes, settingsRes, catsRes, tplRes, queueRes, failedRes] = await Promise.all([
        socialApiRequest<{
          overview: SocialOverviewDto;
          readiness: SocialReadinessDto;
          accounts: PublicSocialAccount[];
          recentPublications: SocialPublicationDto[];
        }>(adminToken, '/overview'),
        socialApiRequest<{ platforms: SocialPlatformMeta[] }>(adminToken, '/platforms'),
        socialApiRequest<{ settings: SocialSettingsDto }>(adminToken, '/settings'),
        socialApiRequest<{ categories: SocialCategorySettingDto[] }>(adminToken, '/categories'),
        socialApiRequest<{ templates: SocialTemplateDto[] }>(adminToken, '/templates'),
        socialApiRequest<{ queue: SocialQueueJobDto[] }>(adminToken, '/queue'),
        socialApiRequest<{ items: Array<SocialQueueJobDto & { accountStatus?: string }> }>(adminToken, '/failed'),
      ]);

      setOverview(overviewRes.overview);
      setReadiness(overviewRes.readiness);
      setAccounts(overviewRes.accounts || []);
      setRecentPublications(overviewRes.recentPublications || []);
      setPlatforms(platformsRes.platforms || []);
      setSettings(settingsRes.settings);
      setCategories(catsRes.categories || []);
      setTemplates(tplRes.templates || []);
      setQueue(queueRes.queue || []);
      setFailedItems(failedRes.items || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load Social Media Automation state.');
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const scheduledBadgeCount = queue.filter((q) =>
    ['pending_approval', 'scheduled', 'processing', 'paused', 'retry_scheduled'].includes(q.status)
  ).length;
  const failedBadgeCount = failedItems.length;

  const tabs: Array<{ id: SocialSubTabId; label: string; icon: any; badge?: number; badgeAlert?: boolean }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'accounts', label: 'Connected Accounts', icon: Link2, badge: overview?.connectedAccounts },
    { id: 'auto_publishing', label: 'Auto Publishing', icon: SlidersHorizontal },
    { id: 'composer', label: 'Post Composer', icon: PenSquare },
    { id: 'scheduled', label: 'Scheduled Posts', icon: CalendarClock, badge: scheduledBadgeCount },
    { id: 'history', label: 'Publishing History', icon: History },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'failed', label: 'Failed Posts', icon: ShieldAlert, badge: failedBadgeCount, badgeAlert: failedBadgeCount > 0 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  if (loading) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-6 h-6 text-[#2563EB] animate-spin" />
        <p className="text-xs font-medium text-[#64748B]">Loading Social Media Automation Console...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Status & Readiness Header */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="px-3 py-1.5 rounded-xl bg-[#F6F8FC] border border-[#E2E8F0] text-xs font-semibold text-[#111827] flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                overview?.masterAutomationEnabled && overview?.facebookAutoPublishEnabled
                  ? 'bg-emerald-500'
                  : 'bg-slate-400'
              }`}
            />
            <span>
              Automation:{' '}
              {overview?.masterAutomationEnabled && overview?.facebookAutoPublishEnabled
                ? settings?.requireAdminApproval
                  ? 'Active (Approval Gate ON)'
                  : 'Auto-Publish Live'
                : 'Stand-By (OFF)'}
            </span>
          </div>

          {overview?.dryRunMode && (
            <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              Dry-Run Simulation Mode ON
            </div>
          )}

          <div className="px-3 py-1.5 rounded-xl bg-[#F6F8FC] border border-[#E2E8F0] text-xs font-medium text-[#475569] tabular-nums">
            Daily Auto Quota: <strong className="text-[#111827]">{overview?.dailyQuotaUsed ?? 0}</strong> /{' '}
            {overview?.dailyQuotaLimit ?? 10}
          </div>
        </div>

        <button
          type="button"
          onClick={loadAll}
          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-[#111827] text-xs font-semibold rounded-xl flex items-center gap-1.5 self-start lg:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Data</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-800 font-medium">
          {error}
        </div>
      )}

      {/* 9-Tab Sub-Navigation */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-1.5 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#2563EB] text-white shadow-2xs'
                    : 'text-[#475569] hover:bg-slate-100 hover:text-[#111827]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-bold rounded-md tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : tab.badgeAlert
                        ? 'bg-red-100 text-red-700'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && overview && (
        <div className="space-y-5">
          {!readiness?.metaAppConfigured && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-amber-950">Meta Facebook Page OAuth Setup Needed</p>
                <p className="text-xs text-amber-800">
                  Add <code className="font-mono font-semibold">{(readiness?.metaMissing || []).join(', ')}</code> in server environment variables to connect your Facebook Page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('accounts')}
                className="px-3.5 py-2 bg-amber-900 text-white text-xs font-semibold rounded-xl cursor-pointer shrink-0"
              >
                Open Connected Accounts
              </button>
            </div>
          )}

          {/* 10 Real Operational KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {[
              { label: 'Connected Accounts', value: String(overview.connectedAccounts) },
              { label: 'Published Today', value: String(overview.publishedToday) },
              { label: 'Published This Week', value: String(overview.publishedThisWeek) },
              { label: 'Scheduled Posts', value: String(overview.scheduledPosts) },
              { label: 'Pending Posts', value: String(overview.pendingPosts) },
              { label: 'Failed Posts', value: String(overview.failedPosts), alert: overview.failedPosts > 0 },
              {
                label: 'Total Reach',
                value: overview.totalReach !== null ? overview.totalReach.toLocaleString('en-IN') : 'Unavailable',
              },
              {
                label: 'Total Engagement',
                value:
                  overview.totalEngagement !== null ? overview.totalEngagement.toLocaleString('en-IN') : 'Unavailable',
              },
              {
                label: 'Website Link Clicks',
                value:
                  overview.websiteLinkClicks !== null
                    ? overview.websiteLinkClicks.toLocaleString('en-IN')
                    : 'Unavailable',
              },
              {
                label: 'Last Successful Publish',
                value: formatIstDateTime(overview.lastSuccessfulPublish),
                smallText: true,
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className={`bg-white border rounded-2xl p-4 space-y-1 ${
                  kpi.alert ? 'border-red-300 bg-red-50/30' : 'border-[#E2E8F0]'
                }`}
              >
                <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wide">{kpi.label}</p>
                <p
                  className={`font-bold text-[#111827] tabular-nums ${
                    kpi.smallText ? 'text-xs leading-snug pt-1' : 'text-xl'
                  }`}
                >
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          {/* Quick Actions & Recent Publications */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3">
              <h4 className="text-sm font-bold text-[#111827]">Quick Launchpad</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('composer')}
                  className="p-3 bg-[#F6F8FC] hover:bg-blue-50 border border-[#E2E8F0] rounded-xl text-left space-y-0.5 cursor-pointer transition-colors"
                >
                  <p className="text-xs font-bold text-[#111827]">Compose AI Facebook Post</p>
                  <p className="text-[11px] text-[#64748B]">Generate multilingual caption & preview</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('auto_publishing')}
                  className="p-3 bg-[#F6F8FC] hover:bg-blue-50 border border-[#E2E8F0] rounded-xl text-left space-y-0.5 cursor-pointer transition-colors"
                >
                  <p className="text-xs font-bold text-[#111827]">Configure Auto-Publish Rules</p>
                  <p className="text-[11px] text-[#64748B]">Manage toggles & category permissions</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('accounts')}
                  className="p-3 bg-[#F6F8FC] hover:bg-blue-50 border border-[#E2E8F0] rounded-xl text-left space-y-0.5 cursor-pointer transition-colors"
                >
                  <p className="text-xs font-bold text-[#111827]">Manage Facebook Page OAuth</p>
                  <p className="text-[11px] text-[#64748B]">Connect Page, test connection & scopes</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="p-3 bg-[#F6F8FC] hover:bg-blue-50 border border-[#E2E8F0] rounded-xl text-left space-y-0.5 cursor-pointer transition-colors"
                >
                  <p className="text-xs font-bold text-[#111827]">Cron & Dry-Run Settings</p>
                  <p className="text-[11px] text-[#64748B]">IST hours, templates & Hostinger cron</p>
                </button>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#111827]">Recent Facebook Publications</h4>
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                >
                  View All History
                </button>
              </div>

              {recentPublications.length === 0 ? (
                <p className="text-xs text-[#64748B] py-4">
                  No posts have been published yet. Connect your Facebook Page and use the Post Composer to start.
                </p>
              ) : (
                <div className="divide-y divide-[#F1F5F9]">
                  {recentPublications.slice(0, 5).map((pub) => (
                    <div key={pub.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#111827] truncate">{pub.articleTitle}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {pub.accountName} · {formatIstDateTime(pub.publishedAt)}
                        </p>
                      </div>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'accounts' && (
        <SocialAccountsTab
          adminToken={adminToken}
          accounts={accounts}
          platforms={platforms}
          readiness={readiness}
          dryRunMode={Boolean(settings?.dryRunMode)}
          onRefresh={loadAll}
          onNavigateSettings={() => setActiveTab('settings')}
        />
      )}

      {activeTab === 'auto_publishing' && settings && (
        <SocialAutoPublishingTab
          adminToken={adminToken}
          settings={settings}
          categories={categories}
          onRefresh={loadAll}
        />
      )}

      {activeTab === 'composer' && settings && (
        <SocialPostComposerTab
          adminToken={adminToken}
          accounts={accounts}
          settings={settings}
          onRefresh={loadAll}
          onPostQueued={() => setActiveTab('scheduled')}
        />
      )}

      {activeTab === 'scheduled' && (
        <SocialScheduledQueueTab adminToken={adminToken} queue={queue} onRefresh={loadAll} />
      )}

      {activeTab === 'history' && <SocialHistoryTab adminToken={adminToken} />}

      {activeTab === 'analytics' && <SocialAnalyticsTab adminToken={adminToken} onRefreshOverview={loadAll} />}

      {activeTab === 'failed' && (
        <SocialFailedPostsTab
          adminToken={adminToken}
          failedItems={failedItems}
          onRefresh={loadAll}
          onNavigateAccounts={() => setActiveTab('accounts')}
        />
      )}

      {activeTab === 'settings' && settings && (
        <SocialSettingsAndGuideTab
          adminToken={adminToken}
          settings={settings}
          templates={templates}
          onRefresh={loadAll}
        />
      )}
    </div>
  );
}
