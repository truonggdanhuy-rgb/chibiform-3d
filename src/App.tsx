import { useCallback, useEffect, useRef, useState } from 'react';
import { HomeToolsOverlay } from './components/HomeToolsOverlay';
import {
  Viewport3D,
  type Viewport3DHandle,
  type WardrobeTabId,
} from './components/Viewport3D';
import { WardrobeModal } from './components/WardrobeModal';
import {
  ACCESSORY_ITEMS,
  BLUSH_ITEMS,
  BOTTOM_ITEMS,
  BROW_ITEMS,
  CHARACTER_PRESETS,
  COLOR_PALETTE,
  EYE_ITEMS,
  HAIR_ITEMS,
  HANDHELD_ITEMS,
  MOUTH_ITEMS,
  SHOE_ITEMS,
  TOP_ITEMS,
} from './data/wardrobe';
import type { HouseFloorLevel, SceneLocation } from './three/StageEnvironment';
import type {
  CharacterConfig,
  InteriorFloorId,
  InteriorWallId,
  StageThemeId,
} from './types/character';

const SAVED_OUTFITS_KEY = 'chibiform_saved_outfits_v1';

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function App() {
  const viewportRef = useRef<Viewport3DHandle>(null);

  const [primaryConfig, setPrimaryConfig] = useState<CharacterConfig>(
    () => CHARACTER_PRESETS[0].config,
  );
  const [partnerConfig, setPartnerConfig] = useState<CharacterConfig>(
    () => CHARACTER_PRESETS[2].config,
  );
  const [showDuo, setShowDuo] = useState(false);
  const [activeSlot, setActiveSlot] = useState<'primary' | 'partner'>('primary');
  const [activeTab, setActiveTab] = useState<WardrobeTabId>('presets');

  const [phoneOpen, setPhoneOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [homeDecorOpen, setHomeDecorOpen] = useState(false);

  const [stageTheme, setStageTheme] = useState<StageThemeId>('sunny-meadow');
  const [interiorFloor, setInteriorFloor] = useState<InteriorFloorId>('warm-oak');
  const [interiorWall, setInteriorWall] = useState<InteriorWallId>('cream-wainscot');
  const [interiorFloorColor, setInteriorFloorColor] = useState('#ffffff');
  const [interiorWallColor, setInteriorWallColor] = useState('#ffffff');
  const [smartWallCutaway, setSmartWallCutaway] = useState(true);
  const [sceneLocation, setSceneLocation] = useState<SceneLocation>('yard');
  const [houseFloor, setHouseFloor] = useState<HouseFloorLevel>(1);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [savedOutfits, setSavedOutfits] = useState<CharacterConfig[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_OUTFITS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as Partial<CharacterConfig>[];
      return parsed.map((o) => ({
        ...CHARACTER_PRESETS[0].config,
        ...o,
        browStyle: o.browStyle ?? 'none',
        blushStyle: o.blushStyle ?? 'swirl',
        handheld: o.handheld ?? 'none',
      }));
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_OUTFITS_KEY, JSON.stringify(savedOutfits));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedOutfits]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  const currentConfig =
    showDuo && activeSlot === 'partner' ? partnerConfig : primaryConfig;

  const updateCurrentConfig = useCallback(
    (patch: Partial<CharacterConfig>) => {
      const setter =
        showDuo && activeSlot === 'partner' ? setPartnerConfig : setPrimaryConfig;
      setter((prev) => ({
        ...prev,
        ...patch,
        id: 'custom-' + Date.now(),
      }));
    },
    [showDuo, activeSlot],
  );

  const handleApplyPreset = useCallback(
    (presetConfig: CharacterConfig) => {
      const setter =
        showDuo && activeSlot === 'partner' ? setPartnerConfig : setPrimaryConfig;
      setter({ ...presetConfig });
    },
    [showDuo, activeSlot],
  );

  const handleToggleDuo = () => {
    setShowDuo((prev) => {
      const next = !prev;
      if (next) {
        const byId = (id: string) =>
          CHARACTER_PRESETS.find((p) => p.id === id)?.config;
        if (primaryConfig.id === 'oreo-girl') {
          setPartnerConfig(byId('oreo-boy') ?? CHARACTER_PRESETS[2].config);
        } else if (primaryConfig.id === 'oreo-boy') {
          setPartnerConfig(byId('oreo-girl') ?? CHARACTER_PRESETS[3].config);
        } else if (primaryConfig.id === 'wiigirl') {
          setPartnerConfig(byId('miku') ?? CHARACTER_PRESETS[6].config);
        } else if (primaryConfig.id === 'miku') {
          setPartnerConfig(byId('wiigirl') ?? CHARACTER_PRESETS[5].config);
        }
      } else {
        setActiveSlot('primary');
      }
      return next;
    });
  };

  const handleRandomize = () => {
    const hair = pickRandom(HAIR_ITEMS);
    const top = pickRandom(TOP_ITEMS);
    const bottom = pickRandom(BOTTOM_ITEMS);
    const shoe = pickRandom(SHOE_ITEMS);
    const acc1 = pickRandom(ACCESSORY_ITEMS).id;
    const acc2 = Math.random() > 0.45 ? pickRandom(ACCESSORY_ITEMS).id : null;
    const accessories = acc2 && acc2 !== acc1 ? [acc1, acc2] : [acc1];

    updateCurrentConfig({
      name: 'Phối Ngẫu Nhiên',
      hairStyle: hair.id,
      hairColor: pickRandom(COLOR_PALETTE),
      hairInnerColor: pickRandom(COLOR_PALETTE),
      eyeStyle: pickRandom(EYE_ITEMS).id,
      mouthStyle: pickRandom(MOUTH_ITEMS).id,
      browStyle: pickRandom(BROW_ITEMS).id,
      blushStyle: pickRandom(BLUSH_ITEMS).id,
      topStyle: top.id,
      topColor: top.previewColor,
      topAccentColor: top.accentColor || '#ffffff',
      bottomStyle: bottom.id,
      bottomColor: bottom.previewColor,
      shoeStyle: shoe.id,
      shoeColor: shoe.previewColor,
      accessories,
      handheld:
        Math.random() > 0.35 ? pickRandom(HANDHELD_ITEMS).id : 'none',
    });
  };

  const handleSaveLook = () => {
    const count = savedOutfits.length + 1;
    const newLook: CharacterConfig = {
      ...currentConfig,
      id: `saved-${Date.now()}`,
      name: `Bộ phối #${count}`,
    };
    setSavedOutfits((prev) => [newLook, ...prev.slice(0, 11)]);
    showToast(`Đã lưu "${newLook.name}" vào tủ đồ`);
  };

  const handleDeleteSaved = (id: string) => {
    setSavedOutfits((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSnapshot = () => {
    const dataUrl = viewportRef.current?.captureSnapshot();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = `chibiform-${currentConfig.name.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.href = dataUrl;
    link.click();
    showToast('Đã chụp ảnh nhân vật 3D');
  };

  const handleNavigateSpace = useCallback(
    (loc: SceneLocation, fl: HouseFloorLevel = 1) => {
      viewportRef.current?.navigateToSpace(loc, fl);
    },
    [],
  );

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#cde6f5]">
      {/* Clean Full-bleed 3D Viewport */}
      <Viewport3D
        ref={viewportRef}
        primaryConfig={primaryConfig}
        partnerConfig={partnerConfig}
        showDuo={showDuo}
        stageTheme={stageTheme}
        interiorFloor={interiorFloor}
        interiorWall={interiorWall}
        interiorFloorColor={interiorFloorColor}
        interiorWallColor={interiorWallColor}
        smartWallCutaway={smartWallCutaway}
        sceneLocation={sceneLocation}
        houseFloor={houseFloor}
        activeSlot={activeSlot}
        onSelectPartCategory={(cat) => {
          setActiveTab(cat);
          setPhoneOpen(false);
          setHomeDecorOpen(false);
          setWardrobeOpen(true);
        }}
        onSelectActiveSlot={(slot) => setActiveSlot(slot)}
        onChangeSpace={(loc, fl, toast) => {
          setSceneLocation(loc);
          setHouseFloor(fl);
          if (loc === 'yard') setHomeDecorOpen(false);
          if (toast) showToast(toast);
        }}
      />

      {/* Minimal Top-Right Phone Icon & Conditional House Decor Icon */}
      <HomeToolsOverlay
        phoneOpen={phoneOpen}
        onTogglePhone={() => {
          setPhoneOpen((v) => !v);
          setHomeDecorOpen(false);
        }}
        onClosePhone={() => setPhoneOpen(false)}
        homeDecorOpen={homeDecorOpen}
        onToggleHomeDecor={() => {
          setHomeDecorOpen((v) => !v);
          setPhoneOpen(false);
        }}
        onCloseHomeDecor={() => setHomeDecorOpen(false)}
        onOpenWardrobe={() => {
          setPhoneOpen(false);
          setHomeDecorOpen(false);
          setWardrobeOpen(true);
        }}
        sceneLocation={sceneLocation}
        houseFloor={houseFloor}
        onNavigateSpace={handleNavigateSpace}
        onResetPosition={() => viewportRef.current?.resetCharacterPosition()}
        showDuo={showDuo}
        onToggleDuo={handleToggleDuo}
        activeSlot={activeSlot}
        onChangeActiveSlot={setActiveSlot}
        stageTheme={stageTheme}
        onChangeStageTheme={setStageTheme}
        interiorFloor={interiorFloor}
        onChangeInteriorFloor={setInteriorFloor}
        interiorWall={interiorWall}
        onChangeInteriorWall={setInteriorWall}
        interiorFloorColor={interiorFloorColor}
        onChangeInteriorFloorColor={setInteriorFloorColor}
        interiorWallColor={interiorWallColor}
        onChangeInteriorWallColor={setInteriorWallColor}
        smartWallCutaway={smartWallCutaway}
        onToggleSmartWallCutaway={() => setSmartWallCutaway((v) => !v)}
        onSnapshot={handleSnapshot}
      />

      {/* Brief feedback toast */}
      {toastMsg && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-zinc-900 text-white text-xs font-medium px-3.5 py-2 rounded-xl shadow-md whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* Large Responsive Wardrobe Studio Modal with Live Left 3D Preview */}
      <WardrobeModal
        open={wardrobeOpen}
        onClose={() => setWardrobeOpen(false)}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        config={currentConfig}
        onUpdateConfig={updateCurrentConfig}
        onApplyPreset={handleApplyPreset}
        onRandomize={handleRandomize}
        onSaveLook={handleSaveLook}
        savedOutfits={savedOutfits}
        onDeleteSavedOutfit={handleDeleteSaved}
        showDuo={showDuo}
        activeSlot={activeSlot}
        onChangeActiveSlot={setActiveSlot}
      />
    </div>
  );
}
