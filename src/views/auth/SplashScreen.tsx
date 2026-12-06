import React, { useEffect, useRef, useState } from 'react';
import { Language, UserRole } from '../../types';
import { useApp } from '../../context/AppContext';

interface SplashScreenProps {
  onGetStarted: () => void;
  onLogin?: (role?: UserRole) => void;
}

interface PanoramicSlide {
  id: string;
  index: string;
  shortTitle: string;
  headline: string;
  problemSolved: string;
  agrowPillar: string;
  imageUrl: string;
  imageAlt: string;
}

interface ValueChainProblem {
  id: string;
  index: string;
  bottleneckTitle: string;
  bottleneckSummary: string;
  solutionTitle: string;
  solutionDetail: string;
  outcomeMetric: string;
  outcomeLabel: string;
  pipelineSteps: [string, string, string, string];
}

const PANORAMIC_SLIDES: PanoramicSlide[] = [
  {
    id: 'production',
    index: '01',
    shortTitle: 'Producer Organization',
    headline: 'Organizing Smallholders into Bankable Value-Chain Clusters',
    problemSolved:
      'Overcomes production fragmentation and data asymmetry by establishing verified farmer profiles, plot mapping, and transparent access to certified inputs and technical extension.',
    agrowPillar: 'AGROW Component 2 · Modernizing Smallholder Production',
    imageUrl: '/images/african_agritech_tablet_1791954606275.jpg',
    imageAlt: 'Field extension agent capturing smallholder production records on a digital tablet',
  },
  {
    id: 'preservation',
    index: '02',
    shortTitle: 'Post-Harvest Protection',
    headline: 'Integrated Storage, Loss Reduction & Quality Preservation',
    problemSolved:
      'Tackles severe harvest losses across grains, roots, tubers, and perishables through multi-scale storage infrastructure, solar cooling facilities, and standardized quality grading.',
    agrowPillar: 'Value-Chain Protection · Reducing Post-Harvest Loss',
    imageUrl: '/images/african_smart_greenhouse_1791954607562.jpg',
    imageAlt: 'Agricultural aggregation and storage facilities preserving crop quality post-harvest',
  },
  {
    id: 'market-linkage',
    index: '03',
    shortTitle: 'Commercial Off-Take',
    headline: 'Cooperative Aggregation & Guaranteed Commercial Off-Take',
    problemSolved:
      'Eliminates predatory middleman discounting and transit delays by directly linking cooperative clusters to commercial food processors, structured warehouses, and secure settlement.',
    agrowPillar: 'Commercial Value Chains · Structured Market Access',
    imageUrl: '/images/african_digital_market_1791954607959.jpg',
    imageAlt: 'Nigerian agricultural commodities market integrated with cooperative warehouse receipts',
  },
  {
    id: 'resilience',
    index: '04',
    shortTitle: 'Resilience & Inclusion',
    headline: 'Data-Driven Climate Resilience & Universal Rural Access',
    problemSolved:
      'Shields producers against weather shocks and pest outbreaks while guaranteeing rural, women, and low-literacy farmers full access through multi-channel digital tools and offline USSD *347*88#.',
    agrowPillar: 'AGROW Component 2.2 · Digital Ecosystem & Inclusion Safeguards',
    imageUrl: '/images/african_drone_farming_1791954607666.jpg',
    imageAlt: 'Precision agricultural drone monitoring crop canopy health across smallholder plots',
  },
];

const VALUE_CHAIN_PROBLEMS: ValueChainProblem[] = [
  {
    id: 'fragmented-production',
    index: '01',
    bottleneckTitle: 'Data Asymmetry & Production Fragmentation',
    bottleneckSummary:
      'Dispersed, undocumented smallholders and fragmented data systems hinder extension delivery, input traceability, and effective sector-wide planning.',
    solutionTitle: 'Unified Digital Infrastructure for Smallholder Identification',
    solutionDetail:
      'Establishes a single, verified operational record for producers and farming assets, enabling targeted input support, extension deployment, and verifiable production forecasting for public and private partners.',
    outcomeMetric: '36 + FCT',
    outcomeLabel: 'National Federation Coverage',
    pipelineSteps: ['Producer ID', 'Asset Mapping', 'Extension Link', 'Input Access'],
  },
  {
    id: 'postharvest-loss',
    index: '02',
    bottleneckTitle: 'Severe Post-Harvest Losses & Distressed Selling',
    bottleneckSummary:
      'Inadequate aggregation facilities and missing primary storage force smallholders to sell at distressed prices during harvest peaks, losing up to 40% of their crop value.',
    solutionTitle: 'Decentralized Aggregation, Quality Grading & Storage',
    solutionDetail:
      'Combines cooperative bulking centers, community grain storage, and specialized cooling rooms for perishables, giving farmers the holding capacity and quality certification needed to command fair market rates.',
    outcomeMetric: 'Loss Cut',
    outcomeLabel: 'Preserved Crop Quality & Margins',
    pipelineSteps: ['Harvest Intake', 'Quality Grading', 'Certified Storage', 'Warehouse Receipts'],
  },
  {
    id: 'market-friction',
    index: '03',
    bottleneckTitle: 'Logistics Friction & Opaque Farmgate Off-Take',
    bottleneckSummary:
      'Unreliable haulage networks, uncoordinated transport, and delayed buyer payments erode farmer profitability and discourage private commercial investments.',
    solutionTitle: 'Connected Logistics Haulage & Guaranteed Contract Settlement',
    solutionDetail:
      'Directly connects cooperative bulk volumes with verified hauliers and institutional buyers, standardizing dispatch manifests and locking in automated, secure settlement upon certified delivery.',
    outcomeMetric: 'Direct Off-Take',
    outcomeLabel: 'Farmgate to Industrial Processors',
    pipelineSteps: ['Bulk Contract', 'Fleet Dispatch', 'Intake Verification', 'Escrow Payout'],
  },
  {
    id: 'climate-exclusion',
    index: '04',
    bottleneckTitle: 'Climate Vulnerability & Rural Marginalization',
    bottleneckSummary:
      'Increasing climate volatility, unexpected pest outbreaks, and digital connectivity barriers leave rural farmers vulnerable to catastrophic crop failures and debt traps.',
    solutionTitle: 'Resilient Climate Intelligence & Multi-Channel Inclusion',
    solutionDetail:
      'Integrates localized seasonal forecasts, pest surveillance alerts, and agricultural credit access into accessible formats—including web portals, automated SMS, and feature-phone USSD *347*88# in major Nigerian languages.',
    outcomeMetric: '4 Languages',
    outcomeLabel: 'Full Rural & Offline Reach',
    pipelineSteps: ['Climate Intelligence', 'Risk Advisory', 'Multi-Channel Dispatch', 'Credit Underwriting'],
  },
];

const AGROW_PILLARS = [
  {
    number: '01',
    spanClass: 'lg:col-span-2',
    title: 'Strengthening Smallholder Production & Input Systems',
    subtitle: 'AGROW Core Mandate · Public Infrastructure Modernization',
    body: 'Overcomes foundational agricultural constraints by formalizing farmer identity, mapping production clusters, certifying input distribution, and providing verified production data for targeted sector interventions.',
    metrics: [
      { value: 'Verified Producers', label: 'Comprehensive National Database' },
      { value: 'Cluster Mapping', label: 'Cross-State Production Corridors' },
    ],
  },
  {
    number: '02',
    spanClass: 'lg:col-span-1',
    title: 'Post-Harvest Loss Mitigation',
    subtitle: 'Preserving Harvest Value',
    body: 'Tackles crop spoilage across grains, tubers, and perishables through multi-tier storage, localized preservation facilities, and standardized commodity grading.',
    metrics: [{ value: 'Multi-Commodity', label: 'Grains, Tubers & Perishables' }],
  },
  {
    number: '03',
    spanClass: 'lg:col-span-1',
    title: 'Inclusion & Equity Safeguards',
    subtitle: 'Universal Agricultural Access',
    body: 'Ensures women, youth, and low-literacy smallholders participate equally in value-chain opportunities through feature-phone USSD (*347*88#), local language support, and ESF social safeguards.',
    metrics: [{ value: '*347*88#', label: 'Zero Smallholder Left Behind' }],
  },
  {
    number: '04',
    spanClass: 'lg:col-span-2',
    title: 'Digital Agricultural Ecosystem & Commercial Market Integration',
    subtitle: 'AGROW Component 2.2 · Interoperable Federal Architecture',
    body: 'Builds an open, secure digital agriculture architecture connecting 8 key value-chain actor groups—Farmers, Cooperatives, Off-Takers, Transporters, Input Suppliers, Extension Agents, State ADPs, and Federal Regulators—under robust data governance and environmental-social frameworks.',
    metrics: [
      { value: '8 Portals', label: 'End-to-End Value-Chain Coordination' },
      { value: 'ESF & DPIA', label: 'Data Privacy & Farmer Protection' },
    ],
  },
];

const LOCALIZED_HERO: Record<
  Language,
  {
    headline: string;
    subtitle: string;
    cta: string;
    secondaryCta: string;
  }
> = {
  en: {
    headline: "Transforming Nigeria's agricultural value chains into structured, commercial ecosystems.",
    subtitle:
      "Built to advance the Federal Ministry of Agriculture and Food Security's AGROW project by overcoming structural production constraints, cutting post-harvest losses, organizing smallholder aggregation, and connecting farmers with commercial off-takers across the federation.",
    cta: 'Get Started',
    secondaryCta: 'Explore Value-Chain Solutions',
  },
  ha: {
    headline: 'Sauya tsarin darajar aikin gona na Najeriya don dorewar kasuwanci da samar da abinci.',
    subtitle:
      'An gina shi domin cimma burin shirin AGROW na Ma’aikatar Aikin Gona da Samar da Abinci ta hanyar magance matsalolin noman karkara, rage asarar amfanin gona, tsara kungiyoyin manoma, da hada su da manyan kamfanonin sarrafa abinci a fadin tarayya.',
    cta: 'Fara Yanzu',
    secondaryCta: 'Duba Hanyoyin Magance Matsaloli',
  },
  yo: {
    headline: 'Ìyípadà ẹ̀wọ̀n ìníyelórí iṣẹ́ àgbẹ̀ Nàìjíríà sí ètò ìṣòwò tó péye tí ó ń mú èrè gidi wá.',
    subtitle:
      'A kọ́ ọ láti ṣe àtìlẹ́yìn fún iṣẹ́ àkànṣe AGROW ti Ilé-iṣẹ́ Àgbẹ̀ Àpapọ̀ láti yọ gbogbo ìdènà iṣẹ́ àgbẹ̀ kúrò, dín àdánù ìkórè kù, ṣètò ìkójọpọ̀ àwọn àgbẹ̀ kéékèèké, kí a sì so wọ́n pọ̀ mọ́ àwọn ilé-iṣẹ́ ńlá káàkiri orílẹ̀-èdè.',
    cta: 'Bẹ̀rẹ̀ Báyìí',
    secondaryCta: 'Ṣàwárí Ìṣètò Ọjà Àgbẹ̀',
  },
  ig: {
    headline: 'Ịgbanwe usoro ọrụ ugbo Naịjirịa ka ọ bụrụ ezigbo azụmaahịa na-eweta ezigbo uru.',
    subtitle:
      'Emebere ya iji kwado ọrụ AGROW nke Ministri Ọrụ Ugbo na Nchekwa Nri site n’iwepụ ihe mgbochi mmepụta, ibelata mfu mgbe owuwe ihe ubi gasịrị, ịhazi nchịkọta ndị ọrụ ugbo nta, na ijikọ ha na ndị nnukwu ụlọ ọrụ na-azụ ihe n’ofe obodo.',
    cta: 'Malite Ugbu a',
    secondaryCta: 'Lee Ngwọta Ọrụ Ugbo',
  },
};

export const SplashScreen: React.FC<SplashScreenProps> = ({ onGetStarted }) => {
  const { language, setLanguage } = useApp();
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [isSlidePaused, setIsSlidePaused] = useState(false);
  const [selectedProblemIdx, setSelectedProblemIdx] = useState(0);
  const [visibleSections, setVisibleSections] = useState<Record<string, boolean>>({});
  const [showFloatingCta, setShowFloatingCta] = useState(false);

  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  // Track scroll position to surface centered mobile thumb action
  useEffect(() => {
    const handleScroll = () => {
      setShowFloatingCta(window.scrollY > 280);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Auto-advance panoramic stage slides
  useEffect(() => {
    if (isSlidePaused) return;
    const id = window.setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % PANORAMIC_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [isSlidePaused, activeSlideIdx]);

  // Observe below-the-fold sections for smooth reveal choreography
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setVisibleSections({ problems: true, agrow: true, convert: true });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const key = entry.target.getAttribute('data-reveal-id');
          if (entry.isIntersecting && key) {
            setVisibleSections((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    Object.values(sectionRefs.current).forEach((el) => {
      if (el instanceof HTMLElement) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !heroStageRef.current) return;
    const rect = heroStageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = window.requestAnimationFrame(() => {
      if (!heroStageRef.current) return;
      heroStageRef.current.style.setProperty('--mx', `${(nx * 10).toFixed(2)}px`);
      heroStageRef.current.style.setProperty('--my', `${(ny * 7).toFixed(2)}px`);
      heroStageRef.current.style.setProperty('--glow-x', `${((nx + 1) * 50).toFixed(1)}%`);
      heroStageRef.current.style.setProperty('--glow-y', `${((ny + 1) * 50).toFixed(1)}%`);
    });
  };

  const handleStagePointerLeave = () => {
    setIsSlidePaused(false);
    if (!heroStageRef.current) return;
    heroStageRef.current.style.setProperty('--mx', '0px');
    heroStageRef.current.style.setProperty('--my', '0px');
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const activeSlide = PANORAMIC_SLIDES[activeSlideIdx];
  const activeProblem = VALUE_CHAIN_PROBLEMS[selectedProblemIdx];
  const heroCopy = LOCALIZED_HERO[language] || LOCALIZED_HERO.en;

  return (
    <div className="min-h-screen bg-[#F4F6F4] text-[#0D1B15] flex flex-col overflow-x-clip selection:bg-[#10B981]/25 selection:text-[#061811]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="w-full h-14 sm:h-16 bg-[#061811]/95 backdrop-blur-md border-b border-white/10 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto h-full px-3.5 sm:px-6 lg:px-10 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
          {/* Zone 1: Clean Single-Line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2 sm:gap-2.5 text-[#F5F7F5] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#10B981]"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="text-[#10B981] shrink-0 sm:w-6 sm:h-6"
            >
              <path
                d="M12 21V11M12 11C12 6.8 15.6 4 20 4C20 8.2 16.8 11 12 11ZM12 14.5C12 11 9 8.2 5 8.2C5 11.8 8 14.5 12 14.5Z"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="4" r="1.75" fill="#F2A611" />
            </svg>
            <span className="font-heading font-bold text-base sm:text-lg tracking-tight">
              Agro<span className="text-[#10B981]">App</span>
            </span>
          </a>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-7 text-xs font-medium text-[#C8D3CC]"
          >
            <button
              type="button"
              onClick={() => scrollToSection('value-chain-matrix')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Value Chain
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('agrow-architecture')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              AGROW 2.2
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSlideIdx(1);
                scrollToSection('panoramic-showcase');
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Strategic Pillars
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('portal-entry')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Portals &amp; USSD
            </button>
          </nav>

          {/* Zone 3: Language Switcher & Single Primary CTA */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <label htmlFor="agrow-lang-switch" className="sr-only">
              Select Platform Language
            </label>
            <select
              id="agrow-lang-switch"
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="h-9 sm:h-9 px-2 sm:px-2.5 bg-white/5 hover:bg-white/10 border border-white/15 text-[11px] sm:text-xs font-medium text-[#F5F7F5] rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981] transition-colors cursor-pointer"
            >
              <option value="en" className="bg-[#061811] text-white">
                EN · English
              </option>
              <option value="ha" className="bg-[#061811] text-white">
                HA · Hausa
              </option>
              <option value="yo" className="bg-[#061811] text-white">
                YO · Yorùbá
              </option>
              <option value="ig" className="bg-[#061811] text-white">
                IG · Igbo
              </option>
            </select>

            <button
              type="button"
              onClick={onGetStarted}
              className="h-9 sm:h-9 px-3 sm:px-4 bg-[#10B981] hover:bg-[#059669] text-[#041710] font-heading font-bold text-xs rounded-md flex items-center gap-1 sm:gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>{heroCopy.cta}</span>
              <span className="material-symbols-outlined text-[15px] sm:text-[16px]">arrow_forward</span>
            </button>
          </div>
        </div>
      </header>

      {/* BAND 1: Deep Botanical Ink Hero & Interactive Panoramic Stage */}
      <section
        id="top"
        className="w-full bg-[#061811] text-[#F5F7F5] pt-6 pb-10 sm:pt-12 sm:pb-16 lg:pt-14 lg:pb-20 border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-10 space-y-7 sm:space-y-10 lg:space-y-12">
          {/* Centered Hero Proposition Header with Centered Get Started Button */}
          <div className="text-center max-w-4xl mx-auto space-y-4 sm:space-y-6">
            <div
              className="animate-hairline-reveal inline-flex items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs font-medium text-[#A6BEB1]"
              style={{ animationDelay: '30ms' }}
            >
              <span>Federal Ministry of Agriculture &amp; Food Security</span>
              <span aria-hidden="true">/</span>
              <span className="text-[#10B981]">AGROW Component 2.2</span>
            </div>

            <h1
              className="animate-hairline-reveal font-heading font-bold text-white text-[1.75rem] leading-[1.12] sm:text-4xl lg:text-[3.45rem] lg:leading-[1.06] tracking-[-0.025em] text-balance mx-auto"
              style={{ animationDelay: '100ms' }}
            >
              {heroCopy.headline}
            </h1>

            <p
              className="animate-hairline-reveal text-[13.5px] sm:text-base text-[#C8D3CC] leading-relaxed max-w-[64ch] mx-auto text-balance"
              style={{ animationDelay: '170ms' }}
            >
              {heroCopy.subtitle}
            </p>

            {/* Primary Action + Secondary Jump Link Centered in Viewport */}
            <div
              className="animate-hairline-reveal flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 pt-3 mx-auto"
              style={{ animationDelay: '240ms' }}
            >
              <button
                type="button"
                onClick={onGetStarted}
                className="group w-auto min-w-[220px] sm:min-w-[240px] min-h-[50px] h-12 px-8 sm:px-10 bg-[#10B981] hover:bg-[#059669] text-[#041710] font-heading font-bold text-sm sm:text-base rounded-xl inline-flex items-center justify-center gap-2.5 transition-all duration-200 shadow-xl shadow-[#10B981]/25 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98] mx-auto"
              >
                <span>{heroCopy.cta}</span>
                <span className="material-symbols-outlined text-[20px] transition-transform duration-300 group-hover:translate-x-1">
                  arrow_forward
                </span>
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('value-chain-matrix')}
                className="w-auto min-w-[200px] min-h-[46px] h-11 px-6 border border-white/20 hover:border-[#10B981]/70 bg-white/5 hover:bg-white/10 text-[#F5F7F5] hover:text-[#10B981] font-heading font-medium text-xs sm:text-sm rounded-xl inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer mx-auto"
              >
                <span>{heroCopy.secondaryCta}</span>
                <span className="material-symbols-outlined text-[17px]">south</span>
              </button>
            </div>
          </div>

          {/* Centered Value-Chain Operational Schematic */}
          <div
            className="animate-hairline-reveal max-w-4xl mx-auto w-full bg-[#0A241A] border border-white/10 rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-5"
            style={{ animationDelay: '280ms' }}
          >
            <div className="flex items-start sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="min-w-0">
                <div className="font-heading font-semibold text-xs sm:text-sm text-white">
                  End-to-End Value-Chain Pipeline
                </div>
                <div className="text-[11px] sm:text-xs text-[#9BB2A5]">
                  Synchronized across 8 stakeholder portals
                </div>
              </div>
              <span className="font-mono text-[11px] sm:text-xs text-[#F2A611] tabular-nums shrink-0">
                36 + FCT
              </span>
            </div>

            {/* Mobile Native-Size Interactive Pipeline Grid (no tiny scaled SVG text on phones) */}
            <div className="sm:hidden space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                {[
                  { idx: '01', label: 'Production', sub: 'Verified Clusters', active: activeSlideIdx === 0 },
                  { idx: '02', label: 'Storage', sub: 'Loss Reduction', active: activeSlideIdx === 1 },
                  { idx: '03', label: 'Logistics', sub: 'Connected Haulage', active: activeSlideIdx === 2 },
                  { idx: '04', label: 'Off-Take', sub: 'Guaranteed Market', active: activeSlideIdx === 3 },
                ].map((node, idx) => (
                  <button
                    key={node.label}
                    type="button"
                    onClick={() => setActiveSlideIdx(idx)}
                    className={`text-left p-2.5 rounded-lg border transition-colors ${
                      node.active
                        ? 'bg-[#0F3526] border-[#10B981]/60 text-white'
                        : 'bg-[#071D15] border-white/10 text-[#C8D3CC]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#10B981] mb-0.5 tabular-nums">
                      <span>{node.idx}</span>
                      <span>{node.sub}</span>
                    </div>
                    <div className="font-heading font-semibold text-xs text-white">
                      {node.label}
                    </div>
                  </button>
                ))}
              </div>
              <div className="px-3 py-2 rounded-lg bg-[#0E3123] border border-[#F2A611]/35 text-[11px] font-heading font-semibold text-[#F2A611] text-center">
                FMAFS AGROW Strategy · Value-Chain Integration
              </div>
            </div>

            {/* Tablet / Desktop Animated SVG Flow Diagram */}
            <svg
              viewBox="0 0 420 156"
              className="hidden sm:block w-full h-auto overflow-visible"
              role="img"
              aria-label="Animated digital pipeline from Smallholder Production to Storage, Connected Haulage, and Commercial Off-Take"
            >
              {/* Background structural rail */}
              <path
                d="M36 52 H136 M156 52 H260 M280 52 H384 M208 66 V108"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="2"
                fill="none"
              />
              {/* Animated active data flow lines */}
              <path
                d="M36 52 H136 M156 52 H260 M280 52 H384"
                stroke="#10B981"
                strokeWidth="2"
                fill="none"
                className="animate-svg-flow"
              />
              <path
                d="M208 66 V108"
                stroke="#F2A611"
                strokeWidth="2"
                fill="none"
                className="animate-svg-flow"
              />

              {/* 4 Top Nodes */}
              {[
                { x: 36, label: 'Production', sub: 'Cluster Organization', active: activeSlideIdx === 0 },
                { x: 146, label: 'Storage', sub: 'Loss Mitigation', active: activeSlideIdx === 1 },
                { x: 270, label: 'Logistics', sub: 'Connected Haulage', active: activeSlideIdx === 2 },
                { x: 384, label: 'Off-Take', sub: 'Commercial Market', active: activeSlideIdx === 3 },
              ].map((node) => (
                <g key={node.label} transform={`translate(${node.x}, 52)`}>
                  <circle
                    r={node.active ? 14 : 11}
                    fill={node.active ? '#10B981' : '#0E3123'}
                    stroke={node.active ? '#D1FAE5' : '#2D5A47'}
                    strokeWidth="1.5"
                    className="transition-all duration-300"
                  />
                  <circle
                    r="4"
                    fill={node.active ? '#041710' : '#10B981'}
                  />
                  <text
                    y="-24"
                    textAnchor="middle"
                    fill="#F5F7F5"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="Work Sans, sans-serif"
                  >
                    {node.label}
                  </text>
                  <text
                    y="27"
                    textAnchor="middle"
                    fill="#9BB2A5"
                    fontSize="9.5"
                    fontFamily="Public Sans, sans-serif"
                  >
                    {node.sub}
                  </text>
                </g>
              ))}

              {/* Bottom AGROW 2.2 Advisory / USSD Hub Node */}
              <g transform="translate(208, 126)">
                <rect
                  x="-125"
                  y="-18"
                  width="250"
                  height="36"
                  rx="8"
                  fill="#0E3123"
                  stroke="rgba(242, 166, 17, 0.45)"
                  strokeWidth="1.2"
                />
                <text
                  y="4"
                  textAnchor="middle"
                  fill="#F2A611"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="Work Sans, sans-serif"
                >
                  FMAFS AGROW Strategy · Value-Chain Integration
                </text>
              </g>
            </svg>

            {/* Key Structural Outcomes Row (unboxed, clean typography) */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-3 border-t border-white/10 text-left">
              <div>
                <div className="font-heading font-bold text-sm sm:text-base text-white tabular-nums">
                  36 + FCT
                </div>
                <div className="text-[10.5px] sm:text-[11px] text-[#9BB2A5] leading-tight">
                  National Reach
                </div>
              </div>
              <div>
                <div className="font-heading font-bold text-sm sm:text-base text-white tabular-nums">
                  Core Crops
                </div>
                <div className="text-[10.5px] sm:text-[11px] text-[#9BB2A5] leading-tight">
                  Grains, Tubers &amp; Fresh
                </div>
              </div>
              <div>
                <div className="font-heading font-bold text-sm sm:text-base text-[#10B981] tabular-nums">
                  *347*88#
                </div>
                <div className="text-[10.5px] sm:text-[11px] text-[#9BB2A5] leading-tight">
                  Inclusive USSD
                </div>
              </div>
            </div>
          </div>

          {/* Panoramic Showcase Integrating the 4 Model Picture Slides */}
          <div
            id="panoramic-showcase"
            onMouseEnter={() => setIsSlidePaused(true)}
            onMouseLeave={handleStagePointerLeave}
            className="animate-hairline-reveal space-y-3 sm:space-y-4"
            style={{ animationDelay: '340ms' }}
          >
            {/* Interactive Horizontal Chapter Bar */}
            <div
              role="tablist"
              aria-label="AGROW showcase chapters"
              className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3"
            >
              {PANORAMIC_SLIDES.map((slide, idx) => {
                const isActive = idx === activeSlideIdx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveSlideIdx(idx)}
                    className={`relative text-left p-3 sm:p-4 min-h-[62px] rounded-xl border transition-all duration-300 cursor-pointer overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981] ${
                      isActive
                        ? 'bg-[#0D2E21] border-[#10B981]/60 text-white'
                        : 'bg-[#092017] border-white/10 text-[#A6BEB1] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className={`font-mono text-[11px] sm:text-xs tabular-nums ${
                          isActive ? 'text-[#10B981] font-semibold' : 'text-[#7F988A]'
                        }`}
                      >
                        {slide.index}
                      </span>
                      <span className="material-symbols-outlined text-[15px] sm:text-[16px] opacity-75">
                        {idx === 0
                          ? 'pin_drop'
                          : idx === 1
                            ? 'ac_unit'
                            : idx === 2
                              ? 'local_shipping'
                              : 'satellite_alt'}
                      </span>
                    </div>
                    <div className="font-heading font-semibold text-xs sm:text-sm leading-snug">
                      {slide.shortTitle}
                    </div>

                    {isActive && (
                      <span
                        key={`panoramic-bar-${activeSlideIdx}`}
                        aria-hidden="true"
                        className={`animate-hairline-progress absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#10B981] ${
                          isSlidePaused ? 'is-paused' : ''
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Wide Panoramic Visual Frame with Ken Burns & Unobstructed Mobile Presentation */}
            <div
              ref={heroStageRef}
              onPointerMove={handleStagePointerMove}
              style={
                {
                  '--mx': '0px',
                  '--my': '0px',
                  '--glow-x': '50%',
                  '--glow-y': '50%',
                } as React.CSSProperties
              }
              className="relative w-full rounded-xl sm:rounded-2xl overflow-hidden border border-white/15 bg-[#04120D]"
            >
              {/* Photo Canvas Container */}
              <div className="relative w-full aspect-[16/10] sm:aspect-auto sm:min-h-[360px] lg:min-h-[430px] overflow-hidden">
                {PANORAMIC_SLIDES.map((slide, idx) => {
                  const isActive = idx === activeSlideIdx;
                  return (
                    <div
                      key={slide.id}
                      aria-hidden={!isActive}
                      className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                        isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                      }`}
                    >
                      <div
                        key={isActive ? `kb-${slide.id}-${activeSlideIdx}` : slide.id}
                        className={`w-full h-full ${isActive ? 'animate-ken-burns' : ''}`}
                      >
                        <img
                          src={slide.imageUrl}
                          alt={slide.imageAlt}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center transition-transform duration-300 ease-out"
                          style={{
                            transform: isActive
                              ? 'translate3d(var(--mx), var(--my), 0) scale(1.03)'
                              : 'scale(1.03)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}

                {/* Subtle Pointer-Following Ambient Radial Sheen */}
                <div
                  aria-hidden="true"
                  className="hidden lg:block absolute inset-0 z-20 pointer-events-none opacity-40"
                  style={{
                    background:
                      'radial-gradient(560px circle at var(--glow-x) var(--glow-y), rgba(16,185,129,0.16), transparent 65%)',
                  }}
                />

                {/* Directional Readability Scrim (lighter on mobile since copy moves below photo) */}
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute inset-0 z-20 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(to top, rgba(4, 18, 13, 0.94) 0%, rgba(4, 18, 13, 0.56) 46%, rgba(4, 18, 13, 0.14) 100%)',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="sm:hidden absolute inset-0 z-20 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(to top, rgba(4, 18, 13, 0.55) 0%, transparent 45%)',
                  }}
                />

                {/* Mobile-only clean counter & corner controls */}
                <div className="sm:hidden absolute inset-x-0 bottom-0 z-30 p-3 flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-white tabular-nums bg-[#04120D]/75 px-2.5 py-1 rounded">
                    {activeSlide.index} / 0{PANORAMIC_SLIDES.length}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlideIdx(
                          (prev) => (prev - 1 + PANORAMIC_SLIDES.length) % PANORAMIC_SLIDES.length
                        )
                      }
                      aria-label="Previous slide"
                      className="w-10 h-10 rounded-lg bg-[#04120D]/80 text-white border border-white/25 flex items-center justify-center cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlideIdx((prev) => (prev + 1) % PANORAMIC_SLIDES.length)
                      }
                      aria-label="Next slide"
                      className="w-10 h-10 rounded-lg bg-[#04120D]/80 text-white border border-white/25 flex items-center justify-center cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                    </button>
                  </div>
                </div>

                {/* Desktop & Tablet Overlay Copy & Controls */}
                <div className="hidden sm:flex absolute inset-x-0 bottom-0 z-30 p-6 lg:p-8 items-end justify-between gap-5">
                  <div
                    key={`caption-${activeSlide.id}`}
                    className="animate-clip-reveal max-w-2xl space-y-2"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#10B981]">
                      <span className="font-mono tabular-nums">
                        {activeSlide.index} / 0{PANORAMIC_SLIDES.length}
                      </span>
                      <span aria-hidden="true" className="text-white/35">
                        ·
                      </span>
                      <span className="text-[#F2A611]">{activeSlide.agrowPillar}</span>
                    </div>
                    <h2 className="font-heading font-bold text-2xl lg:text-3xl text-white leading-tight text-balance">
                      {activeSlide.headline}
                    </h2>
                    <p className="text-sm text-[#DCE5DF] leading-relaxed max-w-xl">
                      {activeSlide.problemSolved}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlideIdx(
                          (prev) => (prev - 1 + PANORAMIC_SLIDES.length) % PANORAMIC_SLIDES.length
                        )
                      }
                      aria-label="Previous panoramic slide"
                      className="w-11 h-11 rounded-lg bg-[#061811]/75 hover:bg-[#10B981] text-white hover:text-[#041710] border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[20px]">chevron_left</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlideIdx((prev) => (prev + 1) % PANORAMIC_SLIDES.length)
                      }
                      aria-label="Next panoramic slide"
                      className="w-11 h-11 rounded-lg bg-[#061811]/75 hover:bg-[#10B981] text-white hover:text-[#041710] border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[20px]">chevron_right</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Mobile-only clean editorial block beneath the unobstructed photo */}
              <div
                key={`mobile-caption-${activeSlide.id}`}
                className="sm:hidden p-4 border-t border-white/10 bg-[#082017] space-y-1.5 animate-hairline-reveal"
              >
                <div className="text-[11px] font-medium text-[#F2A611]">
                  {activeSlide.agrowPillar}
                </div>
                <h2 className="font-heading font-bold text-base text-white leading-snug">
                  {activeSlide.headline}
                </h2>
                <p className="text-xs text-[#C8D3CC] leading-relaxed">
                  {activeSlide.problemSolved}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 2: Interactive Value-Chain Problem -> AGROW Solution Matrix (Architectural Daylight) */}
      <section
        id="value-chain-matrix"
        data-reveal-id="problems"
        ref={(el) => {
          sectionRefs.current.problems = el;
        }}
        className={`reveal-section ${
          visibleSections.problems ? 'is-visible' : ''
        } w-full py-16 sm:py-20 px-4 sm:px-6 lg:px-10`}
      >
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-semibold text-[#059669]">
              Value-Chain Problem Resolution · AGROW Priorities
            </div>
            <h2 className="font-heading font-bold text-2xl sm:text-4xl text-[#061811] tracking-tight leading-tight text-balance">
              Resolving the core structural constraints across Nigeria's agricultural value chains.
            </h2>
            <p className="text-sm sm:text-base text-[#44544C] leading-relaxed">
              Explore how AgroApp systematically tackles the key constraints identified under the FMAFS AGROW project—from producer organization and post-harvest preservation to logistics coordination and commercial off-take.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Interactive Bottleneck Selector List */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              {VALUE_CHAIN_PROBLEMS.map((item, idx) => {
                const isSelected = idx === selectedProblemIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedProblemIdx(idx)}
                    className={`group text-left p-5 rounded-xl border transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#061811] ${
                      isSelected
                        ? 'bg-[#061811] border-[#061811] text-white shadow-sm'
                        : 'bg-white border-[#D6DDD8] text-[#0D1B15] hover:border-[#059669]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span
                            className={`font-mono tabular-nums font-semibold ${
                              isSelected ? 'text-[#10B981]' : 'text-[#059669]'
                            }`}
                          >
                            {item.index}
                          </span>
                          <span
                            aria-hidden="true"
                            className={isSelected ? 'text-white/30' : 'text-[#9BA8A1]'}
                          >
                            /
                          </span>
                          <span className={isSelected ? 'text-[#9BB2A5]' : 'text-[#5D6E65]'}>
                            Structural Bottleneck
                          </span>
                        </div>
                        <h3 className="font-heading font-bold text-base leading-snug">
                          {item.bottleneckTitle}
                        </h3>
                      </div>
                      <span
                        className={`material-symbols-outlined text-[20px] transition-transform duration-300 ${
                          isSelected
                            ? 'text-[#10B981] translate-x-0.5'
                            : 'text-[#87968E] group-hover:translate-x-1'
                        }`}
                      >
                        arrow_forward
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Animated Solution Architecture Detail Panel */}
            <div className="lg:col-span-7 bg-white border border-[#D6DDD8] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-8">
              <div
                key={activeProblem.id}
                className="animate-hairline-reveal space-y-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E6EBE7]">
                  <div className="space-y-1.5 max-w-lg">
                    <div className="text-xs font-medium text-[#6B7A72]">
                      Observed Field Problem · {activeProblem.index}
                    </div>
                    <p className="text-sm text-[#394840] leading-relaxed">
                      {activeProblem.bottleneckSummary}
                    </p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <div className="font-heading font-bold text-2xl sm:text-3xl text-[#061811] tabular-nums">
                      {activeProblem.outcomeMetric}
                    </div>
                    <div className="text-xs text-[#059669] font-medium">
                      {activeProblem.outcomeLabel}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-semibold text-[#059669]">
                    AgroApp Engineered Resolution
                  </div>
                  <h3 className="font-heading font-bold text-xl sm:text-2xl text-[#061811] leading-snug">
                    {activeProblem.solutionTitle}
                  </h3>
                  <p className="text-sm sm:text-base text-[#394840] leading-relaxed">
                    {activeProblem.solutionDetail}
                  </p>
                </div>

                {/* Animated 4-Step Hairline Execution Chain */}
                <div className="pt-5 border-t border-[#E6EBE7] space-y-3">
                  <div className="text-xs font-medium text-[#5D6E65]">
                    Verified Execution Flow
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-0 sm:divide-x sm:divide-[#E6EBE7]">
                    {activeProblem.pipelineSteps.map((step, stepIdx) => (
                      <div
                        key={step}
                        style={{ animationDelay: `${stepIdx * 70}ms` }}
                        className={`animate-hairline-reveal flex flex-col justify-between gap-1.5 ${
                          stepIdx > 0 ? 'sm:pl-4' : 'sm:pr-3'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs pr-2">
                          <span className="font-mono text-[#059669] font-semibold tabular-nums">
                            0{stepIdx + 1}
                          </span>
                          {stepIdx < 3 && (
                            <span className="material-symbols-outlined text-[15px] text-[#7D8E85]">
                              trending_flat
                            </span>
                          )}
                        </div>
                        <div className="font-heading font-semibold text-xs sm:text-sm text-[#061811]">
                          {step}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E6EBE7]">
                <span className="text-xs text-[#5D6E65]">
                  Live across Farmer, Cooperative, Off-Taker, Logistics &amp; Regulator portals
                </span>
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="h-10 px-5 bg-[#061811] hover:bg-[#0D3123] text-white font-heading font-semibold text-xs rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Test This Workflow</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 3: FMAFS AGROW Component 2.2 Mandate Bento Grid */}
      <section
        id="agrow-architecture"
        data-reveal-id="agrow"
        ref={(el) => {
          sectionRefs.current.agrow = el;
        }}
        className={`reveal-section ${
          visibleSections.agrow ? 'is-visible' : ''
        } w-full bg-white border-y border-[#DCE3DE] py-16 sm:py-20 px-4 sm:px-6 lg:px-10`}
      >
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="text-xs font-semibold text-[#059669]">
                Federal Ministry of Agriculture &amp; Food Security Alignment
              </div>
              <h2 className="font-heading font-bold text-2xl sm:text-4xl text-[#061811] tracking-tight leading-tight text-balance">
                Engineered to advance the objectives of FMAFS AGROW Component 2.2.
              </h2>
            </div>
            <p className="text-sm text-[#44544C] max-w-md leading-relaxed">
              Strengthening Nigeria’s digital agricultural ecosystem by resolving systemic public-good constraints, modernizing smallholder production, establishing market integrity, and institutionalizing climate-smart agricultural growth.
            </p>
          </div>

          {/* Asymmetric Bento Grid (no pill clutter, clean 1px borders) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {AGROW_PILLARS.map((pillar) => (
              <article
                key={pillar.number}
                className={`${pillar.spanClass} bg-[#F8FAF8] hover:bg-[#F3F7F4] border border-[#DCE3DE] hover:border-[#059669]/50 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 transition-all duration-300`}
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 text-xs text-[#5D6E65]">
                    <span className="font-mono font-bold text-[#059669] tabular-nums">
                      {pillar.number}
                    </span>
                    <span aria-hidden="true">/</span>
                    <span>{pillar.subtitle}</span>
                  </div>
                  <h3 className="font-heading font-bold text-lg sm:text-xl text-[#061811]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#44544C] leading-relaxed">
                    {pillar.body}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E2E8E3] flex flex-wrap items-center gap-6">
                  {pillar.metrics.map((m) => (
                    <div key={m.label}>
                      <div className="font-heading font-bold text-sm text-[#061811] tabular-nums">
                        {m.value}
                      </div>
                      <div className="text-xs text-[#65756D]">{m.label}</div>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* BAND 4: Final Portal Entry & Quiet Institutional Footer */}
      <section
        id="portal-entry"
        data-reveal-id="convert"
        ref={(el) => {
          sectionRefs.current.convert = el;
        }}
        className={`reveal-section ${
          visibleSections.convert ? 'is-visible' : ''
        } w-full bg-[#061811] text-[#F5F7F5] py-14 sm:py-16 px-4 sm:px-6 lg:px-10`}
      >
        <div className="max-w-3xl mx-auto text-center flex flex-col items-center justify-center gap-6 sm:gap-7 pb-12 border-b border-white/10">
          <div className="space-y-3 max-w-2xl mx-auto">
            <div className="text-xs font-semibold text-[#10B981] tracking-wide">
              National Deployment &amp; Value-Chain Governance
            </div>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl text-white leading-tight text-balance">
              Engage the platform across any of the 8 value-chain stakeholder portals.
            </h2>
            <p className="text-sm sm:text-base text-[#B7C7BE] leading-relaxed text-balance">
              Providing specialized workspaces for Farmers, Cooperative Leaders, Commercial Buyers, Transporters, Input Suppliers, State ADPs, and Federal Regulators.
            </p>
          </div>

          <button
            type="button"
            onClick={onGetStarted}
            className="group min-h-[50px] h-12 px-9 sm:px-11 bg-[#10B981] hover:bg-[#059669] text-[#041710] font-heading font-bold text-sm sm:text-base rounded-xl inline-flex items-center justify-center gap-2.5 transition-all duration-200 shadow-xl shadow-[#10B981]/25 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white mx-auto active:scale-[0.98]"
          >
            <span>{heroCopy.cta}</span>
            <span className="material-symbols-outlined text-[19px] transition-transform duration-300 group-hover:translate-x-1">
              arrow_forward
            </span>
          </button>
        </div>

        <footer className="max-w-7xl mx-auto pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#9BB2A5]">
          <div>
            Federal Ministry of Agriculture &amp; Food Security (FMAFS) · AGROW Component 2.2 · USUCO Agro-Connect Consultancy Ltd.
          </div>
          <div className="font-mono text-[#F2A611] tabular-nums shrink-0">
            USSD *347*88# · EN / HA / YO / IG
          </div>
        </footer>
      </section>

      {/* Mobile-only Centered Floating Action Button for Effortless One-Thumb Access */}
      <div
        className={`md:hidden fixed bottom-5 inset-x-0 z-40 flex justify-center px-4 pointer-events-none transition-all duration-300 ease-out ${
          showFloatingCta
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={onGetStarted}
          className="pointer-events-auto min-h-[48px] h-12 px-7 bg-[#10B981] hover:bg-[#059669] text-[#041710] font-heading font-bold text-sm rounded-full inline-flex items-center justify-center gap-2 shadow-2xl shadow-black/50 border border-white/20 active:scale-95 transition-all cursor-pointer"
        >
          <span>{heroCopy.cta}</span>
          <span className="material-symbols-outlined text-[19px]">arrow_forward</span>
        </button>
      </div>
    </div>
  );
};
