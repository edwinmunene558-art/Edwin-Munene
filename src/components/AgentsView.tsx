import React from 'react';
import { Check, SlidersHorizontal, X } from 'lucide-react';
import { AgentConfig, PendingApproval } from '../types';
import { formatUsd } from '../utils/format';

interface AgentsViewProps {
  agents: AgentConfig[];
  approvals: PendingApproval[];
  closedByAiThisWeek: number;
  onToggleAgent: (agentId: string) => void;
  onOpenAgentRules: (agent: AgentConfig) => void;
  onApproveDeal: (approvalId: string) => void;
  onRejectApproval: (approvalId: string) => void;
  onOpenDealRoom: (dealId: string) => void;
}

export const AgentsView: React.FC<AgentsViewProps> = ({
  agents,
  approvals,
  closedByAiThisWeek,
  onToggleAgent,
  onOpenAgentRules,
  onApproveDeal,
  onRejectApproval,
  onOpenDealRoom,
}) => {
  const activeCount = agents.filter((a) => a.active).length;

  return (
    <div className="space-y-8">
      {/* Agents Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl border border-white/10 bg-[#0e1317] p-6 sm:p-8 items-center">
        <div className="lg:col-span-5 space-y-2">
          <p className="text-xs font-medium text-[#c4ff20]">Autonomous Agent Desk</p>
          <p className="text-5xl font-extrabold font-mono tabular-nums text-[#f3f6f8] leading-none">
            {closedByAiThisWeek}
          </p>
          <p className="text-sm text-[#8b98a5]">
            Deals closed by AI agents this week · {activeCount} of {agents.length} agents active
          </p>
        </div>

        <div className="lg:col-span-7 space-y-3 border-t lg:border-t-0 lg:border-l border-white/10 pt-5 lg:pt-0 lg:pl-7">
          <h2 className="text-lg font-bold text-[#f3f6f8]">
            Guardrail-Enforced Autonomous Execution
          </h2>
          <p className="text-sm text-[#8b98a5] leading-relaxed">
            Each agent operates strictly inside your configured floor prices, discount caps, and
            human sign-off thresholds. Toggle any agent offline instantly or edit its rules below.
          </p>
        </div>
      </section>

      {/* Agent Rows */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#f3f6f8]">Active Deal Agents</h2>
          <span className="text-xs text-[#8b98a5]">Real-time policy enforcement</span>
        </div>

        <div className="space-y-3">
          {agents.map((agent) => (
            <div
              key={agent.id}
              className="rounded-xl border border-white/10 bg-[#0e1317] p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center"
            >
              <div className="lg:col-span-5 space-y-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-base font-bold text-[#f3f6f8]">{agent.name}</h3>
                  <span
                    className={`text-xs font-medium ${
                      agent.active ? 'text-[#c4ff20]' : 'text-[#8b98a5]'
                    }`}
                  >
                    {agent.active ? 'Active' : 'Paused'}
                  </span>
                </div>
                <p className="text-xs text-[#8b98a5] leading-relaxed">{agent.role}</p>
                <p className="text-xs text-[#5c6873] pt-1">
                  Rule: <span className="text-[#8b98a5]">{agent.guardrailRule}</span>
                </p>
              </div>

              <div className="lg:col-span-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#8b98a5]">Performance</span>
                  <span className="font-mono tabular-nums text-[#f3f6f8] font-medium">
                    {agent.metricLabel}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#1a2229] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      agent.active ? 'bg-[#c4ff20]' : 'bg-[#5c6873]'
                    }`}
                    style={{ width: `${agent.progress}%` }}
                  />
                </div>
              </div>

              <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-3">
                <button
                  type="button"
                  onClick={() => onOpenAgentRules(agent)}
                  className="px-3 py-1.5 rounded-lg border border-white/15 bg-[#12181d] text-xs font-medium text-[#f3f6f8] hover:border-white/30 transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Edit Guardrails
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={agent.active}
                  aria-label={`Toggle ${agent.name}`}
                  onClick={() => onToggleAgent(agent.id)}
                  className={`relative w-11 h-6 rounded-full border transition-colors cursor-pointer shrink-0 ${
                    agent.active
                      ? 'bg-[#c4ff20] border-[#c4ff20]'
                      : 'bg-[#232d36] border-white/15'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full transition-transform ${
                      agent.active
                        ? 'translate-x-5.5 bg-[#080b0d]'
                        : 'translate-x-1 bg-[#f3f6f8]'
                    }`}
                  />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Pending Human Final Approval Queue */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#f3f6f8]">Pending Human Final Approval</h2>
            <p className="text-xs text-[#8b98a5] mt-0.5">
              High-value settlements queued by Deal Closer AI for final human release.
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs text-[#f5b942] font-semibold">
            {approvals.length} pending
          </span>
        </div>

        {approvals.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#0e1317] p-8 text-center">
            <p className="text-sm font-medium text-[#f3f6f8]">All approvals cleared</p>
            <p className="text-xs text-[#8b98a5] mt-1">
              Deals meeting your floor price and human sign-off threshold will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {approvals.map((appr) => (
              <div
                key={appr.id}
                className="rounded-xl border border-[#f5b942]/30 bg-[#0e1317] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#8b98a5]">
                    <span className="text-[#f5b942] font-medium">Awaiting Sign-off</span>
                    <span>·</span>
                    <span>{appr.buyer}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">{appr.timestamp}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDealRoom(appr.dealId)}
                    className="text-base font-bold text-[#f3f6f8] hover:text-[#c4ff20] transition-colors text-left cursor-pointer"
                  >
                    {appr.dealTitle}
                  </button>
                  <p className="text-xs text-[#8b98a5]">{appr.agentNote}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <span className="text-lg font-bold font-mono tabular-nums text-[#c4ff20] mr-2">
                    {formatUsd(appr.proposedPrice)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRejectApproval(appr.id)}
                    className="px-3.5 py-2 rounded-full border border-white/15 text-xs font-medium text-[#8b98a5] hover:text-[#f3f6f8] hover:border-white/30 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5" />
                    Return to Negotiation
                  </button>
                  <button
                    type="button"
                    onClick={() => onApproveDeal(appr.id)}
                    className="px-4 py-2 rounded-full bg-[#c4ff20] text-[#080b0d] text-xs font-semibold hover:bg-[#d4ff57] transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve & Settle
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
