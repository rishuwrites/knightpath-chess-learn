import React from 'react';
import { Volume2, X } from 'lucide-react';
import type { BoardThemeId, UserPreferences } from '../types/curriculum';
import { BOARD_THEMES } from './ChessBoard';
import { voice } from '../lib/voice';

interface SettingsModalProps {
  preferences: UserPreferences;
  onChange: (next: Partial<UserPreferences>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ preferences, onChange, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-[#262421] border border-white/15 rounded-2xl w-full max-w-sm p-5 shadow-2xl animate-modal-in space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-white">Board & Audio Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/10 text-[#b0ada8] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Theme Picker */}
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#b0ada8] mb-2.5">
            Board Theme
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
              const t = BOARD_THEMES[id];
              const active = preferences.boardTheme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChange({ boardTheme: id })}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-white/10 border-[#81b64c]'
                      : 'bg-[#1f1e1b] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="w-7 h-7 rounded overflow-hidden grid grid-cols-2 grid-rows-2 shrink-0">
                    <div style={{ backgroundColor: t.light }} />
                    <div style={{ backgroundColor: t.dark }} />
                    <div style={{ backgroundColor: t.dark }} />
                    <div style={{ backgroundColor: t.light }} />
                  </div>
                  <span className="text-xs font-bold text-white">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggles */}
        <div className="space-y-3">
          {[
            { key: 'voiceEnabled' as const, label: 'Coach Voice Narration' },
            { key: 'soundEnabled' as const, label: 'Board Sound Effects' },
            { key: 'showCoordinates' as const, label: 'Board Coordinates' },
            { key: 'showLegalDots' as const, label: 'Legal Move Dots' },
          ].map(({ key, label }) => (
            <label
              key={key}
              className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#1f1e1b] border border-white/10 cursor-pointer"
            >
              <span className="text-sm font-bold text-white">{label}</span>
              <input
                type="checkbox"
                checked={preferences[key]}
                onChange={(e) => onChange({ [key]: e.target.checked })}
                className="w-4 h-4 accent-[#81b64c] cursor-pointer"
              />
            </label>
          ))}
        </div>

        <button
          type="button"
          onClick={() => voice.speak('Hello! I am Coach Alex. Let us learn chess together!', true)}
          className="btn-3d-dark w-full py-2 text-xs flex items-center justify-center gap-1.5"
        >
          <Volume2 className="w-4 h-4 text-[#95c95e]" />
          Test Coach Voice
        </button>

        <button type="button" onClick={onClose} className="btn-3d-green w-full py-2.5 text-sm">
          Done
        </button>
      </div>
    </div>
  );
};
