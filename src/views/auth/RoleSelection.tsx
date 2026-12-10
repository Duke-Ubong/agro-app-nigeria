import React from 'react';
import { NonGovParticipantRole, StatutoryAgencyId, UserRole } from '../../types';
import { AGENCY_TO_ROLE_MAP, STATUTORY_AGENCIES } from '../dashboards/agrow/telemetryData';

interface RoleSelectionProps {
  onSelectRole: (role: UserRole) => void;
  onRegisterParticipant?: (role: NonGovParticipantRole) => void;
  onBack: () => void;
}

const NON_GOV_ROLES: NonGovParticipantRole[] = [
  'farmer',
  'cooperative',
  'buyer',
  'supplier',
  'transporter',
];

function isNonGovParticipantRole(role: UserRole): role is NonGovParticipantRole {
  return (NON_GOV_ROLES as string[]).includes(role);
}

const AGENCY_SUBROLE_FEATURES: Record<StatutoryAgencyId, { icon: string; badge: string; tags: string[] }> = {
  nimc: {
    icon: 'fingerprint',
    badge: 'Seat 06',
    tags: ['NIN Verification', 'Deduplication Triage'],
  },
  nitda: {
    icon: 'hub',
    badge: 'Seat 05',
    tags: ['7 Legacy Bridges', '9 Standards Review'],
  },
  ndpc: {
    icon: 'verified_user',
    badge: 'Seat 07',
    tags: ['NDPA s.24 Masking', 'Consent Revocation'],
  },
  nimet: {
    icon: 'cloud',
    badge: 'Seat 08',
    tags: ['Agro-Met Radar', 'USSD *347*88# Alerts'],
  },
  nihsa: {
    icon: 'water',
    badge: 'Seat 10',
    tags: ['8 River Basins', 'Haulage Screening'],
  },
  nasrda: {
    icon: 'satellite_alt',
    badge: 'Seat 11',
    tags: ['Farm Polygons', 'Boundary Locks'],
  },
  arcn: {
    icon: 'biotech',
    badge: 'Seat 12',
    tags: ['Soil & Crop Analytics', 'Pest Alerts'],
  },
  boa: {
    icon: 'account_balance',
    badge: 'Seat 16',
    tags: ['Escrow Roll-Ups', 'Warehouse eWRs'],
  },
};

const ROLE_OPTIONS = [
  {
    id: 'farmer' as UserRole,
    title: 'Farmer',
    subtitle: 'SMALLHOLDER / COMMERCIAL',
    description: 'Manage crops, track localized weather forecasts, and list harvest for direct buyers.',
    icon: 'energy_savings_leaf',
    iconBg: 'bg-[#e7f5e8]',
    iconColor: 'text-[#0a3826]',
    pills: ['Crop Log', 'Market Prices', 'Inputs & Loans'],
  },
  {
    id: 'cooperative' as UserRole,
    title: 'Cooperative Leader',
    subtitle: 'FARMERS UNION / CLUSTER',
    description: 'Aggregate produce from member farmers, manage bulk contracts and warehouse receipts.',
    icon: 'groups',
    iconBg: 'bg-[#ffefe5]',
    iconColor: 'text-[#d84315]',
    pills: ['Member Pooling', 'Bulk Sales', 'Credit Access'],
  },
  {
    id: 'buyer' as UserRole,
    title: 'Buyer / Processor',
    subtitle: 'OFF-TAKER & MERCHANT',
    description: 'Source quality verified produce directly from farms, place orders, and track shipments.',
    icon: 'store',
    iconBg: 'bg-[#fff5d7]',
    iconColor: 'text-[#f9a825]',
    pills: ['Direct Sourcing', 'Escrow Orders', 'Quality Specs'],
  },
  {
    id: 'supplier' as UserRole,
    title: 'Input Supplier',
    subtitle: 'SEEDS, FERTILIZER & TOOLS',
    description: 'Sell certified seeds, agro-chemicals, and machinery to farmers and cooperatives.',
    icon: 'water_drop',
    iconBg: 'bg-[#e8f0fe]',
    iconColor: 'text-[#1565c0]',
    pills: ['Input Store', 'Order Dispatch', 'Inventory'],
  },
  {
    id: 'transporter' as UserRole,
    title: 'Logistics / Transporter',
    subtitle: 'HAULAGE & DELIVERY',
    description: 'Provide fleet haulage, accept farm-to-market dispatch requests, and track routes.',
    icon: 'local_shipping',
    iconBg: 'bg-[#f3f4f6]',
    iconColor: 'text-[#374151]',
    pills: ['Waybill Tracking', 'Fleet Loads', 'Fast Transit'],
  },
  {
    id: 'fmafs_secretariat' as UserRole,
    title: 'FMAFS / NPCO Secretariat',
    subtitle: 'JTWC EXECUTIVE & WORLD BANK LIAISON',
    description: 'Lead national digital agriculture coordination, 22-seat committee governance, 6 task teams, and World Bank milestone reporting.',
    icon: 'account_balance',
    iconBg: 'bg-[#e7f5e8]',
    iconColor: 'text-[#063d28]',
    pills: ['22-Seat JTWC', '6 Task Teams', 'World Bank PBC'],
  },
  {
    id: 'statutory_regulator' as UserRole,
    title: 'Statutory Regulator Agencies',
    subtitle: '8 INDEPENDENT AGENCY SUB-ROLES',
    description: 'Choose your specific statutory agency (NIMC, NITDA, NDPC, NiMet, NIHSA, NASRDA, ARCN, or BOA) to access its dedicated dashboard.',
    icon: 'policy',
    iconBg: 'bg-[#e0f2fe]',
    iconColor: 'text-[#0369a1]',
    pills: ['NIMC / NITDA / NDPC', 'NiMet / NIHSA / NASRDA', 'ARCN / BOA'],
  },
  {
    id: 'state_adp' as UserRole,
    title: 'State ADP & NGF Delivery',
    subtitle: '36 STATES + FCT FIELD REGISTRIES',
    description: 'State readiness scorecards, enumerator supervision, offline batch sync, grievance redress, and PBC 1 verified farmer numerators.',
    icon: 'domain',
    iconBg: 'bg-[#fef3c7]',
    iconColor: 'text-[#b45309]',
    pills: ['10-Point Readiness', 'PBC 1 Numerator', 'Zonal Delegates'],
  },
];

export const RoleSelection: React.FC<RoleSelectionProps> = ({
  onSelectRole,
  onRegisterParticipant,
  onBack,
}) => {
  const [selectedRole, setSelectedRole] = React.useState<UserRole>('farmer');
  const [step, setStep] = React.useState<'roles' | 'agency_subroles'>('roles');
  const [selectedAgencyId, setSelectedAgencyId] = React.useState<StatutoryAgencyId>('nimc');

  const selectedData = ROLE_OPTIONS.find((r) => r.id === selectedRole) || ROLE_OPTIONS[0];
  const selectedAgencyMeta = STATUTORY_AGENCIES[selectedAgencyId];
  const selectedAgencySubRole = AGENCY_TO_ROLE_MAP[selectedAgencyId];

  const handlePrimaryRoleClick = (roleId: UserRole) => {
    setSelectedRole(roleId);
    if (roleId === 'statutory_regulator') {
      setStep('agency_subroles');
    }
  };

  return (
    <div className="min-h-screen bg-[#ebf0ed] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-xl w-full max-w-[740px] flex flex-col h-[90vh] md:h-[85vh]">
        {/* Header */}
        <div className="flex flex-col pt-6 px-8 pb-4 shrink-0">
          <div className="flex justify-between items-center mb-6">
            <button
              type="button"
              onClick={() => {
                if (step === 'agency_subroles') {
                  setStep('roles');
                } else {
                  onBack();
                }
              }}
              className="flex items-center gap-1 text-[#1a1c1c] font-bold text-sm hover:text-[#0a3826] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              <span>{step === 'agency_subroles' ? 'All Roles' : 'Back'}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <div className="w-5 h-6 bg-[#063d28] rounded-bl-full rounded-br-full rounded-tr-full flex items-center justify-center relative overflow-hidden">
                <span className="material-symbols-outlined text-[#f2a611] text-[12px] absolute">emoji_nature</span>
              </div>
              <span className="font-heading font-black text-lg text-[#012d1d] tracking-tight flex items-baseline">
                Agro<span className="text-[#f2a611]">App</span>
                <span className="text-[#063d28] w-1 h-1 rounded-full bg-[#063d28] ml-0.5"></span>
              </span>
            </div>

            <div className="bg-[#e7f5e8] text-[#0a3826] font-bold text-[10px] tracking-widest px-3 py-1 rounded-full uppercase">
              {step === 'agency_subroles' ? 'Agency Sub-Role' : 'AGROW Access'}
            </div>
          </div>

          <h1 className="font-heading font-black text-3xl text-[#1a1c1c] mb-2">
            {step === 'agency_subroles' ? 'Select Statutory Agency Sub-Role' : 'Select Your Role'}
          </h1>
          <p className="text-sm text-[#414844]">
            {step === 'agency_subroles'
              ? 'Each statutory body operates independently with exclusive access to its dedicated agency workspace and telemetry stream.'
              : 'Choose your profile type to customize your tools, marketplace access, and dashboard.'}
          </p>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-8 pb-4 custom-scrollbar">
          {step === 'roles' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4">
              {ROLE_OPTIONS.map((role) => {
                const isSelected = selectedRole === role.id;
                const isRegulatorParent = role.id === 'statutory_regulator';
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => handlePrimaryRoleClick(role.id)}
                    className={`relative p-4 rounded-2xl border text-left flex flex-col transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#0a3826] ring-1 ring-[#0a3826] bg-[#fdfdfd]'
                        : 'border-[#e2e8e4] hover:border-[#b3c2b8] hover:bg-[#fcfcfc]'
                    }`}
                  >
                    {/* Top row: Icon, text, action/radio */}
                    <div className="flex items-start justify-between w-full mb-3">
                      <div className="flex gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${role.iconBg} ${role.iconColor}`}>
                          <span className="material-symbols-outlined text-[20px]">{role.icon}</span>
                        </div>
                        <div className="flex flex-col justify-center">
                          <h3 className="font-heading font-bold text-[#1a1c1c] text-sm leading-tight">{role.title}</h3>
                          <p className="text-[10px] text-[#717973] font-bold tracking-wider uppercase mt-0.5">{role.subtitle}</p>
                        </div>
                      </div>

                      <div className="shrink-0 ml-2 mt-1">
                        {isRegulatorParent ? (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#0369a1] bg-[#e0f2fe] px-2 py-0.5 rounded-full">
                            <span>8 Roles</span>
                            <span className="material-symbols-outlined text-[13px]">chevron_right</span>
                          </span>
                        ) : isSelected ? (
                          <div className="w-5 h-5 rounded-full bg-[#0a3826] text-white flex items-center justify-center">
                            <span className="material-symbols-outlined text-[14px] font-bold">check</span>
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full border-2 border-[#c1c8c2]"></div>
                        )}
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-[12px] text-[#414844] leading-relaxed mb-4 flex-1">
                      {role.description}
                    </p>

                    {/* Tags */}
                    {role.pills.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-auto">
                        {role.pills.map((pill, idx) => (
                          <div
                            key={idx}
                            className={`text-[10px] font-bold px-2.5 py-1 rounded-md ${
                              isSelected ? 'bg-[#0a3826] text-white' : 'bg-[#f3f4f6] text-[#414844]'
                            }`}
                          >
                            {pill}
                          </div>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pb-4">
              {(Object.keys(STATUTORY_AGENCIES) as StatutoryAgencyId[]).map((agencyKey) => {
                const meta = STATUTORY_AGENCIES[agencyKey];
                const feat = AGENCY_SUBROLE_FEATURES[agencyKey];
                const isSelected = selectedAgencyId === agencyKey;
                return (
                  <button
                    key={agencyKey}
                    type="button"
                    onClick={() => setSelectedAgencyId(agencyKey)}
                    className={`relative p-4 rounded-2xl border text-left flex flex-col transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#0a3826] ring-1 ring-[#0a3826] bg-[#fdfdfd]'
                        : 'border-[#e2e8e4] hover:border-[#b3c2b8] hover:bg-[#fcfcfc]'
                    }`}
                  >
                    <div className="flex items-start justify-between w-full mb-2.5">
                      <div className="flex gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.accentBg} ${meta.accentText} border ${meta.accentBorder}`}>
                          <span className="material-symbols-outlined text-[20px]">{feat.icon}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-heading font-bold text-[#1a1c1c] text-sm leading-tight">
                              {meta.acronym}
                            </h3>
                            <span className="text-[10px] font-mono font-bold text-[#5D6E65] bg-[#f3f4f6] px-1.5 py-0.5 rounded">
                              {feat.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#414844] font-semibold truncate mt-0.5">
                            {meta.name}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 ml-2 mt-1">
                        {isSelected ? (
                          <div className="w-5 h-5 rounded-full bg-[#0a3826] text-white flex items-center justify-center">
                            <span className="material-symbols-outlined text-[14px] font-bold">check</span>
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full border-2 border-[#c1c8c2]"></div>
                        )}
                      </div>
                    </div>

                    <p className="text-[12px] text-[#414844] leading-relaxed mb-3 flex-1">
                      {meta.mandateUnderAgrow}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 mt-auto pt-2 border-t border-[#eef2ef]">
                      <div className="flex flex-wrap gap-1.5">
                        {feat.tags.map((tag) => (
                          <span
                            key={tag}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              isSelected ? 'bg-[#0a3826] text-white' : 'bg-[#f3f4f6] text-[#414844]'
                            }`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectRole(AGENCY_TO_ROLE_MAP[agencyKey]);
                        }}
                        className="text-[11px] font-heading font-bold text-[#059669] hover:underline"
                      >
                        Enter Desk →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 shrink-0 border-t border-[#e2e8e4] rounded-b-3xl bg-white flex justify-between items-center gap-3">
          {step === 'agency_subroles' ? (
            <>
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${selectedAgencyMeta.accentBg} ${selectedAgencyMeta.accentText} border ${selectedAgencyMeta.accentBorder}`}>
                  <span className="material-symbols-outlined text-[20px]">
                    {AGENCY_SUBROLE_FEATURES[selectedAgencyId].icon}
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] text-[#717973] font-bold tracking-widest uppercase">
                    Agency Sub-Role • Seat {String(selectedAgencyMeta.jtwcSeat).padStart(2, '0')}
                  </div>
                  <div className="font-bold text-[#1a1c1c] text-sm truncate">
                    {selectedAgencyMeta.acronym} — {selectedAgencyMeta.name}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectRole(selectedAgencySubRole)}
                className="h-12 px-6 bg-[#0a3826] text-white font-heading font-bold text-sm rounded-xl flex items-center justify-center gap-2 hover:bg-[#1b4332] active:scale-95 transition-all shadow-md shrink-0 cursor-pointer"
              >
                <span>Enter {selectedAgencyMeta.acronym} Desk</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </>
          ) : (
            <div className="w-full flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${selectedData.iconBg} ${selectedData.iconColor}`}>
                  <span className="material-symbols-outlined text-[20px]">{selectedData.icon}</span>
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] text-[#717973] font-bold tracking-widest uppercase">
                    {isNonGovParticipantRole(selectedRole) ? 'Participant Role • Compulsory NIN' : 'Institutional / Gov Seat •'}
                  </div>
                  <div className="font-bold text-[#1a1c1c] text-sm truncate">{selectedData.title}</div>
                </div>
              </div>

              {isNonGovParticipantRole(selectedRole) && onRegisterParticipant ? (
                <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectRole(selectedRole)}
                    className="h-11 px-4 border border-[#c1c8c2] bg-white text-[#1a1c1c] font-heading font-bold text-xs rounded-xl hover:bg-[#f4f7f5] transition-all cursor-pointer"
                  >
                    Instant Demo Sign-In
                  </button>
                  <button
                    type="button"
                    onClick={() => onRegisterParticipant(selectedRole)}
                    className="h-12 px-5 bg-[#0a3826] text-white font-heading font-bold text-sm rounded-xl flex items-center justify-center gap-2 hover:bg-[#1b4332] active:scale-95 transition-all shadow-md cursor-pointer"
                  >
                    <span>Register New Account</span>
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (selectedRole === 'statutory_regulator') {
                      setStep('agency_subroles');
                    } else {
                      onSelectRole(selectedRole);
                    }
                  }}
                  className="h-12 px-6 bg-[#0a3826] text-white font-heading font-bold text-sm rounded-xl flex items-center justify-center gap-2 hover:bg-[#1b4332] active:scale-95 transition-all shadow-md cursor-pointer"
                >
                  <span>
                    {selectedRole === 'statutory_regulator'
                      ? 'Choose Agency Sub-Role'
                      : `Enter as ${selectedData.title.split(' ')[0]}`}
                  </span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
