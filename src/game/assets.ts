import type * as Phaser from 'phaser';

export interface SpriteAssetSpec {
  key: string;
  path: string;
  displayH: number;
}

export const SPRITE_MANIFEST: SpriteAssetSpec[] = [
  // Blue soldiers (3)
  { key: 'unit-blue', path: 'assets/units/blue-royal.webp', displayH: 30 },
  { key: 'unit-blue-frost', path: 'assets/units/blue-frost.webp', displayH: 30 },
  { key: 'unit-blue-siege', path: 'assets/units/blue-siege.webp', displayH: 32 },
  // Red soldiers (4 — exact existing keys)
  { key: 'unit-red', path: 'assets/units/red-1.webp', displayH: 30 },
  { key: 'unit-red-2', path: 'assets/units/red-2.webp', displayH: 31 },
  { key: 'unit-red-3', path: 'assets/units/red-3.webp', displayH: 32 },
  { key: 'unit-red-4', path: 'assets/units/red-4.webp', displayH: 34 },
  { key: 'unit-werewolf', path: 'assets/units/red-werewolf.webp', displayH: 40 },
  // Large actors (5)
  { key: 'actor-paladin', path: 'assets/units/paladin.webp', displayH: 52 },
  { key: 'actor-archmage', path: 'assets/units/hero-archmage.webp', displayH: 58 },
  { key: 'actor-bannerman', path: 'assets/units/hero-bannerman.webp', displayH: 68 },
  { key: 'actor-lancer', path: 'assets/units/hero-lancer.webp', displayH: 58 },
  { key: 'actor-ram', path: 'assets/units/ram.webp', displayH: 54 },
  { key: 'actor-elite', path: 'assets/units/elite.webp', displayH: 46 },
  { key: 'actor-bomber', path: 'assets/units/red-bomber.webp', displayH: 84 },
  { key: 'actor-giant', path: 'assets/units/boss-giant.webp', displayH: 64 },
  { key: 'actor-overlord', path: 'assets/units/boss-overlord.webp', displayH: 76 },
  { key: 'actor-behemoth-walk', path: 'assets/units/boss-behemoth-walk.webp', displayH: 153 },
  { key: 'actor-behemoth-windup-1', path: 'assets/units/boss-behemoth-windup-1.webp', displayH: 159 },
  { key: 'actor-behemoth-windup-2', path: 'assets/units/boss-behemoth-windup-2.webp', displayH: 168 },
  { key: 'actor-behemoth-slam', path: 'assets/units/boss-behemoth-slam.webp', displayH: 228 },
  { key: 'actor-bastion-walk', path: 'assets/units/boss-bastion-walk.webp', displayH: 160 },
  { key: 'actor-bastion-rear', path: 'assets/units/boss-bastion-rear.webp', displayH: 160 },
  // Bonus Run road surface tile (seamless, top-down), one per road type when available.
  { key: 'runner-road-standard', path: 'assets/maps/runner-road-standard.webp', displayH: 512 },
  { key: 'runner-road-ambush', path: 'assets/maps/runner-road-ambush.webp', displayH: 512 },
  { key: 'runner-road-fortress', path: 'assets/maps/runner-road-fortress.webp', displayH: 512 },
  { key: 'runner-side-standard', path: 'assets/maps/runner-side-standard.webp', displayH: 512 },
  { key: 'runner-side-ambush', path: 'assets/maps/runner-side-ambush.webp', displayH: 512 },
  { key: 'runner-side-fortress', path: 'assets/maps/runner-side-fortress.webp', displayH: 512 },
  // Bonus Run roadside decoration, one set per road type.
  { key: 'deco-standard-wall', path: 'assets/props/runner/standard-wall.webp', displayH: 58 },
  { key: 'deco-standard-post', path: 'assets/props/runner/standard-post.webp', displayH: 78 },
  { key: 'deco-standard-tower', path: 'assets/props/runner/standard-tower.webp', displayH: 92 },
  { key: 'deco-standard-banner', path: 'assets/props/runner/standard-banner.webp', displayH: 84 },
  { key: 'deco-standard-brazier', path: 'assets/props/runner/standard-brazier.webp', displayH: 58 },
  { key: 'deco-standard-crates', path: 'assets/props/runner/standard-crates.webp', displayH: 54 },
  { key: 'deco-standard-bush', path: 'assets/props/runner/standard-bush.webp', displayH: 50 },
  { key: 'deco-standard-tree', path: 'assets/props/runner/standard-tree.webp', displayH: 86 },
  { key: 'deco-standard-rocks', path: 'assets/props/runner/standard-rocks.webp', displayH: 44 },
  { key: 'deco-ambush-barricade', path: 'assets/props/runner/ambush-barricade.webp', displayH: 52 },
  { key: 'deco-ambush-fence', path: 'assets/props/runner/ambush-fence.webp', displayH: 52 },
  { key: 'deco-ambush-deadtree', path: 'assets/props/runner/ambush-deadtree.webp', displayH: 80 },
  { key: 'deco-ambush-pine', path: 'assets/props/runner/ambush-pine.webp', displayH: 92 },
  { key: 'deco-ambush-warbanner', path: 'assets/props/runner/ambush-warbanner.webp', displayH: 84 },
  { key: 'deco-ambush-campfire', path: 'assets/props/runner/ambush-campfire.webp', displayH: 42 },
  { key: 'deco-ambush-boulder', path: 'assets/props/runner/ambush-boulder.webp', displayH: 48 },
  { key: 'deco-ambush-fern', path: 'assets/props/runner/ambush-fern.webp', displayH: 44 },
  { key: 'deco-ambush-wheel', path: 'assets/props/runner/ambush-wheel.webp', displayH: 44 },
  { key: 'deco-fortress-wall', path: 'assets/props/runner/fortress-wall.webp', displayH: 58 },
  { key: 'deco-fortress-pillar', path: 'assets/props/runner/fortress-pillar.webp', displayH: 80 },
  { key: 'deco-fortress-tower', path: 'assets/props/runner/fortress-tower.webp', displayH: 92 },
  { key: 'deco-fortress-banner', path: 'assets/props/runner/fortress-banner.webp', displayH: 84 },
  { key: 'deco-fortress-brazier', path: 'assets/props/runner/fortress-brazier.webp', displayH: 58 },
  { key: 'deco-fortress-cannonballs', path: 'assets/props/runner/fortress-cannonballs.webp', displayH: 44 },
  { key: 'deco-fortress-sandbags', path: 'assets/props/runner/fortress-sandbags.webp', displayH: 42 },
  { key: 'deco-fortress-statue', path: 'assets/props/runner/fortress-statue.webp', displayH: 62 },
  { key: 'deco-fortress-spears', path: 'assets/props/runner/fortress-spears.webp', displayH: 60 },
  { key: 'actor-summoner-walk', path: 'assets/units/boss-summoner-walk.webp', displayH: 82 },
  { key: 'actor-summoner-cast', path: 'assets/units/boss-summoner-cast.webp', displayH: 84 },
  { key: 'actor-golem-walk', path: 'assets/units/boss-golem-walk.webp', displayH: 164 },
  { key: 'actor-golem-throw', path: 'assets/units/boss-golem-throw.webp', displayH: 172 },
  { key: 'actor-golem-stomp', path: 'assets/units/boss-golem-stomp.webp', displayH: 196 },
  { key: 'actor-golem-mini', path: 'assets/units/golem-mini.webp', displayH: 50 },
  { key: 'actor-goblin', path: 'assets/units/goblin-gold.webp', displayH: 48 },
  // Cannons (3)
  { key: 'cannon-royal', path: 'assets/props/cannon-royal.webp', displayH: 94 },
  { key: 'cannon-frost', path: 'assets/props/cannon-frost.webp', displayH: 94 },
  { key: 'cannon-siege', path: 'assets/props/cannon-siege.webp', displayH: 94 },
  // Map props, gates & banners (15)
  { key: 'prop-turret', path: 'assets/props/prop-turret.webp', displayH: 64 },
  { key: 'prop-boulder-pile', path: 'assets/props/prop-boulder-pile.webp', displayH: 52 },
  { key: 'prop-shrine', path: 'assets/props/prop-shrine.webp', displayH: 68 },
  { key: 'prop-shrine-archmage', path: 'assets/props/prop-shrine-archmage.webp', displayH: 68 },
  { key: 'prop-shrine-lancer', path: 'assets/props/prop-shrine-lancer.webp', displayH: 68 },
  { key: 'prop-shrine-bannerman', path: 'assets/props/prop-shrine-bannerman.webp', displayH: 88 },
  { key: 'prop-bomb-single', path: 'assets/props/prop-bomb-single.webp', displayH: 60 },
  { key: 'prop-bomb-triple', path: 'assets/props/prop-bomb-triple.webp', displayH: 60 },
  { key: 'prop-catapult', path: 'assets/props/prop-catapult.webp', displayH: 64 },
  { key: 'prop-ram-workshop', path: 'assets/props/prop-ram-workshop.webp', displayH: 64 },
  { key: 'prop-rope', path: 'assets/props/prop-rope.webp', displayH: 32 },
  { key: 'prop-castle', path: 'assets/props/prop-castle.webp', displayH: 112 },
  { key: 'prop-throne', path: 'assets/props/prop-throne.webp', displayH: 132 },
  { key: 'gate-arch', path: 'assets/props/gate-arch.webp', displayH: 60 },
  { key: 'banner-moving', path: 'assets/props/banner-moving.webp', displayH: 34 },
  { key: 'banner-lane', path: 'assets/props/banner-lane.webp', displayH: 30 },
  { key: 'banner-boost', path: 'assets/props/banner-boost.webp', displayH: 34 },
  // Theme 0 modular snow canyon props (baked into the static battlefield)
  // Theme lane divider walls (ti 0..4), Y-sorted foreground props along the collision lines
  { key: 'wall-snow', path: 'assets/props/wall-snow.webp', displayH: 130 },
  { key: 'wall-citadel', path: 'assets/props/wall-citadel.webp', displayH: 130 },
  { key: 'wall-abyss', path: 'assets/props/wall-abyss.webp', displayH: 130 },
  { key: 'wall-volcano', path: 'assets/props/wall-volcano.webp', displayH: 130 },
  { key: 'wall-castle', path: 'assets/props/wall-castle.webp', displayH: 130 },
  // Wind zone VFX (2, WebGL ADD blending)
  { key: 'vfx-wind-tail', path: 'assets/props/vfx-wind-tail.webp', displayH: 220 },
  { key: 'vfx-wind-head', path: 'assets/props/vfx-wind-head.webp', displayH: 220 },
  // Floor tiles (5)
  { key: 'tile-0', path: 'assets/maps/tile-0.webp', displayH: 108 },
  { key: 'tile-1', path: 'assets/maps/tile-1.webp', displayH: 108 },
  { key: 'tile-2', path: 'assets/maps/tile-2.webp', displayH: 108 },
  { key: 'tile-3', path: 'assets/maps/tile-3.webp', displayH: 108 },
  { key: 'tile-4', path: 'assets/maps/tile-4.webp', displayH: 108 },
  // Hand-painted full battlefields (5, ti 0..4)
  { key: 'map-0', path: 'assets/maps/map-0.webp', displayH: 760 },
  { key: 'map-1', path: 'assets/maps/map-1.webp', displayH: 760 },
  { key: 'map-2', path: 'assets/maps/map-2.webp', displayH: 760 },
  { key: 'map-3', path: 'assets/maps/map-3.webp', displayH: 760 },
  { key: 'map-4', path: 'assets/maps/map-4.webp', displayH: 760 },
  // Stage full backdrops (5)
  { key: 'bg-0', path: 'assets/maps/bg-0.webp', displayH: 760 },
  { key: 'bg-1', path: 'assets/maps/bg-1.webp', displayH: 760 },
  { key: 'bg-2', path: 'assets/maps/bg-2.webp', displayH: 760 },
  { key: 'bg-3', path: 'assets/maps/bg-3.webp', displayH: 760 },
  { key: 'bg-4', path: 'assets/maps/bg-4.webp', displayH: 760 },
];

const MANIFEST_MAP: Record<string, SpriteAssetSpec> = Object.fromEntries(
  SPRITE_MANIFEST.map((s) => [s.key, s]),
);

const loadedCustomKeys = new Set<string>();
const baseScaleCache = new Map<string, number>();

export function preloadGameAssets(scene: Phaser.Scene): void {
  const base = import.meta.env.BASE_URL || './';
  const manifestKeys = new Set(SPRITE_MANIFEST.map((s) => s.key));

  scene.load.on('filecomplete', (key: string, type: string) => {
    if (type === 'image' && manifestKeys.has(key)) {
      loadedCustomKeys.add(key);
      baseScaleCache.delete(key);
    }
  });

  scene.load.on('loaderror', (file: { key?: string }) => {
    if (file?.key && manifestKeys.has(file.key)) {
      loadedCustomKeys.delete(file.key);
    }
  });

  for (const spec of SPRITE_MANIFEST) {
    scene.load.image(spec.key, `${base}${spec.path}`);
  }
}

export function hasCustomAsset(key: string): boolean {
  return loadedCustomKeys.has(key);
}

export function getCustomImage(scene: Phaser.Scene, key: string): HTMLImageElement | null {
  if (!loadedCustomKeys.has(key) || !scene.textures.exists(key)) return null;
  const img = scene.textures.get(key)?.getSourceImage();
  return img instanceof HTMLImageElement ? img : null;
}

export function getAssetBaseScale(scene: Phaser.Scene, key: string): number {
  if (!loadedCustomKeys.has(key)) return 1;
  const cached = baseScaleCache.get(key);
  if (cached !== undefined) return cached;
  const spec = MANIFEST_MAP[key];
  if (!spec || !scene.textures.exists(key)) return 1;
  const frame = scene.textures.getFrame(key);
  const h = frame?.height ?? 0;
  const scale = h > 0 ? spec.displayH / h : 1;
  baseScaleCache.set(key, scale);
  return scale;
}
