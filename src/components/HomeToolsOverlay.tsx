import React, { useState } from 'react';
import {
  Camera,
  Eye,
  Home,
  Layers,
  Move,
  Paintbrush,
  RotateCcw,
  Shirt,
  Smartphone,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {
  INTERIOR_FLOOR_COLORS,
  INTERIOR_FLOOR_ITEMS,
  INTERIOR_WALL_COLORS,
  INTERIOR_WALL_ITEMS,
  STAGE_THEMES,
} from '../data/wardrobe';
import type { HouseFloorLevel, SceneLocation } from '../three/StageEnvironment';
import type {
  InteriorFloorId,
  InteriorWallId,
  StageThemeId,
} from '../types/character';

interface HomeToolsOverlayProps {
  phoneOpen: boolean;
  onTogglePhone: () => void;
  onClosePhone: () => void;
  homeDecorOpen: boolean;
  onToggleHomeDecor: () => void;
  onCloseHomeDecor: () => void;
  onOpenWardrobe: () => void;
  sceneLocation: SceneLocation;
  houseFloor: HouseFloorLevel;
  onNavigateSpace: (location: SceneLocation, floor?: HouseFloorLevel) => void;
  onResetPosition: () => void;
  showDuo: boolean;
  onToggleDuo: () => void;
  activeSlot: 'primary' | 'partner';
  onChangeActiveSlot: (slot: 'primary' | 'partner') => void;
  stageTheme: StageThemeId;
  onChangeStageTheme: (theme: StageThemeId) => void;
  interiorFloor: InteriorFloorId;
  onChangeInteriorFloor: (floor: InteriorFloorId) => void;
  interiorWall: InteriorWallId;
  onChangeInteriorWall: (wall: InteriorWallId) => void;
  interiorFloorColor: string;
  onChangeInteriorFloorColor: (hex: string) => void;
  interiorWallColor: string;
  onChangeInteriorWallColor: (hex: string) => void;
  smartWallCutaway: boolean;
  onToggleSmartWallCutaway: () => void;
  onSnapshot: () => void;
}

export const HomeToolsOverlay: React.FC<HomeToolsOverlayProps> = ({
  phoneOpen,
  onTogglePhone,
  onClosePhone,
  homeDecorOpen,
  onToggleHomeDecor,
  onCloseHomeDecor,
  onOpenWardrobe,
  sceneLocation,
  houseFloor,
  onNavigateSpace,
  onResetPosition,
  showDuo,
  onToggleDuo,
  activeSlot,
  onChangeActiveSlot,
  stageTheme,
  onChangeStageTheme,
  interiorFloor,
  onChangeInteriorFloor,
  interiorWall,
  onChangeInteriorWall,
  interiorFloorColor,
  onChangeInteriorFloorColor,
  interiorWallColor,
  onChangeInteriorWallColor,
  smartWallCutaway,
  onToggleSmartWallCutaway,
  onSnapshot,
}) => {
  const [decorTab, setDecorTab] = useState<'decor' | 'move'>('decor');

  return (
    <>
      {/* Top-Right Minimal Icon Stack: Phone Icon + House Icon underneath when inside */}
      <div className="fixed top-4 right-4 z-30 flex flex-col items-end gap-2.5 pointer-events-none">
        <button
          type="button"
          onClick={onTogglePhone}
          aria-label="Mở điện thoại"
          className={`pointer-events-auto w-13 h-13 rounded-2xl border shadow-lg flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
            phoneOpen
              ? 'bg-zinc-900 border-zinc-900 text-white'
              : 'bg-white border-zinc-200 text-zinc-800 hover:bg-zinc-50'
          }`}
        >
          <Smartphone className="w-6 h-6" />
        </button>

        {sceneLocation === 'inside' && (
          <button
            type="button"
            onClick={onToggleHomeDecor}
            aria-label="Tủ nội thất & Decor nhà"
            className={`pointer-events-auto w-11 h-11 rounded-2xl border shadow-md flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
              homeDecorOpen
                ? 'bg-amber-600 border-amber-600 text-white'
                : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
            }`}
          >
            <Home className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Smartphone Menu Launcher */}
      {phoneOpen && (
        <div className="fixed top-20 right-4 z-30 w-[min(320px,calc(100vw-2rem))] bg-white border border-zinc-200 rounded-[28px] shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-100 bg-zinc-50">
            <span className="font-display font-bold text-sm text-zinc-900">
              Điện Thoại
            </span>
            <button
              type="button"
              onClick={onClosePhone}
              aria-label="Đóng điện thoại"
              className="w-8 h-8 rounded-xl flex items-center justify-center text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto tray-scroll">
            {/* Main App Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClosePhone();
                  onOpenWardrobe();
                }}
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer min-h-[86px]"
              >
                <Shirt className="w-6 h-6" />
                <span className="text-xs font-semibold whitespace-nowrap">
                  Tủ Quần Áo
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleDuo}
                className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border transition-colors cursor-pointer min-h-[86px] ${
                  showDuo
                    ? 'bg-zinc-900 border-zinc-900 text-white'
                    : 'bg-zinc-50 border-zinc-200 text-zinc-800 hover:bg-zinc-100'
                }`}
              >
                <Users className="w-6 h-6" />
                <span className="text-xs font-semibold whitespace-nowrap">
                  {showDuo ? 'Đôi: Đang Bật' : 'Đôi Nam Nữ'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClosePhone();
                  onSnapshot();
                }}
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-zinc-50 border border-zinc-200 text-zinc-800 hover:bg-zinc-100 transition-colors cursor-pointer min-h-[82px]"
              >
                <Camera className="w-5 h-5" />
                <span className="text-xs font-semibold whitespace-nowrap">
                  Chụp Ảnh 3D
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClosePhone();
                  onResetPosition();
                }}
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-zinc-50 border border-zinc-200 text-zinc-800 hover:bg-zinc-100 transition-colors cursor-pointer min-h-[82px]"
              >
                <RotateCcw className="w-5 h-5" />
                <span className="text-xs font-semibold whitespace-nowrap">
                  Về Sân Trước
                </span>
              </button>
            </div>

            {showDuo && (
              <div className="pt-3 border-t border-zinc-100">
                <p className="text-xs font-medium text-zinc-500 mb-2">
                  Đang chỉnh trang phục cho
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeActiveSlot('primary')}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      activeSlot === 'primary'
                        ? 'bg-zinc-900 text-white'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    Nhân vật 1
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeActiveSlot('partner')}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      activeSlot === 'partner'
                        ? 'bg-zinc-900 text-white'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    Nhân vật 2
                  </button>
                </div>
              </div>
            )}

            {/* Quick Space / Floor Navigation */}
            <div className="pt-3 border-t border-zinc-100">
              <p className="text-xs font-medium text-zinc-500 mb-2">
                Di chuyển nhanh
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onNavigateSpace('yard', 1);
                    onClosePhone();
                  }}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    sceneLocation === 'yard'
                      ? 'bg-zinc-900 border-zinc-900 text-white'
                      : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  Sân Vườn
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateSpace('inside', 1);
                    onClosePhone();
                  }}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    sceneLocation === 'inside' && houseFloor === 1
                      ? 'bg-zinc-900 border-zinc-900 text-white'
                      : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  Tầng 1
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateSpace('inside', 2);
                    onClosePhone();
                  }}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    sceneLocation === 'inside' && houseFloor === 2
                      ? 'bg-zinc-900 border-zinc-900 text-white'
                      : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  Lầu 2
                </button>
              </div>
            </div>

            {/* Sky / Weather */}
            <div className="pt-3 border-t border-zinc-100">
              <p className="text-xs font-medium text-zinc-500 mb-2 flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5" />
                Ánh sáng bầu trời
              </p>
              <div className="flex flex-col gap-1.5">
                {STAGE_THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onChangeStageTheme(theme.id)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                      stageTheme === theme.id
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: theme.bg }}
                    />
                    <span className="whitespace-nowrap">{theme.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* House Interior Cabinet / Decor Drawer (Visible when House icon is clicked inside) */}
      {sceneLocation === 'inside' && homeDecorOpen && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(780px,95vw)] bg-white border border-zinc-200 rounded-3xl shadow-2xl overflow-hidden">
          {/* Header Tabs */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-zinc-100 bg-zinc-50">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDecorTab('decor')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  decorTab === 'decor'
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:bg-zinc-200/70'
                }`}
              >
                <Paintbrush className="w-4 h-4" />
                Decor Nhà
              </button>
              <button
                type="button"
                onClick={() => setDecorTab('move')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  decorTab === 'move'
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:bg-zinc-200/70'
                }`}
              >
                <Move className="w-4 h-4" />
                Di Chuyển
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleSmartWallCutaway}
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  smartWallCutaway
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                    : 'border-zinc-200 text-zinc-600 hover:bg-zinc-100'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                Ẩn tường: {smartWallCutaway ? 'Bật' : 'Tắt'}
              </button>

              <button
                type="button"
                onClick={onCloseHomeDecor}
                aria-label="Đóng tủ nội thất"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Drawer Content */}
          <div className="p-4 max-h-[52vh] overflow-y-auto tray-scroll">
            {decorTab === 'decor' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Floor Pattern & Color */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-zinc-500 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" />
                      Kiểu Sàn Nhà
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {INTERIOR_FLOOR_ITEMS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onChangeInteriorFloor(item.id)}
                          className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                            interiorFloor === item.id
                              ? 'border-zinc-900 bg-zinc-900 text-white'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="truncate">{item.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-1 flex-wrap">
                      <span className="text-xs font-medium text-zinc-500">
                        Màu sàn:
                      </span>
                      {INTERIOR_FLOOR_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          title={c.label}
                          onClick={() => onChangeInteriorFloorColor(c.hex)}
                          className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                            interiorFloorColor.toLowerCase() === c.hex.toLowerCase()
                              ? 'border-zinc-950 scale-115 ring-2 ring-zinc-900/20'
                              : 'border-black/15 hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Wall Pattern & Color */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-zinc-500 flex items-center gap-1.5">
                      <Home className="w-3.5 h-3.5" />
                      Kiểu Tường Nhà
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {INTERIOR_WALL_ITEMS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onChangeInteriorWall(item.id)}
                          className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                            interiorWall === item.id
                              ? 'border-zinc-900 bg-zinc-900 text-white'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="truncate">{item.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-1 flex-wrap">
                      <span className="text-xs font-medium text-zinc-500">
                        Màu tường:
                      </span>
                      {INTERIOR_WALL_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          title={c.label}
                          onClick={() => onChangeInteriorWallColor(c.hex)}
                          className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                            interiorWallColor.toLowerCase() === c.hex.toLowerCase()
                              ? 'border-zinc-950 scale-115 ring-2 ring-zinc-900/20'
                              : 'border-black/15 hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Mobile cutaway toggle */}
                <div className="sm:hidden pt-2 border-t border-zinc-100 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={onToggleSmartWallCutaway}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      smartWallCutaway
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-zinc-200 text-zinc-600'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Ẩn tường thông minh: {smartWallCutaway ? 'Bật' : 'Tắt'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-8 px-4 text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
                  <Move className="w-6 h-6" />
                </div>
                <p className="font-display font-bold text-base text-zinc-900">
                  Di Chuyển Đồ Đạc · Coming Soon
                </p>
                <p className="text-sm text-zinc-500 max-w-md mx-auto">
                  Tính năng chạm để đặt, xoay và sắp xếp tự do bàn ghế, giường, cây cảnh trong nhà 2 tầng sẽ sớm được mở khóa ở bản cập nhật tới.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
