'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  Globe,
  Link2,
  Linkedin,
  Mail,
  ShieldCheck,
  Unlink,
  Upload,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Modal,
} from '@/components/ui/primitives';
import {
  linkExternalFirebaseProvider,
  unlinkExternalFirebaseProvider,
} from '@/lib/firebase/linking';
import type { EvidenceRecord, ExternalAccount, ExternalProvider, ProjectRecord } from '@shared/types';
import { createId, sanitizeExternalUrl } from '@/lib/utils';
import { authedFetch } from '@/lib/security/api-client';

interface FetchedRepo {
  id: number;
  name: string;
  description: string;
  url: string;
  language: string;
  stars: number;
  topics: string[];
  updatedAt: string;
  linkedSkillIds: string[];
}

interface PortfolioDraft {
  url: string;
  title: string;
  description: string;
  detectedSkills: Array<{ id: string; name: string }>;
}

export function LinkedAccountsCard() {
  const {
    workspace,
    authMode,
    systemStatus,
    updateWorkspace,
    updateProfile,
    syncSubcollection,
    removeSubcollection,
    toast,
  } = useApp();

  const [busy, setBusy] = useState<string | null>(null);
  const [ghModalOpen, setGhModalOpen] = useState(false);
  const [ghUsername, setGhUsername] = useState('');
  const [ghRepos, setGhRepos] = useState<FetchedRepo[]>([]);
  const [ghSelected, setGhSelected] = useState<number[]>([]);
  const [ghNote, setGhNote] = useState('');

  const [liModalOpen, setLiModalOpen] = useState(false);
  const [liUrl, setLiUrl] = useState(workspace?.profile.linkedinUrl || '');

  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [portfolioUrl, setPortfolioUrl] = useState(workspace?.profile.portfolioUrl || '');
  const [portfolioDraft, setPortfolioDraft] = useState<PortfolioDraft | null>(null);

  // Handle first-party LinkedIn OAuth callback params (/settings?linkedin=connected&...)
  useEffect(() => {
    if (typeof window === 'undefined' || !workspace) return;
    const params = new URLSearchParams(window.location.search);
    const liStatus = params.get('linkedin');
    const liError = params.get('linkedin_error');

    if (liError) {
      toast(liError, 'error');
      params.delete('linkedin_error');
      window.history.replaceState({}, '', `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`);
      return;
    }

    if (liStatus === 'connected') {
      const name = params.get('name') || workspace.profile.fullName;
      const email = params.get('email') || workspace.profile.email;
      const now = new Date().toISOString();
      const acct: ExternalAccount = {
        provider: 'linkedin',
        status: 'connected',
        method: 'firebase_oauth',
        displayName: name,
        username: '',
        email,
        profileUrl: workspace.profile.linkedinUrl || '',
        scopes: ['openid', 'profile', 'email'],
        importedItemsCount: 0,
        connectedAt: now,
        lastSyncedAt: now,
        note: 'Connected via official LinkedIn OAuth 2.0.',
      };
      updateWorkspace((p) => ({
        ...p,
        externalAccounts: [
          acct,
          ...(p.externalAccounts ?? []).filter((x) => x.provider !== 'linkedin'),
        ],
      }));
      syncSubcollection('externalAccounts', acct);
      toast(`LinkedIn connected (${name}).`, 'success');
      params.delete('linkedin');
      params.delete('name');
      params.delete('email');
      params.delete('sub');
      window.history.replaceState({}, '', `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`);
    }
  }, [workspace?.profile.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!workspace) return null;

  const accountByProvider = new Map(
    (workspace.externalAccounts ?? []).map((a) => [a.provider, a])
  );

  const upsertAccount = (acct: ExternalAccount) => {
    updateWorkspace((p) => ({
      ...p,
      externalAccounts: [
        acct,
        ...(p.externalAccounts ?? []).filter((x) => x.provider !== acct.provider),
      ],
    }));
    syncSubcollection('externalAccounts', acct);
  };

  const handleLinkOAuth = async (provider: Exclude<ExternalProvider, 'portfolio'>) => {
    setBusy(provider);
    try {
      if (authMode === 'firebase') {
        const acct = await linkExternalFirebaseProvider(provider);
        upsertAccount(acct);
        if (provider === 'github' && acct.profileUrl) {
          updateProfile({ githubUrl: acct.profileUrl });
        }
        toast(`Linked ${provider} account (${acct.scopes.join(', ')}).`, 'success');
      } else {
        // Local preview mode: explain live Firebase requirement & offer public username / export flow
        if (provider === 'github') {
          setGhModalOpen(true);
        } else if (provider === 'linkedin') {
          toast('Live LinkedIn OAuth requires Firebase Auth. Use official CSV/TXT export upload or paste your URL.', 'info');
        } else {
          const acct: ExternalAccount = {
            provider: 'google',
            status: 'connected',
            method: 'firebase_oauth',
            displayName: workspace.profile.fullName,
            username: '',
            email: workspace.profile.email,
            profileUrl: '',
            scopes: ['email', 'profile'],
            importedItemsCount: 0,
            connectedAt: new Date().toISOString(),
            note: 'Simulated in Local Preview mode. Enable Google in Firebase Console for live OAuth linking.',
          };
          upsertAccount(acct);
          toast('Marked Google linked (local preview — enable Firebase Auth for live OAuth).', 'info');
        }
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : `Failed to link ${provider}.`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleSaveLinkedInUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = liUrl.trim();
    const safe = sanitizeExternalUrl(raw.startsWith('http') ? raw : `https://${raw}`);
    if (!safe) {
      toast('Enter a valid LinkedIn profile URL (e.g. https://linkedin.com/in/your-name).', 'error');
      return;
    }
    try {
      const parsed = new URL(safe);
      if (!parsed.hostname.toLowerCase().includes('linkedin.com')) {
        toast('URL must be a linkedin.com profile link.', 'error');
        return;
      }
      const handle = parsed.pathname.split('/').filter(Boolean).pop() || '';
      const now = new Date().toISOString();
      const acct: ExternalAccount = {
        provider: 'linkedin',
        status: 'connected',
        method: 'manual_url',
        displayName: workspace.profile.fullName,
        username: handle,
        email: '',
        profileUrl: safe,
        scopes: [],
        importedItemsCount: 0,
        connectedAt: accountByProvider.get('linkedin')?.connectedAt || now,
        lastSyncedAt: now,
        note: 'LinkedIn profile URL saved for your resume and profile.',
      };
      updateProfile({ linkedinUrl: safe });
      upsertAccount(acct);
      setLiModalOpen(false);
      toast('LinkedIn profile connected!', 'success');
    } catch {
      toast('Could not parse that LinkedIn URL.', 'error');
    }
  };

  const handleUnlink = async (provider: ExternalProvider) => {
    setBusy(`unlink-${provider}`);
    try {
      if (authMode === 'firebase' && provider !== 'portfolio' && provider !== 'linkedin') {
        await unlinkExternalFirebaseProvider(provider);
      }
      updateWorkspace((p) => ({
        ...p,
        externalAccounts: (p.externalAccounts ?? []).filter((a) => a.provider !== provider),
      }));
      removeSubcollection('externalAccounts', provider);
      toast(`Unlinked ${provider}. Existing approved profile records were kept.`, 'info');
    } catch (err) {
      toast(err instanceof Error ? err.message : `Could not unlink ${provider}.`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleFetchGitHubRepos = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = ghUsername
      .trim()
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .replace(/\/.*$/, '');
    if (!cleaned) return;
    setBusy('gh-fetch');
    try {
      const res = await authedFetch('/api/integrations/github/repos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleaned }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not fetch GitHub repos.');
      setGhRepos(json.repos || []);
      setGhSelected((json.repos || []).slice(0, 3).map((r: FetchedRepo) => r.id));
      setGhNote(json.note || '');
      if ((json.repos || []).length === 0) {
        toast('No public non-fork repositories found for that username.', 'info');
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'GitHub lookup failed.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleImportSelectedRepos = () => {
    const chosen = ghRepos.filter((r) => ghSelected.includes(r.id));
    if (chosen.length === 0) return;
    const now = new Date().toISOString();

    const newProjects: ProjectRecord[] = [];
    const newEvidence: EvidenceRecord[] = [];

    for (const repo of chosen) {
      if (!workspace.projects.some((p) => p.url === repo.url)) {
        const proj: ProjectRecord = {
          id: createId('proj'),
          title: repo.name,
          role: 'Author',
          description:
            repo.description ||
            `Public GitHub repository${repo.language ? ` built primarily with ${repo.language}` : ''}.`,
          url: repo.url,
          startDate: '',
          endDate: repo.updatedAt.slice(0, 7),
          highlights: repo.topics.length ? [`Topics: ${repo.topics.slice(0, 5).join(', ')}`] : [],
          linkedSkillIds: repo.linkedSkillIds,
        };
        newProjects.push(proj);
        syncSubcollection('projects', proj);
      }

      if (!workspace.evidence.some((e) => e.sourceUrl === repo.url)) {
        const ev: EvidenceRecord = {
          id: createId('ev'),
          title: `GitHub: ${repo.name}`,
          sourceType: 'github',
          sourceUrl: repo.url,
          summary: repo.description || `Public repository (${repo.language || 'multi-language'}).`,
          approvalStatus: 'approved',
          linkedSkillIds: repo.linkedSkillIds,
          createdAt: now,
        };
        newEvidence.push(ev);
        syncSubcollection('evidence', ev);
      }
    }

    const cleaned = ghUsername
      .trim()
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .replace(/\/.*$/, '');

    const acct: ExternalAccount = {
      provider: 'github',
      status: 'connected',
      method: authMode === 'firebase' ? 'firebase_oauth' : 'public_api',
      displayName: cleaned,
      username: cleaned,
      email: accountByProvider.get('github')?.email || '',
      profileUrl: `https://github.com/${cleaned}`,
      scopes: authMode === 'firebase' ? ['read:user', 'public_repos'] : ['public_repos'],
      importedItemsCount: chosen.length,
      connectedAt: accountByProvider.get('github')?.connectedAt || now,
      lastSyncedAt: now,
      note: 'Public repositories imported after user approval. Commit counts are not treated as proof of proficiency.',
    };

    updateWorkspace((p) => ({
      ...p,
      projects: [...newProjects, ...p.projects],
      evidence: [...newEvidence, ...p.evidence],
    }));
    updateProfile({ githubUrl: `https://github.com/${cleaned}` });
    upsertAccount(acct);
    setGhModalOpen(false);
    setGhRepos([]);
    toast(`Imported ${newProjects.length} project(s) and ${newEvidence.length} evidence link(s) from GitHub.`, 'success');
  };

  const handleLinkedInExportUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter(Boolean).length;
      const now = new Date().toISOString();
      const ev: EvidenceRecord = {
        id: createId('ev'),
        title: `LinkedIn Export: ${file.name}`,
        sourceType: 'linkedin_export',
        sourceUrl: workspace.profile.linkedinUrl || '',
        summary: `User-provided official LinkedIn export (${Math.max(0, lines - 1)} rows). Review entries manually before adding to Profile.`,
        approvalStatus: 'approved',
        linkedSkillIds: [],
        createdAt: now,
      };
      updateWorkspace((p) => ({ ...p, evidence: [ev, ...p.evidence] }));
      syncSubcollection('evidence', ev);
      upsertAccount({
        provider: 'linkedin',
        status: 'connected',
        method: 'export_upload',
        displayName: file.name,
        username: '',
        email: workspace.profile.email,
        profileUrl: workspace.profile.linkedinUrl || '',
        scopes: ['user_export'],
        importedItemsCount: 1,
        connectedAt: accountByProvider.get('linkedin')?.connectedAt || now,
        lastSyncedAt: now,
        note: 'Official user-provided LinkedIn export (no scraping).',
      });
      toast(`Recorded LinkedIn export "${file.name}" as traceable evidence.`, 'success');
    } catch {
      toast('Could not read the uploaded export file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleAnalyzePortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portfolioUrl.trim()) return;
    setBusy('portfolio-scan');
    try {
      const res = await authedFetch('/api/integrations/portfolio/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: portfolioUrl.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not analyse URL.');
      setPortfolioDraft(json);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Portfolio analysis failed.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleApprovePortfolio = () => {
    if (!portfolioDraft) return;
    const now = new Date().toISOString();
    const ev: EvidenceRecord = {
      id: createId('ev'),
      title: `Portfolio: ${portfolioDraft.title}`,
      sourceType: 'portfolio',
      sourceUrl: portfolioDraft.url,
      summary: portfolioDraft.description || 'User-approved portfolio website.',
      approvalStatus: 'approved',
      linkedSkillIds: portfolioDraft.detectedSkills.map((s) => s.id),
      createdAt: now,
    };
    updateWorkspace((p) => ({ ...p, evidence: [ev, ...p.evidence] }));
    syncSubcollection('evidence', ev);
    updateProfile({ portfolioUrl: portfolioDraft.url });
    upsertAccount({
      provider: 'portfolio',
      status: 'connected',
      method: 'manual_url',
      displayName: portfolioDraft.title,
      username: '',
      email: '',
      profileUrl: portfolioDraft.url,
      scopes: ['public_page'],
      importedItemsCount: 1,
      connectedAt: accountByProvider.get('portfolio')?.connectedAt || now,
      lastSyncedAt: now,
      note: 'User-approved portfolio metadata.',
    });
    setPortfolioDraft(null);
    setPortfolioModalOpen(false);
    toast('Portfolio added as approved evidence!', 'success');
  };

  const rows: Array<{
    provider: ExternalProvider;
    name: string;
    icon: React.ReactNode;
    description: string;
    actions: React.ReactNode;
  }> = [
    {
      provider: 'google',
      name: 'Google Account',
      icon: <Mail className="h-4 w-4 text-slate-700" />,
      description: 'Sign in quickly and verify your identity via Firebase Google OAuth (email & profile scopes only).',
      actions: accountByProvider.has('google') ? (
        <Button size="sm" variant="ghost" loading={busy === 'unlink-google'} onClick={() => handleUnlink('google')}>
          <Unlink className="h-3.5 w-3.5" /> Unlink
        </Button>
      ) : (
        <Button size="sm" variant="secondary" loading={busy === 'google'} onClick={() => handleLinkOAuth('google')}>
          <Link2 className="h-3.5 w-3.5" /> Link Google
        </Button>
      ),
    },
    {
      provider: 'github',
      name: 'GitHub',
      icon: <FolderGit2 className="h-4 w-4 text-slate-700" />,
      description: 'Connect your GitHub profile and import selected public repositories as projects and evidence.',
      actions: (
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const existing = accountByProvider.get('github')?.username || workspace.profile.githubUrl.split('/').pop() || '';
              setGhUsername(existing);
              setGhModalOpen(true);
            }}
          >
            Import Repos
          </Button>
          {accountByProvider.has('github') ? (
            <Button size="sm" variant="ghost" loading={busy === 'unlink-github'} onClick={() => handleUnlink('github')}>
              <Unlink className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button size="sm" loading={busy === 'github'} onClick={() => handleLinkOAuth('github')}>
              Link OAuth
            </Button>
          )}
        </div>
      ),
    },
    {
      provider: 'linkedin',
      name: 'LinkedIn',
      icon: <Linkedin className="h-4 w-4 text-blue-700" />,
      description: 'Connect your LinkedIn profile URL, sign in with LinkedIn, or upload your official data export.',
      actions: (
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant={accountByProvider.has('linkedin') ? 'secondary' : 'primary'}
            onClick={() => {
              setLiUrl(accountByProvider.get('linkedin')?.profileUrl || workspace.profile.linkedinUrl || '');
              setLiModalOpen(true);
            }}
          >
            {accountByProvider.has('linkedin') ? 'Manage' : 'Connect'}
          </Button>
          {accountByProvider.has('linkedin') && (
            <Button size="sm" variant="ghost" loading={busy === 'unlink-linkedin'} onClick={() => handleUnlink('linkedin')}>
              <Unlink className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ),
    },
    {
      provider: 'portfolio',
      name: 'Portfolio Website',
      icon: <Globe className="h-4 w-4 text-emerald-700" />,
      description: 'Analyse an accessible portfolio URL to extract title, summary, and skill tags for your approval.',
      actions: (
        <div className="flex gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setPortfolioUrl(accountByProvider.get('portfolio')?.profileUrl || workspace.profile.portfolioUrl || '');
              setPortfolioDraft(null);
              setPortfolioModalOpen(true);
            }}
          >
            {accountByProvider.has('portfolio') ? 'Re-scan URL' : 'Connect URL'}
          </Button>
          {accountByProvider.has('portfolio') && (
            <Button size="sm" variant="ghost" loading={busy === 'unlink-portfolio'} onClick={() => handleUnlink('portfolio')}>
              <Unlink className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#141619]">Connected accounts</h2>
            <p className="text-xs text-[#64676e] mt-0.5">
              Connect Google, GitHub, LinkedIn, or a portfolio site to import approved projects and evidence.
            </p>
          </div>
          <Badge tone="emerald">
            <ShieldCheck className="h-3 w-3" /> Read-only access
          </Badge>
        </div>

        <div className="space-y-2.5">
          {rows.map((row) => {
            const acct = accountByProvider.get(row.provider);
            return (
              <div
                key={row.provider}
                className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="h-9 w-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                    {row.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900">{row.name}</span>
                      {acct ? (
                        <Badge tone="emerald">
                          <CheckCircle2 className="h-3 w-3" /> Connected
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Not linked</Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{row.description}</p>
                    {acct && (
                      <div className="flex items-center flex-wrap gap-2 mt-1.5 text-[11px] text-slate-600">
                        {acct.username && <span className="font-medium">@{acct.username}</span>}
                        {acct.email && <span>{acct.email}</span>}
                        {acct.profileUrl && sanitizeExternalUrl(acct.profileUrl) && (
                          <a
                            href={sanitizeExternalUrl(acct.profileUrl)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-blue-600 hover:underline"
                          >
                            View <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {acct.scopes.length > 0 && (
                          <span className="text-slate-400">Scopes: {acct.scopes.join(', ')}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="shrink-0">{row.actions}</div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* GitHub Public Repo Import Modal */}
      <Modal
        open={ghModalOpen}
        onClose={() => setGhModalOpen(false)}
        title="Import Public GitHub Repositories"
        description="Uses the official GitHub API. Select repositories you approve to add as projects & evidence."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleFetchGitHubRepos} className="flex gap-2 mb-4">
          <Input
            placeholder="GitHub username or profile URL (e.g. octocat)"
            value={ghUsername}
            onChange={(e) => setGhUsername(e.target.value)}
            required
          />
          <Button type="submit" loading={busy === 'gh-fetch'}>Fetch Repos</Button>
        </form>

        {ghNote && <p className="text-[11px] text-slate-500 mb-3">{ghNote}</p>}

        {ghRepos.length > 0 && (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {ghRepos.map((repo) => {
              const checked = ghSelected.includes(repo.id);
              return (
                <label
                  key={repo.id}
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                    checked ? 'bg-blue-50/60 border-blue-300' : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setGhSelected((prev) =>
                        prev.includes(repo.id)
                          ? prev.filter((id) => id !== repo.id)
                          : [...prev, repo.id]
                      )
                    }
                    className="mt-1 h-4 w-4 accent-slate-900"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-900">{repo.name}</span>
                      {repo.language && <Badge tone="neutral">{repo.language}</Badge>}
                    </div>
                    {repo.description && (
                      <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{repo.description}</p>
                    )}
                  </div>
                </label>
              );
            })}
          </div>
        )}

        {ghRepos.length > 0 && (
          <div className="flex justify-end gap-2 pt-4 mt-4 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setGhModalOpen(false)}>Cancel</Button>
            <Button onClick={handleImportSelectedRepos} disabled={ghSelected.length === 0}>
              Approve & Import ({ghSelected.length})
            </Button>
          </div>
        )}
      </Modal>

      {/* Connect LinkedIn Modal (works without paid Identity Platform plan!) */}
      <Modal
        open={liModalOpen}
        onClose={() => setLiModalOpen(false)}
        title="Connect LinkedIn"
        description="Save your profile link, upload an official export, or verify via LinkedIn sign-in."
      >
        <div className="space-y-5">
          <form onSubmit={handleSaveLinkedInUrl} className="space-y-3">
            <Field label="LinkedIn Profile URL">
              <Input
                required
                placeholder="https://www.linkedin.com/in/your-name"
                value={liUrl}
                onChange={(e) => setLiUrl(e.target.value)}
              />
            </Field>
            <Button type="submit" size="sm">
              <Link2 className="h-3.5 w-3.5" /> Save LinkedIn Profile
            </Button>
          </form>

          <div className="pt-4 border-t border-[#efeee9] space-y-2.5">
            <p className="text-xs font-semibold text-[#141619]">Upload official LinkedIn export</p>
            <p className="text-[11px] text-[#64676e]">
              Download your data archive from LinkedIn Settings → Get a copy of your data, then upload the CSV/TXT/JSON file here.
            </p>
            <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#dad9d3] bg-white hover:bg-[#f4f3ef] text-xs font-medium text-[#141619] cursor-pointer">
              <Upload className="h-3.5 w-3.5" /> Choose export file
              <input
                type="file"
                accept=".csv,.txt,.json"
                className="hidden"
                onChange={(e) => {
                  void handleLinkedInExportUpload(e);
                  setLiModalOpen(false);
                }}
              />
            </label>
          </div>

          <div className="pt-4 border-t border-[#efeee9] space-y-2">
            <p className="text-xs font-semibold text-[#141619]">One-click LinkedIn verification</p>
            {systemStatus.linkedinOAuth ? (
              <a href="/api/auth/linkedin/start">
                <Button type="button" variant="secondary" size="sm">
                  <Linkedin className="h-3.5 w-3.5 text-blue-700" /> Continue with LinkedIn
                </Button>
              </a>
            ) : (
              <p className="text-[11px] text-[#64676e]">
                Use your profile URL or official export above right now. One-click sign-in turns on automatically once LinkedIn Developer app credentials are added in the server environment.
              </p>
            )}
          </div>
        </div>
      </Modal>

      {/* Portfolio URL Analysis Modal */}
      <Modal
        open={portfolioModalOpen}
        onClose={() => setPortfolioModalOpen(false)}
        title="Connect & Analyse Portfolio Website"
        description="Extracts page title, description, and skill tags for your explicit review."
      >
        <form onSubmit={handleAnalyzePortfolio} className="space-y-3">
          <Field label="Public Portfolio URL">
            <Input
              required
              type="url"
              placeholder="https://your-portfolio.dev"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
            />
          </Field>
          <Button type="submit" loading={busy === 'portfolio-scan'}>Analyse URL</Button>
        </form>

        {portfolioDraft && (
          <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
            <p className="font-bold text-slate-900">{portfolioDraft.title}</p>
            {portfolioDraft.description && <p className="text-slate-600">{portfolioDraft.description}</p>}
            {portfolioDraft.detectedSkills.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {portfolioDraft.detectedSkills.map((s) => (
                  <Badge key={s.id} tone="blue">{s.name}</Badge>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setPortfolioDraft(null)}>Discard</Button>
              <Button size="sm" onClick={handleApprovePortfolio}>Approve & Save Evidence</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
