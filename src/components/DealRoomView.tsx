import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, Send, ShieldCheck } from 'lucide-react';
import { Deal, TransferDirection } from '../types';
import { formatKes, formatUsd } from '../utils/format';

interface DealRoomViewProps {
  deals: Deal[];
  selectedDeal: Deal;
  walletBalanceUsd: number;
  aiNegotiatorGlobalActive: boolean;
  onSelectDeal: (dealId: string) => void;
  onBackHome: () => void;
  onSubmitOfferOrMessage: (
    dealId: string,
    mode: 'offer' | 'message',
    amount: number | undefined,
    text: string
  ) => void;
  onFundEscrowFromWallet: (dealId: string) => void;
  onCloseDeal: (dealId: string) => void;
  onToggleDealAi: (dealId: string) => void;
  onOpenTransfer: (direction: TransferDirection) => void;
}

export const DealRoomView: React.FC<DealRoomViewProps> = ({
  deals,
  selectedDeal,
  walletBalanceUsd,
  aiNegotiatorGlobalActive,
  onSelectDeal,
  onBackHome,
  onSubmitOfferOrMessage,
  onFundEscrowFromWallet,
  onCloseDeal,
  onToggleDealAi,
  onOpenTransfer,
}) => {
  const [composerMode, setComposerMode] = useState<'offer' | 'message'>('offer');
  const [offerAmount, setOfferAmount] = useState<string>(
    String(Math.round(selectedDeal.currentOffer + 5000))
  );
  const [messageText, setMessageText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDeal.status === 'Settled') return;

    if (composerMode === 'offer') {
      const numeric = Number(offerAmount);
      if (!Number.isFinite(numeric) || numeric <= 0) return;
      onSubmitOfferOrMessage(
        selectedDeal.id,
        'offer',
        numeric,
        messageText.trim() || `Submitted formal offer of ${formatUsd(numeric)} for review.`
      );
      setMessageText('');
    } else {
      if (!messageText.trim()) return;
      onSubmitOfferOrMessage(selectedDeal.id, 'message', undefined, messageText.trim());
      setMessageText('');
    }
  };

  const platformFee = Math.round(selectedDeal.currentOffer * 0.015);
  const netSellerProceeds = selectedDeal.currentOffer - platformFee;
  const canFundFromWallet = walletBalanceUsd >= selectedDeal.currentOffer;

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Deal Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-[#8b98a5]">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 hover:text-[#f3f6f8] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Marketplace
          </button>
          <span>/</span>
          <span className="text-[#f3f6f8] font-medium">Deal Room</span>
        </div>

        <select
          value={selectedDeal.id}
          onChange={(e) => {
            onSelectDeal(e.target.value);
            const next = deals.find((d) => d.id === e.target.value);
            if (next) {
              setOfferAmount(String(Math.round(next.currentOffer + 4000)));
            }
          }}
          className="px-3 py-2 rounded-lg bg-[#0b0f13] border border-white/15 text-sm text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
        >
          {deals.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title} ({d.status})
            </option>
          ))}
        </select>
      </div>

      {/* Deal Header Summary */}
      <section className="rounded-2xl border border-white/10 bg-[#0e1317] p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#8b98a5]">
            <span>{selectedDeal.category}</span>
            <span>·</span>
            <span
              className={
                selectedDeal.status === 'Settled'
                  ? 'text-[#52a8ff] font-medium'
                  : selectedDeal.status === 'Pending Approval'
                    ? 'text-[#f5b942] font-medium'
                    : 'text-[#c4ff20] font-medium'
              }
            >
              {selectedDeal.status}
            </span>
            <span>·</span>
            <span>
              {selectedDeal.aiEnabled && aiNegotiatorGlobalActive
                ? 'AI Price Negotiator Active'
                : 'Manual Negotiation'}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f3f6f8]">
            {selectedDeal.title}
          </h1>

          <p className="text-sm text-[#8b98a5] max-w-2xl">{selectedDeal.description}</p>

          <p className="text-xs text-[#8b98a5] pt-1">
            Seller: <strong className="text-[#f3f6f8] font-medium">{selectedDeal.seller}</strong>
            <span className="mx-2">·</span>
            Buyer: <strong className="text-[#f3f6f8] font-medium">{selectedDeal.buyer}</strong>
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-1 shrink-0">
          <span className="text-xs text-[#8b98a5]">Current Highest Offer</span>
          <span className="text-3xl sm:text-4xl font-extrabold font-mono tabular-nums text-[#c4ff20]">
            {formatUsd(selectedDeal.currentOffer)}
          </span>
          <span className="text-xs font-mono tabular-nums text-[#8b98a5]">
            {formatKes(selectedDeal.currentOffer)} · Ask {formatUsd(selectedDeal.askingPrice)}
          </span>
        </div>
      </section>

      {/* Main Two-Column Negotiation + Escrow Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Timeline & Offer Composer */}
        <section className="lg:col-span-7 rounded-xl border border-white/10 bg-[#0e1317] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
            <h2 className="text-base font-bold text-[#f3f6f8]">
              Offers, Counteroffers & Audit Trail
            </h2>
            <button
              type="button"
              onClick={() => onToggleDealAi(selectedDeal.id)}
              className={`px-3 py-1 rounded-md text-xs font-medium border cursor-pointer transition-colors ${
                selectedDeal.aiEnabled
                  ? 'border-[#c4ff20]/40 text-[#c4ff20] bg-[#c4ff20]/10'
                  : 'border-white/15 text-[#8b98a5] bg-[#12181d]'
              }`}
            >
              {selectedDeal.aiEnabled ? 'AI Agent: On' : 'AI Agent: Off'}
            </button>
          </div>

          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {selectedDeal.events.map((ev) => (
              <div
                key={ev.id}
                className={`rounded-lg border p-3.5 ${
                  ev.role === 'ai'
                    ? 'border-[#c4ff20]/30 bg-[#c4ff20]/[0.04]'
                    : 'border-white/10 bg-[#12181d]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                  <span
                    className={`font-semibold ${
                      ev.role === 'ai' ? 'text-[#c4ff20]' : 'text-[#f3f6f8]'
                    }`}
                  >
                    {ev.actor}
                    {ev.amount ? (
                      <span className="ml-2 font-mono tabular-nums text-[#f3f6f8]">
                        · {formatUsd(ev.amount)}
                      </span>
                    ) : null}
                  </span>
                  <span className="font-mono tabular-nums text-[#5c6873]">{ev.timestamp}</span>
                </div>
                <p className="text-sm text-[#8b98a5] leading-relaxed">{ev.text}</p>
              </div>
            ))}
          </div>

          {/* Composer */}
          <form onSubmit={handleSubmit} className="pt-4 border-t border-white/10 space-y-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setComposerMode('offer')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  composerMode === 'offer'
                    ? 'bg-[#12181d] text-[#c4ff20] border border-white/15'
                    : 'text-[#8b98a5] hover:text-[#f3f6f8]'
                }`}
              >
                Submit Offer
              </button>
              <button
                type="button"
                onClick={() => setComposerMode('message')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  composerMode === 'message'
                    ? 'bg-[#12181d] text-[#c4ff20] border border-white/15'
                    : 'text-[#8b98a5] hover:text-[#f3f6f8]'
                }`}
              >
                Send Message
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {composerMode === 'offer' && (
                <input
                  type="number"
                  min={100}
                  step={500}
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  disabled={selectedDeal.status === 'Settled'}
                  placeholder="USD Amount"
                  className="sm:w-40 px-3 py-2 rounded-lg bg-[#0b0f13] border border-white/15 text-sm font-mono tabular-nums text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20] disabled:opacity-50"
                />
              )}
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                disabled={selectedDeal.status === 'Settled'}
                placeholder={
                  selectedDeal.status === 'Settled'
                    ? 'Deal settled and closed.'
                    : composerMode === 'offer'
                      ? 'Optional terms or closing conditions...'
                      : 'Write a message to counterparty or AI agent...'
                }
                className="flex-1 px-3 py-2 rounded-lg bg-[#0b0f13] border border-white/15 text-sm text-[#f3f6f8] placeholder:text-[#5c6873] focus:outline-none focus:border-[#c4ff20] disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={selectedDeal.status === 'Settled'}
                className="px-4 py-2 rounded-full bg-[#c4ff20] text-[#080b0d] text-sm font-semibold hover:bg-[#d4ff57] transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                {composerMode === 'offer' ? 'Send Offer' : 'Send'}
              </button>
            </div>
          </form>
        </section>

        {/* Right: Escrow & Settlement Panel */}
        <aside className="lg:col-span-5 rounded-xl border border-white/10 bg-[#0e1317] p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#f3f6f8]">Escrow & Settlement</h2>
            <span
              className={`text-xs font-medium inline-flex items-center gap-1.5 ${
                selectedDeal.escrowFunded ? 'text-[#3ddc84]' : 'text-[#f5b942]'
              }`}
            >
              {selectedDeal.escrowFunded ? (
                <>
                  <ShieldCheck className="w-4 h-4" /> Escrow Funded
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" /> Awaiting Escrow
                </>
              )}
            </span>
          </div>

          <div className="divide-y divide-white/10 text-sm">
            <div className="py-2.5 flex justify-between">
              <span className="text-[#8b98a5]">Asking Price</span>
              <span className="font-mono tabular-nums text-[#f3f6f8]">
                {formatUsd(selectedDeal.askingPrice)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#8b98a5]">Seller Floor Guardrail</span>
              <span className="font-mono tabular-nums text-[#f3f6f8]">
                {formatUsd(selectedDeal.floorPrice)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#8b98a5]">Current Agreed / Bid</span>
              <span className="font-mono tabular-nums font-bold text-[#c4ff20]">
                {formatUsd(selectedDeal.currentOffer)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#8b98a5]">Escrow Platform Fee (1.5%)</span>
              <span className="font-mono tabular-nums text-[#f3f6f8]">
                {formatUsd(platformFee)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#8b98a5]">Net Seller Settlement</span>
              <span className="font-mono tabular-nums font-semibold text-[#f3f6f8]">
                {formatUsd(netSellerProceeds)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#8b98a5]">Your Available Wallet</span>
              <span className="font-mono tabular-nums text-[#f3f6f8]">
                {formatUsd(walletBalanceUsd)}
              </span>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            {!selectedDeal.escrowFunded && selectedDeal.status !== 'Settled' && (
              <>
                <button
                  type="button"
                  onClick={() => onFundEscrowFromWallet(selectedDeal.id)}
                  disabled={!canFundFromWallet}
                  className="w-full py-2.5 px-4 rounded-full bg-[#12181d] border border-white/20 text-sm font-semibold text-[#f3f6f8] hover:border-[#c4ff20] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {canFundFromWallet
                    ? `Fund Escrow (${formatUsd(selectedDeal.currentOffer)}) from Wallet`
                    : `Insufficient Wallet Balance (Need ${formatUsd(selectedDeal.currentOffer)})`}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenTransfer('deposit')}
                  className="w-full py-2.5 px-4 rounded-full border border-white/10 text-sm font-medium text-[#c4ff20] hover:bg-[#c4ff20]/10 transition-colors cursor-pointer"
                >
                  Top up Wallet via E-Mpesa or Crypto
                </button>
              </>
            )}

            {selectedDeal.status !== 'Settled' ? (
              <button
                type="button"
                onClick={() => onCloseDeal(selectedDeal.id)}
                className="w-full py-2.5 px-4 rounded-full bg-[#c4ff20] text-[#080b0d] text-sm font-semibold hover:bg-[#d4ff57] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                Accept Offer & Close Deal
              </button>
            ) : (
              <div className="rounded-lg border border-[#52a8ff]/30 bg-[#52a8ff]/10 p-3.5 text-sm text-[#52a8ff] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Deal closed and funds settled to seller ledger.</span>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
