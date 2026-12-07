import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search, Sparkles } from 'lucide-react';
import { Deal, DealCategory, TransferDirection } from '../types';
import { formatUsd } from '../utils/format';

interface MarketplaceViewProps {
  deals: Deal[];
  closedByAiThisWeek: number;
  walletBalanceUsd: number;
  onOpenDealRoom: (dealId: string) => void;
  onOpenListDeal: () => void;
  onOpenTransfer: (direction: TransferDirection) => void;
  onTogglePromote: (dealId: string) => void;
}

const CATEGORIES: Array<'all' | DealCategory> = [
  'all',
  'Commercial Real Estate',
  'Logistics & Freight',
  'SaaS & Digital',
  'Advisory & Services',
];

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  deals,
  closedByAiThisWeek,
  walletBalanceUsd,
  onOpenDealRoom,
  onOpenListDeal,
  onOpenTransfer,
  onTogglePromote,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | DealCategory>('all');

  const closedVolume = useMemo(() => {
    const settled = deals
      .filter((d) => d.status === 'Settled')
      .reduce((sum, d) => sum + d.currentOffer, 0);
    return 4173500 + settled;
  }, [deals]);

  const filteredDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...deals]
      .filter((deal) => {
        const matchesCat = categoryFilter === 'all' || deal.category === categoryFilter;
        const matchesQuery =
          !q ||
          deal.title.toLowerCase().includes(q) ||
          deal.description.toLowerCase().includes(q) ||
          deal.seller.toLowerCase().includes(q) ||
          deal.category.toLowerCase().includes(q);
        return matchesCat && matchesQuery;
      })
      .sort((a, b) => Number(b.promoted) - Number(a.promoted));
  }, [deals, searchQuery, categoryFilter]);

  const activeTickerDeals = deals.slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch rounded-2xl border border-white/10 bg-[#0e1317] p-6 sm:p-8">
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#c4ff20] tracking-wide">
              Autonomous Deal Agents · E-Mpesa & Crypto Escrow
            </p>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#f3f6f8] leading-[1.06] text-balance">
              Close deals while you sleep
            </h1>
            <p className="text-base text-[#8b98a5] max-w-xl leading-relaxed">
              Buyers, sellers, and autonomous negotiation agents in one transparent marketplace.
              Fund deals via E-Mpesa or Crypto Wallet, negotiate counteroffers against seller floor
              guardrails, and settle escrow in real time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenListDeal}
              className="px-5 py-2.5 rounded-full bg-[#c4ff20] text-[#080b0d] font-semibold text-sm hover:bg-[#d4ff57] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              List a deal
            </button>
            <button
              type="button"
              onClick={() => onOpenTransfer('deposit')}
              className="px-5 py-2.5 rounded-full bg-[#12181d] border border-white/15 text-[#f3f6f8] font-medium text-sm hover:border-white/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Deposit (E-Mpesa / Crypto)
            </button>
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById('marketplace-listings')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }
              className="px-4 py-2.5 rounded-full text-sm font-medium text-[#8b98a5] hover:text-[#f3f6f8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Browse listings
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#080b0d]/80 p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <p className="text-xs text-[#8b98a5]">Autonomous Deal Volume (30d)</p>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#f3f6f8] mt-1">
                {formatUsd(closedVolume)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#8b98a5]">Wallet Liquidity</p>
              <p className="text-sm font-mono tabular-nums font-semibold text-[#c4ff20] mt-1">
                {formatUsd(walletBalanceUsd)}
              </p>
            </div>
          </div>

          <svg
            viewBox="0 0 400 140"
            className="w-full h-36 overflow-visible"
            aria-label="30-day deal volume trend"
          >
            <defs>
              <linearGradient id="dealVolumeFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#c4ff20" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#c4ff20" stopOpacity="0" />
              </linearGradient>
            </defs>
            <line x1="0" y1="35" x2="400" y2="35" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
            <line x1="0" y1="75" x2="400" y2="75" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
            <line x1="0" y1="115" x2="400" y2="115" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
            <path
              d="M0,120 L55,110 L110,114 L165,86 L220,92 L275,58 L330,40 L395,16 L395,140 L0,140 Z"
              fill="url(#dealVolumeFill)"
            />
            <path
              d="M0,120 L55,110 L110,114 L165,86 L220,92 L275,58 L330,40 L395,16"
              fill="none"
              stroke="#c4ff20"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="395" cy="16" r="4.5" fill="#c4ff20" />
          </svg>

          <div className="flex items-center justify-between text-xs text-[#8b98a5] pt-3 border-t border-white/10">
            <span>+24.6% closing velocity</span>
            <span className="font-mono tabular-nums">30d rolling</span>
          </div>
        </div>
      </section>

      {/* Active Deal Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {activeTickerDeals.map((deal) => (
          <button
            key={deal.id}
            type="button"
            onClick={() => onOpenDealRoom(deal.id)}
            className="text-left rounded-xl border border-white/10 bg-[#0e1317] hover:border-[#c4ff20]/40 px-4 py-3.5 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2 text-xs text-[#8b98a5] mb-1">
              <span className="truncate">{deal.status}</span>
              <span className="font-mono tabular-nums text-[#f3f6f8] font-semibold">
                {formatUsd(deal.currentOffer)}
              </span>
            </div>
            <p className="text-sm font-semibold text-[#f3f6f8] truncate">{deal.title}</p>
          </button>
        ))}
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/10 bg-[#0e1317] p-5">
          <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#f3f6f8]">
            12,480
          </p>
          <p className="text-xs text-[#8b98a5] mt-1">Active verified buyers</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0e1317] p-5">
          <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#f3f6f8]">
            $4.2M
          </p>
          <p className="text-xs text-[#8b98a5] mt-1">Settled this month</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0e1317] p-5">
          <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#c4ff20]">
            {closedByAiThisWeek}
          </p>
          <p className="text-xs text-[#8b98a5] mt-1">Closed by AI this week</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0e1317] p-5">
          <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#f3f6f8]">
            94.2%
          </p>
          <p className="text-xs text-[#8b98a5] mt-1">Lead qualification rate</p>
        </div>
      </section>

      {/* Marketplace Filter & Grid */}
      <section id="marketplace-listings" className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#f3f6f8]">
              Marketplace Listings & Services
            </h2>
            <p className="text-sm text-[#8b98a5] mt-1">
              Open any listing to enter its Deal Room and negotiate directly or through AI agents.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#5c6873] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search deals, assets, sellers..."
                className="w-full sm:w-64 pl-9 pr-3 py-2 rounded-lg bg-[#0b0f13] border border-white/15 text-sm text-[#f3f6f8] placeholder:text-[#5c6873] focus:outline-none focus:border-[#c4ff20]"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0e1317] border border-white/10 overflow-x-auto">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? 'bg-[#12181d] text-[#c4ff20] border border-white/15'
                      : 'text-[#8b98a5] hover:text-[#f3f6f8]'
                  }`}
                >
                  {cat === 'all' ? 'All' : cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredDeals.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#0e1317] p-12 text-center space-y-3">
            <p className="text-base font-semibold text-[#f3f6f8]">
              No matching deals found
            </p>
            <p className="text-sm text-[#8b98a5]">
              Adjust your search filter or publish a new listing to the marketplace.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('all');
              }}
              className="px-4 py-2 rounded-full bg-[#12181d] border border-white/15 text-sm font-medium text-[#f3f6f8] hover:border-white/30 cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDeals.map((deal) => (
              <article
                key={deal.id}
                className={`rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  deal.promoted
                    ? 'border-[#c4ff20]/35 bg-[#0e1317]'
                    : 'border-white/10 bg-[#0e1317] hover:border-white/20'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#8b98a5]">
                    <span className="truncate">
                      {deal.category}
                      {deal.promoted ? ' · Promoted' : ''}
                      {deal.aiEnabled ? ' · AI Negotiator' : ''}
                    </span>
                    <span
                      className={`shrink-0 font-medium ${
                        deal.status === 'Settled'
                          ? 'text-[#52a8ff]'
                          : deal.status === 'Pending Approval'
                            ? 'text-[#f5b942]'
                            : 'text-[#c4ff20]'
                      }`}
                    >
                      {deal.status}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-[#f3f6f8] leading-snug">
                    {deal.title}
                  </h3>

                  <p className="text-sm text-[#8b98a5] leading-relaxed line-clamp-3">
                    {deal.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/10 space-y-3">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#8b98a5]">Asking / Latest Offer</p>
                      <p className="text-lg font-bold font-mono tabular-nums text-[#f3f6f8]">
                        {formatUsd(deal.askingPrice)}
                        <span className="text-xs font-normal text-[#8b98a5] ml-2">
                          ({formatUsd(deal.currentOffer)} bid)
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#8b98a5] truncate">{deal.seller}</span>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onTogglePromote(deal.id)}
                        className="px-2.5 py-1.5 rounded-lg border border-white/10 text-xs font-medium text-[#8b98a5] hover:text-[#f3f6f8] hover:border-white/25 transition-colors cursor-pointer whitespace-nowrap"
                        title="Toggle ad boost placement"
                      >
                        <Sparkles className="w-3.5 h-3.5 inline mr-1" />
                        {deal.promoted ? 'Boosted' : 'Boost'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenDealRoom(deal.id)}
                        className="px-3.5 py-1.5 rounded-full bg-[#c4ff20] text-[#080b0d] text-xs font-semibold hover:bg-[#d4ff57] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        Deal Room
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
