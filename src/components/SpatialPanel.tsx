import { ArrowUpRight, Award, FileText, Github, Linkedin, Mail, X } from 'lucide-react';
import { CertificatePreview } from './CertificateModal';
import {
  ACHIEVEMENT_STARS,
  AGENTIC_WORKSHOP,
  EDUCATION_ITEMS,
  EXPERIENCE_ITEMS,
  PROFILE,
  PROJECT_ITEMS,
  SECRET_NOTE,
  SKILL_NODES,
  ZONES,
  ZoneId,
} from '../data/portfolioData';

interface SpatialPanelProps {
  activeZone: ZoneId;
  selectedEduId: string;
  selectedExpId: string;
  selectedProjectId: string;
  selectedSkillId: string;
  selectedAchId: string;
  discoveredAchIds: Set<string>;
  secretRevealed: boolean;
  onClose: () => void;
  onSelectEdu: (id: string) => void;
  onSelectExp: (id: string) => void;
  onSelectProject: (id: string) => void;
  onSelectSkill: (id: string) => void;
  onSelectAch: (id: string) => void;
  onViewCertificate: (cert: CertificatePreview) => void;
}

export function SpatialPanel({
  activeZone,
  selectedEduId,
  selectedExpId,
  selectedProjectId,
  selectedSkillId,
  selectedAchId,
  discoveredAchIds,
  secretRevealed,
  onClose,
  onSelectEdu,
  onSelectExp,
  onSelectProject,
  onSelectSkill,
  onSelectAch,
  onViewCertificate,
}: SpatialPanelProps) {
  if (activeZone === 'overview') return null;

  const zone = ZONES[activeZone];
  const edu = EDUCATION_ITEMS.find((e) => e.id === selectedEduId) ?? EDUCATION_ITEMS[0];
  const exp = EXPERIENCE_ITEMS.find((e) => e.id === selectedExpId) ?? EXPERIENCE_ITEMS[0];
  const proj = PROJECT_ITEMS.find((p) => p.id === selectedProjectId) ?? PROJECT_ITEMS[0];
  const skill = SKILL_NODES.find((s) => s.id === selectedSkillId) ?? SKILL_NODES[0];
  const ach = ACHIEVEMENT_STARS.find((a) => a.id === selectedAchId) ?? ACHIEVEMENT_STARS[0];

  if (!edu || !exp || !proj || !skill || !ach) return null;

  const connectedLabels = skill.connections
    .map((cid) => SKILL_NODES.find((n) => n.id === cid)?.label)
    .filter(Boolean) as string[];

  return (
    <aside
      aria-label={zone.landmark}
      className="animate-fade-up fixed bottom-20 left-3 right-3 z-20 max-h-[56vh] overflow-hidden rounded-xl border border-[#287BFF]/30 bg-[#070d1d]/94 text-[#F5F7FF] shadow-[0_20px_60px_rgba(0,0,0,0.65)] md:bottom-auto md:left-auto md:right-6 md:top-20 md:max-h-[calc(100vh-170px)] md:w-[390px]"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-[#287BFF]/20 px-6 py-4">
        <div className="min-w-0">
          <p className="text-xs tracking-wide text-[#65C7FF]">{zone.landmark}</p>
          <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-[#F5F7FF]">
            {activeZone === 'secret' ? SECRET_NOTE.title : zone.label}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel and return to overview"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 text-[#F5F7FF]/75 transition-colors hover:border-[#65C7FF]/50 hover:text-[#F5F7FF]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="spatial-scroll max-h-[calc(56vh-76px)] overflow-y-auto px-6 py-5 md:max-h-[calc(100vh-250px)]">
        {activeZone === 'about' && (
          <div className="space-y-5">
            <div>
              <p className="text-base font-semibold text-[#F5F7FF]">{PROFILE.name}</p>
              <p className="mt-1 text-xs text-[#F5F7FF]/65">
                {PROFILE.role} · {PROFILE.location}
              </p>
            </div>
            <p className="text-sm leading-relaxed text-[#F5F7FF]/85">{PROFILE.bio}</p>

            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-[#65C7FF]">Areas of Focus</p>
              <ul className="mt-2.5 space-y-2 text-sm text-[#F5F7FF]/80">
                {PROFILE.focus.map((item) => (
                  <li key={item} className="leading-snug">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-[#65C7FF]">Links</p>
              <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                <a
                  href={PROFILE.links.github}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 rounded-lg border border-white/12 px-3 py-2 text-[#F5F7FF]/85 transition-colors hover:border-[#65C7FF]/50 hover:text-[#F5F7FF]"
                >
                  <Github className="h-3.5 w-3.5" />
                  <span className="truncate">GitHub</span>
                </a>
                <a
                  href={PROFILE.links.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 rounded-lg border border-white/12 px-3 py-2 text-[#F5F7FF]/85 transition-colors hover:border-[#65C7FF]/50 hover:text-[#F5F7FF]"
                >
                  <Linkedin className="h-3.5 w-3.5" />
                  <span className="truncate">LinkedIn</span>
                </a>
                <a
                  href={PROFILE.links.resume}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-lg border border-white/12 px-3 py-2 text-[#F5F7FF]/85 transition-colors hover:border-[#65C7FF]/50 hover:text-[#F5F7FF]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span className="truncate">Resume</span>
                </a>
                <a
                  href={PROFILE.links.email}
                  className="flex items-center gap-2 rounded-lg border border-white/12 px-3 py-2 text-[#F5F7FF]/85 transition-colors hover:border-[#65C7FF]/50 hover:text-[#F5F7FF]"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span className="truncate">Email</span>
                </a>
              </div>
            </div>
          </div>
        )}

        {activeZone === 'education' && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-4">
              {EDUCATION_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectEdu(item.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    edu.id === item.id
                      ? 'bg-[#287BFF] text-[#F5F7FF]'
                      : 'border border-white/10 text-[#F5F7FF]/70 hover:border-[#65C7FF]/40 hover:text-[#F5F7FF]'
                  }`}
                >
                  Star {idx + 1}
                </button>
              ))}
            </div>

            <div>
              <h3 className="text-base font-semibold leading-snug text-[#F5F7FF]">{edu.title}</h3>
              <p className="mt-1.5 text-xs text-[#F5F7FF]/65">
                {edu.institution} · {edu.period}
              </p>
            </div>

            <p className="text-sm leading-relaxed text-[#F5F7FF]/85">{edu.summary}</p>

            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-[#65C7FF]">Key Coursework</p>
              <p className="mt-2 text-sm leading-relaxed text-[#F5F7FF]/80">{edu.focus.join(' · ')}</p>
            </div>
          </div>
        )}

        {activeZone === 'experience' && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-4">
              {EXPERIENCE_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectExp(item.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    exp.id === item.id
                      ? 'bg-[#287BFF] text-[#F5F7FF]'
                      : 'border border-white/10 text-[#F5F7FF]/70 hover:border-[#65C7FF]/40 hover:text-[#F5F7FF]'
                  }`}
                >
                  Fragment {idx + 1}
                </button>
              ))}
            </div>

            <div>
              <h3 className="text-base font-semibold leading-snug text-[#F5F7FF]">{exp.role}</h3>
              <p className="mt-1.5 text-xs text-[#F5F7FF]/65">
                {exp.organization} · {exp.period}
              </p>
            </div>

            <p className="text-sm leading-relaxed text-[#F5F7FF]/85">{exp.summary}</p>

            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-[#65C7FF]">Highlights</p>
              <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[#F5F7FF]/80">
                {exp.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>

            {exp.certificateUrl && (
              <div className="border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    if (!exp.certificateUrl) return;
                    onViewCertificate({
                      title: exp.role,
                      issuer: `${exp.organization} · ${exp.period}`,
                      url: exp.certificateUrl,
                      label: exp.certificateLabel ?? 'Experience Certificate',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#F5F7FF]/80 transition-colors hover:border-[#65C7FF]/50 hover:text-[#F5F7FF]"
                >
                  <Award className="h-3.5 w-3.5 text-[#65C7FF]/85" />
                  <span>{exp.certificateLabel ?? 'View Certificate'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {activeZone === 'projects' && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-4">
              {PROJECT_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectProject(item.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    proj.id === item.id
                      ? 'bg-[#287BFF] text-[#F5F7FF]'
                      : 'border border-white/10 text-[#F5F7FF]/70 hover:border-[#65C7FF]/40 hover:text-[#F5F7FF]'
                  }`}
                >
                  Artifact {idx + 1}
                </button>
              ))}
            </div>

            <div>
              <h3 className="text-base font-semibold leading-snug text-[#F5F7FF]">{proj.title}</h3>
              <p className="mt-1.5 text-xs text-[#F5F7FF]/65">
                {proj.category} · {proj.year}
              </p>
            </div>

            <p className="text-sm leading-relaxed text-[#F5F7FF]/85">{proj.summary}</p>

            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-[#65C7FF]">Key Features</p>
              <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[#F5F7FF]/80">
                {proj.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>

            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-[#65C7FF]">Stack</p>
              <p className="mt-1.5 text-xs text-[#F5F7FF]/80">{proj.stack.join(' · ')}</p>
            </div>

            <div className="flex items-center gap-3 pt-1 text-xs">
              <a
                href={proj.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#287BFF] px-4 py-2 font-medium text-[#F5F7FF] transition-colors hover:bg-[#3f8aff]"
              >
                <Github className="h-3.5 w-3.5" />
                <span>Repository</span>
              </a>
              <a
                href={proj.demoUrl}
                target="_blank"
                rel="noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#65C7FF]/35 px-4 py-2 font-medium text-[#F5F7FF] transition-colors hover:border-[#65C7FF]"
              >
                <span>Live Demo</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}

        {activeZone === 'skills' && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-4">
              {SKILL_NODES.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => onSelectSkill(node.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    skill.id === node.id
                      ? 'bg-[#287BFF] text-[#F5F7FF]'
                      : 'border border-white/10 text-[#F5F7FF]/70 hover:border-[#65C7FF]/40 hover:text-[#F5F7FF]'
                  }`}
                >
                  {node.label}
                </button>
              ))}
            </div>

            <div>
              <h3 className="text-base font-semibold text-[#F5F7FF]">{skill.label}</h3>
              <p className="mt-1 text-xs text-[#F5F7FF]/65">{skill.group}</p>
            </div>

            <p className="text-sm leading-relaxed text-[#F5F7FF]/85">{skill.description}</p>

            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-[#65C7FF]">Related Technologies</p>
              <p className="mt-1.5 text-sm text-[#F5F7FF]/80">{skill.tools.join(' · ')}</p>
            </div>

            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-[#65C7FF]">Connected Nodes</p>
              <p className="mt-1.5 text-sm text-[#F5F7FF]/80">{connectedLabels.join(' · ')}</p>
            </div>
          </div>
        )}

        {activeZone === 'achievements' && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-4">
              {ACHIEVEMENT_STARS.map((star, idx) => {
                const seen = discoveredAchIds.has(star.id);
                return (
                  <button
                    key={star.id}
                    type="button"
                    onClick={() => onSelectAch(star.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      ach.id === star.id
                        ? 'bg-[#287BFF] text-[#F5F7FF]'
                        : seen
                          ? 'border border-[#65C7FF]/40 text-[#65C7FF]'
                          : 'border border-white/10 text-[#F5F7FF]/70 hover:border-[#65C7FF]/40 hover:text-[#F5F7FF]'
                    }`}
                  >
                    Star {idx + 1}
                  </button>
                );
              })}
            </div>

            <div>
              <h3 className="text-base font-semibold leading-snug text-[#F5F7FF]">{ach.title}</h3>
              <p className="mt-1.5 text-xs text-[#F5F7FF]/65">
                {ach.issuer} · {ach.period}
              </p>
            </div>

            <p className="text-sm leading-relaxed text-[#F5F7FF]/85">{ach.description}</p>

            {ach.certificateUrl && (
              <div className="border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    if (!ach.certificateUrl) return;
                    onViewCertificate({
                      title: ach.title,
                      issuer: `${ach.issuer} · ${ach.period}`,
                      url: ach.certificateUrl,
                      label: ach.certificateLabel ?? 'Certificate',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#F5F7FF]/80 transition-colors hover:border-[#65C7FF]/50 hover:text-[#F5F7FF]"
                >
                  <Award className="h-3.5 w-3.5 text-[#65C7FF]/85" />
                  <span>{ach.certificateLabel ?? 'View Certificate'}</span>
                </button>
              </div>
            )}

            <p className="text-xs text-[#F5F7FF]/50">
              Replace placeholders with verified certifications, honors, or milestones.
            </p>
          </div>
        )}

        {activeZone === 'workshop' && (
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-semibold leading-snug text-[#F5F7FF]">
                {AGENTIC_WORKSHOP.title}
              </h3>
              <p className="mt-1.5 text-xs text-[#F5F7FF]/65">
                {AGENTIC_WORKSHOP.institution} · {AGENTIC_WORKSHOP.date} · {AGENTIC_WORKSHOP.location}
              </p>
            </div>

            <p className="text-sm leading-relaxed text-[#F5F7FF]/85">
              {AGENTIC_WORKSHOP.summary}
            </p>

            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-[#65C7FF]">Workshop Highlights</p>
              <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[#F5F7FF]/80">
                {AGENTIC_WORKSHOP.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-[#65C7FF]">Focus Areas</p>
              <p className="mt-1.5 text-sm text-[#F5F7FF]/80">
                {AGENTIC_WORKSHOP.topics.join(' · ')}
              </p>
            </div>

            {AGENTIC_WORKSHOP.certificateUrl && (
              <div className="border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    onViewCertificate({
                      title: AGENTIC_WORKSHOP.title,
                      issuer: `${AGENTIC_WORKSHOP.institution} · ${AGENTIC_WORKSHOP.date}`,
                      url: AGENTIC_WORKSHOP.certificateUrl,
                      label: AGENTIC_WORKSHOP.certificateLabel,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#F5F7FF]/80 transition-colors hover:border-[#65C7FF]/50 hover:text-[#F5F7FF]"
                >
                  <Award className="h-3.5 w-3.5 text-[#65C7FF]/85" />
                  <span>{AGENTIC_WORKSHOP.certificateLabel}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {activeZone === 'secret' && (
          <div className="space-y-4">
            <p className="text-xs tracking-wide text-[#65C7FF]">{SECRET_NOTE.subtitle}</p>
            <p className="text-sm leading-relaxed text-[#F5F7FF]/90">
              {secretRevealed
                ? SECRET_NOTE.body
                : 'The prism stirs softly as you touch it. Try inspecting it again to see it open.'}
            </p>
            {secretRevealed && (
              <p className="pt-2 text-xs text-[#F5F7FF]/65">{SECRET_NOTE.signature}</p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
