import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  SocialCategorySettingDto,
  SocialSettingsDto,
  socialApiRequest,
} from './socialTypes';

interface Props {
  adminToken: string;
  settings: SocialSettingsDto;
  categories: SocialCategorySettingDto[];
  onRefresh: () => Promise<void>;
}

interface ToggleItemDef {
  key: keyof Pick<
    SocialSettingsDto,
    | 'masterAutomationEnabled'
    | 'facebookAutoPublishEnabled'
    | 'requireAdminApproval'
    | 'manualPostsAutoShare'
    | 'autoPostsAutoShare'
    | 'scheduledPublishing'
    | 'breakingNewsPriority'
    | 'duplicatePrevention'
    | 'includeFeaturedImage'
    | 'includeWebsiteLink'
    | 'aiCaptionGeneration'
    | 'automaticHashtags'
    | 'automaticRetry'
  >;
  label: string;
  description: string;
  critical?: boolean;
  lockedOn?: boolean;
}

const CORE_TOGGLES: ToggleItemDef[] = [
  {
    key: 'masterAutomationEnabled',
    label: 'Master Automation',
    description: 'Master safety switch controlling all background social automation triggers across CSC DOST.',
    critical: true,
  },
  {
    key: 'facebookAutoPublishEnabled',
    label: 'Facebook Page Auto Publish',
    description: 'Allow automated publishing to the connected Facebook Page when Master Automation is ON.',
    critical: true,
  },
  {
    key: 'requireAdminApproval',
    label: 'Require Admin Approval Before Posting',
    description: 'Recommended safety gate: automated posts enter Pending Approval queue instead of posting unattended.',
  },
  {
    key: 'manualPostsAutoShare',
    label: 'Manual Posts Auto-Share',
    description: 'Trigger social automation when an Admin manually publishes a new post (edits never repost).',
  },
  {
    key: 'autoPostsAutoShare',
    label: 'Automated Content Updater Auto-Share',
    description: 'Trigger social automation when the Automated Daily Content Updater publishes verified live posts.',
  },
  {
    key: 'scheduledPublishing',
    label: 'Scheduled Queue Publishing (IST Window & Spacing)',
    description: 'Enforce the configured IST posting window and minimum interval spacing for automated posts.',
  },
  {
    key: 'breakingNewsPriority',
    label: 'Breaking News & Urgent Deadline Priority',
    description: 'Prioritize urgent recruitment/exam deadlines at the front of the scheduled queue.',
  },
  {
    key: 'duplicatePrevention',
    label: 'Duplicate Prevention (Always Enforced)',
    description: 'Strict database + queue lock ensuring the same article is never posted automatically twice to a Page.',
    lockedOn: true,
  },
  {
    key: 'includeFeaturedImage',
    label: 'Include Featured Image / 1200×630 OG Preview',
    description: 'Attach the post banner or deterministic 1200×630 Open Graph artwork on Facebook shares.',
  },
  {
    key: 'includeWebsiteLink',
    label: 'Include Website Link',
    description: 'Include the canonical cscdost.com article URL (with optional UTM parameters) in every post.',
  },
  {
    key: 'aiCaptionGeneration',
    label: 'AI Caption Generation (Gemini)',
    description: 'Use Gemini 4 with strict factual validation and deterministic fallback to generate engaging captions.',
  },
  {
    key: 'automaticHashtags',
    label: 'Automatic Hashtags',
    description: 'Append relevant, concise regional & exam hashtags (#CSCDost, #JKSSB, #JammuKashmir).',
  },
  {
    key: 'automaticRetry',
    label: 'Automatic Retry on Transient Failures',
    description: 'Automatically retry temporary Meta API / network failures (5m → 15m → 60m) with timeout reconciliation.',
  },
];

export default function SocialAutoPublishingTab({
  adminToken,
  settings,
  categories,
  onRefresh,
}: Props) {
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmUnattendedModal, setConfirmUnattendedModal] = useState<Partial<SocialSettingsDto> | null>(null);

  const patchSettings = async (
    patch: Partial<SocialSettingsDto> & { confirmedLiveAutoPublish?: boolean },
    keyLabel: string
  ) => {
    setSavingKey(keyLabel);
    setBanner(null);
    try {
      await socialApiRequest(adminToken, '/settings', {
        method: 'PUT',
        body: patch,
      });
      await onRefresh();
      setBanner({ type: 'success', text: 'Auto-publishing preference saved.' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Could not update setting.' });
    } finally {
      setSavingKey(null);
    }
  };

  const handleToggle = (item: ToggleItemDef) => {
    if (item.lockedOn) return;
    const nextVal = !settings[item.key];
    const patch: Partial<SocialSettingsDto> = { [item.key]: nextVal };

    const nextMaster = item.key === 'masterAutomationEnabled' ? nextVal : settings.masterAutomationEnabled;
    const nextFbAuto = item.key === 'facebookAutoPublishEnabled' ? nextVal : settings.facebookAutoPublishEnabled;
    const nextReqApproval = item.key === 'requireAdminApproval' ? nextVal : settings.requireAdminApproval;

    if (nextMaster && nextFbAuto && !nextReqApproval) {
      setConfirmUnattendedModal(patch);
      return;
    }

    patchSettings(patch, item.key);
  };

  const handleCategoryToggle = async (cat: SocialCategorySettingDto, field: 'enabled' | 'customScheduleEnabled') => {
    if (cat.permanentlyExcluded) return;
    setSavingKey(`cat_${cat.categoryId}`);
    setBanner(null);
    try {
      await socialApiRequest(adminToken, `/categories/${encodeURIComponent(cat.categoryId)}`, {
        method: 'PUT',
        body: { [field]: !cat[field] },
      });
      await onRefresh();
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Failed to update category rule.' });
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {banner && (
        <div
          className={`p-3 rounded-2xl border text-xs font-medium flex items-center justify-between ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {banner.text}
          </span>
          <button type="button" onClick={() => setBanner(null)} className="text-[11px] underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Safety Status Banner */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <ShieldCheck
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              settings.masterAutomationEnabled && settings.facebookAutoPublishEnabled
                ? 'text-emerald-600'
                : 'text-[#64748B]'
            }`}
          />
          <div>
            <p className="text-xs font-bold text-[#111827]">
              Current Automation State:{' '}
              {settings.masterAutomationEnabled && settings.facebookAutoPublishEnabled
                ? settings.requireAdminApproval
                  ? 'Active with Admin Approval Gate (Recommended)'
                  : 'Unattended Live Auto-Publishing Active'
                : 'Safe Stand-By (Automation Disabled)'}
            </p>
            <p className="text-[11px] text-[#64748B]">
              {settings.dryRunMode
                ? 'Dry-Run Simulation Mode is currently ON in Settings — live Facebook publishing will be simulated.'
                : 'Duplicate prevention and historical article protection remain strictly enforced on the server.'}
            </p>
          </div>
        </div>
      </div>

      {/* Persistent Control Switches */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl divide-y divide-[#E2E8F0]">
        <div className="px-5 py-4 flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#2563EB]" />
          <h3 className="text-sm font-bold text-[#111827]">Automation Safety & Publishing Controls</h3>
        </div>

        {CORE_TOGGLES.map((item) => {
          const checked = Boolean(settings[item.key]);
          const isSaving = savingKey === item.key;
          return (
            <div key={item.key} className="px-5 py-4 flex items-center justify-between gap-4">
              <div className="space-y-0.5 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#111827]">{item.label}</span>
                  {item.critical && (
                    <span className="px-1.5 py-0.5 bg-blue-50 text-[#2563EB] text-[10px] font-bold rounded">
                      MASTER CONTROL
                    </span>
                  )}
                  {item.lockedOn && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded">
                      <Lock className="w-2.5 h-2.5" /> ALWAYS ON
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">{item.description}</p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={checked}
                disabled={isSaving || item.lockedOn}
                onClick={() => handleToggle(item)}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                  item.lockedOn ? 'cursor-not-allowed opacity-85' : 'cursor-pointer'
                } ${checked ? 'bg-[#2563EB]' : 'bg-slate-200'} ${isSaving ? 'opacity-50' : ''}`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 ${
                    checked ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>

      {/* Category-Wise Dynamic Controls */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#111827]">Category-Wise Auto-Publishing Rules</h3>
            <p className="text-xs text-[#64748B]">
              Dynamically discovered from CSC DOST categories. New or internal categories default to disabled for safety.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px bg-[#E2E8F0]">
          {categories.map((cat) => {
            const busy = savingKey === `cat_${cat.categoryId}`;
            return (
              <div key={cat.categoryId} className="bg-white p-4 flex items-center justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#111827]">{cat.categoryLabel}</span>
                    <code className="text-[10px] font-mono text-[#64748B] bg-slate-100 px-1.5 py-0.5 rounded">
                      {cat.categoryId}
                    </code>
                    {cat.permanentlyExcluded && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-50 border border-red-200 text-red-700 text-[10px] font-bold rounded">
                        <Lock className="w-2.5 h-2.5" /> Permanently Excluded
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#64748B]">
                    {cat.permanentlyExcluded
                      ? cat.exclusionReason || 'Private/sensitive system category never shared socially.'
                      : `Language: ${cat.defaultLanguage || 'System Default'} · Custom Schedule: ${
                          cat.customScheduleEnabled ? 'ON' : 'OFF'
                        }`}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={cat.enabled && !cat.permanentlyExcluded}
                  disabled={cat.permanentlyExcluded || busy}
                  onClick={() => handleCategoryToggle(cat, 'enabled')}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                    cat.permanentlyExcluded
                      ? 'bg-slate-200 cursor-not-allowed opacity-50'
                      : cat.enabled
                      ? 'bg-[#2563EB] cursor-pointer'
                      : 'bg-slate-200 cursor-pointer'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition ${
                      cat.enabled && !cat.permanentlyExcluded ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Confirmation Warning Modal for Unattended Live Auto-Publishing */}
      {confirmUnattendedModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-amber-300 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-[#111827]">
                  Enable Unattended Live Auto-Publishing?
                </h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  With <strong>Master Automation ON</strong>, <strong>Facebook Auto Publish ON</strong>, and{' '}
                  <strong>Admin Approval OFF</strong>, eligible newly published articles in enabled categories will publish directly to your connected Facebook Page during the IST posting window.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmUnattendedModal(null)}
                className="px-4 py-2 text-xs font-semibold text-[#64748B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const patch = confirmUnattendedModal;
                  setConfirmUnattendedModal(null);
                  await patchSettings({ ...patch, confirmedLiveAutoPublish: true }, 'confirm_live');
                }}
                className="px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                Confirm & Enable
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
