import { useState } from 'react';
import { TopBar } from '@/components/TopBar/TopBar';
import { DevicePanel } from '@/components/DevicePanel/DeviceGroup';
import { TempMonitor } from '@/components/TempMonitor/TempMonitor';
import { AlertPanel } from '@/components/AlertPanel/AlertPanel';
import { FuseBanner } from '@/components/AlertPanel/FuseBanner';
import { DependencyView } from '@/components/DependencyTree/DependencyView';
import { PartsCabinet } from '@/components/PartsCabinet/PartsCabinet';
import { useTemperatureSimulation } from '@/hooks/useTemperatureSimulation';
import { useMonitorStore } from '@/store/useMonitorStore';
import { DEVICE_GROUPS } from '@/data/mockData';
import { Cpu, Package } from 'lucide-react';

type LeftTab = 'devices' | 'parts';

export default function Home() {
  useTemperatureSimulation();
  const { alerts, visualFlash, parts } = useMonitorStore();
  const [leftTab, setLeftTab] = useState<LeftTab>('devices');

  const lowStockCount = Object.values(parts).filter(p => {
    if (p.stock <= 0) return true;
    if (p.stock <= Math.ceil(p.safetyLine / 2)) return true;
    if (p.stock <= p.safetyLine) return true;
    return false;
  }).length;

  return (
    <div className={`w-screen h-screen flex flex-col bg-cyber-bg overflow-hidden relative
      ${visualFlash === 'fault' ? 'flash-fault' : ''}
      ${visualFlash === 'fuse' ? 'flash-fuse' : ''}
    `}>
      <div className="absolute inset-0 pointer-events-none cyber-grid opacity-30" />
      <div className="absolute inset-0 pointer-events-none bg-noise" />

      <TopBar />

      <div className="flex-1 flex overflow-hidden relative z-10">
        {/* LEFT PANEL */}
        <div className="w-[42%] xl:w-[44%] h-full border-r border-cyber-line/70 p-4 flex flex-col gap-4 bg-cyber-bg/60 min-h-0">
          {/* TAB SWITCHER */}
          <div className="flex-shrink-0 flex gap-1.5">
            <button
              onClick={() => setLeftTab('devices')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-md text-[11px] font-mono tracking-wider transition-all border-b-2
                ${leftTab === 'devices'
                  ? 'bg-cyber-panel/70 text-cyber-cyan border-cyber-cyan neon-text-cyan'
                  : 'bg-cyber-bg/40 text-slate-500 border-transparent hover:text-slate-300'
                }`}
              data-testid="tab-devices"
            >
              <Cpu size={12} />
              设备监控
            </button>
            <button
              onClick={() => setLeftTab('parts')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-md text-[11px] font-mono tracking-wider transition-all border-b-2 relative
                ${leftTab === 'parts'
                  ? 'bg-cyber-panel/70 text-cyber-cyan border-cyber-cyan neon-text-cyan'
                  : 'bg-cyber-bg/40 text-slate-500 border-transparent hover:text-slate-300'
                }`}
              data-testid="tab-parts"
            >
              <Package size={12} />
              备件库存柜
              {lowStockCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full
                  bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center
                  border border-rose-400/60 animate-pulse-led">
                  {lowStockCount > 9 ? '9+' : lowStockCount}
                </span>
              )}
            </button>
          </div>

          {/* TAB CONTENT */}
          <div className="flex-1 flex flex-col gap-4 min-h-0 overflow-hidden">
            {leftTab === 'devices' && (
              <>
                <div className="flex-1 min-h-0">
                  <DevicePanel groups={DEVICE_GROUPS} />
                </div>
                <div className="flex-shrink-0">
                  <DependencyView />
                </div>
              </>
            )}
            {leftTab === 'parts' && (
              <div className="flex-1 min-h-0">
                <PartsCabinet />
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="flex-1 h-full flex flex-col gap-4 p-4 bg-cyber-bg/50 min-h-0">
          <FuseBanner />

          <div className="flex-1 grid grid-rows-[auto_1fr] gap-4 min-h-0">
            <div className="flex-1 min-h-0 overflow-hidden">
              <TempMonitor />
            </div>
            <AlertPanel alerts={alerts} />
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-cyber-cyan/50 to-transparent pointer-events-none" />
      <div className="absolute top-14 left-0 w-0.5 bottom-0 bg-gradient-to-b from-cyber-cyan/40 via-transparent to-cyber-cyan/40 pointer-events-none" style={{ left: '42%' }} />
    </div>
  );
}
