import React, { useState } from 'react';
import {
  ANNEX_C1_DELIVERABLES,
  JTWC_22_MEMBERS,
  JTWC_6_TASK_TEAMS,
  NINE_STANDARDS_DOCUMENTS,
} from './telemetryData';
import {
  AnnexC1Deliverable,
  JTWCMember,
  JTWCTaskTeam,
  NineStandardsPackage,
} from '../../../types';

export const JTWCSecretariatTab: React.FC = () => {
  const [memberFilter, setMemberFilter] = useState<'all' | 'chair' | 'fmafs' | 'regulator' | 'state' | 'finance'>('all');
  const [selectedTaskTeam, setSelectedTaskTeam] = useState<string | null>(null);
  const [deliverables, setDeliverables] = useState<AnnexC1Deliverable[]>(ANNEX_C1_DELIVERABLES);
  const [standards, setStandards] = useState<NineStandardsPackage[]>(NINE_STANDARDS_DOCUMENTS);

  const [decisionLog, setDecisionLog] = useState<
    { id: string; date: string; title: string; proposedBy: string; approvalRoute: string; status: 'approved' | 'review' | 'pending' }[]
  >([
    {
      id: 'DEC-2026-01',
      date: '15 Oct 2026',
      title: 'Adoption of 22-Seat JTWC Terms of Reference & Task Teams',
      proposedBy: 'National Project Coordinator, AGROW',
      approvalRoute: 'Honourable Minister FMAFS / World Bank No-Objection',
      status: 'approved',
    },
    {
      id: 'DEC-2026-02',
      date: '28 Oct 2026',
      title: 'Mandatory NIN Verification Protocol for All Federal & State registries',
      proposedBy: 'NIMC & Task Team 1 (Registry & Identity)',
      approvalRoute: 'JTWC Quorum Consensus (20/22 Votes)',
      status: 'approved',
    },
    {
      id: 'DEC-2026-03',
      date: '05 Nov 2026',
      title: 'PBC 1 Verified Farmer Numerator & Deduplication Sampling Rules',
      proposedBy: 'Task Team 4 (State Readiness & PBC Evidence)',
      approvalRoute: 'Submitted to World Bank Task Team for Formal Review',
      status: 'review',
    },
    {
      id: 'DEC-2026-04',
      date: '18 Nov 2026',
      title: 'NiMet & NIHSA Hydrological Early Warning Service Plan Integration',
      proposedBy: 'Task Team 5 (Farmer Services & Water)',
      approvalRoute: 'Permanent Secretary FMAFS & FMOWR&S',
      status: 'review',
    },
  ]);

  const [newDecision, setNewDecision] = useState({
    title: '',
    proposedBy: '',
    approvalRoute: '',
  });
  const [showAddDecisionModal, setShowAddDecisionModal] = useState(false);

  const membersList: JTWCMember[] = JTWC_22_MEMBERS;
  const taskTeamsList: JTWCTaskTeam[] = JTWC_6_TASK_TEAMS;

  const filteredMembers = memberFilter === 'all'
    ? membersList
    : membersList.filter((m) => m.category === memberFilter);

  const stateDelegatesCount = membersList.filter((m) => m.category === 'state').length;

  const handleEnactDecision = (id: string) => {
    setDecisionLog((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: 'approved' } : d))
    );
  };

  const handleCycleDeliverableStatus = (id: string) => {
    const order: AnnexC1Deliverable['status'][] = ['scheduled', 'in_progress', 'completed'];
    setDeliverables((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextStatus = order[(order.indexOf(item.status) + 1) % order.length];
        return { ...item, status: nextStatus };
      })
    );
  };

  const handleToggleStandardApproval = (id: string) => {
    setStandards((prev) =>
      prev.map((doc) =>
        doc.id === id
          ? { ...doc, status: doc.status === 'approved' ? 'nitda_review' : 'approved' }
          : doc
      )
    );
  };

  const handleAddDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDecision.title || !newDecision.proposedBy) return;
    const entry = {
      id: `DEC-2026-0${decisionLog.length + 1}`,
      date: 'Today',
      title: newDecision.title,
      proposedBy: newDecision.proposedBy,
      approvalRoute: newDecision.approvalRoute || 'JTWC Technical Secretariat Review',
      status: 'review' as const,
    };
    setDecisionLog([entry, ...decisionLog]);
    setNewDecision({ title: '', proposedBy: '', approvalRoute: '' });
    setShowAddDecisionModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Secretariat Banner */}
      <div className="bg-[#061811] text-white p-5 sm:p-6 rounded-2xl border border-white/10 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-[#10B981] text-[#041710] font-heading font-bold text-[10px] tracking-wider px-2 py-0.5 rounded uppercase">
              FMAFS NPCO Secretariat
            </span>
            <span className="text-xs text-[#9BB2A5]">
              Joint Technical Working Committee on Digital Agriculture Architecture &amp; Data Integration
            </span>
          </div>
          <h1 className="font-heading font-bold text-2xl sm:text-3xl text-white mt-1">
            JTWC Executive Command &amp; Secretariat Operations
          </h1>
          <p className="text-xs sm:text-sm text-[#C8D3CC] max-w-3xl mt-0.5">
            Governed by Annex A &amp; B of the AGROW Component 2.2 Post-Dialogue Implementation Plan. Operating under FMAFS stewardship with NPCO serving as technical secretariat.
          </p>
        </div>

        {/* Quorum Badge & World Bank Liaison Status */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="p-3 rounded-xl bg-[#0E3123] border border-[#10B981]/30 text-left">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" />
              <span className="text-xs font-bold text-[#10B981]">Quorum Met (22/22)</span>
            </div>
            <div className="text-[11px] text-[#C8D3CC] mt-0.5">
              12 min required • Includes Chair + {stateDelegatesCount} Zonal States
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddDecisionModal(true)}
            className="px-4 py-2 bg-[#10B981] hover:bg-[#059669] text-[#041710] font-heading font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            + Log Formal Decision
          </button>
        </div>
      </div>

      {/* 5 Implementation Delivery Phases (Annex C1 Timeline) */}
      <div className="bg-white rounded-2xl border border-[#DCE3DE] p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="font-heading font-bold text-sm text-[#061811]">
            AGROW Component 2.2 Implementation Sequence (Phased Delivery Roadmap)
          </div>
          <span className="font-mono text-xs text-[#059669] bg-[#ECFDF5] px-2.5 py-0.5 rounded font-bold">
            Phase 1 &amp; 2 Active
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {[
            {
              phase: 'Phase 1',
              title: 'Mobilise & Assess',
              time: 'Weeks 1–6',
              status: 'Completed',
              desc: 'Inaugurate JTWC, decision log, system inventory of NADMIS, NDFR, NFFR, NIDAP.',
              active: false,
            },
            {
              phase: 'Phase 2',
              title: 'Agree Rules & States',
              time: 'Weeks 6–12',
              status: 'In Progress',
              desc: 'Farmer & farm model, 9 standards package review with NITDA, State readiness criteria.',
              active: true,
            },
            {
              phase: 'Phase 3',
              title: 'Confirm Costs & PIM',
              time: 'Months 3–4',
              status: 'Scheduled',
              desc: '10-year workplan, operating cost model, PIM updates submitted to World Bank.',
              active: false,
            },
            {
              phase: 'Phase 4',
              title: 'Pilot & Evaluate',
              time: 'Months 4–6',
              status: 'Scheduled',
              desc: 'Authorized pilot enumeration and early farmer services in ready States.',
              active: false,
            },
            {
              phase: 'Phase 5',
              title: 'Expand & Sustain',
              time: 'Mid-Project',
              status: 'Scheduled',
              desc: 'Scale to all 36 States + FCT, recurrent finance models, long-term stewardship handover.',
              active: false,
            },
          ].map((p) => (
            <div
              key={p.phase}
              className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2 ${
                p.active
                  ? 'bg-[#0E3123] border-[#10B981] text-white shadow-xs'
                  : 'bg-[#F9FAF9] border-[#E3E8E4] text-[#1E2922]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className={p.active ? 'text-[#10B981] font-bold' : 'text-[#5D6E65]'}>{p.phase}</span>
                  <span className={p.active ? 'text-[#F2A611]' : 'text-[#687970]'}>{p.time}</span>
                </div>
                <div className={`font-heading font-bold text-sm mt-1 ${p.active ? 'text-white' : 'text-[#061811]'}`}>
                  {p.title}
                </div>
                <p className={`text-[11px] mt-1 leading-relaxed ${p.active ? 'text-[#C8D3CC]' : 'text-[#55695E]'}`}>
                  {p.desc}
                </p>
              </div>

              <div className={`text-[10px] font-bold px-2 py-0.5 rounded w-fit ${
                p.active ? 'bg-[#10B981] text-[#041710]' : 'bg-[#E3E8E4] text-[#44544C]'
              }`}>
                {p.status || 'Scheduled'}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* The 6 Time-Bound Task Teams (Annex B6.1) */}
      <div className="bg-white rounded-2xl border border-[#DCE3DE] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-heading font-bold text-lg text-[#061811]">
              The Six Time-Bound Task Teams (Annex B6.1 Mandates)
            </h2>
            <p className="text-xs text-[#5D6E65]">
              Established to translate Dialogue consensus into technical proposals, standards, and operational guidelines.
            </p>
          </div>
          <span className="font-mono text-xs text-[#059669] bg-[#ECFDF5] px-2.5 py-1 rounded border border-[#A7F3D0] w-fit font-bold">
            All 6 Teams Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {taskTeamsList.map((tt) => {
            const isSelected = selectedTaskTeam === tt.id;
            return (
              <div
                key={tt.id}
                onClick={() => setSelectedTaskTeam(isSelected ? null : tt.id)}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-[#061811] text-white border-[#061811] shadow-md'
                    : 'bg-[#F9FAF9] hover:bg-[#F3F6F4] text-[#1E2922] border-[#DCE3DE]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-mono font-bold ${isSelected ? 'text-[#10B981]' : 'text-[#059669]'}`}>
                      Task Team 0{tt.number}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                      isSelected ? 'bg-white/10 text-white' : 'bg-[#E7ECE8] text-[#44544C]'
                    }`}>
                      {tt.timeline}
                    </span>
                  </div>

                  <h3 className={`font-heading font-bold text-sm ${isSelected ? 'text-white' : 'text-[#061811]'}`}>
                    {tt.name}
                  </h3>

                  <div className={`text-xs ${isSelected ? 'text-[#C8D3CC]' : 'text-[#55695E]'}`}>
                    <strong>Lead:</strong> {tt.leadAgency}
                  </div>

                  <p className={`text-xs leading-relaxed ${isSelected ? 'text-[#A6BEB1]' : 'text-[#44544C]'}`}>
                    {tt.mandate}
                  </p>
                </div>

                <div className={`pt-2.5 border-t text-xs flex items-center justify-between ${
                  isSelected ? 'border-white/15 text-[#10B981]' : 'border-[#E3E8E4] text-[#059669]'
                }`}>
                  <span className="font-semibold truncate">Output: {tt.output}</span>
                  <span className="material-symbols-outlined text-[16px]">
                    {isSelected ? 'expand_less' : 'arrow_forward'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 22-Seat Committee Composition (Annex A1 & A2) */}
      <div className="bg-white rounded-2xl border border-[#DCE3DE] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E7ECE8]">
          <div>
            <h2 className="font-heading font-bold text-lg text-[#061811]">
              JTWC Committee Composition (22 Substantive Seats + 1 Secretary)
            </h2>
            <p className="text-xs text-[#5D6E65]">
              Quorum requires 12 members including Chair/Vice-Chair and at least 2 State representatives (Annex B6.2).
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'All Seats (23)' },
              { id: 'chair', label: 'Leadership' },
              { id: 'regulator', label: 'Regulators (9)' },
              { id: 'state', label: 'States / NGF (7)' },
              { id: 'fmafs', label: 'FMAFS (2)' },
              { id: 'finance', label: 'Finance (2)' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setMemberFilter(f.id as any)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  memberFilter === f.id
                    ? 'bg-[#061811] text-white'
                    : 'bg-[#F2F5F3] hover:bg-[#E3E8E4] text-[#44544C]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Member Table */}
        <div className="border border-[#E0E6E1] rounded-xl overflow-hidden overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F8FAF8] border-b border-[#E0E6E1] text-[#55695E]">
                <th className="py-2.5 px-3.5 font-bold font-mono">Seat</th>
                <th className="py-2.5 px-3.5 font-bold">Office or Institution</th>
                <th className="py-2.5 px-3.5 font-bold">Designated Delegate</th>
                <th className="py-2.5 px-3.5 font-bold">Role &amp; Contribution</th>
                <th className="py-2.5 px-3.5 font-bold text-right">Voting Power</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E6E1]">
              {filteredMembers.map((m) => (
                <tr key={m.seatNumber} className="hover:bg-[#F9FAF9] transition-colors">
                  <td className="py-2.5 px-3.5 font-mono font-bold text-[#059669]">
                    {typeof m.seatNumber === 'number' ? `Seat 0${m.seatNumber}` : `Seat ${m.seatNumber}`}
                  </td>
                  <td className="py-2.5 px-3.5 font-heading font-semibold text-[#061811] max-w-xs">
                    {m.office}
                  </td>
                  <td className="py-2.5 px-3.5 font-medium text-[#1E2922]">
                    {m.delegateName}
                  </td>
                  <td className="py-2.5 px-3.5 text-[#44544C] max-w-md">
                    {m.roleAndContribution}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-mono">
                    {m.isVoting ? (
                      <span className="text-[#059669] font-bold bg-[#ECFDF5] px-2 py-0.5 rounded">
                        1 Vote
                      </span>
                    ) : (
                      <span className="text-[#6B7280] bg-gray-100 px-2 py-0.5 rounded">
                        Non-Voting (Sec)
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Decision Log & Action Matrix */}
      <div className="bg-white rounded-2xl border border-[#DCE3DE] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E7ECE8]">
          <div>
            <h2 className="font-heading font-bold text-lg text-[#061811]">
              Official Decision Log &amp; World Bank Submissions
            </h2>
            <p className="text-xs text-[#5D6E65]">
              Formally recorded technical resolutions, approval routes, and World Bank No-Objection status.
            </p>
          </div>
          <span className="font-mono text-xs text-[#061811] bg-[#F2F5F3] px-2.5 py-1 rounded font-bold">
            {decisionLog.length} Resolutions Logged
          </span>
        </div>

        <div className="border border-[#E0E6E1] rounded-xl overflow-hidden divide-y divide-[#E0E6E1]">
          {decisionLog.map((dec) => (
            <div key={dec.id} className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#059669]">{dec.id}</span>
                  <span className="text-xs text-[#687970]">({dec.date})</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                    dec.status === 'approved' ? 'bg-[#ECFDF5] text-[#059669]' : 'bg-[#FFFBEB] text-[#B45309]'
                  }`}>
                    {dec.status === 'approved' ? 'Approved & Enacted' : 'Under Formal Review'}
                  </span>
                </div>
                <div className="font-heading font-semibold text-sm text-[#061811]">
                  {dec.title}
                </div>
                <div className="text-xs text-[#55695E]">
                  <strong>Proposed By:</strong> {dec.proposedBy} • <strong>Approval Route:</strong> {dec.approvalRoute}
                </div>
              </div>

              {dec.status === 'approved' ? (
                <div className="shrink-0 font-mono text-xs text-[#059669] bg-[#F0FDF4] px-3 py-1.5 rounded border border-[#BBF7D0]">
                  Resolution Enacted
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleEnactDecision(dec.id)}
                  className="shrink-0 min-h-[38px] font-mono text-xs font-bold text-[#041710] bg-[#F2A611] hover:bg-[#D9910B] px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  Enact Resolution
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Nine Foundational Standards Packages (Annex B3.1) */}
      <div className="bg-white rounded-2xl border border-[#DCE3DE] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E7ECE8]">
          <div>
            <h2 className="font-heading font-bold text-lg text-[#061811]">
              Nine Foundational Standards Packages (Annex B3.1)
            </h2>
            <p className="text-xs text-[#5D6E65]">
              Coordinated by JTWC Task Team 2 &amp; NITDA for adoption across all federal, state, and private integrators.
            </p>
          </div>
          <span className="font-mono text-xs text-[#059669] bg-[#ECFDF5] px-2.5 py-1 rounded border border-[#A7F3D0] font-bold tabular-nums w-fit">
            {standards.filter((s) => s.status === 'approved').length}/{standards.length} Adopted
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {standards.map((doc) => {
            const approved = doc.status === 'approved';
            return (
              <div
                key={doc.id}
                className="p-3.5 rounded-xl border border-[#DCE3DE] bg-[#F9FAF9] flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="font-bold text-[#059669]">STD-0{doc.number}</span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                        approved
                          ? 'bg-[#ECFDF5] text-[#059669]'
                          : 'bg-[#FFFBEB] text-[#B45309]'
                      }`}
                    >
                      {approved ? 'Adopted' : 'NITDA Review'}
                    </span>
                  </div>
                  <div className="font-heading font-bold text-xs text-[#061811]">
                    {doc.title}
                  </div>
                  <p className="text-[11px] text-[#55695E] leading-relaxed">
                    {doc.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#E3E8E4] flex items-center justify-between gap-2 text-[10px]">
                  <span className="text-[#5D6E65] truncate">
                    <strong>Reviewer:</strong> {doc.reviewer}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleStandardApproval(doc.id)}
                    className="shrink-0 px-2 py-1 rounded bg-white border border-[#DCE3DE] hover:border-[#059669] font-semibold text-[#061811] cursor-pointer"
                  >
                    {approved ? 'Reopen Review' : 'Adopt Package'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Annex C1 Deliverables & Timetable */}
      <div className="bg-white rounded-2xl border border-[#DCE3DE] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E7ECE8]">
          <div>
            <h2 className="font-heading font-bold text-lg text-[#061811]">
              Annex C1 Deliverables &amp; Operational Timetable
            </h2>
            <p className="text-xs text-[#5D6E65]">
              Tracked milestones from JTWC inauguration through 36 States + FCT expansion and long-term stewardship.
            </p>
          </div>
          <span className="font-mono text-xs text-[#061811] bg-[#F2F5F3] px-2.5 py-1 rounded font-bold tabular-nums w-fit">
            {deliverables.filter((d) => d.status === 'completed').length}/{deliverables.length} Completed
          </span>
        </div>

        <div className="border border-[#E0E6E1] rounded-xl overflow-hidden overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F8FAF8] border-b border-[#E0E6E1] text-[#55695E]">
                <th className="py-2.5 px-3.5 font-bold">Target Window</th>
                <th className="py-2.5 px-3.5 font-bold">Deliverable</th>
                <th className="py-2.5 px-3.5 font-bold">Live System Evidence</th>
                <th className="py-2.5 px-3.5 font-bold">Owner</th>
                <th className="py-2.5 px-3.5 font-bold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E6E1]">
              {deliverables.map((item) => (
                <tr key={item.id} className="hover:bg-[#F9FAF9] transition-colors">
                  <td className="py-2.5 px-3.5 font-mono font-semibold text-[#061811] whitespace-nowrap">
                    {item.targetPeriod}
                  </td>
                  <td className="py-2.5 px-3.5 font-medium text-[#1E2922] max-w-xs">
                    {item.deliverable}
                  </td>
                  <td className="py-2.5 px-3.5 text-[#55695E] max-w-xs">
                    {item.completionEvidence}
                  </td>
                  <td className="py-2.5 px-3.5 text-[#44544C] whitespace-nowrap">
                    {item.owner}
                  </td>
                  <td className="py-2.5 px-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleCycleDeliverableStatus(item.id)}
                      title="Click to update milestone status"
                      className={`px-2.5 py-1 rounded font-mono font-bold text-[10px] uppercase cursor-pointer transition-colors ${
                        item.status === 'completed'
                          ? 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]'
                          : item.status === 'in_progress'
                          ? 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]'
                          : 'bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB]'
                      }`}
                    >
                      {item.status.replace('_', ' ')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Log Formal Decision */}
      {showAddDecisionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-[#DCE3DE]">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7ECE8]">
              <h3 className="font-heading font-bold text-base text-[#061811]">
                Log Formal JTWC Decision / Recommendation
              </h3>
              <button
                type="button"
                onClick={() => setShowAddDecisionModal(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddDecision} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#44544C] mb-1">Decision / Resolution Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Adoption of Cross-State Farm Polygon Overlap Rules"
                  value={newDecision.title}
                  onChange={(e) => setNewDecision({ ...newDecision, title: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#DCE3DE] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#059669]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#44544C] mb-1">Proposed By (Seat or Task Team)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Task Team 2 (Architecture) & NITDA"
                  value={newDecision.proposedBy}
                  onChange={(e) => setNewDecision({ ...newDecision, proposedBy: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#DCE3DE] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#059669]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#44544C] mb-1">Approval Route</label>
                <input
                  type="text"
                  placeholder="e.g. Honourable Minister FMAFS / World Bank No-Objection"
                  value={newDecision.approvalRoute}
                  onChange={(e) => setNewDecision({ ...newDecision, approvalRoute: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#DCE3DE] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#059669]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddDecisionModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#55695E] hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-heading font-bold bg-[#059669] hover:bg-[#047857] text-white rounded-lg transition-colors cursor-pointer"
                >
                  Save Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
