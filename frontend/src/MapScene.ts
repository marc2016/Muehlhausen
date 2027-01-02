import {
  BlendModes,
  type GameObjects,
  type Input,
  Scale,
  Scene,
  Scenes,
  type Textures,
} from 'phaser'

import { session } from './account/account'
import { closeAccount, wantsAdmin } from './account/panel'
import { areaPart, closeArea } from './admin/area'
import { LookAround, lookPart, RISE } from './admin/look'
import { Coordinates } from './admin/coordinates'
import { createAdminMenu } from './admin/menu'
import { timePart } from './admin/time'
import { giftPart } from './admin/gift'
import { weatherPart } from './admin/weather'
import { closeBuilder } from './avatar/builder'
import { own } from './avatar/own'
import {
  direction,
  held,
  moves,
  type Keys,
  tankKeys,
  walkKeys,
} from './controls'
import { meter } from './debug/meter'
import { createDebug, type Debug } from './debug/panel'
import { goOnTrial, trialPart } from './debug/trial'
import { type Camp, POSES } from './camp/camp'
import { isBeer, span, unfit } from './brew/beer'
import { Brewing } from './brew/brewing'
import { Gathering } from './brew/gather'
import type { Cellar } from './brew/taproom'
import { Camping } from './camp/camping'
import { type Camper, CampView } from './camp/view'
import { caption } from './gear/album'
import { fromNumbers, Gaps, toNumbers } from './flowers/flowers'
import {
  AHEAD,
  castAt,
  Gear,
  type GearSeen,
  NAMES,
  type Standing,
} from './gear/gear'
import { heldOf, numberOf } from './gear/held'
import {
  frameOf,
  fountainAt,
  fuseAt,
  GearEffects,
  Fuses,
  type Holder,
  type Paint,
  sparklerLight,
  torchLight,
} from './gear/effects'
import { carrying, FEET, icon, tipOf } from './gear/look'
import { copy, SHOWN } from './gear/panel'
import { isHungry } from './play/hunger'
import { FEED, isFood, SNACKS } from './play/pantry'
import { runApp } from './phone/apps'
import { news } from './phone/news'
import { addHandy } from './phone/quick'
import { type Ball, Football, ME } from './football/football'
import { ballItems } from './football/look'
import { Shoals } from './map/fish'
import type { Dive } from './DiveScene'
import { Hideout } from './dive/hideout'
import type { Trial, TrackScene } from './TrackScene'
import { trackPart } from './track/admin'
import { Hatch } from './track/hatch'
import type { Home, House, HouseScene, Visit } from './HouseScene'
import { createJobButton } from './jobs/button'
import { farming } from './jobs/farming'
import { ambulances } from './jobs/rescue'
import { busDuty } from './jobs/buses'
import { towing } from './jobs/towing'
import { winterService } from './jobs/winter'
import { fireBrigade } from './jobs/fire'
import { Jobs } from './jobs/jobs'
import type { Village } from './jobs/places'
import { cleaning, sweeping } from './jobs/cleaning'
import { parcels } from './jobs/parcels'
import { police } from './jobs/police'
import { repairs } from './jobs/repairs'
import { Troubles } from './jobs/troubles'
import {
  wintry,
  type Canvas,
  type Look,
  SEASONS,
  shorter,
  TALL,
} from './map/art'
import { freeSeat, type Seat as BenchSeat, seatAt, standUp } from './map/bench'
import { type Moment, VillageClock } from './map/calendar'
import { Deer } from './map/animals'
import { bubble } from './map/creatures'
import { Clouds, cloudiness } from './map/clouds'
import { Darkness, type Lamp } from './map/darkness'
import { type Brush, Fireworks } from './map/fireworks'
import { type Action, createHud, type Hud } from './map/hud'
import { Clearing } from './map/clearing'
import { Horses } from './map/horses'
import { Barrows, RAKED } from './vehicles/barrows'
import { Cargo } from './vehicles/cargo'
import { FOR_LOADERS } from './vehicles/wares'
import { type Deed as Loading, Freighter } from './vehicles/freight'
import { Life, SAID } from './map/life'
import { minuteOf } from './map/lights'
import { FireGate } from './map/firehouse'
import { Gates } from './map/gates'
import { Gullies } from './map/gullies'
import {
  type Building,
  GameMap,
  isStation,
  type Item,
  M,
  type World,
} from './map/map'
import { sheetOf, type Shows, type Sign } from './map/minimap'
import { landing } from './map/village'
import { type Layer, spanOf, type Piece, WIDE } from './map/paint'
import {
  type Cast,
  clearness,
  DULL,
  falling,
  shine,
  sunCast,
  OVERCAST,
  SUNNY,
} from './map/cast'
import { shadeOf, upright } from './map/shade'
import { sunAt } from './map/sun'
import { Painter } from './map/painter'
import { fall, fits, height, jump, jumping, type Walker } from './map/player'
import { IceWalk } from './map/icewalk'
import { FELLABLE } from './marks/kinds'
import { Marks, stageAt, type Stage } from './marks/marks'
import { choosing } from './camp/panel'
import { choosePlant } from './marks/panel'
import { chooseToy } from './toys/panel'
import { firstOf, reachOf, type ToyKind, Toys } from './toys/toys'
import { ToysView } from './toys/view'
import { paintPuffs, snowItems } from './snowballs/look'
import { Snowballs, type Target } from './snowballs/snowballs'
import { HAND, PAPERS } from './lanterns/lanterns'
import { LanternsView } from './lanterns/view'
import { soft } from './marks/soft'
import { Tools } from './marks/tools'
import { pile } from './marks/look'
import { Resident, Residents } from './map/residents'
import { Reveller, Revellers } from './map/revellers'
import { feastAt, type Occasion, shortDate } from './feasts/feasts'
import { Guest as FeastGuest, Party } from './feasts/party'
import { announce, feastTasks, visit } from './feasts/telling'
import { type Heap, lying, ROLLED, type Stroke, strokesOf } from './map/slabs'
import { SlabsView } from './map/slabsview'
import { Treasures } from './marks/treasures'
import { heapItem, MarksView } from './marks/view'
import { Creature } from './map/creatures'
import { cable, HOLDS } from './map/power'
import { CHILDREN } from './map/children'
import {
  childrenAt,
  groundsOf,
  Playground,
  PLAYS,
  type PlaySeat,
} from './map/playing'
import { Passer, PEOPLE } from './map/passers'
import { recall, remember } from './storage'
import { Crafts, type Worker } from './crafts/crews'
import { dayOf, free as holiday } from './map/routine'
import { Garbage } from './map/garbage'
import { Courier, Post } from './map/post'
import { Pastime } from './map/pastime'
import { bookAt, resting, snoring } from './map/pastimeArt'
import { pose } from './map/poses'
import { ROUND } from './map/posters'
import { showFeast, showPoster } from './map/posterview'
import { depthAt, SLOW, sunkOf, swimmer } from './map/swim'
import {
  drawStrike,
  Puddles,
  Rain,
  shower,
  Splashes,
  steady,
  TILE,
} from './map/rain'
import { reduce } from './map/reduce'
import { Santa } from './map/santa'
import type { Steps } from './map/scout'
import { Service, SWEEPING, TOWN_SWEEPING, townRound } from './map/service'
import { type Brush as Pen, Snow } from './map/snow'
import { Stamina } from './map/stamina'
import { Ground, groundAt, Prints } from './map/prints'
import { PrintsView } from './map/printsview'
import { Fallen, StreetSnow } from './map/streetsnow'
import { type Shared, TextureStore } from './map/textures'
import { Platforms } from './map/platforms'
import { StationLife } from './map/stationLife'
import { type Departure, type Seat, Trains } from './map/trains'
import { tunnelled } from './map/tunnel'
import { TunnelView } from './map/tunnelview'
import { Highway } from './vehicles/highway'
import { isBelow, LIFTED, type Underpass } from './map/underpass'
import { Undergrowth } from './map/undergrowth'
import { Glide } from './map/glide'
import {
  clouded,
  drift,
  flashOf,
  type Strike,
  strikeAt,
  thunderAfter,
  type Weather,
  weatherAt,
} from './map/weather'
import { standingAt } from './map/weekly'
import { PX, type Zoom, zooms } from './map/zoom'
import { fetchedMap, fetchMap } from './map/files'
import { pixelRatio } from './screen'
import { FACING } from './notes/note'
import { createNotes } from './notes/panel'
import type { Shot } from './notes/picture'
import { type ChatView, createChat } from './chat/panel'
import { Connection } from './online/connection'
import { type NameAt, Names } from './online/names'
import { createFriends, type FriendsPanel } from './friends/panel'
import { type Guest, Others } from './online/others'
import { pedalled, steer } from './pad/steer'
import { Guide } from './vehicles/guide'
import { drivingAid } from './vehicles/handling'
import { Play } from './play/play'
import { rocketsOf, useRocket } from './play/rockets'
import { Ears, footOf, type Runner } from './sound/ears'
import { atKita, KitaGarden } from './school/kita'
import { atSchool, SchoolYard } from './school/yard'
import { news as schoolNews, nowAt, shut } from './school/times'
import { sound } from './sound/sound'
import { Fields } from './farm/fields'
import { Harvest } from './farm/harvest'
import { Plots } from './farm/plots'
import { Patch } from './farm/patch'
import { Farmhand } from './farm/farmhand'
import { Yard } from './farm/yard'
import { showPoem } from './poems/panel'
import { Poems } from './poems/poems'
import { drawFill, drawGrain, drawStreams } from './farm/stream'
import { grain } from './map/wildlife'
import { FieldsView } from './farm/view'
import { FONT } from './TitleScene'
import { Calls } from './calls/calls'
import { outside } from './calls/route'
import { CREWS, HelpCall } from './calls/help'
import { createCallPanel } from './calls/panel'
import { PizzaCall } from './calls/pizza'
import { SweeperCall } from './calls/sweeper'
import { askTaxi, busMap } from './rides/choose'
import { type Country, country } from './rides/coach'
import { Rides } from './rides/rides'
import { outlook } from './forecast/forecast'
import { createForecastPanel } from './forecast/panel'
import { showBoard } from './timetable/board'
import { createTimetable } from './timetable/panel'
import { createTodoPanel, type TodoPanel } from './todo/panel'
import { Tidy } from './tidy/tidy'
import { bottleTasks, Chores, partyTasks } from './todo/chores'
import { Todo } from './todo/todo'
import type { Drive } from './vehicles/drive'
import { controlsOf, COUPLING, verbFor } from './vehicles/buttons'
import { Fleet, heavy, isWalked } from './vehicles/fleet'
import { ChristmasEve } from './christmas/eve'
import { presentSpots, sleighPlace } from './christmas/places'
import type { Vehicle } from './vehicles/parked'
import { slopeAt } from './vehicles/sled'
import { SnowCaps } from './vehicles/snowcaps'
import { type Pocket, POCKETS, unpacked } from './vehicles/pocket'
import { groupOf } from './vehicles/groups'
import { isSweeper } from './vehicles/sweeper'
import { type Kind, KINDS } from './vehicles/kinds'
import { Wakes } from './vehicles/wake'
import type { MotorhomeKind } from './vehicles/motorhomes'
import { Buses } from './vehicles/buses'
import { Loans, type Regular } from './vehicles/loans'
import { along, Navigation, type Traveller } from './navigation/navigation'
import {
  type MapLayer,
  layers,
  type Ride,
  rideKind,
  setLayer,
} from './navigation/filter'
import { ErrandWay } from './navigation/errand'
import { type Place, placesOf } from './navigation/places'
import { marks } from './navigation/trail'
import { distance } from './vehicles/drive'
import { type Being, HALT, HEARD, Traffic } from './vehicles/traffic'
import { tyresOf } from './vehicles/tyres'

/** From the feet of somebody to where their name begins, in units. */
const overhead = (man: Guest, look: Look) =>
  man.pose === POSES.sleep
    ? 48
    : TALL -
      shorter(look) +
      height(man) +
      // An open umbrella is above the head.
      (man.gear?.on && heldOf(man.gear.held) === 'umbrella' ? 11 : 0)

/** So far from somebody the player appears who teleports to them, in units. */
const BESIDE = 14
/** Whoever is so close to a place is there, in units. */
const NEXT_TO = 40 * M
/** Things are put into the scene this many units before they come into view. */
const MARGIN = 32
/** From so far the plan at a bus stop can be read. */
const READS = 2.5 * M
/** A lamp that is this far out of view shows nothing of its poster. */
const SEEN = MARGIN + 48
/** So far around the view the pictures of large buildings are made ready, in units. */
const HALLS_AHEAD = 480
/** So far the player reaches to pick a flower. */
const REACH = 16
/** So close together two players drink to each other. */
const CHEERS = 40
/** What the help adds in every motorhome. */
const LIVED_IN = '. F: nach hinten ins Wohnmobil gehen. H: hupen'
/** What the help says in a building where nobody lives. */
const INSIDE = {
  fire: 'In der Feuerwache: unten das Löschfahrzeug und die Spinde, oben der Schulungsraum. An der Stange geht es schnell wieder hinunter.',
  parish:
    'Im Philipp-Nicolai-Haus: unten der Saal, oben die Jugendräume. Treppen: einfach hineinlaufen.',
  club: 'Im Sportheim: unten der Vereinsraum mit den Pokalen, oben Jugendraum und Büro. Bratwurst und Getränke gibt es draußen am Kiosk.',
  changing:
    'In den Umkleidekabinen: links und rechts die Kabinen für Heim und Gast, ganz rechts die Duschen.',
  barn: 'In der Scheune: Die Leiter in der Rückwand führt auf den Heuboden, einfach hineinlaufen.',
}
/** What there is in the shops of Unna, by their number. */
const TOWN_SHOPS: Partial<Record<number, string>> = {
  4: 'Im Eiscafé: An der Theke gibt es Eis, Kaffee und Kuchen. Was du bestellst, hast du gleich in der Hand.',
  5: 'In der Buchhandlung: Such dir ein Buch aus. Lesen kannst du es jederzeit in der Tasche.',
  6: 'Im Blumenladen: Aus einem Bund bindest du in der Tasche einen Strauß. Welche Blumen es gibt, hängt vom Monat ab.',
  7: 'Im Restaurant: An der Theke bestellst du, was auf der Karte steht. Frühstück gibt es bis 12 Uhr.',
  8: 'Im Supermarkt: Nimm dir aus den Regalen, was du brauchst. An den Theken hast du Heißes, Sushi und Saft gleich in der Hand.',
}
/** From so many units away the saw of somebody else is heard. */
const FAR_SAW = 400
/** What somebody in a group on New Year's Day has in hand. */
const SPARKLER: GearSeen = { held: numberOf('sparkler'), on: true }
/** What the button for the device says when empty hands reach into the snow. */
const FORM_ONE = 'Schnee'
/** How the button for a jump on foot looks; the space bar does the same. */
const JUMP = { label: 'Springen', button: 'B', elsewhere: true } as const
const WHEEL_KEYS = 'W und S vor und zurück, A und D lenken'

/** On foot this button works while it is held, as the pedals do. */
const RUN: Action = {
  label: 'Sprinten',
  button: 'R2',
  elsewhere: true,
  run: () => {},
}
/** Milliseconds of each picture for drawing what a wide view still lacks. */
const BUDGET = 11
/** So far around the view wheels and feet leave their traces, in units. */
const AROUND = 100
/** Two fingers have to move this much apart or together for the next step. */
const PINCH = 1.4

interface Shown {
  canvas: Canvas
  image: GameObjects.Image
  coarse: number
}
/** A piece of the ground or of what stands on it. */
interface Laid extends Shown {
  piece: Piece
}

/** How far up the pieces lie; those of another step of the zoom are below until they go. */
const LEVELS: Record<Layer, [now: number, before: number]> = {
  ground: [-1, -2],
  // Above everything that lies on the ground, and below all who move.
  // On the snow of the streets and on puddles, and all in one plane, or it would be darker
  // where two meet.
  shade: [-0.37, -0.37],
  standing: [-0.3, -0.35],
}
/** The shadows of people lie here. */
const SHADED = -0.36
/** When days are short, shadows still stay for so many milliseconds as they are. */
const SUN_REST = 4000
/** What flies is higher than this, and nothing on the ground hides it. */
const AIR = 1e5
/** From this step of the zoom on, whoever is at most so many units long is only a dot, */
const TINY = 8
/** and is left out: sparrows, hens and hedgehogs, but nobody who walks on two legs. */
const SPECK = 24
/** For so many seconds sprinting is easier after a bite; a cooked dish does more. */
const SNACK = 30
/** After so many milliseconds the village appears even if it is not drawn yet. */
const PATIENCE = 2000
/** Milliseconds of each picture after that for what was left for later, more where they take long. */
const SETTLING = 4
/** For so many milliseconds no more lights go on or off in the windows. */
const LIGHTS_REST = 5000

/** Seconds as minutes and seconds. */
const minutes = (seconds: number) => {
  const whole = Math.ceil(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

const SIREN = '. L: Blaulicht. H: Martinshorn'
const NEIGH = '. H: wiehern'

/** The village: the player walks through the map by keyboard or touch. */
export class MapScene extends Scene {
  private map!: GameMap
  private man!: Walker
  private life!: Life
  private horses!: Horses
  private freight!: Freighter
  private barrows!: Barrows
  private cargo!: Cargo
  private undergrowth!: Undergrowth
  /** Where the player has picked flowers. */
  private readonly gaps = new Gaps()
  private store!: TextureStore
  private fleet!: Fleet
  private trains!: Trains
  private platforms!: Platforms
  private stationLife!: StationLife
  private highway!: Highway
  /** Who drives above the player and is seen through. */
  private faded: object[] = []
  /** The player's place in a train, and where that was in the last frame. */
  private trip: (Seat & { x: number; y: number; next: string }) | null = null
  /** The station on whose platform the player is. */
  private platform: string | null = null
  private gates!: Gates
  private fireGate!: FireGate
  private traffic!: Traffic
  private tunnel!: TunnelView
  private buses!: Buses
  private post!: Post
  private crafts!: Crafts
  private garbage!: Garbage
  /** The day on which a chimney sweep has brought luck. */
  private luckyDay = recall('luck')
  private loans!: Loans
  private calls!: Calls
  private sweeperCall!: SweeperCall
  private pizzaCall?: PizzaCall
  private helpCalls: HelpCall[] = []
  /** The player is driven around in a taxi or a bus. */
  private chauffeurs!: Rides
  /** Closes the question where to go. */
  private closeRide?: () => void
  /** Seconds that the player has been outside. */
  private outside = 0
  private removeCalls?: () => void
  private removeForecast?: () => void
  private removeTimetable?: () => void
  /** What players clear themselves. */
  private clearing!: Clearing
  /** Those who clean the streets all year. */
  private sweepers!: Service
  /** The narrow sweeper of the old town. */
  private townSweeper!: Service
  private gullies!: Gullies
  private tidy!: Tidy
  private navigation!: Navigation
  private errandWay!: ErrandWay
  /** What leads the player now: to a place of their choice, or else to their errand. */
  private leading: Navigation | null = null
  private jobs!: Jobs
  private troubles!: Troubles
  private jobButton?: ReturnType<typeof createJobButton>
  private readonly jobShown = new Map<object, Shown>()
  private trail!: GameObjects.Graphics
  /** What the player wants to see on the maps. */
  private layers: Set<MapLayer> = layers()
  /** The points of interest, and whether the Christmas tree is one of them. */
  private places: { advent: boolean; list: Place[] } | null = null
  /** Who clears the streets, and the snow on them; only while snow lies. */
  private service?: Service
  private streets?: StreetSnow
  /** What wheels and feet leave in the snow; only while it lies. */
  private prints?: Prints
  private printsView?: PrintsView
  /** What is cleared of snow on foot, and who does it in front of their houses. */
  private slabsView?: SlabsView
  private residents!: Residents
  /** Those who light rockets on New Year's Eve and New Year's Day. */
  private revellers!: Revellers
  /** The feast of which posters hang now, and what goes on there. */
  private occasion: Occasion | null = null
  private party!: Party
  private strokes: Stroke[] = []
  private heaps: Heap[] = []
  private readonly piles = new Map<object, Shown>()
  private fallen!: Fallen
  /** The snow on the vehicles. */
  private caps!: SnowCaps<Vehicle>
  private ears!: Ears
  private hud?: Hud
  private play!: Play
  private online?: Connection
  private chat?: ChatView
  /** How many are online, or null without a connection. */
  private players: number | null = null
  private readonly others = new Others()
  /** Where the others are in this frame. */
  private walkers = new Map<number, Guest>()
  /** Those of them who sit in a vehicle. */
  private seated = new Set<number>()
  private readonly guests = new Map<number, Shown>()
  private names?: Names
  private friends?: FriendsPanel
  /** How far above their vehicle the names of those in one are, in units. */
  private readonly risen = new Map<NameAt['id'], number>()
  private removeNotes?: () => void
  private removeMenu?: () => void
  private debug?: Debug
  private coordinates?: Coordinates
  /** An admin looks around, away from the character. */
  private look?: LookAround
  /** What is still to be made once the village is seen. */
  private later?: Steps<void>
  /** Ends a measurement of the game. */
  private stopTrial = () => {}
  private painter!: Painter
  /** The pieces of the ground and, in a wide view, of what stands on it. */
  private readonly laid = new Map<string, Laid>()
  /** The step for which all pieces in view were there once, and whether they are now. */
  private wide = { coarse: 0, whole: false }
  /** Is every house and tree in view shown by itself? */
  private placedAll = false
  /** The village is dark since then, until its ground is drawn. */
  private hidden?: number
  /** How the view moves, in units per second. */
  private drift = { x: 0, y: 0, vx: 0, vy: 0 }
  private readonly things = new Map<object, Shown>()
  /** The parts of viaducts in view, each with a test whether a place is below it. */
  private readonly decks = new Map<object, NonNullable<Item['below']>>()
  /** Animals, passers-by and what they say. */
  private readonly living = new Map<object, Shown>()
  /** Pictures of figures with a device in hand, by the one without. */
  private readonly holding = new WeakMap<Canvas, Map<string, Canvas>>()
  private figure!: Shown
  /** The shadows of people and animals, and what stands for that of each. */
  private readonly shaded = new Map<object, Shown>()
  private readonly shadowOf = new WeakMap<object, object>()
  private camping!: Camping
  /** What the player does on a bench. */
  private readonly pastime = new Pastime()
  /** Since when somebody does it on a seat, in milliseconds. */
  private readonly rests = new WeakMap<
    BenchSeat,
    { pose: number; since: number }
  >()
  /** The letters that rise from those who sleep on a bench. */
  private readonly snores = new Map<object, Shown>()
  private brewing!: Brewing
  private gathering!: Gathering
  private schoolYard?: SchoolYard
  /** When the player last stood before the locked door of the school. */
  private locked = -Infinity
  private kita?: KitaGarden
  /** The player in the brewery or the pub; meanwhile their place on the map is at its door. */
  private inside: Walker | null = null
  /** The building with the brewery. */
  private barn?: Building
  /** Is the player in the back of the motorhome that they drive? */
  private lived = false
  private readonly campView = new CampView()
  private readonly campShown = new Map<object, Shown>()
  /** The camps in the village by the number of their player; this one's has none. */
  private camps = new Map<string, Camp>()
  /** What the map was last told about them. */
  private campsKnown = ''
  /** When the fires crackle and the guitars sound again, in seconds. */
  private heard = { fire: 0, guitar: 0 }
  /** What the players have changed in the village. */
  private marks!: Marks
  private tools!: Tools
  private treasures!: Treasures
  private readonly marksView = new MarksView()
  private readonly marked = new Map<object, Shown>()
  /** The trees that can be felled, by their place in units. */
  private fellable = new Map<string, World['things'][number]>()
  private closePlants?: () => void
  private closePoster?: () => void
  private closeBoard?: () => void
  /** The ducks and paper boats in the streams, and which ones the player takes. */
  private toys!: Toys
  private toysView!: ToysView
  private readonly afloat = new Map<object, Shown>()
  private readonly toy = {
    duck: firstOf('duck'),
    boat: firstOf('boat'),
    lantern: 0,
  }
  private lanterns!: LanternsView
  /** The lanterns in the sky. */
  private readonly skyward = new Map<object, Shown>()
  private closeToys?: () => void
  private football!: Football
  private snowballs!: Snowballs
  private readonly thrown = new Map<object, Shown>()
  /** Does snow lie within the player's reach, and when to look again? */
  private snowNear = { is: false, next: 0 }
  private readonly rolling = new Map<object, Shown>()
  /** What there is to do now, and the list that shows it. */
  private todo!: Todo
  private todoPanel?: TodoPanel
  private removeQuick: (() => void)[] = []
  private felled = 0
  /** What was last looked at, and when to look again. */
  private trees = { version: -1, next: 0 }
  private gear!: Gear
  private shoals!: Shoals
  private readonly gearEffects = new GearEffects()
  private readonly fuses = new Fuses()
  /** Pictures of kites and floats, and what is painted under and above the night. */
  private readonly aloft = new Map<object, Shown>()
  private lines!: GameObjects.Graphics
  private playground!: Playground
  private readonly playShown = new Map<object, Shown>()
  /** The playgrounds of the village, each with its seats, and the one that is nearest. */
  private grounds: PlaySeat[][] = []
  private ground?: PlaySeat[]
  /** The children on the nearest playground, by the seat, and how they are shown. */
  private playmates: Map<PlaySeat, number> | null = null
  private readonly mates = new Map<PlaySeat, Shown>()
  private cables: {
    g: GameObjects.Graphics
    x: number
    y: number
    w: number
    h: number
  }[] = []
  /** The reins of the horses that somebody leads. */
  private reins!: GameObjects.Graphics
  /** The leashes of the dogs that villagers take for a walk. */
  private leashes!: GameObjects.Graphics
  private sparks!: GameObjects.Graphics
  /** The round view through the binoculars. */
  private lens?: HTMLElement
  private sizzled = 0
  private sprayed = 0
  /** Is the key held that uses the device, and when does the saw sound again? */
  private gripping = false
  private sawed = 0
  /** Is a picture being taken? */
  private shooting = false
  private stamina = new Stamina()
  private bar!: GameObjects.Graphics
  private overview?: Shown
  private keys!: Keys
  /** The part of the map in view, in units. */
  private view = { x: 0, y: 0, w: 0, h: 0 }
  /** Where the things were last put into the scene, and when to do it again. */
  private placed = { x: Infinity, y: 0, right: 0, bottom: 0, next: 0 }
  private readonly clock = new VillageClock(location.search)
  private moment!: Moment
  /** When to look at the clock again. */
  private nextLook = 0
  /** The time by which the lights in the windows go on and off, if it is dark. */
  private lightsAt?: number
  private nextLights = 0
  private nextMaps = 0
  private readonly fireworks = new Fireworks(Math.random, (what, x) =>
    sound.effect(what, 0.6, ((x - this.view.x) / this.view.w) * 1.4 - 0.7),
  )
  private readonly santa = new Santa(Math.random, (what, x) =>
    sound.effect(
      what,
      what === 'jingle' ? 0.4 : 0.6,
      ((x - this.view.x) / this.view.w) * 1.4 - 0.7,
    ),
  )
  /** The lost presents, and the flight with his sleigh. */
  private eve!: ChristmasEve
  private readonly presents = new Map<object, Shown>()
  private readonly flying = new Map<object, Shown>()
  private readonly said = new Map<string, Canvas>()
  private readonly snow = new Snow()
  private readonly rain = new Rain()
  private readonly splashes = new Splashes()
  private puddles!: Puddles
  private readonly filled = new Map<object, Shown>()
  /** Potholes, and litter, weeds and full bins. */
  private readonly holes = new Map<object, Shown>()
  private readonly untidy = new Map<object, Shown>()
  /** The puddles over blocked gullies. */
  private readonly blocked = new Map<object, Shown>()
  /** What the player sees; it follows what the weather is meant to be. */
  private weather!: Weather
  private meant!: Weather
  /** The last stroke of lightning, and whether its thunder was heard. */
  private strike: (Strike & { heard: boolean }) | null = null
  /** How the player trod last, to spray water from puddles. */
  private tread = { foot: 0, up: false }
  private wetGround!: GameObjects.Graphics
  /** Where the player was on land last. */
  private ashore: { x: number; y: number } | null = null
  /** The foam behind boats. */
  private readonly wakes = new Wakes()
  private foam!: GameObjects.Graphics
  /** What lies on the tunnels to the platforms. */
  private lids: { tunnel: Underpass; image: GameObjects.Image }[] = []
  private flakes!: GameObjects.Graphics
  /** The far and the near drops of the rain, each one picture that repeats. */
  private clouds!: Clouds
  private showers: GameObjects.TileSprite[] = []
  /** The strength and wind for which they were painted last. */
  private showered = ''
  private dark!: Darkness
  private glow!: GameObjects.Graphics
  private current!: GameObjects.Graphics
  private fields!: Fields
  private fieldsView!: FieldsView
  private plots!: Plots
  private harvest!: Harvest
  private yard!: Yard
  private farmhand!: Farmhand
  private poems!: Poems
  private hideout!: Hideout
  private readonly hideoutShown = new Map<object, Shown>()
  /** The secret way to the test ground. */
  private readonly hatch = new Hatch()
  private readonly hatchShown = new Map<object, Shown>()
  private patch!: Patch
  private readonly patchShown = new Map<object, Shown>()
  /** What flows from a harvester into a trailer. */
  private flow!: GameObjects.Graphics
  /** Grain for the hens on the ground. */
  private seeds!: GameObjects.Graphics
  private steps: Zoom[] = [{ coarse: 1, size: 1 }]
  /** Which of the steps is shown; 0 is the nearest. */
  private step = 0
  private readonly glide = new Glide()
  private pinch = 0
  /** Sat down while walking: that key or finger has to be let go first. */
  private settling = false
  private wheel = { sum: 0, at: 0 }
  private until = 0

  constructor() {
    super('map')
  }

  create() {
    this.children.removeAll(true)
    // Usually it was fetched while the title was shown.
    const files = fetchedMap()
    if (!files) {
      this.message('Karte wird geladen ...')
      fetchMap().then(
        () => this.scene.restart(),
        () => this.offerAgain(),
      )
      return
    }
    this.lids = []
    this.moment = this.clock.moment()
    this.meant = this.forecast()
    this.weather = { ...this.meant }
    const { world, still, ground: images } = files
    this.map = new GameMap(
      still,
      images,
      this.moment.season,
      this.moment.advent,
      this.moment.thaw,
    )
    this.lightsAt = this.gloom ? minuteOf(this.clock.now()) : undefined
    this.painter = new Painter(
      this.map,
      still,
      images,
      this.gloom > 0.5,
      this.lightsAt,
    )
    this.map.far = (i, coarse) => this.painter.building(i, coarse)
    const { start } = this.map.world
    this.man = { x: start.x * M, y: start.y * M, side: 0, step: 0 }
    this.drawFirst()
    this.shoals = new Shoals(this.map)
    this.gear = new Gear({
      say: (text, what) => this.play.say(text, what),
      sound: (effect, volume) => sound.effect(effect, volume),
      water: (x, y) => this.map.openWater(x, y),
      find: () =>
        Math.min(this.play.nearestFind(), this.treasures.nearest(this.man).far),
      buried: () => this.treasures.nearest(this.man).far < 14,
      work: (tool) => this.tools.work(tool),
      push: (tool, first) => this.tools.push(tool, first),
      saw: {
        label: () => this.tools.saw.label(),
        cut: (seconds) => this.tools.saw.cut(seconds),
        release: () => this.tools.saw.release(),
      },
      holding: () => this.gripping || held.use,
      lucky: () => this.lucky,
      bait: () => this.tools.bait(),
      lure: (at) => this.shoals.lure(at),
      release: (caught) => this.shoals.release(caught),
      bouquet: () => toNumbers(this.play.game.bouquet ?? []),
      eat: (food) => {
        if (isBeer(food) && own.look.child && food !== 'maltBeer')
          return this.play.say('Bier ist nur für Erwachsene.')
        const friend = isBeer(food) ? this.drinker : undefined
        if (!this.play.eat(food, friend)) return
        if (friend) sound.effect('clink')
        this.stamina.rest(SNACK)
      },
      hungry: () => !!this.life.hungry(this.man),
      feed: () => this.feed(),
      insect: (x, y, reach) => this.undergrowth.catch(x, y, reach),
      winter: () => wintry(this.moment.season),
      snowy: () => this.moment.season === 'winter',
      keep: (what) => this.play.caught(what),
      photograph: () => this.photograph(),
      halt: () => this.halt(this.man),
      rockets: () => rocketsOf(this.play.game),
      launch: () => {
        if (!useRocket(this.play.game)) return
        this.play.keep()
        this.launch(this.man, own.look)
      },
      ride: (what) => this.rideOff(what),
      toy: (kind) => this.toy[kind],
      float: (kind, man) => this.setAfloat(kind, man),
      rise: ({ x, y, side }) => {
        const [dx, dy] = tipOf('lantern', side, own.look.child)
        // A hair's breadth of chance, so that each lantern takes a way of its own.
        const stir = (v: number) =>
          Math.round((v + Math.random() * 2 - 1) * 10) / 10
        this.marks.add(
          'lantern',
          stir(x + dx),
          stir(y + dy + HAND),
          this.toy.lantern,
        )
        // The next one has another colour.
        this.toy.lantern = (this.toy.lantern + 1) % PAPERS.length
      },
      football: (man) => this.putBall(man),
      snow: () => this.snowHere,
      toss: () => this.snowballs.toss(this.man),
    })
    this.play = new Play(
      this.map,
      this.man,
      (device, chosen) => {
        this.gear.take(device)
        // Not when it is in hand from the last time.
        if (!chosen) return
        if (device === 'duck' || device === 'boat') this.pickToy(device)
      },
      () => this.openCamp(),
      () => Math.floor(this.clock.real() / 864e5),
      () => this.clock.now(),
    )
    this.marks = new Marks(
      session.account
        ? (kind, sort, x, y) => this.online?.mark(kind, sort, x, y)
        : undefined,
    )
    this.toys = new Toys(this.map, this.marks, {
      entered: ({ look }, seconds, others) =>
        this.play.say(
          `Dein ${look.kind === 'duck' ? 'Entchen' : 'Boot'} wartet am Start. ${others ? `Am Start: ${others + 1}. ` : 'Hol deine Freunde dazu! '}Los geht es in ${Math.max(1, Math.round(seconds))} Sekunden.`,
        ),
      started: ({ trips }) => {
        if (!trips.some(({ mine }) => mine)) return
        sound.effect('trill')
        this.play.say('Los! Das Ziel ist den Mühlbach hinunter.')
      },
      finished: ({ rank, race, took }) => {
        const many = race!.trips.length
        sound.effect(rank === 1 ? 'thanks' : 'find')
        this.play.say(
          many > 1
            ? `${rank === 1 ? 'Gewonnen! ' : ''}Platz ${rank} von ${many} nach ${Math.round(took)} Sekunden.`
            : `Im Ziel nach ${Math.round(took)} Sekunden!`,
        )
      },
    })
    this.toysView = new ToysView(this.toys)
    this.lanterns = new LanternsView(this.marks)
    this.treasures = new Treasures(this.map, () => this.play.game)
    this.tools = new Tools({
      map: this.map,
      man: this.man,
      marks: this.marks,
      treasures: this.treasures,
      game: () => this.play.game,
      keep: () => this.play.keep(),
      say: (text, picture) => this.play.tell(text, picture),
      sound: (effect, volume) => sound.effect(effect, volume),
      soft: (x, y) => this.campable(x, y),
      snowy: () => this.moment.season === 'winter',
      doors: () => this.play.doors,
      thank: (door, words) => this.residents.thank(door, words),
      worked: (trade) => this.play.worked(trade),
      heaps: () =>
        [...this.heaps, ...this.barrows.snow].filter(
          ({ x, y }) => Math.hypot(x - this.man.x, y - this.man.y) < ROLLED,
        ),
      choose: (plant) => {
        this.closePlants?.()
        this.closePlants = choosePlant(this.moment.season, plant)
      },
    })
    this.fellable = new Map(
      this.map.world.things
        .filter(([kind]) => FELLABLE.has(kind))
        .map((t) => [`${t[1] * M},${t[2] * M}`, t]),
    )
    const beside = () => this.inside ?? this.man,
      brewing = (this.brewing = new Brewing({
        get man() {
          return beside()
        },
        game: () => this.play.game,
        keep: () => this.play.keep(),
        say: (text, picture) => this.play.tell(text, picture),
        sound: (effect, volume) => sound.effect(effect, volume),
        holding: () => held.a,
      }))
    this.barn = this.map.world.buildings.find((b) => b.brewery)
    this.gathering = new Gathering({
      map: this.map,
      man: this.man,
      marks: this.marks,
      fields: { at: (x, y) => this.fields.at(x, y) },
      season: () => this.moment.season,
      game: () => this.play.game,
      keep: () => this.play.keep(),
      hold: (beer) => this.play.hold(beer),
      say: (text, picture) => this.play.tell(text, picture),
      sound: (effect, volume) => sound.effect(effect, volume),
    })
    this.camping = new Camping({
      map: this.map,
      man: this.man,
      game: () => this.play.game,
      keep: () => this.play.keep(),
      say: (text, picture) => this.play.tell(text, picture),
      sound: (effect, volume) => sound.effect(effect, volume),
      free: (x, y) => this.campable(x, y),
      others: () => this.campsOfOthers(),
      night: () => this.moment.night > 0.5,
      rest: (seconds) => this.stamina.rest(seconds),
      dine: (dish) => this.play.dine(dish),
      holding: () => held.a,
      beer: {
        brew: () => brewing.choose('camp'),
        hasCask: () => brewing.hasCask('camp'),
        casks: () => brewing.casks('camp'),
      },
    })
    this.campsKnown = ''
    this.store = new TextureStore(this.textures)
    // Whoever left the game on a seat still sits there, and the picture asks what kind it is.
    this.playground = new Playground(this.map.playing)
    this.figure = this.show(this.picture(own.look, this.man), 0, 0)
    this.showBridges()
    this.current = this.add.graphics().setDepth(-0.5)
    this.wetGround = this.add.graphics().setDepth(-0.4)
    this.foam = this.add.graphics().setDepth(-0.7)
    this.trail = this.add.graphics().setDepth(-0.3)
    this.puddles = new Puddles(this.map)
    this.overview = undefined
    // See `reveal`.
    this.map.surveying = true
    this.undergrowth = new Undergrowth(
      this,
      this.store,
      this.map,
      (x, y) => this.gaps.has(x, y) || this.fields.at(x, y).soil !== 'none',
    )
    this.fleet = new Fleet(this, this.store, this.map, world)
    this.guide = new Guide(
      [
        ...Object.values(world.streets).flat(),
        ...(world.tunnels ?? []).map(({ line }) => line),
      ],
      [...world.mainRoads, ...(world.threeLanes ?? [])],
      M,
    )
    this.fleet.cleared = (x, y) =>
      !!this.streets?.bareAt(x, y, this.coarse)?.(0, 0)
    this.fields = new Fields(this.map)
    this.fieldsView = new FieldsView(this, this.store, this.fields)
    this.plots = new Plots(this.fields, this.map, (plots) =>
      this.online?.till(plots),
    )
    this.harvest = new Harvest({
      fields: this.fields,
      fleet: this.fleet,
      send: (vehicle, what, by) =>
        this.online?.haul(vehicle, what, by) ?? false,
      earn: (tenths) => this.play.worked('harvest', tenths),
      say: (text) => this.play.say(text),
      sound: (effect, volume) => sound.effect(effect, volume),
      lead: (name, to) => {
        if (!this.navigation.goal) this.navigation.start(name, to)
      },
    })
    this.yard = new Yard(this.map, {
      game: () => this.play.game,
      keep: () => this.play.keep(),
      say: (text, picture) => this.play.tell(text, picture),
      sound: (effect, volume) => sound.effect(effect, volume),
      today: () => Math.floor(this.clock.real() / 864e5),
    })
    this.farmhand = new Farmhand(this.map, this.yard, {
      pay: () => this.play.worked('farmhand'),
      say: (text) => this.play.say(text),
      sound: (effect, volume) => sound.effect(effect, volume),
    })
    this.hideout = new Hideout(this.map)
    this.poems = new Poems(this.map, {
      read: () => this.play.game.poems ?? [],
      add: (n) => {
        ;(this.play.game.poems ??= []).push(n)
        this.play.keep()
      },
      pay: () => this.play.worked('poems'),
      say: (text) => this.play.say(text),
      show: showPoem,
    })
    this.patch = new Patch(this.map, {
      game: () => this.play.game,
      keep: () => this.play.keep(),
      say: (text, picture) => this.play.tell(text, picture),
      sound: (effect, volume) => sound.effect(effect, volume),
      today: () => Math.floor(this.clock.real() / 864e5),
    })
    // Above the machines, below the night.
    this.flow = this.add.graphics().setDepth(1.5e6)
    this.seeds = this.add.graphics().setDepth(-0.3)
    this.map.setNight(this.moment.night > 0.5, this.gloom > 0.5, this.lightsAt)
    this.life = new Life(
      this.map,
      this.fleet,
      Math.random,
      this.play.doors,
      true,
    )
    this.life.day = this.today()
    this.turnPosters()
    this.football = this.playFootball()
    this.snowballs = this.playSnowballs()
    this.snowNear.next = 0
    this.horses = new Horses(
      this.map,
      this.life,
      this.fleet,
      (places) => {
        this.play.game.horses = places
        this.play.keep()
      },
      (text) => this.play.say(text),
    )
    this.freight = new Freighter(
      this.fleet,
      () => this.play.game,
      (carrier) => this.play.openHold(carrier),
    )
    this.barrows = new Barrows({
      map: this.map,
      fleet: this.fleet,
      marks: this.marks,
      doors: this.play.doors,
      game: () => this.play.game,
      keep: () => this.play.keep(),
      say: (text) => this.play.say(text),
      sound: (effect, volume) => sound.effect(effect, volume),
      season: () => this.moment.season,
      // Not where a car stands right now: all players see the same heaps.
      soft: (x, y) => soft(this.map, x, y),
      shovel: (x, y) => this.tools.clear(x, y),
      worked: (trade) => this.play.worked(trade),
      thank: (door, words) => this.residents.thank(door, words),
      open: (carrier) => this.play.openHold(carrier),
    })
    this.cargo = new Cargo({
      map: this.map,
      fleet: this.fleet,
      marks: this.marks,
      say: (text) => this.play.say(text),
      sound: (effect, volume) => sound.effect(effect, volume),
      season: () => this.moment.season,
      net: this.life.net,
      extra: FOR_LOADERS,
      bales: this.fields.bales,
      harvest: this.harvest,
    })
    this.trains = new Trains(this.map)
    this.platforms = new Platforms(this.map, this.trains, this.life)
    this.stationLife = new StationLife(
      this.map,
      this.trains,
      () => this.moment.season,
    )
    this.highway = new Highway(this.map, (time) => {
      const hour = this.clock.at(time * 1000).getUTCHours()
      return hour < 5 || hour > 22 ? 0.35 : hour < 6 || hour > 20 ? 0.65 : 1
    })
    this.gates = new Gates(this.map)
    this.fleet.gates = this.gates
    this.fireGate = new FireGate(this.map)
    this.traffic = new Traffic(
      this.map,
      this.fleet,
      this.life.net,
      (...who) => {
        this.life.alight(...who)
        sound.effect('carDoor', 0.8)
      },
      Math.random,
      {
        find: (...where) => this.life.help(...where),
        board: (helper) => {
          this.life.board(helper as Passer)
          sound.effect('carDoor', 0.5)
        },
      },
    )
    this.buses = new Buses(this.map, this.fleet, this.traffic, this.life)
    this.buses.onOpen = () => sound.effect('carDoor', 0.6)
    this.loans = new Loans(
      this.fleet,
      this.life.net,
      (...who) => this.life.alight(...who),
      Math.random,
      {
        fetch: (...where) => this.life.fetch(...where),
        drive: (helper, v, look) => {
          if (!this.traffic.takeOver(v, look)) return false
          this.life.board(helper as Passer)
          sound.effect('carDoor', 0.5)
          return true
        },
      },
    )
    this.clearing = new Clearing(this.clock.real() / 1000)
    this.places = null
    this.navigation = new Navigation(
      this.map,
      this.traffic.roads,
      this.life.net,
      (text, there) => {
        this.play.say(text)
        if (there) sound.effect('find')
      },
    )
    this.leading = null
    this.errandWay = new ErrandWay(
      new Navigation(
        this.map,
        this.traffic.roads,
        this.life.net,
        // The door itself says that the player has arrived.
        (text, there) => !there && this.play.say(text),
      ),
    )
    this.employ()
    this.offerCalls()
    this.post = new Post(this.map, Math.random, this.life.air)
    // The craftspeople go the same way, and get on with the post.
    this.crafts = new Crafts(
      this.map,
      this.post.lane,
      Math.random,
      this.life.air,
    )
    this.post.deliveries.push(...this.crafts.crews)
    this.fleet.others = this.post
    this.life.visitors = this.post.couriers
    this.fallen = new Fallen(this.clock)
    this.caps = new SnowCaps(this.clock)
    this.fleet.snowOn = (v) =>
      // Below a roof nothing falls on them.
      this.map.garaged(v.x, v.y, false) ? 0 : this.caps.level(v)
    this.residents = new Residents(
      this.map,
      this.play.doors,
      this.clock,
      (look, side, step, tool, on) =>
        carrying(pose(look, side, step), look, side, step, tool, on),
      this.life.air,
    )
    this.revellers = new Revellers(
      this.map,
      this.life.net,
      this.play.doors,
      this.fleet.parkedAtFirst(),
      (look, side, step, what) =>
        carrying(pose(look, side, step), look, side, step, what, true),
    )
    this.party = new Party(
      this.map,
      this.play.doors,
      (look, side, step, what) =>
        carrying(pose(look, side, step), look, side, step, what, false),
    )
    this.sweepers = new Service(this.map, this.trains.closings(), SWEEPING)
    this.townSweeper = new Service(
      this.map,
      [],
      TOWN_SWEEPING,
      townRound(this.map),
    )
    this.garbage = new Garbage(
      this.map,
      this.sweepers.round,
      this.play.doors,
      this.fleet.parkedAtFirst(),
      Math.random,
      this.life.air,
      true,
    )
    this.later = this.settleIn()
    let warned = -Infinity
    this.tidy = new Tidy({
      map: this.map,
      marks: this.marks,
      parked: this.fleet.vehicles.map(({ x, y }) => ({ x, y })),
      now: () => this.clock.real() / 1000,
      season: () => this.moment.season,
      say: (text) => this.play.say(text),
      sound: (effect) => sound.effect(effect),
      worked: (trade, times) => this.play.worked(trade, times),
    })
    this.gullies = new Gullies(this.map, this.sweepers, this.fleet.vehicles, {
      freed: () => this.play.game.gullies?.last ?? [],
      reported: () => this.play.game.reports?.last ?? [],
      free: ({ id, x, y }) => {
        this.play.freed(id)
        this.splashes.burst(x, y, 1)
      },
      hurry: () => {
        const now = performance.now()
        if (now > warned + 8000)
          this.play.say('Zu schnell! Fahr langsamer über den Gully.')
        warned = now
      },
    })
    this.streets = this.service = undefined
    this.printsView = this.prints = undefined
    this.serve()
    this.ears = new Ears(sound, this.map)
    sound.play(() => this.clock.moment())
    // Above everything on the ground: the night and the lights in it.
    this.dark = new Darkness(this, 2e6)
    this.clouds = new Clouds(this)
    this.tunnel = new TunnelView(this, this.store, this.map.tunnels)
    this.flakes = this.add.graphics().setDepth(2e6 + 0.5)
    this.showered = ''
    this.showers = this.rain.layers.map((_, i) => {
      const name = `rain-${i}`
      if (this.textures.exists(name)) this.textures.remove(name)
      this.textures.createCanvas(name, TILE, TILE)
      return this.add
        .tileSprite(0, 0, TILE, TILE, name)
        .setOrigin(0)
        .setDepth(2e6 + 0.5)
        .setVisible(false)
    })
    this.reins = this.add.graphics()
    this.leashes = this.add.graphics()
    this.lines = this.add.graphics().setDepth(1.55e6)
    this.hangCables()
    this.grounds = groundsOf(
      // The playgrounds of the school and the kindergarten belong to their children.
      this.map.playing.filter(
        ({ piece }) =>
          !atSchool(piece.x / M, piece.y / M) &&
          !atKita(piece.x / M, piece.y / M),
      ),
      M,
    )
    this.ground = undefined
    this.playmates = null
    this.mates.clear()
    this.playShown.clear()
    this.sparks = this.add.graphics().setDepth(2e6 + 2)
    this.glow = this.add
      .graphics()
      .setDepth(2e6 + 1)
      .setBlendMode(BlendModes.ADD)

    // Seen at night, too.
    this.bar = this.add.graphics().setDepth(2e6 + 2)

    this.input.addPointer(1)
    this.keys = walkKeys(this.input)
    this.input.keyboard!.on('keydown-SPACE', this.jump, this)
    this.input.keyboard!.on('keydown-T', this.grip, this)
    this.input.keyboard!.on('keyup-T', this.letGo, this)
    // Whoever leaves the page may let go of the key unseen.
    addEventListener('blur', this.letGo)
    this.input.keyboard!.on('keydown', this.doKey, this)
    this.input.keyboard!.on('keydown', this.zoomKey, this)
    this.input.on('wheel', this.zoomWheel, this)
    this.hud = createHud(this.help(), (by) => this.zoomAny(by), {
      to: () => this.navigation.goal?.name ?? null,
      start: (name, spot, id) =>
        this.navigation.start(
          name,
          spot,
          id === undefined
            ? undefined
            : () =>
                [...this.friendSigns(), ...this.rides()].find(
                  (one) => one.id === id,
                ) ?? null,
        ),
      stop: () => this.navigation.stop(),
      places: () => this.allPlaces(),
      layers: () => this.layers,
      setLayer: (name, shown) => (this.layers = setLayer(name, shown)),
    })
    this.removeForecast = createForecastPanel(this.clock)
    this.removeTimetable = createTimetable({
      trains: () => this.trains.lines(() => this.clock.real() / 1000),
      buses: () => this.buses.lines(),
      here: () => this.man,
      lead: (name, to) =>
        this.navigation.start(
          name,
          this.allPlaces().find((place) => place.name === name) ?? to,
        ),
    })
    this.eve = this.celebrate()
    this.listTasks()
    this.offerQuick()
    this.nextLook = this.nextMaps = 0
    this.hud.online(null)
    // Without an account there is no server, or it would not let the player in.
    if (session.account)
      this.online = new Connection(
        (players, self) => {
          this.players = players && players.length
          this.hud?.online(this.players)
          this.chat?.online(self !== null)
          this.friends?.online(self !== null)
          this.others.receive(players ?? [], self, performance.now())
        },
        () => location.reload(),
        (news) => {
          this.clock.hear(news)
          this.nextLook = 0
        },
        (looks) => this.others.dress(looks),
      )
    if (this.online) {
      this.online.onPlots = (news) => this.plots.hear(news)
      this.online.onLoads = (news) => this.harvest.hear(news)
      this.online.onMarks = (news) =>
        news ? this.marks.hear(news) : this.marks.disconnect()
      this.online.onBalls = (news, self) =>
        this.football.hear(news, self, performance.now())
      this.online.onToss = (toss, by) => {
        // In a house nothing of it is seen, and later it is over.
        if (!this.scene.isSleeping())
          this.snowballs.hear(toss, this.walkers.get(by) ?? null)
      }
      this.online.onGifts = (gifts) => this.play.receive(gifts)
      const chat = (this.chat = createChat(
        (circle, text) => this.online?.say(circle, text) ?? false,
        // The player may be in a house, which is a scene of its own.
        () => {
          for (const { input } of this.scene.manager.getScenes(true))
            input.keyboard?.resetKeys()
        },
        {
          friends: () => this.friends?.circle() ?? { here: [], waiting: [] },
          load: async () => this.friends?.load(),
          lead: (account) => this.friends?.lead(account),
        },
      ))
      this.online.onChat = (news) => chat.hear(news)
    }
    if (session.account) {
      this.names = new Names(document.getElementById('game')!)
      this.friends = createFriends(
        {
          present: () => this.others.present(session.account?.id),
          man: () => this.man,
          where: (x, y) => this.whereabouts(x, y),
          kind: (vehicle) =>
            (this.fleet.vehicles[vehicle] ?? unpacked(vehicle, 0))?.kind,
          lead: ({ account, name, x, y }) =>
            this.navigation.start(
              name,
              { x, y },
              () =>
                this.others
                  .present(session.account?.id)
                  .find((one) => one.account === account) ?? null,
            ),
          join: (to) => this.join(to),
        },
        () => this.chat?.write(),
      )
    }
    if (wantsAdmin()) this.play.account()
    this.removeNotes = createNotes(
      () => this.shoot(),
      () => this.admin(),
    )
    this.placed.x = Infinity
    this.hideUntilDrawn()
    this.resize()
    this.follow()
    this.scale.on(Scale.Events.RESIZE, this.resize, this)
    this.events.on(Scenes.Events.WAKE, this.comeOut, this)
    this.events.once(Scenes.Events.SHUTDOWN, this.close, this)
  }

  update(time: number, delta: number) {
    if (!this.hud) return
    this.until = performance.now() + BUDGET
    this.zoomFingers()
    let [x, y] = this.lookAround(delta) ?? direction(this.input, this.keys)
    const pedal = held.gas || held.brake
    if (this.pedalled ? pedal : x || y || (this.fleet.driven && held.gas))
      this.hud.hideHelp()
    this.knowCamps()
    this.knowTrees()
    this.showBridges()
    this.goOnSettling(delta)
    this.settle()
    this.camping.update(Math.min(0.1, delta / 1000))
    this.brewing.update(Math.min(0.1, delta / 1000))
    this.pastime.update(Math.min(0.1, delta / 1000), this.sitting && !this.ride)
    this.hideout.update(
      Math.min(0.1, delta / 1000),
      this.man,
      !this.fleet.ridden && !this.trip,
      wintry(this.moment.season),
    )
    this.gear.update(Math.min(0.1, delta / 1000), this.man, this.handsFree)
    this.tools.update(Math.min(0.1, delta / 1000))
    if (this.gear.looking) {
      this.gear.look(x, y, Math.min(0.1, delta / 1000))
      x = y = 0
    }
    this.live(Math.min(0.1, delta / 1000))
    const pace = this.stamina.update(
      Math.min(0.1, delta / 1000),
      !this.fleet.ridden && !this.trip && !this.sitting && moves(x, y),
      this.keys.SHIFT.isDown,
      held.gas,
    )
    // Snow is heavy, however fast one wants to go.
    const { drag } = this.gear,
      limit = drag < 1 ? drag : Infinity
    // Small steps, so that a slow frame does not carry anyone through a fence.
    for (let left = Math.min(0.1, delta / 1000); left > 0; left -= 1 / 60)
      this.move(x, y, Math.min(left, 1 / 60), Math.min(pace * drag, limit))
    this.lookAhead(Math.min(0.1, delta / 1000))
    meter.mark('Bewegung')
    this.runTraffic(Math.min(0.1, delta / 1000))
    this.runTrains(Math.min(0.1, delta / 1000))
    this.highway.update(
      this.clock.real() / 1000,
      Math.min(0.1, delta / 1000),
      this.man,
      (x, y) => this.fleet.taken(x, y),
    )
    this.runPost(Math.min(0.1, delta / 1000))
    this.runGullies()
    this.runTidy()
    meter.mark('Fahrzeuge')
    if (y < -Math.abs(x) && this.goIn()) return
    if (Math.abs(x) > Math.abs(y) && this.goThrough(x)) return
    if (this.walkInto(x, y)) return
    this.offer()
    meter.mark('Bewegung')
    this.leadHorses(Math.min(0.1, delta / 1000))
    this.freight.update(Math.min(0.1, delta / 1000), this.man, this.walkers)
    this.barrows.update(Math.min(0.1, delta / 1000), this.walkers)
    this.cargo.update(Math.min(0.1, delta / 1000), this.man, this.walkers)
    this.football.update(
      Math.min(0.1, delta / 1000),
      performance.now(),
      this.handsFree && !jumping(this.man) ? this.man : null,
      this.fleet.flying ? null : this.fleet.driven,
    )
    this.snowballs.update(
      Math.min(0.1, delta / 1000),
      this.handsFree ? this.man : null,
    )
    if (!this.freight.reaches(this.man) && !this.barrows.reaches(this.man))
      this.play.closeHold()
    if (
      this.play.browsing &&
      !this.play.ordering &&
      !this.atCocoaHut &&
      !this.atSports &&
      !this.atTunnelKiosk &&
      !this.atPizzeria &&
      !this.atFeast &&
      !this.atMarket
    )
      this.play.browse(null)
    choosing(this.man)
    const { rain, snow, storm, grey } = this.weather
    Object.assign(this.life.air, {
      season: this.moment.season,
      rain,
      snow,
      storm,
      grey,
    })
    const seen = this.view
    for (const { g, x, y, w, h } of this.cables)
      g.visible =
        x < seen.x + seen.w &&
        y < seen.y + seen.h &&
        x + w > seen.x &&
        y + h > seen.y
    this.man.lures = this.handsFree && this.gear.held === FEED
    this.life.update(
      Math.min(0.1, delta / 1000),
      this.man,
      this.view,
      this.fleet.flying ? null : this.fleet.ridden,
      // Off a bench, or out of a helicopter that flies over them.
      !this.sitting && !this.trip && !this.fleet.ridden,
    )
    this.drawLeashes()
    meter.mark('Tiere und Passanten')
    this.lookAtClock(time)
    this.navigate(Math.min(0.1, delta / 1000))
    this.eve.update(Math.min(0.1, delta / 1000))
    // Loaded again, the game begins on land.
    const away = this.onWater || this.eve.flying || !!this.trip
    if (!away) this.ashore = { x: this.man.x, y: this.man.y }
    this.play.ashore = away ? this.ashore : null
    this.fleet.wind = Math.min(
      1,
      0.4 * this.weather.rain + 0.8 * this.weather.storm,
    )
    this.play.update()
    this.jobs.update(Math.min(0.1, delta / 1000))
    this.troubles.update(
      Math.min(0.1, delta / 1000),
      (at) => outside(this.view, at) > MARGIN,
    )
    this.jobButton?.refresh()
    if (this.todo.update(time / 1000)) this.todoPanel?.refresh()
    this.ears.update(
      Math.min(0.1, delta / 1000),
      this.man,
      {
        driven: this.fleet.ridden,
        jumping: this.fleet.jumping,
        along: !!this.fleet.ridden && !this.fleet.driven,
      },
      this.life.creatures,
      this.moment,
      {
        rain: this.weather.rain,
        puddle: (x, y) => this.inPuddle(x, y),
      },
    )
    this.ears.rail(this.trains, this.man, !!this.trip)
    this.ears.traffic(this.runners(), this.traffic.honks, this.man)
    this.ears.post(this.post.deliveries, this.man)
    this.ears.work(this.crafts.workers, this.man)
    this.tellOthers()
    this.playOn(Math.min(0.1, delta / 1000))
    this.drawFigure(this.figure, own.look, this.man, this.gearSeen)
    this.fleet.wear(own.look)
    this.drawStamina()
    // Whoever takes a picture is not in it.
    this.figure.image.setVisible(
      !this.fleet.ridden &&
        !this.trip &&
        !this.shooting &&
        !this.camping.asleep,
    )
    this.walkers = this.others.at(performance.now())
    this.drawGuests(Math.min(0.1, delta / 1000))
    this.widen(Math.min(0.1, delta / 1000))
    this.follow()
    if (this.coordinates) {
      const { spot } = this,
        { gaze } = this.gear
      this.coordinates.update(
        { x: spot.x + gaze.x, y: spot.y + gaze.y },
        this.view,
        spot !== this.man || !!(gaze.x || gaze.y),
      )
    }
    meter.mark('Übriges Spiel')
    this.workFields(time, Math.min(0.1, delta / 1000))
    this.caps.update(this.fleet.all)
    this.fleet.draw(this.view, this.coarse, this.hidden !== undefined)
    this.tunnel.update(
      this.view,
      this.spot,
      this.fleet.down && !this.look,
      !!this.fleet.ridden,
      this.coarse,
      Math.min(0.1, delta / 1000),
    )
    // The pictures of the cars are drawn here when a train first comes into view.
    const trains = this.trains.view(this.view),
      service = this.crews.flatMap((crew) =>
        crew.view(this.view, this.fleet.snowy),
      )
    meter.mark('Fahrzeuge')
    const moving = [
      ...this.life.view(),
      ...this.traffic.view(this.man),
      ...this.buses.view(),
      ...this.highway.view(this.view),
      ...trains,
      ...this.gates.view(this.view),
      ...this.fireGate.view(this.view),
      ...service,
      ...this.clearing.view(this.fleet.snowy),
      ...this.revellers.items().map(upright),
      ...this.party.items(this.view).map(upright),
      ...this.stationLife.items(this.view, this.life.day.hour).map(upright),
      ...this.post.view(this.view),
      // From further away they are too small to be told apart.
      ...(this.coarse < WIDE ? this.garbage.view(this.view) : []),
      ...this.crafts.view(this.clock.real() / 1000, this.view).map(upright),
      ...this.loans.view(this.man),
    ]
    this.drawMoving(moving, this.living)
    this.drawMoving(this.shadows(moving), this.shaded)
    this.drawCamps(time / 1000)
    this.drawMoving(
      this.coarse < TINY
        ? this.patch.items(this.view, this.moment.season === 'winter')
        : [],
      this.patchShown,
    )
    this.drawMoving(this.sleepers(), this.snores)
    this.drawMoving(
      this.coarse < TINY
        ? this.hideout.items(
            this.view,
            time / 1000,
            wintry(this.moment.season),
            this.moment.season === 'winter',
          )
        : [],
      this.hideoutShown,
    )
    this.drawMoving(
      this.coarse < TINY
        ? this.hatch.items(this.view, this.moment.season === 'winter')
        : [],
      this.hatchShown,
    )
    this.drawMarks()
    this.drawToys(time / 1000)
    this.drawLanterns(time / 1000)
    this.drawMoving(
      this.coarse < TINY ? ballItems(this.football.all(), this.view) : [],
      this.rolling,
    )
    this.drawMoving(snowItems(this.snowballs, this.view), this.thrown)
    this.drawMoving(this.jobItems(time / 1000), this.jobShown)
    this.drawMoving(this.eve.items(this.view), this.presents)
    this.drawSanta(delta)
    meter.mark('Tiere und Passanten')
    this.followSun()
    this.drawGround(delta)
    this.streets?.draw(
      this.view,
      this.coarse,
      this.fallen,
      time,
      this.hidden !== undefined,
    )
    this.drawPrints(time, Math.min(0.1, delta / 1000))
    this.drawCleared(time)
    meter.mark('Boden')
    this.drawCurrent(time, Math.min(0.1, delta / 1000))
    this.drawTrail(time)
    meter.mark('Licht, Wasser, Schnee')
    this.drawThings(time)
    for (const [id, below] of this.decks)
      this.things
        .get(id)
        ?.image.setAlpha(below(this.spot.x, this.spot.y) ? 0.3 : 1)
    const beneath = [...this.decks.values()].some((below) =>
      below(this.spot.x, this.spot.y),
    )
    for (const id of this.faded) this.living.get(id)?.image.setAlpha(1)
    this.faded = beneath ? [...this.highway.onDeck] : []
    for (const id of this.faded) this.living.get(id)?.image.setAlpha(0.3)
    this.undergrowth.update(
      time,
      Math.min(0.1, delta / 1000),
      this.view,
      this.coarse,
      this.man,
    )
    meter.mark('Häuser und Dinge')
    this.drawWeather(delta)
    this.drawGear(time / 1000, Math.min(0.1, delta / 1000))
    this.drawLights(delta)
    meter.mark('Licht, Wasser, Schnee')
    this.drawNames()
    meter.mark('Namen')
    // They are small, so nobody sees whether they are up to date in each frame.
    if (time >= this.nextMaps) {
      this.nextMaps = time + 100
      this.hud.around(this.map, this.spot.x, this.spot.y, this.shows())
    }
    meter.mark('Minikarte')
  }

  /** All vehicles with an engine that others drive. */
  private *runners(): Iterable<Runner> {
    for (const { vehicle: who, speed } of this.fleet.running())
      yield { who, kind: who.kind, x: who.x, y: who.y, speed }
    for (const crew of this.crews) yield* crew.running()
    yield* this.highway.running()
    for (const who of this.post.out)
      // At the doors the engine is off.
      if (who.kind !== 'postBike' && !who.walker)
        yield { who, kind: who.kind, x: who.x, y: who.y, speed: who.speed }
  }

  /** Everything the jobs of the vehicles need, and who has some. */
  private employ() {
    const { map, man, fleet, play, navigation } = this,
      village: Village = {
        map,
        man,
        doors: play.doors,
        vehicles: fleet.vehicles,
        walking: () => !fleet.ridden,
        free: (x, y) => this.campable(x, y),
        sound: (effect, volume) => sound.effect(effect, volume),
        say: (text) => play.say(text),
        random: Math.random,
      }
    let led = ''
    this.jobs = new Jobs({
      man,
      driven: () => fleet.driven?.kind ?? null,
      walking: () => !fleet.ridden,
      lead: (job) => {
        // Whoever has chosen another goal meanwhile keeps it.
        if (!job && navigation.goal?.name === led) navigation.stop()
        if (!job) return
        led = job.title
        navigation.start(job.title, job.at, undefined, job.seated)
      },
      pay: (trade) => play.worked(trade),
      // Otherwise the list would say that it has solved itself.
      dropped: ({ id }) => this.todo.forget(id),
      say: (text) => play.say(text),
    })
    const trades = {
        fire: fireBrigade,
        police,
        craft: (around: Village) => repairs(around, () => this.crafts),
      },
      troubles = new Troubles(village, trades, () => this.jobs)
    this.troubles = troubles
    this.jobs.add(troubles.first('fire', trades.fire(village)))
    this.jobs.add(troubles.first('police', trades.police(village)))
    this.jobs.add(troubles.first('craft', trades.craft(village)))
    this.jobs.add(ambulances(village))
    const { traffic, buses } = this,
      driveOff = (car: Vehicle) =>
        traffic.takeOver(car, Math.floor(Math.random() * PEOPLE.length))
    this.jobs.add(towing(village, { fleet, roads: traffic.roads, driveOff }))
    this.jobs.add(
      busDuty(village, {
        buses,
        driven: () => fleet.driven,
        day: () => {
          const hour = parseInt(this.moment.time)
          return hour >= 8 && hour < 18
        },
      }),
    )
    this.jobs.add(
      winterService(village, {
        fleet,
        roads: traffic.roads,
        lies: () => !!this.service,
        white: () => fleet.snowy,
        driveOff,
      }),
    )
    this.jobs.add({
      name: 'sweeper',
      kinds: ['sweeper'],
      next: (from) => this.gullies.next(from),
    })
    this.jobs.add(cleaning(() => this.tidy))
    this.jobs.add(sweeping(() => this.tidy))
    this.jobs.add(parcels(village, fleet, () => this.post.deliveries))
    this.jobs.add(
      farming(village, {
        fields: this.fields,
        plots: this.plots,
        harvest: this.harvest,
        season: () => this.moment.season,
        driven: () => fleet.driven,
        idle: (v) => !fleet.moved(v),
      }),
    )
    this.jobButton?.remove()
    this.jobButton = createJobButton(this.jobs)
  }

  /** Moves the horses that somebody leads, and draws their reins. */
  private leadHorses(seconds: number) {
    const { horses, view, man } = this
    horses.load(this.play.game.horses)
    const led = horses.leading
    horses.update(
      seconds,
      man,
      this.walkers,
      ({ x, y }) =>
        x < view.x - 40 ||
        y < view.y - 20 ||
        x > view.x + view.w + 40 ||
        y > view.y + view.h + 60,
    )
    // Whoever got into a car has let go of it.
    if (led !== horses.leading) this.hud!.help(this.help())
    this.reins.clear().fillStyle(0x8a2f28)
    for (const [who, horse] of horses.reins(man, this.walkers)) {
      const aside = [0, -1, 1, 0],
        x = who.x + aside[who.side] * 4,
        y = who.y - 10,
        dx = horse.x + aside[horse.side] * 21 - x,
        dy = horse.y - (horse.side ? 36 : 26) - y
      this.reins.setDepth(Math.max(who.y, horse.y) + 0.1)
      this.slack(this.reins, x, y, dx, dy)
    }
  }

  /** Draws the leashes between the villagers and their dogs. */
  private drawLeashes() {
    this.leashes.clear().fillStyle(0x3a2a30)
    for (const [who, dog] of this.life.leashes()) {
      const x = who.x + [4, -2, 2, 4][who.side],
        y = who.y - 9
      this.leashes.setDepth(Math.max(who.y, dog.y) + 0.1)
      this.slack(
        this.leashes,
        x,
        y,
        dog.x + [0, -5, 5, 0][dog.side] - x,
        dog.y - 9 - y,
      )
    }
  }

  /** A line that hangs down a bit, in the pixels of the figures. */
  private slack(
    on: GameObjects.Graphics,
    x: number,
    y: number,
    dx: number,
    dy: number,
  ) {
    const { coarse } = this,
      snap = (units: number) => Math.floor((units * PX) / coarse) * coarse,
      n = Math.ceil((Math.max(Math.abs(dx), Math.abs(dy)) * PX) / coarse)
    for (let i = 0; i <= n; i++) {
      const t = i / (n || 1)
      on.fillRect(
        snap(x + dx * t),
        snap(y + dy * t + Math.sin(t * Math.PI) * 4),
        coarse,
        coarse,
      )
    }
  }

  /** Moves the cars of the villagers on, and lets the player have one. */
  private runTraffic(seconds: number) {
    const { traffic, fleet, man, life } = this,
      waiting = new Set<object>(this.buses.waiting),
      others: Being[] = life.creatures.filter(
        (c) => c.girth && !c.gone && c.height < 10 && !waiting.has(c),
      )
    for (const [, { x, y }] of this.horses.reins(man, this.walkers))
      others.push({ x, y })
    for (const [id, { x, y, gear }] of this.walkers) {
      if (this.seated.has(id)) continue
      others.push({ x, y, player: true })
      if (gear?.on && heldOf(gear.held) === 'whistle') this.halt({ x, y })
    }
    this.buses.update(seconds, this.view)
    this.platforms.update(seconds, this.view)
    life.visitors = [
      ...this.post.couriers,
      ...this.buses.waiting,
      ...this.platforms.waiting,
      ...this.neighbours(),
      ...this.garbage.people,
      ...this.celebrants(seconds),
      ...this.pupils(seconds),
      ...this.feasting(seconds),
      ...this.runStation(seconds),
    ]
    traffic.update(
      seconds,
      fleet.ridden || this.trip ? null : man,
      others,
      this.view,
      life.day.cars,
      this.trains,
      [
        ...this.post.out,
        ...this.crafts.holes(this.clock.real() / 1000),
        ...this.crews.flatMap(({ out }) => out),
      ],
    )
    this.calls.update(seconds, man, this.view)
    this.outside += seconds
    this.sweeperCall.update(man, this.view)
    this.pizzaCall?.update(man, this.view)
    for (const call of this.helpCalls) call.update(seconds, man, this.view)
    this.chauffeurs.update(seconds, man, this.view)
    const { chauffeured } = fleet
    if (chauffeured) ({ x: man.x, y: man.y } = chauffeured)
    const car = traffic.handed()
    this.lendRegulars(seconds)
    // Whoever has walked away meanwhile finds the car where it stands.
    if (car && !fleet.ridden && !this.sitting && fleet.reaches(car, man))
      this.enter(car)
  }

  /** All who work on the round through the streets. */
  private get crews(): Service[] {
    const { service, sweepers, townSweeper } = this
    return [...(service ? [service] : []), sweepers, townSweeper]
  }

  /** What Christmas Eve needs of the village. */
  private celebrate() {
    const { map, man, fleet, play, santa } = this,
      ground = (x: number, y: number) => soft(map, x, y)
    return new ChristmasEve({
      man,
      fleet,
      santa,
      game: () => play.game,
      keep: () => play.keep(),
      today: () => ({
        eve: this.moment.santa,
        year: this.clock.now().getUTCFullYear(),
      }),
      spots: (year) => presentSpots(map, year),
      place: (at, below) =>
        below
          ? sleighPlace(fleet, ground, at, 0)
          : sleighPlace(fleet, ground, at),
      street: (x, y) => map.street(x, y),
      say: (text, picture) => play.tell(text, picture),
      sound: (effect, volume) => sound.effect(effect, volume),
    })
  }

  /** Every part of the village that has tasks tells the to-do list about them here. */
  private listTasks() {
    const { map, marks, treasures, fields, play, navigation, gullies } = this,
      chores = new Chores({
        map,
        marks,
        treasures,
        fields,
        doors: play.doors,
        season: () => this.moment.season,
        now: () => this.clock.real() / 1000,
      })
    this.todo = new Todo()
    this.todo.add(() => this.eve.tasks())
    this.todo.add(() => play.errands())
    this.todo.add(() => {
      const job = this.jobs.current
      return job ? [{ ...job, cancel: () => this.jobs.cancel() }] : []
    })
    this.todo.add(() => chores.tasks())
    this.todo.add(() => this.farmhand.tasks())
    this.todo.add(() =>
      partyTasks(this.moment.party, this.clock.now(), rocketsOf(play.game)),
    )
    this.todo.add(() => feastTasks(this.occasion))
    this.todo.add(() => bottleTasks(this.clock.real(), play.bottlesLeft))
    this.todo.add(() => this.tidy.tasks(this.man))
    // The one that the player has a job for is in the list already.
    this.todo.add(() =>
      gullies.tasks().filter(({ id }) => id !== this.jobs.current?.id),
    )
    this.todoPanel = createTodoPanel({
      todo: this.todo,
      far: ({ x, y }) => Math.hypot(x - this.man.x, y - this.man.y) / M,
      lead: ({ title, at }) => navigation.start(title, at!),
    })
  }

  /** The app with which the player calls vehicles. */
  private offerCalls() {
    const { map, fleet, traffic, buses, man, play, navigation } = this
    this.calls = new Calls({
      map,
      fleet,
      traffic,
      soft: (x, y) => this.campable(x, y),
      alight: (...who) => {
        this.life.alight(...who)
        sound.effect('carDoor', 0.8)
      },
      say: (text) => play.say(text),
      arrived: (text, name, vehicle, far) =>
        news.add({
          id: 'call:',
          topic: 'calls',
          text,
          acts: far
            ? [
                {
                  icon: 'pin',
                  label: 'Hinführen',
                  run: () => navigation.start(`Dein ${name}`, vehicle),
                },
              ]
            : [],
          open: () => runApp('calls'),
        }),
      over: () => news.withdraw('call:'),
      now: () => performance.now() / 1000,
      random: Math.random,
    })
    this.sweeperCall = new SweeperCall({
      fleet,
      traffic,
      gullies: {
        nearest: (at) => this.gullies.nearest(at),
        isBlocked: (id) => this.gullies.isBlocked(id),
        clear: (id) => this.gullies.clear(id),
      },
      freed: (id) => !!play.game.gullies?.last.includes(id),
      thank: (id) => play.reported(id),
      say: (text) => play.say(text),
      now: () => this.outside,
      random: Math.random,
    })
    const door = map.pizzeria
    this.pizzaCall = door
      ? new PizzaCall({
          fleet,
          traffic,
          door,
          pay: (pizza) => play.deliverFood(pizza),
          say: (text) => play.say(text),
          now: () => this.outside,
          clock: () => performance.now() / 1000,
          random: Math.random,
        })
      : undefined
    // Only needed once somebody gets into a carriage
    let lanes: Country | undefined
    this.helpCalls = CREWS.map(
      (crew) =>
        new HelpCall(crew, {
          map,
          fleet,
          traffic,
          troubles: this.troubles,
          pay: () => play.worked('report'),
          say: (text) => play.say(text),
          now: () => this.outside,
          random: Math.random,
        }),
    )
    this.chauffeurs = new Rides({
      fleet,
      traffic,
      buses,
      country: () => (lanes ??= country(map)),
      choose: (what) => {
        sound.effect(what === 'carriage' ? 'mount' : 'carDoor', 0.8)
        man.air = 0
        this.hud!.help(this.help())
        this.askWhere()
      },
      out: () => {
        sound.effect('carDoor', 0.8)
        this.closeRide?.()
      },
      pay: (price) => play.fare(price),
      walk: ({ name, ...at }) => {
        if (Math.hypot(at.x - man.x, at.y - man.y) > 15 * M)
          navigation.start(name, at)
      },
      say: (text) => play.say(text),
      now: () => this.outside,
      random: Math.random,
    })
    this.removeCalls?.()
    this.removeCalls = createCallPanel(
      this.calls,
      this.sweeperCall,
      this.helpCalls,
      this.pizzaCall,
      this.chauffeurs,
      {
        choose: (order) => play.choose('pizza', order),
        far: ({ x, y }) => Math.hypot(x - man.x, y - man.y) / M,
        bus: () => buses.next(man),
        lead: (name, at) => navigation.start(name, at),
        say: (text) => play.say(text),
      },
    )
  }

  /** Asks where the taxi, the carriage or the bus is to take the player. */
  private askWhere() {
    const { chauffeurs, buses, fleet } = this,
      coach = chauffeurs.inside === 'carriage',
      { stops } = chauffeurs,
      course = fleet.chauffeured && buses.course(fleet.chauffeured)
    this.closeRide?.()
    this.closeRide =
      chauffeurs.inside === 'bus'
        ? this.hud!.pick(
            busMap(
              buses.title(fleet.chauffeured!),
              course?.stops.filter(({ name }) => stops.includes(name)) ?? [],
              course?.way ?? [],
              chauffeurs.stop,
              (stop) => chauffeurs.rideTo(stop),
            ),
          )
        : askTaxi(
            coach ? 'Kutsche' : 'Taxi',
            () =>
              this.hud!.pick({
                text: `Wohin soll ${coach ? 'die Kutsche' : 'das Taxi'} fahren?`,
                button: 'Hinfahren',
                done: (name, at) => {
                  if (chauffeurs.inside) chauffeurs.driveTo(name, at)
                },
              }),
            () => chauffeurs.driveAround(),
          )
  }

  /** All that drives by timetable and can be lent. */
  private get regulars(): Regular[] {
    return [
      ...this.post.deliveries,
      ...this.crews.flatMap(({ vehicles }) => vehicles),
    ]
  }

  /** Lets the player have what drives by timetable, and clear the snow with it. */
  private lendRegulars(seconds: number) {
    const { loans, fleet, man } = this
    loans.update(
      this.regulars,
      seconds,
      fleet.ridden || this.trip ? null : man,
      this.view,
    )
    const v = loans.handed()
    if (v && !fleet.ridden && !this.sitting && fleet.reaches(v, man))
      this.enter(v)
    this.clearing.update(fleet, this.clock.real() / 1000)
    fleet.snowy =
      !!this.service && this.fallen.cover(this.service.spacing) > 0.15
  }

  /** Gullies get blocked, and brushes free them. */
  private runGullies() {
    const { fleet, gullies, sweeperCall } = this,
      { driven } = fleet,
      called = sweeperCall.vehicle
    gullies.update(
      this.clock.real() / 1000,
      driven && isSweeper(driven.kind) ? driven : null,
      called && fleet.hired.has(called)
        ? [...fleet.sweepersOfOthers, called]
        : fleet.sweepersOfOthers,
    )
    // Wheels splash, too.
    if (driven && Math.abs(driven.speed) > 60 && Math.random() < 0.3)
      if (gullies.at(driven.x, driven.y))
        this.splashes.burst(driven.x, driven.y + 6, 0.5)
  }

  /** The village gets untidy, and wheels hit potholes. */
  private runTidy() {
    const { tidy, fleet } = this,
      { driven } = fleet
    tidy.update()
    if (driven && isSweeper(driven.kind)) tidy.sweep(driven)
    if (!driven || fleet.flying || !tidy.bump(driven, driven.speed)) return
    driven.speed *= 0.7
    sound.effect('wood')
  }

  /** Whoever drives by and hears the whistle stops. */
  private halt(at: { x: number; y: number }) {
    this.traffic.whistle(at)
    for (const crew of this.crews) crew.whistle(at, HEARD, HALT)
    for (const d of this.post.deliveries)
      if (Math.hypot(d.x - at.x, d.y - at.y) < HEARD) d.halt = HALT
  }

  /** The gate of the fire station opens for everybody who comes close. */
  private runFireGate(seconds: number) {
    const { fleet, map, man, fireGate } = this,
      { gateway } = map
    if (!gateway) return
    const near = fleet.around(gateway)
    for (const { x, y } of [
      ...(fleet.ridden || this.trip ? [] : [man]),
      ...this.walkers.values(),
    ])
      near.push({ x, y, half: 0 })
    if (!fireGate.update(seconds, near)) return
    const far = Math.hypot(gateway.x - man.x, gateway.y - man.y)
    if (far < 300) sound.effect('rollDoor', 1 - far / 320)
  }

  /** Moves the trains on, and everyone else off their tracks. */
  private runTrains(seconds: number) {
    const { trains, fleet, man, life } = this
    // Nobody whistles at a helicopter in the air.
    trains.update(
      this.clock.real() / 1000,
      fleet.ridden?.high || this.trip ? null : man,
    )
    this.travel()
    fleet.makeWay(trains, seconds)
    this.gates.update(this.clock.real() / 1000, (x, y) => trains.closed(x, y))
    this.runFireGate(seconds)
    const { crews } = this,
      now = this.clock.real() / 1000
    if (this.service) this.fallen.update(now)
    for (const crew of crews) {
      crew.update(
        now,
        fleet.ridden?.high || this.trip ? null : (fleet.ridden ?? man),
        this.traffic.cars,
      )
      fleet.makeWay(crew, seconds)
    }
    if (fleet.driven) ({ x: man.x, y: man.y } = fleet.driven)
    for (const who of fleet.ridden || this.trip
      ? life.creatures
      : [man, ...life.creatures]) {
      const ground = who === man ? fleet : this.map,
        part = who === man ? man : { x: who.x, y: who.y }
      for (const danger of [trains, ...crews]) {
        const way = danger.aside([part], seconds, (dx, dy) =>
          fits(ground, who.x + dx, who.y + dy),
        )
        if (!way) continue
        who.x += way[0]
        who.y += way[1]
      }
    }
  }

  /** Moves the player along with the train, and tells about it. */
  private travel() {
    const { trip, trains, man } = this
    if (!trip) {
      const at = this.fleet.ridden ? null : trains.at(man)
      if (at === this.platform) return
      this.platform = at
      if (at) this.hud!.help(this.nextLoop(at))
      return
    }
    // Teleporting or another game has taken the player elsewhere.
    if (man.x !== trip.x || man.y !== trip.y) {
      this.trip = null
      this.hud!.help(this.help())
      return
    }
    const { x, y } = trains.ride(trip),
      { name, open } = trains.stop(trip),
      next = `${name},${open}`
    Object.assign(man, { x, y })
    Object.assign(trip, { x, y })
    if (next === trip.next) return
    trip.next = next
    sound.effect('carDoor', 0.8)
    this.play.say(
      open
        ? `Bahnhof ${name}. Hier kannst du aussteigen.`
        : `Nächster Halt: ${name}.`,
    )
  }

  /** Gets into the train that stands here. */
  private board() {
    const { trains, man } = this,
      seat = trains.boards(man)
    if (!seat) return
    if (this.horses.leading)
      return this.play.say('Das Pferd kann nicht mit in den Zug.')
    const { x, y } = trains.ride(seat),
      { name, open } = trains.stop(seat)
    this.gear.stop()
    Object.assign(man, { x, y, step: 0, air: 0 })
    this.trip = { ...seat, x, y, next: `${name},${open}` }
    sound.effect('carDoor', 0.8)
    this.hud!.help(this.help())
  }

  /** The train stops by its timetable alone, so there is nothing else to do. */
  private offerExit(trip: Seat) {
    this.hud!.actions(
      this.trains.stop(trip).open
        ? [
            {
              label: 'Aussteigen',
              key: 'E',
              button: 'B',
              run: () => this.alight(),
            },
          ]
        : [],
    )
  }

  private alight() {
    const { trip, trains, fleet, man } = this,
      place = trip && trains.exit(trip, (x, y) => fits(fleet, x, y))
    if (!place) return
    this.trip = null
    this.platform = trains.at(place)
    Object.assign(man, { ...place, side: 3, step: 0 })
    sound.effect('carDoor', 0.8)
    this.hud!.help(this.help())
  }

  /** Says when the next train leaves a station. */
  private nextLoop(name: string) {
    const next = this.trains.departures(name)[0] as Departure | undefined
    return next
      ? `Der Zug nach ${next.to} fährt in ${minutes(next.seconds)} Minuten ab.`
      : ''
  }

  /** What the station hall needs from the village, which sleeps meanwhile. */
  private timetable() {
    // The place of the player stays at the door.
    const name = this.trains.station(this.man.x, this.man.y)
    return {
      departures: (): Departure[] => {
        this.trains.update(this.clock.real() / 1000, null)
        return this.trains.departures(name)
      },
      ask: () => this.play.say(this.nextLoop(name)),
    }
  }

  /** Moves the parcel van and the postman on. */
  private runPost(seconds: number) {
    const { post, fleet, life, trains, man } = this,
      guests = [...this.walkers].filter(([id]) => !this.seated.has(id))
    const now = this.clock.now()
    this.crafts.update(
      this.clock.real() / 1000,
      holiday(now) ? 'free' : now.getUTCDay() === 6 ? 'saturday' : 'work',
      (walls) => this.painter.repaint(walls),
    )
    const holes = this.crafts.holes(this.clock.real() / 1000)
    for (const crew of this.crews) crew.holes = holes
    post.update(
      seconds,
      this.clock.real() / 1000,
      now.getUTCHours(),
      this.view,
      {
        taken: (x, y) =>
          fleet.taken(x, y) ||
          holes.some((hole) => distance(hole, hole.size, x, y) <= 0),
        closed: (x, y) => trains.closed(x, y),
        players: [
          ...(fleet.ridden || this.trip ? [] : [man]),
          ...guests.map(([, guest]) => guest),
        ],
        walkers: life.creatures.filter(
          (c) => c.girth && !c.gone && !(post.couriers as object[]).includes(c),
        ),
      },
    )
    this.garbage.update(this.clock.real() / 1000, now.getUTCHours(), this.view)
    life.traffic = [
      ...post.out,
      ...this.traffic.pushing,
      ...fleet.sliding,
    ].filter((v) => !heavy(v) || !tunnelled(this.map.tunnels, v.x, v.y))
  }

  /** Whoever greets a chimney sweep has luck for the rest of the day. */
  private get lucky() {
    return this.luckyDay === this.date()
  }
  private date() {
    return this.clock.now().toISOString().slice(0, 10)
  }
  private greet(sweep: Worker) {
    this.luckyDay = this.date()
    remember('luck', this.luckyDay)
    sweep.tell(['Viel Glück heute!'], 4)
    sound.effect('find')
    this.play.say('Heute hast du Glück, zum Beispiel beim Angeln.')
  }

  /** The winter service is there only while snow lies. */
  private serve() {
    const winter = this.moment.season === 'winter'
    if (winter === !!this.service) return
    this.streets?.clear()
    this.streets = this.service = undefined
    this.printsView?.clear()
    this.printsView = this.prints = undefined
    this.slabsView?.clear()
    this.slabsView = undefined
    if (!winter) return
    this.slabsView = new SlabsView(this, this.store, this.map)
    this.prints = new Prints(this.map)
    this.printsView = new PrintsView(this, this.store, this.prints)
    this.service = new Service(
      this.map,
      this.trains.closings(),
      undefined,
      this.sweepers.round,
    )
    this.streets = new StreetSnow(
      this,
      this.store,
      this.map,
      this.service,
      this.clearing,
    )
  }

  /** The children of the school and of the kindergarten while they are outside. */
  private pupils(seconds: number) {
    this.schoolYard ??= new SchoolYard(this.map)
    this.kita ??= new KitaGarden(this.map)
    const yards = [this.schoolYard, this.kita],
      clock = this.play.clock()
    for (const yard of yards)
      yard.update(seconds, clock, this.weather.rain > 0.1, this.view)
    return yards.flatMap(({ out }) => out)
  }

  /** Who stands together and lights rockets now. */
  private celebrants(seconds: number) {
    const { revellers, moment, fleet } = this
    revellers.update(
      seconds,
      {
        share: moment.groups,
        rate: moment.lit,
        alone: moment.alone,
        dark: moment.night > 0.5,
      },
      this.view,
      this.man,
      (x, y) => fleet.taken(x, y),
      (x, y) => {
        if (this.inSight(x, y)) this.fireworks.light(x, y)
      },
    )
    return revellers.out
  }

  /** Who is at the feast now. */
  private feasting(seconds: number) {
    const { party, fleet, map, man } = this
    party.update(
      seconds,
      this.occasion,
      this.view,
      man,
      (x, y) => fleet.taken(x, y) || map.blocked(x, y),
    )
    sound.feast = party.music(man)
    return party.people
  }

  /** Who travels by train from Unna, and what is announced there. */
  private runStation(seconds: number) {
    const { stationLife, man } = this
    stationLife.update(
      seconds,
      this.view,
      man,
      this.life.day.share,
      this.coarse,
    )
    for (const { effect, speech, x, y } of stationLife.heard) {
      const far = Math.hypot(x - man.x, y - man.y),
        volume = Math.max(0, 1 - far / 560)
      if (effect) {
        sound.prepare()
        sound.effect(effect, 0.9 * volume, (x - man.x) / 560)
      }
      if (speech) sound.speak(speech, volume)
    }
    return stationLife.out
  }

  /** Who clears the pavement now; the player hears those close by. */
  private neighbours() {
    const { residents, man } = this
    residents.update(
      this.clock.real() / 1000,
      this.moment.season === 'winter',
      this.view,
    )
    const { out } = residents
    for (const who of out) {
      const far = who.distance(man)
      if (who.heard && far < 160)
        sound.effect(who.strews ? 'strew' : 'scrape', 0.6 * (1 - far / 160))
    }
    return out
  }

  /** The slabs that show where somebody has cleared the snow, and the heaps beside them. */
  private drawCleared(time: number) {
    const { slabsView, view, marks } = this
    if (!slabsView) {
      this.strokes = this.heaps = []
    } else if (slabsView.due(time)) {
      const near = ({ x, y }: { x: number; y: number }) =>
          x > view.x - AROUND &&
          y > view.y - AROUND &&
          x < view.x + view.w + AROUND &&
          y < view.y + view.h + AROUND,
        own = strokesOf(marks, near),
        others = this.residents.cleared(this.clock.real() / 1000, (age) =>
          this.fallen.cover(age),
        )
      this.strokes = [...others.strokes, ...own.strokes]
      this.heaps = lying(
        [...others.heaps, ...own.heaps],
        this.strokes,
        marks.all().filter(({ kind }) => kind === 'snowman'),
      )
      slabsView.draw(this.strokes, view, this.coarse, time)
    }
    this.drawMoving(
      this.heaps.map((heap) => {
        const c = pile(heap.sort)
        return {
          id: heap,
          c,
          x: Math.floor(heap.x - c.w / 2),
          y: Math.floor(heap.y - 12),
          base: heap.y,
        }
      }),
      this.piles,
    )
  }

  /** Wheels and feet leave their traces in the snow around the view. */
  private drawPrints(time: number, seconds: number) {
    const { prints, streets, fleet, view, man } = this
    if (!prints || !streets) return
    prints.update(seconds, this.weather.snow)
    const near = ({ x, y }: { x: number; y: number }) =>
      x > view.x - AROUND &&
      y > view.y - AROUND &&
      x < view.x + view.w + AROUND &&
      y < view.y + view.h + AROUND
    for (const v of fleet.all) {
      if (!near(v) || v.high || fleet.carried(v) || fleet.sunk(v)) continue
      if (v === fleet.driven && fleet.jumping) continue
      const tyres = tyresOf(v.kind, KINDS[v.kind])
      if (tyres) prints.roll(v, v, tyres, ...fleet.seenAs(v))
    }
    for (const d of this.post.out)
      if (near(d)) {
        prints.roll(d, d, tyresOf(d.kind, KINDS[d.kind])!)
      }
    for (const { vehicles } of this.crews)
      for (const { id, away, spot } of vehicles)
        if (!away && near(spot))
          prints.roll(id, spot, tyresOf('gritter', KINDS.gritter)!)
    if (!fleet.ridden && !this.trip && !this.inside)
      prints.walk(man, man.x, man.y, jumping(man))
    for (const [id, guest] of this.walkers)
      if (!this.seated.has(id) && !guest.inside && near(guest))
        prints.walk(guest, guest.x, guest.y, jumping(guest))
    for (const who of this.life.creatures)
      if (
        (who instanceof Passer ||
          who instanceof Courier ||
          who instanceof Resident ||
          who instanceof Reveller ||
          who instanceof FeastGuest) &&
        !who.gone &&
        near(who)
      )
        prints.walk(who, who.x, who.y)
    this.printsView!.draw(view, this.coarse, time, (x, y) =>
      streets.bareAt(x, y, this.coarse),
    )
  }

  /** An admin plays, who can do more than others. */
  private admin() {
    if (!this.hud) return
    this.hud.teleport((x, y) => this.teleport(x, y))
    this.debug = createDebug(
      document.querySelector('.hud')!,
      this.game,
      () => this.running(),
      () => this.hidden !== undefined,
    )
    this.coordinates = new Coordinates(
      document.querySelector('.hud')!,
      // The preview without accounts is for walking around and telling what is wrong.
      !session.account,
      (x, y) => this.map.called(x, y),
    )
    this.input.on('pointerup', this.tap, this)
    this.events.on(Scenes.Events.SLEEP, this.coordinates.forget)
    this.removeMenu = createAdminMenu([
      // Without an account there is no server to manage.
      ...(session.account ? [areaPart, giftPart] : []),
      lookPart(() => this.beginLook()),
      trackPart(() => this.test()),
      this.coordinates.part,
      weatherPart(this.clock, () => {
        this.nextLook = 0
        return this.forecast()
      }),
      timePart(this.clock, () => (this.nextLook = 0)),
      this.debug.part,
      trialPart,
    ])
    this.stopTrial = goOnTrial(this.game, {
      loading: () => this.hidden !== undefined,
      rise: () => this.beginLook(),
      look: (x, y, wide) => {
        if (this.look) Object.assign(this.look, { x: x * M, y: y * M })
        const step = wide ? this.steps.length - 1 : 0
        if (this.step !== step) this.zoom(step - this.step)
      },
      memory: () => this.running(),
    })
  }

  /** A tap on the village shows an admin the coordinates there. */
  private tap(pointer: Input.Pointer) {
    if (pointer.upElement !== this.game.canvas || this.pinch) return
    const { width, height } = this.scale
    this.hud?.hideHelp()
    this.coordinates?.tap(
      {
        time: pointer.getDuration(),
        way: pointer.getDistance() / pixelRatio(),
        u: pointer.x / width,
        v: pointer.y / height,
      },
      this.view,
    )
  }

  private beginLook() {
    this.endLook()
    this.leaveHouse()
    this.look = new LookAround(
      document.querySelector('.hud')!,
      this.man,
      this.endLook,
    )
  }

  private readonly endLook = () => {
    if (!this.look) return
    this.look.remove()
    this.look = undefined
    this.cameras.main.fadeIn(200)
  }

  /** Moves the view of an admin who looks around; the character stands still then. */
  private lookAround(delta: number): [number, number] | undefined {
    this.look?.update(
      this.input,
      this.keys,
      Math.min(0.1, delta / 1000),
      this.cameras.main.zoom * PX,
      this.view,
      {
        left: this.map.left * M,
        right: this.map.right * M,
        h: this.map.H * M,
      },
    )
    return this.look && [0, 0]
  }

  /** What the view shows: the character, or where an admin looks around. */
  private get spot() {
    return this.look ?? this.man
  }

  /** Every few minutes other posters hang on the street lamps. */
  private turnPosters() {
    const on = (this.occasion = feastAt(this.clock.now()))
    this.map.turnPosters(
      Math.floor(this.clock.real() / ROUND),
      (x, y) => outside(this.view, { x, y }) < SEEN,
      on ? { name: on.feast.name, date: shortDate(on.from) } : undefined,
    )
  }

  /** On market days the stalls of the weekly market come, and afterwards they go. */
  private holdMarket() {
    const { map, fleet, life, man, walkers } = this,
      trading = standingAt(
        this.clock.now(),
        map.marketStalls,
        map.trading,
        (stall) =>
          map.roomFor(
            stall,
            [man, ...life.creatures, ...walkers.values()],
            (x, y) => fleet.taken(x, y),
          ),
      ),
      changed = map.setMarket(trading)
    if (!changed.length) return
    this.painter.trade(trading, changed)
    this.placed.next = 0
  }

  /** The village changes with the date, also while someone plays. */
  private lookAtClock(at: number) {
    if (at < this.nextLook) return
    this.nextLook = at + 200
    const before = this.moment
    this.moment = this.clock.moment()
    this.life.day = this.today()
    this.turnPosters()
    this.holdMarket()
    if (this.occasion && Party.includes(this.occasion, this.man))
      visit(this.occasion)
    announce(this.occasion, (at) => this.leadTo(at))
    const { season, advent, thaw, greeting, time } = this.moment
    this.meant = this.forecast()
    this.hud!.day(SEASONS[season].n, time, greeting)
    this.hud!.weather(outlook(this.clock))
    if (
      season === before.season &&
      advent === before.advent &&
      thaw === before.thaw
    )
      return
    this.map.setSeason(season, advent, thaw)
    if (wintry(before.season)) this.melt()
    this.serve()
    this.undergrowth.clear()
    this.showOverview()
    // The ground stays as it was until the new one is drawn.
    for (const shown of this.things.values()) this.hide(shown)
    this.things.clear()
    this.placed.x = Infinity
  }

  /** What the villagers do at this time. */
  private today() {
    const { night, party } = this.moment
    const clock = this.clock.now()
    this.life.air.clock = clock
    return dayOf(clock, night, party)
  }

  /** Machines leave their traces, and vehicles roll bales away. */
  private workFields(time: number, seconds: number) {
    const { fields, fleet, harvest } = this,
      { season } = this.moment
    fields.season = season
    harvest.update(
      seconds,
      fields.update(fleet.working()),
      (v) => v === fleet.driven || v === fleet.driven?.tows,
    )
    this.plots.update(seconds, this.view)
    this.yard.update(seconds)
    this.farmhand.update(this.man, this.handsFree)
    this.patch.update(seconds, this.weather.rain > 0.1)
    grain.at = this.yard.grain
    if (fleet.driven && !fleet.flying) {
      const { size } = fleet.driven
      fields.push(fleet.driven, size.length, size.width)
    }
    this.fieldsView.draw(this.view, this.coarse, season, time)
    drawStreams(this.flow, harvest.streams, time / 1000)
    drawGrain(this.seeds, this.yard.grain)
    const full = [fleet.driven?.tows, fleet.driven].find(
      (v) => harvest.level(v) !== undefined,
    )
    if (full)
      drawFill(this.flow, full, harvest.level(full)!, this.coarse, (v) =>
        this.snap(v),
      )
  }

  /** Leads the player on, and says so on the signpost. */
  private navigate(seconds: number) {
    const { navigation, man, play } = this,
      { driven, flying } = this.fleet
    const traveller = this.traveller(flying, driven)
    navigation.update(seconds, traveller)
    const { goal, ahead } = navigation,
      errand = this.errandWay.update(
        seconds,
        traveller,
        goal ? null : play.goal,
      )
    this.leading = goal ? navigation : errand
    play.errandWay = errand?.ahead
      ? {
          metres: errand.left,
          angle: Math.atan2(errand.ahead.y - man.y, errand.ahead.x - man.x),
        }
      : null
    play.lead =
      goal && ahead
        ? {
            text: goal.name,
            metres: navigation.left,
            angle: Math.atan2(ahead.y - man.y, ahead.x - man.x),
          }
        : null
  }

  private traveller(flying: boolean, driven: Fleet['driven']): Traveller {
    const { x, y } = this.man
    if (flying) return { x, y, means: 'air', u: 0, v: 0 }
    // Bicycles and skateboards go wherever people walk.
    // Nor do boats follow the streets.
    if (driven && (KINDS[driven.kind] as Kind).boat)
      return { x, y, means: 'air', u: 0, v: 0 }
    if (!driven || (KINDS[driven.kind].size as Drive).light)
      return { x, y, means: 'foot', u: 0, v: 0 }
    return {
      x,
      y,
      means: 'car',
      u: Math.cos(driven.angle),
      v: Math.sin(driven.angle),
    }
  }

  /** Marks the way lightly on the ground. */
  private drawTrail(time: number) {
    const { trail, leading, view, coarse, moment, fleet } = this,
      route = leading?.route
    trail.clear()
    if (!route) return
    const size = PX * Math.min(3, Math.max(1, coarse * 0.75)),
      walks = !fleet.ridden,
      colour =
        moment.season !== 'winter' ? 0x8fd0ff : walks ? 0x5b9bff : 0x2f6fe0
    for (const { x, y, u, v, light } of marks(
      route,
      leading.at,
      time / 1000,
      view,
      20 * Math.max(1, coarse * 0.75),
    )) {
      const [px, py] = [x * PX, y * PX],
        at = (along: number, aside: number): [number, number] => [
          px + (u * along - v * aside) * size,
          py + (v * along + u * aside) * size,
        ],
        [tip, back] = [at(3, 0), at(0.5, 0)]
      // Pale blue is hard to see on the grey of pavements.
      if (walks) {
        trail.fillStyle(0x17335c, 0.5 + 0.25 * light)
        const [far, near] = [at(4.5, 0), at(-0.8, 0)]
        for (const hand of [5.2, -5.2]) {
          const [front, end] = [at(-0.9, hand), at(-4.9, hand)]
          trail.fillTriangle(...far, ...front, ...end)
          trail.fillTriangle(...far, ...end, ...near)
        }
      }
      trail.fillStyle(
        colour,
        (walks ? 0.8 : 0.45) + (walks ? 0.2 : 0.35) * light,
      )
      // An arrowhead of two arms.
      for (const hand of [4, -4]) {
        const [front, end] = [at(-1, hand), at(-3.5, hand)]
        trail.fillTriangle(...tip, ...front, ...end)
        trail.fillTriangle(...tip, ...end, ...back)
      }
    }
  }

  /** The fish, and the light that moves with the water of the streams. */
  private drawCurrent(time: number, seconds: number) {
    const { view, current } = this
    current.clear()
    // From far away the strokes are too fine to see.
    if (this.coarse > 1) return
    this.shoals.update(seconds, view, this.gear.biting)
    this.shoals.draw(
      (x, y, w, h, colour, alpha) =>
        current
          .fillStyle(colour, alpha)
          .fillRect(Math.round(x * PX), Math.round(y * PX), w * PX, h * PX),
      view,
    )
    this.toysView.wakes((x, y, w, h, colour, alpha) =>
      current
        .fillStyle(colour, alpha)
        .fillRect(Math.round(x * PX), Math.round(y * PX), w * PX, h * PX),
    )
    this.map.ripples(
      time / 1000,
      view.x,
      view.y,
      view.w,
      view.h,
      (x, y, dx, dy, alpha) => {
        current.fillStyle(0xe6f7fc, alpha * 0.75)
        for (let i = 0; i < 6; i++)
          current.fillRect(
            Math.round((x + dx * i) * PX),
            Math.round((y + dy * i) * PX),
            i === 2 || i === 3 ? 3 : 2,
            1,
          )
      },
    )
  }

  /** All that shines in the dark. */
  private lamps(): Lamp[] {
    const { view, fleet, man } = this,
      { gloom } = this
    if (!gloom) return []
    const lamps = [
      // Under a street lamp, but above what is in view.
      ...this.map.lamps(
        view.x - 100,
        view.y - 50,
        view.w + 200,
        view.h + 150,
        this.coarse <= 2,
      ),
      ...fleet.headlights(),
      ...this.trains.lamps(),
      ...this.highway.lamps(),
      ...this.gates.lamps(),
      ...this.post.lamps(),
      ...this.crews.flatMap((crew) => crew.lamps()),
      ...this.jobsSeen.flatMap(
        (job) => job.lamps?.(performance.now() / 1000) ?? [],
      ),
      ...this.campView.lamps(
        this.camps,
        this.campers(),
        performance.now() / 1000,
      ),
    ]
    for (const [id, walker] of [[null, man], ...this.walkers] as const) {
      if (id === null ? fleet.ridden || this.trip : this.seated.has(id))
        continue
      const gear = id === null ? this.gearSeen : (walker as Guest).gear,
        { child } = id === null ? own.look : this.others.look(id)
      if (gear?.lamp)
        lamps.push(
          ...torchLight(
            walker,
            heldOf(gear.held) === 'torch' &&
              this.handsOf(walker) &&
              !depthAt(this.map, walker.x, walker.y),
            child,
            height(walker),
          ),
        )
      // Without a torch one still sees oneself.
      else if (id === null)
        lamps.push({ x: man.x, y: man.y - 12, size: 34, strength: 0.35 })
      if (gear && this.handsOf(walker))
        lamps.push(
          ...sparklerLight(walker, gear, performance.now() / 1000, child),
        )
    }
    lamps.push(...this.fireworks.lamps(), ...this.eve.lamps(view))
    lamps.push(...this.revellers.lamps(), ...this.party.lamps())
    lamps.push(...this.stationLife.lamps())
    // From far away the lanterns beside them are enough.
    if (this.coarse <= 2)
      for (const who of this.revellers.out)
        if (who.held === 'sparkler')
          lamps.push(...sparklerLight(who, SPARKLER, performance.now() / 1000))
    if (gloom > 0.5) lamps.push(...this.toysView.lamps())
    lamps.push(...this.lanterns.lamps())
    return lamps.map((lamp) => ({
      ...lamp,
      strength: (lamp.strength ?? 1) * gloom,
    }))
  }

  /** What the weather is meant to be now. */
  private forecast(): Weather {
    const { clock, moment } = this
    return weatherAt(clock.steady(), moment.season, clock.chosen, clock.real())
  }

  /** How dark it is, from 0 to 1: at night, and by day in a thunderstorm. */
  private get gloom() {
    return Math.max(this.moment.night, 0.6 * this.weather.storm)
  }

  private inPuddle(x: number, y: number) {
    return (
      this.map.swimmable(x, y) ||
      this.gullies.at(x, y) ||
      (this.weather.wet > 0.3 && this.puddles.at(x, y))
    )
  }

  private drawWeather(delta: number) {
    const { weather, flakes, splashes, view, wetGround } = this,
      seconds = Math.min(0.1, delta / 1000),
      grain = this.steps[0].size / this.cameras.main.zoom,
      pixel = 1 / PX,
      pen =
        (on: GameObjects.Graphics, strength = 1): Pen =>
        (x, y, w, h, colour, alpha) =>
          on
            .fillStyle(colour, alpha * strength)
            .fillRect(this.snap(x), this.snap(y), w * PX, h * PX)
    drift(weather, this.meant, delta / 1000)
    // The start does not wait for them.
    if (this.hidden === undefined && !this.later)
      this.clouds.update(
        cloudiness(this.moment.season, weather, sunAt(this.clock.now()).height),
        view,
        this.clock.real(),
      )
    flakes.clear()
    wetGround.clear()
    this.drawSnow(seconds, grain)
    this.drawPuddles()
    this.foam.clear()
    this.wakes.update(seconds, this.fleet.sailing())
    this.wakes.draw(pixel, pen(this.foam))
    this.lighten()
    // At night the drops only catch a little light.
    const falling = pen(flakes, 1 - 0.45 * this.moment.night)
    splashes.update(seconds, view)
    splashes.drawSpray(pixel, falling)
    for (const layer of this.showers) layer.setVisible(weather.rain > 0)
    if (!weather.rain) return
    if (this.coarse <= 2) splashes.draw(weather.rain, pixel, pen(wetGround))
    const wind = 0.12 + 0.16 * weather.rain + 0.27 * weather.storm
    this.rain.update(seconds, view, grain, wind)
    this.drawRain(grain, wind)
  }

  /** Two pictures that repeat instead of a rectangle for each step of each drop. */
  private drawRain(grain: number, wind: number) {
    const { view, showers } = this,
      kind = steady(this.weather.rain, wind),
      name = `${kind.strength},${kind.wind}`
    if (name !== this.showered) {
      this.showered = name
      showers.forEach((layer, i) => {
        const texture = layer.texture as Textures.CanvasTexture
        texture
          .getContext()
          .putImageData(
            new ImageData(shower(kind.strength, kind.wind, i > 0), TILE, TILE),
            0,
            0,
          )
        texture.refresh()
      })
    }
    this.rain.layers.forEach(({ x, y }, i) =>
      showers[i]
        .setPosition(this.snap(view.x), this.snap(view.y))
        .setSize(view.w * PX + this.coarse, view.h * PX + this.coarse)
        .setTileScale(grain)
        .setTilePosition(Math.round(x), Math.round(y))
        // At night the drops only catch a little light.
        .setAlpha(1 - 0.45 * this.moment.night),
    )
  }

  /** Water on the streets, and what sprays from it under the feet of the player. */
  private drawPuddles() {
    const { weather, filled, man, tread } = this,
      seen = weather.wet > 0 && this.coarse <= 4
    this.drawMoving(seen ? this.puddles.view(this.view, -0.6) : [], filled)
    this.drawMoving(
      this.gullies.view(this.view, this.moment.season, -0.55),
      this.blocked,
    )
    for (const { image } of filled.values())
      image.setAlpha(0.85 * Math.min(1, weather.wet * 1.5))
    const near = this.coarse <= 4
    this.drawMoving(near ? this.tidy.items(this.view, true) : [], this.holes)
    this.drawMoving(near ? this.tidy.items(this.view, false) : [], this.untidy)
    const foot = footOf(man),
      up = jumping(man),
      landed = tread.up && !up
    if (
      !this.fleet.ridden &&
      (landed || (foot && foot !== tread.foot && !up)) &&
      this.inPuddle(man.x, man.y)
    )
      this.splashes.burst(man.x, man.y, landed ? 1 : 0.1)
    this.tread = { foot, up }
  }

  /** Lightning, and the thunder that follows it. */
  private lighten() {
    if (this.weather.storm < 0.4) {
      this.strike = null
      return
    }
    const now = this.clock.real(),
      strike = strikeAt(now)
    // Whoever comes later does not hear the thunder of a stroke long ago.
    if (strike && strike.id !== this.strike?.id && now - strike.at < 1000)
      this.strike = { ...strike, heard: false }
    const last = this.strike
    if (!last || last.heard || now < last.at + thunderAfter(last)) return
    last.heard = true
    const pan = last.u * 1.2 - 0.6
    if (last.far < 0.35) sound.effect('crack', 0.9 - last.far, pan)
    sound.effect('thunder', 1 - 0.6 * last.far, pan)
  }

  /** How bright the lightning is now, from 0 to 1. */
  private get flare() {
    const { strike } = this
    return strike
      ? flashOf(this.clock.real() - strike.at) * (1 - 0.6 * strike.far)
      : 0
  }

  /** Falling snow, and the duller light that comes with it. */
  private drawSnow(seconds: number, grain: number) {
    const { view, flakes, moment } = this,
      snowing = this.weather.snow
    if (!snowing) return
    flakes
      .fillStyle(0x4d6285, 0.2 * snowing * (1 - moment.night))
      .fillRect(view.x * PX, view.y * PX, view.w * PX, view.h * PX)
    this.snow.update(seconds, view, grain)
    this.snow.draw(view, grain, snowing, 1 / PX, (x, y, w, h, colour, alpha) =>
      flakes
        .fillStyle(colour, alpha * (1 - 0.4 * moment.night))
        .fillRect(this.snap(x), this.snap(y), w * PX, h * PX),
    )
  }

  /** Night, street lamps and fireworks. */
  private drawLights(delta: number) {
    const { view, glow, moment } = this,
      { night } = moment,
      { flare } = this
    this.dark.draw(
      view,
      clouded(moment.light, this.weather, flare * 0.6),
      this.lamps(),
    )
    const lit = this.gloom > 0.5
    // On short days the lights may not change so fast that nothing gets drawn.
    const now = performance.now()
    if (!this.gloom) this.lightsAt = undefined
    else if (this.lightsAt === undefined || now > this.nextLights) {
      this.lightsAt = minuteOf(this.clock.now())
      this.nextLights = now + LIGHTS_REST
    }
    const at = this.lightsAt,
      changed = this.map.setNight(night > 0.5, lit, at)
    const { season, advent, thaw } = moment
    this.painter.wear(
      { season, advent, thaw, lit, at, cast: this.shading },
      changed,
    )
    glow.clear()
    // By day the sparks would vanish in the bright snow if they only added light.
    glow.setBlendMode(night > 0.5 ? BlendModes.ADD : BlendModes.NORMAL)
    this.fleet.tick(Math.min(0.1, delta / 1000))
    for (const [colour, strong, lights] of [
      [0x4f9cff, 1, this.fleet.beacons()],
      [
        0xffa21c,
        0.5,
        [
          ...this.crews.flatMap((crew) => crew.beacons()),
          ...this.clearing.beacons(),
          ...this.fleet.ambers(this.clock.real() / 1000),
        ],
      ],
    ] as const)
      for (const [x, y] of lights)
        for (const part of [1, 0.7, 0.4])
          glow
            .fillStyle(colour, (0.07 + 0.1 * night) * strong)
            .fillCircle(x * PX, y * PX, (26 + 30 * night * strong) * part * PX)
    // Here every rocket is lit by somebody.
    this.fireworks.update(Math.min(0.1, delta / 1000), view, 0)
    const brush: Brush = (x, y, size, colour, alpha) =>
      glow
        .fillStyle(colour, alpha)
        .fillRect(
          Math.round((x - size / 2) * PX),
          Math.round((y - size / 2) * PX),
          size * PX,
          size * PX,
        )
    this.fireworks.draw(brush)
    this.santa.draw(brush)
    this.eve.draw(
      brush,
      Math.min(0.1, delta / 1000),
      this.fleet.sleighs(),
      view,
    )
    if (!flare || this.strike!.far > 0.75) return
    drawStrike(
      view,
      this.steps[0].size / this.cameras.main.zoom,
      this.strike!.u,
      this.strike!.id,
      Math.min(1, flare * 1.5),
      (x, y, w, h, colour, alpha) =>
        glow
          .fillStyle(colour, alpha)
          .fillRect(this.snap(x), this.snap(y), w * PX, h * PX),
    )
  }

  /** A loaded game or an admin may have put the player elsewhere, also inside a vehicle. */
  private settle() {
    const { fleet, man } = this
    fleet.freeze(wintry(this.moment.season))
    const { ridden } = fleet
    if (ridden && (man.x !== ridden.x || man.y !== ridden.y)) {
      fleet.abandon()
      this.hud!.help(this.help())
    }
    if (this.trip || fleet.ridden || this.sitting) return
    if (fits(fleet.afoot, man.x, man.y)) return
    const near = fleet.near(man)
    // Nobody gets into a car because it was pushed against them.
    if (
      !near ||
      !(fleet.hired.has(near) || fleet.slides(near) || fleet.joinable(near))
    )
      this.enter()
    // In something that nobody drives, such as a trailer: out beside it.
    // From the middle of the lake it is far to the shore.
    for (let far = 8; !fleet.ridden && far < 4000; far += far < 200 ? 8 : 40)
      for (let turn = 0; turn < 8; turn++) {
        const x = man.x + far * Math.cos((turn * Math.PI) / 4),
          y = man.y + far * Math.sin((turn * Math.PI) / 4)
        if (!fits(fleet, x, y)) continue
        man.x = x
        man.y = y
        return
      }
  }

  /** Where the streets lead, for whoever drives with help. */
  private guide!: Guide
  /** How far the view is ahead of the driven vehicle, in units. */
  private readonly lead = { x: 0, y: 0 }

  /** With help the view looks to where a fast vehicle goes, so that more of the way is seen. */
  private lookAhead(seconds: number) {
    const { driven } = this.fleet,
      { lead, view } = this
    let x = 0,
      y = 0
    if (driven && drivingAid() && !this.look) {
      const fast =
          Math.min(1, Math.abs(driven.speed) / 180) * Math.sign(driven.speed),
        far = Math.min(view.w, view.h) * 0.3 * fast
      x = Math.cos(driven.angle) * far
      y = Math.sin(driven.angle) * far
    }
    const part = 1 - Math.exp(-seconds / 0.7)
    lead.x += (x - lead.x) * part
    lead.y += (y - lead.y) * part
    if (Math.hypot(lead.x, lead.y) < 0.5 && !x && !y) lead.x = lead.y = 0
  }

  private move(x: number, y: number, seconds: number, pace: number) {
    const { fleet, man } = this
    fall(man, seconds)
    if (this.trip || this.camping.asleep || this.sitting || fleet.ridden)
      this.iceWalk.stop()
    if (this.trip) return
    if (this.camping.asleep) {
      const still = Math.hypot(x, y) < 0.15
      if (still) this.settling = false
      if (still || this.settling) return
      this.camping.stop()
    }
    if (this.sitting) {
      const still = Math.hypot(x, y) < 0.15
      if (still) this.settling = false
      if (still || this.settling) return
      this.getUp()
    }
    // Whoever rides along moves with the vehicle; see drawGuests.
    if (fleet.ridden && !fleet.driven) return
    if (!fleet.driven) return this.go(x, y, seconds, pace)
    const { driven } = fleet,
      light = !!(driven.size as Drive).light
    const { steers } = this.eve,
      kind: Kind = KINDS[driven.kind],
      // Only for what has a motor or horses: the rest is slow and turns on the spot.
      aid =
        drivingAid() &&
        !light &&
        !kind.flies &&
        !kind.walked &&
        !kind.pushed &&
        driven.kind !== 'sled',
      feel = aid ? this.guide : undefined
    // The street leads whoever steers roughly along it.
    if (aid && (x || y) && (fleet.down || fleet.road(driven.x, driven.y)))
      [x, y] = this.guide.along(driven.x, driven.y, x, y)
    if (steers) fleet.drive(steers.x, steers.y, seconds)
    else steer(fleet, this.keys, x, y, seconds, feel)
    if (fleet.leave(man)) this.hud!.help(this.help())
    else ({ x: man.x, y: man.y } = fleet.driven)
  }

  /** Does the player need gas and brake now, because the joystick only steers? */
  private get pedalled() {
    return pedalled(this.fleet, this.keys)
  }

  private readonly iceWalk = new IceWalk()

  /** Walks, glides a little on ice, or swims in the lake. */
  private go(x: number, y: number, seconds: number, pace: number) {
    const { fleet, man } = this,
      swam = this.swimming,
      // A horse does not go into the water.
      ground = this.horses.leading ? fleet.sorted() : fleet.stepping()
    this.iceWalk.walk(
      ground,
      this.map.ice(man.x, man.y),
      man,
      x,
      y,
      seconds,
      swam ? pace * SLOW : pace,
    )
    if (this.swimming === swam) return
    if (!swam) {
      // Nobody jumps out of the water, and what is in the hand goes into the bag.
      man.air = 0
      this.gear.stop()
      sound.effect('splash', 0.8)
      this.splashes.burst(man.x, man.y, 1)
    }
    this.hud!.help(this.help())
  }

  /** Is the player in the water of the lake? Others see it by the place, too. */
  private get swimming() {
    return (
      !this.fleet.ridden &&
      !this.trip &&
      this.map.swimmable(this.man.x, this.man.y)
    )
  }

  /** Does one of the things that can be done at a camp. */
  private deed(n: number) {
    // Whoever still walks lies down all the same.
    this.settling = true
    this.gear.stop()
    this.deeds[n]?.run()
  }

  /** What can be done here at a camp, and for beer. */
  private get deeds() {
    if (this.swimming) return []
    return [
      ...this.camping.deeds(),
      ...(this.handsFree ? this.gathering.deeds() : []),
      ...(this.handsFree ? this.farmhand.deeds(this.man) : []),
      ...(this.handsFree && !this.farmhand.carried
        ? this.yard.deeds(this.man)
        : []),
      ...(this.handsFree ? this.poems.deeds(this.man) : []),
      ...(this.handsFree ? this.patch.deeds(this.man) : []),
    ]
  }

  /** What others see the player do. */
  private get doing() {
    return this.camping.pose ?? (this.brewing.busy ? POSES.brew : undefined)
  }

  /** The buttons do the same as the keys. */
  private offer() {
    if (this.brewing.busy) return this.hud!.actions(this.brewing.actions())
    if (this.camping.busy) return this.offerCamp()
    if (this.trip) return this.offerExit(this.trip)
    const { fleet, man } = this,
      list: Action[] = [],
      { coupling } = fleet,
      slip = this.freight.slip(man)
    if (slip)
      list.push({
        label: slip.label,
        key: 'F',
        button: 'L1',
        run: () => this.couple(),
      })
    else if (coupling)
      list.push({
        label: COUPLING[coupling],
        key: 'F',
        button: 'L1',
        run: () => this.couple(),
      })
    if (this.pushes)
      for (const deed of this.barrows.deeds(man))
        list.push({
          label: deed.label,
          key: deed.key,
          button: deed.key === 'T' ? 'A' : 'L1',
          run: () => deed.run(),
        })
    for (const deed of this.cargo.deeds())
      list.push({ ...deed, key: 'F', button: 'L1' })
    const { arm } = this.cargo
    if (arm) list.push({ ...arm, key: 'G', button: 'A' })
    if (fleet.walkable)
      list.push({
        label: 'Nach hinten',
        key: 'F',
        button: 'A',
        run: () => this.liveIn(true),
      })
    const { flight } = fleet
    list.push(
      ...controlsOf(fleet, {
        lever: () => this.lever(),
        horn: () => this.horn(),
        jump: () => this.jump(),
      }),
    )
    if (!fleet.ridden && this.play.asking)
      for (const yes of [true, false])
        list.push({
          label: yes ? 'Mache ich' : 'Nicht jetzt',
          button: yes ? 'A' : 'B',
          elsewhere: true,
          run: () => this.play.answer(yes),
        })
    else if (!fleet.ridden && !this.sitting && !this.swimming)
      list.push({ ...JUMP, run: () => this.jump() })
    if (!fleet.ridden && !this.sitting) list.push(RUN)
    // On foot the first thing to do is on A, as on the key E; the next follow.
    const free = () =>
      (['A', 'R1', 'L1'] as const).find((name) =>
        list.every(({ button }) => button !== name),
      ) ?? 'B'
    // Before getting in: whoever does a job has just parked beside it.
    const { deed } = this.jobs
    if (deed && !this.sitting)
      list.push({ label: deed.label, button: free(), run: () => deed.run() })
    const chore = this.handsFree && this.tidy.deed(man)
    if (chore && free() !== 'B') list.push({ ...chore, button: free() })
    if (this.harvest.deliverable)
      list.push({
        label: 'Abladen',
        button: free(),
        run: () => this.harvest.deliver(),
      })
    const { driven } = fleet,
      boat = !!driven && groupOf(driven.kind) === 'boat'
    if (this.handsFree && this.hatch.near(man))
      list.push({
        label: 'Luke öffnen',
        button: free(),
        run: () => this.test(),
      })
    if (!fleet.ridden || boat)
      for (const deed of this.hideout.deeds(
        man,
        boat,
        wintry(this.moment.season),
        () => this.dive(),
        () => sound.effect('bubble'),
      ))
        if (free() !== 'B') list.push({ ...deed, button: free() })
    if (!fleet.ridden && this.trains.boards(man))
      list.push({
        label: 'Einsteigen',
        button: free(),
        run: () => this.board(),
      })
    const horseDeeds =
      this.sitting || this.swimming ? [] : this.horses.deeds(man)
    // With a horse in hand that comes first; else getting in does.
    const horseFirst = () => {
      if (horseDeeds.length)
        list.push({ ...horseDeeds[0], button: free(), run: () => this.tend() })
    }
    if (this.horses.leading) horseFirst()
    const loading = this.loadings(),
      load = (first: boolean) => {
        for (const deed of loading)
          if (deed.first === first && free() !== 'B')
            list.push({
              label: deed.label,
              button: free(),
              run: () => this.stow(deed),
            })
      }
    load(true)
    const ride = this.rideable
    if (ride) {
      list.push({
        label: 'Mitfahren',
        button: free(),
        run: () => this.rideAlong(ride),
      })
      if (free() !== 'B')
        list.push({
          label: 'Fahren',
          button: free(),
          run: () => this.getIn(),
        })
    } else if (
      !this.sitting &&
      !fleet.flying &&
      (fleet.ridden || fleet.near(man) || this.regular)
    )
      list.push({
        label: this.verb(),
        // R1 has no room for a long word next to R2.
        button: fleet.ridden ? 'B' : deed ? 'L1' : free(),
        key: fleet.ridden ? 'E' : undefined,
        run: () => (fleet.ridden ? this.getOut() : this.getIn()),
      })
    if (this.chauffeurs.inside)
      list.push({
        label: 'Wohin?',
        key: 'F',
        button: 'A',
        run: () => this.askWhere(),
      })
    const stop = this.busStop
    if (!stop) this.closeBoard?.()
    if (stop && free() !== 'B')
      list.push({
        label: 'Fahrplan',
        button: free(),
        run: () => {
          this.closeBoard?.()
          this.closeBoard = showBoard(stop.name, () =>
            this.buses.servedAt(stop),
          )
        },
      })
    const ball = this.handsFree ? this.football.near(man) : undefined
    if (ball && free() !== 'B')
      list.push({
        label: 'Schießen',
        button: free(),
        run: () => this.football.shoot(man, performance.now()),
      })
    if (ball?.id === this.ownBall && free() !== 'B')
      list.push({
        label: 'Aufheben',
        button: free(),
        run: () => this.takeBall(),
      })
    const door = this.home
    if (door && free() !== 'B')
      list.push({
        // R1 has no room for a longer word next to R2.
        label: 'Hinein',
        button: free(),
        run: () => this.moveInto(door),
      })
    if (!this.horses.leading) horseFirst()
    load(false)
    if (!fleet.ridden)
      this.deeds.forEach(({ label }, n) => {
        const button = free()
        if (button !== 'B')
          list.push({ label, button, run: () => this.deed(n) })
      })
    if (this.atCocoaHut && free() !== 'B')
      list.push({
        label: 'Kakao kaufen',
        button: free(),
        run: () => this.play.browse(this.play.browsing ? null : 'lake'),
      })
    const sports = this.atSports
    if (sports && free() !== 'B')
      list.push({
        label: sports === 'tickets' ? 'Karte kaufen' : 'Kaufen',
        button: free(),
        run: () => this.play.browse(this.play.browsing ? null : sports),
      })
    if (this.atTunnelKiosk && free() !== 'B')
      list.push({
        label: 'Kaufen',
        button: free(),
        run: () => this.play.browse(this.play.browsing ? null : 'tunnel'),
      })
    const stall = this.atFeast
    if (stall && free() !== 'B')
      list.push({
        label: 'Kaufen',
        button: free(),
        run: () => this.play.browse(this.play.browsing ? null : stall),
      })
    const market = this.atMarket
    if (market && free() !== 'B')
      list.push({
        label: market === 'flowers' ? 'Blumen kaufen' : 'Obst kaufen',
        button: free(),
        run: () => this.play.browse(this.play.browsing ? null : market),
      })
    if (this.atPizzeria && free() !== 'B')
      list.push({
        label: 'Pizza kaufen',
        button: free(),
        run: () => this.play.browse(this.play.browsing ? null : 'pizza'),
      })
    if (this.sitting) {
      const { pastime } = this
      list.push({
        label: this.ride ? 'Absteigen' : 'Aufstehen',
        button: free(),
        run: () => this.getUp(),
      })
      if (!this.ride && free() !== 'B')
        list.push({
          label: pastime.reading ? 'Weglegen' : 'Lesen',
          button: free(),
          run: () => pastime.toggle(),
        })
    }
    const seat = this.sitting ? undefined : this.seat
    if (seat && free() !== 'B') {
      const ride = this.playground.seatAt(seat)?.ride
      list.push({
        label: ride ? PLAYS[ride] : 'Hinsetzen',
        button: free(),
        run: () => this.sit(),
      })
    }
    if (
      !fleet.ridden &&
      !this.swimming &&
      free() !== 'B' &&
      this.life.pettable(man)
    )
      list.push({
        label: 'Streicheln',
        button: free(),
        run: () => this.pet(),
      })
    if (!fleet.ridden && !this.lucky && free() !== 'B') {
      const sweep = this.crafts.sweepNear(man)
      if (sweep)
        list.push({
          label: 'Grüßen',
          button: free(),
          run: () => this.greet(sweep),
        })
    }
    if (horseDeeds.length > 1 && free() !== 'B')
      list.push({
        ...horseDeeds[1],
        button: free(),
        run: () => this.tend(1),
      })
    const poster = this.legible
    if (!poster) this.closePoster?.()
    if (poster && free() !== 'B')
      list.push({
        label: 'Ansehen',
        button: free(),
        run: () => {
          this.closePoster?.()
          const { occasion } = this
          this.closePoster =
            poster.name === occasion?.feast.name
              ? showFeast(occasion, () => this.leadTo(occasion))
              : showPoster(poster.name)
        },
      })
    if (free() !== 'B' && this.flower)
      list.push({
        label: 'Pflücken',
        button: free(),
        run: () => this.pickFlower(),
      })
    if (free() !== 'B' && this.handsFree && this.gathering.inHand)
      list.push({
        label: 'Hinstellen',
        button: free(),
        run: () => this.gathering.putDown(),
      })
    if (
      free() !== 'B' &&
      this.handsFree &&
      this.gear.held === 'scoop' &&
      !this.gear.on &&
      this.tools.snowman
    )
      list.push({
        label: 'Schneemann',
        button: free(),
        run: () => this.tools.build(),
      })
    const device = this.handsFree && this.deviceLabel
    if (device)
      list.push({
        label: device,
        key: 'T',
        button: 'L2',
        run: () => this.useGear(),
      })
    // It stands first, because the controller gives L1 to the last that asks for it.
    if (this.handsFree && this.gear.held)
      list.unshift({
        label: 'Wegstecken',
        key: 'G',
        button: 'L1',
        run: () => this.putAway(),
      })
    // The stick alone flies a helicopter.
    // So does it lead a wheelbarrow.
    this.hud!.actions(list, !!fleet.driven && !flight && !this.pushes)
  }

  /** While sleeping, roasting or cooking there is nothing else to do. */
  private offerCamp() {
    const { camping } = this,
      stop = { button: 'B', run: () => camping.stop() } as const
    this.hud!.actions(
      camping.asleep
        ? [{ ...stop, label: 'Aufstehen', button: 'A', key: 'E' }]
        : camping.food
          ? [
              { label: 'Rösten', button: 'A', elsewhere: true, run: () => {} },
              { ...stop, label: 'Abbrechen', elsewhere: true },
            ]
          : [{ ...stop, label: 'Abbrechen', key: 'E' }],
    )
  }

  private openCamp() {
    if (this.brewing.busy) return
    if (
      !this.fleet.ridden &&
      !this.trip &&
      !this.sitting &&
      !this.swimming &&
      !this.scene.isSleeping()
    )
      this.camping.open()
    else this.play.tell('Zum Zelten musst du draußen zu Fuß unterwegs sein.')
  }

  /** Is this point free for a camp: no road, water, track, field or doorstep? */
  private campable(x: number, y: number) {
    const { map, fleet, fields } = this
    return (
      !fleet.blocked(x, y) && fields.at(x, y).soil === 'none' && soft(map, x, y)
    )
  }

  private *campsOfOthers() {
    for (const { camp } of this.walkers.values()) if (camp) yield camp
  }

  /** Tells the map where the camps are, if that has changed. */
  private knowCamps() {
    const { own } = this.camping
    this.camps = new Map()
    if (own) this.camps.set('', own)
    for (const [id, { camp }] of this.walkers)
      if (camp) this.camps.set(`${id}`, camp)
    const known = [...this.camps.values()]
      .map(({ x, y, keg }) => `${x},${y},${!!keg}`)
      .join()
    if (known === this.campsKnown) return
    this.campsKnown = known
    this.map.setCamps([...this.camps.values()])
  }

  /** Everybody who does something at a camp. */
  private campers() {
    const { camping, man } = this,
      { doing } = this,
      campers = new Map<string, Camper>()
    if (doing)
      campers.set('', {
        man,
        look: own.look,
        pose: doing,
        food: camping.food,
      })
    for (const [id, guest] of this.walkers)
      if (guest.pose && !guest.inside)
        campers.set(`${id}`, {
          man: guest,
          look: this.others.look(id),
          pose: guest.pose,
        })
    return campers
  }

  /** Trees fall and grow again; the map is only told when one has changed. */
  private knowTrees() {
    const { version } = this.marks,
      now = performance.now()
    if (version === this.trees.version && now < this.trees.next) return
    this.trees = { version, next: now + 1000 }
    const stages = new Map<string, Stage>()
    let changed = false
    for (const mark of this.marks.all()) {
      if (mark.kind !== 'felled') continue
      const tree = this.fellable.get(`${mark.x},${mark.y}`),
        stage = stageAt(this.marks.age(mark))
      if (!tree || stage === 'grown') continue
      const [, x, y] = tree
      stages.set(`${x},${y}`, stage)
      changed ||= this.map.stage(x, y) !== stage
    }
    if (!changed && stages.size === this.felled) return
    this.felled = stages.size
    this.painter.regrow(stages, this.map.setStages(stages))
    this.placed.next = 0
  }

  /** The beer on the counter of the brewery is below its roof. */
  private roofed(x: number, y: number) {
    const b = this.barn
    return (
      !!b &&
      x > b.x * M &&
      x < (b.x + b.w) * M &&
      y > b.y * M &&
      y < (b.y + b.h) * M
    )
  }

  private drawMarks() {
    const { view, map } = this
    this.drawMoving(
      this.marksView
        .items(
          this.marks,
          this.moment.season,
          (x, y) =>
            x > view.x - 90 &&
            x < view.x + view.w + 90 &&
            y > view.y - 30 &&
            y < view.y + view.h + 90 &&
            !this.roofed(x, y),
          (x, y) => {
            const tree = this.fellable.get(`${x},${y}`)
            return tree ? map.whole(tree[0], tree[1], tree[2]) : null
          },
        )
        .concat(
          this.barrows.garden
            .filter(
              ({ x, y }) =>
                x > view.x - 30 &&
                x < view.x + view.w + 30 &&
                y > view.y - 30 &&
                y < view.y + view.h + 30,
            )
            .map((heap) => heapItem(heap, heap.x, heap.y, 'leaves', RAKED)),
        )
        .concat(
          this.cargo.items(
            (x, y) =>
              x > view.x - 40 &&
              x < view.x + view.w + 40 &&
              y > view.y - 30 &&
              y < view.y + view.h + 90,
            performance.now() + 4,
          ),
        ),
      this.marked,
    )
  }

  /** The toys in the water and the lines of the race. */
  private drawToys(time: number) {
    const { afloat, toys, toysView, view } = this
    toys.update()
    this.drawMoving(
      this.coarse <= 2 ? toysView.items(view, time, this.gloom > 0.5) : [],
      afloat,
    )
    for (const [id, seen] of toysView.faint)
      afloat.get(id)?.image.setAlpha(seen)
  }

  private drawLanterns(time: number) {
    const { lanterns, skyward } = this
    this.drawMoving(lanterns.items(this.view, time), skyward)
    for (const [id, seen] of lanterns.faint)
      skyward.get(id)?.image.setAlpha(seen)
  }

  private pickToy(kind: ToyKind) {
    this.closeToys?.()
    this.closeToys = chooseToy(
      kind,
      this.toy[kind],
      (n) => (this.toy[kind] = n),
    )
  }

  private setAfloat(kind: ToyKind, man: Standing) {
    const at = reachOf(
        (x, y) => this.map.openWater(x, y),
        man,
        AHEAD[man.side],
      ),
      // A little to the side each time, so that each toy takes a way of its own.
      stir = (v: number) => Math.round((v + Math.random() * 4 - 2) * 10) / 10
    if (
      at &&
      this.toys.launch(this.toy[kind], { x: stir(at.x), y: stir(at.y) })
    )
      sound.effect('plop')
    else
      this.play.say(
        at
          ? 'Hier steht das Wasser still. Geh an einen Bach, zum Beispiel an den Mühlbach.'
          : 'Stell dich ans Ufer eines Bachs und schau zum Wasser.',
      )
  }

  /** The number of the player's own football. */
  private get ownBall() {
    return session.account?.id ?? 1
  }

  /** The footballs in the village, and what is heard of them. */
  private playFootball() {
    const loud = ({ x, y }: Ball) =>
      1 - Math.hypot(x - this.man.x, y - this.man.y) / 400
    return new Football(
      this.map.world,
      {
        ground: this.fleet,
        walls: this.map,
        tell: (kick) => this.online?.kick(kick),
        kicked: (ball, hard) => {
          if (loud(ball) > 0)
            sound.effect(hard ? 'shot' : 'dribble', loud(ball))
        },
        bounced: (ball, speed) => {
          if (loud(ball) > 0 && speed > 40)
            sound.effect('dribble', loud(ball) * Math.min(1, speed / 200))
        },
        scored: (ball) => {
          if (loud(ball) <= 0) return
          sound.effect('cheer', loud(ball))
          const name =
            ball.by === ME || ball.by === null
              ? undefined
              : this.others.name(ball.by)
          this.play.say(
            `${name ? `Tor für ${name}!` : 'Tor!'} Gleich liegt der Ball am Elfmeterpunkt.`,
          )
        },
      },
      performance.now(),
    )
  }

  /** The snowballs in the air, and what is heard and said of them. */
  private playSnowballs() {
    const loud = ({ x, y }: { x: number; y: number }) =>
        1 - Math.hypot(x - this.man.x, y - this.man.y) / 400,
      play = (effect: 'swish' | 'poof', at: { x: number; y: number }) => {
        if (loud(at) > 0) sound.effect(effect, loud(at))
      }
    return new Snowballs({
      wall: (x, y) =>
        this.map.built(x, y) ||
        // Vehicles, but neither fences nor water.
        (!this.map.blocked(x, y) && this.fleet.blocked(x, y)),
      targets: () => this.targets(),
      tell: (toss) => this.online?.toss(toss),
      thrown: (ball) => play('swish', ball),
      burst: (ball, hit) => {
        play('poof', ball)
        if (hit?.body instanceof Passer) hit.body.struck()
        else if (hit?.body instanceof Creature) hit.body.say('Hömma!', 2)
        const { walkers, others } = this,
          nameOf = (body: object | null) => {
            for (const [id, guest] of walkers)
              if (guest === body) return others.name(id)
            return undefined
          }
        if (hit?.kind === 'me' && ball.kind === 'player')
          this.play.say(
            `${nameOf(ball.by) ?? 'Jemand'} hat dich mit einem Schneeball getroffen!`,
          )
        if (hit?.kind === 'player' && ball.kind === 'me')
          this.play.say(
            `Treffer! Du hast ${nameOf(hit.body) ?? 'jemanden'} erwischt.`,
          )
      },
    })
  }

  /** Everybody outdoors whom a snowball can hit. */
  private targets(): Target[] {
    const list: Target[] = []
    if (!this.fleet.ridden && !this.trip && !this.inside)
      list.push({ body: this.man, kind: 'me' })
    for (const [id, guest] of this.walkers)
      if (!this.seated.has(id) && !guest.inside && guest.pose !== POSES.sleep)
        list.push({ body: guest, kind: 'player' })
    for (const who of this.life.creatures)
      if (
        !who.gone &&
        (who instanceof Passer ||
          who instanceof Courier ||
          who instanceof Resident ||
          who instanceof Reveller ||
          who instanceof FeastGuest)
      )
        list.push({
          body: who,
          kind: 'villager',
          answers: who instanceof Passer && !who.busy,
        })
    return list
  }

  /** Can the player reach into the snow from here? */
  private get snowHere() {
    const { streets, snowNear, man, map } = this,
      now = performance.now()
    // There are streets with snow only while it lies in the village.
    if (!streets) return false
    if (now < snowNear.next) return snowNear.is
    snowNear.next = now + 150
    snowNear.is = [
      [0, 0],
      [-12, 0],
      [12, 0],
      [0, -12],
      [0, 12],
    ].some(([a, b]) => {
      const x = man.x + a,
        y = man.y + b,
        ground = groundAt(map, x, y)
      return (
        ground === Ground.Snow ||
        (ground === Ground.Street &&
          streets.bareAt(x, y, this.coarse)?.(0, 0) === false)
      )
    })
    return snowNear.is
  }

  /** What the button for the device says. Empty hands reach into the snow. */
  private get deviceLabel() {
    const { gear } = this
    return (
      gear.label(this.moment.night > 0.1) ??
      (gear.bare && this.snowHere ? FORM_ONE : null)
    )
  }

  private putBall(man: Standing) {
    if (!this.football.putDown(this.ownBall, man, performance.now())) {
      this.play.say('Hier ist zu wenig Platz für den Ball.')
      return
    }
    // It is on the ground now.
    this.play.hold(null)
  }

  private takeBall() {
    this.football.pickUp(this.ownBall)
    this.play.hold('football')
  }

  /** The job of the player and what else has happened in the village. */
  private get jobsSeen() {
    return [...this.jobs.shown, ...this.troubles.shown]
  }

  /** What belongs to them, as far as it is in view. */
  private jobItems(time: number) {
    const { view, jobsSeen, helpCalls, man } = this
    return [
      ...jobsSeen.flatMap((job) => job.items?.(time) ?? []),
      ...helpCalls.flatMap((call) => call.items()),
      ...this.farmhand.items(man),
    ].filter(
      ({ x, y, c }) =>
        x < view.x + view.w + MARGIN &&
        y < view.y + view.h + MARGIN &&
        x + c.w > view.x - MARGIN &&
        y + c.h > view.y - MARGIN,
    )
  }

  private drawCamps(time: number) {
    const { view, camps, heard, man } = this,
      campers = this.campers()
    this.drawMoving(
      this.campView
        .items(camps, campers, time)
        .filter(
          ({ x, y, c }) =>
            x < view.x + view.w + MARGIN &&
            y < view.y + view.h + MARGIN &&
            x + c.w > view.x - MARGIN &&
            y + c.h > view.y - MARGIN,
        ),
      this.campShown,
    )
    // The nearest of each is heard, up to 30 metres away.
    const loud = (places: Iterable<{ x: number; y: number }>) =>
        Math.max(
          0,
          ...[...places].map(
            ({ x, y }) => 1 - Math.hypot(x - man.x, y - man.y) / 240,
          ),
        ),
      fires = [...camps.values()].filter(({ fire }) => fire),
      guitars = [...campers.values()].filter((c) => c.pose === POSES.guitar)
    if (time > heard.fire) {
      sound.effect('crackle', loud(fires))
      heard.fire = time + 0.25 + Math.random() * 0.5
    }
    if (time > heard.guitar) {
      sound.effect('strum', loud(guitars.map((c) => c.man)))
      heard.guitar = time + 0.7
    }
  }

  private verb() {
    const { fleet, man, regular } = this
    return verbFor(
      fleet,
      (fleet.ridden ??
        (regular ? fleet.regulars.get(regular.name) : fleet.near(man)))!,
    )
  }

  /** Out on the lake there is nothing to step on. */
  private getOut() {
    if (this.fleet.adrift)
      this.play.say(
        'Hier ist kein Land. Fahr ans Ufer oder an den Steg, um auszusteigen.',
      )
    else if (this.fleet.down)
      this.play.say('Im Tunnel kannst du nicht aussteigen. Fahr erst hinaus.')
    else if (this.fleet.chauffeured) this.chauffeurs.getOut()
    else this.fleet.stop()
  }

  /** The taxi, the bus or the carriage right here in which a villager could take the player along. */
  private get rideable(): Vehicle | undefined {
    const { fleet, man } = this
    if (fleet.ridden || this.trip || this.sitting || this.regular)
      return undefined
    const near = fleet.near(man)
    return near && this.chauffeurs.takes(near) ? near : undefined
  }

  private rideAlong(v: Vehicle) {
    if (this.horses.leading)
      return this.play.say('Das Pferd kann nicht mitfahren.')
    this.chauffeurs.ask(v)
  }

  /** What can fly takes off or lands instead. */
  private jump() {
    if (this.fleet.flight) this.fleet.lift()
    else if (this.fleet.driven) this.fleet.jump()
    else if (this.handsFree) jump(this.man)
  }

  private lever() {
    if (this.fleet.pullLever()) sound.effect('couple')
  }

  /** Nobody uses a device while driving, sitting or swimming. */
  private get handsFree() {
    return (
      !this.fleet.ridden &&
      !this.trip &&
      !this.sitting &&
      !this.swimming &&
      !this.camping.busy &&
      !this.brewing.busy
    )
  }

  /** What others see in the player's hands. */
  private get gearSeen() {
    return this.fleet.ridden || this.trip || this.doing || this.swimming
      ? undefined
      : this.gear.seen
  }

  private handsOf({ x, y }: Walker) {
    return !seatAt(this.map.seats, x, y)
  }

  /** Whoever stood on the ice when it melted stands on the shore now. */
  private melt() {
    const { fleet, man, map } = this
    // There is nothing left to slide on.
    if (fleet.driven?.kind === 'sled') fleet.abandon()
    const shore = map.ashore(man.x, man.y)
    if (!shore) return
    if (fleet.driven?.kind === 'iceskates') {
      Object.assign(fleet.driven, shore, { speed: 0 })
      fleet.stop()
      fleet.leave(man)
    }
    // Whoever flies over it stays in the air.
    if (fleet.ridden) return
    Object.assign(man, shore, { step: 0 })
  }

  /** Puts what is in the bag under the player's feet. */
  private rideOff(what: Pocket) {
    if (this.trip) return
    const { fleet, man, map } = this,
      ice = map.ice(man.x, man.y)
    if (what === 'sled' && this.moment.season !== 'winter') {
      this.play.say(
        'Zum Rodeln braucht es Schnee. Warte, bis es wieder schneit.',
      )
      return
    }
    if (what !== 'sled' && ice !== (what === 'iceskates')) {
      this.play.say(
        ice
          ? 'Auf dem Eis rutschst du damit weg. Nimm die Schlittschuhe.'
          : 'Die Schlittschuhe sind für das Eis. Im Winter ist der See zugefroren.',
      )
      return
    }
    if (!fleet.unpack(what, man)) {
      this.play.say('Hier ist zu wenig Platz. Geh ein paar Schritte weiter.')
      return
    }
    man.air = 0
    this.hud!.help(this.help())
    if (what === 'sled' && slopeAt(map, man.x, man.y).steep < 0.03)
      this.play.say(
        'Hier ist es zu flach. Der beste Hang ist am Mühlhauser Berg, auf der Karte unter „Rodelhang“.',
      )
  }

  /** What is in the bag can have a button beside the map. */
  private offerQuick() {
    const { gear, fleet, play } = this
    this.removeQuick = SHOWN.map((device) =>
      addHandy({
        id: device,
        label: NAMES[device],
        picture: () => copy(icon(device), 1),
        on: () => gear.held === device,
        run: () => {
          if (!(POCKETS as readonly string[]).includes(device))
            return play.hold(gear.held === device ? null : device)
          // One tap to ride off, and one to pack it up again.
          if (fleet.unpacked) return this.useGear()
          play.hold(device)
          this.useGear()
        },
      }),
    )
  }

  private grip() {
    if (this.pushes)
      return this.barrows
        .deeds(this.man)
        .find(({ key }) => key === 'T')
        ?.run()
    this.gripping = true
    this.useGear()
  }

  private readonly letGo = () => {
    this.gripping = false
  }

  /** Puts what is in hand back into the bag. */
  private putAway() {
    this.gear.putAway()
    this.closeToys?.()
    this.play.hold(null)
    sound.effect('swish')
  }

  private useGear() {
    // The same key packs it up again.
    if (this.fleet.unpacked) this.fleet.stop()
    if (this.handsFree) {
      if (this.deviceLabel === FORM_ONE) this.play.hold('snowball')
      this.gear.use(this.man)
    } else if (this.swimming && this.gear.held)
      this.play.say('Beim Schwimmen geht das nicht. Schwimm erst ans Ufer.')
  }

  /** Puts what the camera sees into the album. */
  private photograph() {
    const { man, view, life } = this,
      zoom = this.cameras.main.zoom * PX,
      part = frameOf(man, view),
      seen = life.creatures.filter(
        ({ x, y, gone }) =>
          !gone &&
          x > part.x &&
          x < part.x + part.w &&
          y > part.y + 4 &&
          y < part.y + part.h + 6,
      ),
      text = caption(
        seen.map((one) => one.look()),
        this.map.called(man.x, man.y),
      )
    this.shooting = true
    this.game.renderer.snapshotArea(
      Math.round((part.x - view.x) * zoom),
      Math.round((part.y - view.y) * zoom),
      Math.round(part.w * zoom),
      Math.round(part.h * zoom),
      (image) => {
        this.shooting = false
        // Only now, or the flash would be in the picture.
        this.cameras.main.flash(140, 255, 255, 255)
        if (!(image instanceof HTMLImageElement)) return
        const canvas = document.createElement('canvas')
        canvas.width = part.w * 4
        canvas.height = part.h * 4
        const g = canvas.getContext('2d')!
        g.imageSmoothingEnabled = false
        g.drawImage(image, 0, 0, canvas.width, canvas.height)
        this.play.photographed({
          at: this.clock.now().getTime(),
          text,
          src: canvas.toDataURL('image/jpeg', 0.85),
        })
      },
    )
  }

  /** Sends a rocket up from somebody's hand, if it can be seen from here. */
  private launch(man: Walker, look: Look) {
    const [dx, dy] = tipOf('fuse', man.side, look.child),
      x = man.x + dx,
      y = man.y + dy - height(man)
    if (this.inSight(x, y)) this.fireworks.launch(x, y, this.view)
  }

  /** Can a rocket that starts here be seen? */
  private inSight(x: number, y: number) {
    const { view } = this
    return (
      x > view.x - 60 &&
      x < view.x + view.w + 60 &&
      y > view.y - 60 &&
      y < view.y + view.h + 160
    )
  }

  /** Kites, lines, rings and sparks, and what the player looks through. */
  private drawGear(time: number, seconds: number) {
    const { gear, man, fleet, lines, sparks, lens } = this,
      holders = new Map<string, Holder>(),
      brush =
        (g: GameObjects.Graphics): Paint =>
        (x, y, w, h, colour, alpha) =>
          g
            .fillStyle(colour, alpha)
            .fillRect(this.snap(x), this.snap(y), w * PX, h * PX),
      water = (x: number, y: number) => this.map.openWater(x, y),
      up = (walker: Walker) => ({ ...walker, y: walker.y - height(walker) })
    for (const id of this.fuses.out(this.walkers))
      this.launch(this.walkers.get(id)!, this.others.look(id))
    lines.clear()
    sparks.clear()
    if (!fleet.ridden && this.gearSeen && gear.seen)
      holders.set('', {
        man: up(man),
        gear: gear.seen,
        float: gear.float,
        biting: gear.biting,
        cutting: this.cutting(gear.seen, man),
        child: own.look.child,
      })
    for (const [id, guest] of this.walkers)
      if (guest.gear?.on && !this.seated.has(id) && this.handsOf(guest))
        holders.set(`${id}`, {
          man: up(guest),
          gear: guest.gear,
          float:
            heldOf(guest.gear.held) === 'rod' ? castAt(water, guest) : null,
          cutting: this.cutting(guest.gear, guest),
          child: this.others.look(id).child,
        })
    if (this.coarse <= 2)
      this.revellers.out.forEach((who, i) => {
        if (who.held === 'sparkler')
          holders.set(`reveller${i}`, { man: who, gear: SPARKLER })
      })
    for (const { x, y } of this.revellers.burning())
      fuseAt(x, y, time, brush(sparks))
    for (const { x, y, strength } of this.revellers.fountains()) {
      fountainAt(x, y, strength, time, brush(sparks))
      if (time > this.sprayed) {
        const far = Math.hypot(x - man.x, y - man.y)
        sound.effect('sizzle', Math.max(0, 1 - far / 300))
        this.sprayed = time + 0.07
      }
    }
    this.drawMoving(
      this.gearEffects.draw(
        holders,
        this.view,
        time,
        seconds,
        brush(lines),
        brush(sparks),
      ),
      this.aloft,
    )
    for (const job of this.jobsSeen) job.paint?.(brush(lines), time)
    this.trains.smoke(this.view, brush(lines))
    paintPuffs(this.snowballs, brush(lines))
    this.hearSaws(holders, time)
    if (this.gloom > 0.5) this.toysView.flames(brush(sparks), time)
    if (gear.on && gear.held === 'sparkler' && time > this.sizzled) {
      sound.effect('sizzle')
      this.sizzled = time + 0.07
    }
    if (gear.held === 'camera' && this.handsFree) this.drawFrame(brush(sparks))
    if (gear.looking && !lens) {
      this.lens = document.createElement('div')
      this.lens.className = 'lens'
      // Above the picture and below everything that is written on it.
      document.getElementById('game')!.after(this.lens)
    } else if (!gear.looking && lens) {
      lens.remove()
      this.lens = undefined
    }
  }

  /** Is somebody's running saw in a tree or a trunk? */
  private cutting({ held, on }: GearSeen, man: Walker) {
    return !!on && heldOf(held) === 'saw' && !!this.tools.target(man)
  }

  /** The nearest running saw can be heard. */
  private hearSaws(holders: Map<string, Holder>, time: number) {
    if (time < this.sawed) return
    let loud = 0
    for (const { man, gear } of holders.values())
      if (gear.on && heldOf(gear.held) === 'saw')
        loud = Math.max(
          loud,
          1 - Math.hypot(man.x - this.man.x, man.y - this.man.y) / FAR_SAW,
        )
    if (!loud) return
    sound.effect('saw', loud)
    this.sawed = time + 0.13
  }

  /** The corners around what the camera would take. */
  private drawFrame(paint: Paint) {
    const { x, y, w, h } = frameOf(this.man, this.view),
      long = 9 * this.coarse,
      thick = this.coarse
    for (const right of [0, 1])
      for (const low of [0, 1]) {
        const a = right ? x + w : x - thick,
          b = low ? y + h : y - thick
        paint(right ? a - long + thick : a, b, long, thick, 0xffffff, 0.9)
        paint(a, low ? b - long + thick : b, thick, long, 0xffffff, 0.9)
      }
  }

  /** Tells the others where the player is and what they do; `now` does not wait. */
  private tellOthers(now = false) {
    const { driven } = this.fleet
    this.online?.send(
      {
        ...this.man,
        ride: this.fleet.ride,
        drives: driven ? groupOf(driven.kind) : undefined,
        gear: this.gearSeen,
        camp: this.camping.own,
        pose: this.doing ?? this.pastime.pose,
        jump: jumping(this.man) || undefined,
        aboard: this.fleet.aboard,
        horses: this.horses.news,
        freight: this.freightNews,
      },
      now,
    )
  }

  /** What the others see of trailers, forklifts and the wheelbarrow. */
  private get freightNews() {
    const { news } = this.freight,
      more = [...this.cargo.news, ...this.barrows.news]
    return more.length
      ? // The server takes three at most.
        { ...news, loads: [...more, ...(news?.loads ?? [])].slice(0, 3) }
      : news
  }

  private horn() {
    this.ears.horn(this.fleet.driven)
  }

  /** Does with a horse what can be done here. */
  private tend(n = 0) {
    const deed = this.horses.deeds(this.man)[n]
    if (!deed) return
    if (deed.label.endsWith('laden')) sound.effect('couple')
    deed.run()
    this.hud!.help(this.help())
  }

  /** What can be done with an open trailer here. */
  private loadings(): Loading[] {
    return this.sitting ||
      this.swimming ||
      this.camping.busy ||
      this.horses.leading
      ? []
      : [
          ...this.freight.deeds(this.man),
          // Whoever pushes one has buttons of their own for it; see offer.
          ...(this.pushes ? [] : this.barrows.deeds(this.man)).map((deed) => ({
            ...deed,
            first: false,
          })),
        ]
  }

  /** Does the player push a wheelbarrow or a pallet jack? */
  private get pushes() {
    const { driven } = this.fleet
    return !!driven && isWalked(driven)
  }

  private stow(deed: Loading) {
    if (deed.label !== 'Beladen' && deed.label !== 'Einsammeln')
      sound.effect('couple')
    deed.run()
  }

  private couple() {
    const slip = this.freight.slip(this.man)
    if (slip) {
      this.stow(slip)
      return this.hud!.help(this.help())
    }
    if (this.fleet.coupling) sound.effect('couple')
    this.fleet.couple()
  }

  private doKey(event: KeyboardEvent) {
    // These have handlers of their own, because they also count while held or in the air.
    if (['t', 'T', ' '].includes(event.key)) return
    if (this.hud!.press(event) || event.repeat) return
    // In the air there is no button for it: the helicopter lands first.
    if (event.key.toLowerCase() === 'e' && this.fleet.flying) this.fleet.stop()
  }

  private get sitting() {
    return !!seatAt(this.map.seats, this.man.x, this.man.y)
  }

  /** Does the player stand at the counter of the hut that sells hot cocoa? */
  private get atCocoaHut() {
    return this.before(this.map.cocoaHut, 2.6)
  }

  /** Does the player stand at the kiosk below the station of Unna? */
  private get atTunnelKiosk() {
    return this.before(this.stationLife.counter, 2.2)
  }

  /** The shelf at which the player stands on the sports ground. */
  private get atSports() {
    const { map } = this
    return this.before(map.sportsCounter('sports_kiosk'), 2.2)
      ? 'kiosk'
      : this.before(map.sportsCounter('sports_booth'), 2)
        ? 'tickets'
        : null
  }

  /** Shows the way to a feast. */
  private leadTo(occasion: Occasion) {
    this.navigation.start(occasion.feast.title, Party.at(occasion))
  }

  /** The poster that the player can have a look at. */
  private get legible() {
    const { fleet, man } = this
    return fleet.ridden || this.sitting || this.swimming
      ? undefined
      : this.map.posterNear(man.x, man.y)
  }

  /** The bus stop whose plan the player can read. */
  private get busStop() {
    const { fleet, man } = this
    return fleet.ridden || this.sitting || this.swimming
      ? undefined
      : this.buses.stopAt(man, READS)
  }

  /** The shelf of the stall at a feast in front of which the player stands. */
  private get atFeast() {
    const stall = this.handsFree ? this.party.stallAt(this.man) : null
    return stall === 'sweets' ? 'treats' : stall
  }

  /** The shelf of the stall of the weekly market in front of which the player stands. */
  private get atMarket() {
    const { marketStalls, trading } = this.map
    return marketStalls.find(
      (stall) => trading.has(stall.at) && this.before(stall, 2.8),
    )?.shelf
  }

  /** Does the player stand in front of a counter that reaches so many metres to each side? */
  private before(counter: { x: number; y: number } | null, half: number) {
    const { x, y } = this.man
    return (
      !!counter &&
      this.handsFree &&
      Math.abs(x - counter.x) < half * M &&
      y >= counter.y &&
      y < counter.y + 2.2 * M
    )
  }

  /** Does the player stand at the door of the pizzeria? */
  private get atPizzeria() {
    const door = this.map.pizzeria,
      { x, y } = this.man
    return (
      !!door &&
      this.handsFree &&
      Math.abs(x - door.x) < 2 * M &&
      y >= door.y &&
      y < door.y + 2.5 * M
    )
  }

  /** The free seat that the player can reach. */
  private get seat() {
    if (this.fleet.ridden || this.trip) return undefined
    return freeSeat(this.map.seats, this.man, [
      ...this.walkers.values(),
      ...(this.playmates?.keys() ?? []),
      ...this.party.seated.map(({ post }) => post!),
    ])
  }

  /** The seat on the playground that the player is on. */
  private get ride() {
    return this.playground.seatAt(this.man)
  }

  /** Swings swing, and children play on them by day. */
  private playOn(seconds: number) {
    const { playground, man, view, map } = this,
      now = performance.now(),
      away = ([{ piece }]: PlaySeat[]) =>
        Math.hypot(
          piece.x - view.x - view.w / 2,
          piece.y - view.y - view.h / 2,
        ),
      [seats] = this.grounds.toSorted((a, b) => away(a) - away(b))
    if (!seats) return
    const [{ piece }] = seats
    if (seats !== this.ground) {
      this.ground = seats
      this.playmates = null
    }
    const seen =
      Math.abs(piece.x - view.x - view.w / 2) < view.w / 2 + 500 &&
      Math.abs(piece.y - view.y - view.h / 2) < view.h / 2 + 400
    // They come and go while nobody looks.
    if (!seen || !this.playmates) {
      this.playmates =
        map.dark || this.weather.rain > 0.2
          ? new Map()
          : childrenAt(
              seats,
              Math.floor(this.clock.real() / 3.6e6),
              CHILDREN.length,
            )
      if (this.ride) this.playmates.delete(this.ride)
    }
    const { playmates } = this
    const others: [Guest, PlaySeat][] = []
    for (const guest of this.walkers.values()) {
      const seat =
        guest.ride || guest.inside ? undefined : playground.seatAt(guest)
      if (seat) others.push([guest, seat])
      else guest.lift = undefined
    }
    const own = this.fleet.ridden || this.trip ? undefined : this.ride
    playground.update(
      seconds,
      new Set([
        ...(own ? [own] : []),
        ...others.map(([, seat]) => seat),
        ...playmates.keys(),
      ]),
      now,
    )
    for (const [guest, seat] of others) guest.lift = playground.lift(seat, now)
    if (own) {
      man.lift = playground.lift(own, now)
      if (playground.down(own, now)) this.getUp()
    }
    const mates = seen ? [...playmates] : []
    for (const [seat, child] of mates) {
      const figure: Guest = {
          x: seat.x,
          y: seat.y,
          side: 0,
          step: 0,
          lift: playground.lift(seat, now),
        },
        look = CHILDREN[child]
      let shown = this.mates.get(seat)
      if (!shown)
        this.mates.set(
          seat,
          (shown = this.show(this.picture(look, figure), 0, 0)),
        )
      this.drawFigure(shown, look, figure)
    }
    for (const [seat, shown] of this.mates)
      if (!seen || !playmates.has(seat)) {
        this.hide(shown)
        this.mates.delete(seat)
      }
    this.drawMoving(
      playground.items(view, this.moment.season === 'winter'),
      this.playShown,
    )
  }

  private sit() {
    const { seat } = this
    if (!seat) return
    Object.assign(this.man, { ...seat, side: 0, step: 0, air: 0 })
    this.settling = true
    this.hud!.help(this.help())
  }

  private getUp() {
    const { ride } = this
    if (ride) {
      this.man.lift = undefined
      // The slide ends on its left.
      if (ride.ride === 'slide') this.man.x = ride.piece.x - 34
    }
    Object.assign(this.man, standUp(this.fleet, this.man))
    this.hud!.help(this.help())
  }

  private pet() {
    this.life.pettable(this.man)?.pet(this.man)
  }

  /** Gives the feed in hand to a deer, or says how to find one. */
  private feed() {
    const { life, man, play } = this,
      deer = life.hungry(man)
    if (deer) {
      if (!play.feed()) return
      deer.feed(man)
      sound.effect('munch')
      return
    }
    sound.effect('swish')
    play.say(
      life.pettable(man) instanceof Deer
        ? 'Hier ist gerade niemand mehr hungrig. Streicheln geht immer!'
        : life.lures(man)
          ? 'Die Rehe haben das Futter bemerkt. Warte, bis sie bei dir sind.'
          : 'Hier sind keine Rehe. Du findest sie auf der Karte unter „Rehwiese“.',
    )
  }

  /** The flower that the player can pick. */
  private get flower() {
    return this.handsFree ? this.undergrowth.flower(this.man, REACH) : undefined
  }

  private pickFlower() {
    const { flower } = this
    if (!flower) return
    this.gaps.add(flower.x, flower.y)
    this.play.picked(flower.name)
  }

  /** What drives by timetable and stands or passes right here. */
  private get regular() {
    const near = this.fleet.near(this.man)
    // Another player's vehicle comes first.
    if (near && this.fleet.joinable(near)) return undefined
    return this.loans.near(this.regulars, this.man)
  }

  /** Is the player in a boat? */
  private get onWater() {
    const { ridden } = this.fleet
    return !!ridden && !!(KINDS[ridden.kind] as Kind).boat
  }

  /** Whoever has drunk beer does not drive, and is told so. */
  private tipsy(): boolean {
    const left = unfit(this.play.game, Date.now())
    if (left)
      this.play.say(
        `Nach dem Bier fährst du nicht selbst. In ${span(left)} geht es wieder, mitfahren darfst du.`,
      )
    return left > 0
  }

  /** Somebody beside the player who also has a beer in hand: what to call them. */
  private get drinker(): string | undefined {
    const at = this.inside ?? this.man
    for (const [id, guest] of this.walkers) {
      const { x, y } = guest.inside ?? guest
      if (
        !!guest.inside === !!this.inside &&
        (!guest.inside || this.isNextTo(guest)) &&
        isBeer(heldOf(guest.gear?.held)) &&
        Math.hypot(x - at.x, y - at.y) < CHEERS
      )
        return this.others.name(id) ?? 'ihr zwei'
    }
    return undefined
  }

  /** Gets into what stands here, or asks whoever drives it by timetable. */
  private getIn() {
    const near = this.fleet.near(this.man)
    // A wheelbarrow may be pushed after a beer, too.
    const sober = !!near && (this.fleet.joinable(near) || isWalked(near))
    if (!sober && this.tipsy()) return
    if (this.regular) this.loans.ask(this.regular)
    else this.enter()
  }

  private enter(near = this.fleet.near(this.man)) {
    const { fleet, man } = this
    if (!near || this.trip) return
    // The driver is asked first.
    if (fleet.hired.has(near)) return this.traffic.ask(near)
    fleet.enter(near)
    man.air = 0
    ;({ x: man.x, y: man.y } = near)
    this.hud!.help(this.help())
  }

  /** The cables of the power lines, above everything that stands on the ground. */
  private hangCables() {
    this.cables = []
    for (const masts of this.map.world.power ?? [])
      for (let i = 1; i < masts.length; i++) {
        const [a, b] = [masts[i - 1], masts[i]].map(([x, y]) => [x * M, y * M]),
          g = this.add.graphics().setScale(PX).setDepth(1.45e6)
        g.lineStyle(0.7, 0x2f333b, 0.8)
        for (const [side, up] of HOLDS) {
          const [from, ...on] = cable(
            [a[0] + side, a[1] - up],
            [b[0] + side, b[1] - up],
          )
          g.beginPath().moveTo(...from)
          for (const at of on) g.lineTo(...at)
          g.strokePath()
        }
        const x = Math.min(a[0], b[0]) - 40,
          y = Math.min(a[1], b[1]) - 210
        this.cables.push({
          g,
          x,
          y,
          w: Math.abs(a[0] - b[0]) + 80,
          h: Math.abs(a[1] - b[1]) + 320,
        })
      }
  }

  private help() {
    const touch = matchMedia('(pointer: coarse)').matches
    const { driven, aboard } = this.fleet
    if (driven?.kind === 'sled')
      return touch
        ? 'Der Schlitten rutscht von selbst bergab. Joystick zum Lenken, R1: bremsen, R2: anschieben.'
        : `Der Schlitten rutscht von selbst bergab. ${tankKeys() ? WHEEL_KEYS : 'Lenken: Pfeiltasten oder WASD. Gegenrichtung: bremsen'}. E: absteigen`
    if (driven?.kind === 'palletJack')
      return touch
        ? 'Joystick zum Schieben. Fahr mit der Gabel an eine Palette. L1: anheben und abstellen, B: loslassen.'
        : `Schieben: ${tankKeys() ? WHEEL_KEYS : 'Pfeiltasten oder WASD'}. F: Palette anheben und abstellen. E: loslassen`
    if (this.pushes)
      return touch
        ? 'Joystick zum Schieben. L1: beladen, A: auskippen, B: loslassen.'
        : `Schieben: ${tankKeys() ? WHEEL_KEYS : 'Pfeiltasten oder WASD'}. F: beladen. T: auskippen. E: loslassen`
    if (this.trip)
      return `Du fährst mit dem Zug. ${touch ? 'B' : 'E'}: aussteigen, sobald der Zug am Bahnhof steht.`
    if (this.fleet.chauffeured)
      return this.chauffeurs.inside === 'bus'
        ? `Du fährst mit dem Bus. ${touch ? 'B' : 'E'}: aussteigen, ${touch ? 'A' : 'F'}: Haltestelle wählen.`
        : `Du fährst mit ${this.chauffeurs.inside === 'carriage' ? 'der Kutsche' : 'dem Taxi'}. ${touch ? 'B' : 'E'}: aussteigen, ${touch ? 'A' : 'F'}: Ziel wählen.`
    if (aboard !== undefined)
      return `Du fährst mit. ${touch ? 'B' : 'E'}: aussteigen, sobald das Fahrzeug hält.`
    if (driven && (KINDS[driven.kind] as Kind).flies)
      return touch
        ? 'Joystick zum Fliegen, A: abheben und landen. Aussteigen geht am Boden.'
        : `Fliegen: ${tankKeys() ? WHEEL_KEYS : 'Pfeiltasten oder WASD'}. Leertaste: abheben und landen. E: landen und aussteigen`
    if (driven && (KINDS[driven.kind] as Kind).boat)
      return touch
        ? 'Joystick zum Lenken, R2: Gas, R1: bremsen und zurück. Aussteigen am Ufer oder am Steg. Hinter einem Bootsanhänger kannst du das Boot aufladen.'
        : `Boot fahren: ${tankKeys() ? WHEEL_KEYS : 'Pfeiltasten oder WASD. Gegenrichtung: bremsen und zurück'}. E: am Ufer oder am Steg aussteigen. F: hinter einem Bootsanhänger aufladen`
    if (driven) {
      const { light, hitch } = KINDS[driven.kind].size as Drive,
        pulls = hitch
          ? touch
            ? ' Anhänger: rückwärts heranfahren'
            : '. F: Anhänger an- und abhängen, rückwärts heranfahren. H: hupen'
          : ''
      const more = touch
        ? {
            giant: ' Geräte: rückwärts heranfahren',
            tow: ' Autos aufladen: rückwärts heranfahren und halten',
            unit: ' Auflieger: rückwärts darunterfahren',
            dumper: ' Erde laden: neben einem Erdhaufen halten',
            bus: ' An einer Haltestelle halten: Leute steigen ein und aus',
            sweeper: ' Langsam über verstopfte Gullys fahren',
            smallSweeper: ' Langsam über Müll und Unkraut fahren',
            forklift:
              ' Fahr an eine Palette heran und halte. L1: anheben, abstellen und stapeln',
            telehandler:
              ' Fahr an Ballen, Paletten oder einen Anhänger heran und halte. L1: anheben, stapeln, auf- und abladen. A: Arm heben und senken',
            heavyForklift:
              ' Fahr an die lange Seite eines Containers. L1: anheben, abstellen und stapeln',
          }
        : {
            tractor:
              '. F: Anhänger an- und abhängen, rückwärts heranfahren. G: Gerät senken. H: hupen',
            giant:
              '. F: Gerät an- und abhängen, rückwärts heranfahren. G: senken',
            chopper: '. G: Vorsatz heben und senken. H: hupen',
            beet: '. G: Vorsatz heben und senken. H: hupen',
            telehandler:
              '. Fahr an Ballen, Paletten oder einen Anhänger heran und halte. F: anheben, stapeln, auf- und abladen. G: Arm heben und senken. H: hupen',
            forklift:
              '. Fahr an eine Palette heran und halte. F: anheben, abstellen und stapeln',
            heavyForklift:
              '. Fahr an die lange Seite eines Containers. F: anheben, abstellen und stapeln',
            skateboard: '. Leertaste: springen',
            skates: '. Leertaste: springen',
            iceskates: '. Leertaste: springen',
            bicycle: '. H: klingeln',
            combine: '. G: Vorsatz heben und senken. H: hupen',
            bus: '. An einer Haltestelle halten: Leute steigen ein und aus. H: hupen',
            fire: SIREN,
            police: SIREN,
            policeVan: SIREN,
            ambulance: SIREN,
            doctor: SIREN,
            tow: '. F: Auto auf- und abladen, rückwärts heranfahren und halten. H: hupen',
            lorry: '. H: hupen',
            unit: '. F: Auflieger an- und abkuppeln, rückwärts darunterfahren. H: hupen',
            dumper:
              '. G: Mulde kippen und absenken. Neue Erde: neben einem Erdhaufen halten. H: hupen',
            landau: NEIGH,
            prairie: NEIGH,
            gig: NEIGH,
            kart: '. H: hupen',
            scooter: '. H: hupen',
            sweeper: '. Langsam über verstopfte Gullys fahren. H: hupen',
            smallSweeper: '. Langsam über Müll und Unkraut fahren. H: hupen',
            alcove: LIVED_IN,
            sleek: LIVED_IN,
            liner: LIVED_IN,
            camper: '. F: nach hinten in den Campingbus gehen. H: hupen',
          }
      return (
        (touch
          ? `Joystick zum Lenken, R2: Gas, R1: bremsen${light ? '' : ' und zurück'}.`
          : `Fahren: ${tankKeys() ? `${WHEEL_KEYS}.` : `Pfeiltasten oder WASD.${light ? '' : ' Gegenrichtung: bremsen und zurück.'}`} E: ${this.verb().toLowerCase()}`) +
        ((more as Record<string, string>)[driven.kind] ?? pulls)
      )
    }
    if (this.sitting) return 'Aufstehen: einfach loslaufen.'
    if (this.swimming)
      return touch
        ? 'Joystick zum Schwimmen, R2: schneller. Am Ufer oder am Steg kommst du wieder heraus.'
        : 'Schwimmen: Pfeiltasten oder WASD. Umschalttaste: schneller. Am Ufer oder am Steg kommst du wieder heraus.'
    if (this.horses.leading)
      return touch
        ? 'Das Pferd läuft mit. Geh hinten an einen Pferdeanhänger, um es einzuladen.'
        : 'Das Pferd läuft mit. E: loslassen, hinten an einem Pferdeanhänger einladen'
    return touch
      ? 'Joystick zum Laufen, B: springen, R2: sprinten, mit zwei Fingern zoomen. Durch Haustüren geht es hinein.'
      : 'Laufen: Pfeiltasten oder WASD. Leertaste: springen. Umschalttaste: sprinten. Q: Tasche. P: Handy. J: Aufgaben. K: Job übernehmen. N: Karte. T: Gerät aus der Tasche. G: wegstecken. Z: Zelt. Was du an einem Ort tun kannst, steht mit seiner Taste rechts unten, zum Beispiel E: streicheln. Mausrad: weiter weg. Durch Haustüren geht es hinein.'
  }

  /** Goes into the large cowshed if the player walks into one of its gates. */
  private goThrough(way: number) {
    if (this.fleet.ridden || this.trip || this.play.asking) return false
    const { man, map } = this,
      gate = map.gate(man.x, man.y, way)
    if (!gate) return false
    this.visit(gate)
    this.hud!.help(
      'Im großen Kuhstall: Der Gang führt bis zum Tor auf der anderen Seite.',
    )
    return true
  }

  /** Goes into the house if the player stands at its door. */
  private goIn() {
    // Whoever asks for help at the door gets an answer first.
    if (this.fleet.ridden || this.trip || this.play.asking) return false
    const door = this.map.door(this.man.x, this.man.y)
    if (!door) return false
    if (door.building.look === 'school') {
      const clock = this.play.clock()
      if (shut(clock)) {
        // It is said once, and again only when they come back later.
        const now = performance.now()
        if (now - this.locked > 6000)
          this.play.tell(`Die Tür ist zu. ${schoolNews(nowAt(clock), clock)}`)
        this.locked = now
        return false
      }
    }
    this.visit(door)
    if (door.building.brewery)
      this.hud!.help(
        'In der Brauerei: Brau an den Kesseln, dein Bier gärt in den Fässern. Was auf der Theke steht, ist für alle da.',
      )
    if (door.building.pub === 2)
      this.hud!.help(
        'Im Restaurant: An der Theke gibt es griechisches Essen. Was du bestellst, hast du gleich in der Hand.',
      )
    else if (door.building.pub)
      this.hud!.help(
        'In der Kneipe: Am Tresen gibt es etwas zu trinken und zu essen. Die Treppe links hinten führt hinunter zur Kegelbahn.',
      )
    if (isStation(door.building))
      this.hud!.help(
        `Im Bahnhof: Die Tafel zeigt die nächsten Züge, am Schalter gibt es Auskunft. Hinaus geht es ${door.building.town ? 'auf den Vorplatz, der Bahnsteig liegt rechts vom Gebäude' : 'auf den Bahnsteig'}.`,
      )
    if (door.use) this.hud!.help(INSIDE[door.use])
    if (door.building.town?.kind === 'gym')
      this.hud!.help(
        'In der Sporthalle: Hier wird trainiert. Auf dem Boden sind die Linien für Handball, Basketball und Volleyball.',
      )
    const inTown = TOWN_SHOPS[door.building.shop ?? 0]
    if (door.building.shop === 3)
      this.hud!.help(
        'Im Hofladen: In den Regalen liegt, was der Hof hergibt. An der Theke kannst du Gemüse, Eier und Milch verkaufen.',
      )
    else if (inTown) this.hud!.help(inTown)
    else if (door.building.shop)
      this.hud!.help(
        `${door.building.shop === 2 ? 'In der Bäckerei' : 'Im Dorfladen'}: Geh zu einem Regal und drück ${matchMedia('(pointer: coarse)').matches ? 'A' : 'E'}. Gerade gibt es: ${this.play.season}.`,
      )
    return true
  }

  /** Goes into a motorhome if the player walks against its door or its back. */
  private walkInto(x: number, y: number) {
    const { home } = this
    if (!home || !this.fleet.opens(home, this.man, x, y)) return false
    this.moveInto(home)
    return true
  }

  /** The motorhome beside which the player stands. */
  private get home() {
    // Whoever asks for help gets an answer first.
    if (this.play.asking || this.sitting || this.trip) return undefined
    if (this.camping.busy || this.brewing.busy) return undefined
    // A horse does not come along.
    if (this.horses.leading) return undefined
    return this.fleet.home(this.man)
  }

  private moveInto(home: Vehicle) {
    // At the wheel as well, so that nobody else drives it away meanwhile.
    this.fleet.enter(home)
    Object.assign(this.man, { x: home.x, y: home.y, step: 0, air: 0 })
    this.liveIn(false)
  }

  /** Shows the inside of the motorhome in which the player is. */
  private liveIn(inside: boolean) {
    const { driven } = this.fleet
    if (!driven) return
    driven.speed = 0
    this.tellOthers(true)
    this.lived = true
    const home: Home = {
      kind: driven.kind as MotorhomeKind,
      camping: this.camping,
      inside,
      drive: () => {
        if (this.tipsy()) return false
        this.lived = false
        return true
      },
    }
    this.visit({ home })
    this.hud!.help(
      `${home.kind === 'camper' ? 'Im Campingbus: Bett, Küche' : 'Im Wohnmobil: Bett, Küche, Sitzecke'} und vorne das Steuer. Essen zum Kochen gibt es im Dorfladen.`,
    )
  }

  /** Closes what belongs to the map before it sleeps. */
  private beforeSleep() {
    this.gear.stop()
    this.camping.close()
    this.brewing.close()
    this.closePlants?.()
    this.closePoster?.()
    this.closeBoard?.()
    this.closeToys?.()
    this.afloat.clear()
    this.skyward.clear()
    this.lens?.remove()
    this.lens = undefined
    this.ears.leave()
    this.names?.show([])
  }

  /** Goes down with the submarine while the map sleeps. */
  private dive() {
    const { driven } = this.fleet
    if (driven) driven.speed = 0
    this.beforeSleep()
    this.tellOthers(true)
    const visit: Dive = {
      winter: wintry(this.moment.season),
      night: this.moment.night,
      offer: (list) => this.hud!.actions(list),
      press: (event) => void this.hud!.press(event),
      help: (text) => this.hud!.help(text),
      hideHelp: () => this.hud!.hideHelp(),
      say: (text) => this.play.say(text),
      found: () => this.play.game.dive ?? [],
      find: (n) => {
        ;(this.play.game.dive ??= []).push(n)
        return this.play.worked('dive')
      },
      goOn: () => this.goOn(!!driven),
    }
    this.scene.launch('dive', visit)
    this.scene.sleep()
  }

  /** The player is somewhere else, where the others do not see them. */
  private goOn(driving: boolean) {
    this.play.sync()
    if (!driving)
      this.online?.send({
        x: this.man.x,
        y: this.man.y,
        side: 0,
        horses: this.horses.news,
        inside: { x: 0, y: 0 },
      })
  }

  /** Goes to the test ground while the map sleeps; the way back leads here. */
  private test() {
    const { fleet } = this,
      { driven } = fleet
    if (this.scene.isActive('track')) return
    if (this.trip || (fleet.ridden && !driven))
      return this.play.say('Steig erst aus, dann geht es zum Testgelände.')
    this.endLook()
    this.leaveHouse()
    if (driven) driven.speed = 0
    this.beforeSleep()
    this.tellOthers(true)
    sound.effect('door')
    const trial: Trial = {
      offer: (list, driving) => this.hud!.actions(list, driving),
      press: (event) => this.hud!.press(event),
      help: (text) => this.hud!.help(text),
      hideHelp: () => this.hud!.hideHelp(),
      say: (text) => this.play.say(text),
      zoom: (nearer, further) => this.hud!.zoom(nearer, further),
      goOn: () => this.goOn(!!driven),
    }
    this.scene.launch('track', trial)
    this.scene.sleep()
  }

  /** Shows the inside of a house while the map sleeps. */
  private visit(place: House | { home: Home }) {
    this.beforeSleep()
    const offer = (more: Action[]) =>
      this.hud!.actions([
        ...[
          {
            ...JUMP,
            run: () => (this.scene.get('house') as HouseScene).jump(),
          },
          RUN,
        ].filter(({ button }) => more.every((one) => one.button !== button)),
        ...more,
      ])
    offer([])
    sound.effect('door')
    const visit: Visit = {
      ...place,
      night: this.moment.night > 0.5,
      stamina: this.stamina,
      live: (seconds) => this.live(seconds),
      offer,
      press: (event) => void this.hud!.press(event),
      shop: this.play,
      cellar: this.cellar(),
      yard: this.yard,
      rain: this.weather.rain > 0.1,
      station: this.timetable(),
      company: this.company(place),
      across: (door) => {
        const at = this.map.outside(door)
        if (!at) return
        // Somebody may have parked in front of the gate.
        const free = landing(this.fleet, at) ?? at
        Object.assign(this.man, { ...free, side: door ? 2 : 1, step: 0 })
      },
      tell: (text) => (text ? this.hud!.help(text) : this.hud!.hideHelp()),
    }
    this.scene.launch('house', visit)
    this.scene.sleep()
  }

  /** Who is at home behind a door; only in houses where people live. */
  private company(place: House | { home: Home }) {
    if (place.home) return null
    const { building, id, door, use } = place
    const { brewery, pub, shop, look } = building
    if (use || brewery || pub || shop || look) return null
    return this.life.company(this.man, id * 2 + door)
  }

  /** What goes on in the brewery and in the pub while the map sleeps. */
  private cellar(): Cellar {
    const { brewing, gathering } = this,
      snack = () => {
        const { device, pantry } = this.play.game
        return device && isFood(device) && SNACKS[device] && pantry?.[device]
          ? device
          : null
      },
      mug = () => {
        const food = snack()
        return food
          ? {
              held: numberOf(food),
              ...(this.gear.on && { on: true as const }),
            }
          : undefined
      }
    return {
      brewing,
      enter: (man) => (this.inside = man),
      update: (seconds) => {
        const { inside } = this
        if (!inside) return
        brewing.update(seconds)
        // On phones it would lie behind the bar of the kettle.
        if (brewing.busy) this.hud!.hideHelp()
        this.gear.update(seconds, this.man, !this.doing)
        this.play.sync()
        this.walkers = this.others.at(performance.now())
        this.online?.send({
          x: this.man.x,
          y: this.man.y,
          side: inside.side,
          gear: this.doing ? undefined : mug(),
          camp: this.camping.own,
          pose: this.doing,
          jump: jumping(inside) || undefined,
          horses: this.horses.news,
          inside: { x: inside.x, y: inside.y },
        })
      },
      company: () =>
        [...this.walkers].flatMap(([id, guest]) =>
          guest.inside && this.isNextTo(guest)
            ? {
                ...guest,
                ...guest.inside,
                id,
                look: this.others.look(id),
                brews: guest.pose === POSES.brew,
              }
            : [],
        ),
      holds: () => gathering.inHand,
      snack,
      drink: () => this.gear.use(this.man),
      beer: (at) => gathering.beer(at, 5),
      take: (id) => gathering.take(id),
      putDown: (at) => gathering.putDown(at),
      figure: (look, man, gear) => this.picture(look, man, gear),
      gear: () => (this.doing ? undefined : mug()),
      names: (all) =>
        this.names?.show(
          all.flatMap(({ id, x, y }) => {
            const name =
              id === 'own'
                ? (this.others.self !== null &&
                    this.others.name(this.others.self)) ||
                  session.account?.name
                : this.others.name(id)
            return name ? { id, name, x, y } : []
          }),
        ),
    }
  }

  /** Is somebody who is inside behind the same door as the player? */
  private isNextTo({ x, y }: { x: number; y: number }) {
    return Math.hypot(x - this.man.x, y - this.man.y) < 40
  }

  /** Back in front of the door the player went in through. */
  private comeOut() {
    // The test ground has steps of its own.
    this.zoom(0)
    // Keys released inside the house would still count as held down.
    this.input.keyboard?.resetKeys()
    this.camping.close()
    const motorhome = this.fleet.driven
    if (this.lived) this.fleet.stepOut(this.man)
    this.lived = false
    // Out of a motorhome, or back at its wheel
    if (motorhome) this.hud!.help(this.help())
    this.man.side = 0
    this.man.step = 0
    this.man.air = 0
    this.placed.next = 0
    this.cameras.main.fadeIn(200)
  }

  /** The map could not be fetched. */
  private offerAgain() {
    this.children.removeAll(true)
    this.message('Karte nicht geladen.\n\nZum Wiederholen\ntippen')
    const again = () => this.scene.restart()
    this.input.once('pointerdown', again)
    this.input.keyboard?.once('keydown', again)
  }

  private message(text: string) {
    const { width, height } = this.scale
    this.add
      .text(width / 2, height / 2, text, {
        fontFamily: FONT,
        fontSize: 8 * Math.max(1, Math.round(width / 330)),
        align: 'center',
        color: '#f7d592',
      })
      .setOrigin(0.5)
  }

  private get coarse() {
    return this.steps[this.step].coarse
  }

  private resize() {
    const { width, height } = this.scale
    this.steps = zooms(width, height, pixelRatio())
    this.zoom(0)
  }

  /** The buttons are for what is seen now: the village or the test ground. */
  private zoomAny(by: number) {
    if (this.scene.isActive('track'))
      (this.scene.get('track') as TrackScene).zoom(by)
    else this.zoom(by)
  }

  /** Goes so many steps out, or in if negative. */
  private zoom(by: number) {
    const last = this.steps.length - 1
    this.step = Math.max(0, Math.min(last, this.step + by))
    this.widen(0)
    this.placed.x = Infinity
    this.placedAll = false
    this.hud?.zoom(this.step > 0, this.step < last)
  }

  /** Shows more around a fast vehicle than the chosen step does. */
  private widen(seconds: number) {
    const { glide, steps, view } = this,
      { width, height } = this.scale,
      { coarse, size } = steps[this.step],
      furthest = steps.at(-1)!,
      most = (size / coarse) * (furthest.coarse / furthest.size)
    const speed = this.trip
      ? this.trains.ride(this.trip).speed
      : (this.fleet.ridden?.speed ?? 0)
    glide.update(seconds, speed, most)
    const zoom = size / coarse / glide.wide,
      // Rounded, the middle would jump to and fro while the view glides.
      round = this.gliding ? (units: number) => units : Math.ceil
    this.cameras.main.setOrigin(0, 0).setZoom(zoom)
    view.w = round(width / zoom / PX)
    view.h = round(height / zoom / PX)
    this.store.smooth(this.gliding)
  }

  /** Between two steps, where pixels of the picture are not whole on the screen. */
  private get gliding() {
    return this.glide.wide > 1
  }

  private zoomKey({ key, ctrlKey, metaKey }: KeyboardEvent) {
    // With these the browser zooms the page.
    if (ctrlKey || metaKey) return
    if (key === '+' || key === '=') this.zoom(-1)
    if (key === '-') this.zoom(1)
  }

  /** A notch of a wheel is one step; a touchpad sends many small ones. */
  private zoomWheel(
    _pointer: unknown,
    _over: unknown,
    _dx: number,
    dy: number,
  ) {
    const { wheel } = this,
      now = performance.now()
    if (now - wheel.at > 250) wheel.sum = 0
    wheel.at = now
    wheel.sum += dy
    if (Math.abs(wheel.sum) < 60) return
    this.zoom(Math.sign(wheel.sum))
    // The rest of the same swipe has to come this far again.
    wheel.sum = -Math.sign(wheel.sum) * 60
  }

  private zoomFingers() {
    const { pointer1: a, pointer2: b } = this.input
    if (!a?.isDown || !b?.isDown) {
      this.pinch = 0
      return
    }
    const apart = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
    if (!this.pinch) this.pinch = apart
    const by = apart / this.pinch
    if (by < PINCH && by > 1 / PINCH) return
    this.zoom(by > 1 ? -1 : 1)
    this.pinch = apart
  }

  /** The nearest whole pixel of the picture, in pixels of the art. */
  private snap(units: number) {
    return Math.floor((units * PX) / this.coarse) * this.coarse
  }

  /** Keeps the player or the spot in view in the middle, but shows nothing beyond the map. */
  private follow() {
    const { map, spot, view } = this,
      { gaze } = this.gear,
      at = (middle: number, seen: number, least: number, most: number) => {
        const inside = (from: number) =>
          Math.max(least, Math.min(most - seen, from))
        // The vehicle moves by whole pixels, and the view has to keep to it.
        return this.gliding
          ? inside(this.snap(middle) / PX - seen / 2)
          : this.snap(inside(middle - seen / 2)) / PX
      }
    view.x = at(
      spot.x + gaze.x + this.lead.x,
      view.w,
      map.left * M,
      map.right * M,
    )
    // The sleigh flies so high that signs at the top of a phone would hide it.
    const high = !this.look && this.eve.flying ? this.fleet.sleigh!.high! : 0
    view.y = at(
      spot.y - RISE - high * 0.8 + gaze.y + this.lead.y,
      view.h,
      0,
      map.H * M,
    )
    this.cameras.main.setScroll(view.x * PX, view.y * PX)
  }

  private picture(look: Look, man: Guest, gear?: GearSeen): Canvas {
    const deep = depthAt(this.map, man.x, man.y)
    // Pictures of others go by twice as fast, because they count whole steps.
    if (deep)
      return swimmer(
        look,
        man.side,
        man.step / (man === this.man ? 1 : 2),
        deep,
      )
    const seat = seatAt(this.map.seats, man.x, man.y),
      sitting = !!seat,
      rest = seat && this.restOf(seat, man),
      rested =
        rest && resting(look, rest.pose, rest.t, bookAt(seat), seat.looks)
    if (rested) return rested
    const playing = seat && this.playground.seatAt(man),
      now = performance.now()
    if (playing && this.playground.climbs(playing, now))
      return pose(look, 3, Math.floor(now / 150) % 4)
    if (playing?.ride === 'tower') return pose(look, 0, 0)
    const f = jumping(man) ? 1 : Math.floor(man.step) % 4,
      plain = pose(look, man.side, f, sitting, seat?.looks),
      device = sitting ? undefined : heldOf(gear?.held)
    if (!device) return plain
    // The torch in hand is on when its light is.
    const on = !!(device === 'torch' ? gear!.lamp : gear?.on),
      flowers = device === 'bouquet' ? fromNumbers(gear!.flowers) : [],
      key = `${device}${on}${flowers.join()},${gear?.toy}`
    let held = this.holding.get(plain)
    if (!held) this.holding.set(plain, (held = new Map()))
    let c = held.get(key)
    if (!c)
      held.set(
        key,
        (c = carrying(
          plain,
          look,
          man.side,
          f,
          device,
          on,
          flowers,
          gear?.toy,
        )),
      )
    return c
  }

  /** What somebody does on this seat, and for how many seconds. */
  private restOf(seat: BenchSeat, man: Guest) {
    const pose = man === this.man ? this.pastime.pose : man.pose,
      now = performance.now()
    if (!pose) {
      this.rests.delete(seat)
      return undefined
    }
    let rest = this.rests.get(seat)
    if (rest?.pose !== pose) this.rests.set(seat, (rest = { pose, since: now }))
    return { pose, t: (now - rest.since) / 1000 }
  }

  /** The letters above all who sleep on a bench. */
  private sleepers(): Item[] {
    const { map, man, others, walkers, view } = this,
      all: [Guest, Look][] = [[man, own.look]]
    for (const [id, guest] of walkers)
      if (!this.seated.has(id) && !guest.inside)
        all.push([guest, others.look(id)])
    return all.flatMap(([one, look]) => {
      const { x, y } = one
      if (x < view.x || x > view.x + view.w) return []
      if (y < view.y || y > view.y + view.h + TALL) return []
      const seat = seatAt(map.seats, x, y),
        rest = seat && this.restOf(seat, one)
      return rest && (rest.pose === POSES.doze || rest.pose === POSES.nod)
        ? snoring(seat, TALL - shorter(look), rest.t)
        : []
    })
  }

  private drawFigure(figure: Shown, look: Look, man: Guest, gear?: GearSeen) {
    const c = this.picture(look, man, gear)
    this.put(figure, {
      c,
      x: man.x + (man.lift?.x ?? 0) - c.w / 2,
      y: man.y + 1 - Math.min(c.h, FEET) - height(man),
      base: man.lift?.base ?? man.y,
    })
  }

  /** How much lower the head of somebody is who swims, in units. */
  private sunk({ x, y }: Walker, look: Look) {
    return sunkOf(look, depthAt(this.map, x, y))
  }

  /** Time passes, and the player gets hungry. */
  private live(seconds: number) {
    this.hud!.hunger(this.play.live(seconds))
    this.stamina.hungry = isHungry(this.play.game)
  }

  /** Above the head, so that it takes no room from the displays on phones. */
  private drawStamina() {
    const { bar, man, coarse, gear } = this,
      roof = gear.on && gear.held === 'umbrella' ? 11 : 0
    bar.clear()
    if (this.fleet.ridden || this.trip) return
    this.stamina.bar(
      man.x + (man.lift?.x ?? 0),
      man.y -
        (TALL + 1) +
        shorter(own.look) +
        this.sunk(man, own.look) -
        roof -
        4 * coarse -
        height(man),
      coarse,
      (x, y, w, h, colour) =>
        bar
          .fillStyle(colour)
          .fillRect(this.snap(x), this.snap(y), w * PX, h * PX),
    )
  }

  /** Where the shadows fall now, and how clear they are, from 0 to 1. */
  private cast?: Cast
  private clear = 0
  private nextCast = 0
  /** Whether those of vehicles and people fall like that too, or there is only a little shade. */
  private sunny = false
  private shading: Cast = DULL

  /** The sun moves on. */
  private followSun() {
    const now = this.clock.now(),
      at = performance.now()
    this.clear = clearness(sunAt(now).height, this.weather.grey)
    if (at >= this.nextCast) {
      const cast = sunCast(now)
      if (cast && cast.key !== this.cast?.key) {
        this.cast = cast
        this.nextCast = at + SUN_REST
      }
    }
    // Passing clouds do not change them back and forth.
    // Without sun there is still a little shade around the foot of everything.
    this.sunny = this.clear > (this.sunny ? 0.25 : 0.4)
    this.shading = (this.sunny && this.cast) || DULL
    shine(this.shading)
  }

  /** The shadows of all who are on foot; `whole` says that y is the lower edge of the picture. */
  private shadows(moving: Item[]): Item[] {
    // In a wide view they are too small, and all houses are one picture there.
    if (this.coarse >= WIDE) return []
    const list: Item[] = [],
      cast = falling(),
      add = (
        id: object,
        picture: Canvas,
        x: number,
        y: number,
        up: number,
        whole = false,
      ) => {
        let own = this.shadowOf.get(id)
        if (!own) this.shadowOf.set(id, (own = {}))
        const { c, dx, dy, under } = shadeOf(picture, 1, cast)
        list.push({
          id: own,
          c,
          x: x + cast.x * up - dx,
          y: y + cast.y * up - dy + 1 - (whole ? under : 0),
          base: SHADED,
        })
      }
    for (const { id, x, y, c, casts } of moving)
      if (casts !== undefined)
        add(id, c, x + c.w / 2, y + c.h + casts - 1, casts, true)
    const all: [Guest, Shown | undefined][] = [
      [this.man, this.figure],
      ...[...this.walkers].map(([id, guest]): [Guest, Shown | undefined] => [
        guest,
        this.guests.get(id),
      ]),
    ]
    for (const [man, shown] of all)
      if (shown?.image.visible && !man.lift && !depthAt(this.map, man.x, man.y))
        add(man, shown.canvas, man.x, man.y, height(man))
    return list
  }

  /** What the maps show. */
  private shows(): Shows {
    const { goal } = this.navigation,
      { route, at } = this.leading ?? this.navigation,
      signs = this.signs()
    if (goal) signs.push({ kind: 'aim', x: goal.x, y: goal.y })
    return {
      signs,
      places: this.layers.has('places') ? this.allPlaces() : [],
      rides: this.rides().filter(({ kind }) => this.layers.has(kind)),
      way: route
        ? [
            along(route, at),
            ...route.points.filter((_, i) => route.far[i] > at),
          ]
        : [],
    }
  }

  /** The points of interest; the Christmas tree is one in its season, and so is a feast. */
  private allPlaces() {
    const { advent } = this.map,
      { occasion } = this
    if (this.places?.advent !== advent)
      this.places = {
        advent,
        list: [
          ...placesOf(this.map),
          ...this.life.meadows.map(({ x, y }, i): Place => {
            const name = `Rehwiese ${i ? 'Ost' : 'West'}`
            return { kind: 'deer', name, x, y }
          }),
        ].sort((a, b) => a.name.localeCompare(b.name, 'de')),
      }
    return occasion?.built
      ? [
          {
            name: occasion.feast.title,
            kind: 'feast' as const,
            ...Party.at(occasion),
          },
          ...this.places.list,
        ]
      : this.places.list
  }

  /** All vehicles in the village but the player's own. */
  private rides(): Ride[] {
    const { fleet, map, post, service, sweepers, townSweeper } = this,
      rides: Ride[] = []
    for (const v of fleet.vehicles) {
      const kind = rideKind(v.kind)
      // Cars that nobody needs now wait outside the map.
      if (
        kind &&
        v !== fleet.ridden &&
        v.x > map.left * M &&
        v.x < map.right * M
      )
        rides.push({ id: v, kind, x: v.x, y: v.y })
    }
    for (const d of post.out)
      rides.push({
        id: d,
        kind:
          d.kind === 'van'
            ? 'craft'
            : d.kind === 'garbage' || d.kind === 'cleaner'
              ? d.kind
              : 'post',
        x: d.x,
        y: d.y,
      })
    service?.out.forEach(({ x, y }, i) =>
      rides.push({ id: `service${i}`, kind: 'service', x, y }),
    )
    ;[...sweepers.out, ...townSweeper.out].forEach(({ x, y }, i) =>
      rides.push({ id: `sweeper${i}`, kind: 'sweeper', x, y }),
    )
    return rides
  }

  /** The friends who are in the village, for the maps. */
  private friendSigns(): Sign[] {
    const { friends, others } = this
    if (!friends) return []
    return others
      .present(session.account?.id)
      .filter(({ account }) => friends.has(account))
      .map(({ account, name, x, y }) => ({
        kind: 'friend',
        id: `friend${account}`,
        name,
        x,
        y,
      }))
  }

  /** The name of the tunnel at this place, while the player is in it. */
  private below(x: number, y: number): string | undefined {
    return this.fleet.down
      ? this.map.tunnels.find((t) => t.covers(x, y))?.name
      : undefined
  }

  /** The place next to a point, or else its street. */
  private whereabouts(x: number, y: number) {
    const tunnel = this.below(x, y)
    if (tunnel) return tunnel
    let near = NEXT_TO,
      name = ''
    for (const place of this.allPlaces()) {
      const far = Math.hypot(place.x - x, place.y - y)
      if (far < near) {
        near = far
        name = place.name
      }
    }
    return name || this.map.street(x, y)
  }

  /** The other players and the goal of the errand, for the mini map. */
  private signs(): Sign[] {
    const { goal } = this.play,
      friends = this.friendSigns(),
      signs = [...this.walkers]
        .filter(([id]) => !this.friends?.has(this.others.account(id)))
        .map(([, { x, y }]): Sign => ({ kind: 'guest', x, y }))
    signs.push(...friends)
    const { own } = this.camping
    if (own) signs.push({ kind: 'camp', x: own.x, y: own.y })
    if (goal) signs.push({ kind: 'goal', x: goal.x, y: goal.y })
    const { current } = this.jobs
    if (current) signs.push({ kind: 'goal', x: current.at.x, y: current.at.y })
    const { sleigh } = this.fleet
    if (sleigh && sleigh !== this.fleet.driven)
      signs.push({ kind: 'goal', x: sleigh.x, y: sleigh.y })
    const called = this.calls.current?.vehicle
    if (called) signs.push({ kind: 'goal', x: called.x, y: called.y })
    const { current: taxi } = this.chauffeurs,
      to = taxi && (taxi.inside ? taxi.goal : taxi.vehicle)
    if (to) signs.push({ kind: 'goal', x: to.x, y: to.y })
    return signs
  }

  /** Draws the other players and takes those who left out of the scene. */
  private drawGuests(seconds: number) {
    const { walkers } = this,
      lookOf = (id: number) => this.others.look(id),
      { fleet } = this,
      before = fleet.accompanied
    fleet.self = this.others.self
    const seated = fleet.lend(walkers, lookOf, seconds)
    if (fleet.accompany(this.man, seconds)) this.hud!.help(this.help())
    // Somebody gets in or out beside the player.
    if (fleet.driven && fleet.accompanied !== before)
      sound.effect('carDoor', 0.8)
    for (const [id, { x, y, ride }] of walkers)
      if (!ride && this.trains.carries(x, y)) seated.add(id)
    this.seated = seated
    for (const [id, man] of walkers) {
      const look = lookOf(id)
      let guest = this.guests.get(id)
      if (!guest) {
        guest = this.show(this.picture(look, man), 0, 0)
        this.guests.set(id, guest)
      }
      this.drawFigure(guest, look, man, man.pose ? undefined : man.gear)
      guest.image.setVisible(
        !seated.has(id) && man.pose !== POSES.sleep && !man.inside,
      )
    }
    for (const [id, guest] of this.guests)
      if (!walkers.has(id)) {
        this.hide(guest)
        this.guests.delete(id)
      }
  }

  /** Writes the nicknames above all players in view, on foot and in vehicles. */
  private drawNames() {
    const { names, others, walkers, fleet, man, view, risen } = this
    if (!names) return
    const all: NameAt[] = [],
      size = this.cameras.main.zoom * PX * this.scale.zoom,
      add = (
        id: NameAt['id'],
        name: string | undefined,
        walker: Guest,
        vehicle: Vehicle | null | undefined,
        /** Room for the bar above the player's own head. */
        more = 0,
      ) => {
        if (!name || walker.inside) return
        const look = id === 'own' ? own.look : others.look(id)
        let rise = overhead(walker, look) - this.sunk(walker, look) + more
        if (vehicle) {
          // Pictures of a vehicle that turns differ in height: the name glides.
          const top = fleet.rise(vehicle),
            before = risen.get(id) ?? top
          risen.set(id, (rise = before + (top - before) * 0.2))
        } else risen.delete(id)
        // Whoever rides along is told late, but the vehicle is where it is seen.
        if (!vehicle && this.trains.carries(walker.x, walker.y)) rise = 40
        const at = vehicle ?? walker,
          x = (at.x - view.x) * size,
          y = (at.y - rise - view.y) * size
        if (
          at.x > view.x - 12 &&
          at.x < view.x + view.w + 12 &&
          at.y > view.y &&
          y < view.h * size
        )
          all.push({ id, name, x, y: y - 2 })
      }
    // Nothing is written on the dark screen before the village is drawn.
    if (this.hidden === undefined) {
      add(
        'own',
        (others.self !== null && others.name(others.self)) ||
          session.account?.name,
        { ...man, gear: this.gearSeen, pose: this.doing },
        fleet.ridden,
        5 * this.coarse,
      )
      for (const [id, guest] of walkers)
        add(
          id,
          others.name(id),
          guest,
          this.seated.has(id) ? fleet.drivenBy(guest.aboard ?? id) : null,
        )
    }
    names.show(all)
  }

  /** Father Christmas and his sleigh, up in the air or on a roof. */
  private drawSanta(delta: number) {
    const { santa, flying, map, said, moment } = this
    santa.update(
      Math.min(0.1, delta / 1000),
      this.view,
      // While somebody has his sleigh, he stays away.
      moment.santa && !this.eve.lent,
      (...part) => map.roofs(...part),
    )
    const items = santa.view((words) => {
      if (!said.has(words)) said.set(words, bubble(words))
      return said.get(words)!
    })
    this.drawMoving(items, flying)
    for (const { id, alpha } of items)
      flying
        .get(id)
        ?.image.setAlpha(alpha)
        // He is above the darkness, so the night only turns him a little blue.
        .setTint(moment.night > 0.5 ? 0xb4bce6 : 0xffffff)
  }

  /** Shows these pictures and takes those out of the scene that are gone. */
  private drawMoving(items: Item[], kept: Map<object, Shown>) {
    const gone = new Map(kept)
    for (const item of items) {
      // Too small to read from further away.
      if (this.coarse > 1 && item.base === SAID) continue
      if (this.coarse >= TINY && Math.max(item.c.w, item.c.h) <= SPECK) continue
      let shown = kept.get(item.id)
      if (!shown) kept.set(item.id, (shown = this.showItem(item)))
      this.put(shown, item)
      gone.delete(item.id)
    }
    for (const [id, shown] of gone) {
      this.hide(shown)
      kept.delete(id)
    }
  }

  /** Gives something that moves its new place and picture. */
  private put(shown: Shown, { c, x, y, base }: Omit<Item, 'id'>) {
    const small = reduce(c, this.coarse)
    if (small !== shown.canvas) {
      shown.image.setTexture(...this.store.share(small))
      this.store.release(shown.canvas)
      shown.canvas = small
    }
    shown.image
      .setScale(this.coarse)
      .setPosition(this.snap(x), this.snap(y))
      .setDepth(base)
  }

  /** The camera shows nothing until the ground around the player is there. */
  private hideUntilDrawn() {
    this.hidden = performance.now()
    this.cameras.main.setVisible(false)
    delete this.game.canvas.dataset.shown
  }

  /** Has the ground around the player drawn while everything else is still being made. */
  private drawFirst() {
    const { width, height } = this.scale
    this.steps = zooms(width, height, pixelRatio())
    this.step = Math.min(this.step, this.steps.length - 1)
    const { coarse, size } = this.steps[this.step],
      w = (width * coarse) / size / PX,
      h = (height * coarse) / size / PX,
      { x, y } = this.man
    this.painter.want(
      this.piecesIn(x - w / 2, y - RISE - h / 2, w, h, {
        x,
        y: y - RISE,
      }),
      Infinity,
    )
  }

  /** The pieces of a part of the map, those nearest to a place first. */
  private piecesIn(
    x: number,
    y: number,
    w: number,
    h: number,
    from: { x: number; y: number },
  ) {
    const { map, coarse } = this,
      span = spanOf(coarse),
      first = Math.floor((map.left * M) / span),
      columns = Math.ceil((map.right * M) / span),
      rows = Math.ceil((map.H * M) / span),
      layers: Layer[] = [
        'ground',
        // They come once the village is there.
        ...(this.hidden === undefined ? (['shade'] as const) : []),
        ...(coarse < WIDE ? [] : (['standing'] as const)),
      ],
      all: Piece[] = [],
      far = ({ u, v }: Piece) =>
        Math.hypot((u + 0.5) * span - from.x, (v + 0.5) * span - from.y)
    for (
      let v = Math.max(0, Math.floor(y / span));
      v < Math.min(rows, Math.ceil((y + h) / span));
      v++
    )
      for (
        let u = Math.max(first, Math.floor(x / span));
        u < Math.min(columns, Math.ceil((x + w) / span));
        u++
      )
        for (const layer of layers) all.push({ layer, u, v, coarse })
    return all.sort((a, b) => far(a) - far(b))
  }

  /** Lays out the pieces that the painter has finished, and asks for those that are missing. */
  private drawGround(delta: number) {
    const { view, painter, laid, coarse, drift, wide } = this,
      span = spanOf(coarse),
      middle = { x: view.x + view.w / 2, y: view.y + view.h / 2 },
      seconds = Math.max(0.001, delta / 1000),
      // A jump to another place is no movement.
      pace = (now: number, before: number, v: number) => {
        const next = (now - before) / seconds
        return Math.abs(next) > 1000 ? 0 : v * 0.9 + next * 0.1
      }
    drift.vx = pace(middle.x, drift.x, drift.vx)
    drift.vy = pace(middle.y, drift.y, drift.vy)
    drift.x = middle.x
    drift.y = middle.y
    /** From the middle to the edges. */
    const within = (x: number, y: number, w: number, h: number) =>
      this.piecesIn(x, y, w, h, {
        x: middle.x + drift.vx,
        y: middle.y + drift.vy,
      })
    const missing: Piece[] = [],
      names = new Set<string>()
    let whole = true,
      shady = true,
      added = 0
    const lay = (pieces: Piece[], most: number) => {
      let all = true
      for (const piece of pieces) {
        const name = painter.name(piece)
        if (names.has(name)) continue
        names.add(name)
        if (laid.has(name)) continue
        const canvas = painter.get(piece)
        if (!canvas) missing.push(piece)
        if (!canvas || added >= most) {
          if (piece.layer === 'shade') shady = false
          else all = false
          continue
        }
        added++
        const shown = this.show(
          canvas,
          piece.u * span,
          piece.v * span,
          this.store.take(canvas),
        )
        shown.image.setDepth(LEVELS[piece.layer][0])
        laid.set(name, { ...shown, piece })
      }
      return all
    }
    whole = lay(within(view.x, view.y, view.w, view.h), 12)
    // The shadows change all at once.
    const shaded = shady,
      turning =
        !shaded &&
        [...laid].some(
          ([name, { piece }]) =>
            piece.layer === 'shade' &&
            (piece.coarse !== coarse || name !== painter.name(piece)),
        )
    // What comes next, one at a time: a piece on every side, and further where the view goes.
    lay(
      within(
        view.x - span + Math.min(0, drift.vx),
        view.y - span + Math.min(0, drift.vy),
        view.w + span * 2 + Math.abs(drift.vx),
        view.h + span * 2 + Math.abs(drift.vy),
      ),
      1,
    )
    painter.want(missing)
    wide.whole = whole
    if (whole) wide.coarse = coarse
    for (const [name, shown] of laid) {
      const { piece } = shown,
        size = spanOf(piece.coarse),
        x = piece.u * size,
        y = piece.v * size,
        far = Math.max(2 * size, 256),
        old = piece.coarse !== coarse || name !== painter.name(piece)
      if (old) shown.image.setDepth(LEVELS[piece.layer][1])
      if (piece.layer === 'shade')
        shown.image
          .setVisible(old || !turning)
          .setAlpha(
            Math.max(OVERCAST, this.clear * SUNNY) *
              (this.moment.season === 'winter' ? 0.75 : 1),
          )
      if (
        // The trees of a wide view go when each of them stands there by itself.
        (old && piece.layer === 'shade' && shaded) ||
        (old &&
          whole &&
          piece.layer !== 'shade' &&
          (coarse >= WIDE || piece.layer === 'ground' || this.placedAll)) ||
        x + size < view.x - far ||
        y + size < view.y - far ||
        x > view.x + view.w + far ||
        y > view.y + view.h + far
      ) {
        this.hide(shown)
        laid.delete(name)
      }
    }
    if (
      this.hidden !== undefined &&
      ((whole && this.fleet.complete) ||
        performance.now() - this.hidden > PATIENCE)
    ) {
      this.reveal()
    }
  }

  /** What nobody misses in the first picture is made in the ones after it. */
  private *settleIn(): Steps<void> {
    yield* this.life.settle()
    yield* this.garbage.settling
    this.post.deliveries.push(...this.garbage.trucks)
  }

  /** Goes on with that for a little of each picture. */
  private goOnSettling(delta: number) {
    if (this.hidden !== undefined || !this.later) return
    const until =
      performance.now() + Math.max(SETTLING, Math.min(20, delta / 4))
    do if (this.later.next().done) this.later = undefined
    while (this.later && performance.now() < until)
  }

  /** The ground around the player is there. */
  private reveal() {
    this.hidden = undefined
    this.cameras.main.setVisible(true).fadeIn(200)
    // For the browser test, which measures how long this takes.
    this.game.canvas.dataset.shown = ''
    // The helpers would only slow down the start with what is not seen yet.
    if (this.overview || this.map.sheet) return
    this.showOverview()
    this.fleet.warm(this.man.x, this.man.y)
  }

  /** Where in the view someone or something moves that a house or tree may hide. */
  private *moving() {
    const figures = [
      this.living.values(),
      this.guests.values(),
      this.campShown.values(),
      [this.figure],
      this.fleet.images(),
    ]
    for (const list of figures)
      for (const { image, canvas } of list) {
        const { x, y, depth, visible } = image
        if (visible && depth > 0 && depth < AIR)
          yield {
            x: x / PX,
            y: y / PX,
            w: canvas.w,
            h: canvas.h,
            base: depth,
          }
      }
  }

  /** Puts what stands near the view into the scene and takes the rest out. */
  private drawThings(time: number) {
    const { view, placed, map, coarse, wide } = this,
      margin = MARGIN * coarse,
      // Then nearly all of it is part of the large pieces.
      drawn = coarse >= WIDE
    // Until these are there, everything stays as it is; only the pictures get ready.
    if (drawn && wide.coarse !== coarse) {
      map.covers(this.moving(), coarse, performance.now() + 3)
      return
    }
    if (
      time < placed.next &&
      (drawn ||
        (Math.abs(view.x - placed.x) < margin / 2 &&
          Math.abs(view.y - placed.y) < margin / 2 &&
          Math.abs(view.x + view.w - placed.right) < margin / 2 &&
          Math.abs(view.y + view.h - placed.bottom) < margin / 2))
    )
      return
    this.placed = {
      x: view.x,
      y: view.y,
      right: view.x + view.w,
      bottom: view.y + view.h,
      next: time + (drawn ? 100 : 250),
    }
    this.placedAll = true
    const gone = new Map(this.things)
    const part = [
      view.x - margin,
      view.y - margin,
      view.w + margin * 2,
      view.h + margin * 2,
    ] as const
    const until = Math.max(this.until, performance.now() + 2)
    // Halls take long to draw; they are asked for before they come into view.
    map.prepare(
      view.x - HALLS_AHEAD,
      view.y - HALLS_AHEAD,
      view.w + HALLS_AHEAD * 2,
      view.h + HALLS_AHEAD * 2,
      coarse,
    )
    const items = this.play
      .items(...part)
      .map((item) => ({ ...item, c: reduce(item.c, coarse) }))
    if (drawn) {
      const lively = map.lively(...part, coarse, until),
        boxes = [...items, ...lively].map(({ c, x, y, base }) => ({
          x,
          y,
          w: c.w,
          h: c.h,
          base,
        }))
      items.push(
        ...lively,
        ...map.covers([...boxes, ...this.moving()], coarse, until),
      )
    } else items.push(...map.view(...part, coarse, until))
    for (const item of items) {
      const shown = this.things.get(item.id)
      gone.delete(item.id)
      if (item.below) this.decks.set(item.id, item.below)
      if (item.late) {
        this.placed.next = 0
        this.placedAll = false
        continue
      }
      let now = shown
      // Traffic lights change their picture.
      if (shown?.canvas !== item.c) {
        if (shown) this.hide(shown)
        this.things.set(item.id, (now = this.showItem(item)))
      }
      this.crop(now!.image, item)
    }
    for (const [id, shown] of gone) {
      this.hide(shown)
      this.things.delete(id)
      this.decks.delete(id)
    }
    this.hud!.place(
      this.below(this.spot.x, this.spot.y) ??
        map.called(this.spot.x, this.spot.y),
      map.height(this.spot.x, this.spot.y),
    )
  }

  /** Of what hides someone only that part is shown, because the rest may itself be hidden. */
  private crop(image: GameObjects.Image, { over, x, y }: Item) {
    if (!over) {
      if (image.isCropped) image.setCrop()
      return
    }
    const by = PX / this.coarse,
      left = Math.floor((over.x - x) * by),
      top = Math.floor((over.y - y) * by)
    image.setCrop(
      left,
      top,
      Math.ceil((over.x + over.w - x) * by) - left,
      Math.ceil((over.y + over.h - y) * by) - top,
    )
  }

  private leaveHouse() {
    for (const inside of ['house', 'dive', 'track'])
      if (this.scene.isActive(inside)) {
        this.scene.stop(inside)
        this.scene.wake()
      }
  }

  /** Puts the player next to somebody, not onto them. */
  private join({ x, y }: { x: number; y: number }) {
    let at = { x, y }
    for (let turn = 0; turn < 8; turn++) {
      const beside = {
        x: Math.round(x + BESIDE * Math.cos((turn * Math.PI) / 4)),
        y: Math.round(y + BESIDE * Math.sin((turn * Math.PI) / 4)),
      }
      if (!fits(this.fleet, beside.x, beside.y)) continue
      at = beside
      break
    }
    this.teleport(at.x, at.y)
  }

  /** Takes the player to another place, out of a vehicle or a house, or only their view. */
  private teleport(x: number, y: number) {
    this.leaveHouse()
    // Beside a vehicle, not in it.
    const free = landing(this.fleet, { x, y }) ?? { x, y }
    if (this.look) Object.assign(this.look, free)
    else {
      Object.assign(this.man, { ...free, side: 0, step: 0 })
    }
    this.hideUntilDrawn()
  }

  /** Where the player stands or looks, also through binoculars. */
  private here() {
    const { man, spot } = this,
      { gaze } = this.gear
    return {
      ...this.placeAt(spot.x + gaze.x, spot.y + gaze.y),
      facing: spot === man && !gaze.x && !gaze.y ? FACING[man.side] : '',
    }
  }

  private placeAt(x: number, y: number) {
    return {
      x: x / M,
      y: y / M,
      street:
        (this.scene.isActive('dive')
          ? 'Im U-Boot, '
          : this.scene.isActive('track')
            ? 'Auf dem Testgelände, '
            : this.scene.isSleeping()
              ? 'Im Haus, '
              : '') + this.map.called(x, y),
      facing: '',
    }
  }

  /** Takes a picture of all that is seen, for a note. */
  private shoot(): Promise<Shot> {
    return new Promise((resolve) => {
      const done = (image?: HTMLImageElement) => {
        clearTimeout(late)
        const place = this.here(),
          view = { ...this.view },
          // Inside a house, the whole picture shows one place of the village.
          inside = this.scene.isSleeping()
        resolve({
          place,
          image,
          spot: inside
            ? undefined
            : {
                u: (place.x * M - view.x) / view.w,
                v: (place.y * M - view.y) / view.h,
              },
          at: ({ u, v }) =>
            inside
              ? place
              : this.placeAt(view.x + u * view.w, view.y + v * view.h),
        })
      }
      // A note without a picture is better than none.
      const late = setTimeout(done, 3000)
      this.game.renderer.snapshot((image) =>
        done(image instanceof HTMLImageElement ? image : undefined),
      )
    })
  }

  /** What the debug display shows about the village. */
  private running() {
    const { street, x, y } = this.here(),
      { count, bytes } = this.store.size,
      { map, painter, fleet } = this
    return {
      street,
      place: `${street}, x ${Math.round(x)} m, y ${Math.round(y)} m`,
      textures: count,
      memory: bytes,
      kept: map.bytes + painter.bytes + fleet.bytes,
      zoom: `${this.step + 1} von ${this.steps.length}`,
      players: this.players,
    }
  }

  /** Seen for a moment where a wide view is not drawn yet. */
  private showOverview() {
    const { map } = this
    map.surveying = true
    // The start does not wait for it; the mini map is empty until then.
    this.painter.survey(({ season, plain, sheet }) => {
      const canvas = map.overview(plain)
      if (this.overview) this.hide(this.overview)
      this.overview = this.show(
        canvas,
        map.left * M,
        0,
        this.store.take(canvas),
      )
      this.overview.image.setDepth(-3)
      map.sheet = { season, canvas: sheetOf(sheet) }
      map.surveying = false
    })
  }

  /** Draws a railway bridge as soon as one comes near it. */
  private showBridges() {
    const { centerX, width } = this.cameras.main.worldView
    for (const x of [this.man.x, centerX])
      for (const d of this.map.bridge(x, width + 200 * M)) {
        const { image } = this.showItem(d),
          tunnel = this.map.world.underpasses?.find((t) => t === d.id)
        if (tunnel) this.lids.push({ tunnel, image })
      }
    // Whoever walks below sees the tunnel instead of what lies on it.
    this.map.lifted = null
    for (const { tunnel, image } of this.lids) {
      const below = isBelow(tunnel, this.man.x, this.man.y),
        to = below ? LIFTED : 1
      if (below) this.map.lifted = tunnel
      image.setAlpha(image.alpha + (to - image.alpha) * 0.2)
    }
  }

  private showItem(item: Item) {
    const shown = this.show(item.c, item.x, item.y)
    shown.image.setDepth(item.base)
    return shown
  }

  /** Large pictures that are seen side by side need a texture of their own, a `key`. */
  private show(canvas: Canvas, x: number, y: number, key?: string): Shown {
    const ratio = (canvas.w * PX) / canvas.width,
      // Some pictures have finer pixels, but lie on the same grid as the others.
      fine = ratio < 0.75,
      coarse = fine ? ratio : Math.round(ratio),
      grid = Math.max(1, coarse),
      image = this.add
        .image(
          Math.floor((x * PX) / grid) * grid,
          Math.floor((y * PX) / grid) * grid,
          ...(key
            ? ([key] satisfies Shared)
            : fine
              ? ([this.store.fine(canvas)] satisfies Shared)
              : this.store.share(canvas)),
        )
        .setScale(coarse)
        .setOrigin(0, 0)
    return { canvas, image, coarse }
  }

  private hide({ canvas, image }: Shown) {
    image.destroy()
    this.store.release(canvas)
  }

  private close() {
    this.events.off(Scenes.Events.WAKE, this.comeOut, this)
    this.scale.off(Scale.Events.RESIZE, this.resize, this)
    this.input.keyboard?.off('keydown-SPACE', this.jump, this)
    this.input.keyboard?.off('keydown-T', this.grip, this)
    this.input.keyboard?.off('keyup-T', this.letGo, this)
    removeEventListener('blur', this.letGo)
    this.fleet.cool()
    this.camping.close()
    this.brewing.close()
    this.campShown.clear()
    this.patchShown.clear()
    this.hatchShown.clear()
    this.snores.clear()
    this.jobShown.clear()
    this.jobButton?.remove()
    this.jobButton = undefined
    this.marked.clear()
    this.felled = 0
    this.trees = { version: -1, next: 0 }
    this.closePlants?.()
    this.closeBoard?.()
    this.closePoster?.()
    this.closeBoard?.()
    this.closeToys?.()
    this.afloat.clear()
    this.skyward.clear()
    this.rolling.clear()
    this.lens?.remove()
    this.lens = undefined
    this.aloft.clear()
    this.ears.leave()
    this.removeQuick.forEach((remove) => remove())
    this.todoPanel?.remove()
    this.todoPanel = undefined
    this.removeCalls?.()
    this.removeCalls = undefined
    this.removeForecast?.()
    this.removeForecast = undefined
    this.removeTimetable?.()
    this.removeTimetable = undefined
    this.play.close()
    this.online?.close()
    this.online = undefined
    this.chat?.remove()
    this.chat = undefined
    this.friends?.remove()
    this.friends = undefined
    this.players = null
    this.others.receive([], null, 0)
    this.guests.clear()
    this.names?.remove()
    this.names = undefined
    this.risen.clear()
    this.removeNotes?.()
    this.removeMenu?.()
    this.removeMenu = undefined
    this.debug?.remove()
    this.debug = undefined
    this.input.off('pointerup', this.tap, this)
    if (this.coordinates) {
      this.events.off(Scenes.Events.SLEEP, this.coordinates.forget)
      this.coordinates.remove()
      this.coordinates = undefined
    }
    this.stopTrial()
    this.look?.remove()
    this.look = undefined
    this.dark.remove()
    closeAccount()
    closeArea()
    closeBuilder()
    this.input.keyboard?.off('keydown', this.doKey, this)
    this.input.keyboard?.off('keydown', this.zoomKey, this)
    this.input.off('wheel', this.zoomWheel, this)
    this.hud?.remove()
    this.hud = undefined
    this.laid.clear()
    this.painter.close()
    this.wide.coarse = 0
    this.things.clear()
    this.living.clear()
    this.flying.clear()
    this.presents.clear()
    this.filled.clear()
    this.blocked.clear()
    this.store.clear()
  }
}
