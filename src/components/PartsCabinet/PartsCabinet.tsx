import React, { useState } from 'react';
import { useMonitorStore } from '../../store/useMonitorStore';
import { Part, PartAlertLevel } from '../../types';
import {
  Package, AlertTriangle, AlertOctagon, Plus, RefreshCw,
  CheckCircle, Box, Zap,
} from 'lucide-react';

function getPartLevel(part: Part): PartAlertLevel {
  if (part.stock <= 0) return 'critical';
  if (part.stock <= Math.ceil(part.safetyLine / 2)) return 'critical';
  if (part.stock <= part.safetyLine) return 'low';
  return 'normal';
}

const LEVEL_STYLE: Record<PartAlertLevel, {
  icon: React.ReactNode;
  bg: string;
  border: string;
  text: string;
  bar: string;
  badge: string;
  label: string;
}> = {
  normal: {
    icon: <CheckCircle size={12} />,
    bg: 'bg-emerald-950/20',
    border: 'border-emerald-500/40',
    text: 'text-emerald-400',
    bar: 'bg-gradient-to-r from-emerald-500 to-emerald-400',
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
    label: '充足',
  },
  low: {
    icon: <AlertTriangle size={12} />,
    bg: 'bg-amber-950/30',
    border: 'border-amber-500/50',
    text: 'text-amber-400',
    bar: 'bg-gradient-to-r from-amber-500 to-amber-400',
    badge: 'bg-amber-500/20 text-amber-400 border-amber-500/50',
    label: '偏低',
  },
  critical: {
    icon: <AlertOctagon size={12} />,
    bg: 'bg-rose-950/40',
    border: 'border-rose-500/60',
    text: 'text-rose-400',
    bar: 'bg-gradient-to-r from-rose-500 to-red-400',
    badge: 'bg-rose-500/25 text-rose-400 border-rose-500/60 animate-blink-led',
    label: '告急',
  },
};

export const PartsCabinet: React.FC = () => {
  const { parts, devices, restockPart } = useMonitorStore();
  const [restockAmounts, setRestockAmounts] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<string | null>(null);

  const partsList = Object.values(parts);
  const totalParts = partsList.length;
  const lowStockCount = partsList.filter(p => getPartLevel(p) !== 'normal').length;
  const criticalCount = partsList.filter(p => getPartLevel(p) === 'critical').length;
  const totalStock = partsList.reduce((s, p) => s + p.stock, 0);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleRestock = (partId: string) => {
    const amount = restockAmounts[partId] ?? 1;
    const result = restockPart(partId, amount);
    showToast(result.message || (result.success ? '补货成功' : '补货失败'));
    if (result.success) {
      setRestockAmounts(prev => ({ ...prev, [partId]: 1 }));
    }
  };

  const handleBatchRestock = () => {
    const criticalParts = partsList.filter(p => getPartLevel(p) === 'critical');
    if (criticalParts.length === 0) {
      showToast('暂无告急备件');
      return;
    }
    const msgs: string[] = [];
    for (const p of criticalParts) {
      const needed = Math.max(p.safetyLine * 2 - p.stock, p.safetyLine);
      const r = restockPart(p.partId, needed);
      if (r.success) msgs.push(`${p.name}+${needed}`);
    }
    showToast(msgs.length > 0 ? `批量补货: ${msgs.join(', ')}` : '批量补货失败');
  };

  return (
    <div className="rounded-lg border border-cyber-line bg-cyber-panel/70 p-3 relative overflow-hidden hud-corner h-full flex flex-col min-h-0">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2 flex-shrink-0">
        <div className="flex items-center gap-2">
          <Package size={14} className="text-cyber-cyan" />
          <span className="font-orbitron text-xs tracking-[0.15em] text-cyber-cyan neon-text-cyan">
            备件库存柜
          </span>
          <span className="text-[10px] font-mono text-slate-500">
            {totalParts} 类 · {totalStock} 件
          </span>
          {criticalCount > 0 && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border
              bg-rose-500/20 text-rose-400 border-rose-500/50 animate-blink-led">
              {criticalCount} 项告急
            </span>
          )}
          {lowStockCount > 0 && criticalCount === 0 && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border
              bg-amber-500/20 text-amber-400 border-amber-500/50">
              {lowStockCount} 项偏低
            </span>
          )}
        </div>
        <button
          onClick={handleBatchRestock}
          disabled={criticalCount === 0}
          className={`text-[10px] font-mono px-2.5 py-1 rounded border flex items-center gap-1 transition-all
            ${criticalCount > 0
              ? 'bg-cyber-cyan/15 text-cyber-cyan border-cyber-cyan/50 hover:bg-cyber-cyan/25 shadow-neon-cyan'
              : 'bg-slate-800/50 text-slate-500 border-slate-700/50 cursor-not-allowed'
            }`}
          data-testid="batch-restock-btn"
        >
          <RefreshCw size={10} />
          一键补货告急件
        </button>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 space-y-2 min-h-0">
        {partsList.map(part => {
          const level = getPartLevel(part);
          const style = LEVEL_STYLE[level];
          const displayStock = Math.max(part.stock, 0);
          const refStock = Math.max(part.safetyLine * 3, part.safetyLine + displayStock);
          const pct = Math.min(100, (displayStock / refStock) * 100);
          const deviceNames = part.compatibleDevices
            .map(id => devices[id]?.name || id)
            .slice(0, 3)
            .join('、');
          const extraCount = part.compatibleDevices.length - 3;

          return (
            <div
              key={part.partId}
              className={`relative rounded border ${style.border} ${style.bg} p-2.5 transition-all
                ${level === 'critical' ? 'shadow-neon-red animate-pulse-led' : ''}
                ${level === 'low' ? 'shadow-neon-amber' : ''}
              `}
              data-testid={`part-card-${part.partId}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${style.badge}`}>
                      <span className="inline-flex items-center gap-1">{style.icon}{style.label}</span>
                    </span>
                    <span className="text-[10px] font-mono text-cyber-grey">
                      {part.partId}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <Box size={11} className={style.text} />
                    <span className="text-xs text-slate-200 font-medium">
                      {part.name}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 mt-1 flex items-center gap-1">
                    <Zap size={9} />
                    适配: {deviceNames}{extraCount > 0 && ` +${extraCount}`}
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-2 rounded-full bg-slate-800/70 overflow-hidden border border-slate-700/50">
                      <div
                        className={`h-full ${style.bar} transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className={`font-mono text-xs font-bold ${style.text} min-w-[70px] text-right`}>
                      {displayStock} / 安全线 {part.safetyLine}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center gap-1 flex-shrink-0">
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={1}
                      value={restockAmounts[part.partId] ?? 1}
                      onChange={e => setRestockAmounts(prev => ({
                        ...prev,
                        [part.partId]: Math.max(1, parseInt(e.target.value) || 1),
                      }))}
                      className="w-12 text-[11px] font-mono text-center bg-slate-900/60
                        border border-cyber-line rounded px-1 py-1 text-cyber-cyan
                        focus:outline-none focus:border-cyber-cyan/60
                        [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none
                        [&::-webkit-inner-spin-button]:appearance-none"
                      data-testid={`restock-input-${part.partId}`}
                    />
                    <button
                      onClick={() => handleRestock(part.partId)}
                      className="flex items-center gap-1 text-[10px] font-mono px-2 py-1 rounded
                        bg-cyber-cyan/15 text-cyber-cyan border border-cyber-cyan/50
                        hover:bg-cyber-cyan/25 transition-all shadow-neon-cyan"
                      data-testid={`restock-btn-${part.partId}`}
                    >
                      <Plus size={10} />
                      补货
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {toast && (
        <div className="absolute top-10 left-1/2 -translate-x-1/2 z-20
          px-3 py-2 rounded border bg-cyber-panel/95 border-cyber-cyan/50
          text-[11px] font-mono text-cyber-cyan shadow-neon-cyan backdrop-blur
          animate-bounce-in"
          data-testid="toast-message"
        >
          {toast}
        </div>
      )}
    </div>
  );
};
