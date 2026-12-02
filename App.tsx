import { useEffect, useState } from 'react';
import {
  Download,
  Menu,
  PlayCircle,
  Settings,
  Sparkles,
} from 'lucide-react';
import type {
  AiProviderProfile,
  AiSettingsState,
  CompanyInputs,
  EpcWorkspaceState,
  InboundEvent,
  KnowledgeAsset,
  LeadRecord,
  OutreachDraft,
  QueryMatrixRow,
  SuppressionEntry,
  WeeklyReviewLog,
} from './types/epc.ts';
import { apiRequest } from './utils/api.ts';
import { SidebarNav, type WorkspaceStep } from './components/SidebarNav.tsx';
import { NaturalSearchHeroView } from './components/NaturalSearchHeroView.tsx';
import { PipelineQueueView } from './components/PipelineQueueView.tsx';
import { LeadDossierModal } from './components/LeadDossierModal.tsx';
import { ProjectRadarView } from './components/ProjectRadarView.tsx';
import { SupportingWorkflowsView } from './components/SupportingWorkflowsView.tsx';
import { CompanyInputsView } from './components/CompanyInputsView.tsx';
import { ComplianceAuditView } from './components/ComplianceAuditView.tsx';
import { KpisRolloutView } from './components/KpisRolloutView.tsx';
import { PlaybookGuideView } from './components/PlaybookGuideView.tsx';
import { AiSettingsModal } from './components/AiSettingsModal.tsx';
import { SectionAiAssistantModal } from './components/SectionAiAssistantModal.tsx';
import { ProcessFlowModal } from './components/ProcessFlowModal.tsx';
import { NextStepCoachBar, type CoachNavigationTarget } from './components/NextStepCoachBar.tsx';

const STEP_TITLES: Record<WorkspaceStep, string> = {
  discover: 'Step 1 · Ask & Discover EPC Leads',
  verify: 'Step 2 · Verify Signals & Download Excel',
  people: 'Step 3 · People, Fit Scores & Dossiers',
  outreach: 'Step 4 · Outreach Drafts, Inbound & Partners',
  govern: 'Step 5 · Vault, Compliance & KPIs',
};

type GovernSubTab = 'inputs' | 'compliance' | 'kpis' | 'guide';

export default function App() {
  const [workspace, setWorkspace] = useState<EpcWorkspaceState | null>(null);
  const [secretAvailability, setSecretAvailability] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeStep, setActiveStep] = useState<WorkspaceStep>('discover');
  const [governSubTab, setGovernSubTab] = useState<GovernSubTab>('inputs');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [processGifOpen, setProcessGifOpen] = useState(false);
  const [assistantSection, setAssistantSection] = useState<WorkspaceStep | null>(null);

  const fetchWorkspace = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [data, aiRes] = await Promise.all([
        apiRequest<EpcWorkspaceState>('/api/workspace'),
        apiRequest<{ aiSettings: AiSettingsState; secretAvailability: Record<string, boolean> }>(
          '/api/ai/settings',
        ),
      ]);
      setWorkspace({ ...data, aiSettings: aiRes.aiSettings });
      setSecretAvailability(aiRes.secretAvailability || {});
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load EPC workspace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchWorkspace();
  }, []);

  const refreshAiSettings = async () => {
    try {
      const aiRes = await apiRequest<{
        aiSettings: AiSettingsState;
        secretAvailability: Record<string, boolean>;
      }>('/api/ai/settings');
      setSecretAvailability(aiRes.secretAvailability || {});
      setWorkspace((prev) => (prev ? { ...prev, aiSettings: aiRes.aiSettings } : prev));
    } catch {
      // Keep current settings if refresh check fails
    }
  };

  const selectedLead = workspace?.leads.find((l) => l.id === selectedLeadId) || null;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-700 text-sm font-medium">
        Loading Meridian EPC Lead Discovery Workspace...
      </div>
    );
  }

  if (loadError || !workspace) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <div className="glass-panel rounded-2xl p-6 max-w-md space-y-3">
          <p className="text-sm font-semibold text-red-700">{loadError || 'Workspace unavailable.'}</p>
          <button
            type="button"
            onClick={() => void fetchWorkspace()}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const holdsCount =
    workspace.leads.filter((l) => l.hasComplianceHold).length +
    workspace.jurisdictionRegister.filter((j) => j.status === 'HOLD').length;

  const activeProvider =
    workspace.aiSettings.providers.find((p) => p.id === workspace.aiSettings.activeProviderId) ||
    workspace.aiSettings.providers[0];
  const activeProviderLabel = activeProvider ? activeProvider.name : 'Google Gemini (Free Tier)';

  return (
    <div className="min-h-screen flex text-slate-900">
      <SidebarNav
        activeStep={activeStep}
        onSelectStep={setActiveStep}
        companyName={workspace.companyInputs.companyName}
        workflowStatus={workspace.companyInputs.workflowStatus}
        activeProviderLabel={activeProviderLabel}
        counts={{
          staging: workspace.stagingSignals.filter((s) => s.status !== 'Rejected').length,
          leads: workspace.leads.length,
          inbound: workspace.inboundEvents.length,
          holds: holdsCount,
        }}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onOpenSettings={() => {
          void refreshAiSettings();
          setSettingsOpen(true);
        }}
        onOpenProcessGif={() => setProcessGifOpen(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb/Title on left, clean single-line controls on right */}
        <header className="sticky top-0 z-30 glass-header px-4 sm:px-8 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-white/80"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                {STEP_TITLES[activeStep]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setProcessGifOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/80 border border-white text-xs font-semibold text-slate-800 hover:bg-white whitespace-nowrap shrink-0"
            >
              <PlayCircle className="w-3.5 h-3.5 text-sky-700" />
              How It Works
            </button>

            <button
              type="button"
              onClick={() => {
                void refreshAiSettings();
                setSettingsOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/80 border border-white text-xs font-semibold text-slate-800 hover:bg-white whitespace-nowrap shrink-0"
            >
              <Settings className="w-3.5 h-3.5 text-teal-700" />
              Settings
            </button>

            <button
              type="button"
              onClick={() => setAssistantSection(activeStep)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 text-white text-xs font-semibold hover:from-sky-700 hover:to-teal-700 shadow-xs whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI Assistant
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">
          <NextStepCoachBar
            workspace={workspace}
            activeStep={activeStep}
            onNavigate={(target: CoachNavigationTarget) => {
              setActiveStep(target.step);
              if (target.governSubTab) {
                setGovernSubTab(target.governSubTab);
              }
              if (target.leadId) {
                setSelectedLeadId(target.leadId);
              }
            }}
          />
          {activeStep === 'discover' && (
            <NaturalSearchHeroView
              workspace={workspace}
              activeProviderLabel={activeProviderLabel}
              onOptimizePrompt={async (query) => {
                return apiRequest('/api/ai/prompt/optimize', {
                  method: 'POST',
                  body: JSON.stringify({ query }),
                });
              }}
              onStartSearch={async (payload) => {
                const res = await apiRequest<{
                  isRelevant: boolean;
                  refusalReason?: string;
                  guidedSuggestions: string[];
                  discoveredCount: number;
                  excelUrl?: string;
                  excelFilename?: string;
                  state?: EpcWorkspaceState;
                }>('/api/ai/guided-search', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                if (res.state) {
                  setWorkspace(res.state);
                }
                return res;
              }}
              onOpenSectionAssistant={() => setAssistantSection('discover')}
              onGoToNextSection={() => setActiveStep('verify')}
            />
          )}

          {activeStep === 'verify' && (
            <ProjectRadarView
              workspace={workspace}
              onDiscoverLive={async (queryRowId) => {
                const res = await apiRequest<{
                  state: EpcWorkspaceState;
                  discoveredCount: number;
                }>('/api/ai/radar/discover', {
                  method: 'POST',
                  body: JSON.stringify({ queryRowId }),
                });
                setWorkspace(res.state);
                return { discoveredCount: res.discoveredCount };
              }}
              onExtractRaw={async (payload) => {
                const res = await apiRequest<{ state: EpcWorkspaceState }>('/api/ai/radar/extract', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                setWorkspace(res.state);
              }}
              onPromoteStaging={async (stagingId, payload) => {
                const res = await apiRequest<{ state: EpcWorkspaceState }>(
                  `/api/staging/${stagingId}/promote`,
                  {
                    method: 'POST',
                    body: JSON.stringify(payload),
                  },
                );
                setWorkspace(res.state);
              }}
              onRejectStaging={async (stagingId) => {
                const updated = await apiRequest<EpcWorkspaceState>(
                  `/api/staging/${stagingId}/reject`,
                  { method: 'POST' },
                );
                setWorkspace(updated);
              }}
              onAddQueryRow={async (row: Omit<QueryMatrixRow, 'id' | 'noiseScore'>) => {
                const updated = await apiRequest<EpcWorkspaceState>('/api/query-matrix', {
                  method: 'POST',
                  body: JSON.stringify(row),
                });
                setWorkspace(updated);
              }}
              onOpenLead={(leadId) => {
                setSelectedLeadId(leadId);
                setActiveStep('people');
              }}
              onGoToSearch={() => setActiveStep('discover')}
              onOpenSectionAssistant={() => setAssistantSection('verify')}
              onNextStep={() => setActiveStep('people')}
            />
          )}

          {activeStep === 'people' && (
            <PipelineQueueView
              workspace={workspace}
              onSelectLead={(id) => setSelectedLeadId(id)}
              onAcceptLead={async (id) => {
                const updated = await apiRequest<EpcWorkspaceState>(`/api/leads/${id}/accept`, {
                  method: 'POST',
                });
                setWorkspace(updated);
              }}
              onGoToInputs={() => {
                setGovernSubTab('inputs');
                setActiveStep('govern');
              }}
              onGoToRadar={() => setActiveStep('verify')}
              onGoToSearch={() => setActiveStep('discover')}
              onOpenSectionAssistant={() => setAssistantSection('people')}
              onNextStep={() => setActiveStep('outreach')}
            />
          )}

          {activeStep === 'outreach' && (
            <SupportingWorkflowsView
              workspace={workspace}
              onLogInbound={async (
                payload: Omit<
                  InboundEvent,
                  'id' | 'receivedAt' | 'acknowledgementSent' | 'status' | 'scoreImpact' | 'slaMinutes'
                >,
              ) => {
                const updated = await apiRequest<EpcWorkspaceState>('/api/inbound', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                setWorkspace(updated);
              }}
              onTriageInbound={async (id) => {
                const res = await apiRequest<{ state: EpcWorkspaceState }>(
                  `/api/inbound/${id}/ai-triage`,
                  { method: 'POST' },
                );
                setWorkspace(res.state);
              }}
              onDraftPartnerAsk={async (partnerId, payload) => {
                const res = await apiRequest<{ state: EpcWorkspaceState }>(
                  `/api/partners/${partnerId}/ai-referral-ask`,
                  {
                    method: 'POST',
                    body: JSON.stringify(payload),
                  },
                );
                setWorkspace(res.state);
              }}
              onReconstructDormant={async (id) => {
                const res = await apiRequest<{ state: EpcWorkspaceState }>(
                  `/api/dormant/${id}/ai-reconstruct`,
                  { method: 'POST' },
                );
                setWorkspace(res.state);
              }}
              onValidateDormant={async (id) => {
                const updated = await apiRequest<EpcWorkspaceState>(`/api/dormant/${id}/validate`, {
                  method: 'POST',
                });
                setWorkspace(updated);
              }}
              onSelectLead={(id) => setSelectedLeadId(id)}
              onOpenSectionAssistant={() => setAssistantSection('outreach')}
              onNextStep={() => setActiveStep('govern')}
            />
          )}

          {activeStep === 'govern' && (
            <div className="space-y-6">
              {/* Step 5 Header + Section AI Assistant */}
              <section className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Step 5 · Company Vault, Compliance &amp; KPIs
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Configure operating boundaries, add approved case proofs, manage suppression rules, track conversion KPIs, or export reports.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAssistantSection('govern')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/85 border border-sky-200 text-xs font-semibold text-sky-900 hover:bg-sky-50 whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                    Ask AI Assistant
                  </button>
                  <a
                    href="/api/export/excel"
                    download
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Excel (.xlsx)
                  </a>
                </div>
              </section>

              {/* Sub-tab bar for Step 5 modules */}
              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/60 border border-white">
                {(
                  [
                    ['inputs', 'Company Inputs & Proof Vault'],
                    ['compliance', 'Compliance & Suppression'],
                    ['kpis', 'KPIs & 30-Day Rollout'],
                    ['guide', 'Operating Model & Exports'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setGovernSubTab(id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      governSubTab === id
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-700 hover:bg-white/80'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {governSubTab === 'inputs' && (
                <CompanyInputsView
                  workspace={workspace}
                  onSaveInputs={async (patch: Partial<CompanyInputs>) => {
                    const updated = await apiRequest<EpcWorkspaceState>('/api/company-inputs', {
                      method: 'PUT',
                      body: JSON.stringify(patch),
                    });
                    setWorkspace(updated);
                  }}
                  onAddKnowledge={async (asset: {
                    title: string;
                    assetType: KnowledgeAsset['assetType'];
                    sector: string;
                    summary: string;
                    verifiedOutcomeMetric: string;
                  }) => {
                    const updated = await apiRequest<EpcWorkspaceState>('/api/knowledge', {
                      method: 'POST',
                      body: JSON.stringify(asset),
                    });
                    setWorkspace(updated);
                  }}
                />
              )}

              {governSubTab === 'compliance' && (
                <ComplianceAuditView
                  workspace={workspace}
                  onAddSuppression={async (payload: {
                    identifier: string;
                    type: 'Email' | 'Domain';
                    reason: SuppressionEntry['reason'];
                  }) => {
                    const updated = await apiRequest<EpcWorkspaceState>('/api/suppression', {
                      method: 'POST',
                      body: JSON.stringify(payload),
                    });
                    setWorkspace(updated);
                  }}
                  onAddJurisdiction={async (payload) => {
                    const updated = await apiRequest<EpcWorkspaceState>('/api/jurisdictions', {
                      method: 'POST',
                      body: JSON.stringify(payload),
                    });
                    setWorkspace(updated);
                  }}
                />
              )}

              {governSubTab === 'kpis' && (
                <KpisRolloutView
                  workspace={workspace}
                  onToggleMilestone={async (id) => {
                    const updated = await apiRequest<EpcWorkspaceState>(`/api/rollout/${id}/toggle`, {
                      method: 'POST',
                    });
                    setWorkspace(updated);
                  }}
                  onAddWeeklyReview={async (review: Omit<WeeklyReviewLog, 'id' | 'reviewDate'>) => {
                    const updated = await apiRequest<EpcWorkspaceState>('/api/weekly-reviews', {
                      method: 'POST',
                      body: JSON.stringify(review),
                    });
                    setWorkspace(updated);
                  }}
                />
              )}

              {governSubTab === 'guide' && (
                <PlaybookGuideView
                  workspace={workspace}
                  onResetWorkspace={async () => {
                    const updated = await apiRequest<EpcWorkspaceState>('/api/workspace/reset', {
                      method: 'POST',
                    });
                    setWorkspace(updated);
                    setSelectedLeadId(null);
                  }}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {selectedLead && (
        <LeadDossierModal
          lead={selectedLead}
          workspace={workspace}
          onClose={() => setSelectedLeadId(null)}
          onAcceptLead={async (id) => {
            const updated = await apiRequest<EpcWorkspaceState>(`/api/leads/${id}/accept`, {
              method: 'POST',
            });
            setWorkspace(updated);
          }}
          onUpdateLead={async (id, patch: Partial<LeadRecord>) => {
            const updated = await apiRequest<EpcWorkspaceState>(`/api/leads/${id}`, {
              method: 'PUT',
              body: JSON.stringify(patch),
            });
            setWorkspace(updated);
          }}
          onAddStakeholder={async (id, stakeholder) => {
            const updated = await apiRequest<EpcWorkspaceState>(`/api/leads/${id}/stakeholders`, {
              method: 'POST',
              body: JSON.stringify(stakeholder),
            });
            setWorkspace(updated);
          }}
          onRunAiStakeholders={async (id, approvedSourceNotes) => {
            const res = await apiRequest<{ state: EpcWorkspaceState }>(
              `/api/leads/${id}/ai/stakeholders`,
              {
                method: 'POST',
                body: JSON.stringify({ approvedSourceNotes }),
              },
            );
            setWorkspace(res.state);
          }}
          onRunAiDraftEmail={async (id, payload) => {
            const res = await apiRequest<{ state: EpcWorkspaceState }>(
              `/api/leads/${id}/ai/draft-email`,
              {
                method: 'POST',
                body: JSON.stringify(payload),
              },
            );
            setWorkspace(res.state);
          }}
          onUpdateDraftStatus={async (
            leadId,
            draftId,
            payload: {
              status: OutreachDraft['status'];
              editedSubject?: string;
              editedBody?: string;
            },
          ) => {
            const updated = await apiRequest<EpcWorkspaceState>(
              `/api/leads/${leadId}/drafts/${draftId}/status`,
              {
                method: 'POST',
                body: JSON.stringify(payload),
              },
            );
            setWorkspace(updated);
          }}
          onRunAiClassifyReply={async (id, payload) => {
            const res = await apiRequest<{ state: EpcWorkspaceState }>(
              `/api/leads/${id}/ai/classify-reply`,
              {
                method: 'POST',
                body: JSON.stringify(payload),
              },
            );
            setWorkspace(res.state);
          }}
          onSaveDiscovery={async (id, payload) => {
            const res = await apiRequest<{ state: EpcWorkspaceState }>(
              `/api/leads/${id}/discovery`,
              {
                method: 'PUT',
                body: JSON.stringify(payload),
              },
            );
            setWorkspace(res.state);
          }}
        />
      )}

      {settingsOpen && (
        <AiSettingsModal
          aiSettings={workspace.aiSettings}
          secretAvailability={secretAvailability}
          onClose={() => setSettingsOpen(false)}
          onSelectProvider={async (providerId) => {
            const res = await apiRequest<{
              aiSettings: AiSettingsState;
              secretAvailability: Record<string, boolean>;
            }>('/api/ai/settings', {
              method: 'PUT',
              body: JSON.stringify({ activeProviderId: providerId }),
            });
            setSecretAvailability(res.secretAvailability || {});
            setWorkspace((prev) => (prev ? { ...prev, aiSettings: res.aiSettings } : prev));
          }}
          onAddCustomProvider={async (provider: Omit<AiProviderProfile, 'id'>) => {
            const res = await apiRequest<{
              aiSettings: AiSettingsState;
              secretAvailability: Record<string, boolean>;
            }>('/api/ai/settings', {
              method: 'PUT',
              body: JSON.stringify({ addProvider: provider }),
            });
            setSecretAvailability(res.secretAvailability || {});
            setWorkspace((prev) => (prev ? { ...prev, aiSettings: res.aiSettings } : prev));
          }}
          onDeleteProvider={async (providerId) => {
            const res = await apiRequest<{
              aiSettings: AiSettingsState;
              secretAvailability: Record<string, boolean>;
            }>('/api/ai/settings', {
              method: 'PUT',
              body: JSON.stringify({ removeProviderId: providerId }),
            });
            setSecretAvailability(res.secretAvailability || {});
            setWorkspace((prev) => (prev ? { ...prev, aiSettings: res.aiSettings } : prev));
          }}
        />
      )}

      {processGifOpen && <ProcessFlowModal onClose={() => setProcessGifOpen(false)} />}

      {assistantSection && (
        <SectionAiAssistantModal
          sectionId={assistantSection}
          sectionTitle={STEP_TITLES[assistantSection]}
          onAsk={async (question) => {
            return apiRequest('/api/ai/section-assist', {
              method: 'POST',
              body: JSON.stringify({ sectionId: assistantSection, sectionTitle: STEP_TITLES[assistantSection], question }),
            });
          }}
          onClose={() => setAssistantSection(null)}
        />
      )}
    </div>
  );
}
