import type {
  AccessoryId,
  BlushStyleId,
  BottomStyleId,
  BrowStyleId,
  CharacterConfig,
  CharacterPreset,
  ExpressionPreset,
  EyeStyleId,
  HairStyleId,
  HandheldId,
  InteriorFloorId,
  InteriorWallId,
  MouthStyleId,
  PoseId,
  ShoeStyleId,
  StageThemeId,
  TopStyleId,
  WardrobeItem,
} from '../types/character';

export const SKIN_TONES = [
  { id: 'porcelain', label: 'Sứ trắng', hex: '#f0e7e0' },
  { id: 'ivory', label: 'Kem ấm', hex: '#f5dec9' },
  { id: 'peach', label: 'Hồng đào', hex: '#f3cfb9' },
  { id: 'honey', label: 'Mật ong', hex: '#d8a47f' },
  { id: 'cocoa', label: 'Nâu ấm', hex: '#9b6b4c' },
];

export const COLOR_PALETTE = [
  '#e62e1e', // Apple Red
  '#bf1d26', // WiiGirl Crimson
  '#d89d58', // Warm Gold Lining
  '#35241f', // Cocoa Brown
  '#191a20', // Jet Black
  '#1347b8', // Oreo Royal Blue
  '#4cd6e3', // Miku Cyan
  '#8ec81f', // Alien Lime Green
  '#f4efe9', // Cream White
  '#f472b6', // Candy Pink
  '#fb923c', // Tangerine
  '#ea6624', // Shinobi Orange
  '#f6dc46', // Naruto Sun Gold
  '#facc15', // Butter Yellow
  '#4ade80', // Mint Clover
  '#38bdf8', // Sky Blue
  '#818cf8', // Periwinkle
  '#52525b', // Charcoal
];

export const HAIR_ITEMS: WardrobeItem<HairStyleId>[] = [
  { id: 'apple-cape', label: 'Dài Xõa Táo', gender: 'female', previewColor: '#e62e1e', accentColor: '#d89d58' },
  { id: 'zigzag-pigtails', label: 'Bím Ziczac', gender: 'female', previewColor: '#35241f' },
  { id: 'oreo-shaggy', label: 'Layer Nam', gender: 'male', previewColor: '#191a20' },
  { id: 'oreo-twintails', label: 'Hai Chùm Ngắn', gender: 'female', previewColor: '#191a20' },
  { id: 'short-bob', label: 'Bob Mái Bằng', gender: 'female', previewColor: '#191a20' },
  { id: 'wiigirl-drills', label: 'Xoắn Lọn WiiGirl', gender: 'female', previewColor: '#bf1d26' },
  { id: 'miku-twintails', label: 'Hai Bím Dài Miku', gender: 'female', previewColor: '#4cd6e3' },
  { id: 'wolf-cut', label: 'Wolf Cut', gender: 'unisex', previewColor: '#52525b' },
  { id: 'preppy-crop', label: 'Tóc Gọn Nam', gender: 'male', previewColor: '#35241f' },
  { id: 'anime-spiky', label: 'Tóc Gai Anime', gender: 'male', previewColor: '#f6dc46' },
];

export const EYE_ITEMS: WardrobeItem<EyeStyleId>[] = [
  { id: 'apple-lash', label: 'Mắt Mi Cong', gender: 'female', previewColor: '#191a20', accentColor: '#f8e6ea' },
  { id: 'button-lash', label: 'Mắt Tròn Hai Mi', gender: 'unisex', previewColor: '#191a20' },
  { id: 'button-oval', label: 'Mắt Cúc Tròn', gender: 'unisex', previewColor: '#191a20' },
  { id: 'oreo-boy-eyes', label: 'Mắt Tròn Sáng', gender: 'male', previewColor: '#191a20', accentColor: '#ffffff' },
  { id: 'oreo-girl-eyes', label: 'Mắt Ngố Mi Dài', gender: 'female', previewColor: '#191a20', accentColor: '#ffffff' },
  { id: 'starry-sparkle', label: 'Mắt Sao Vàng', gender: 'unisex', previewColor: '#191a20', accentColor: '#facc15' },
  { id: 'happy-arc', label: 'Cười Cong (^ ^)', gender: 'unisex', previewColor: '#191a20' },
  { id: 'wink-cute', label: 'Nháy Mắt', gender: 'unisex', previewColor: '#191a20' },
  { id: 'sleepy-chill', label: 'Mơ Màng Chill', gender: 'unisex', previewColor: '#191a20' },
  { id: 'dizzy-spiral', label: 'Xoắn Ngơ (@ @)', gender: 'unisex', previewColor: '#191a20' },
  { id: 'heart-eyes', label: 'Mắt Tim Hồng', gender: 'unisex', previewColor: '#e11d48' },
  { id: 'anime-round', label: 'Mắt Tròn Anime', gender: 'unisex', previewColor: '#191a20', accentColor: '#ffffff' },
];

export const MOUTH_ITEMS: WardrobeItem<MouthStyleId>[] = [
  { id: 'happy-v', label: 'Cười Vui (∇)', gender: 'unisex', previewColor: '#e62e1e' },
  { id: 'pout-caret', label: 'Hờn Dỗi (∧)', gender: 'unisex', previewColor: '#191a20' },
  { id: 'cat-w', label: 'Miệng Mèo (ω)', gender: 'unisex', previewColor: '#191a20' },
  { id: 'sweet-smile', label: 'Mỉm Cười', gender: 'unisex', previewColor: '#fb7185' },
  { id: 'big-grin', label: 'Cười Toe Toét', gender: 'unisex', previewColor: '#ffffff' },
  { id: 'tongue-blep', label: 'Lè Lưỡi (:P)', gender: 'unisex', previewColor: '#fb7185' },
  { id: 'o-surprised', label: 'Ngạc Nhiên (O)', gender: 'unisex', previewColor: '#ef4444' },
  { id: 'smirk-cool', label: 'Cười Nhếch Ngầu', gender: 'unisex', previewColor: '#191a20' },
  { id: 'wavy-nervous', label: 'Bối Rối (﹏)', gender: 'unisex', previewColor: '#191a20' },
  { id: 'anime-grin', label: 'Cười Tự Tin Anime', gender: 'unisex', previewColor: '#ffffff' },
];

export const BROW_ITEMS: WardrobeItem<BrowStyleId>[] = [
  { id: 'none', label: 'Không Lông Mày', gender: 'unisex', previewColor: '#e4e4e7' },
  { id: 'soft', label: 'Mày Hiền', gender: 'unisex', previewColor: '#27272a' },
  { id: 'arched', label: 'Mày Tinh Nghịch', gender: 'unisex', previewColor: '#27272a' },
  { id: 'angry', label: 'Mày Cau Ngầu', gender: 'unisex', previewColor: '#27272a' },
  { id: 'worried', label: 'Mày Xịu Cute', gender: 'unisex', previewColor: '#27272a' },
];

export const BLUSH_ITEMS: WardrobeItem<BlushStyleId>[] = [
  { id: 'swirl', label: 'Má Xoắn Hồng', gender: 'unisex', previewColor: '#f472b6' },
  { id: 'rosy', label: 'Má Phớt Hồng', gender: 'unisex', previewColor: '#fda4af' },
  { id: 'freckles', label: 'Má Hồng Tàn Nhang', gender: 'unisex', previewColor: '#fb7185' },
  { id: 'whiskers', label: 'Má Râu Naruto', gender: 'unisex', previewColor: '#f472b6' },
  { id: 'none', label: 'Không Má Hồng', gender: 'unisex', previewColor: '#e4e4e7' },
];

export const EXPRESSION_PRESETS: ExpressionPreset[] = [
  { id: 'joy', label: 'Tươi Vui', eyeStyle: 'apple-lash', mouthStyle: 'happy-v', browStyle: 'none', blushStyle: 'swirl' },
  { id: 'playful', label: 'Tinh Nghịch', eyeStyle: 'wink-cute', mouthStyle: 'tongue-blep', browStyle: 'arched', blushStyle: 'swirl' },
  { id: 'pouty', label: 'Giận Dỗi Cute', eyeStyle: 'button-oval', mouthStyle: 'pout-caret', browStyle: 'angry', blushStyle: 'swirl' },
  { id: 'cat', label: 'Mặt Mèo (:3)', eyeStyle: 'oreo-boy-eyes', mouthStyle: 'cat-w', browStyle: 'none', blushStyle: 'swirl' },
  { id: 'shy', label: 'Ngại Ngùng', eyeStyle: 'happy-arc', mouthStyle: 'wavy-nervous', browStyle: 'worried', blushStyle: 'rosy' },
  { id: 'cool', label: 'Chill Ngầu', eyeStyle: 'sleepy-chill', mouthStyle: 'smirk-cool', browStyle: 'soft', blushStyle: 'none' },
  { id: 'lovestruck', label: 'Mê Tít', eyeStyle: 'heart-eyes', mouthStyle: 'big-grin', browStyle: 'soft', blushStyle: 'rosy' },
  { id: 'shocked', label: 'Ngơ Ngác', eyeStyle: 'dizzy-spiral', mouthStyle: 'o-surprised', browStyle: 'worried', blushStyle: 'swirl' },
  { id: 'anime-boy', label: 'Anime Cute (Naruto)', eyeStyle: 'anime-round', mouthStyle: 'pout-caret', browStyle: 'soft', blushStyle: 'whiskers' },
  { id: 'anime-hype', label: 'Anime Hăng Hái', eyeStyle: 'anime-round', mouthStyle: 'anime-grin', browStyle: 'arched', blushStyle: 'whiskers' },
];

export const TOP_ITEMS: WardrobeItem<TopStyleId>[] = [
  { id: 'strawberry-lace', label: 'Váy Hai Dây Ren', gender: 'female', previewColor: '#f4efe9', accentColor: '#e62e1e' },
  { id: 'plaid-dress', label: 'Váy Caro Cổ Bẻ', gender: 'female', previewColor: '#5c4033', accentColor: '#d6c3b3' },
  { id: 'oreo-tee', label: 'Áo Thun OREO', gender: 'unisex', previewColor: '#1347b8', accentColor: '#ffffff' },
  { id: 'alien-overall', label: 'Yếm Jean Alien', gender: 'unisex', previewColor: '#2563b8', accentColor: '#8ec81f' },
  { id: 'wiigirl-uniform', label: 'Đầm Vest WiiGirl', gender: 'female', previewColor: '#1f232e', accentColor: '#d92638' },
  { id: 'miku-uniform', label: 'Áo Gile Miku', gender: 'female', previewColor: '#dde2e7', accentColor: '#4cd6e3' },
  { id: 'varsity-tee', label: 'Áo Phông Thể Thao', gender: 'male', previewColor: '#1e293b', accentColor: '#f4efe9' },
  { id: 'oversized-hoodie', label: 'Hoodie Phối Màu', gender: 'unisex', previewColor: '#4ade80', accentColor: '#191a20' },
  { id: 'sailor-top', label: 'Áo Thủy Thủ', gender: 'unisex', previewColor: '#f4efe9', accentColor: '#1d4ed8' },
  { id: 'naruto-jacket', label: 'Áo Khoác Ninja', gender: 'male', previewColor: '#ea6624', accentColor: '#1a1b20' },
];

export const BOTTOM_ITEMS: WardrobeItem<BottomStyleId>[] = [
  { id: 'mini-hem-garters', label: 'Viền Đen + Nơ Tất', gender: 'female', previewColor: '#191a20', accentColor: '#e62e1e' },
  { id: 'pleated-skirt', label: 'Chân Váy Xếp Ly', gender: 'female', previewColor: '#191a20' },
  { id: 'knee-socks', label: 'Tất Gối + Dây Đỏ', gender: 'female', previewColor: '#191a20', accentColor: '#d92638' },
  { id: 'thigh-highs', label: 'Tất Đùi Cao Đen', gender: 'female', previewColor: '#1b1d24' },
  { id: 'denim-shorts', label: 'Short Jean Năng Động', gender: 'unisex', previewColor: '#2563eb' },
  { id: 'cargo-shorts', label: 'Short Túi Hộp Nam', gender: 'male', previewColor: '#3f3f46' },
  { id: 'naruto-pants', label: 'Quần Dài Ninja', gender: 'male', previewColor: '#1b1c22' },
  { id: 'plain-hem', label: 'Viền Gọn Cơ Bản', gender: 'unisex', previewColor: '#35241f' },
  { id: 'none', label: 'Không Phối Thêm', gender: 'unisex', previewColor: '#e4e4e7' },
];

export const SHOE_ITEMS: WardrobeItem<ShoeStyleId>[] = [
  { id: 'mary-jane', label: 'Mary Jane Đế Thấp', gender: 'female', previewColor: '#e62e1e', accentColor: '#ffffff' },
  { id: 'chunky-loafer', label: 'Loafer Vuông Nâu', gender: 'unisex', previewColor: '#442b20', accentColor: '#f4efe9' },
  { id: 'skate-sneaker', label: 'Sneaker Đen Trắng', gender: 'male', previewColor: '#191a20', accentColor: '#ffffff' },
  { id: 'chunky-boot', label: 'Bốt Ngắn Cổ Trắng', gender: 'unisex', previewColor: '#f4efe9', accentColor: '#d4d4d8' },
  { id: 'alien-slippers', label: 'Dép Bông Alien', gender: 'unisex', previewColor: '#8ec81f', accentColor: '#e67e8b' },
  { id: 'wiigirl-boots', label: 'Bốt Đen Đế Đỏ', gender: 'female', previewColor: '#191a20', accentColor: '#d92638' },
  { id: 'miku-boots', label: 'Bốt Đen Đế Xanh', gender: 'female', previewColor: '#191a20', accentColor: '#4cd6e3' },
  { id: 'shinobi-boots', label: 'Giày Bốt Ninja', gender: 'unisex', previewColor: '#17181d', accentColor: '#3f3f46' },
];

export const ACCESSORY_ITEMS: WardrobeItem<AccessoryId>[] = [
  { id: 'alien-hood', label: 'Mũ Trùm Alien', gender: 'unisex', previewColor: '#8ec81f', accentColor: '#2563b8' },
  { id: 'miku-headset', label: 'Tai Nghe Kẹp Miku', gender: 'unisex', previewColor: '#18181b', accentColor: '#ec4899' },
  { id: 'apple-stem', label: 'Cuống & Lá Táo', gender: 'unisex', previewColor: '#c81e1e', accentColor: '#84cc16' },
  { id: 'gold-stars', label: 'Kẹp Sao Vàng', gender: 'female', previewColor: '#d4af37' },
  { id: 'bone-clips', label: 'Kẹp Xương Trắng', gender: 'unisex', previewColor: '#e5e5e5' },
  { id: 'oreo-hat', label: 'Bánh Oreo Đội Đầu', gender: 'unisex', previewColor: '#18181b', accentColor: '#ffffff' },
  { id: 'square-glasses', label: 'Kính Gọng Vuông', gender: 'unisex', previewColor: '#18181b' },
  { id: 'cat-ears', label: 'Bờm Tai Mèo', gender: 'unisex', previewColor: '#191a20', accentColor: '#f472b6' },
  { id: 'mini-beret', label: 'Mũ Nồi Xinh', gender: 'unisex', previewColor: '#e62e1e' },
  { id: 'shinobi-headband', label: 'Băng Trán Ninja', gender: 'unisex', previewColor: '#1b1c22', accentColor: '#cbd5e1' },
];

export const HANDHELD_ITEMS: WardrobeItem<HandheldId>[] = [
  { id: 'none', label: 'Tay Trống', gender: 'unisex', previewColor: '#e4e4e7' },
  { id: 'red-apple', label: 'Táo Đỏ Cầm Tay', gender: 'unisex', previewColor: '#dc2626' },
  { id: 'oreo-cookie', label: 'Bánh Oreo', gender: 'unisex', previewColor: '#18181b' },
  { id: 'lollipop', label: 'Kẹo Mút Xoắn', gender: 'unisex', previewColor: '#f472b6' },
  { id: 'mini-tote', label: 'Túi Xách Nhỏ', gender: 'unisex', previewColor: '#d89d58' },
];

export const POSE_ITEMS: { id: PoseId; label: string }[] = [
  { id: 'idle', label: 'Nhún Nhảy' },
  { id: 'walk', label: 'Bước Đi' },
  { id: 'wave', label: 'Vẫy Tay' },
  { id: 'dance', label: 'Nhảy Vui' },
  { id: 'a-pose', label: 'Form Chuẩn' },
];

export const STAGE_THEMES: { id: StageThemeId; label: string; bg: string }[] = [
  { id: 'sunny-meadow', label: 'Ban Ngày Trong Xanh', bg: '#8ecae6' },
  { id: 'golden-sunset', label: 'Hoàng Hôn Ấm Áp', bg: '#f6bd8c' },
  { id: 'pastel-twilight', label: 'Chiều Mơ Pastel', bg: '#cbb8e6' },
];

export const INTERIOR_FLOOR_ITEMS: { id: InteriorFloorId; label: string; color: string }[] = [
  { id: 'warm-oak', label: 'Gỗ Sồi Ấm', color: '#c89b6c' },
  { id: 'herringbone', label: 'Gỗ Xương Cá', color: '#a87548' },
  { id: 'terrazzo', label: 'Đá Mài Terrazzo', color: '#ebe4da' },
  { id: 'checker-cream', label: 'Gạch Caro Kem', color: '#e5dcd0' },
];

export const INTERIOR_WALL_ITEMS: { id: InteriorWallId; label: string; color: string }[] = [
  { id: 'cream-wainscot', label: 'Kem Ốp Gỗ', color: '#f4ede2' },
  { id: 'sage-linen', label: 'Xanh Rêu Dịu', color: '#c9d4c5' },
  { id: 'warm-brick', label: 'Gạch Mộc Ấm', color: '#c97d63' },
  { id: 'nordic-slat', label: 'Nan Gỗ Bắc Âu', color: '#d8b48a' },
];

export const INTERIOR_FLOOR_COLORS: { id: string; label: string; hex: string }[] = [
  { id: 'natural', label: 'Tự Nhiên', hex: '#ffffff' },
  { id: 'honey', label: 'Vàng Mật', hex: '#f7dec0' },
  { id: 'walnut', label: 'Nâu Óc Chó', hex: '#b69072' },
  { id: 'ash', label: 'Xám Tro', hex: '#d8dce2' },
  { id: 'sage', label: 'Xanh Bạc Hà', hex: '#d6eadf' },
  { id: 'blush', label: 'Hồng Kem', hex: '#f7dce4' },
];

export const INTERIOR_WALL_COLORS: { id: string; label: string; hex: string }[] = [
  { id: 'natural', label: 'Nguyên Bản', hex: '#ffffff' },
  { id: 'warm-cream', label: 'Kem Ấm', hex: '#fff4e3' },
  { id: 'sky', label: 'Xanh Trời', hex: '#dfeffc' },
  { id: 'mint', label: 'Xanh Lá Dịu', hex: '#e3f4e6' },
  { id: 'peach', label: 'Cam Đào', hex: '#fde2d4' },
  { id: 'lavender', label: 'Tím Phấn', hex: '#ede4fa' },
];

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: 'apple-pop',
    name: 'Apple Pop',
    subtitle: 'Mẫu 1 · Váy Dâu & Tóc Đỏ',
    gender: 'female',
    swatchColors: ['#e62e1e', '#d89d58', '#f4efe9'],
    config: {
      id: 'apple-pop',
      name: 'Apple Pop',
      skinColor: '#f0e7e0',
      hairStyle: 'apple-cape',
      hairColor: '#e62e1e',
      hairInnerColor: '#d89d58',
      eyeStyle: 'apple-lash',
      mouthStyle: 'happy-v',
      browStyle: 'none',
      blushStyle: 'swirl',
      topStyle: 'strawberry-lace',
      topColor: '#f4efe9',
      topAccentColor: '#e62e1e',
      bottomStyle: 'mini-hem-garters',
      bottomColor: '#191a20',
      shoeStyle: 'mary-jane',
      shoeColor: '#e62e1e',
      sockColor: '#ffffff',
      accessories: ['apple-stem', 'gold-stars'],
      handheld: 'none',
      pose: 'idle',
    },
  },
  {
    id: 'cocoa-plaid',
    name: 'Cocoa Plaid',
    subtitle: 'Mẫu 2 · Váy Caro & Bím Ziczac',
    gender: 'female',
    swatchColors: ['#35241f', '#6b4c3e', '#d6c3b3'],
    config: {
      id: 'cocoa-plaid',
      name: 'Cocoa Plaid',
      skinColor: '#e9dfd8',
      hairStyle: 'zigzag-pigtails',
      hairColor: '#35241f',
      hairInnerColor: '#241814',
      eyeStyle: 'button-oval',
      mouthStyle: 'pout-caret',
      browStyle: 'none',
      blushStyle: 'swirl',
      topStyle: 'plaid-dress',
      topColor: '#5c4033',
      topAccentColor: '#e5d4c5',
      bottomStyle: 'plain-hem',
      bottomColor: '#2c1e18',
      shoeStyle: 'chunky-loafer',
      shoeColor: '#442b20',
      sockColor: '#f4efe9',
      accessories: ['bone-clips'],
      handheld: 'none',
      pose: 'idle',
    },
  },
  {
    id: 'oreo-boy',
    name: 'Oreo Boy',
    subtitle: 'Mẫu 3 · Form Nam Kính & Oreo',
    gender: 'male',
    swatchColors: ['#191a20', '#1347b8', '#ffffff'],
    config: {
      id: 'oreo-boy',
      name: 'Oreo Boy',
      skinColor: '#f0e7e0',
      hairStyle: 'oreo-shaggy',
      hairColor: '#191a20',
      hairInnerColor: '#111115',
      eyeStyle: 'oreo-boy-eyes',
      mouthStyle: 'cat-w',
      browStyle: 'none',
      blushStyle: 'swirl',
      topStyle: 'oreo-tee',
      topColor: '#1347b8',
      topAccentColor: '#ffffff',
      bottomStyle: 'cargo-shorts',
      bottomColor: '#191a20',
      shoeStyle: 'skate-sneaker',
      shoeColor: '#191a20',
      sockColor: '#ffffff',
      accessories: ['oreo-hat', 'square-glasses'],
      handheld: 'none',
      pose: 'idle',
    },
  },
  {
    id: 'oreo-girl',
    name: 'Oreo Girl',
    subtitle: 'Mẫu 3 · Form Nữ Kính & Oreo',
    gender: 'female',
    swatchColors: ['#191a20', '#1347b8', '#e4e4e7'],
    config: {
      id: 'oreo-girl',
      name: 'Oreo Girl',
      skinColor: '#f0e7e0',
      hairStyle: 'oreo-twintails',
      hairColor: '#191a20',
      hairInnerColor: '#111115',
      eyeStyle: 'oreo-girl-eyes',
      mouthStyle: 'pout-caret',
      browStyle: 'none',
      blushStyle: 'swirl',
      topStyle: 'oreo-tee',
      topColor: '#1347b8',
      topAccentColor: '#ffffff',
      bottomStyle: 'none',
      bottomColor: '#191a20',
      shoeStyle: 'chunky-boot',
      shoeColor: '#e9e7e4',
      sockColor: '#ffffff',
      accessories: ['oreo-hat', 'square-glasses'],
      handheld: 'none',
      pose: 'idle',
    },
  },
  {
    id: 'alien-green',
    name: 'Alien Pop',
    subtitle: 'Set Alien · Mũ Rời & Yếm Jean',
    gender: 'unisex',
    swatchColors: ['#8ec81f', '#2563b8', '#191a20'],
    config: {
      id: 'alien-green',
      name: 'Alien Pop',
      skinColor: '#e6cfbe',
      hairStyle: 'short-bob',
      hairColor: '#15161b',
      hairInnerColor: '#111115',
      eyeStyle: 'button-lash',
      mouthStyle: 'pout-caret',
      browStyle: 'none',
      blushStyle: 'rosy',
      topStyle: 'alien-overall',
      topColor: '#2563b8',
      topAccentColor: '#8ec81f',
      bottomStyle: 'none',
      bottomColor: '#2563b8',
      shoeStyle: 'alien-slippers',
      shoeColor: '#8ec81f',
      sockColor: '#e6cfbe',
      accessories: ['alien-hood'],
      handheld: 'none',
      pose: 'idle',
    },
  },
  {
    id: 'wiigirl',
    name: 'WiiGirl',
    subtitle: 'Set Mới · Tóc Xoắn Lọn Đỏ',
    gender: 'female',
    swatchColors: ['#bf1d26', '#1f232e', '#d92638'],
    config: {
      id: 'wiigirl',
      name: 'WiiGirl',
      skinColor: '#ede3dc',
      hairStyle: 'wiigirl-drills',
      hairColor: '#bf1d26',
      hairInnerColor: '#8f131a',
      eyeStyle: 'button-lash',
      mouthStyle: 'pout-caret',
      browStyle: 'none',
      blushStyle: 'swirl',
      topStyle: 'wiigirl-uniform',
      topColor: '#1f232e',
      topAccentColor: '#d92638',
      bottomStyle: 'knee-socks',
      bottomColor: '#191c24',
      shoeStyle: 'wiigirl-boots',
      shoeColor: '#191a20',
      sockColor: '#191c24',
      accessories: [],
      handheld: 'none',
      pose: 'idle',
    },
  },
  {
    id: 'miku',
    name: 'Miku',
    subtitle: 'Set Mới · Hai Bím Xanh Ngọc',
    gender: 'female',
    swatchColors: ['#4cd6e3', '#dde2e7', '#ec4899'],
    config: {
      id: 'miku',
      name: 'Miku',
      skinColor: '#ede3dc',
      hairStyle: 'miku-twintails',
      hairColor: '#4cd6e3',
      hairInnerColor: '#2bb7c4',
      eyeStyle: 'button-lash',
      mouthStyle: 'pout-caret',
      browStyle: 'none',
      blushStyle: 'swirl',
      topStyle: 'miku-uniform',
      topColor: '#dde2e7',
      topAccentColor: '#4cd6e3',
      bottomStyle: 'thigh-highs',
      bottomColor: '#1b1d24',
      shoeStyle: 'miku-boots',
      shoeColor: '#191a20',
      sockColor: '#1b1d24',
      accessories: ['miku-headset'],
      handheld: 'none',
      pose: 'idle',
    },
  },
  {
    id: 'naruto-boy',
    name: 'Naruto Chibi',
    subtitle: 'Anime Boy · Tóc Gai Vàng & Đồ Ninja',
    gender: 'male',
    swatchColors: ['#f6dc46', '#ea6624', '#1a1b20'],
    config: {
      id: 'naruto-boy',
      name: 'Naruto Chibi',
      skinColor: '#f5dec9',
      hairStyle: 'anime-spiky',
      hairColor: '#f6dc46',
      hairInnerColor: '#c49a24',
      eyeStyle: 'anime-round',
      mouthStyle: 'pout-caret',
      browStyle: 'soft',
      blushStyle: 'whiskers',
      topStyle: 'naruto-jacket',
      topColor: '#ea6624',
      topAccentColor: '#1a1b20',
      bottomStyle: 'naruto-pants',
      bottomColor: '#1b1c22',
      shoeStyle: 'shinobi-boots',
      shoeColor: '#17181d',
      sockColor: '#17181d',
      accessories: ['shinobi-headband'],
      handheld: 'none',
      pose: 'idle',
    },
  },
];

export const DEFAULT_CONFIG: CharacterConfig = { ...CHARACTER_PRESETS[0].config };
