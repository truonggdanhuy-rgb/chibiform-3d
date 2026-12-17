export type HairStyleId =
  | 'apple-cape'
  | 'zigzag-pigtails'
  | 'oreo-shaggy'
  | 'oreo-twintails'
  | 'short-bob'
  | 'wiigirl-drills'
  | 'miku-twintails'
  | 'wolf-cut'
  | 'preppy-crop'
  | 'anime-spiky';

export type EyeStyleId =
  | 'apple-lash'
  | 'button-lash'
  | 'button-oval'
  | 'oreo-boy-eyes'
  | 'oreo-girl-eyes'
  | 'starry-sparkle'
  | 'happy-arc'
  | 'wink-cute'
  | 'sleepy-chill'
  | 'dizzy-spiral'
  | 'heart-eyes'
  | 'anime-round';

export type MouthStyleId =
  | 'happy-v'
  | 'pout-caret'
  | 'cat-w'
  | 'sweet-smile'
  | 'big-grin'
  | 'tongue-blep'
  | 'o-surprised'
  | 'smirk-cool'
  | 'wavy-nervous'
  | 'anime-grin';

export type BrowStyleId =
  | 'none'
  | 'soft'
  | 'angry'
  | 'worried'
  | 'arched';

export type BlushStyleId =
  | 'swirl'
  | 'rosy'
  | 'freckles'
  | 'whiskers'
  | 'none';

export type TopStyleId =
  | 'strawberry-lace'
  | 'plaid-dress'
  | 'oreo-tee'
  | 'alien-overall'
  | 'wiigirl-uniform'
  | 'miku-uniform'
  | 'varsity-tee'
  | 'oversized-hoodie'
  | 'sailor-top'
  | 'naruto-jacket';

export type BottomStyleId =
  | 'mini-hem-garters'
  | 'pleated-skirt'
  | 'knee-socks'
  | 'thigh-highs'
  | 'denim-shorts'
  | 'cargo-shorts'
  | 'naruto-pants'
  | 'plain-hem'
  | 'none';

export type ShoeStyleId =
  | 'mary-jane'
  | 'chunky-loafer'
  | 'skate-sneaker'
  | 'chunky-boot'
  | 'alien-slippers'
  | 'wiigirl-boots'
  | 'miku-boots'
  | 'shinobi-boots';

export type AccessoryId =
  | 'apple-stem'
  | 'gold-stars'
  | 'bone-clips'
  | 'oreo-hat'
  | 'square-glasses'
  | 'alien-hood'
  | 'miku-headset'
  | 'cat-ears'
  | 'mini-beret'
  | 'shinobi-headband';

export type HandheldId =
  | 'none'
  | 'red-apple'
  | 'oreo-cookie'
  | 'lollipop'
  | 'mini-tote';

export type PoseId =
  | 'idle'
  | 'walk'
  | 'wave'
  | 'dance'
  | 'a-pose';

export type StageThemeId =
  | 'sunny-meadow'
  | 'golden-sunset'
  | 'pastel-twilight';

export type InteriorFloorId =
  | 'warm-oak'
  | 'herringbone'
  | 'terrazzo'
  | 'checker-cream';

export type InteriorWallId =
  | 'cream-wainscot'
  | 'sage-linen'
  | 'warm-brick'
  | 'nordic-slat';

export type GenderTag = 'all' | 'female' | 'male' | 'unisex';

export interface CharacterConfig {
  id: string;
  name: string;
  skinColor: string;
  hairStyle: HairStyleId;
  hairColor: string;
  hairInnerColor: string;
  eyeStyle: EyeStyleId;
  mouthStyle: MouthStyleId;
  browStyle: BrowStyleId;
  blushStyle: BlushStyleId;
  topStyle: TopStyleId;
  topColor: string;
  topAccentColor: string;
  bottomStyle: BottomStyleId;
  bottomColor: string;
  shoeStyle: ShoeStyleId;
  shoeColor: string;
  sockColor: string;
  accessories: AccessoryId[];
  handheld: HandheldId;
  pose: PoseId;
}

export interface CharacterPreset {
  id: string;
  name: string;
  subtitle: string;
  gender: GenderTag;
  swatchColors: [string, string, string];
  config: CharacterConfig;
}

export interface WardrobeItem<T extends string> {
  id: T;
  label: string;
  gender: Exclude<GenderTag, 'all'>;
  previewColor: string;
  accentColor?: string;
}

export interface ExpressionPreset {
  id: string;
  label: string;
  eyeStyle: EyeStyleId;
  mouthStyle: MouthStyleId;
  browStyle: BrowStyleId;
  blushStyle: BlushStyleId;
}
