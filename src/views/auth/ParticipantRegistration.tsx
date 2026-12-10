import React, { useMemo, useState } from 'react';
import { NonGovParticipantRole, Farm, UserRole } from '../../types';
import { NIGERIA_REGISTRY_LOCATIONS } from '../../data/farmerRegistryData';
import { formatCoordinatePair } from '../../utils/geo';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

interface ParticipantRegistrationProps {
  initialRole: NonGovParticipantRole;
  onComplete: (role: UserRole) => void;
  onBack: () => void;
  onSwitchToDemo: (role: UserRole) => void;
}

const ROLE_META: Record<
  NonGovParticipantRole,
  {
    label: string;
    shortLabel: string;
    icon: string;
    iconBg: string;
    iconColor: string;
    agencies: string;
    orgFieldLabel?: string;
    orgPlaceholder?: string;
    contactFieldLabel: string;
  }
> = {
  farmer: {
    label: 'Farmer',
    shortLabel: 'Farmer',
    icon: 'energy_savings_leaf',
    iconBg: 'bg-[#e7f5e8]',
    iconColor: 'text-[#0a3826]',
    agencies: 'NIMC • NDPC • NASRDA / ADP',
    contactFieldLabel: 'Farmer Full Name',
  },
  cooperative: {
    label: 'Cooperative Leader',
    shortLabel: 'Cooperative',
    icon: 'groups',
    iconBg: 'bg-[#ffefe5]',
    iconColor: 'text-[#d84315]',
    agencies: 'NIMC • NDPC • BOA / NADF',
    orgFieldLabel: 'Cooperative Society Name',
    orgPlaceholder: 'e.g. Zaria Maize Growers Co-op Ltd',
    contactFieldLabel: 'Chair / Secretary Full Name',
  },
  buyer: {
    label: 'Buyer / Processor',
    shortLabel: 'Buyer',
    icon: 'store',
    iconBg: 'bg-[#fff5d7]',
    iconColor: 'text-[#f9a825]',
    agencies: 'NITDA • NDPC • BOA',
    orgFieldLabel: 'Company / Off-Taker Name',
    orgPlaceholder: 'e.g. Northern Agro Mills Ltd',
    contactFieldLabel: 'Authorized Contact Full Name',
  },
  supplier: {
    label: 'Input Supplier',
    shortLabel: 'Supplier',
    icon: 'water_drop',
    iconBg: 'bg-[#e8f0fe]',
    iconColor: 'text-[#1565c0]',
    agencies: 'NITDA • ARCN / NASC • BOA',
    orgFieldLabel: 'Agro-Dealer / Business Name',
    orgPlaceholder: 'e.g. Kano Certified Seeds & Inputs Ltd',
    contactFieldLabel: 'Lead Merchant Full Name',
  },
  transporter: {
    label: 'Logistics / Transporter',
    shortLabel: 'Transporter',
    icon: 'local_shipping',
    iconBg: 'bg-[#f3f4f6]',
    iconColor: 'text-[#374151]',
    agencies: 'NIMC • NIHSA • NiMet',
    orgFieldLabel: 'Fleet / Logistics Company Name',
    orgPlaceholder: 'e.g. Savannah Cold & Dry Haulage Ltd',
    contactFieldLabel: 'Fleet Lead / Driver Full Name',
  },
};

const CROP_CHOICES = [
  'White Maize',
  'Yellow Maize',
  'Paddy Rice',
  'Soybeans',
  'Sorghum',
  'Cassava',
  'Cowpea',
  'Tomatoes',
  'Onions',
  'Sesame',
];

const SUPPLIER_CATEGORIES = [
  'Certified Seeds',
  'NPK / Urea Fertilizer',
  'Crop Protection',
  'Irrigation & Tools',
];

const TENURE_OPTIONS: Farm['tenureType'][] = [
  'Customary Freehold',
  'State Certificate of Occupancy',
  'Cooperative Lease',
  'Family Inheritance',
];

const IRRIGATION_OPTIONS: Farm['irrigationType'][] = [
  'Rain-fed',
  'Fadama Floodplain',
  'Drip Irrigation',
  'Solar Borehole',
];

const VEHICLE_TYPES = [
  '30-Ton Flatbed Truck',
  '15-Ton Covered Truck',
  'Refrigerated Cold-Van (Reefer)',
  '5-Ton Agro Pickup',
];

const BUYER_TYPES = [
  'Food Processing & Milling',
  'Commodity Export & Aggregation',
  'Commercial Grain Merchant',
  'Retail & Cold-Chain Off-Taker',
];

function normalizeNigeriaPhoneE164(raw: string): { formatted: string; isValid: boolean } {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return { formatted: '', isValid: false };

  let subscriber = '';
  if (digits.startsWith('234') && digits.length >= 13) {
    subscriber = digits.slice(3, 13);
  } else if (digits.startsWith('0') && digits.length >= 11) {
    subscriber = digits.slice(1, 11);
  } else if (digits.length === 10 && /^[789]/.test(digits)) {
    subscriber = digits;
  } else {
    return { formatted: raw.trim(), isValid: false };
  }

  if (!/^[789][01]\d{8}$/.test(subscriber)) {
    return { formatted: `+234 ${subscriber}`, isValid: false };
  }

  return {
    formatted: `+234 ${subscriber.slice(0, 3)} ${subscriber.slice(3, 6)} ${subscriber.slice(6)}`,
    isValid: true,
  };
}

function generateDeterministicOtp(nin: string, phone: string): string {
  const seed = `${nin}${phone}`.replace(/\D/g, '');
  let hash = 482910;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 900000;
  }
  return String(100000 + hash);
}

export const ParticipantRegistration: React.FC<ParticipantRegistrationProps> = ({
  initialRole,
  onComplete,
  onBack,
  onSwitchToDemo,
}) => {
  const { enrollParticipantFromRegistration } = useApp();
  const { registerUserAccount } = useAuth();

  const [role, setRole] = useState<NonGovParticipantRole>(initialRole);
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1 Core & Compulsory NIN State
  const [fullName, setFullName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [nin, setNin] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');

  const stateNames = useMemo(() => Object.keys(NIGERIA_REGISTRY_LOCATIONS), []);
  const [selectedState, setSelectedState] = useState<string>('Kaduna');
  const [selectedLga, setSelectedLga] = useState<string>(NIGERIA_REGISTRY_LOCATIONS['Kaduna'][0]);
  const [communityOrAddress, setCommunityOrAddress] = useState('');

  // Role-specific Step 1 fields
  const [selectedCrops, setSelectedCrops] = useState<string[]>(['White Maize']);
  const [selectedInputCategories, setSelectedInputCategories] = useState<string[]>(['Certified Seeds', 'NPK / Urea Fertilizer']);
  const [farmSizeHectares, setFarmSizeHectares] = useState('2.5');
  const [memberCount, setMemberCount] = useState('35');
  const [businessType, setBusinessType] = useState(BUYER_TYPES[0]);
  const [vehicleType, setVehicleType] = useState(VEHICLE_TYPES[0]);
  const [corridor, setCorridor] = useState('Kaduna – Abuja – Lagos Corridor');

  const [ndpaConsent, setNdpaConsent] = useState(false);
  const [step1Error, setStep1Error] = useState<string | null>(null);

  // Step 2 SMS OTP Simulation & Agency Vetting State
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpVerified, setOtpVerified] = useState(false);

  // Optional Step 2 Agency Fields
  const [farmName, setFarmName] = useState('');
  const [tenureType, setTenureType] = useState<Farm['tenureType']>('Customary Freehold');
  const [irrigationType, setIrrigationType] = useState<Farm['irrigationType']>('Rain-fed');
  const [accreditationNumber, setAccreditationNumber] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [isRefrigerated, setIsRefrigerated] = useState(false);

  // Farmer Mobile GPS Capture State
  const [gpsCapturing, setGpsCapturing] = useState(false);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  const [gpsFix, setGpsFix] = useState<{
    lat: number;
    lng: number;
    accuracyMeters: number;
    coordinatesLabel: string;
    capturedAt: string;
  } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const meta = ROLE_META[role];
  const lgaOptions = NIGERIA_REGISTRY_LOCATIONS[selectedState] || ['Central'];
  const ninDigits = nin.replace(/\D/g, '');
  const ninIsValid = /^\d{11}$/.test(ninDigits);
  const phoneCheck = normalizeNigeriaPhoneE164(phoneInput);

  const handleStateChange = (nextState: string) => {
    setSelectedState(nextState);
    const nextLgas = NIGERIA_REGISTRY_LOCATIONS[nextState] || ['Central'];
    setSelectedLga(nextLgas[0]);
  };

  const toggleItem = (item: string, list: string[], setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter(list.includes(item) ? (list.length > 1 ? list.filter((i) => i !== item) : list) : [...list, item]);
  };

  const handleStep1Continue = (e: React.FormEvent) => {
    e.preventDefault();
    setStep1Error(null);

    if (role !== 'farmer' && !organizationName.trim()) {
      setStep1Error(`Please enter your ${meta.orgFieldLabel || 'organization name'}.`);
      return;
    }
    if (!fullName.trim() || fullName.trim().length < 3) {
      setStep1Error(`Please enter ${meta.contactFieldLabel.toLowerCase()}.`);
      return;
    }
    if (!ninIsValid) {
      setStep1Error('A valid compulsory 11-digit National Identification Number (NIN) is required by NIMC / AGROW.');
      return;
    }
    if (!phoneCheck.isValid) {
      setStep1Error('Please enter a valid Nigerian mobile number (e.g. 0803 123 4567 or +2348031234567).');
      return;
    }
    if (role === 'farmer') {
      const ha = parseFloat(farmSizeHectares);
      if (Number.isNaN(ha) || ha <= 0) {
        setStep1Error('Please enter an estimated farm size greater than 0 hectares.');
        return;
      }
    }
    if (!ndpaConsent) {
      setStep1Error('Please confirm the NDPA Section 24 data-protection consent checkbox to proceed.');
      return;
    }

    setPhoneInput(phoneCheck.formatted);
    setStep(2);
  };

  const handleSendOtp = () => {
    const code = generateDeterministicOtp(ninDigits, phoneCheck.formatted || phoneInput);
    setGeneratedOtp(code);
    setOtpError(null);
    setOtpVerified(false);
  };

  const handleVerifyOtp = () => {
    if (!generatedOtp) {
      setOtpError('Tap "Send SMS Code" first to receive your 6-digit verification code.');
      return;
    }
    if (otpInput.replace(/\D/g, '') !== generatedOtp) {
      setOtpError('The 6-digit code does not match the SMS sent to your phone.');
      return;
    }
    setOtpError(null);
    setOtpVerified(true);
  };

  const handleCaptureGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsNotice('GPS hardware access is unavailable on this browser. You can finish without GPS and add it later.');
      return;
    }
    setGpsCapturing(true);
    setGpsNotice('Acquiring live satellite fix from your device...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const accuracyMeters = Math.round(pos.coords.accuracy || 15);
        const coordinatesLabel = formatCoordinatePair(lat, lng) || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        setGpsFix({
          lat,
          lng,
          accuracyMeters,
          coordinatesLabel,
          capturedAt: new Date().toISOString(),
        });
        setGpsCapturing(false);
        setGpsNotice(`GPS coordinate locked (${coordinatesLabel} · ±${accuracyMeters}m) for NASRDA parcel sync.`);
      },
      (err) => {
        setGpsCapturing(false);
        setGpsNotice(
          err.code === 1
            ? 'Location permission declined. You can continue registration and capture farm GPS later.'
            : 'Unable to obtain satellite lock indoors. You can add farm GPS anytime from your Farmer Dashboard.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleFinishRegistration = (verifiedMode: boolean) => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    const { user: enrolledUser } = enrollParticipantFromRegistration({
      role,
      fullName: fullName.trim(),
      organizationName: role === 'farmer' ? undefined : organizationName.trim(),
      phone: phoneCheck.formatted || phoneInput.trim(),
      email: email.trim() || undefined,
      nin: ninDigits,
      gender,
      state: selectedState,
      lga: selectedLga,
      communityOrAddress: communityOrAddress.trim() || undefined,
      ndpaConsentGranted: true,
      ninOtpVerified: verifiedMode,
      cropTypes:
        role === 'supplier'
          ? selectedInputCategories
          : selectedCrops,
      farmSizeHectares: role === 'farmer' ? Math.max(0.5, parseFloat(farmSizeHectares) || 2.0) : undefined,
      farmName: farmName.trim() || undefined,
      tenureType,
      irrigationType,
      gpsCoordinatesLabel: gpsFix?.coordinatesLabel,
      gpsLat: gpsFix?.lat,
      gpsLng: gpsFix?.lng,
      gpsAccuracyMeters: gpsFix?.accuracyMeters,
      gpsCapturedAt: gpsFix?.capturedAt,
      memberCount: role === 'cooperative' ? Math.max(5, parseInt(memberCount, 10) || 25) : undefined,
      businessType: role === 'buyer' ? businessType : undefined,
      accreditationNumber: accreditationNumber.trim() || undefined,
      vehicleType: role === 'transporter' ? vehicleType : undefined,
      licensePlate: role === 'transporter' ? licensePlate.trim().toUpperCase() || undefined : undefined,
      isRefrigerated: role === 'transporter' ? (isRefrigerated || vehicleType.includes('Refrigerated')) : undefined,
      corridor: role === 'transporter' ? corridor : undefined,
    });

    registerUserAccount(enrolledUser);
    onComplete(enrolledUser.role);
  };

  return (
    <div className="min-h-screen bg-[#ebf0ed] flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-3xl shadow-xl w-full max-w-[780px] flex flex-col max-h-[94vh] overflow-hidden border border-[#dce4df]">
        {/* Top Bar */}
        <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-[#e8eeea] shrink-0 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <button
              type="button"
              onClick={() => {
                if (step === 2) {
                  setStep(1);
                } else {
                  onBack();
                }
              }}
              className="flex items-center gap-1 text-[#1a1c1c] font-bold text-sm hover:text-[#0a3826] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              <span>{step === 2 ? 'Edit Profile & NIN' : 'All Roles'}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <div className="w-5 h-6 bg-[#063d28] rounded-bl-full rounded-br-full rounded-tr-full flex items-center justify-center relative overflow-hidden">
                <span className="material-symbols-outlined text-[#f2a611] text-[12px] absolute">emoji_nature</span>
              </div>
              <span className="font-heading font-black text-lg text-[#012d1d] tracking-tight">
                Agro<span className="text-[#f2a611]">App</span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => onSwitchToDemo(role)}
              className="text-[11px] font-bold text-[#0a3826] bg-[#e7f5e8] hover:bg-[#d5ecd7] px-3 py-1.5 rounded-full transition-colors cursor-pointer"
            >
              Instant Demo Sign-In →
            </button>
          </div>

          {/* Non-Gov Participant Switcher */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 no-scrollbar">
            {(Object.keys(ROLE_META) as NonGovParticipantRole[]).map((rKey) => {
              const rMeta = ROLE_META[rKey];
              const active = role === rKey;
              return (
                <button
                  key={rKey}
                  type="button"
                  disabled={step === 2}
                  onClick={() => setRole(rKey)}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0a3826] text-white shadow-xs'
                      : 'bg-[#f3f5f4] text-[#414844] hover:bg-[#e5ebe7]'
                  } ${step === 2 && !active ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span className="material-symbols-outlined text-[15px]">{rMeta.icon}</span>
                  <span>{rMeta.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Step Header & Progress */}
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#059669] bg-[#ecfdf5] border border-[#a7f3d0] px-2 py-0.5 rounded">
                  Step {step} of 2
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5d6e65]">
                  AGROW / JTWC Compliant • {meta.agencies}
                </span>
              </div>
              <h1 className="font-heading font-black text-xl sm:text-2xl text-[#1a1c1c] mt-1">
                {step === 1
                  ? `${meta.label} Registration & Compulsory NIN`
                  : 'Mobile SMS OTP & Agency Verification'}
              </h1>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className={`h-2 w-12 rounded-full ${step >= 1 ? 'bg-[#0a3826]' : 'bg-[#dce4df]'}`} />
              <div className={`h-2 w-12 rounded-full ${step === 2 ? 'bg-[#0a3826]' : 'bg-[#dce4df]'}`} />
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-5 custom-scrollbar">
          {step === 1 ? (
            <form id="participant-step1-form" onSubmit={handleStep1Continue} className="space-y-4">
              {/* Compulsory NIN Highlight Box */}
              <div className="p-4 rounded-2xl bg-[#f7faf8] border border-[#cde0d4] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#0a3826] text-[20px]">fingerprint</span>
                    <span className="font-heading font-bold text-sm text-[#012d1d]">
                      Compulsory National Identity (NIMC NIN)
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      ninIsValid
                        ? 'bg-[#dcfce7] text-[#166534]'
                        : 'bg-[#fef3c7] text-[#92400e]'
                    }`}
                  >
                    {ninIsValid ? '11/11 Digits Valid' : `${ninDigits.length}/11 Digits Required`}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                      11-Digit NIN <span className="text-[#ba1a1a]">*</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={11}
                      value={nin}
                      onChange={(e) => setNin(e.target.value.replace(/\D/g, '').slice(0, 11))}
                      placeholder="e.g. 24501839204"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#b3c2b8] bg-white text-sm font-mono tracking-wider text-[#1a1c1c] focus:outline-none focus:border-[#0a3826]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                      Mobile Number (+234) <span className="text-[#ba1a1a]">*</span>
                    </label>
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      onBlur={() => {
                        if (phoneCheck.isValid) setPhoneInput(phoneCheck.formatted);
                      }}
                      placeholder="0803 123 4567 or +234..."
                      className="w-full h-11 px-3.5 rounded-xl border border-[#b3c2b8] bg-white text-sm text-[#1a1c1c] focus:outline-none focus:border-[#0a3826]"
                      required
                    />
                  </div>
                </div>

                <p className="text-[11px] text-[#414844]">
                  Every non-government participant account requires an 11-digit NIN for NIMC NIDAP deduplication across federal & state programmes.
                </p>
              </div>

              {/* Organization & Contact Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {role !== 'farmer' && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                      {meta.orgFieldLabel} <span className="text-[#ba1a1a]">*</span>
                    </label>
                    <input
                      type="text"
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      placeholder={meta.orgPlaceholder}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#c1c8c2] bg-white text-sm text-[#1a1c1c] focus:outline-none focus:border-[#0a3826]"
                      required
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                    {meta.contactFieldLabel} <span className="text-[#ba1a1a]">*</span>
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Surname and First Name"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#c1c8c2] bg-white text-sm text-[#1a1c1c] focus:outline-none focus:border-[#0a3826]"
                    required
                  />
                </div>

                {role === 'farmer' ? (
                  <div>
                    <label className="block text-xs font-bold text-[#1a1c1c] mb-1">Gender</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as 'Male' | 'Female')}
                      className="w-full h-11 px-3 rounded-xl border border-[#c1c8c2] bg-white text-sm text-[#1a1c1c] focus:outline-none focus:border-[#0a3826]"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                      Work Email <span className="text-[#717973] font-normal">(Optional)</span>
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="contact@organization.ng"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#c1c8c2] bg-white text-sm text-[#1a1c1c] focus:outline-none focus:border-[#0a3826]"
                    />
                  </div>
                )}

                {/* State & LGA */}
                <div>
                  <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                    State <span className="text-[#ba1a1a]">*</span>
                  </label>
                  <select
                    value={selectedState}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#c1c8c2] bg-white text-sm text-[#1a1c1c] focus:outline-none focus:border-[#0a3826]"
                  >
                    {stateNames.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                    Local Government Area (LGA) <span className="text-[#ba1a1a]">*</span>
                  </label>
                  <select
                    value={selectedLga}
                    onChange={(e) => setSelectedLga(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#c1c8c2] bg-white text-sm text-[#1a1c1c] focus:outline-none focus:border-[#0a3826]"
                  >
                    {lgaOptions.map((lga) => (
                      <option key={lga} value={lga}>
                        {lga}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Role-Essential Operational Fields */}
              {role === 'farmer' && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                        Estimated Farm Size (Hectares) <span className="text-[#ba1a1a]">*</span>
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        value={farmSizeHectares}
                        onChange={(e) => setFarmSizeHectares(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl border border-[#c1c8c2] bg-white text-sm text-[#1a1c1c]"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                        Community / Village <span className="text-[#717973] font-normal">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={communityOrAddress}
                        onChange={(e) => setCommunityOrAddress(e.target.value)}
                        placeholder={`e.g. ${selectedLga} Agro Cluster`}
                        className="w-full h-11 px-3.5 rounded-xl border border-[#c1c8c2] bg-white text-sm text-[#1a1c1c]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1a1c1c] mb-1.5">
                      Primary Crop(s)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {CROP_CHOICES.map((crop) => {
                        const active = selectedCrops.includes(crop);
                        return (
                          <button
                            key={crop}
                            type="button"
                            onClick={() => toggleItem(crop, selectedCrops, setSelectedCrops)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                              active
                                ? 'bg-[#0a3826] text-white border-[#0a3826]'
                                : 'bg-white text-[#414844] border-[#d2dad5] hover:border-[#0a3826]'
                            }`}
                          >
                            {crop}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {role === 'cooperative' && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                        Approximate Registered Members
                      </label>
                      <input
                        type="number"
                        min="5"
                        value={memberCount}
                        onChange={(e) => setMemberCount(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl border border-[#c1c8c2] bg-white text-sm text-[#1a1c1c]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                        Cluster / Aggregation Hub Address
                      </label>
                      <input
                        type="text"
                        value={communityOrAddress}
                        onChange={(e) => setCommunityOrAddress(e.target.value)}
                        placeholder={`e.g. ${selectedLga} Silo & Co-op House`}
                        className="w-full h-11 px-3.5 rounded-xl border border-[#c1c8c2] bg-white text-sm text-[#1a1c1c]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1a1c1c] mb-1.5">
                      Cluster Focus Commodities
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {CROP_CHOICES.slice(0, 8).map((crop) => {
                        const active = selectedCrops.includes(crop);
                        return (
                          <button
                            key={crop}
                            type="button"
                            onClick={() => toggleItem(crop, selectedCrops, setSelectedCrops)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                              active
                                ? 'bg-[#0a3826] text-white border-[#0a3826]'
                                : 'bg-white text-[#414844] border-[#d2dad5]'
                            }`}
                          >
                            {crop}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {role === 'buyer' && (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                      Off-Taker Business Category
                    </label>
                    <select
                      value={businessType}
                      onChange={(e) => setBusinessType(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-[#c1c8c2] bg-white text-sm text-[#1a1c1c]"
                    >
                      {BUYER_TYPES.map((bt) => (
                        <option key={bt} value={bt}>
                          {bt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1a1c1c] mb-1.5">
                      Primary Commodities Sourced
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {CROP_CHOICES.slice(0, 8).map((crop) => {
                        const active = selectedCrops.includes(crop);
                        return (
                          <button
                            key={crop}
                            type="button"
                            onClick={() => toggleItem(crop, selectedCrops, setSelectedCrops)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                              active
                                ? 'bg-[#0a3826] text-white border-[#0a3826]'
                                : 'bg-white text-[#414844] border-[#d2dad5]'
                            }`}
                          >
                            {crop}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {role === 'supplier' && (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-[#1a1c1c] mb-1.5">
                      Certified Input Categories Supplied
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {SUPPLIER_CATEGORIES.map((cat) => {
                        const active = selectedInputCategories.includes(cat);
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() =>
                              toggleItem(cat, selectedInputCategories, setSelectedInputCategories)
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                              active
                                ? 'bg-[#0a3826] text-white border-[#0a3826]'
                                : 'bg-white text-[#414844] border-[#d2dad5]'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {role === 'transporter' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                      Primary Vehicle Type
                    </label>
                    <select
                      value={vehicleType}
                      onChange={(e) => {
                        setVehicleType(e.target.value);
                        if (e.target.value.includes('Refrigerated')) setIsRefrigerated(true);
                      }}
                      className="w-full h-11 px-3 rounded-xl border border-[#c1c8c2] bg-white text-sm text-[#1a1c1c]"
                    >
                      {VEHICLE_TYPES.map((vt) => (
                        <option key={vt} value={vt}>
                          {vt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                      Primary Haulage Corridor
                    </label>
                    <input
                      type="text"
                      value={corridor}
                      onChange={(e) => setCorridor(e.target.value)}
                      placeholder="e.g. Kano – Kaduna – Lagos"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#c1c8c2] bg-white text-sm text-[#1a1c1c]"
                    />
                  </div>
                </div>
              )}

              {/* NDPA Section 24 Informed Consent */}
              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-[#d2dad5] bg-[#fafbfa] cursor-pointer hover:border-[#0a3826] transition-colors">
                <input
                  type="checkbox"
                  checked={ndpaConsent}
                  onChange={(e) => setNdpaConsent(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#0a3826] shrink-0"
                />
                <span className="text-xs text-[#2d3430] leading-relaxed">
                  <strong className="text-[#012d1d]">NDPA Section 24 Informed Consent:</strong> I authorize AGROW and statutory partner agencies ({meta.agencies}) to verify my compulsory NIN and process my agricultural profile strictly for identity deduplication, agro-advisories, and verified marketplace escrow.
                </span>
              </label>

              {step1Error && (
                <div className="p-3 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-xs font-bold text-[#991b1b] flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">error</span>
                  <span>{step1Error}</span>
                </div>
              )}
            </form>
          ) : (
            <div className="space-y-4">
              {/* Step 2 Summary Strip */}
              <div className="p-3.5 rounded-2xl bg-[#f4f7f5] border border-[#dce4df] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${meta.iconBg} ${meta.iconColor}`}>
                    <span className="material-symbols-outlined text-[18px]">{meta.icon}</span>
                  </div>
                  <div>
                    <div className="font-bold text-[#1a1c1c]">
                      {role === 'farmer' ? fullName : organizationName || fullName}
                    </div>
                    <div className="text-[11px] text-[#414844]">
                      {selectedLga}, {selectedState} • {phoneCheck.formatted || phoneInput}
                    </div>
                  </div>
                </div>
                <div className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-[#cde0d4] text-[#0a3826]">
                  NIN: {ninDigits.slice(0, 3)}••••{ninDigits.slice(-4)}
                </div>
              </div>

              {/* Mobile SMS OTP Verification Card */}
              <div className="p-4 rounded-2xl border border-[#b7d8c3] bg-[#f7fbf8] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#0a3826] text-[20px]">sms</span>
                    <div>
                      <h2 className="font-heading font-bold text-sm text-[#012d1d]">
                        Mobile SMS OTP Verification (NIMC NIDAP)
                      </h2>
                      <p className="text-[11px] text-[#414844]">
                        Confirm phone ownership tied to your compulsory 11-digit NIN for instant Verified tier.
                      </p>
                    </div>
                  </div>
                  {otpVerified && (
                    <span className="inline-flex items-center gap-1 bg-[#dcfce7] text-[#166534] font-bold text-xs px-3 py-1 rounded-full">
                      <span className="material-symbols-outlined text-[15px]">verified</span>
                      <span>SMS OTP Verified</span>
                    </span>
                  )}
                </div>

                {!otpVerified && (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        className="h-10 px-4 rounded-xl bg-[#0a3826] text-white font-bold text-xs hover:bg-[#1b4332] transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">send_to_mobile</span>
                        <span>{generatedOtp ? 'Resend SMS Code' : 'Send 6-Digit SMS Code'}</span>
                      </button>

                      {generatedOtp && (
                        <div className="flex-1 min-w-[220px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#fffbeb] border border-[#fde68a] text-xs text-[#92400e]">
                          <span>
                            Simulated SMS: <strong className="font-mono text-sm tracking-wider">{generatedOtp}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setOtpInput(generatedOtp);
                              setOtpError(null);
                            }}
                            className="font-bold underline hover:text-[#78350f] cursor-pointer"
                          >
                            Auto-Fill
                          </button>
                        </div>
                      )}
                    </div>

                    {generatedOtp && (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpInput}
                          onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="Enter 6-digit OTP"
                          className="flex-1 h-11 px-4 rounded-xl border border-[#b3c2b8] bg-white font-mono text-center tracking-[0.35em] text-base font-bold text-[#1a1c1c]"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyOtp}
                          className="h-11 px-5 rounded-xl bg-[#059669] text-white font-bold text-xs hover:bg-[#047857] transition-colors cursor-pointer"
                        >
                          Verify NIN & Phone
                        </button>
                      </div>
                    )}

                    {otpError && (
                      <p className="text-xs font-bold text-[#ba1a1a]">{otpError}</p>
                    )}
                  </>
                )}
              </div>

              {/* Role-Specific Optional Agency Credentials */}
              <div className="p-4 rounded-2xl border border-[#e2e8e4] bg-white space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading font-bold text-sm text-[#1a1c1c]">
                    Optional Agency & Operational Credentials
                  </h3>
                  <span className="text-[10px] font-bold text-[#717973] uppercase">Enhances Agency Tier</span>
                </div>

                {role === 'farmer' ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                          Farm Name
                        </label>
                        <input
                          type="text"
                          value={farmName}
                          onChange={(e) => setFarmName(e.target.value)}
                          placeholder={`${selectedLga} Holding`}
                          className="w-full h-11 px-3 rounded-xl border border-[#c1c8c2] text-xs text-[#1a1c1c]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                          Land Tenure
                        </label>
                        <select
                          value={tenureType}
                          onChange={(e) => setTenureType(e.target.value as Farm['tenureType'])}
                          className="w-full h-11 px-3 rounded-xl border border-[#c1c8c2] text-xs text-[#1a1c1c] bg-white"
                        >
                          {TENURE_OPTIONS.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                          Water / Irrigation
                        </label>
                        <select
                          value={irrigationType}
                          onChange={(e) => setIrrigationType(e.target.value as Farm['irrigationType'])}
                          className="w-full h-11 px-3 rounded-xl border border-[#c1c8c2] text-xs text-[#1a1c1c] bg-white"
                        >
                          {IRRIGATION_OPTIONS.map((irr) => (
                            <option key={irr} value={irr}>
                              {irr}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Optional Live GPS Pin */}
                    <div className="p-3 rounded-xl bg-[#f8faf9] border border-[#dce4df] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="text-xs">
                        <div className="font-bold text-[#012d1d] flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px] text-[#059669]">my_location</span>
                          <span>Capture Live Farm GPS Pin (NASRDA)</span>
                        </div>
                        <p className="text-[11px] text-[#414844] mt-0.5">
                          {gpsNotice || 'Optional: capture your real-time device location if currently on your farmland.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={gpsCapturing}
                        onClick={handleCaptureGps}
                        className="h-10 px-4 rounded-xl bg-[#e7f5e8] border border-[#b7d8c3] text-[#0a3826] font-bold text-xs hover:bg-[#d5ecd7] shrink-0 cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <span className={`material-symbols-outlined text-[16px] ${gpsCapturing ? 'animate-spin' : ''}`}>
                          {gpsCapturing ? 'sync' : gpsFix ? 'check_circle' : 'gps_fixed'}
                        </span>
                        <span>{gpsFix ? 'GPS Locked ✓' : gpsCapturing ? 'Locating...' : 'Capture GPS'}</span>
                      </button>
                    </div>
                  </div>
                ) : role === 'transporter' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                        Vehicle License Plate
                      </label>
                      <input
                        type="text"
                        value={licensePlate}
                        onChange={(e) => setLicensePlate(e.target.value)}
                        placeholder="e.g. KANO-442-XA"
                        className="w-full h-11 px-3 rounded-xl border border-[#c1c8c2] text-xs font-mono uppercase text-[#1a1c1c]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                        FRSC Haulage / CAC Permit ID
                      </label>
                      <input
                        type="text"
                        value={accreditationNumber}
                        onChange={(e) => setAccreditationNumber(e.target.value)}
                        placeholder="e.g. FRSC-HG-99210"
                        className="w-full h-11 px-3 rounded-xl border border-[#c1c8c2] text-xs font-mono text-[#1a1c1c]"
                      />
                    </div>
                    <label className="sm:col-span-2 flex items-center gap-2.5 text-xs font-bold text-[#1a1c1c] cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={isRefrigerated}
                        onChange={(e) => setIsRefrigerated(e.target.checked)}
                        className="w-4 h-4 accent-[#0a3826]"
                      />
                      <span>Fleet includes refrigerated (cold-chain) reefer vehicles for perishables (NiMet telemetry ready)</span>
                    </label>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                        {role === 'supplier'
                          ? 'CAC / NASC / NAFDAC Accreditation ID'
                          : role === 'cooperative'
                          ? 'CAC / State Cooperative Reg. Number'
                          : 'CAC RC Number / Export License'}
                      </label>
                      <input
                        type="text"
                        value={accreditationNumber}
                        onChange={(e) => setAccreditationNumber(e.target.value)}
                        placeholder={role === 'supplier' ? 'e.g. NASC-DL-2026-41' : 'e.g. RC-883412'}
                        className="w-full h-11 px-3 rounded-xl border border-[#c1c8c2] text-xs font-mono text-[#1a1c1c]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                        Office / Warehouse Street Address
                      </label>
                      <input
                        type="text"
                        value={communityOrAddress}
                        onChange={(e) => setCommunityOrAddress(e.target.value)}
                        placeholder={`e.g. Market Road, ${selectedLga}`}
                        className="w-full h-11 px-3 rounded-xl border border-[#c1c8c2] text-xs text-[#1a1c1c]"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-6 sm:px-8 py-4 border-t border-[#e8eeea] bg-white shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {step === 1 ? (
            <>
              <div className="text-xs text-[#414844]">
                <span className="font-bold text-[#012d1d]">Step 1 of 2:</span> Compulsory NIN &amp; NDPA consent required to continue.
              </div>
              <button
                type="submit"
                form="participant-step1-form"
                className="h-12 px-6 bg-[#0a3826] text-white font-heading font-bold text-sm rounded-xl flex items-center justify-center gap-2 hover:bg-[#1b4332] active:scale-95 transition-all shadow-md cursor-pointer"
              >
                <span>Continue to SMS Verification</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleFinishRegistration(false)}
                className="h-11 px-4 rounded-xl border border-[#c1c8c2] text-[#414844] font-bold text-xs hover:bg-[#f3f5f4] transition-colors cursor-pointer"
              >
                Finish as Provisional &amp; Verify SMS Later
              </button>
              <button
                type="button"
                disabled={isSubmitting || !otpVerified}
                onClick={() => handleFinishRegistration(true)}
                className={`h-12 px-6 font-heading font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-all shadow-md ${
                  otpVerified
                    ? 'bg-[#0a3826] text-white hover:bg-[#1b4332] active:scale-95 cursor-pointer'
                    : 'bg-[#d8e0dc] text-[#717973] cursor-not-allowed'
                }`}
              >
                <span>{otpVerified ? 'Complete Verified Enrollment' : 'Verify SMS Code Above to Complete'}</span>
                <span className="material-symbols-outlined text-[18px]">verified_user</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
