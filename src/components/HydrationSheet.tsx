import { useState } from 'react';
import { Bell, Droplets, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../store/useAppStore';
import { formatTime12h } from '../utils/date';
import { BottomSheet, Button, InputField } from './ui/Primitives';
import { ProgressRing } from './ui/Charts';

export function HydrationSheet({
  open,
  onClose,
  onOpenReminders,
}: {
  open: boolean;
  onClose: () => void;
  onOpenReminders: () => void;
}) {
  const {
    state,
    todayKey,
    todayWaterMl,
    targets,
    addWater,
    undoLastWater,
    updateCustomTargets,
  } = useApp();
  const [customMl, setCustomMl] = useState('300');
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(targets.waterMl));

  const todayLogs = [...state.waterLogs]
    .filter((w) => w.date === todayKey)
    .sort((a, b) => b.timestamp - a.timestamp);

  const pct = targets.waterMl > 0 ? Math.round((todayWaterMl / targets.waterMl) * 100) : 0;
  const remaining = Math.max(0, targets.waterMl - todayWaterMl);

  const saveGoal = () => {
    const val = Math.max(500, Math.min(6000, Number(goalDraft) || 2500));
    updateCustomTargets({ useCustomWater: true, waterMl: val });
    setEditingGoal(false);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Hydration Tracker"
      subtitle="General estimate — adjust freely for heat or sweat"
    >
      <div className="space-y-5">
        <div className="flex flex-col items-center py-2">
          <ProgressRing size={156} strokeWidth={12} percent={pct} color="#0EA5E9">
            <Droplets className="h-5 w-5 text-sky-400 mb-1" />
            <div className="text-2xl font-black tabular-nums">
              {todayWaterMl}
              <span className="text-xs font-medium text-[var(--text-muted)] ml-0.5">ml</span>
            </div>
            <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
              of {targets.waterMl} ml ({pct}%)
            </div>
          </ProgressRing>
          <p className="text-xs text-[var(--text-muted)] mt-3 tabular-nums">
            {remaining > 0 ? `${remaining} ml remaining today` : 'Daily hydration goal reached!'}
          </p>
        </div>

        {/* Quick-Add Buttons */}
        <div className="grid grid-cols-3 gap-2.5">
          {[100, 250, 500].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => addWater(amt)}
              className="rounded-2xl bg-sky-500/12 hover:bg-sky-500/20 border border-sky-500/25 py-3.5 flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span className="text-base font-extrabold text-sky-400 tabular-nums">
                +{amt} ml
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">
                {amt === 100 ? 'Quick sip' : amt === 250 ? '1 glass' : '1 bottle'}
              </span>
            </button>
          ))}
        </div>

        {/* Custom Amount */}
        <div className="flex gap-2">
          <InputField
            type="number"
            min={25}
            max={2000}
            value={customMl}
            onChange={(e) => setCustomMl(e.target.value)}
            placeholder="Custom ml"
            className="flex-1"
          />
          <Button
            variant="secondary"
            onClick={() => {
              const v = Number(customMl);
              if (v >= 25 && v <= 2000) addWater(Math.round(v));
            }}
          >
            Add
          </Button>
          {todayLogs.length > 0 && (
            <Button
              variant="ghost"
              onClick={() => undoLastWater()}
              title="Undo last entry"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Target Editor */}
        <div className="rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400" />
              Daily Target ({state.customTargets.useCustomWater ? 'Custom' : 'Auto'})
            </div>
            <button
              type="button"
              onClick={() => {
                setGoalDraft(String(targets.waterMl));
                setEditingGoal((v) => !v);
              }}
              className="text-xs font-semibold text-sky-400 cursor-pointer"
            >
              {editingGoal ? 'Cancel' : 'Edit'}
            </button>
          </div>
          {editingGoal ? (
            <div className="flex items-center gap-2">
              <InputField
                type="number"
                min={500}
                max={6000}
                step={50}
                value={goalDraft}
                onChange={(e) => setGoalDraft(e.target.value)}
                className="flex-1"
              />
              <Button size="sm" onClick={saveGoal}>
                Save
              </Button>
              {state.customTargets.useCustomWater && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    updateCustomTargets({ useCustomWater: false });
                    setEditingGoal(false);
                  }}
                >
                  Auto
                </Button>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
              {targets.explanations.water}
            </p>
          )}
        </div>

        {/* Reminders Link */}
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            onClose();
            onOpenReminders();
          }}
        >
          <Bell className="h-4 w-4 text-sky-400" />
          Customize Android water notifications
        </Button>

        {/* Today's Entries */}
        {todayLogs.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[var(--text-muted)]">
              Today’s log ({todayLogs.length})
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {todayLogs.map((log) => {
                const dt = new Date(log.timestamp);
                const hhmm = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
                return (
                  <div
                    key={log.id}
                    className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-[var(--surface-2)]"
                  >
                    <span className="font-semibold text-sky-400 tabular-nums">
                      +{log.amountMl} ml
                    </span>
                    <span className="text-[var(--text-subtle)] tabular-nums">
                      {formatTime12h(hhmm)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
