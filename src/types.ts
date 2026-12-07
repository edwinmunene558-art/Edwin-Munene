export type ViewId = 'home' | 'dealroom' | 'agents' | 'ledger';

export type DealCategory =
  | 'Commercial Real Estate'
  | 'Logistics & Freight'
  | 'SaaS & Digital'
  | 'Advisory & Services';

export type DealStatus = 'Negotiating' | 'Pending Approval' | 'Escrow Funded' | 'Settled';

export interface DealEvent {
  id: string;
  actor: string;
  role: 'buyer' | 'seller' | 'ai' | 'system';
  type: 'offer' | 'counter' | 'message' | 'escrow' | 'closed';
  amount?: number;
  text: string;
  timestamp: string;
}

export interface Deal {
  id: string;
  title: string;
  category: DealCategory;
  description: string;
  askingPrice: number;
  floorPrice: number;
  currentOffer: number;
  seller: string;
  buyer: string;
  aiEnabled: boolean;
  promoted: boolean;
  escrowFunded: boolean;
  status: DealStatus;
  events: DealEvent[];
}

export interface AgentConfig {
  id: string;
  name: string;
  role: string;
  active: boolean;
  progress: number;
  metricLabel: string;
  guardrailRule: string;
  maxDiscountPct: number;
  autoApproveLimit: number;
}

export type TransferDirection = 'deposit' | 'withdrawal';
export type TransferRail = 'mpesa' | 'crypto';

export type CryptoNetwork =
  | 'USDC (Base)'
  | 'USDT (TRC-20)'
  | 'ETH (Ethereum)'
  | 'SOL (Solana)';

export interface WalletTransaction {
  id: string;
  type: 'deposit' | 'withdrawal' | 'escrow' | 'settlement' | 'ad_boost';
  method: 'E-Mpesa' | 'Crypto Wallet' | 'Escrow Ledger';
  reference: string;
  accountDetail: string;
  amountUsd: number;
  localEquivalent?: string;
  status: 'Completed' | 'Escrow Funded' | 'Settled';
  timestamp: string;
}

export interface PendingApproval {
  id: string;
  dealId: string;
  dealTitle: string;
  buyer: string;
  proposedPrice: number;
  agentNote: string;
  timestamp: string;
}

export interface UserSession {
  signedIn: boolean;
  name: string;
  email: string;
  role: 'Buyer & Seller' | 'Institutional Buyer' | 'Deal Broker';
}

export interface MarketplaceState {
  walletBalanceUsd: number;
  mpesaPhone: string;
  cryptoConnected: boolean;
  cryptoAddress: string;
  deals: Deal[];
  selectedDealId: string;
  agents: AgentConfig[];
  approvals: PendingApproval[];
  transactions: WalletTransaction[];
  closedByAiThisWeek: number;
  user: UserSession;
}
