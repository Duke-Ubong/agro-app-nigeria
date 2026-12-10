import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../common/RoleSwitcher';
import { UserRole } from '../../types';
import { getAgencyFromRole } from '../../views/dashboards/agrow/telemetryData';

interface SidebarNavProps {
  onCloseMobile?: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const SidebarNav: React.FC<SidebarNavProps> = ({ onCloseMobile }) => {
  const {
    activeView,
    setActiveView,
    orders,
    listings,
    telemetryEvents,
    registryFarmers,
    farmerDeliveryPasses,
    loans,
    revokedConsentTokens,
  } = useApp();
  const { user, role } = useAuth();

  const [isHovered, setIsHovered] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const isSuperAdmin = role === 'super_admin';
  const isGovAdmin = role === 'gov_admin';
  const isInstAdmin = role === 'institutional_admin';
  const isSecretariat = role === 'fmafs_secretariat';
  const isStateAdp = role === 'state_adp';
  const isAgencySubRole = role.startsWith('regulator_') || role === 'statutory_regulator';
  const isAdmin =
    isSuperAdmin ||
    isGovAdmin ||
    isInstAdmin ||
    isSecretariat ||
    isStateAdp;

  const roleInfo = ROLE_LABELS[role] || {
    title: 'Executive',
    subtitle: 'National Command',
    icon: 'policy',
  };

  const myOrdersCount = orders.filter(
    (o) => o.buyerId === user.id || o.sellerId === user.id || o.transporterId === user.id
  ).length;

  const myListingsCount = listings.filter((l) => l.sellerId === user.id).length;
  const activeAgencyId = getAgencyFromRole(role);
  const agencyEventCount = activeAgencyId
    ? telemetryEvents.filter((e) => e.targetAgency === activeAgencyId).length
    : 0;
  const totalParcelsCount = registryFarmers.reduce((sum, f) => sum + f.farms.length, 0);
  const revokedCount = Object.values(revokedConsentTokens).filter(Boolean).length;

  const getNavItemsForRole = (currentRole: UserRole) => {
    switch (currentRole) {
      case 'farmer':
        return [
          { id: 'dashboard', label: 'Farmer Overview', icon: 'dashboard', badge: 'Home' },
          { id: 'farm_records', label: 'Plots & Crop Cycles', icon: 'agriculture' },
          { id: 'cold_chain', label: 'Cold-Chain Hub', icon: 'ac_unit', badge: 'Cold' },
          { id: 'marketplace', label: 'Market & Services', icon: 'storefront', badge: `${listings.length}` },
          { id: 'orders', label: 'Deliveries & Waybills', icon: 'local_shipping', badge: myOrdersCount > 0 ? `${myOrdersCount}` : undefined },
          { id: 'wallet', label: 'Wallet & Payouts', icon: 'account_balance_wallet' },
          { id: 'credit', label: 'Subsidies & Loans', icon: 'payments' },
          { id: 'advisory', label: 'Weather & Advice', icon: 'partly_cloudy_day', badge: '29°C' },
          { id: 'profile', label: 'Identity & Settings', icon: 'person' },
        ];
      case 'cooperative':
        return [
          { id: 'dashboard', label: 'Co-op Overview', icon: 'dashboard' },
          { id: 'cold_chain', label: 'Cold-Chain Hub', icon: 'ac_unit', badge: 'Pods' },
          { id: 'marketplace', label: 'Market & Bulk Inputs', icon: 'storefront', badge: `${listings.length}` },
          { id: 'wallet', label: 'Co-op Treasury', icon: 'account_balance_wallet' },
          { id: 'credit', label: 'Group Financing', icon: 'payments' },
          { id: 'orders', label: 'Bulk Orders', icon: 'local_shipping', badge: myOrdersCount > 0 ? `${myOrdersCount}` : undefined },
          { id: 'advisory', label: 'Extension Services', icon: 'agriculture' },
          { id: 'profile', label: 'Co-op Profile', icon: 'groups' },
        ];
      case 'buyer':
        return [
          { id: 'dashboard', label: 'Procurement Hub', icon: 'dashboard' },
          { id: 'marketplace', label: 'Sourcing & RFQs', icon: 'storefront', badge: `${listings.length}` },
          { id: 'wallet', label: 'Escrow & Payments', icon: 'account_balance_wallet' },
          { id: 'orders', label: 'Supply Tracking', icon: 'local_shipping', badge: myOrdersCount > 0 ? `${myOrdersCount}` : undefined },
          { id: 'profile', label: 'Corporate Profile', icon: 'business' },
        ];
      case 'supplier':
        return [
          { id: 'dashboard', label: 'Supplier Hub', icon: 'dashboard' },
          { id: 'marketplace', label: 'Input Store & Services', icon: 'storefront', badge: `${myListingsCount}` },
          { id: 'wallet', label: 'Earnings & Wallet', icon: 'account_balance_wallet' },
          { id: 'orders', label: 'Fulfillment Orders', icon: 'local_shipping', badge: myOrdersCount > 0 ? `${myOrdersCount}` : undefined },
          { id: 'profile', label: 'Supplier Profile', icon: 'store' },
        ];
      case 'transporter':
        return [
          { id: 'dashboard', label: 'Fleet Overview', icon: 'dashboard' },
          { id: 'marketplace', label: 'Loads & Fleet Market', icon: 'storefront', badge: `${listings.length}` },
          { id: 'cold_chain', label: 'Cold-Chain Hub', icon: 'ac_unit', badge: 'Reefer' },
          { id: 'orders', label: 'Available Loads', icon: 'local_shipping', badge: myOrdersCount > 0 ? `${myOrdersCount}` : undefined },
          { id: 'wallet', label: 'Earnings & Wallet', icon: 'account_balance_wallet' },
          { id: 'profile', label: 'Fleet Profile', icon: 'local_shipping' },
        ];
      case 'regulator_nimc':
        return [
          { id: 'dashboard', label: 'NIMC Identity Desk', icon: 'fingerprint', badge: `${agencyEventCount} ev` },
          { id: 'agency_registry', label: 'Farmer NIN Ledger', icon: 'badge', badge: `${registryFarmers.length} Reg` },
          { id: 'profile', label: 'NIMC Officer Profile', icon: 'shield_person' },
        ];
      case 'regulator_nitda':
        return [
          { id: 'dashboard', label: 'NITDA APIs & Bridge', icon: 'hub', badge: `${agencyEventCount} ev` },
          { id: 'agency_interop', label: '9 Standards Registry', icon: 'rule', badge: '9 Std' },
          { id: 'marketplace', label: 'NBS Market Watch', icon: 'policy', badge: `${listings.length}` },
          { id: 'profile', label: 'NITDA Officer Profile', icon: 'shield_person' },
        ];
      case 'regulator_ndpc':
        return [
          { id: 'dashboard', label: 'NDPC Privacy Engine', icon: 'verified_user', badge: `${agencyEventCount} ev` },
          { id: 'agency_audit', label: 'NDPA Audit Trail', icon: 'receipt_long', badge: revokedCount > 0 ? `${revokedCount} Rev` : 'Audit' },
          { id: 'profile', label: 'NDPC Officer Profile', icon: 'shield_person' },
        ];
      case 'regulator_nimet':
        return [
          { id: 'dashboard', label: 'NiMet Weather Radar', icon: 'cloud', badge: `${agencyEventCount} ev` },
          { id: 'advisory', label: 'Farmer Weather Feed', icon: 'partly_cloudy_day' },
          { id: 'profile', label: 'NiMet Officer Profile', icon: 'shield_person' },
        ];
      case 'regulator_nihsa':
        return [
          { id: 'dashboard', label: 'NIHSA Basin Monitor', icon: 'water', badge: `${agencyEventCount} ev` },
          { id: 'advisory', label: 'Flood & Route Alerts', icon: 'flood', badge: `${farmerDeliveryPasses.length} Pass` },
          { id: 'profile', label: 'NIHSA Officer Profile', icon: 'shield_person' },
        ];
      case 'regulator_nasrda':
        return [
          { id: 'dashboard', label: 'NASRDA Geospatial Lab', icon: 'satellite_alt', badge: `${agencyEventCount} ev` },
          { id: 'agency_registry', label: 'Mapped Farm Polygons', icon: 'map', badge: `${totalParcelsCount}` },
          { id: 'profile', label: 'NASRDA Officer Profile', icon: 'shield_person' },
        ];
      case 'regulator_arcn':
        return [
          { id: 'dashboard', label: 'ARCN / IITA Agronomy', icon: 'biotech', badge: `${agencyEventCount} ev` },
          { id: 'advisory', label: 'Crop & Pest Bulletins', icon: 'eco' },
          { id: 'profile', label: 'ARCN Officer Profile', icon: 'shield_person' },
        ];
      case 'regulator_boa':
        return [
          { id: 'dashboard', label: 'BOA / NADF Credit Hub', icon: 'account_balance', badge: `${agencyEventCount} ev` },
          { id: 'wallet', label: 'Escrow & eWR Ledger', icon: 'account_balance_wallet', badge: `${loans.length} Loans` },
          { id: 'marketplace', label: 'Off-Take Price Watch', icon: 'policy', badge: `${listings.length}` },
          { id: 'profile', label: 'BOA Officer Profile', icon: 'shield_person' },
        ];
      case 'statutory_regulator':
        return [
          { id: 'dashboard', label: 'Agency Console', icon: 'policy', badge: 'Scoped' },
          { id: 'profile', label: 'Agency Profile', icon: 'shield_person' },
        ];
      case 'institutional_admin':
      case 'super_admin':
      case 'gov_admin':
      case 'fmafs_secretariat':
      case 'state_adp':
        return [
          {
            id: 'admin',
            label: isSecretariat
              ? 'JTWC Secretariat'
              : isStateAdp
              ? 'State ADP Hub'
              : 'Command Center',
            icon: 'admin_panel_settings',
            badge: 'AGROW 2.2',
          },
          { id: 'dashboard', label: 'Agro-Chain Analytics', icon: 'analytics', badge: '36 States' },
          { id: 'marketplace', label: 'Market Oversight', icon: 'policy', badge: `${listings.length}` },
          { id: 'wallet', label: 'Financial Audit', icon: 'account_balance_wallet' },
          { id: 'profile', label: 'Authority Profile', icon: 'shield_person' },
        ];
      default:
        return [
          { id: 'dashboard', label: 'Dashboard Overview', icon: 'dashboard' },
          { id: 'profile', label: 'Profile & Identity', icon: 'person' },
        ];
    }
  };

  const navItems = getNavItemsForRole(role);
  const isMobileDrawer = Boolean(onCloseMobile);
  const isExpanded = isMobileDrawer || isHovered || isPinned;

  const activeIndex = navItems.findIndex(
    (item) =>
      activeView === item.id ||
      (isAdmin && item.id === 'admin' && activeView === 'dashboard')
  );
  const highlightIndex = hoveredIndex !== null ? hoveredIndex : activeIndex;

  const handleSelect = (id: string) => {
    setActiveView(id);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <aside
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setHoveredIndex(null);
      }}
      onFocus={() => setIsHovered(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsHovered(false);
          setHoveredIndex(null);
        }
      }}
      aria-label="Primary navigation slider"
      className={`bg-white border border-[#c1c8c2] flex flex-col rounded-2xl overflow-hidden transition-[width,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        isMobileDrawer
          ? 'w-full h-full p-4 shadow-sm'
          : `sticky top-20 h-[calc(100vh-6.5rem)] p-3 ${
              isExpanded ? 'w-64 shadow-xl border-[#a3b5a9]' : 'w-[76px] shadow-xs'
            }`
      }`}
    >
      {/* Top User Identity Strip + Auto-Slider Pin Control */}
      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#e2e2e2] min-h-[52px]">
        <button
          type="button"
          onClick={() => handleSelect('profile')}
          title={`${user.name} · ${roleInfo.title}`}
          className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
        >
          <div className="w-11 h-11 rounded-xl border border-[#c1c8c2] bg-[#f0f7f3] text-[#012d1d] shrink-0 overflow-hidden flex items-center justify-center transition-transform duration-200 ease-out group-hover:scale-105">
            <span className="font-heading font-bold text-sm tracking-tight">
              {getInitials(user?.name || '')}
            </span>
          </div>

          <div
            className={`min-w-0 transition-[opacity,transform] duration-200 ease-out ${
              isExpanded
                ? 'opacity-100 translate-x-0'
                : 'opacity-0 -translate-x-2 pointer-events-none w-0 overflow-hidden'
            }`}
          >
            <div className="font-heading font-bold text-sm text-[#012d1d] truncate">
              {user.name}
            </div>
            <div className="text-[11px] text-[#414844] truncate">
              {roleInfo.title} · {user.verificationStatus === 'verified' ? 'Verified' : 'Pending'}
            </div>
          </div>
        </button>

        {!isMobileDrawer && (
          <button
            type="button"
            onClick={() => setIsPinned((prev) => !prev)}
            title={isPinned ? 'Unlock auto-slide' : 'Pin sidebar open'}
            aria-label={isPinned ? 'Unlock auto-slide' : 'Pin sidebar open'}
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-[opacity,transform,background-color] duration-200 cursor-pointer ${
              isExpanded
                ? 'opacity-100 translate-x-0'
                : 'opacity-0 translate-x-2 pointer-events-none w-0 overflow-hidden'
            } ${
              isPinned
                ? 'bg-[#e7f5e8] text-[#012d1d]'
                : 'text-[#717973] hover:bg-[#f3f3f3] hover:text-[#012d1d]'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {isPinned ? 'keep' : 'chevron_right'}
            </span>
          </button>
        )}
      </div>

      {/* Navigation Items with Soft Gliding Pointer-Hover Track */}
      <nav className="flex-1 overflow-y-auto no-scrollbar relative">
        <div
          className={`px-2 pb-1.5 text-[11px] font-semibold text-[#717973] whitespace-nowrap transition-[opacity,transform] duration-200 ${
            isExpanded ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2 h-0 pb-0 overflow-hidden'
          }`}
        >
          Menu
        </div>

        <div
          className="relative flex flex-col gap-1"
          onMouseLeave={() => setHoveredIndex(null)}
        >
          {navItems.map((item, idx) => {
            const isActive =
              activeView === item.id ||
              (isAdmin && item.id === 'admin' && activeView === 'dashboard');
            return (
              <button
                key={item.id}
                type="button"
                title={!isExpanded ? item.label : undefined}
                onMouseEnter={() => setHoveredIndex(idx)}
                onClick={() => handleSelect(item.id)}
                className={`relative z-10 w-full h-11 rounded-xl text-xs flex items-center transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group cursor-pointer ${
                  isExpanded ? 'px-3 justify-between gap-2' : 'justify-center px-0'
                } ${
                  isActive
                    ? 'bg-[#012d1d] text-white font-bold shadow-xs'
                    : 'text-[#1a1c1c] hover:text-[#012d1d] hover:translate-x-1 font-medium'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`material-symbols-outlined text-[20px] shrink-0 transition-transform duration-200 ease-out group-hover:scale-110 ${
                      isActive ? 'text-[#c1ecd4]' : 'text-[#012d1d]'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span
                    className={`whitespace-nowrap truncate transition-[opacity,transform] duration-200 ease-out ${
                      isExpanded
                        ? 'opacity-100 translate-x-0'
                        : 'opacity-0 -translate-x-2 w-0 overflow-hidden'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>

                {item.badge && isExpanded && (
                  <span
                    className={`text-[11px] font-semibold tabular-nums whitespace-nowrap shrink-0 transition-opacity duration-200 ${
                      isActive ? 'text-[#c1ecd4]' : 'text-[#717973] group-hover:text-[#012d1d]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          {/* Soft gliding pointer highlight indicator */}
          {highlightIndex >= 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 right-0 h-11 rounded-xl bg-[#eef7f1] transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
              style={{
                transform: `translateY(${highlightIndex * 48}px)`,
                opacity: hoveredIndex !== null ? 1 : 0,
              }}
            />
          )}
        </div>
      </nav>

      {/* Clean Footer Primary Action */}
      <div className="pt-3 mt-2 border-t border-[#e2e2e2] space-y-2">
        {isAgencySubRole ? (
          <button
            type="button"
            title={!isExpanded ? roleInfo.title : undefined}
            onClick={() =>
              handleSelect(
                activeView === 'dashboard'
                  ? role === 'regulator_nimc' || role === 'regulator_nasrda'
                    ? 'agency_registry'
                    : role === 'regulator_nitda'
                    ? 'agency_interop'
                    : role === 'regulator_ndpc'
                    ? 'agency_audit'
                    : role === 'regulator_nimet' || role === 'regulator_nihsa' || role === 'regulator_arcn'
                    ? 'advisory'
                    : role === 'regulator_boa'
                    ? 'wallet'
                    : 'dashboard'
                  : 'dashboard'
              )
            }
            className={`w-full h-10 bg-[#012d1d] hover:bg-[#1b4332] text-white font-heading font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-[background-color,transform] duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
              isExpanded ? 'px-3' : 'px-0'
            }`}
          >
            <span className="material-symbols-outlined text-[18px] shrink-0">{roleInfo.icon}</span>
            {isExpanded && (
              <span className="whitespace-nowrap">
                {activeView === 'dashboard' ? 'Open Sub-Ledger' : 'Agency Overview'}
              </span>
            )}
          </button>
        ) : isAdmin ? (
          <button
            type="button"
            title={!isExpanded ? 'Command Center' : undefined}
            onClick={() => handleSelect('admin')}
            className={`w-full h-10 bg-[#012d1d] hover:bg-[#1b4332] text-white font-heading font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-[background-color,transform] duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
              isExpanded ? 'px-3' : 'px-0'
            }`}
          >
            <span className="material-symbols-outlined text-[18px] shrink-0">badge</span>
            {isExpanded && <span className="whitespace-nowrap">National Registry</span>}
          </button>
        ) : role === 'buyer' ? (
          <button
            type="button"
            title={!isExpanded ? 'Procure Produce' : undefined}
            onClick={() => handleSelect('marketplace')}
            className={`w-full h-10 bg-[#012d1d] hover:bg-[#1b4332] text-white font-heading font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-[background-color,transform] duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
              isExpanded ? 'px-3' : 'px-0'
            }`}
          >
            <span className="material-symbols-outlined text-[18px] shrink-0">storefront</span>
            {isExpanded && <span className="whitespace-nowrap">Procure Produce</span>}
          </button>
        ) : role === 'transporter' ? (
          <button
            type="button"
            title={!isExpanded ? 'Available Loads' : undefined}
            onClick={() => handleSelect('orders')}
            className={`w-full h-10 bg-[#012d1d] hover:bg-[#1b4332] text-white font-heading font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-[background-color,transform] duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
              isExpanded ? 'px-3' : 'px-0'
            }`}
          >
            <span className="material-symbols-outlined text-[18px] shrink-0">local_shipping</span>
            {isExpanded && <span className="whitespace-nowrap">Dispatch Loads</span>}
          </button>
        ) : (
          <button
            type="button"
            title={!isExpanded ? (role === 'supplier' ? 'Post Input Product' : 'Sell Harvest (0% Fee)') : undefined}
            onClick={() => handleSelect('create_listing')}
            className={`w-full h-10 bg-[#012d1d] hover:bg-[#1b4332] text-white font-heading font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-[background-color,transform] duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
              isExpanded ? 'px-3' : 'px-0'
            }`}
          >
            <span className="material-symbols-outlined text-[18px] shrink-0">add_circle</span>
            {isExpanded && (
              <span className="whitespace-nowrap">
                {role === 'supplier' ? 'Post Input' : 'Sell Harvest'}
              </span>
            )}
          </button>
        )}

        <div
          className={`text-[11px] text-center font-mono text-[#717973] transition-[opacity,transform] duration-200 whitespace-nowrap overflow-hidden ${
            isExpanded ? 'opacity-100 h-auto py-0.5' : 'opacity-0 h-0 py-0'
          }`}
        >
          USSD Offline: <strong className="text-[#012d1d]">*347*88#</strong>
        </div>
      </div>
    </aside>
  );
};
