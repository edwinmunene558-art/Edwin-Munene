import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AgentsView } from './components/AgentsView';
import { DealRoomView } from './components/DealRoomView';
import { MarketplaceView } from './components/MarketplaceView';
import {
  AgentRulesModal,
  AuthModal,
  ListDealModal,
  TransferModal,
} from './components/Modals';
import { WalletLedgerView } from './components/WalletLedgerView';
import { INITIAL_STATE } from './data/initialData';
import {
  AgentConfig,
  CryptoNetwork,
  Deal,
  DealCategory,
  MarketplaceState,
  TransferDirection,
  TransferRail,
  UserSession,
  ViewId,
} from './types';
import {
  formatKes,
  formatTimeNow,
  formatUsd,
  formatUsdPrecise,
  generateMpesaReceipt,
  generateTxHash,
} from './utils/format';

const STORAGE_KEY = 'dealflow_marketplace_v2';

function loadInitialState(): MarketplaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MarketplaceState;
      if (parsed && Array.isArray(parsed.deals) && parsed.deals.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore invalid storage payload
  }
  return INITIAL_STATE;
}

export default function App() {
  const [state, setState] = useState<MarketplaceState>(loadInitialState);
  const [activeView, setActiveView] = useState<ViewId>('home');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferDirection, setTransferDirection] = useState<TransferDirection>('deposit');
  const [listDealOpen, setListDealOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentConfig | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  const selectedDeal =
    state.deals.find((d) => d.id === state.selectedDealId) ?? state.deals[0];

  const aiNegotiatorGlobalActive =
    state.agents.find((a) => a.id === 'agent-negotiator')?.active ?? true;

  const handleOpenDealRoom = (dealId: string) => {
    setState((prev) => ({ ...prev, selectedDealId: dealId }));
    setActiveView('dealroom');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTransfer = (direction: TransferDirection) => {
    setTransferDirection(direction);
    setTransferModalOpen(true);
  };

  const handleExecuteTransfer = (payload: {
    direction: TransferDirection;
    rail: TransferRail;
    amountUsd: number;
    mpesaPhone?: string;
    cryptoNetwork?: CryptoNetwork;
    destinationAddress?: string;
  }) => {
    const isDeposit = payload.direction === 'deposit';
    const isMpesa = payload.rail === 'mpesa';
    const ref = isMpesa ? generateMpesaReceipt() : generateTxHash();

    const accountDetail = isMpesa
      ? payload.mpesaPhone || state.mpesaPhone
      : `${payload.cryptoNetwork ?? 'USDC (Base)'} · ${
          payload.destinationAddress
            ? `${payload.destinationAddress.slice(0, 6)}...${payload.destinationAddress.slice(-4)}`
            : state.cryptoAddress
        }`;

    const localEquivalent = isMpesa
      ? formatKes(payload.amountUsd)
      : `${payload.amountUsd.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} ${(payload.cryptoNetwork ?? 'USDC').split(' ')[0]}`;

    setState((prev) => {
      const nextBalance = isDeposit
        ? prev.walletBalanceUsd + payload.amountUsd
        : Math.max(0, prev.walletBalanceUsd - payload.amountUsd);

      return {
        ...prev,
        walletBalanceUsd: nextBalance,
        mpesaPhone: payload.mpesaPhone ?? prev.mpesaPhone,
        transactions: [
          {
            id: `tx-${Date.now()}`,
            type: payload.direction,
            method: isMpesa ? 'E-Mpesa' : 'Crypto Wallet',
            reference: ref,
            accountDetail,
            amountUsd: payload.amountUsd,
            localEquivalent,
            status: 'Completed',
            timestamp: `Today, ${formatTimeNow()}`,
          },
          ...prev.transactions,
        ],
      };
    });

    showToast(
      `${isDeposit ? 'Deposited' : 'Withdrew'} ${formatUsdPrecise(payload.amountUsd)} via ${
        isMpesa ? `E-Mpesa (${ref})` : `${payload.cryptoNetwork} (${ref})`
      }.`
    );
  };

  const handleToggleCryptoConnection = () => {
    setState((prev) => {
      const nextConnected = !prev.cryptoConnected;
      showToast(
        nextConnected
          ? `Crypto wallet ${prev.cryptoAddress} connected.`
          : 'Crypto wallet disconnected.'
      );
      return {
        ...prev,
        cryptoConnected: nextConnected,
      };
    });
  };

  const handleSubmitOfferOrMessage = (
    dealId: string,
    mode: 'offer' | 'message',
    amount: number | undefined,
    text: string
  ) => {
    setState((prev) => {
      const negotiator = prev.agents.find((a) => a.id === 'agent-negotiator');
      const closer = prev.agents.find((a) => a.id === 'agent-closer');

      let nextApprovals = [...prev.approvals];
      const actorName = prev.user.signedIn ? prev.user.name : 'Buyer Desk';
      const now = formatTimeNow();

      const updatedDeals = prev.deals.map((deal): Deal => {
        if (deal.id !== dealId) return deal;

        const userEvent = {
          id: `ev-${Date.now()}`,
          actor: actorName,
          role: 'buyer' as const,
          type: mode === 'offer' ? ('offer' as const) : ('message' as const),
          amount,
          text,
          timestamp: now,
        };

        const newEvents = [...deal.events, userEvent];
        let nextOffer = mode === 'offer' && amount ? amount : deal.currentOffer;
        let nextStatus = deal.status;

        if (mode === 'offer' && amount && deal.aiEnabled && negotiator?.active) {
          if (amount < deal.floorPrice) {
            const counter = Math.round((amount + deal.askingPrice) / 2);
            const protectedCounter = Math.max(deal.floorPrice, counter);
            newEvents.push({
              id: `ev-ai-${Date.now() + 1}`,
              actor: 'Price Negotiator AI',
              role: 'ai',
              type: 'counter',
              amount: protectedCounter,
              text: `Offer ${formatUsd(amount)} is below seller floor guardrail. Countered at ${formatUsd(
                protectedCounter
              )} with 14-day escrow closing.`,
              timestamp: now,
            });
            nextOffer = protectedCounter;
          } else {
            const needsHumanApproval =
              closer?.active && amount > (closer.autoApproveLimit || 150000);

            if (needsHumanApproval) {
              nextStatus = 'Pending Approval';
              newEvents.push({
                id: `ev-ai-${Date.now() + 2}`,
                actor: 'Deal Closer AI',
                role: 'ai',
                type: 'message',
                amount,
                text: `Bid ${formatUsd(
                  amount
                )} clears seller floor guardrail (${formatUsd(
                  deal.floorPrice
                )}). Queued for final human approval.`,
                timestamp: now,
              });
              nextApprovals = [
                {
                  id: `appr-${Date.now()}`,
                  dealId: deal.id,
                  dealTitle: deal.title,
                  buyer: actorName,
                  proposedPrice: amount,
                  agentNote: `Clears ${formatUsd(deal.floorPrice)} floor guardrail. Ready for human sign-off.`,
                  timestamp: now,
                },
                ...nextApprovals.filter((a) => a.dealId !== deal.id),
              ];
            } else {
              newEvents.push({
                id: `ev-ai-${Date.now() + 2}`,
                actor: 'Price Negotiator AI',
                role: 'ai',
                type: 'message',
                amount,
                text: `Offer ${formatUsd(
                  amount
                )} meets guardrail criteria. Ready for escrow funding and deal closing.`,
                timestamp: now,
              });
            }
          }
        }

        return {
          ...deal,
          currentOffer: nextOffer,
          status: nextStatus,
          events: newEvents,
        };
      });

      return {
        ...prev,
        deals: updatedDeals,
        approvals: nextApprovals,
      };
    });

    showToast(mode === 'offer' ? 'Offer submitted to Deal Room.' : 'Message posted.');
  };

  const handleFundEscrowFromWallet = (dealId: string) => {
    const deal = state.deals.find((d) => d.id === dealId);
    if (!deal || deal.escrowFunded) return;
    if (state.walletBalanceUsd < deal.currentOffer) {
      showToast('Wallet balance insufficient. Deposit via E-Mpesa or Crypto first.');
      return;
    }

    setState((prev) => ({
      ...prev,
      walletBalanceUsd: prev.walletBalanceUsd - deal.currentOffer,
      deals: prev.deals.map((d) =>
        d.id === dealId
          ? {
              ...d,
              escrowFunded: true,
              status: d.status === 'Negotiating' ? 'Escrow Funded' : d.status,
              events: [
                ...d.events,
                {
                  id: `ev-esc-${Date.now()}`,
                  actor: 'Escrow Vault',
                  role: 'system',
                  type: 'escrow',
                  amount: d.currentOffer,
                  text: `Escrow funded with ${formatUsd(d.currentOffer)} from DealFlow wallet.`,
                  timestamp: formatTimeNow(),
                },
              ],
            }
          : d
      ),
      transactions: [
        {
          id: `tx-${Date.now()}`,
          type: 'escrow',
          method: 'Escrow Ledger',
          reference: `ESC-${Math.floor(1000 + Math.random() * 9000)}`,
          accountDetail: deal.title,
          amountUsd: deal.currentOffer,
          status: 'Escrow Funded',
          timestamp: `Today, ${formatTimeNow()}`,
        },
        ...prev.transactions,
      ],
    }));

    showToast(`Escrow funded for ${deal.title}.`);
  };

  const handleCloseDeal = (dealId: string) => {
    const deal = state.deals.find((d) => d.id === dealId);
    if (!deal || deal.status === 'Settled') return;

    setState((prev) => ({
      ...prev,
      closedByAiThisWeek: deal.aiEnabled ? prev.closedByAiThisWeek + 1 : prev.closedByAiThisWeek,
      approvals: prev.approvals.filter((a) => a.dealId !== dealId),
      deals: prev.deals.map((d) =>
        d.id === dealId
          ? {
              ...d,
              status: 'Settled',
              escrowFunded: true,
              events: [
                ...d.events,
                {
                  id: `ev-cls-${Date.now()}`,
                  actor: 'DealFlow Settlement',
                  role: 'system',
                  type: 'closed',
                  amount: d.currentOffer,
                  text: `Offer accepted at ${formatUsd(
                    d.currentOffer
                  )}. Escrow released and settlement recorded.`,
                  timestamp: formatTimeNow(),
                },
              ],
            }
          : d
      ),
      transactions: [
        {
          id: `tx-${Date.now()}`,
          type: 'settlement',
          method: 'Escrow Ledger',
          reference: `STL-${Math.floor(1000 + Math.random() * 9000)}`,
          accountDetail: deal.title,
          amountUsd: deal.currentOffer,
          status: 'Settled',
          timestamp: `Today, ${formatTimeNow()}`,
        },
        ...prev.transactions,
      ],
    }));

    showToast(`Deal closed and settled at ${formatUsd(deal.currentOffer)}.`);
  };

  const handleToggleDealAi = (dealId: string) => {
    setState((prev) => ({
      ...prev,
      deals: prev.deals.map((d) =>
        d.id === dealId ? { ...d, aiEnabled: !d.aiEnabled } : d
      ),
    }));
  };

  const handleTogglePromote = (dealId: string) => {
    const deal = state.deals.find((d) => d.id === dealId);
    if (!deal) return;

    const enabling = !deal.promoted;
    setState((prev) => ({
      ...prev,
      deals: prev.deals.map((d) => (d.id === dealId ? { ...d, promoted: enabling } : d)),
      transactions: enabling
        ? [
            {
              id: `tx-${Date.now()}`,
              type: 'ad_boost',
              method: 'Escrow Ledger',
              reference: `ADS-${Math.floor(1000 + Math.random() * 9000)}`,
              accountDetail: `Priority Ad Boost · ${deal.title}`,
              amountUsd: 250,
              status: 'Completed',
              timestamp: `Today, ${formatTimeNow()}`,
            },
            ...prev.transactions,
          ]
        : prev.transactions,
    }));

    showToast(
      enabling
        ? `Promoted "${deal.title}" to priority marketplace placement.`
        : `Paused ad boost for "${deal.title}".`
    );
  };

  const handlePublishDeal = (payload: {
    title: string;
    category: DealCategory;
    seller: string;
    askingPrice: number;
    floorPrice: number;
    description: string;
    aiEnabled: boolean;
    promoted: boolean;
  }) => {
    const newId = `deal-${Date.now()}`;
    const newDeal: Deal = {
      id: newId,
      title: payload.title,
      category: payload.category,
      description: payload.description,
      askingPrice: payload.askingPrice,
      floorPrice: payload.floorPrice,
      currentOffer: payload.askingPrice,
      seller: payload.seller,
      buyer: 'Open Market',
      aiEnabled: payload.aiEnabled,
      promoted: payload.promoted,
      escrowFunded: false,
      status: 'Negotiating',
      events: [
        {
          id: `ev-${Date.now()}`,
          actor: payload.seller,
          role: 'seller',
          type: 'message',
          amount: payload.askingPrice,
          text: `Published listing at ${formatUsd(payload.askingPrice)} asking price${
            payload.aiEnabled ? ' with AI Price Negotiator enabled' : ''
          }.`,
          timestamp: formatTimeNow(),
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      deals: [newDeal, ...prev.deals],
      selectedDealId: newId,
      transactions: payload.promoted
        ? [
            {
              id: `tx-${Date.now()}`,
              type: 'ad_boost',
              method: 'Escrow Ledger',
              reference: `ADS-${Math.floor(1000 + Math.random() * 9000)}`,
              accountDetail: `Launch Ad Boost · ${payload.title}`,
              amountUsd: 250,
              status: 'Completed',
              timestamp: `Today, ${formatTimeNow()}`,
            },
            ...prev.transactions,
          ]
        : prev.transactions,
    }));

    showToast(`Published "${payload.title}" to marketplace.`);
  };

  const handleToggleAgent = (agentId: string) => {
    setState((prev) => ({
      ...prev,
      agents: prev.agents.map((a) =>
        a.id === agentId ? { ...a, active: !a.active } : a
      ),
    }));
  };

  const handleSaveAgent = (updated: AgentConfig) => {
    setState((prev) => ({
      ...prev,
      agents: prev.agents.map((a) => (a.id === updated.id ? updated : a)),
    }));
    showToast(`Updated guardrails for ${updated.name}.`);
  };

  const handleApproveDeal = (approvalId: string) => {
    const appr = state.approvals.find((a) => a.id === approvalId);
    if (!appr) return;
    handleCloseDeal(appr.dealId);
  };

  const handleRejectApproval = (approvalId: string) => {
    const appr = state.approvals.find((a) => a.id === approvalId);
    if (!appr) return;
    setState((prev) => ({
      ...prev,
      approvals: prev.approvals.filter((a) => a.id !== approvalId),
      deals: prev.deals.map((d) =>
        d.id === appr.dealId
          ? {
              ...d,
              status: 'Negotiating',
              events: [
                ...d.events,
                {
                  id: `ev-rej-${Date.now()}`,
                  actor: 'Human Desk',
                  role: 'seller',
                  type: 'message',
                  text: 'Returned deal from final approval queue for further price negotiation.',
                  timestamp: formatTimeNow(),
                },
              ],
            }
          : d
      ),
    }));
    showToast('Returned deal to active negotiation.');
  };

  const handleSaveUser = (user: UserSession) => {
    setState((prev) => ({ ...prev, user }));
    showToast(user.signedIn ? `Signed in as ${user.name}.` : 'Signed out.');
  };

  return (
    <div className="min-h-screen bg-[#080b0d] text-[#f3f6f8] relative">
      <div className="bg-subtle-grid fixed inset-0 pointer-events-none" />

      {/* Top Navigation — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080b0d]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('home')}
            className="text-lg font-extrabold tracking-tight text-[#f3f6f8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            DealFlow
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="flex items-center gap-6 overflow-x-auto">
            {(
              [
                ['home', 'Marketplace'],
                ['dealroom', 'Deal Room'],
                ['agents', 'AI Agents'],
                ['ledger', 'Wallet'],
              ] as const
            ).map(([viewId, label]) => (
              <button
                key={viewId}
                type="button"
                onClick={() => setActiveView(viewId)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  activeView === viewId
                    ? 'text-[#c4ff20] border-[#c4ff20]'
                    : 'text-[#8b98a5] border-transparent hover:text-[#f3f6f8]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary CTA */}
          <button
            type="button"
            onClick={() => setListDealOpen(true)}
            className="px-4 py-2 rounded-full bg-[#c4ff20] text-[#080b0d] text-xs font-bold hover:bg-[#d4ff57] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            List a deal
          </button>
        </div>
      </header>

      {/* Workspace Utility Strip (Wallet & Account Access) */}
      <div className="relative z-10 border-b border-white/5 bg-[#0e1317]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-[#8b98a5]">
            <span>
              Wallet:{' '}
              <strong className="font-mono tabular-nums text-[#c4ff20]">
                {formatUsdPrecise(state.walletBalanceUsd)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleOpenTransfer('deposit')}
              className="text-[#f3f6f8] hover:text-[#c4ff20] transition-colors cursor-pointer font-medium"
            >
              Deposit (E-Mpesa / Crypto)
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleOpenTransfer('withdrawal')}
              className="text-[#f3f6f8] hover:text-[#c4ff20] transition-colors cursor-pointer font-medium"
            >
              Withdraw
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="text-[#8b98a5] hover:text-[#f3f6f8] transition-colors cursor-pointer"
          >
            {state.user.signedIn ? `${state.user.name} · ${state.user.role}` : 'Sign in'}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-20">
        {activeView === 'home' && (
          <MarketplaceView
            deals={state.deals}
            closedByAiThisWeek={state.closedByAiThisWeek}
            walletBalanceUsd={state.walletBalanceUsd}
            onOpenDealRoom={handleOpenDealRoom}
            onOpenListDeal={() => setListDealOpen(true)}
            onOpenTransfer={handleOpenTransfer}
            onTogglePromote={handleTogglePromote}
          />
        )}

        {activeView === 'dealroom' && selectedDeal && (
          <DealRoomView
            deals={state.deals}
            selectedDeal={selectedDeal}
            walletBalanceUsd={state.walletBalanceUsd}
            aiNegotiatorGlobalActive={aiNegotiatorGlobalActive}
            onSelectDeal={(id) => setState((prev) => ({ ...prev, selectedDealId: id }))}
            onBackHome={() => setActiveView('home')}
            onSubmitOfferOrMessage={handleSubmitOfferOrMessage}
            onFundEscrowFromWallet={handleFundEscrowFromWallet}
            onCloseDeal={handleCloseDeal}
            onToggleDealAi={handleToggleDealAi}
            onOpenTransfer={handleOpenTransfer}
          />
        )}

        {activeView === 'agents' && (
          <AgentsView
            agents={state.agents}
            approvals={state.approvals}
            closedByAiThisWeek={state.closedByAiThisWeek}
            onToggleAgent={handleToggleAgent}
            onOpenAgentRules={(agent) => setEditingAgent(agent)}
            onApproveDeal={handleApproveDeal}
            onRejectApproval={handleRejectApproval}
            onOpenDealRoom={handleOpenDealRoom}
          />
        )}

        {activeView === 'ledger' && (
          <WalletLedgerView
            walletBalanceUsd={state.walletBalanceUsd}
            mpesaPhone={state.mpesaPhone}
            cryptoConnected={state.cryptoConnected}
            cryptoAddress={state.cryptoAddress}
            transactions={state.transactions}
            deals={state.deals}
            onOpenTransfer={handleOpenTransfer}
            onToggleCryptoConnection={handleToggleCryptoConnection}
            onTogglePromote={handleTogglePromote}
            onOpenDealRoom={handleOpenDealRoom}
          />
        )}
      </main>

      {/* Modals */}
      <TransferModal
        open={transferModalOpen}
        initialDirection={transferDirection}
        walletBalanceUsd={state.walletBalanceUsd}
        defaultMpesaPhone={state.mpesaPhone}
        cryptoConnected={state.cryptoConnected}
        cryptoAddress={state.cryptoAddress}
        onClose={() => setTransferModalOpen(false)}
        onExecuteTransfer={handleExecuteTransfer}
        onToggleCryptoConnection={handleToggleCryptoConnection}
      />

      <ListDealModal
        open={listDealOpen}
        defaultSeller={state.user.signedIn ? state.user.name : 'Savannah Ventures'}
        onClose={() => setListDealOpen(false)}
        onPublishDeal={handlePublishDeal}
      />

      <AgentRulesModal
        agent={editingAgent}
        onClose={() => setEditingAgent(null)}
        onSaveAgent={handleSaveAgent}
      />

      <AuthModal
        open={authModalOpen}
        user={state.user}
        onClose={() => setAuthModalOpen(false)}
        onSaveUser={handleSaveUser}
      />

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#12181d] border border-[#c4ff20]/60 text-sm text-[#f3f6f8] shadow-2xl"
        >
          <CheckCircle2 className="w-4 h-4 text-[#c4ff20] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
