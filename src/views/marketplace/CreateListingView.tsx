import React, { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { Listing, ListingType, NonGovParticipantRole } from '../../types';
import {
  ROLE_MARKETPLACE_PROFILES,
  evaluateListingPrice,
} from '../../data/nbsMarketData';

const NON_GOV_ROLES: NonGovParticipantRole[] = [
  'farmer',
  'cooperative',
  'buyer',
  'supplier',
  'transporter',
];

export const CreateListingView: React.FC = () => {
  const { user } = useAuth();
  const { createListing, nbsBenchmarks, setActiveView } = useApp();

  const participantRole: NonGovParticipantRole = NON_GOV_ROLES.includes(
    user.role as NonGovParticipantRole
  )
    ? (user.role as NonGovParticipantRole)
    : 'farmer';

  const profile = ROLE_MARKETPLACE_PROFILES[participantRole];
  const defaultOption = profile.allowedCreateTypes[0];

  const [selectedType, setSelectedType] = useState<ListingType>(defaultOption.type);
  const [formData, setFormData] = useState({
    title: '',
    cropType:
      participantRole === 'supplier'
        ? 'NPK Fertilizer'
        : participantRole === 'transporter'
        ? 'Dry Haulage'
        : 'Maize',
    category: defaultOption.category as Listing['category'],
    price:
      participantRole === 'supplier'
        ? 32000
        : participantRole === 'transporter'
        ? 42000
        : 18500,
    unit: defaultOption.defaultUnit,
    availableQuantity: participantRole === 'transporter' ? 30 : 100,
    minOrder: participantRole === 'transporter' ? 5 : 5,
    locationState: user.state || 'Kaduna State',
    locationLga: user.lga || 'Central',
    description: '',
    moistureContent: '12.5%',
    grade:
      participantRole === 'supplier'
        ? 'NAFDAC / NASC Verified'
        : participantRole === 'transporter'
        ? 'GPS & NIHSA Cleared'
        : 'Grade A Commercial',
    serviceSpecs: '',
    corridor:
      participantRole === 'transporter' || participantRole === 'buyer'
        ? `${user.state || 'Kaduna State'} → Lagos State`
        : '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const liveNbsEvaluation = useMemo(
    () =>
      evaluateListingPrice(
        Number(formData.price) || 0,
        `${formData.cropType} ${formData.title}`,
        formData.category,
        formData.unit,
        nbsBenchmarks
      ),
    [formData.price, formData.cropType, formData.title, formData.category, formData.unit, nbsBenchmarks]
  );

  const handleSelectOfferType = (opt: (typeof profile.allowedCreateTypes)[number]) => {
    setSelectedType(opt.type);
    const defaultCrop =
      opt.type === 'inputs'
        ? 'NPK Fertilizer'
        : opt.type === 'freight_slot'
        ? 'Dry Haulage'
        : opt.type === 'service'
        ? participantRole === 'supplier'
          ? 'Soil Testing'
          : participantRole === 'cooperative'
          ? 'Cold Storage'
          : 'Tractor Ploughing'
        : 'Maize';

    const matched = evaluateListingPrice(
      0,
      defaultCrop,
      opt.category,
      opt.defaultUnit,
      nbsBenchmarks
    ).benchmark;

    setFormData((prev) => ({
      ...prev,
      category: opt.category,
      unit: opt.defaultUnit,
      cropType: defaultCrop,
      price: matched?.nbsBenchmarkNaira ?? prev.price,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    setTimeout(() => {
      createListing({
        title: formData.title || `${formData.cropType} (${formData.unit})`,
        cropType: formData.cropType,
        category: formData.category,
        listingType: selectedType,
        price: Number(formData.price),
        unit: formData.unit,
        availableQuantity: Number(formData.availableQuantity),
        minOrder: Number(formData.minOrder),
        locationState: formData.locationState,
        locationLga: formData.locationLga,
        description:
          formData.description ||
          `${profile.role.toUpperCase()} verified ${selectedType.replace('_', ' ')} offering on AGROW.`,
        sellerId: user.id,
        sellerName: user.companyName || user.name,
        sellerRole: user.role,
        sellerVerified: user.verificationStatus === 'verified',
        rating: 4.9,
        moistureContent:
          selectedType === 'produce' || selectedType === 'rfq' ? formData.moistureContent : undefined,
        grade: formData.grade,
        serviceSpecs: formData.serviceSpecs || undefined,
        corridor: formData.corridor || undefined,
        nbsBenchmarkId: liveNbsEvaluation.benchmark?.id,
      });

      setIsSubmitting(false);
      setActiveView('marketplace');
    }, 350);
  };

  const nbsStatusTone =
    liveNbsEvaluation.status === 'flagged'
      ? 'bg-[#FEF2F2] border-red-200 text-[#B91C1C]'
      : liveNbsEvaluation.status === 'watchlist'
      ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
      : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]';

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-[#DCE3DE] p-5 sm:p-6 space-y-5 shadow-xs">
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E7ECE8]">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#047857]">
            {participantRole.toUpperCase()} Supply &amp; Service Desk · NBS Monitored
          </div>
          <h1 className="font-heading font-bold text-xl text-[#012d1d] mt-0.5">
            {profile.supplyCtaLabel}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setActiveView('marketplace')}
          className="text-xs font-bold text-[#5D6E65] hover:text-[#012d1d] cursor-pointer"
        >
          Cancel
        </button>
      </div>

      {/* Role-Specific Offering Selector */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-[#1E2922]">
          Select Offering Type for {participantRole.toUpperCase()}
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {profile.allowedCreateTypes.map((opt) => {
            const active = selectedType === opt.type;
            return (
              <button
                key={opt.type}
                type="button"
                onClick={() => handleSelectOfferType(opt)}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#012d1d] text-white border-[#012d1d]'
                    : 'bg-[#F8FAF8] text-[#061811] border-[#DCE3DE] hover:border-[#012d1d]'
                }`}
              >
                <div className="font-heading font-bold text-xs">{opt.label}</div>
                <div className={`text-[11px] mt-0.5 ${active ? 'text-[#c1ecd4]' : 'text-[#5D6E65]'}`}>
                  {opt.helper}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <label className="block font-bold text-[#1a1c1c] mb-1">Listing / Service Title</label>
          <input
            type="text"
            required
            placeholder={
              selectedType === 'service'
                ? 'e.g. 4WD Tractor Ploughing or Lab Soil Testing Package'
                : selectedType === 'freight_slot'
                ? 'e.g. 30-Ton Grain Flatbed Kaduna → Lagos'
                : selectedType === 'rfq'
                ? 'e.g. Guaranteed Off-Take RFQ: Grade A White Maize (200 MT)'
                : 'e.g. Dry Yellow Maize (2026 Harvest) or Certified NPK 20:10:10'
            }
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="w-full h-10 px-3 rounded-lg border border-[#DCE3DE] focus:outline-none focus:border-[#012d1d]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-[#1a1c1c] mb-1">Marketplace Category</label>
            <select
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value as Listing['category'] })
              }
              className="w-full h-10 px-3 rounded-lg border border-[#DCE3DE] bg-white font-semibold"
            >
              <option value="Grains">Grains (Maize, Rice, Soybeans)</option>
              <option value="Tubers">Tubers (Yam, Cassava)</option>
              <option value="Vegetables">Vegetables (Tomatoes, Peppers)</option>
              <option value="Inputs">Inputs (Fertilizer, Seeds, Chemicals)</option>
              <option value="Processed">Processed Commodities</option>
              <option value="Services">Agro-Services (Tractor, Soil Lab, Storage)</option>
              <option value="Logistics">Freight &amp; Cold-Chain Logistics</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-[#1a1c1c] mb-1">
              {selectedType === 'service' || selectedType === 'freight_slot'
                ? 'Service / Fleet Type'
                : 'Specific Commodity / Input'}
            </label>
            <input
              type="text"
              required
              value={formData.cropType}
              onChange={(e) => setFormData({ ...formData, cropType: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#DCE3DE]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-bold text-[#1a1c1c] mb-1">Rate / Price per Unit (₦)</label>
            <input
              type="number"
              required
              min={100}
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
              className="w-full h-10 px-3 rounded-lg border border-[#DCE3DE] font-mono tabular-nums"
            />
          </div>

          <div>
            <label className="block font-bold text-[#1a1c1c] mb-1">Pricing Unit</label>
            <select
              value={formData.unit}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#DCE3DE] bg-white font-semibold"
            >
              <option value="50kg bag">50kg bag</option>
              <option value="tonne">tonne (MT)</option>
              <option value="bag">bag</option>
              <option value="basket">basket / crate</option>
              <option value="10kg pack">10kg pack</option>
              <option value="hectare">hectare</option>
              <option value="sample">sample</option>
              <option value="crate/week">crate/week</option>
              <option value="trip">trip</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-[#1a1c1c] mb-1">
              {selectedType === 'rfq' ? 'Target Volume' : 'Available Capacity / Qty'}
            </label>
            <input
              type="number"
              required
              min={1}
              value={formData.availableQuantity}
              onChange={(e) =>
                setFormData({ ...formData, availableQuantity: Number(e.target.value) })
              }
              className="w-full h-10 px-3 rounded-lg border border-[#DCE3DE] font-mono tabular-nums"
            />
          </div>
        </div>

        {/* Real-Time NBS Benchmark Surveillance Evaluator */}
        {liveNbsEvaluation.benchmark && (
          <div className={`p-3.5 rounded-xl border space-y-1.5 ${nbsStatusTone}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-heading font-bold text-xs">
                NBS Benchmark Check: {liveNbsEvaluation.label}
              </div>
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    price: liveNbsEvaluation.benchmark!.nbsBenchmarkNaira,
                  }))
                }
                className="underline font-bold text-[11px] cursor-pointer"
              >
                Use NBS Midpoint (₦{liveNbsEvaluation.benchmark.nbsBenchmarkNaira.toLocaleString()})
              </button>
            </div>
            <div className="text-[11px] font-mono tabular-nums">
              {liveNbsEvaluation.benchmark.commodityOrService} · Reference: ₦
              {liveNbsEvaluation.benchmark.nbsBenchmarkNaira.toLocaleString()}/
              {liveNbsEvaluation.benchmark.unit} · Fair Band: ₦
              {liveNbsEvaluation.benchmark.minFairNaira.toLocaleString()}–₦
              {liveNbsEvaluation.benchmark.maxFairNaira.toLocaleString()} · Your Variance:{' '}
              {liveNbsEvaluation.deviationPercent > 0
                ? `+${liveNbsEvaluation.deviationPercent}%`
                : `${liveNbsEvaluation.deviationPercent}%`}
            </div>
            {liveNbsEvaluation.status === 'flagged' && (
              <div className="text-[11px]">
                Variances beyond ±20% automatically notify BOA &amp; NITDA price surveillance for fairness review.
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-[#1a1c1c] mb-1">State</label>
            <input
              type="text"
              required
              value={formData.locationState}
              onChange={(e) => setFormData({ ...formData, locationState: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#DCE3DE]"
            />
          </div>

          <div>
            <label className="block font-bold text-[#1a1c1c] mb-1">Minimum Order / Booking</label>
            <input
              type="number"
              required
              min={1}
              value={formData.minOrder}
              onChange={(e) => setFormData({ ...formData, minOrder: Number(e.target.value) })}
              className="w-full h-10 px-3 rounded-lg border border-[#DCE3DE] font-mono tabular-nums"
            />
          </div>
        </div>

        {(selectedType === 'service' || selectedType === 'freight_slot' || selectedType === 'rfq') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#1a1c1c] mb-1">
                {selectedType === 'freight_slot' || selectedType === 'rfq'
                  ? 'Corridor / Delivery Route'
                  : 'Equipment / Service Specification'}
              </label>
              <input
                type="text"
                placeholder={
                  selectedType === 'freight_slot'
                    ? 'e.g. Kaduna → Lagos'
                    : 'e.g. 75HP Tractor + Operator'
                }
                value={selectedType === 'freight_slot' || selectedType === 'rfq' ? formData.corridor : formData.serviceSpecs}
                onChange={(e) =>
                  setFormData(
                    selectedType === 'freight_slot' || selectedType === 'rfq'
                      ? { ...formData, corridor: e.target.value }
                      : { ...formData, serviceSpecs: e.target.value }
                  )
                }
                className="w-full h-10 px-3 rounded-lg border border-[#DCE3DE]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#1a1c1c] mb-1">Quality / Compliance Tag</label>
              <input
                type="text"
                value={formData.grade}
                onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#DCE3DE]"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block font-bold text-[#1a1c1c] mb-1">Detailed Terms &amp; Description</label>
          <textarea
            rows={3}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Describe quality standards, turnaround window, delivery/pickup point, or certification..."
            className="w-full p-3 rounded-lg border border-[#DCE3DE]"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-11 bg-[#012d1d] text-white font-heading font-bold text-sm rounded-xl hover:bg-[#1b4332] transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          {isSubmitting ? (
            <span>Publishing to AGROW Market &amp; NBS Ledger...</span>
          ) : (
            <>
              <span className="material-symbols-outlined text-[18px]">publish</span>
              <span>Publish to Role Marketplace</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};
