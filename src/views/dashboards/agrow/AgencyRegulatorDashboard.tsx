import React from 'react';
import { StatutoryAgencyId } from '../../../types';
import { useApp } from '../../../context/AppContext';
import { STATUTORY_AGENCIES } from './telemetryData';
import { StatutoryRegulatorsTab } from './StatutoryRegulatorsTab';
import { FarmerRegistryTab } from '../FarmerRegistryTab';
import { GoogleFarmLocationMap } from '../../../components/maps/GoogleFarmLocationMap';

interface AgencyRegulatorDashboardProps {
  agencyId: StatutoryAgencyId;
  activeSection?: string;
}

export const AgencyRegulatorDashboard: React.FC<AgencyRegulatorDashboardProps> = ({
  agencyId,
  activeSection = 'dashboard',
}) => {
  const {
    auditLogs,
    revokedConsentTokens,
    registryFarmers,
    telemetryEvents,
    updateSingleFarmVerification,
  } = useApp();
  const meta = STATUTORY_AGENCIES[agencyId];

  // Scoped Farmer NIN / Farm Parcel Registry view strictly for NIMC & NASRDA sub-roles
  if (activeSection === 'agency_registry' && (agencyId === 'nimc' || agencyId === 'nasrda')) {
    const allFarmsWithOwners = registryFarmers.flatMap((f) =>
      f.farms.map((farm) => ({ ...farm, ownerName: f.fullName, ownerCode: f.farmerCode }))
    );

    return (
      <div className="space-y-6">
        <div className="bg-[#061811] text-white p-5 sm:p-6 rounded-2xl border border-white/10 shadow-sm space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-[#10B981] text-[#041710] font-heading font-bold text-[10px] tracking-wider px-2.5 py-0.5 rounded uppercase">
              {meta.acronym} • Seat {String(meta.jtwcSeat).padStart(2, '0')}
            </span>
            <span className="text-xs text-[#9BB2A5]">
              {agencyId === 'nimc'
                ? 'National Farmer Identity & NIN Verification Ledger'
                : 'Geospatial Farm Boundary & Polygon Survey Ledger'}
            </span>
          </div>
          <h1 className="font-heading font-bold text-2xl sm:text-3xl text-white">
            {agencyId === 'nimc'
              ? 'Farmer NIN Verification Registry'
              : 'National Farm Polygon Registry'}
          </h1>
          <p className="text-xs sm:text-sm text-[#C8D3CC] max-w-3xl">
            {agencyId === 'nimc'
              ? 'Audit individual farmer NIN verification statuses, exception flags, and deduplication records across all 36 States + FCT.'
              : 'Inspect live farmer GPS coordinates on Google Maps alongside farm parcel geometries and boundary verification locks.'}
          </p>
        </div>

        {agencyId === 'nasrda' && (
          <GoogleFarmLocationMap
            farms={allFarmsWithOwners}
            telemetryEvents={telemetryEvents}
            onApproveBoundary={(farmerId, farmId) =>
              updateSingleFarmVerification(
                farmerId,
                farmId,
                'Verified',
                'Dr. Halilu Shaba (NASRDA Seat 11)'
              )
            }
          />
        )}

        <FarmerRegistryTab />
      </div>
    );
  }

  // Scoped NDPA Data Access & Consent Revocation Audit Trail strictly for NDPC sub-role
  if (activeSection === 'agency_audit' && agencyId === 'ndpc') {
    const ndpcLogs = auditLogs.filter(
      (log) =>
        log.action.includes('CONSENT') ||
        log.action.includes('VERIFY') ||
        log.actorRole === 'statutory_regulator' ||
        log.actorRole === 'regulator_ndpc' ||
        log.details.toLowerCase().includes('consent') ||
        log.details.toLowerCase().includes('nin')
    );
    const activeAuditRows = ndpcLogs.length > 0 ? ndpcLogs : auditLogs;
    const revokedCount = Object.values(revokedConsentTokens).filter(Boolean).length;

    return (
      <div className="space-y-6">
        <div className="bg-[#061811] text-white p-5 sm:p-6 rounded-2xl border border-white/10 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#10B981] text-[#041710] font-heading font-bold text-[10px] tracking-wider px-2.5 py-0.5 rounded uppercase">
                NDPC • Seat 07
              </span>
              <span className="text-xs text-[#9BB2A5]">NDPA Section 24 Regulatory Audit Trail</span>
            </div>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl text-white">
              Data Protection &amp; Access Audit Log
            </h1>
            <p className="text-xs sm:text-sm text-[#C8D3CC] max-w-3xl">
              Tamper-evident log of consent token revocations, PII verification lookups, and third-party access enforcement.
            </p>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-[#0E3123] border border-[#10B981]/40 text-xs font-mono text-[#10B981] shrink-0 tabular-nums">
            {revokedCount} Active Token Revocations
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE3DE] p-5 shadow-xs space-y-4">
          <div className="border border-[#E0E6E1] rounded-xl overflow-hidden overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#F8FAF8] text-[#55695E] font-bold border-b border-[#E0E6E1]">
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Actor / Officer</th>
                  <th className="p-3">Compliance Action</th>
                  <th className="p-3">Origin IP</th>
                  <th className="p-3">NDPA Audit Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0E6E1]">
                {activeAuditRows.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F9FAF9]">
                    <td className="p-3 font-mono text-[#5D6E65] whitespace-nowrap tabular-nums">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="p-3 font-semibold text-[#061811]">{log.actorName}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-[#F5F3FF] text-[#5B21B6] border border-[#DDD6FE]">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-[#44544C] tabular-nums">
                      {log.ipAddress || '102.89.44.12'}
                    </td>
                    <td className="p-3 text-[#44544C]">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return <StatutoryRegulatorsTab lockedAgencyId={agencyId} activeSection={activeSection} />;
};
