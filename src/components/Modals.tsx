import React, { useEffect, useState } from 'react';
import { Check, Copy, Loader2, Smartphone, Wallet, X } from 'lucide-react';
import { CRYPTO_DEPOSIT_ADDRESSES, KES_PER_USD } from '../data/initialData';
import {
  AgentConfig,
  CryptoNetwork,
  DealCategory,
  TransferDirection,
  TransferRail,
  UserSession,
} from '../types';
import { formatKes, formatUsdPrecise, normalizeKenyaPhone } from '../utils/format';

interface TransferModalProps {
  open: boolean;
  initialDirection: TransferDirection;
  walletBalanceUsd: number;
  defaultMpesaPhone: string;
  cryptoConnected: boolean;
  cryptoAddress: string;
  onClose: () => void;
  onExecuteTransfer: (payload: {
    direction: TransferDirection;
    rail: TransferRail;
    amountUsd: number;
    mpesaPhone?: string;
    cryptoNetwork?: CryptoNetwork;
    destinationAddress?: string;
  }) => void;
  onToggleCryptoConnection: () => void;
}

const NETWORKS: CryptoNetwork[] = [
  'USDC (Base)',
  'USDT (TRC-20)',
  'ETH (Ethereum)',
  'SOL (Solana)',
];

export const TransferModal: React.FC<TransferModalProps> = ({
  open,
  initialDirection,
  walletBalanceUsd,
  defaultMpesaPhone,
  cryptoConnected,
  cryptoAddress,
  onClose,
  onExecuteTransfer,
  onToggleCryptoConnection,
}) => {
  const [direction, setDirection] = useState<TransferDirection>(initialDirection);
  const [rail, setRail] = useState<TransferRail>('mpesa');
  const [amountUsd, setAmountUsd] = useState<string>('1000');
  const [mpesaPhone, setMpesaPhone] = useState<string>(defaultMpesaPhone);
  const [cryptoNetwork, setCryptoNetwork] = useState<CryptoNetwork>('USDC (Base)');
  const [withdrawAddress, setWithdrawAddress] = useState<string>(
    '0x71C9F3A21d4b8B420e9024C1D018e29A4E'
  );
  const [copied, setCopied] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (open) {
      setDirection(initialDirection);
      setErrorMsg('');
      setProcessing(false);
    }
  }, [open, initialDirection]);

  if (!open) return null;

  const numericUsd = Number(amountUsd) || 0;
  const depositAddr = CRYPTO_DEPOSIT_ADDRESSES[cryptoNetwork];

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(depositAddr);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!Number.isFinite(numericUsd) || numericUsd < 10) {
      setErrorMsg('Enter an amount of at least $10.00 USD.');
      return;
    }

    if (direction === 'withdrawal' && numericUsd > walletBalanceUsd) {
      setErrorMsg(
        `Insufficient wallet balance. Available: ${formatUsdPrecise(walletBalanceUsd)}.`
      );
      return;
    }

    if (rail === 'mpesa') {
      const check = normalizeKenyaPhone(mpesaPhone);
      if (!check.valid) {
        setErrorMsg('Enter a valid Kenyan M-Pesa number (e.g. +254 712 345 678).');
        return;
      }
      setProcessing(true);
      setTimeout(() => {
        setProcessing(false);
        onExecuteTransfer({
          direction,
          rail,
          amountUsd: numericUsd,
          mpesaPhone: check.normalized,
        });
        onClose();
      }, 450);
    } else {
      if (!cryptoConnected) {
        setErrorMsg('Connect your crypto wallet before submitting an on-chain transfer.');
        return;
      }
      if (direction === 'withdrawal' && withdrawAddress.trim().length < 16) {
        setErrorMsg('Enter a valid destination wallet address.');
        return;
      }
      setProcessing(true);
      setTimeout(() => {
        setProcessing(false);
        onExecuteTransfer({
          direction,
          rail,
          amountUsd: numericUsd,
          cryptoNetwork,
          destinationAddress:
            direction === 'withdrawal' ? withdrawAddress.trim() : cryptoAddress,
        });
        onClose();
      }, 450);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0e1317] p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <h2 className="text-lg font-bold text-[#f3f6f8]">
              {direction === 'deposit' ? 'Deposit to DealFlow Wallet' : 'Withdraw Funds'}
            </h2>
            <p className="text-xs text-[#8b98a5] mt-0.5">
              Available balance:{' '}
              <span className="font-mono tabular-nums text-[#c4ff20]">
                {formatUsdPrecise(walletBalanceUsd)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg border border-white/15 flex items-center justify-center text-[#8b98a5] hover:text-[#f3f6f8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 pt-5">
          {/* Deposit / Withdraw Switch */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0b0f13] border border-white/10">
            <button
              type="button"
              onClick={() => {
                setDirection('deposit');
                setErrorMsg('');
              }}
              className={`py-2 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                direction === 'deposit'
                  ? 'bg-[#c4ff20] text-[#080b0d]'
                  : 'text-[#8b98a5] hover:text-[#f3f6f8]'
              }`}
            >
              Deposit
            </button>
            <button
              type="button"
              onClick={() => {
                setDirection('withdrawal');
                setErrorMsg('');
              }}
              className={`py-2 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                direction === 'withdrawal'
                  ? 'bg-[#c4ff20] text-[#080b0d]'
                  : 'text-[#8b98a5] hover:text-[#f3f6f8]'
              }`}
            >
              Withdraw
            </button>
          </div>

          {/* Rail Selector: E-Mpesa vs Crypto Wallet */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setRail('mpesa');
                setErrorMsg('');
              }}
              className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                rail === 'mpesa'
                  ? 'border-[#3ddc84] bg-[#3ddc84]/10'
                  : 'border-white/15 bg-[#12181d] hover:border-white/25'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm text-[#f3f6f8]">
                <Smartphone className="w-4 h-4 text-[#3ddc84]" />
                E-Mpesa
              </div>
              <p className="text-xs text-[#8b98a5] mt-1">
                {direction === 'deposit' ? 'STK Push · KES → USD' : 'Instant B2C Payout'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setRail('crypto');
                setErrorMsg('');
              }}
              className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                rail === 'crypto'
                  ? 'border-[#c4ff20] bg-[#c4ff20]/10'
                  : 'border-white/15 bg-[#12181d] hover:border-white/25'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm text-[#f3f6f8]">
                <Wallet className="w-4 h-4 text-[#c4ff20]" />
                Crypto Wallet
              </div>
              <p className="text-xs text-[#8b98a5] mt-1">USDC · USDT · ETH · SOL</p>
            </button>
          </div>

          {/* Amount Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="transfer-amount" className="text-[#8b98a5] font-medium">
                Amount (USD)
              </label>
              {direction === 'withdrawal' && (
                <button
                  type="button"
                  onClick={() => setAmountUsd(String(walletBalanceUsd))}
                  className="text-[#c4ff20] hover:underline cursor-pointer font-mono"
                >
                  Max: {formatUsdPrecise(walletBalanceUsd)}
                </button>
              )}
            </div>
            <input
              id="transfer-amount"
              type="number"
              min={10}
              step="any"
              value={amountUsd}
              onChange={(e) => setAmountUsd(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-base font-mono tabular-nums text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
            />
            <p className="text-xs font-mono tabular-nums text-[#3ddc84]">
              {rail === 'mpesa'
                ? `${formatKes(numericUsd)} (Rate: 1 USD = ${KES_PER_USD.toFixed(2)} KES)`
                : `${numericUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cryptoNetwork.split(' ')[0]} equivalent`}
            </p>
          </div>

          {/* Rail-Specific Fields */}
          {rail === 'mpesa' ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="mpesa-phone" className="block text-xs text-[#8b98a5] font-medium">
                  M-Pesa Mobile Number (+254)
                </label>
                <input
                  id="mpesa-phone"
                  type="tel"
                  value={mpesaPhone}
                  onChange={(e) => setMpesaPhone(e.target.value)}
                  placeholder="+254 712 345 678"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-sm font-mono text-[#f3f6f8] focus:outline-none focus:border-[#3ddc84]"
                />
              </div>
              <p className="text-xs text-[#8b98a5] rounded-lg border border-white/10 bg-[#12181d] p-3">
                {direction === 'deposit'
                  ? 'An M-Pesa STK prompt will be sent to your handset. Confirm PIN to credit your USD escrow balance immediately.'
                  : 'Funds are converted at live interbank FX and disbursed straight to your M-Pesa mobile wallet with an official receipt code.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#12181d] px-3.5 py-2.5 text-xs">
                <span className="text-[#8b98a5]">
                  Connected Wallet:{' '}
                  <strong className="font-mono text-[#f3f6f8]">
                    {cryptoConnected ? cryptoAddress : 'Not connected'}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={onToggleCryptoConnection}
                  className="text-[#c4ff20] hover:underline cursor-pointer font-semibold"
                >
                  {cryptoConnected ? 'Disconnect' : 'Connect Wallet'}
                </button>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="crypto-network" className="block text-xs text-[#8b98a5] font-medium">
                  Asset & Network
                </label>
                <select
                  id="crypto-network"
                  value={cryptoNetwork}
                  onChange={(e) => setCryptoNetwork(e.target.value as CryptoNetwork)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-sm text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
                >
                  {NETWORKS.map((net) => (
                    <option key={net} value={net}>
                      {net}
                    </option>
                  ))}
                </select>
              </div>

              {direction === 'deposit' ? (
                <div className="space-y-1.5">
                  <span className="block text-xs text-[#8b98a5] font-medium">
                    Escrow Deposit Address ({cryptoNetwork})
                  </span>
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-[#0b0f13] border border-dashed border-white/20">
                    <span className="font-mono text-xs text-[#f3f6f8] break-all">
                      {depositAddr}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyAddress}
                      className="px-2.5 py-1 rounded bg-[#12181d] border border-white/15 text-xs text-[#c4ff20] hover:border-[#c4ff20] cursor-pointer inline-flex items-center gap-1 shrink-0"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label
                    htmlFor="withdraw-address"
                    className="block text-xs text-[#8b98a5] font-medium"
                  >
                    Destination Wallet Address
                  </label>
                  <input
                    id="withdraw-address"
                    type="text"
                    value={withdrawAddress}
                    onChange={(e) => setWithdrawAddress(e.target.value)}
                    placeholder="0x... or Solana / Tron address"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-xs font-mono text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
                  />
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-[#ff5c6c] bg-[#ff5c6c]/10 border border-[#ff5c6c]/30 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-white/15 text-sm font-medium text-[#8b98a5] hover:text-[#f3f6f8] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="px-5 py-2.5 rounded-full bg-[#c4ff20] text-[#080b0d] text-sm font-semibold hover:bg-[#d4ff57] transition-colors cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
            >
              {processing && <Loader2 className="w-4 h-4 animate-spin" />}
              {direction === 'deposit'
                ? rail === 'mpesa'
                  ? 'Send STK Push & Deposit'
                  : 'Confirm Crypto Deposit'
                : rail === 'mpesa'
                  ? 'Disburse to E-Mpesa'
                  : 'Submit On-Chain Withdrawal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ListDealModalProps {
  open: boolean;
  defaultSeller: string;
  onClose: () => void;
  onPublishDeal: (payload: {
    title: string;
    category: DealCategory;
    seller: string;
    askingPrice: number;
    floorPrice: number;
    description: string;
    aiEnabled: boolean;
    promoted: boolean;
  }) => void;
}

export const ListDealModal: React.FC<ListDealModalProps> = ({
  open,
  defaultSeller,
  onClose,
  onPublishDeal,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DealCategory>('Commercial Real Estate');
  const [seller, setSeller] = useState(defaultSeller);
  const [askingPrice, setAskingPrice] = useState('250000');
  const [floorPrice, setFloorPrice] = useState('225000');
  const [description, setDescription] = useState('');
  const [aiEnabled, setAiEnabled] = useState(true);
  const [promoted, setPromoted] = useState(false);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ask = Math.max(1000, Number(askingPrice) || 0);
    const floor = Math.min(ask, Math.max(500, Number(floorPrice) || Math.round(ask * 0.9)));
    if (!title.trim()) return;

    onPublishDeal({
      title: title.trim(),
      category,
      seller: seller.trim() || defaultSeller,
      askingPrice: ask,
      floorPrice: floor,
      description:
        description.trim() ||
        'Verified commercial deal listed on DealFlow with autonomous AI negotiation and escrow settlement.',
      aiEnabled,
      promoted,
    });
    setTitle('');
    setDescription('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0e1317] p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <h2 className="text-lg font-bold text-[#f3f6f8]">List a Deal or Service</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg border border-white/15 flex items-center justify-center text-[#8b98a5] hover:text-[#f3f6f8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-5">
          <div>
            <label className="block text-xs text-[#8b98a5] font-medium mb-1.5">Deal Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Eldoret Solar Cold Storage Facility"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-sm text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#8b98a5] font-medium mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DealCategory)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-sm text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
              >
                <option value="Commercial Real Estate">Commercial Real Estate</option>
                <option value="Logistics & Freight">Logistics & Freight</option>
                <option value="SaaS & Digital">SaaS & Digital</option>
                <option value="Advisory & Services">Advisory & Services</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#8b98a5] font-medium mb-1.5">Seller Name</label>
              <input
                type="text"
                value={seller}
                onChange={(e) => setSeller(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-sm text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#8b98a5] font-medium mb-1.5">
                Asking Price (USD)
              </label>
              <input
                type="number"
                min={1000}
                value={askingPrice}
                onChange={(e) => setAskingPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-sm font-mono tabular-nums text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#8b98a5] font-medium mb-1.5">
                AI Floor Guardrail (USD)
              </label>
              <input
                type="number"
                min={500}
                value={floorPrice}
                onChange={(e) => setFloorPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-sm font-mono tabular-nums text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#8b98a5] font-medium mb-1.5">
              Summary & Terms
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key financial metrics, asset transfer terms, or escrow milestones..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-sm text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
            />
          </div>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#12181d] px-4 py-3 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-[#f3f6f8]">
                Enable AI Price Negotiator
              </div>
              <div className="text-xs text-[#8b98a5]">
                Auto-counter buyer bids while protecting your floor guardrail
              </div>
            </div>
            <input
              type="checkbox"
              checked={aiEnabled}
              onChange={(e) => setAiEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#c4ff20]"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#12181d] px-4 py-3 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-[#f3f6f8]">
                Ad Boost Priority Placement (+$250)
              </div>
              <div className="text-xs text-[#8b98a5]">
                Pin listing at the top of the marketplace feed
              </div>
            </div>
            <input
              type="checkbox"
              checked={promoted}
              onChange={(e) => setPromoted(e.target.checked)}
              className="w-4 h-4 accent-[#c4ff20]"
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-white/15 text-sm font-medium text-[#8b98a5] hover:text-[#f3f6f8] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full bg-[#c4ff20] text-[#080b0d] text-sm font-semibold hover:bg-[#d4ff57] transition-colors cursor-pointer"
            >
              Publish Listing
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AgentRulesModalProps {
  agent: AgentConfig | null;
  onClose: () => void;
  onSaveAgent: (updated: AgentConfig) => void;
}

export const AgentRulesModal: React.FC<AgentRulesModalProps> = ({
  agent,
  onClose,
  onSaveAgent,
}) => {
  const [rule, setRule] = useState('');
  const [maxDiscountPct, setMaxDiscountPct] = useState('8');
  const [autoApproveLimit, setAutoApproveLimit] = useState('150000');

  useEffect(() => {
    if (agent) {
      setRule(agent.guardrailRule);
      setMaxDiscountPct(String(agent.maxDiscountPct));
      setAutoApproveLimit(String(agent.autoApproveLimit));
    }
  }, [agent]);

  if (!agent) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveAgent({
      ...agent,
      guardrailRule: rule.trim() || agent.guardrailRule,
      maxDiscountPct: Math.max(0, Math.min(40, Number(maxDiscountPct) || 0)),
      autoApproveLimit: Math.max(1000, Number(autoApproveLimit) || agent.autoApproveLimit),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0e1317] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <h2 className="text-lg font-bold text-[#f3f6f8]">{agent.name} Guardrails</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg border border-white/15 flex items-center justify-center text-[#8b98a5] hover:text-[#f3f6f8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-5">
          <div>
            <label className="block text-xs text-[#8b98a5] font-medium mb-1.5">
              Policy Instruction
            </label>
            <textarea
              rows={3}
              value={rule}
              onChange={(e) => setRule(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-sm text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#8b98a5] font-medium mb-1.5">
                Max Discount (%)
              </label>
              <input
                type="number"
                min={0}
                max={40}
                value={maxDiscountPct}
                onChange={(e) => setMaxDiscountPct(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-sm font-mono tabular-nums text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#8b98a5] font-medium mb-1.5">
                Human Sign-off Above ($)
              </label>
              <input
                type="number"
                min={1000}
                step={5000}
                value={autoApproveLimit}
                onChange={(e) => setAutoApproveLimit(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-sm font-mono tabular-nums text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-white/15 text-sm font-medium text-[#8b98a5] hover:text-[#f3f6f8] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full bg-[#c4ff20] text-[#080b0d] text-sm font-semibold hover:bg-[#d4ff57] cursor-pointer"
            >
              Save Guardrails
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AuthModalProps {
  open: boolean;
  user: UserSession;
  onClose: () => void;
  onSaveUser: (user: UserSession) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  user,
  onClose,
  onSaveUser,
}) => {
  const [name, setName] = useState(user.signedIn ? user.name : 'Edwin Munene');
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState<UserSession['role']>(user.role);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveUser({
      signedIn: true,
      name: name.trim() || 'DealFlow Member',
      email: email.trim() || 'desk@dealflow.io',
      role,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0e1317] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <h2 className="text-lg font-bold text-[#f3f6f8]">
            {user.signedIn ? 'Deal Desk Profile' : 'Sign In to DealFlow'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg border border-white/15 flex items-center justify-center text-[#8b98a5] hover:text-[#f3f6f8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-5">
          <div>
            <label className="block text-xs text-[#8b98a5] font-medium mb-1.5">
              Full Name or Desk
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-sm text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#8b98a5] font-medium mb-1.5">
              Work Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-sm text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#8b98a5] font-medium mb-1.5">
              Desk Capacity
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserSession['role'])}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f13] border border-white/15 text-sm text-[#f3f6f8] focus:outline-none focus:border-[#c4ff20]"
            >
              <option value="Buyer & Seller">Buyer & Seller</option>
              <option value="Institutional Buyer">Institutional Buyer</option>
              <option value="Deal Broker">Deal Broker</option>
            </select>
          </div>

          <div className="flex items-center justify-between pt-2">
            {user.signedIn ? (
              <button
                type="button"
                onClick={() => {
                  onSaveUser({
                    signedIn: false,
                    name: 'Guest Desk',
                    email: 'desk@dealflow.io',
                    role: 'Buyer & Seller',
                  });
                  onClose();
                }}
                className="px-4 py-2 rounded-full border border-white/15 text-xs font-medium text-[#ff5c6c] hover:border-[#ff5c6c]/50 cursor-pointer"
              >
                Sign Out
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full border border-white/15 text-sm font-medium text-[#8b98a5] hover:text-[#f3f6f8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[#c4ff20] text-[#080b0d] text-sm font-semibold hover:bg-[#d4ff57] cursor-pointer"
              >
                {user.signedIn ? 'Update Profile' : 'Sign In'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
