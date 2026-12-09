-- WesternScope: usernames and frog/reptile profile pictures.
-- Run this in Supabase Dashboard → SQL Editor → New query → paste → Run.
--
-- Run it BEFORE deploying the code that shows usernames (the app reads
-- profiles.username / profiles.avatar). Safe to run more than once.
--
-- Every user gets a random identity: an adjective + an animal + a number,
-- e.g. "SneakyAxolotl482", and the photo of that animal as their avatar.
-- It's assigned once at signup (existing users got one when this ran) and
-- can't be changed or typed in. Usernames are unique, ignoring case.
--
-- The animals (avatar_animals, seeded at the bottom) MUST match
-- lib/avatars.json and the pictures in public/avatars/.

alter table public.profiles
  add column if not exists username text,
  add column if not exists avatar   text;

create unique index if not exists profiles_username_lower_key
  on public.profiles (lower(username));

-- The animals: key = picture file public/avatars/<key>.webp, word = the
-- animal part of the username. Seeded at the bottom of this file; must match
-- lib/avatars.json.
create table if not exists public.avatar_animals (
  key  text primary key,
  word text not null
);
alter table public.avatar_animals enable row level security;
revoke all on public.avatar_animals from anon, authenticated;

-- A random (username, avatar) pair. Not guaranteed unique: see assign_identity.
create or replace function public.generate_identity(
  out o_username text,
  out o_avatar   text
)
language plpgsql
volatile
set search_path = public
as $$
declare
  adjectives text[] := array[
    'Brave','Breezy','Bouncy','Bright','Calm','Cheeky','Chill','Clever',
    'Comfy','Cosmic','Crafty','Crispy','Curious','Dapper','Daring','Dizzy',
    'Dreamy','Feisty','Frosty','Gentle','Giddy','Glossy','Golden','Groovy',
    'Happy','Humble','Jazzy','Jolly','Lucky','Lunar','Mellow','Mighty',
    'Misty','Mossy','Nifty','Nimble','Noble','Peppy','Plucky','Polite',
    'Quick','Quiet','Quirky','Rapid','Rowdy','Rustic','Salty','Shiny',
    'Silent','Sleepy','Snappy','Sneaky','Snug','Sparkly','Speedy','Spry',
    'Steady','Stellar','Sunny','Swift','Tidy','Turbo','Velvet','Vivid',
    'Wacky','Wavy','Witty','Wobbly','Zany','Zesty','Zippy'
  ];
  animal record;
  n      int;
begin
  select count(*) into n from avatar_animals;
  if n = 0 then
    raise exception 'avatar_animals is empty';
  end if;
  select key, word into animal
    from avatar_animals
    order by key
    offset floor(random() * n)::int
    limit 1;
  o_avatar := animal.key;
  o_username :=
    adjectives[1 + floor(random() * array_length(adjectives, 1))::int]
    || animal.word
    || (10 + floor(random() * 990))::int::text;
end;
$$;

-- Give a user a fresh random identity (a different animal from their current
-- one, if they have one), retrying if the username is already taken.
create or replace function public.assign_identity(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  g         record;
  v_current text;
  attempts  int := 0;
begin
  select avatar into v_current from profiles where id = p_user;
  loop
    attempts := attempts + 1;
    select * into g from generate_identity();
    continue when v_current is not null and g.o_avatar = v_current and attempts < 20;
    begin
      update profiles
        set username = g.o_username, avatar = g.o_avatar
        where id = p_user;
      return;
    exception when unique_violation then
      if attempts >= 30 then raise; end if;
    end;
  end loop;
end;
$$;

-- New signups get their identity straight away. If that ever fails, the
-- signup still goes through (the app offers "Get a name" on My reviews).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  begin
    perform public.assign_identity(new.id);
  exception when others then
    raise warning 'assign_identity failed for %: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;

-- Only the server (service role) calls these.
revoke execute on function public.generate_identity() from public, anon, authenticated;
revoke execute on function public.assign_identity(uuid) from public, anon, authenticated;
grant execute on function public.generate_identity() to service_role;
grant execute on function public.assign_identity(uuid) to service_role;

-- The animals (generated from lib/avatars.json).
insert into public.avatar_animals (key, word) values
  ('treefrog', 'RedEyedFrog'),
  ('axolotl', 'Axolotl'),
  ('gecko', 'CrestedGecko'),
  ('tomatofrog', 'TomatoFrog'),
  ('treeboa', 'EmeraldBoa'),
  ('mantella', 'GoldenMantella'),
  ('poisonfrog', 'GoldenFrog'),
  ('python', 'GreenPython'),
  ('chameleon', 'PantherChameleon'),
  ('tokay', 'TokayGecko'),
  ('leaftail', 'LeafTailGecko'),
  ('flyingfrog', 'FlyingFrog'),
  ('hornedfrog', 'HornedFrog'),
  ('dartfrog', 'DartFrog'),
  ('leogecko', 'LeopardGecko'),
  ('milkfrog', 'MilkFrog'),
  ('berryfrog', 'StrawberryFrog'),
  ('skink', 'BlueTongue'),
  ('dragon', 'BeardedDragon'),
  ('tortoise', 'GiantTortoise'),
  ('gharial', 'Gharial'),
  ('komodo', 'KomodoDragon'),
  ('iguana', 'MarineIguana'),
  ('basilisk', 'PlumedBasilisk'),
  ('frillneck', 'Frillneck'),
  ('north-american-green-frog', 'GreenFrog'),
  ('american-bullfrog', 'Bullfrog'),
  ('european-common-frog', 'Frog'),
  ('pacific-chorus-frog', 'ChorusFrog'),
  ('wood-frog', 'WoodFrog'),
  ('northern-leopard-frog', 'LeopardFrog'),
  ('spring-peeper', 'SpringPeeper'),
  ('gulf-coast-toad', 'Toad'),
  ('pickerel-frog', 'PickerelFrog'),
  ('blanchard-s-cricket-frog', 'CricketFrog'),
  ('southern-leopard-frog', 'LeopardFrog'),
  ('cane-toad', 'CaneToad'),
  ('marsh-frog', 'MarshFrog'),
  ('cuban-tree-frog', 'TreeFrog'),
  ('squirrel-tree-frog', 'SquirrelFrog'),
  ('giant-toad', 'GiantToad'),
  ('green-toad', 'GreenToad'),
  ('spiny-toad', 'SpinyToad'),
  ('agile-frog', 'AgileFrog'),
  ('natterjack-toad', 'NatterjackToad'),
  ('boreal-chorus-frog', 'BorealFrog'),
  ('northern-red-legged-frog', 'RedLeggedFrog'),
  ('western-leopard-toad', 'LeopardToad'),
  ('rio-grande-leopard-frog', 'LeopardFrog'),
  ('moor-frog', 'MoorFrog'),
  ('canyon-tree-frog', 'CanyonFrog'),
  ('mexican-treefrog', 'TreeFrog'),
  ('striped-marsh-frog', 'StripedFrog'),
  ('couch-s-spadefoot', 'Spadefoot'),
  ('latouche-s-frog', 'Frog'),
  ('green-and-black-poison-dart-frog', 'PoisonFrog'),
  ('painted-reed-frog', 'PaintedFrog'),
  ('central-american-gulf-coast-toad', 'Toad'),
  ('cururu-toad', 'CururuToad'),
  ('black-spotted-frog', 'BlackSpottedFrog'),
  ('eastern-spadefoot', 'Spadefoot'),
  ('cape-river-frog', 'RiverFrog'),
  ('guenther-s-frog', 'Frog'),
  ('eastern-banjo-frog', 'BanjoFrog'),
  ('edible-frog', 'EdibleFrog'),
  ('common-midwife-toad', 'MidwifeToad'),
  ('foothill-yellow-legged-frog', 'FoothillFrog'),
  ('raucous-toad', 'RaucousToad'),
  ('japanese-tree-frog', 'TreeFrog'),
  ('masked-tree-frog', 'MaskedFrog'),
  ('california-red-legged-frog', 'RedLeggedFrog'),
  ('spotted-marsh-frog', 'SpottedFrog'),
  ('sonoran-desert-toad', 'DesertToad'),
  ('pine-woods-tree-frog', 'PineFrog'),
  ('columbia-spotted-frog', 'SpottedFrog'),
  ('clicking-stream-frog', 'ClickingFrog'),
  ('fitzinger-s-robber-frog', 'RobberFrog'),
  ('upland-chorus-frog', 'ChorusFrog'),
  ('mountain-tree-frog', 'MountainFrog'),
  ('pool-frog', 'PoolFrog'),
  ('south-american-common-toad', 'Toad'),
  ('rio-grande-chirping-frog', 'ChirpingFrog'),
  ('chunam-tree-frog', 'TreeFrog'),
  ('texas-toad', 'Toad'),
  ('plains-leopard-frog', 'LeopardFrog'),
  ('mexican-spadefoot', 'Spadefoot'),
  ('moltrecht-s-green-tree-frog', 'GreenFrog'),
  ('argentine-toad', 'Toad'),
  ('red-snouted-tree-frog', 'SnoutedFrog'),
  ('leaf-litter-toad', 'LeafToad'),
  ('cascades-frog', 'Frog'),
  ('african-red-toad', 'Toad'),
  ('european-fire-bellied-toad', 'FireBelliedToad'),
  ('italian-stream-frog', 'StreamFrog'),
  ('grey-foam-nest-tree-frog', 'GreyFrog'),
  ('pig-frog', 'PigFrog'),
  ('white-lipped-tree-frog', 'WhiteLippedFrog'),
  ('forest-toad', 'ForestToad'),
  ('fuscous-blotched-snouted-tree-frog', 'SnoutedFrog'),
  ('brilliant-forest-frog', 'BrilliantFrog'),
  ('rosenberg-s-gladiator-frog', 'GladiatorFrog'),
  ('rice-field-frog', 'RiceFrog'),
  ('schlegel-s-frog', 'Frog'),
  ('montevideo-tree-frog', 'TreeFrog'),
  ('motorbike-frog', 'MotorbikeFrog'),
  ('iberian-painted-frog', 'PaintedFrog'),
  ('blacksmith-tree-frog', 'BlacksmithFrog'),
  ('yellow-treefrog', 'TreeFrog'),
  ('oriental-fire-bellied-toad', 'FireBelliedToad'),
  ('emerald-glass-frog', 'EmeraldFrog'),
  ('southern-bell-frog', 'BellFrog'),
  ('east-china-music-frog', 'MusicFrog'),
  ('banana-tree-dwelling-frog', 'BananaFrog'),
  ('plains-spadefoot', 'Spadefoot'),
  ('great-basin-spadefoot', 'Spadefoot'),
  ('waynad-bush-frog', 'BushFrog'),
  ('tink-frog', 'TinkFrog'),
  ('galician-common-frog', 'Frog'),
  ('pygmy-rain-frog', 'RainFrog'),
  ('lesser-tree-frog', 'TreeFrog'),
  ('sahara-frog', 'Frog'),
  ('vaillant-s-frog', 'Frog'),
  ('chaco-tree-frog', 'TreeFrog'),
  ('crab-eating-frog', 'CrabEatingFrog'),
  ('warty-toad', 'WartyToad'),
  ('iberian-tree-frog', 'TreeFrog'),
  ('stauffer-s-tree-frog', 'TreeFrog'),
  ('desert-tree-frog', 'DesertFrog'),
  ('green-dotted-tree-frog', 'GreenFrog'),
  ('venezuela-snouted-tree-frog', 'SnoutedFrog'),
  ('eiffinger-s-tree-frog', 'TreeFrog'),
  ('rusty-tree-frog', 'RustyFrog'),
  ('polka-dot-tree-frog', 'PolkaDotFrog'),
  ('slim-fingered-rain-frog', 'SlimFingeredFrog'),
  ('sinaloa-toad', 'Toad'),
  ('white-edged-tree-frog', 'WhiteEdgedFrog'),
  ('chiricahua-leopard-frog', 'LeopardFrog'),
  ('three-striped-poison-frog', 'ThreeStripedFrog'),
  ('blyth-s-river-frog', 'RiverFrog'),
  ('red-webbed-tree-frog', 'RedWebbedFrog'),
  ('marbled-toad', 'MarbledToad'),
  ('cocha-chirping-frog', 'ChirpingFrog'),
  ('arizona-toad', 'Toad'),
  ('chaco-granulated-toad', 'GranulatedToad'),
  ('harlequin-tree-frog', 'HarlequinFrog'),
  ('basin-tree-frog', 'TreeFrog'),
  ('garman-s-toad', 'Toad'),
  ('slender-tree-frog', 'SlenderFrog'),
  ('eastern-golden-frog', 'GoldenFrog'),
  ('forrer-s-grass-frog', 'GrassFrog'),
  ('bird-voiced-treefrog', 'TreeFrog'),
  ('eastern-newt', 'Newt'),
  ('fire-salamander', 'FireSalamander'),
  ('california-slender-salamander', 'Salamander'),
  ('ensatina', 'Ensatina'),
  ('northern-two-lined-salamander', 'Salamander'),
  ('blue-spotted-salamander', 'Salamander'),
  ('marbled-salamander', 'Salamander'),
  ('arboreal-salamander', 'Salamander'),
  ('northern-dusky-salamander', 'DuskySalamander'),
  ('allegheny-mountain-dusky-salamander', 'DuskySalamander'),
  ('northwestern-salamander', 'Salamander'),
  ('long-tailed-salamander', 'Salamander'),
  ('seal-salamander', 'SealSalamander'),
  ('pacific-giant-salamander', 'GiantSalamander'),
  ('four-toed-salamander', 'Salamander'),
  ('marbled-newt', 'MarbledNewt'),
  ('spring-salamander', 'SpringSalamander'),
  ('white-spotted-slimy-salamander', 'SlimySalamander'),
  ('alpine-salamander', 'AlpineSalamander'),
  ('small-mouthed-salamander', 'Salamander'),
  ('eastern-tiger-salamander', 'TigerSalamander'),
  ('spotted-dusky-salamander', 'DuskySalamander'),
  ('jefferson-salamander', 'Salamander'),
  ('sierra-newt', 'Newt'),
  ('iberian-ribbed-newt', 'RibbedNewt'),
  ('gensan-salamander', 'Salamander'),
  ('southern-blackbelly-salamander', 'Salamander'),
  ('common-mudpuppy', 'Mudpuppy'),
  ('pygmy-marbled-newt', 'MarbledNewt'),
  ('california-tiger-salamander', 'TigerSalamander'),
  ('ocoee-salamander', 'Salamander'),
  ('ozark-zigzag-salamander', 'ZigzagSalamander'),
  ('ravine-salamander', 'RavineSalamander'),
  ('japanese-fire-bellied-newt', 'FireBelliedNewt'),
  ('southern-torrent-salamander', 'Salamander'),
  ('clouded-salamander', 'Salamander'),
  ('pyrenean-brook-salamander', 'BrookSalamander'),
  ('dark-sided-salamander', 'Salamander'),
  ('common-garter-snake', 'GarterSnake'),
  ('green-iguana', 'GreenIguana'),
  ('gopher-snake', 'GopherSnake'),
  ('dekay-s-brownsnake', 'Brownsnake'),
  ('southern-alligator-lizard', 'AlligatorLizard'),
  ('sand-lizard', 'SandLizard'),
  ('indian-garden-lizard', 'GardenLizard'),
  ('viviparous-lizard', 'ViviparousLizard'),
  ('grass-snake', 'GrassSnake'),
  ('western-terrestrial-garter-snake', 'TerrestrialSnake'),
  ('eastern-fence-lizard', 'FenceLizard'),
  ('italian-wall-lizard', 'WallLizard'),
  ('eastern-milksnake', 'Milksnake'),
  ('western-whiptail', 'Whiptail'),
  ('western-green-lizard', 'GreenLizard'),
  ('little-brown-skink', 'LittleSkink'),
  ('northern-curly-tailed-lizard', 'Lizard'),
  ('crested-anole', 'CrestedAnole'),
  ('broad-headed-skink', 'BroadHeadedSkink'),
  ('california-king-snake', 'KingSnake'),
  ('common-sun-skink', 'SunSkink'),
  ('large-psammodromus', 'Psammodromus'),
  ('taiwan-japalure', 'Japalure'),
  ('argentine-black-and-white-tegu', 'Tegu'),
  ('eastern-hognose-snake', 'HognoseSnake'),
  ('gold-dust-day-gecko', 'GoldGecko'),
  ('shingleback', 'Shingleback'),
  ('smooth-snake', 'SmoothSnake'),
  ('red-cornsnake', 'Cornsnake'),
  ('greater-short-horned-lizard', 'Lizard'),
  ('common-sagebrush-lizard', 'SagebrushLizard'),
  ('southern-rock-agama', 'RockAgama'),
  ('eastern-collared-lizard', 'CollaredLizard'),
  ('aesculapian-snake', 'AesculapianSnake'),
  ('western-skink', 'Skink'),
  ('common-dwarf-gecko', 'Gecko'),
  ('crevice-swift', 'CreviceSwift'),
  ('ocellated-lizard', 'OcellatedLizard'),
  ('eastern-bearded-dragon', 'BeardedDragon'),
  ('dark-flecked-garden-sunskink', 'GardenSunskink'),
  ('desert-iguana', 'DesertIguana'),
  ('flap-necked-chameleon', 'Chameleon'),
  ('eastern-slowworm', 'Slowworm'),
  ('tenerife-lizard', 'Lizard'),
  ('catalonian-wall-lizard', 'WallLizard'),
  ('clark-s-spiny-lizard', 'SpinyLizard'),
  ('border-anole', 'BorderAnole'),
  ('western-banded-gecko', 'BandedGecko'),
  ('common-four-clawed-gecko', 'FourClawedGecko'),
  ('oriental-rat-snake', 'RatSnake'),
  ('common-tree-snake', 'TreeSnake'),
  ('african-striped-skink', 'StripedSkink'),
  ('longtail-mabuya', 'LongtailMabuya'),
  ('brown-watersnake', 'Watersnake'),
  ('black-necked-garter-snake', 'BlackNeckedSnake'),
  ('clouded-anole', 'CloudedAnole'),
  ('chequered-keelback', 'Keelback'),
  ('common-sharp-tailed-snake', 'SharpTailedSnake'),
  ('blotched-bluetongue', 'Bluetongue'),
  ('southern-sagebrush-lizard', 'SagebrushLizard'),
  ('red-banded-snake', 'RedBandedSnake'),
  ('rainbow-skink', 'RainbowSkink'),
  ('gila-monster', 'GilaMonster'),
  ('wagler-s-pit-viper', 'PitViper'),
  ('helmeted-iguana', 'HelmetedIguana'),
  ('santa-cruz-lava-lizard', 'LavaLizard'),
  ('snake-eyed-lizard', 'SnakeEyedLizard'),
  ('andalusian-wall-lizard', 'WallLizard'),
  ('emerald-swift', 'EmeraldSwift'),
  ('rock-dragon', 'RockDragon'),
  ('chinese-green-snake', 'GreenSnake'),
  ('sand-monitor', 'SandMonitor'),
  ('western-collared-spiny-lizard', 'CollaredLizard'),
  ('yellow-bellied-water-skink', 'WaterSkink'),
  ('ghost-anole', 'GhostAnole'),
  ('great-plains-skink', 'Skink'),
  ('western-earless-lizard', 'EarlessLizard'),
  ('yellow-spotted-monitor', 'Monitor'),
  ('speckled-rock-skink', 'SpeckledSkink'),
  ('cape-skink', 'Skink'),
  ('bridled-forest-gecko', 'BridledGecko'),
  ('mole-snake', 'MoleSnake'),
  ('scarletsnake', 'Scarletsnake'),
  ('cloudy-snail-eating-snake', 'CloudySnake'),
  ('garden-tree-boa', 'GardenBoa'),
  ('egyptian-rock-agama', 'RockAgama'),
  ('balkan-green-lizard', 'GreenLizard'),
  ('dalmatian-wall-lizard', 'WallLizard'),
  ('cape-house-snake', 'HouseSnake'),
  ('weasel-shadeskink', 'WeaselShadeskink'),
  ('madagascar-giant-day-gecko', 'GiantGecko'),
  ('steppe-ratsnake', 'SteppeRatsnake'),
  ('western-milksnake', 'Milksnake'),
  ('red-coffee-snake', 'CoffeeSnake'),
  ('kenyan-rock-agama', 'RockAgama'),
  ('eastern-small-eyed-snake', 'SmallEyedSnake'),
  ('plains-hognose-snake', 'HognoseSnake'),
  ('rainbow-agama', 'RainbowAgama'),
  ('pond-slider', 'PondSlider'),
  ('common-snapping-turtle', 'SnappingTurtle'),
  ('green-sea-turtle', 'GreenTurtle'),
  ('northern-map-turtle', 'MapTurtle'),
  ('river-cooter', 'RiverCooter'),
  ('florida-softshell-turtle', 'SoftshellTurtle'),
  ('blanding-s-turtle', 'Turtle'),
  ('diamondback-terrapin', 'Terrapin'),
  ('european-pond-turtle', 'PondTurtle'),
  ('hermann-s-tortoise', 'Tortoise'),
  ('greek-tortoise', 'Tortoise'),
  ('leopard-tortoise', 'LeopardTortoise'),
  ('hawksbill-sea-turtle', 'HawksbillTurtle'),
  ('loggerhead-sea-turtle', 'LoggerheadTurtle'),
  ('northwestern-pond-turtle', 'PondTurtle'),
  ('chinese-stripe-necked-turtle', 'Turtle'),
  ('olive-ridley-sea-turtle', 'OliveTurtle'),
  ('eastern-snake-necked-turtle', 'Turtle'),
  ('eastern-mud-turtle', 'MudTurtle'),
  ('african-spurred-tortoise', 'SpurredTortoise'),
  ('false-map-turtle', 'FalseTurtle'),
  ('mojave-desert-tortoise', 'DesertTortoise'),
  ('striped-mud-turtle', 'StripedTurtle'),
  ('mexican-mud-turtle', 'MudTurtle'),
  ('yellow-headed-sideneck', 'Sideneck'),
  ('eastern-saw-shelled-turtle', 'SawShelledTurtle'),
  ('western-caspian-turtle', 'Turtle'),
  ('black-bellied-slider', 'Slider'),
  ('mississippi-mud-turtle', 'MudTurtle'),
  ('indian-black-turtle', 'Turtle'),
  ('serrated-hinged-terrapin', 'SerratedTerrapin'),
  ('afghan-tortoise', 'Tortoise'),
  ('chinese-pond-turtle', 'PondTurtle'),
  ('black-river-turtle', 'RiverTurtle'),
  ('parrot-beaked-tortoise', 'Tortoise'),
  ('coastal-plain-cooter', 'Cooter'),
  ('alligator-snapping-turtle', 'AlligatorTurtle'),
  ('ornate-slider', 'OrnateSlider'),
  ('yellow-headed-temple-turtle', 'TempleTurtle'),
  ('helmeted-turtle', 'HelmetedTurtle'),
  ('radiated-tortoise', 'RadiatedTortoise'),
  ('indian-star-tortoise', 'StarTortoise'),
  ('red-cheeked-mud-turtle', 'RedCheekedTurtle'),
  ('american-alligator', 'Alligator'),
  ('american-crocodile', 'Crocodile'),
  ('spectacled-caiman', 'SpectacledCaiman'),
  ('nile-crocodile', 'Crocodile'),
  ('broad-snouted-caiman', 'Caiman'),
  ('freshwater-crocodile', 'Crocodile'),
  ('siamese-crocodile', 'Crocodile'),
  ('cuvier-s-dwarf-caiman', 'Caiman'),
  ('dwarf-crocodile', 'Crocodile'),
  ('false-gharial', 'FalseGharial'),
  ('cuban-crocodile', 'Crocodile'),
  ('orinoco-crocodile', 'Crocodile'),
  ('philippine-crocodile', 'Crocodile'),
  ('northern-new-guinea-crocodile', 'Crocodile'),
  ('tuatara', 'Tuatara')
on conflict (key) do update set word = excluded.word;

-- Existing users: make sure everyone has a profile, then an identity.
insert into public.profiles (id, email)
select u.id, coalesce(u.email, '')
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

do $$
declare r record;
begin
  for r in select id from public.profiles where username is null loop
    perform public.assign_identity(r.id);
  end loop;
end;
$$;
