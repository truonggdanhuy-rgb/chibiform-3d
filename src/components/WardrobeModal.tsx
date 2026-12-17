import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BookmarkPlus,
  Footprints,
  Glasses,
  Palette,
  RotateCw,
  Scissors,
  Shirt,
  Shuffle,
  Smile,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  ACCESSORY_ITEMS,
  BLUSH_ITEMS,
  BOTTOM_ITEMS,
  BROW_ITEMS,
  CHARACTER_PRESETS,
  COLOR_PALETTE,
  EXPRESSION_PRESETS,
  EYE_ITEMS,
  HAIR_ITEMS,
  HANDHELD_ITEMS,
  MOUTH_ITEMS,
  POSE_ITEMS,
  SHOE_ITEMS,
  SKIN_TONES,
  TOP_ITEMS,
} from '../data/wardrobe';
import {
  animateCharacterRig,
  buildChibiCharacter,
  disposeCharacterRig,
  type CharacterRig,
} from '../three/CharacterBuilder';
import type {
  AccessoryId,
  CharacterConfig,
  GenderTag,
} from '../types/character';
import type { WardrobeTabId } from './Viewport3D';

interface WardrobeModalProps {
  open: boolean;
  onClose: () => void;
  activeTab: WardrobeTabId;
  onChangeTab: (tab: WardrobeTabId) => void;
  config: CharacterConfig;
  onUpdateConfig: (patch: Partial<CharacterConfig>) => void;
  onApplyPreset: (presetConfig: CharacterConfig) => void;
  onRandomize: () => void;
  onSaveLook: () => void;
  savedOutfits: CharacterConfig[];
  onDeleteSavedOutfit: (id: string) => void;
  showDuo: boolean;
  activeSlot: 'primary' | 'partner';
  onChangeActiveSlot: (slot: 'primary' | 'partner') => void;
}

const TABS: { id: WardrobeTabId; label: string; icon: React.ReactNode }[] = [
  { id: 'presets', label: 'Mẫu Chuẩn', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'face', label: 'Khuôn Mặt', icon: <Smile className="w-4 h-4" /> },
  { id: 'hair', label: 'Tóc', icon: <Scissors className="w-4 h-4" /> },
  { id: 'top', label: 'Áo & Váy', icon: <Shirt className="w-4 h-4" /> },
  { id: 'bottom', label: 'Quần & Tất', icon: <User className="w-4 h-4" /> },
  { id: 'shoes', label: 'Giày', icon: <Footprints className="w-4 h-4" /> },
  { id: 'accessories', label: 'Phụ Kiện', icon: <Glasses className="w-4 h-4" /> },
];

export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  open,
  onClose,
  activeTab,
  onChangeTab,
  config,
  onUpdateConfig,
  onApplyPreset,
  onRandomize,
  onSaveLook,
  savedOutfits,
  onDeleteSavedOutfit,
  showDuo,
  activeSlot,
  onChangeActiveSlot,
}) => {
  const [genderFilter, setGenderFilter] = useState<GenderTag>('all');
  const [previewZoom, setPreviewZoom] = useState<'full' | 'face'>('full');

  if (!open) return null;

  const matchesGender = (tag: Exclude<GenderTag, 'all'>) => {
    if (genderFilter === 'all') return true;
    return tag === genderFilter || tag === 'unisex';
  };

  const toggleAccessory = (id: AccessoryId) => {
    const exists = config.accessories.includes(id);
    onUpdateConfig({
      accessories: exists
        ? config.accessories.filter((a) => a !== id)
        : [...config.accessories, id],
    });
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/45 flex items-center justify-center p-2 sm:p-4">
      <div className="w-full h-full max-w-[1040px] max-h-[920px] bg-white border border-zinc-200 rounded-[28px] shadow-2xl flex flex-col overflow-hidden">
        {/* Top White Category Bar (matches user's clean reference bar, enlarged for square & portrait screens) */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-5 py-3 border-b border-zinc-100 bg-white shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto tray-scroll py-0.5">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    onChangeTab(tab.id);
                    if (tab.id === 'face') setPreviewZoom('face');
                    else if (tab.id === 'shoes' || tab.id === 'presets') {
                      setPreviewZoom('full');
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-zinc-900 text-white shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {showDuo && (
              <div className="hidden sm:inline-flex items-center p-1 rounded-xl bg-zinc-100">
                <button
                  type="button"
                  onClick={() => onChangeActiveSlot('primary')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeSlot === 'primary'
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  NV 1
                </button>
                <button
                  type="button"
                  onClick={() => onChangeActiveSlot('partner')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeSlot === 'partner'
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  NV 2
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng tủ đồ"
              className="w-10 h-10 rounded-2xl bg-zinc-100 text-zinc-700 hover:bg-zinc-200 hover:text-zinc-950 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Split Studio: Left = Live 3D Preview + Randomize | Right/Bottom = Big Item Grid */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
          {/* Left Preview Column */}
          <div className="w-full sm:w-[40%] md:w-[38%] h-[42%] sm:h-full bg-[#f5efe8] border-b sm:border-b-0 sm:border-r border-zinc-200/80 p-3 sm:p-4 flex flex-col gap-2.5 shrink-0">
            <div className="relative flex-1 min-h-0 rounded-2xl overflow-hidden bg-gradient-to-b from-[#fdf8f2] to-[#efe5d8] border border-zinc-200/70">
              <CharacterPreview3D config={config} zoomMode={previewZoom} />

              {/* Preview controls (Zoom + Drag hint) */}
              <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/90 border border-zinc-200/80 text-[11px] font-medium text-zinc-600">
                  <RotateCw className="w-3 h-3" />
                  Vuốt xoay 360°
                </span>

                <div className="pointer-events-auto flex items-center gap-1 bg-white/90 border border-zinc-200/80 rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewZoom('full')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      previewZoom === 'full'
                        ? 'bg-zinc-900 text-white'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    Toàn thân
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom('face')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      previewZoom === 'face'
                        ? 'bg-zinc-900 text-white'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    Cận mặt
                  </button>
                </div>
              </div>

              {/* Compact Pose Selector at bottom of preview */}
              <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center gap-1 overflow-x-auto tray-scroll">
                {POSE_ITEMS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onUpdateConfig({ pose: p.id })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      config.pose === p.id
                        ? 'bg-zinc-900 text-white'
                        : 'bg-white/90 text-zinc-700 border border-zinc-200/80 hover:bg-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons right under Preview: Phối Ngẫu Nhiên + Lưu Bộ Này */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onRandomize}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-zinc-900 text-white hover:bg-zinc-800 text-sm font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="w-4 h-4" />
                Phối Ngẫu Nhiên
              </button>

              <button
                type="button"
                onClick={onSaveLook}
                title="Lưu bộ phối đồ hiện tại"
                className="inline-flex items-center justify-center gap-1.5 py-3 px-3.5 rounded-2xl bg-white border border-zinc-200 text-zinc-800 hover:bg-zinc-50 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookmarkPlus className="w-4 h-4" />
                <span className="hidden md:inline">Lưu Đồ</span>
              </button>
            </div>
          </div>

          {/* Right Wardrobe Options Area */}
          <div className="flex-1 min-h-0 flex flex-col bg-white overflow-hidden">
            {/* Gender Filter Sub-header when relevant */}
            {(activeTab === 'hair' ||
              activeTab === 'top' ||
              activeTab === 'bottom' ||
              activeTab === 'shoes') && (
              <div className="px-4 sm:px-5 pt-3.5 pb-1 flex items-center justify-between gap-2 shrink-0">
                <span className="text-xs font-semibold text-zinc-500">
                  Lọc theo kiểu dáng
                </span>
                <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-xl">
                  {(
                    [
                      { id: 'all', label: 'Tất cả' },
                      { id: 'female', label: 'Nữ' },
                      { id: 'male', label: 'Nam' },
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGenderFilter(g.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        genderFilter === g.id
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-500 hover:text-zinc-900'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Scrollable Options Body */}
            <div className="flex-1 min-h-0 overflow-y-auto tray-scroll p-4 sm:p-5 space-y-5">
              {activeTab === 'presets' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {CHARACTER_PRESETS.map((preset) => {
                      const isCurrent = config.id === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onApplyPreset(preset.config)}
                          className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                            isCurrent
                              ? 'border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900/10'
                              : 'border-zinc-200 bg-white hover:border-zinc-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-display font-bold text-sm text-zinc-900 truncate">
                              {preset.name}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              {preset.swatchColors.map((hex, i) => (
                                <span
                                  key={i}
                                  className="w-3.5 h-3.5 rounded-full border border-black/15"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                          </div>
                          <p className="text-xs text-zinc-500 truncate">
                            {preset.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {savedOutfits.length > 0 && (
                    <div className="pt-4 border-t border-zinc-100">
                      <p className="text-xs font-semibold text-zinc-500 mb-2.5">
                        Bộ phối đồ đã lưu ({savedOutfits.length})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {savedOutfits.map((saved) => (
                          <div
                            key={saved.id}
                            className="inline-flex items-center gap-2 border border-zinc-200 rounded-xl px-3 py-2 bg-zinc-50"
                          >
                            <button
                              type="button"
                              onClick={() => onApplyPreset(saved)}
                              className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-800 hover:text-zinc-950 cursor-pointer whitespace-nowrap"
                            >
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-black/15"
                                style={{ backgroundColor: saved.topColor }}
                              />
                              {saved.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteSavedOutfit(saved.id)}
                              aria-label="Xóa bộ đồ đã lưu"
                              className="text-zinc-400 hover:text-rose-600 p-0.5 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'face' && (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-zinc-500 mb-2">
                      Biểu cảm nhanh
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {EXPRESSION_PRESETS.map((preset) => {
                        const isActive =
                          config.eyeStyle === preset.eyeStyle &&
                          config.mouthStyle === preset.mouthStyle &&
                          config.browStyle === preset.browStyle &&
                          config.blushStyle === preset.blushStyle;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              onUpdateConfig({
                                eyeStyle: preset.eyeStyle,
                                mouthStyle: preset.mouthStyle,
                                browStyle: preset.browStyle,
                                blushStyle: preset.blushStyle,
                              })
                            }
                            className={`px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                              isActive
                                ? 'border-rose-600 bg-rose-600 text-white'
                                : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 hover:bg-white'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-zinc-100">
                    <p className="text-xs font-semibold text-zinc-500 mb-2">
                      Tông màu da
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_TONES.map((tone) => (
                        <button
                          key={tone.id}
                          type="button"
                          onClick={() => onUpdateConfig({ skinColor: tone.hex })}
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                            config.skinColor === tone.hex
                              ? 'border-zinc-900 bg-zinc-100 text-zinc-900'
                              : 'border-zinc-200 text-zinc-600 hover:border-zinc-300'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-black/15"
                            style={{ backgroundColor: tone.hex }}
                          />
                          {tone.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4 pt-3 border-t border-zinc-100">
                    <div>
                      <p className="text-xs font-semibold text-zinc-500 mb-2">
                        Kiểu mắt
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {EYE_ITEMS.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onUpdateConfig({ eyeStyle: item.id })}
                            className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                              config.eyeStyle === item.id
                                ? 'border-zinc-900 bg-zinc-900 text-white'
                                : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-zinc-500 mb-2">
                        Biểu cảm miệng
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {MOUTH_ITEMS.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onUpdateConfig({ mouthStyle: item.id })}
                            className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                              config.mouthStyle === item.id
                                ? 'border-zinc-900 bg-zinc-900 text-white'
                                : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-zinc-500 mb-2">
                        Lông mày
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {BROW_ITEMS.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onUpdateConfig({ browStyle: item.id })}
                            className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                              config.browStyle === item.id
                                ? 'border-zinc-900 bg-zinc-900 text-white'
                                : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-zinc-500 mb-2">
                        Má hồng
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {BLUSH_ITEMS.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onUpdateConfig({ blushStyle: item.id })}
                            className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                              config.blushStyle === item.id
                                ? 'border-zinc-900 bg-zinc-900 text-white'
                                : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'hair' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {HAIR_ITEMS.filter((i) => matchesGender(i.gender)).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onUpdateConfig({ hairStyle: item.id })}
                        className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl border text-sm font-semibold transition-colors cursor-pointer ${
                          config.hairStyle === item.id
                            ? 'border-zinc-900 bg-zinc-900 text-white'
                            : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: item.previewColor }}
                        />
                        <span className="truncate">{item.label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-3 pt-3 border-t border-zinc-100">
                    <ColorRow
                      label="Màu tóc ngoài"
                      value={config.hairColor}
                      onChange={(hex) => onUpdateConfig({ hairColor: hex })}
                    />
                    {config.hairStyle === 'apple-cape' && (
                      <ColorRow
                        label="Màu lót trong"
                        value={config.hairInnerColor}
                        onChange={(hex) => onUpdateConfig({ hairInnerColor: hex })}
                      />
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'top' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {TOP_ITEMS.filter((i) => matchesGender(i.gender)).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          onUpdateConfig({
                            topStyle: item.id,
                            topColor: item.previewColor,
                            topAccentColor: item.accentColor || '#ffffff',
                          })
                        }
                        className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl border text-sm font-semibold transition-colors cursor-pointer ${
                          config.topStyle === item.id
                            ? 'border-zinc-900 bg-zinc-900 text-white'
                            : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: item.previewColor }}
                        />
                        <span className="truncate">{item.label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-3 pt-3 border-t border-zinc-100">
                    <ColorRow
                      label="Màu chính"
                      value={config.topColor}
                      onChange={(hex) => onUpdateConfig({ topColor: hex })}
                    />
                    <ColorRow
                      label="Màu họa tiết"
                      value={config.topAccentColor}
                      onChange={(hex) => onUpdateConfig({ topAccentColor: hex })}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'bottom' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {BOTTOM_ITEMS.filter((i) => matchesGender(i.gender)).map(
                      (item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            onUpdateConfig({
                              bottomStyle: item.id,
                              bottomColor: item.previewColor,
                            })
                          }
                          className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl border text-sm font-semibold transition-colors cursor-pointer ${
                            config.bottomStyle === item.id
                              ? 'border-zinc-900 bg-zinc-900 text-white'
                              : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300'
                          }`}
                        >
                          <span
                            className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: item.previewColor }}
                          />
                          <span className="truncate">{item.label}</span>
                        </button>
                      ),
                    )}
                  </div>

                  <div className="space-y-3 pt-3 border-t border-zinc-100">
                    <ColorRow
                      label="Màu quần / váy"
                      value={config.bottomColor}
                      onChange={(hex) => onUpdateConfig({ bottomColor: hex })}
                    />
                    <ColorRow
                      label="Màu tất cổ chân"
                      value={config.sockColor}
                      onChange={(hex) => onUpdateConfig({ sockColor: hex })}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'shoes' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SHOE_ITEMS.filter((i) => matchesGender(i.gender)).map(
                      (item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            onUpdateConfig({
                              shoeStyle: item.id,
                              shoeColor: item.previewColor,
                            })
                          }
                          className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl border text-sm font-semibold transition-colors cursor-pointer ${
                            config.shoeStyle === item.id
                              ? 'border-zinc-900 bg-zinc-900 text-white'
                              : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300'
                          }`}
                        >
                          <span
                            className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: item.previewColor }}
                          />
                          <span className="truncate">{item.label}</span>
                        </button>
                      ),
                    )}
                  </div>

                  <div className="pt-3 border-t border-zinc-100">
                    <ColorRow
                      label="Màu giày"
                      value={config.shoeColor}
                      onChange={(hex) => onUpdateConfig({ shoeColor: hex })}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'accessories' && (
                <div className="space-y-5">
                  <div>
                    <p className="text-xs font-semibold text-zinc-500 mb-2.5">
                      Phụ kiện đầu & kính (chọn nhiều món)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ACCESSORY_ITEMS.map((item) => {
                        const active = config.accessories.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => toggleAccessory(item.id)}
                            className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl border text-sm font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'border-zinc-900 bg-zinc-900 text-white'
                                : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300'
                            }`}
                          >
                            <span
                              className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: item.previewColor }}
                            />
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-zinc-100">
                    <p className="text-xs font-semibold text-zinc-500 mb-2.5">
                      Đồ cầm tay
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {HANDHELD_ITEMS.map((item) => {
                        const active = config.handheld === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onUpdateConfig({ handheld: item.id })}
                            className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl border text-sm font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'border-zinc-900 bg-zinc-900 text-white'
                                : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300'
                            }`}
                          >
                            <span
                              className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: item.previewColor }}
                            />
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ColorRowProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}

const ColorRow: React.FC<ColorRowProps> = ({ label, value, onChange }) => {
  return (
    <div className="space-y-2">
      <span className="text-xs font-semibold text-zinc-500 inline-flex items-center gap-1.5">
        <Palette className="w-3.5 h-3.5" />
        {label}
      </span>
      <div className="flex items-center gap-2 flex-wrap">
        {COLOR_PALETTE.map((hex) => (
          <button
            key={hex}
            type="button"
            onClick={() => onChange(hex)}
            aria-label={`Chọn màu ${hex}`}
            className={`w-7 h-7 rounded-full border transition-transform cursor-pointer ${
              value.toLowerCase() === hex.toLowerCase()
                ? 'border-zinc-950 scale-115 ring-2 ring-zinc-900/20'
                : 'border-black/15 hover:scale-105'
            }`}
            style={{ backgroundColor: hex }}
          />
        ))}
      </div>
    </div>
  );
};

interface CharacterPreview3DProps {
  config: CharacterConfig;
  zoomMode: 'full' | 'face';
}

const CharacterPreview3D: React.FC<CharacterPreview3DProps> = ({
  config,
  zoomMode,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const configRef = useRef(config);
  const zoomRef = useRef(zoomMode);
  configRef.current = config;
  zoomRef.current = zoomMode;

  const previewRefs = useRef<{
    rebuild?: (cfg: CharacterConfig) => void;
  }>({});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 300;
    const height = container.clientHeight || 340;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
    camera.position.set(0, 1.35, 3.6);
    camera.lookAt(0, 1.0, 0);

    const hemi = new THREE.HemisphereLight(0xfffaf4, 0xd8cfc4, 1.0);
    const key = new THREE.DirectionalLight(0xfff6eb, 1.1);
    key.position.set(2.5, 4.5, 4.0);
    const rim = new THREE.DirectionalLight(0xe0f2fe, 0.55);
    rim.position.set(-2.5, 2.5, -3.0);
    scene.add(hemi, key, rim);

    // Subtle matte studio turntable disc
    const baseGeo = new THREE.CylinderGeometry(0.66, 0.72, 0.06, 28);
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#e5d8c8',
      roughness: 0.88,
    });
    const baseDisc = new THREE.Mesh(baseGeo, baseMat);
    baseDisc.position.y = -0.03;
    scene.add(baseDisc);

    const maxAnisotropy = Math.min(
      renderer.capabilities.getMaxAnisotropy(),
      8,
    );

    let rig: CharacterRig | null = null;
    let rotY = 0.18;
    let dragging = false;
    let lastX = 0;

    const rebuild = (cfg: CharacterConfig) => {
      if (rig) {
        scene.remove(rig.root);
        disposeCharacterRig(rig);
      }
      rig = buildChibiCharacter(cfg, maxAnisotropy);
      rig.root.rotation.y = rotY;
      scene.add(rig.root);
    };

    previewRefs.current.rebuild = rebuild;
    rebuild(configRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      rotY += dx * 0.015;
    };
    const onUp = () => {
      dragging = false;
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 300;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      const targetCamY = zoomRef.current === 'face' ? 1.56 : 1.32;
      const targetCamZ = zoomRef.current === 'face' ? 2.05 : 3.55;
      const targetLookY = zoomRef.current === 'face' ? 1.48 : 0.98;

      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 7, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 7, delta);
      camera.lookAt(0, targetLookY, 0);

      if (rig) {
        rig.root.rotation.y = rotY;
        animateCharacterRig(rig, configRef.current.pose, elapsed, false);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (rig) disposeCharacterRig(rig);
      baseGeo.dispose();
      baseMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    previewRefs.current.rebuild?.(config);
  }, [config]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
    />
  );
};
