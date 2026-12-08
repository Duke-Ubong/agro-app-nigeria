import React, { useState } from 'react';
import { INITIAL_STATE_READINESS } from './telemetryData';
import { StateReadinessItem } from '../../../types';

export const StateReadinessPBCTab: React.FC = () => {
  const [statesList, setStatesList] = useState<StateReadinessItem[]>(INITIAL_STATE_READINESS);
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [selectedState, setSelectedState] = useState<StateReadinessItem>(INITIAL_STATE_READINESS[0]);
  const [dossierGenerated, setDossierGenerated] = useState<boolean>(false);

  const filteredStates = selectedZone === 'all'
    ? statesList
    : statesList.filter((s) => s.zone === selectedZone);

  // National Aggregations
  const totalRegistered = statesList.reduce((acc, s) => acc + s.registeredFarmers, 0);
  const totalVerified = statesList.reduce((acc, s) => acc + s.verifiedFarmers, 0);
  const totalNumerator = statesList.reduce((acc, s) => acc + s.pbc1Numerator, 0);
  const totalDenominator = statesList.reduce((acc, s) => acc + s.pbc1Denominator, 0);
  const nationalPbcPercentage = Math.round((totalNumerator / (totalDenominator || 1)) * 100);

  const readyStatesCount = statesList.filter((s) => s.status === 'ready').length;
  const remediationStatesCount = statesList.filter((s) => s.status === 'remediation').length;
  const mobilisingStatesCount = statesList.filter((s) => s.status === 'mobilising').length;

  const handleToggleCriterion = (criterionKey: keyof StateReadinessItem) => {
    setStatesList((prev) =>
      prev.map((s) => {
        if (s.state === selectedState.state) {
          const updated = { ...s, [criterionKey]: !s[criterionKey] };
          // Recompute score
          const criteria: (keyof StateReadinessItem)[] = [
            'leadership',
            'staffing',
            'existingSystems',
            'fieldCapacity',
            'identityAccess',
            'equipment',
            'connectivity',
            'offlineTools',
            'safeguards',
            'grievances',
          ];
          const passedCount = criteria.filter((c) => Boolean(updated[c])).length;
          updated.overallScore = passedCount * 10;
          updated.status = updated.overallScore >= 80 ? 'ready' : updated.overallScore >= 60 ? 'remediation' : 'mobilising';
          setSelectedState(updated);
          return updated;
        }
        return s;
      })
    );
  };

  const handleGenerateDossier = () => {
    setDossierGenerated(true);
    setTimeout(() => setDossierGenerated(false), 5000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[#061811] text-white p-5 sm:p-6 rounded-2xl border border-white/10 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-[#10B981] text-[#041710] font-heading font-bold text-[10px] tracking-wider px-2 py-0.5 rounded uppercase">
              Annex B4.1 &amp; B4.2
            </span>
            <span className="text-xs text-[#9BB2A5]">
              State Delivery Readiness &amp; Performance-Based Condition 1 (PBC 1) Workbench
            </span>
          </div>
          <h1 className="font-heading font-bold text-2xl sm:text-3xl text-white mt-1">
            Subnational Readiness &amp; PBC 1 Verification
          </h1>
          <p className="text-xs sm:text-sm text-[#C8D3CC] max-w-3xl mt-0.5">
            Governed by FMAFS, Nigeria Governors’ Forum (NGF), and State Agricultural Development Programmes (ADPs). Compiling verified numerator evidence for World Bank Independent Verification Agents (IVA).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleGenerateDossier}
            className="px-4 py-2 bg-[#10B981] hover:bg-[#059669] text-[#041710] font-heading font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">verified</span>
            <span>{dossierGenerated ? 'Dossier Compiled ✓' : 'Compile World Bank PBC 1 Dossier'}</span>
          </button>
        </div>
      </div>

      {/* National PBC 1 Performance Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-[#DCE3DE] p-4 space-y-1 shadow-xs">
          <div className="text-xs text-[#5D6E65]">PBC 1 Verified Numerator</div>
          <div className="font-heading font-bold text-xl sm:text-2xl text-[#061811] tabular-nums">
            {totalNumerator.toLocaleString()}
          </div>
          <div className="text-[11px] font-medium text-[#059669]">
            Target: {totalDenominator.toLocaleString()} ({nationalPbcPercentage}% Target)
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE3DE] p-4 space-y-1 shadow-xs">
          <div className="text-xs text-[#5D6E65]">Fully Deduplicated Farmers</div>
          <div className="font-heading font-bold text-xl sm:text-2xl text-[#061811] tabular-nums">
            {totalVerified.toLocaleString()}
          </div>
          <div className="text-[11px] font-medium text-[#059669] tabular-nums">
            {Math.round((totalVerified / (totalRegistered || 1)) * 100)}% NIN Match Rate
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE3DE] p-4 space-y-1 shadow-xs">
          <div className="text-xs text-[#5D6E65]">Total Raw Registrations</div>
          <div className="font-heading font-bold text-xl sm:text-2xl text-[#061811] tabular-nums">
            {totalRegistered.toLocaleString()}
          </div>
          <div className="text-[11px] font-medium text-[#5D6E65]">
            Across 36 States + FCT ADPs
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE3DE] p-4 space-y-1 shadow-xs">
          <div className="text-xs text-[#5D6E65]">State Readiness Breakdown</div>
          <div className="font-heading font-bold text-xl sm:text-2xl text-[#061811] tabular-nums flex items-center gap-2">
            <span className="text-[#059669]">{readyStatesCount} Ready</span>
            <span className="text-gray-300">/</span>
            <span className="text-[#B45309]">{remediationStatesCount} Med</span>
          </div>
          <div className="text-[11px] font-medium text-[#6B7280]">
            {mobilisingStatesCount} States Mobilising
          </div>
        </div>
      </div>

      {dossierGenerated && (
        <div className="p-4 bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl text-[#065F46] text-xs space-y-1">
          <div className="font-heading font-bold text-sm">
            ✓ World Bank PBC 1 Independent Verification Package Compiled
          </div>
          <p>
            Protocol conformant to Section B4.2: Verified Numerator ({totalNumerator.toLocaleString()}), Deduplication Discards filtered, 5% sampling audit trail prepared for World Bank IVA review.
          </p>
        </div>
      )}

      {/* 2-Column Split: State Selector List + 10-Point Scorecard Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: State Readiness Table (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#DCE3DE] p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E7ECE8]">
            <div>
              <h2 className="font-heading font-bold text-base sm:text-lg text-[#061811]">
                36 States + FCT Readiness Register
              </h2>
              <p className="text-xs text-[#5D6E65]">
                10-point assessment covering leadership, staffing, identity access, and safeguards.
              </p>
            </div>

            {/* Geopolitical Zone Filter */}
            <select
              value={selectedZone}
              onChange={(e) => setSelectedZone(e.target.value)}
              className="text-xs bg-[#F8FAF8] border border-[#DCE3DE] rounded-lg px-2.5 py-1.5 font-medium text-[#1E2922] cursor-pointer"
            >
              <option value="all">All Geopolitical Zones</option>
              <option value="North-West">North-West Zone</option>
              <option value="North-East">North-East Zone</option>
              <option value="North-Central">North-Central Zone</option>
              <option value="South-West">South-West Zone</option>
              <option value="South-East">South-East Zone</option>
              <option value="South-South">South-South Zone</option>
            </select>
          </div>

          <div className="border border-[#E0E6E1] rounded-xl overflow-hidden overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAF8] border-b border-[#E0E6E1] text-[#55695E]">
                  <th className="py-2.5 px-3 font-bold">State</th>
                  <th className="py-2.5 px-3 font-bold">Zone</th>
                  <th className="py-2.5 px-3 font-bold">Score</th>
                  <th className="py-2.5 px-3 font-bold">Status</th>
                  <th className="py-2.5 px-3 font-bold text-right">Verified Numerator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0E6E1]">
                {filteredStates.map((s) => {
                  const isSelected = selectedState.state === s.state;
                  return (
                    <tr
                      key={s.state}
                      onClick={() => setSelectedState(s)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#0E3123] text-white hover:bg-[#0E3123]'
                          : 'hover:bg-[#F9FAF9] text-[#1E2922]'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-heading font-semibold">
                        {s.state}
                      </td>
                      <td className={`py-2.5 px-3 ${isSelected ? 'text-[#A7F3D0]' : 'text-[#5D6E65]'}`}>
                        {s.zone}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold tabular-nums">
                        {s.overallScore}%
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          s.status === 'ready'
                            ? 'bg-[#ECFDF5] text-[#059669]'
                            : s.status === 'remediation'
                            ? 'bg-[#FFFBEB] text-[#B45309]'
                            : 'bg-[#F3F4F6] text-[#4B5563]'
                        }`}>
                          {s.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                        {s.pbc1Numerator.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: 10-Point Readiness Inspector (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#DCE3DE] p-5 shadow-xs space-y-5">
          <div className="pb-3 border-b border-[#E7ECE8]">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[#059669]">
                State Deep-Dive Assessment
              </span>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded uppercase ${
                selectedState.status === 'ready'
                  ? 'bg-[#ECFDF5] text-[#059669]'
                  : selectedState.status === 'remediation'
                  ? 'bg-[#FFFBEB] text-[#B45309]'
                  : 'bg-[#F3F4F6] text-[#4B5563]'
              }`}>
                {selectedState.status}
              </span>
            </div>
            <h3 className="font-heading font-bold text-xl text-[#061811] mt-1">
              {selectedState.state} ({selectedState.zone})
            </h3>
            <div className="flex items-center gap-4 text-xs text-[#5D6E65] mt-1">
              <span>Readiness Score: <strong className="text-[#061811] font-mono tabular-nums">{selectedState.overallScore}%</strong></span>
              <span>PBC 1 Numerator: <strong className="text-[#061811] font-mono tabular-nums">{selectedState.pbc1Numerator.toLocaleString()}</strong></span>
            </div>
          </div>

          {/* 10-Point Readiness Checklist (Interactive Toggles) */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-[#55695E] uppercase tracking-wider">
              10-Point Institutional Readiness Criteria (Annex B4.1)
            </div>
            <p className="text-[11px] text-[#6B7280]">
              Toggle any criterion to record State ADP field verification updates and recalculate readiness scores.
            </p>

            <div className="space-y-1.5 pt-1">
              {[
                { key: 'leadership' as const, label: '1. Leadership & Governance', desc: 'State ADP Director & Steering Desk formally established' },
                { key: 'staffing' as const, label: '2. Dedicated Staffing', desc: 'Full-time M&E, IT, and enumeration supervisors assigned' },
                { key: 'existingSystems' as const, label: '3. Existing Systems Audited', desc: 'Pre-existing farmer databases reconciled with NADMIS' },
                { key: 'fieldCapacity' as const, label: '4. Field Enumeration Capacity', desc: 'Trained extension agents & community mobilization leads' },
                { key: 'identityAccess' as const, label: '5. NIMC Verification Access', desc: 'Enrolment devices & NIMC API integration operational' },
                { key: 'equipment' as const, label: '6. Hardware & Biometric Kits', desc: 'Ruggedized tablets distributed to ADP cluster offices' },
                { key: 'connectivity' as const, label: '7. Rural Connectivity Network', desc: 'Cellular uplink or satellite synchronization points' },
                { key: 'offlineTools' as const, label: '8. Offline Mobile Sync Tools', desc: 'App works without live cell signal in remote farm areas' },
                { key: 'safeguards' as const, label: '9. Social & Environmental Safeguards', desc: 'Inclusion protocol for women, youth & displaced farmers' },
                { key: 'grievances' as const, label: '10. Grievance Redress Mechanism', desc: 'Community complaint logging & dispute resolution desk' },
              ].map((c) => {
                const passed = selectedState[c.key];
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => handleToggleCriterion(c.key)}
                    className="w-full text-left p-2.5 rounded-xl border transition-all flex items-start justify-between gap-3 bg-[#F9FAF9] hover:bg-[#F0F4F1] border-[#E3E8E4] cursor-pointer"
                  >
                    <div className="space-y-0.5">
                      <div className="font-heading font-semibold text-xs text-[#061811]">
                        {c.label}
                      </div>
                      <div className="text-[11px] text-[#6B7280] leading-tight">
                        {c.desc}
                      </div>
                    </div>

                    <div className="shrink-0 mt-0.5">
                      {passed ? (
                        <span className="w-5 h-5 rounded-full bg-[#059669] text-white flex items-center justify-center text-[12px] font-bold">
                          ✓
                        </span>
                      ) : (
                        <span className="w-5 h-5 rounded-full border border-gray-300 text-gray-400 flex items-center justify-center text-[11px]">
                          ✕
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
