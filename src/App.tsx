import React from 'react';
import { useAuth } from './context/AuthContext';
import { useApp } from './context/AppContext';
import { NonGovParticipantRole, UserRole } from './types';

// Layout
import { Header } from './components/layout/Header';
import { BottomNav } from './components/layout/BottomNav';
import { SidebarNav } from './components/layout/SidebarNav';
import { AgroAppLogo } from './components/common/AgroAppLogo';

// Auth & Onboarding Flow
import { SplashScreen } from './views/auth/SplashScreen';
import { RoleSelection } from './views/auth/RoleSelection';
import { ParticipantRegistration } from './views/auth/ParticipantRegistration';
import { IdentityVerification } from './views/auth/IdentityVerification';

// Dashboards
import { FarmerDashboard } from './views/dashboards/FarmerDashboard';
import { CooperativeDashboard } from './views/dashboards/CooperativeDashboard';
import { BuyerDashboard } from './views/dashboards/BuyerDashboard';
import { SupplierDashboard } from './views/dashboards/SupplierDashboard';
import { TransporterDashboard } from './views/dashboards/TransporterDashboard';
import { AdminPortal } from './views/dashboards/AdminPortal';
import { AgencyRegulatorDashboard } from './views/dashboards/agrow/AgencyRegulatorDashboard';
import { getAgencyFromRole } from './views/dashboards/agrow/telemetryData';

// Core Application Views
import { MarketplaceView } from './views/marketplace/MarketplaceView';
import { CreateListingView } from './views/marketplace/CreateListingView';
import { OrdersView } from './views/orders/OrdersView';
import { WalletView } from './views/wallet/WalletView';
import { CreditView } from './views/credit/CreditView';
import { AdvisoryView } from './views/advisory/AdvisoryView';
import { ProfileView } from './views/profile/ProfileView';

// Cooperative Sub-Views
import { CooperativeRosterView } from './views/cooperative/CooperativeRosterView';
import { WarehouseAggregationView } from './views/cooperative/WarehouseAggregationView';
import { BulkInputsView } from './views/cooperative/BulkInputsView';
import { OfftakerContractsView } from './views/cooperative/OfftakerContractsView';
import { CooperativeCreditView } from './views/cooperative/CooperativeCreditView';

// Farmer Sub-Views
import { FarmRecordsView } from './views/farmer/FarmRecordsView';
import { ProduceSalesView } from './views/farmer/ProduceSalesView';
import { FarmerInputsView } from './views/farmer/FarmerInputsView';
import { FarmerWalletView } from './views/farmer/FarmerWalletView';
import { ColdChainView } from './views/coldchain/ColdChainView';

export const App: React.FC = () => {
  const { user, isAuthLoading, loginRole } = useAuth();
  const { activeView, setActiveView, setActiveDemoFarmerId } = useApp();
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = React.useState(false);
  const [registrationRole, setRegistrationRole] = React.useState<NonGovParticipantRole>('farmer');

  const handleInstantDemoLogin = (role: UserRole) => {
    if (role === 'farmer') {
      setActiveDemoFarmerId('frm_000');
    }
    loginRole(role);
    setActiveView('dashboard');
  };

  React.useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  const gmpQuotaBanner = gmpQuotaExceeded ? (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  // Synchronize URL hash for direct links (e.g. #roles or #intro)
  React.useEffect(() => {
    const handleHash = () => {
      try {
        const hash = window.location.hash.toLowerCase();
        if (hash === '#roles' || hash === '#role_selection' || hash === '#role') {
          setActiveView('role_selection');
        } else if (hash === '#splash' || hash === '#intro') {
          setActiveView('splash');
        }
      } catch (e) {}
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [setActiveView]);

  // 1. Loading state
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#f9f9f9] flex items-center justify-center p-4">
        <div className="flex flex-col items-center space-y-3">
          <AgroAppLogo variant="light" size="lg" />
          <div className="w-8 h-8 rounded-full border-3 border-[#012d1d] border-t-transparent animate-spin" />
          <p className="font-heading font-medium text-xs text-[#414844]">Loading AgroApp Platform...</p>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated Onboarding State (Role Selection + Non-Gov Registration)
  if (!user) {
    if (activeView === 'register_participant') {
      return (
        <ParticipantRegistration
          initialRole={registrationRole}
          onComplete={() => setActiveView('dashboard')}
          onBack={() => setActiveView('role_selection')}
          onSwitchToDemo={handleInstantDemoLogin}
        />
      );
    }
    if (activeView === 'role_selection') {
      return (
        <RoleSelection
          onSelectRole={handleInstantDemoLogin}
          onRegisterParticipant={(participantRole) => {
            setRegistrationRole(participantRole);
            setActiveView('register_participant');
          }}
          onBack={() => setActiveView('splash')}
        />
      );
    }
    return (
      <SplashScreen
        onGetStarted={() => setActiveView('role_selection')}
        onLogin={(selectedRole) => handleInstantDemoLogin(selectedRole || 'farmer')}
      />
    );
  }

  // Handle verify_identity or register_participant full-screen views when authenticated
  if (activeView === 'verify_identity') {
    return <IdentityVerification onComplete={() => setActiveView('dashboard')} onSkip={() => setActiveView('dashboard')} />;
  }

  if (activeView === 'register_participant') {
    return (
      <ParticipantRegistration
        initialRole={registrationRole}
        onComplete={() => setActiveView('dashboard')}
        onBack={() => setActiveView('role_selection')}
        onSwitchToDemo={handleInstantDemoLogin}
      />
    );
  }

  // 3. Render Dashboard based on User Role if 'dashboard' is activeView
  const renderDashboard = () => {
    const agencyId = getAgencyFromRole(user.role);
    if (agencyId) {
      return <AgencyRegulatorDashboard agencyId={agencyId} activeSection="dashboard" />;
    }

    switch (user.role) {
      case 'farmer':
        return <FarmerDashboard />;
      case 'cooperative':
        return <CooperativeDashboard />;
      case 'buyer':
        return <BuyerDashboard />;
      case 'supplier':
        return <SupplierDashboard />;
      case 'transporter':
        return <TransporterDashboard />;
      case 'statutory_regulator':
        return <AgencyRegulatorDashboard agencyId="nimc" activeSection="dashboard" />;
      case 'institutional_admin':
      case 'gov_admin':
      case 'super_admin':
      case 'fmafs_secretariat':
      case 'state_adp':
        return <AdminPortal />;
      default:
        return <FarmerDashboard />;
    }
  };

  // 4. Render Active View
  const renderActiveView = () => {
    switch (activeView) {
      case 'splash':
        return (
          <SplashScreen
            onGetStarted={() => setActiveView('role_selection')}
            onLogin={(selectedRole) => {
              if (selectedRole) {
                handleInstantDemoLogin(selectedRole);
              } else {
                setActiveView('dashboard');
              }
            }}
          />
        );
      case 'role_selection':
        return (
          <RoleSelection
            onSelectRole={handleInstantDemoLogin}
            onRegisterParticipant={(participantRole) => {
              setRegistrationRole(participantRole);
              setActiveView('register_participant');
            }}
            onBack={() => setActiveView('dashboard')}
          />
        );
      case 'dashboard':
        return renderDashboard();
      case 'marketplace':
        return <MarketplaceView />;
      case 'create_listing':
        return <CreateListingView />;
      case 'orders':
        return <OrdersView />;
      case 'wallet':
        return <WalletView />;
      case 'credit':
        return <CreditView />;
      case 'advisory':
        return <AdvisoryView />;
      case 'profile':
        return <ProfileView />;
      // Cooperative sub-views
      case 'coop_roster':
        return <CooperativeRosterView />;
      case 'coop_aggregation':
        return <WarehouseAggregationView />;
      case 'coop_inputs':
        return <BulkInputsView />;
      case 'coop_contracts':
        return <OfftakerContractsView />;
      case 'coop_credit':
        return <CooperativeCreditView />;
      // Farmer sub-views
      case 'farm_records':
        return <FarmRecordsView />;
      case 'produce_sales':
        return <ProduceSalesView />;
      case 'farmer_inputs':
        return <FarmerInputsView />;
      case 'farmer_wallet':
        return <FarmerWalletView />;
      case 'cold_chain':
        return user.role === 'farmer' ||
          user.role === 'cooperative' ||
          user.role === 'transporter' ? (
          <ColdChainView />
        ) : (
          renderDashboard()
        );
      case 'agency_registry':
      case 'agency_audit':
      case 'agency_interop': {
        const agencyId = getAgencyFromRole(user.role);
        return agencyId ? (
          <AgencyRegulatorDashboard agencyId={agencyId} activeSection={activeView} />
        ) : (
          renderDashboard()
        );
      }
      case 'admin': {
        const agencyId = getAgencyFromRole(user.role);
        if (agencyId) {
          return <AgencyRegulatorDashboard agencyId={agencyId} activeSection="dashboard" />;
        }
        return user.role === 'statutory_regulator' ? (
          <AgencyRegulatorDashboard agencyId="nimc" activeSection="dashboard" />
        ) : (
          <AdminPortal />
        );
      }
      default:
        return renderDashboard();
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f3f3] text-[#1a1c1c] flex flex-col font-body selection:bg-[#c1ecd4] selection:text-[#002114]">
      {gmpQuotaBanner}
      {/* Top Navigation Header */}
      <Header />

      {/* Main Body with Auto-Sliding Responsive Sidebar */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex gap-6">
        <aside className="hidden md:block w-[76px] shrink-0 relative z-30">
          <SidebarNav />
        </aside>

        <main className="flex-1 min-w-0 pb-20 md:pb-6">
          {renderActiveView()}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <BottomNav />
    </div>
  );
};

export default App;
