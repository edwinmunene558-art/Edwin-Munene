import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Search, Smartphone, Wallet } from 'lucide-react';
import { Deal, TransferDirection, WalletTransaction } from '../types';
import { formatKes, formatUsd, formatUsdPrecise } from '../utils/format';

interface WalletLedgerViewProps {
  walletBalanceUsd: number;
  mpesaPhone: string;
  cryptoConnected: boolean;
  cryptoAddress: string;
  transactions: WalletTransaction[];
  deals: Deal[];
  onOpenTransfer: (direction: TransferDirection) => void;
  onToggleCryptoConnection: () => void;
  onTogglePromote: (dealId: string) => void;
  onOpenDealRoom: (dealId: string) => void;
}

type TxFilter = 'all' | 'deposit' | 'withdrawal' | 'escrow';

export const WalletLedgerView: React.FC<WalletLedgerViewProps> = ({
  walletBalanceUsd,
  mpesaPhone,
  cryptoConnected,
  cryptoAddress,
  transactions,
  deals,
  onOpenTransfer,
  onToggleCryptoConnection,
  onTogglePromote,
  onOpenDealRoom,
}) => {
  const [txFilter, setTxFilter] = useState<TxFilter>('all');
  const [searchRef, setSearchRef] = useState('');

  const filteredTx = useMemo(() => {
    const q = searchRef.trim().toLowerCase();
    return transactions.filter((tx) => {
      const matchesFilter =
        txFilter === 'all' ||
        (txFilter === 'deposit' && tx.type === 'deposit') ||
        (txFilter === 'withdrawal' && tx.type === 'withdrawal') ||
        (txFilter === 'escrow' && (tx.type === 'escrow' || tx.type === 'settlement' || tx.type === 'ad_boost'));
      const matchesSearch =
        !q ||
        tx.reference.toLowerCase().includes(q) ||
        tx.accountDetail.toLowerCase().includes(q) ||
        tx.method.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [transactions, txFilter, searchRef]);

  return (
    <div className="space-y-8">
      {/* Wallet Balance & Payment Rails Banner */}
      <section className="rounded-2xl border border-white/15 bg-[#0e1317] p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 space-y-2">
          <p className="text-xs text-[#8b98a5] font-medium">Available DealFlow Wallet Balance</p>
          <p className="text-4xl font-extrabold font-mono tabular-nums text-[#c4ff20]">
            {formatUsdPrecise(walletBalanceUsd)}
          </p>
          <p className="text-xs font-mono tabular-nums text-[#8b98a5]">
            Approx. {formatKes(walletBalanceUsd)} · Instant settlement ready
          </p>
        </div>

        <div className="lg:col-span-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#12181d] border border-white/10 text-xs">
            <span className="inline-flex items-center gap-2 text-[#f3f6f8] font-medium">
              <Smartphone className="w-4 h-4 text-[#3ddc84]" />
              E-Mpesa Rail
            </span>
            <span className="font-mono tabular-nums text-[#3ddc84]">{mpesaPhone}</span>
          </div>

          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#12181d] border border-white/10 text-xs">
            <span className="inline-flex items-center gap-2 text-[#f3f6f8] font-medium">
              <Wallet className="w-4 h-4 text-[#52a8ff]" />
              Crypto Wallet
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono tabular-nums text-[#8b98a5]">
                {cryptoConnected ? cryptoAddress : 'Disconnected'}
              </span>
              <button
                type="button"
                onClick={onToggleCryptoConnection}
                className="text-[#c4ff20] hover:underline cursor-pointer font-medium"
              >
                {cryptoConnected ? 'Switch' : 'Connect'}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 flex flex-col sm:flex-row lg:flex-col gap-2.5">
          <button
            type="button"
            onClick={() => onOpenTransfer('deposit')}
            className="w-full px-4 py-2.5 rounded-full bg-[#c4ff20] text-[#080b0d] text-sm font-semibold hover:bg-[#d4ff57] transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <ArrowDownLeft className="w-4 h-4" />
            Deposit Funds
          </button>
          <button
            type="button"
            onClick={() => onOpenTransfer('withdrawal')}
            className="w-full px-4 py-2.5 rounded-full bg-[#12181d] border border-white/15 text-[#f3f6f8] text-sm font-semibold hover:border-white/30 transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <ArrowUpRight className="w-4 h-4" />
            Withdraw Funds
          </button>
        </div>
      </section>

      {/* Transactions & Escrow Ledger */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#f3f6f8]">
              Transactions & Escrow Ledger
            </h2>
            <p className="text-xs text-[#8b98a5] mt-0.5">
              Auditable history of E-Mpesa STK deposits, B2C payouts, crypto transfers, and deal
              escrow settlements.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#5c6873] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchRef}
                onChange={(e) => setSearchRef(e.target.value)}
                placeholder="Search receipt, tx hash, deal..."
                className="w-full sm:w-56 pl-9 pr-3 py-1.5 rounded-lg bg-[#0b0f13] border border-white/15 text-xs text-[#f3f6f8] placeholder:text-[#5c6873] focus:outline-none focus:border-[#c4ff20]"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0e1317] border border-white/10">
              {(
                [
                  ['all', 'All'],
                  ['deposit', 'Deposits'],
                  ['withdrawal', 'Withdrawals'],
                  ['escrow', 'Escrow'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTxFilter(id)}
                  className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    txFilter === id
                      ? 'bg-[#12181d] text-[#c4ff20] border border-white/15'
                      : 'text-[#8b98a5] hover:text-[#f3f6f8]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0e1317] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#8b98a5]">
                <th className="py-3 px-4 font-medium">Type & Rail</th>
                <th className="py-3 px-4 font-medium">Reference / Hash</th>
                <th className="py-3 px-4 font-medium">Account / Deal</th>
                <th className="py-3 px-4 font-medium text-right">Amount (USD)</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredTx.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-[#8b98a5]">
                    No transactions match this filter.
                  </td>
                </tr>
              ) : (
                filteredTx.map((tx) => (
                  <tr key={tx.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#f3f6f8] capitalize">
                        {tx.type.replace('_', ' ')}
                      </div>
                      <div className="text-xs text-[#8b98a5]">{tx.method}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#f3f6f8]">
                      {tx.reference}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#8b98a5]">
                      <div className="text-[#f3f6f8]">{tx.accountDetail}</div>
                      {tx.localEquivalent && (
                        <div className="font-mono text-[#5c6873]">{tx.localEquivalent}</div>
                      )}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                        tx.type === 'deposit'
                          ? 'text-[#3ddc84]'
                          : tx.type === 'withdrawal'
                            ? 'text-[#f5b942]'
                            : 'text-[#f3f6f8]'
                      }`}
                    >
                      {tx.type === 'deposit' ? '+' : tx.type === 'withdrawal' ? '-' : ''}
                      {formatUsdPrecise(tx.amountUsd)}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span
                        className={
                          tx.status === 'Settled'
                            ? 'text-[#52a8ff] font-medium'
                            : tx.status === 'Escrow Funded'
                              ? 'text-[#f5b942] font-medium'
                              : 'text-[#3ddc84] font-medium'
                        }
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-[#8b98a5]">
                      {tx.timestamp}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Promoted Ad Campaigns Control */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-[#f3f6f8]">Ad Promotion Placements</h2>
          <p className="text-xs text-[#8b98a5] mt-0.5">
            Boost priority visibility for active deal listings in the Marketplace feed ($250/campaign).
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0e1317] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#8b98a5]">
                <th className="py-3 px-4 font-medium">Listing</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium text-right">Current Bid</th>
                <th className="py-3 px-4 font-medium">Placement</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {deals.map((deal) => (
                <tr key={deal.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onOpenDealRoom(deal.id)}
                      className="font-medium text-[#f3f6f8] hover:text-[#c4ff20] transition-colors cursor-pointer text-left"
                    >
                      {deal.title}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#8b98a5]">{deal.category}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#f3f6f8]">
                    {formatUsd(deal.currentOffer)}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span className={deal.promoted ? 'text-[#c4ff20] font-medium' : 'text-[#8b98a5]'}>
                      {deal.promoted ? 'Promoted Top Slot' : 'Standard Feed'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onTogglePromote(deal.id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                        deal.promoted
                          ? 'bg-[#12181d] border border-white/15 text-[#8b98a5] hover:text-[#f3f6f8]'
                          : 'bg-[#c4ff20] text-[#080b0d] hover:bg-[#d4ff57]'
                      }`}
                    >
                      {deal.promoted ? 'Pause Boost' : 'Promote ($250)'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
