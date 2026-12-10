import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { AgroAppLogo } from '../../components/common/AgroAppLogo';

interface IdentityVerificationProps {
  onComplete: () => void;
  onSkip: () => void;
}

function generateVerificationOtp(nin: string, phone: string): string {
  const seed = `${nin}${phone}`.replace(/\D/g, '');
  let hash = 513842;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 900000;
  }
  return String(100000 + hash);
}

export const IdentityVerification: React.FC<IdentityVerificationProps> = ({ onComplete, onSkip }) => {
  const { user, updateUser } = useAuth();
  const {
    registryFarmers,
    activeDemoFarmerId,
    updateFarmerVerification,
    updateUserStatus,
    emitTelemetryEvent,
    addAuditLog,
  } = useApp();

  const activeFarmer =
    registryFarmers.find((f) => f.id === activeDemoFarmerId) ||
    registryFarmers.find((f) => user?.nin && f.nin === user.nin) ||
    registryFarmers[0];

  const [ninNumber, setNinNumber] = useState(
    (user?.nin || (user?.role === 'farmer' ? activeFarmer?.nin : '') || '').replace(/\D/g, '').slice(0, 11)
  );
  const [cacNumber, setCacNumber] = useState(user?.accreditationNumber || user?.cacNumber || '');
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpConfirmed, setOtpConfirmed] = useState(Boolean(user?.ninVerifiedViaOtp));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const ninDigits = ninNumber.replace(/\D/g, '');
  const ninValid = /^\d{11}$/.test(ninDigits);

  const handleSendOtp = () => {
    setErrorMessage(null);
    if (!ninValid) {
      setErrorMessage('Enter a valid compulsory 11-digit NIN before requesting SMS verification.');
      return;
    }
    const code = generateVerificationOtp(ninDigits, user?.phone || '');
    setGeneratedOtp(code);
    setOtpConfirmed(false);
  };

  const handleConfirmOtp = () => {
    setErrorMessage(null);
    if (!generatedOtp) {
      setErrorMessage('Send the 6-digit SMS code first.');
      return;
    }
    if (otpInput.replace(/\D/g, '') !== generatedOtp) {
      setErrorMessage('Entered 6-digit code does not match the simulated SMS OTP.');
      return;
    }
    setOtpConfirmed(true);
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!ninValid) {
      setErrorMessage('A compulsory 11-digit NIN is required to complete verification.');
      return;
    }
    if (!otpConfirmed) {
      setErrorMessage('Please confirm the 6-digit SMS OTP sent to your registered phone.');
      return;
    }

    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      updateUser({
        verificationStatus: 'verified',
        nin: ninDigits,
        cacNumber: cacNumber.trim() || undefined,
        accreditationNumber: cacNumber.trim() || undefined,
        ninVerifiedViaOtp: true,
        onboardingTier: 'verified',
      });
      if (user) {
        updateUserStatus(user.id, {
          verificationStatus: 'verified',
          nin: ninDigits,
          cacNumber: cacNumber.trim() || undefined,
          accreditationNumber: cacNumber.trim() || undefined,
          ninVerifiedViaOtp: true,
          onboardingTier: 'verified',
        });
      }
      if (user?.role === 'farmer' && activeFarmer) {
        updateFarmerVerification(
          activeFarmer.id,
          'Verified',
          `Compulsory NIN (${ninDigits.slice(0, 3)}****${ninDigits.slice(-4)}) confirmed via mobile SMS OTP.`,
          'NIMC NIDAP SMS-OTP Self-Service'
        );
      }
      const actorType =
        user?.role === 'cooperative' ||
        user?.role === 'buyer' ||
        user?.role === 'supplier' ||
        user?.role === 'transporter'
          ? user.role
          : 'farmer';
      emitTelemetryEvent({
        actorType,
        actorName: user?.name || activeFarmer?.fullName || 'Participant',
        state: user?.state || activeFarmer?.state || 'Kaduna State',
        targetAgency: 'nimc',
        eventType: 'NIN_OTP_VERIFIED',
        summary: `Upgraded ${user?.name || 'participant'} from Provisional to Verified via compulsory NIN (${ninDigits.slice(0, 3)}****${ninDigits.slice(-4)}) & SMS OTP.`,
        metadata: { ninMasked: `${ninDigits.slice(0, 3)}****${ninDigits.slice(-4)}`, otpConfirmed: true },
        status: 'nominal',
      });
      addAuditLog(
        user?.name || 'Participant',
        user?.role || 'farmer',
        'NIN_OTP_UPGRADE',
        `Completed SMS OTP verification for NIN ${ninDigits.slice(0, 3)}****${ninDigits.slice(-4)}`
      );
      onComplete();
    }, 650);
  };

  return (
    <div className="min-h-screen bg-[#f9f9f9] flex flex-col justify-between p-4 sm:p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#c1c8c2]">
        <AgroAppLogo variant="light" size="sm" subtitle="NIN & SMS OTP Verification" />
        <button
          type="button"
          onClick={onSkip}
          className="text-xs font-bold text-[#717973] hover:text-[#012d1d] hover:underline cursor-pointer shrink-0"
        >
          Back to Dashboard →
        </button>
      </div>

      <div className="my-auto py-6 space-y-5">
        <div className="bg-[#1b4332] text-white p-4 rounded-2xl flex items-center gap-3 shadow-md">
          <div className="p-3 bg-[#012d1d] rounded-xl text-[#c1ecd4]">
            <span className="material-symbols-outlined text-[28px]">verified_user</span>
          </div>
          <div>
            <h2 className="font-heading font-bold text-base">NIMC NIDAP Identity Upgrade</h2>
            <p className="text-xs text-[#86af99]">
              Confirm your compulsory 11-digit NIN with a 6-digit SMS OTP to upgrade from Provisional to full Verified status.
            </p>
          </div>
        </div>

        <form onSubmit={handleVerify} className="space-y-4 bg-white p-5 rounded-2xl border border-[#dce4df] shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                Compulsory 11-Digit NIN <span className="text-[#ba1a1a]">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={11}
                value={ninNumber}
                onChange={(e) => {
                  setNinNumber(e.target.value.replace(/\D/g, '').slice(0, 11));
                  setOtpConfirmed(false);
                }}
                placeholder="11-digit NIN"
                className="w-full h-11 px-3 rounded-xl border border-[#b3c2b8] bg-white text-sm font-mono tracking-wider text-[#1a1c1c]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                CAC / NASC / Accreditation ID (Optional)
              </label>
              <input
                type="text"
                value={cacNumber}
                onChange={(e) => setCacNumber(e.target.value)}
                placeholder="RC-XXXXXX or NASC-ID"
                className="w-full h-11 px-3 rounded-xl border border-[#b3c2b8] bg-white text-xs font-mono text-[#1a1c1c]"
              />
            </div>
          </div>

          {/* SMS OTP Box */}
          <div className="p-4 rounded-xl bg-[#f7fbf8] border border-[#cde0d4] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs">
                <div className="font-bold text-[#012d1d]">
                  SMS Verification to {user?.phone || 'Registered Mobile'}
                </div>
                <div className="text-[11px] text-[#414844]">
                  No camera or fingerprint scanner required — verify via 6-digit SMS OTP.
                </div>
              </div>
              {otpConfirmed && (
                <span className="px-2.5 py-1 rounded-full bg-[#dcfce7] text-[#166534] text-xs font-bold">
                  OTP Verified ✓
                </span>
              )}
            </div>

            {!otpConfirmed && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    className="h-10 px-4 rounded-xl bg-[#0a3826] text-white font-bold text-xs hover:bg-[#1b4332] cursor-pointer"
                  >
                    {generatedOtp ? 'Resend SMS Code' : 'Send 6-Digit SMS Code'}
                  </button>

                  {generatedOtp && (
                    <div className="flex-1 min-w-[200px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#fffbeb] border border-[#fde68a] text-xs text-[#92400e]">
                      <span>
                        Demo SMS: <strong className="font-mono text-sm">{generatedOtp}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setOtpInput(generatedOtp)}
                        className="font-bold underline cursor-pointer"
                      >
                        Auto-Fill
                      </button>
                    </div>
                  )}
                </div>

                {generatedOtp && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="6-digit OTP"
                      className="flex-1 h-11 px-3 rounded-xl border border-[#b3c2b8] bg-white font-mono text-center tracking-[0.3em] font-bold text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleConfirmOtp}
                      className="h-11 px-4 rounded-xl bg-[#059669] text-white font-bold text-xs hover:bg-[#047857] cursor-pointer"
                    >
                      Verify Code
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {errorMessage && (
            <div className="p-3 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-xs font-bold text-[#991b1b]">
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={isVerifying}
            className="w-full h-12 bg-[#012d1d] text-white font-heading font-bold text-sm rounded-xl flex items-center justify-center gap-2 hover:bg-[#1b4332] active:scale-95 transition-all shadow-md cursor-pointer"
          >
            {isVerifying ? (
              <>
                <span className="material-symbols-outlined animate-spin text-[18px]">sync</span>
                <span>Confirming with NIMC NIDAP...</span>
              </>
            ) : (
              <>
                <span>Complete Verified Status</span>
                <span className="material-symbols-outlined text-[18px]">security</span>
              </>
            )}
          </button>
        </form>
      </div>

      <div className="text-center text-[11px] text-[#717973] border-t border-[#c1c8c2] pt-3">
        Encrypted verification powered by NIMC NIDAP &amp; NDPA Section 24 Agricultural Identity System.
      </div>
    </div>
  );
};
