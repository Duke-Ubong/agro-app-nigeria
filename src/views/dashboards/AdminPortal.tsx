import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';
import { AgroChainObservatory } from './AgroChainObservatory';
import { FarmerRegistryTab } from './FarmerRegistryTab';
import { SubsidyVouchersTab } from './SubsidyVouchersTab';
import { StatutoryRegulatorsTab } from './agrow/StatutoryRegulatorsTab';
import { JTWCSecretariatTab } from './agrow/JTWCSecretariatTab';
import { StateReadinessPBCTab } from './agrow/StateReadinessPBCTab';
import { MarketSurveillancePanel } from '../../components/marketplace/MarketSurveillancePanel';

type AdminTab =
  | 'regulators'
  | 'secretariat'
  | 'state_readiness'
  | 'market_surveillance'
  | 'overview'
  | 'registry'
  | 'subsidies'
  | 'users'
  | 'broadcasts'
  | 'audit';

export const AdminPortal: React.FC = () => {
  const { role } = useAuth();
  const {
    usersList,
    updateUserStatus,
    deleteUser,
    auditLogs,
    broadcasts,
    addBroadcast,
    registryFarmers,
    farmerVouchers,
    resetDemoData,
  } = useApp();

  const isSuperAdmin = role === 'super_admin';
  const isGovAdmin = role === 'gov_admin';
  const isSecretariat = role === 'fmafs_secretariat';
  const isRegulator = role === 'statutory_regulator';
  const isStateAdp = role === 'state_adp';

  // Smart initial tab based on role
  const getInitialTab = (): AdminTab => {
    if (isSecretariat) return 'secretariat';
    if (isStateAdp) return 'state_readiness';
    if (isRegulator || isGovAdmin) return 'regulators';
    return 'regulators';
  };

  const [activeTab, setActiveTab] = useState<AdminTab>(getInitialTab());
  const [focusedFarmerId, setFocusedFarmerId] = useState<string | null>(null);
  const [demoResetDone, setDemoResetDone] = useState(false);
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');
  const [newBroadcast, setNewBroadcast] = useState({
    title: '',
    body: '',
    targetRole: 'all' as 'all' | UserRole,
    targetState: 'All States',
    priority: 'urgent' as 'info' | 'urgent' | 'critical',
  });

  const filteredUsers = usersList.filter((u) => {
    if (selectedRoleFilter === 'all') return true;
    if (selectedRoleFilter === 'statutory_regulator') {
      return u.role === 'statutory_regulator' || u.role.startsWith('regulator_');
    }
    return u.role === selectedRoleFilter;
  });

  const handleCreateBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBroadcast.title || !newBroadcast.body) return;
    addBroadcast({
      ...newBroadcast,
      senderName: isSecretariat
        ? 'JTWC National Secretariat (FMAFS / NPCO)'
        : isRegulator
        ? 'Joint Statutory Regulators Panel'
        : isStateAdp
        ? 'State Agricultural Development Programme'
        : 'FMAFS Directorate',
    });
    setNewBroadcast({
      title: '',
      body: '',
      targetRole: 'all',
      targetState: 'All States',
      priority: 'urgent',
    });
  };

  const roleBadgeTitle = isSecretariat
    ? 'FMAFS / NPCO Secretariat'
    : isRegulator
    ? 'Statutory Regulators Panel'
    : isStateAdp
    ? 'State ADP & NGF Coordinator'
    : isSuperAdmin
    ? 'System Administrator'
    : isGovAdmin
    ? 'Federal Directorate'
    : 'Institutional Desk';

  return (
    <div className="space-y-6">
      {/* Top AGROW Component 2.2 National Command Header */}
      <div className="relative bg-[#061811] text-white p-5 sm:p-6 rounded-2xl border border-white/10 shadow-sm flex flex-col gap-4">
        <div className="min-w-0 sm:pr-48 space-y-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span className="inline-flex items-center bg-[#10B981] text-[#041710] font-heading font-bold text-[10px] tracking-wider px-2.5 py-0.5 rounded uppercase whitespace-nowrap shrink-0">
              {roleBadgeTitle}
            </span>
            <span className="text-xs font-medium text-[#9BB2A5] leading-snug">
              Federal Ministry of Agriculture &amp; Food Security • AGROW Component 2.2
            </span>
          </div>
          <h1 className="font-heading font-bold text-xl sm:text-2xl lg:text-[28px] leading-tight tracking-tight text-white">
            National Digital Agriculture Command Center
          </h1>
          <p className="text-xs sm:text-sm text-[#C8D3CC] max-w-3xl leading-relaxed">
            Operating under FMAFS stewardship and World Bank oversight. Coordinating 22-seat JTWC governance, 8 statutory regulatory bodies, and subnational delivery across 36 States + FCT.
          </p>
        </div>

        <div className="w-full pt-3.5 border-t border-white/10 flex flex-col gap-2.5">
          {/* Institutional Navigation Tab Bar */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[#0A241A] p-1.5 rounded-xl text-xs font-heading font-bold text-[#9BB2A5] w-full border border-white/10">
            <button
              onClick={() => setActiveTab('regulators')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'regulators'
                  ? 'bg-[#10B981] text-[#041710] shadow-sm'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Statutory Regulators (8)</span>
            </button>

            <button
              onClick={() => setActiveTab('secretariat')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'secretariat'
                  ? 'bg-[#10B981] text-[#041710] shadow-sm'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              <span>JTWC Secretariat</span>
            </button>

            <button
              onClick={() => setActiveTab('state_readiness')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'state_readiness'
                  ? 'bg-[#10B981] text-[#041710] shadow-sm'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              <span>State Readiness &amp; PBC 1</span>
            </button>

            <button
              onClick={() => setActiveTab('market_surveillance')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'market_surveillance'
                  ? 'bg-[#10B981] text-[#041710] shadow-sm'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              <span>NBS Market Watch</span>
            </button>

            <button
              onClick={() => setActiveTab('overview')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-[#10B981] text-[#041710] shadow-sm'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              <span>Observatory</span>
            </button>

            <button
              onClick={() => setActiveTab('registry')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer tabular-nums ${
                activeTab === 'registry'
                  ? 'bg-[#10B981] text-[#041710] shadow-sm'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              <span>Farmer Registry ({registryFarmers.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('subsidies')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer tabular-nums ${
                activeTab === 'subsidies'
                  ? 'bg-[#10B981] text-[#041710] shadow-sm'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              <span>Subsidies ({farmerVouchers.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('users')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer tabular-nums ${
                activeTab === 'users'
                  ? 'bg-[#10B981] text-[#041710] shadow-sm'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              <span>Participants ({usersList.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('broadcasts')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'broadcasts'
                  ? 'bg-[#10B981] text-[#041710] shadow-sm'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              <span>Directives</span>
            </button>

            <button
              onClick={() => setActiveTab('audit')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'audit'
                  ? 'bg-[#10B981] text-[#041710] shadow-sm'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              <span>Audit Logs</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              resetDemoData();
              setDemoResetDone(true);
              setTimeout(() => setDemoResetDone(false), 2000);
            }}
            className="sm:absolute sm:top-5 sm:right-6 min-h-[36px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[#E5ECE8] text-[11px] font-semibold border border-white/20 transition-colors cursor-pointer self-start whitespace-nowrap"
          >
            {demoResetDone ? 'Baseline State Restored ✓' : 'Restore Baseline State'}
          </button>
        </div>
      </div>

      {/* TAB 1: Statutory Regulators Matrix (with exclusive sub-workspaces and live streaming) */}
      {activeTab === 'regulators' && <StatutoryRegulatorsTab />}

      {/* TAB 2: JTWC Executive Secretariat & 6 Task Teams */}
      {activeTab === 'secretariat' && <JTWCSecretariatTab />}

      {/* TAB 3: 36 States + FCT Readiness & PBC 1 Verification Pipeline */}
      {activeTab === 'state_readiness' && <StateReadinessPBCTab />}

      {/* TAB 3B: NBS Market Surveillance & Price Integrity */}
      {activeTab === 'market_surveillance' && (
        <div className="bg-white rounded-2xl border border-[#DCE3DE] p-5 sm:p-6 shadow-xs">
          <MarketSurveillancePanel
            agencyLabel="FMAFS / JTWC National Market Oversight"
            inspectorName={roleBadgeTitle}
          />
        </div>
      )}

      {/* TAB 4: Agro-Chain Macro Intelligence Observatory */}
      {activeTab === 'overview' && <AgroChainObservatory />}

      {/* TAB 5: National Farmer & Farm Registry */}
      {activeTab === 'registry' && (
        <FarmerRegistryTab
          focusedFarmerId={focusedFarmerId}
          onClearFocusedFarmer={() => setFocusedFarmerId(null)}
        />
      )}

      {/* TAB 6: Registry-Gated Subsidy & Input Vouchers */}
      {activeTab === 'subsidies' && (
        <SubsidyVouchersTab
          onInspectFarmer={(farmerId) => {
            setFocusedFarmerId(farmerId);
            setActiveTab('registry');
          }}
        />
      )}

      {/* TAB 7: User Role Management */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-[#DCE3DE] p-5 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-[#E7ECE8]">
            <div>
              <h3 className="font-heading font-bold text-base text-[#061811]">
                Participants &amp; Institutional Governance Accounts
              </h3>
              <p className="text-xs text-[#5D6E65]">
                Manage access roles across smallholders, cooperatives, commercial buyers, transporters, and federal regulators.
              </p>
            </div>

            <select
              value={selectedRoleFilter}
              onChange={(e) => setSelectedRoleFilter(e.target.value)}
              className="h-9 px-3 rounded-lg border border-[#DCE3DE] bg-white text-xs font-semibold text-[#1E2922] cursor-pointer"
            >
              <option value="all">All Roles ({usersList.length})</option>
              <option value="farmer">Farmers</option>
              <option value="cooperative">Cooperatives</option>
              <option value="buyer">Buyers / Processors</option>
              <option value="supplier">Input Suppliers</option>
              <option value="transporter">Transporters</option>
              <option value="fmafs_secretariat">FMAFS / NPCO Secretariat</option>
              <option value="statutory_regulator">Statutory Agency Officers (8)</option>
              <option value="state_adp">State ADP &amp; NGF</option>
            </select>
          </div>

          <div className="border border-[#E0E6E1] rounded-xl overflow-hidden overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#F8FAF8] text-[#55695E] font-bold border-b border-[#E0E6E1]">
                  <th className="p-3">User / Organization</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">State</th>
                  <th className="p-3">Verification</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0E6E1]">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F9FAF9] transition-colors">
                    <td className="p-3 font-semibold text-[#061811]">
                      <div>{u.name}</div>
                      <div className="text-[10px] text-[#5D6E65] font-normal">{u.email} • {u.phone}</div>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-[#F0F4F1] text-[#061811] font-semibold uppercase text-[10px] border border-[#DCE3DE]">
                        {u.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="p-3 text-[#44544C]">{u.state}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        u.verificationStatus === 'verified'
                          ? 'bg-[#ECFDF5] text-[#059669]'
                          : 'bg-[#FFFBEB] text-[#B45309]'
                      }`}>
                        {u.verificationStatus}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateUserStatus(u.id, {
                              verificationStatus:
                                u.verificationStatus === 'verified' ? 'pending' : 'verified',
                            })
                          }
                          className="px-2.5 py-1 text-[11px] font-semibold rounded bg-[#F4F7F5] hover:bg-[#E7ECE8] text-[#061811] border border-[#DCE3DE] transition-colors cursor-pointer"
                        >
                          {u.verificationStatus === 'verified' ? 'Revoke' : 'Verify'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteUser(u.id)}
                          className="px-2 py-1 text-[11px] font-semibold rounded text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 8: Inter-Agency Directives & Broadcasts */}
      {activeTab === 'broadcasts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#DCE3DE] p-5 shadow-xs space-y-4">
            <div>
              <h3 className="font-heading font-bold text-base text-[#061811]">
                Issue Inter-Agency Regulatory Directive
              </h3>
              <p className="text-xs text-[#5D6E65]">
                Push high-priority national bulletins to farmers (USSD), cooperatives, or transporters.
              </p>
            </div>

            <form onSubmit={handleCreateBroadcast} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#44544C] mb-1">Directive Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. NiMet Seasonal Rainfall Prediction Bulletin"
                  value={newBroadcast.title}
                  onChange={(e) => setNewBroadcast({ ...newBroadcast, title: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#DCE3DE] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#059669]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#44544C] mb-1">Target Stakeholder Group</label>
                <select
                  value={newBroadcast.targetRole}
                  onChange={(e) => setNewBroadcast({ ...newBroadcast, targetRole: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs border border-[#DCE3DE] rounded-lg bg-white"
                >
                  <option value="all">All Stakeholders</option>
                  <option value="farmer">Smallholder Farmers</option>
                  <option value="cooperative">Cooperative Leaders</option>
                  <option value="buyer">Commercial Buyers</option>
                  <option value="transporter">Haulage &amp; Logistics</option>
                  <option value="supplier">Input Suppliers</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#44544C] mb-1">Geographic Coverage</label>
                <input
                  type="text"
                  value={newBroadcast.targetState}
                  onChange={(e) => setNewBroadcast({ ...newBroadcast, targetState: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#DCE3DE] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#44544C] mb-1">Directive Body</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Official advisory instructions, compliance deadlines, or emergency notices..."
                  value={newBroadcast.body}
                  onChange={(e) => setNewBroadcast({ ...newBroadcast, body: e.target.value })}
                  className="w-full p-2.5 text-xs border border-[#DCE3DE] rounded-lg"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#059669] hover:bg-[#047857] text-white text-xs font-heading font-bold rounded-xl transition-colors cursor-pointer"
              >
                Dispatch Regulatory Directive
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#DCE3DE] p-5 shadow-xs space-y-4">
            <div>
              <h3 className="font-heading font-bold text-base text-[#061811]">
                Active Directives Log ({broadcasts.length})
              </h3>
              <p className="text-xs text-[#5D6E65]">
                Historical record of regulatory alerts sent via portal, mobile app, and USSD *347*88#.
              </p>
            </div>

            <div className="space-y-3 max-h-[460px] overflow-y-auto custom-scrollbar">
              {broadcasts.map((b) => (
                <div key={b.id} className="p-3.5 rounded-xl border border-[#E0E6E1] bg-[#F8FAF8] space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-heading font-bold text-[#061811]">{b.title}</span>
                    <span className="text-[10px] font-mono text-[#059669] bg-[#ECFDF5] px-2 py-0.5 rounded font-bold">
                      {b.targetRole.toUpperCase()} • {b.targetState}
                    </span>
                  </div>
                  <p className="text-xs text-[#44544C] leading-relaxed">{b.body}</p>
                  <div className="text-[11px] text-[#6B7280] pt-1 border-t border-[#E7ECE8] flex items-center justify-between">
                    <span>Issued By: {b.senderName}</span>
                    <span>{b.createdAt ? new Date(b.createdAt).toLocaleDateString() : 'Active'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 9: NDPR Compliance & Audit Security Logs */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-[#DCE3DE] p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-[#E7ECE8]">
            <div>
              <h3 className="font-heading font-bold text-base text-[#061811]">
                System Governance &amp; NDPA Data Audit Trails
              </h3>
              <p className="text-xs text-[#5D6E65]">
                Tamper-evident logs of administrative actions, identity verification lookups, and token changes.
              </p>
            </div>
            <span className="font-mono text-xs text-[#059669] bg-[#ECFDF5] px-2.5 py-1 rounded border border-[#A7F3D0] font-bold">
              {auditLogs.length} Events Logged
            </span>
          </div>

          <div className="border border-[#E0E6E1] rounded-xl overflow-hidden overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#F8FAF8] text-[#55695E] font-bold border-b border-[#E0E6E1]">
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Actor</th>
                  <th className="p-3">Action Type</th>
                  <th className="p-3">Role &amp; Origin IP</th>
                  <th className="p-3">Audit Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0E6E1]">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F9FAF9] transition-colors">
                    <td className="p-3 font-mono text-[#5D6E65] whitespace-nowrap tabular-nums">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="p-3 font-semibold text-[#061811]">{log.actorName}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-[#F0F4F1] text-[#061811] border border-[#DCE3DE]">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-3 text-[#44544C] font-mono tabular-nums">
                      {log.actorRole.replace(/_/g, ' ')} • {log.ipAddress || '102.89.44.12'}
                    </td>
                    <td className="p-3 text-[#55695E] max-w-xs truncate">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
