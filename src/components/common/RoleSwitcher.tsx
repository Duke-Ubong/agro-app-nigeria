import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';

export const ROLE_LABELS: Record<UserRole, { title: string; subtitle: string; icon: string }> = {
  farmer: { title: 'Farmer', subtitle: 'Producers & Smallholders', icon: 'grass' },
  cooperative: { title: 'Cooperative', subtitle: 'Cluster & Group Lead', icon: 'groups' },
  buyer: { title: 'Buyer / Processor', subtitle: 'Enterprise & Off-taker', icon: 'storefront' },
  supplier: { title: 'Input Supplier', subtitle: 'Seeds, Fertilizer & Tools', icon: 'water_drop' },
  transporter: { title: 'Transporter', subtitle: 'Haulage & Fleet Logistics', icon: 'local_shipping' },
  fmafs_secretariat: { title: 'FMAFS / NPCO Secretariat', subtitle: 'JTWC Executive Command', icon: 'account_balance' },
  state_adp: { title: 'State ADP & NGF', subtitle: '36 States + FCT Delivery', icon: 'domain' },
  regulator_nimc: { title: 'NIMC Sub-Role', subtitle: 'NIN Identity & Deduplication (Seat 06)', icon: 'fingerprint' },
  regulator_nitda: { title: 'NITDA Sub-Role', subtitle: 'APIs & 9 Standards Review (Seat 05)', icon: 'hub' },
  regulator_ndpc: { title: 'NDPC Sub-Role', subtitle: 'NDPA s.24 Privacy & Consent (Seat 07)', icon: 'verified_user' },
  regulator_nimet: { title: 'NiMet Sub-Role', subtitle: 'Weather Telemetry & Alerts (Seat 08)', icon: 'cloud' },
  regulator_nihsa: { title: 'NIHSA Sub-Role', subtitle: 'Basin Hydrology & Floods (Seat 10)', icon: 'water' },
  regulator_nasrda: { title: 'NASRDA Sub-Role', subtitle: 'Satellite Farm Polygons (Seat 11)', icon: 'satellite_alt' },
  regulator_arcn: { title: 'ARCN / IITA Sub-Role', subtitle: 'Soil, Seeds & Pest Desk (Seat 12)', icon: 'biotech' },
  regulator_boa: { title: 'BOA / NADF Sub-Role', subtitle: 'Escrow, eWRs & Credit (Seat 16)', icon: 'account_balance' },
  statutory_regulator: { title: 'Statutory Regulator', subtitle: 'Agency Sub-Role Portal', icon: 'policy' },
  institutional_admin: { title: 'Institutional Admin', subtitle: 'Federal Programme & State ADP', icon: 'domain' },
  gov_admin: { title: 'Gov Regulator Admin', subtitle: 'Federal Ministry Directorate', icon: 'policy' },
  super_admin: { title: 'Super Admin', subtitle: 'System & Developer Portal', icon: 'admin_panel_settings' },
};

const GENERAL_ROLES: UserRole[] = [
  'farmer',
  'cooperative',
  'buyer',
  'supplier',
  'transporter',
  'fmafs_secretariat',
  'state_adp',
];

const AGENCY_SUBROLES: UserRole[] = [
  'regulator_nimc',
  'regulator_nitda',
  'regulator_ndpc',
  'regulator_nimet',
  'regulator_nihsa',
  'regulator_nasrda',
  'regulator_arcn',
  'regulator_boa',
];

export const RoleSwitcher: React.FC = () => {
  const { role, setRole } = useAuth();
  const { setActiveView } = useApp();
  const [isOpen, setIsOpen] = React.useState(false);

  const renderRoleButton = (r: UserRole) => {
    const info = ROLE_LABELS[r];
    const isSelected = role === r;
    return (
      <button
        key={r}
        type="button"
        onClick={() => {
          setRole(r);
          setActiveView('dashboard');
          setIsOpen(false);
        }}
        className={`w-full text-left p-2 rounded-lg flex items-center gap-3 transition-colors cursor-pointer ${
          isSelected ? 'bg-[#012d1d] text-white' : 'hover:bg-[#f3f3f3] text-[#1a1c1c]'
        }`}
      >
        <div
          className={`p-2 rounded-lg ${
            isSelected ? 'bg-[#1b4332] text-[#c1ecd4]' : 'bg-[#e8e8e8] text-[#012d1d]'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">{info.icon}</span>
        </div>
        <div className="min-w-0">
          <div className="font-semibold text-xs leading-snug truncate">{info.title}</div>
          <div className={`text-[10px] truncate ${isSelected ? 'text-[#86af99]' : 'text-[#414844]'}`}>
            {info.subtitle}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 bg-[#1b4332] text-[#86af99] hover:text-white rounded-full text-xs font-semibold border border-[#274e3d] transition-all shadow-sm active:scale-95 cursor-pointer"
        title="Switch user role or independent agency sub-role"
      >
        <span className="material-symbols-outlined text-[16px] text-[#c1ecd4]">account_tree</span>
        <span>
          Role: <strong className="text-white">{ROLE_LABELS[role]?.title || role}</strong>
        </span>
        <span className="material-symbols-outlined text-[14px]">expand_more</span>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-[#c1c8c2] z-50 p-2 space-y-1 max-h-[80vh] overflow-y-auto">
            <div className="px-3 py-2 border-b border-[#e2e2e2] flex justify-between items-center">
              <span className="text-xs font-bold text-[#012d1d] uppercase tracking-wider">
                Ecosystem &amp; Governance Roles
              </span>
              <span className="text-[10px] bg-[#f3f3f3] text-[#414844] px-2 py-0.5 rounded font-semibold">
                {GENERAL_ROLES.length + AGENCY_SUBROLES.length} Access Profiles
              </span>
            </div>

            {GENERAL_ROLES.map(renderRoleButton)}

            <div className="px-3 pt-2.5 pb-1 border-t border-[#e2e2e2] flex justify-between items-center">
              <span className="text-[10px] font-bold text-[#0369a1] uppercase tracking-wider">
                Statutory Agency Sub-Roles (Independent)
              </span>
              <span className="text-[10px] text-[#5D6E65] font-mono">8 Agencies</span>
            </div>

            {AGENCY_SUBROLES.map(renderRoleButton)}
          </div>
        </>
      )}
    </div>
  );
};
