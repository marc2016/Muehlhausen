import type { GameObjects } from 'phaser'

import type { Stage } from '../brew/taproom'
import { hash, type Look } from '../map/art'
import { bubble } from '../map/creatures'
import { EDGE } from '../map/furniture'
import type { Action } from '../map/hud'
import { WALL } from '../map/interior'
import { height, type Side, type Walker } from '../map/player'
import { pose } from '../map/poses'
import type { Effect } from '../sound/effects'
import {
  arm,
  ball,
  CLOCK,
  clockFace,
  frontWall,
  note,
  schoolShell,
  SCREEN,
  screen,
} from './art'
import {
  BACK,
  MIDDLE,
  type Point,
  type Room,
  School,
  type Setting,
  type Spot,
  type Stand,
} from './building'
import {
  CARERS,
  CARETAKER,
  comesAt,
  PUPILS,
  SECRETARY,
  SIZE,
  stays,
  TEACHERS,
} from './people'
import {
  BEFORE,
  CARE,
  COACH,
  EATING,
  GYM,
  momentOf,
  PRAISE,
  QUIET,
  READING,
  TASK,
  type Task,
  taskOf,
} from './talk'
import {
  CLASSES,
  has,
  news,
  type Now,
  nowAt,
  pupilAt,
  subjectOf,
  teacherAt,
} from './times'

/** So fast they walk through the school, in units per second. */
const PACE = 52
/** So long it takes at most until somebody sets out after the bell, in seconds. */
const DAWDLE = 7
/** Who is further away from the player is not drawn anew. */
const NEAR = 520
const ABOVE = 1e5
/** The player can take a free seat from here. */
const REACH = 20
/** The oval in the gym on which they run. */
const OVAL = { x: 122, y: 60, w: 62, h: 32 }

interface Place {
  room: Room
  spot: Spot
  runs?: number
}
interface Person extends Walker {
  look: Look
  /** Where they want to be now; null is outside. */
  wish(now: Now): Place | null
  place: Place | null
  /** Where they still walk. */
  path: Point[]
  wait: number
  seed: number
  image?: GameObjects.Image
  arm?: GameObjects.Image
}

export interface Hall {
  stage: Stage
  man: Walker
  clock(): Date
  night: boolean
  rain: boolean
  tell(text: string): void
  sound(effect: Effect, volume?: number): void
}

const pick = <T>(list: readonly T[], n: number): T =>
  list[Math.floor(hash(n, 7, 971) * list.length)]

/** What goes on in the school: lessons, breakfast, sport and the afternoon. */
export class SchoolDay {
  readonly school = new School()
  private readonly around: Hall
  private readonly people: Person[] = []
  private readonly teachers: Person[] = []
  private readonly pupils: Person[][] = []
  private readonly tables: {
    stand: Stand
    room: Room
    image: GameObjects.Image
  }[] = []
  private readonly boards: { room: Room; image: GameObjects.Image }[] = []
  private readonly clocks: GameObjects.Image[] = []
  private readonly bubbles: GameObjects.Image[] = []
  private balls: GameObjects.Image[] = []
  private notes: GameObjects.Image[] = []
  private now: Now
  private bell = ''
  private minute = -1
  private settings = ''
  /** The seat of the player. */
  private seat: { room: Room; spot: Spot } | null = null
  private settling = false
  /** The task for which the player has raised a hand, and the one they answered. */
  private raised = -1
  private told = ''

  constructor(around: Hall) {
    this.around = around
    const { stage, night } = around,
      { school } = this,
      { rooms, stands, hall } = school
    this.now = nowAt(around.clock())
    stage.show(schoolShell(school, night), -EDGE, -EDGE - WALL, -1)
    const front = rooms.filter(({ y }) => y),
      at = front.indexOf(hall)
    // The hall is open towards the corridor.
    for (const part of [front.slice(0, at), front.slice(at + 1)])
      stage.show(frontWall(part, night), part[0].x, BACK - WALL - 5, BACK - 0.1)
    for (const stand of stands) {
      const c = stand.draw(),
        image = stage.show(c, stand.x, stand.y - c.h + 1, stand.y)
      const room = school.at(stand.x + 5, stand.y - 1)
      if (room && (stand.as || stand.chair))
        this.tables.push({ stand, room, image })
    }
    for (const room of rooms) {
      if (room.group === undefined) continue
      const blank = stage.once('blank', () => screen('', [])),
        depth = room.y - 0.05
      this.boards.push({
        room,
        image: stage.show(blank, room.x + SCREEN.x, room.y + SCREEN.y, depth),
      })
      this.clocks.push(
        stage.show(
          stage.once('face', () => clockFace(0)),
          room.x + CLOCK.x,
          room.y + CLOCK.y,
          depth,
        ),
      )
    }
    this.cast()
    for (let i = 0; i < 3; i++)
      this.bubbles.push(
        stage
          .show(
            stage.once('"…', () => bubble('…')),
            0,
            0,
            ABOVE,
          )
          .setVisible(false),
      )
    for (let i = 0; i < 3; i++) {
      this.balls.push(
        stage
          .show(
            stage.once(`ball${i}`, () =>
              ball(['#e8872e', '#d9483a', '#3a7ad8'][i]),
            ),
            0,
            0,
            0,
          )
          .setVisible(false),
      )
      this.notes.push(
        stage
          .show(
            stage.once(`note${i}`, () => note(i * 2)),
            0,
            0,
            ABOVE,
          )
          .setVisible(false),
      )
    }
    this.furnish()
    this.update(0, 0, 0, 0)
    this.bell = this.ring
    around.tell(
      `Osterfeldschule. ${news(this.now, around.clock(), around.rain)}`,
    )
  }

  private room(kind: Room['kind'], group?: number): Room {
    return this.school.rooms.find(
      (r) => r.kind === kind && (group === undefined || r.group === group),
    )!
  }
  private spots(room: Room) {
    return this.school.spots.get(room)!
  }

  /** A place beside the furniture, for somebody who works there. */
  private post(
    room: Room,
    dx: number,
    dy: number,
    aside: number,
    side: Side = 0,
  ) {
    const x = room.x + dx,
      y = room.y + dy
    return {
      room,
      spot: {
        x,
        y,
        side,
        way: [
          [room.x + aside, y],
          [room.x + aside, room.y + 102],
          [room.door, room.y + 102],
        ] as Point[],
      },
    }
  }

  private cast() {
    const gym = this.room('gym'),
      care = this.room('care'),
      library = this.room('library'),
      staff = this.room('staff'),
      groups = CLASSES.map((_, n) => this.room('class', n)),
      all = (room: Room) => this.spots(room).map((spot) => ({ room, spot })),
      extra = all(groups[0]),
      short = [...all(library), ...all(care), ...extra],
      long = [...all(care), ...all(library), ...extra],
      add = (look: Look, seed: number, wish: Person['wish']) => {
        const one: Person = {
          look,
          seed,
          wish,
          place: wish(this.now),
          path: [],
          wait: 0,
          x: 0,
          y: 0,
          side: 0,
          step: 0,
        }
        this.settle(one)
        this.people.push(one)
        return one
      },
      { rain } = this.around
    let later = 0
    groups.forEach((room, group) => {
      const mine: Person[] = []
      for (let i = 0; i < SIZE; i++) {
        const id = group * SIZE + i,
          stay = stays(id),
          place = stay ? later++ : 0
        mine.push(
          add(PUPILS[id], id, (now) => {
            switch (pupilAt(group, stay, now, rain)) {
              case 'class':
                // Before eight they come one after the other.
                return now.phase === 'open' && now.minute < comesAt(id)
                  ? null
                  : { room, spot: this.spots(room)[i] }
              case 'gym':
                return { room: gym, spot: this.spots(gym)[i], runs: i }
              case 'library':
                return short[place]
              case 'care':
                // In the afternoon half of them play outside.
                return now.phase === 'play' && !rain && id % 2
                  ? null
                  : long[place]
              default:
                return null
            }
          }),
        )
      }
      this.pupils.push(mine)
      const desk = this.post(room, 109, 40, 110),
        whistle = this.post(gym, OVAL.x, OVAL.y + 4, OVAL.x),
        tea = { room: staff, spot: this.spots(staff)[group % 6] }
      this.teachers.push(
        add(TEACHERS[group], 200 + group, (now) => {
          const at = teacherAt(group, now, rain)
          return at === 'class'
            ? desk
            : at === 'gym'
              ? whistle
              : at === 'staff'
                ? tea
                : null
        }),
      )
    })
    const counter = this.post(care, 46, 22, 46),
      rug = this.post(care, 182, 66, 182)
    add(CARERS[0], 221, ({ phase, minute }) =>
      phase === 'closed' || minute < 690 ? null : counter,
    )
    add(CARERS[1], 222, ({ phase, minute }) =>
      phase === 'closed' || minute < 690
        ? null
        : minute < 750
          ? this.post(library, 72, 60, 72)
          : rug,
    )
    const office = this.room('office')
    add(SECRETARY, 231, ({ phase, minute }) =>
      phase === 'closed' || minute > 810
        ? null
        : { room: office, spot: this.spots(office)[0] },
    )
    const { hall } = this.school
    add(CARETAKER, 235, ({ phase }) =>
      phase === 'closed' ? null : { room: hall, spot: this.spots(hall)[0] },
    )
  }

  /** Puts somebody where they belong at once. */
  private settle(one: Person) {
    const { place } = one
    one.path = []
    if (!place) return
    const { x, y, side } = place.spot
    Object.assign(one, { x, y, side, step: 0 })
  }

  /** From where somebody is to the corridor, and on to the new place. */
  private send(one: Person, to: Place | null) {
    const { school } = this,
      from = one.place,
      path: Point[] = []
    if (from) {
      const way = school.out(from.room, from.spot)
      // Who runs in the gym leaves the oval first.
      path.push(...(from.runs === undefined ? way : way.slice(1)))
    } else {
      const [x, y] = school.exit[1]
      Object.assign(one, { x, y })
      path.push(school.exit[0])
    }
    if (to) {
      path.push(...school.out(to.room, to.spot).reverse())
      path.push([to.spot.x, to.spot.y])
    } else path.push(...school.exit)
    // They do not all walk in the same line.
    const aside = hash(one.seed, 5, 972) * 12 - 6,
      lane = hash(one.seed, 6, 972) * 18 - 9
    one.place = to
    one.path = path.map(([x, y]): Point => [
      x === school.door ? x + aside : x,
      y === MIDDLE ? y + lane : y,
    ])
  }

  private get ring() {
    const { phase, lesson } = this.now
    return `${phase}${lesson}`
  }

  /** What lies on the tables of a room. */
  private setting({ kind, group }: Room): Setting {
    const { now } = this,
      { phase, lesson, day } = now
    if (kind === 'care')
      return phase === 'homework'
        ? 'work'
        : phase === 'play'
          ? 'art'
          : phase === 'lesson' && lesson === 5
            ? 'food'
            : 'empty'
    if (phase === 'closed' || group === undefined) return 'empty'
    if (phase === 'breakfast') return 'food'
    if (!has(group, now))
      // Who finds no seat in the care sits in the first classroom.
      return !group &&
        (lesson === 5 || phase === 'homework' || phase === 'play')
        ? 'work'
        : 'empty'
    return phase === 'lesson' && subjectOf(group, day, lesson) === 'Kunst'
      ? 'art'
      : 'work'
  }

  private furnish() {
    const { stage } = this.around,
      want = this.tables.map(({ room }) => this.setting(room)),
      key = want.join()
    if (key === this.settings) return
    this.settings = key
    this.tables.forEach(({ stand, room, image }, i) => {
      if (stand.chair) return image.setVisible(want[i] !== 'empty')
      const draw = stand.as?.[want[i]] ?? stand.draw,
        c = stage.once(`table${room.kind}${want[i]}`, draw)
      stage.change(image, c, stand.x, stand.y - c.h + 1, stand.y)
    })
  }

  /** Does the player sit at a desk? */
  get seated() {
    return !!this.seat
  }

  /** Goes on for some seconds. Returns whether the player stays where they are. */
  update(seconds: number, time: number, x: number, y: number): boolean {
    const { around } = this,
      clock = around.clock()
    this.now = nowAt(clock)
    if (this.bell && this.bell !== this.ring) {
      this.bell = this.ring
      around.sound('gong', 0.8)
      around.tell(news(this.now, clock, around.rain))
      if (this.now.phase !== 'lesson') this.stand()
    }
    this.furnish()
    this.tick()
    for (const one of this.people) this.live(one, seconds, time)
    this.talk(time)
    this.play(time)
    if (!this.seat) return false
    if (Math.hypot(x, y) < 0.15) this.settling = false
    else if (!this.settling) {
      this.stand()
      return false
    }
    return true
  }

  private tick() {
    const minute = Math.floor(this.now.minute)
    if (minute === this.minute) return
    this.minute = minute
    const { stage } = this.around,
      // All twelve hours are 720 pictures; the scene forgets them at the door.
      face = stage.once(`clock${minute % 720}`, () => clockFace(minute))
    this.boards.forEach(({ room }, i) =>
      stage.change(
        this.clocks[i],
        face,
        room.x + CLOCK.x,
        room.y + CLOCK.y,
        room.y - 0.05,
      ),
    )
  }

  private live(one: Person, seconds: number, time: number) {
    const { now, around } = this
    if (!one.path.length) {
      const to = one.wish(now)
      if (to?.spot !== one.place?.spot) {
        if (one.wait <= 0) one.wait = 0.3 + hash(one.seed, 4, 972) * DAWDLE
        one.wait -= seconds
        if (one.wait <= 0) this.send(one, to)
      }
    }
    let left = PACE * (one.look.child ? 1.15 : 1) * seconds
    while (one.path.length && left > 0) {
      const [x, y] = one.path[0],
        dx = x - one.x,
        dy = y - one.y,
        far = Math.hypot(dx, dy),
        go = Math.min(far, left)
      if (far > 0.01) {
        one.x += (dx / far) * go
        one.y += (dy / far) * go
        one.side =
          Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0
        one.step += go / 9
      }
      left -= go
      if (go < far) break
      one.path.shift()
      if (!one.path.length) {
        one.step = 0
        if (one.place) one.side = one.place.spot.side
      }
    }
    const walking = one.path.length > 0,
      { place } = one,
      here = walking || !!place
    one.lift = undefined
    if (!walking && place) this.act(one, place, seconds, time)
    const near = here && Math.abs(one.x - around.man.x) < NEAR
    if (!near) {
      one.image?.setVisible(false)
      return
    }
    const sits = !walking && place?.spot.sits,
      // From behind one does not see that somebody sits; the chair shows it.
      c =
        sits && one.side === 0
          ? pose(one.look, 0, 0, true)
          : pose(one.look, one.side, Math.floor(one.step) % 4),
      low = sits && one.side === 3 ? 3 : 0
    one.image ??= around.stage.show(c, 0, 0, 0)
    around.stage.change(
      one.image,
      c,
      one.x - c.w / 2,
      one.y + 1 - c.h + low - height(one),
      one.y,
    )
    one.image.setVisible(true)
  }

  /** What somebody does at their place. */
  private act(one: Person, place: Place, seconds: number, time: number) {
    const { room, spot, runs } = place
    if (runs !== undefined) {
      // They run around the gym, and now and then they do star jumps.
      const turn = time % 44
      if (turn > 30) {
        one.side = 0
        one.step = 0
        const hop = Math.abs(Math.sin(time * 5 + runs * 0.4))
        one.lift = { x: 0, y: hop * 6 }
        return
      }
      const lap = Math.floor(time / 44) * 30 + turn,
        a = (runs / 10) * Math.PI * 2 + lap * 0.55,
        x = room.x + OVAL.x + Math.cos(a) * OVAL.w,
        y = OVAL.y + Math.sin(a) * OVAL.h,
        dx = x - one.x,
        dy = y - one.y,
        far = Math.hypot(dx, dy),
        most = 75 * seconds
      const part = far > most && far ? most / far : 1
      one.x += dx * part
      one.y += dy * part
      if (Math.abs(dx) > Math.abs(dy)) one.side = dx < 0 ? 1 : 2
      else if (far > 0.01) one.side = dy < 0 ? 3 : 0
      one.step += Math.min(far, most) / 8
      return
    }
    const teacher = this.teachers.indexOf(one)
    if (teacher >= 0 && room.group !== undefined && this.taught(room)) {
      // While they work the teacher walks around and looks at it.
      const t = this.taskTime(room),
        quiet = t - 10.5,
        long = TASK - 10.5,
        goal = [spot.x, spot.y + 38],
        part =
          quiet < 0 ? 0 : Math.min(1, Math.sin((quiet / long) * Math.PI) * 1.6),
        y = spot.y + (goal[1] - spot.y) * part
      const moved = Math.abs(y - one.y)
      if (moved > 0.02 && quiet > 0) {
        one.side = y > one.y ? 0 : 3
        one.step += moved / 9
      } else {
        one.step = 0
        one.side = quiet > 0 ? 1 : t < 1.5 ? 1 : 0
      }
      one.y = y
    }
  }

  /** Is there a lesson at the desks of this room now? */
  private taught({ group }: Room): boolean {
    const { now } = this
    return (
      group !== undefined &&
      now.phase === 'lesson' &&
      has(group, now) &&
      subjectOf(group, now.day, now.lesson) !== 'Sport'
    )
  }
  /** The classes do not ask all at the same moment. */
  private seconds(room: Room) {
    return this.now.minute * 60 + (room.group ?? 0) * 5
  }
  private taskTime(room: Room) {
    return this.seconds(room) % TASK
  }
  private task(room: Room): { n: number; task: Task } | null {
    const group = room.group!,
      { day, lesson } = this.now
    if (!this.taught(room)) return null
    const subject = subjectOf(group, day, lesson)
    if (subject === 'Sport') return null
    const n = Math.floor(this.seconds(room) / TASK)
    return { n, task: taskOf(subject, group, n % 24) }
  }

  /** The room that the player is in, or beside. */
  private get focus() {
    const { man } = this.around,
      { school } = this
    return (
      school.at(man.x, man.y) ??
      school.rooms
        .filter(({ kind }) => kind !== 'hall' && kind !== 'toilet')
        .sort(
          (a, b) =>
            Math.hypot(a.x + a.w / 2 - man.x, a.y + 60 - man.y) -
            Math.hypot(b.x + b.w / 2 - man.x, b.y + 60 - man.y),
        )[0]
    )
  }

  /** Writes on the boards, and shows who raises a hand and who speaks. */
  private talk(time: number) {
    const { stage, man } = this.around,
      said: [who: { x: number; y: number }, words: string][] = [],
      focus = this.focus
    for (const mine of this.pupils)
      for (const one of mine) one.arm?.setVisible(false)
    this.boards.forEach(({ room, image }) => {
      if (Math.abs(room.x + room.w / 2 - man.x) > NEAR) return
      const group = room.group!,
        now = this.task(room),
        moment = momentOf(this.seconds(room)),
        { phase, day, lesson } = this.now
      let title = '',
        lines: readonly string[] = []
      if (now) {
        title = subjectOf(group, day, lesson)
        const done = moment === 'praise' || moment === 'quiet'
        lines = done ? [now.task.solved] : now.task.board
      } else if (phase === 'open')
        [title, lines] = ['Guten Morgen!', [`Klasse ${CLASSES[group]}`]]
      else if (phase === 'breakfast')
        [title, lines] = ['Frühstück', ['Guten Appetit!']]
      else if (phase === 'break' && has(group, this.now))
        [title, lines] = ['Pause', ['bis gleich!']]
      const c = stage.once(`screen${title}${lines.join()}`, () =>
        screen(title, lines),
      )
      stage.change(
        image,
        c,
        room.x + SCREEN.x,
        room.y + SCREEN.y,
        room.y - 0.05,
      )
      if (!now) return
      const teacher = this.teachers[group],
        there = this.pupils[group].filter(
          (one) => !one.path.length && one.place?.room === room,
        ),
        sits = this.seat?.room === room
      if (teacher.path.length || there.length < 4) return
      const clever = there[Math.floor(hash(now.n, group, 973) * there.length)],
        mine = sits && this.raised === now.n
      if (moment === 'hands' || moment === 'answers')
        for (const one of there) {
          const first = one === clever && !mine
          if (
            !first &&
            (hash(now.n, one.seed, 974) > 0.45 || moment === 'answers')
          )
            continue
          const c = stage.once(`arm${one.seed}`, () => arm(one.look))
          one.arm ??= stage.show(c, 0, 0, 0)
          stage.change(one.arm, c, one.x + 3, one.y - 27, one.y + 0.1)
          one.arm.setVisible(true)
        }
      if (room !== focus) return
      const { task, n } = now
      if (moment === 'asks' || moment === 'hands')
        said.push([teacher, task.ask])
      if (moment === 'answers') said.push([mine ? man : clever, task.answer])
      if (moment === 'praise') said.push([teacher, pick(PRAISE, n + group)])
      if (moment === 'quiet' && this.taskTime(room) < 14)
        said.push([teacher, pick(QUIET, n)])
    })
    if (!said.length) {
      const words = this.chat(focus)
      // Now and then one of them says something.
      const slot = Math.floor(time / 4)
      if (words.length && time % 4 < 3) {
        const all = this.people.filter(
          (one) =>
            !one.path.length && one.place?.room === focus && !!one.look.child,
        )
        if (all.length) said.push([pick(all, slot), pick(words, slot * 3 + 1)])
        const coach = this.teachers.find(({ place }) => place?.room === focus)
        if (focus.kind === 'gym' && coach && slot % 3 === 0)
          said.splice(0, 1, [coach, pick(COACH, slot)])
      }
    }
    this.bubbles.forEach((image, i) => {
      image.setVisible(i < said.length)
      if (i >= said.length) return
      const [who, words] = said[i],
        c = stage.once(`"${words}`, () => bubble(words))
      // It may not reach over the edge of the school.
      const x = Math.max(-8, Math.min(this.school.w + 8 - c.w, who.x - c.w / 2))
      stage.change(image, c, x, who.y - 30 - c.h, ABOVE)
    })
  }

  private chat({ kind }: Room): readonly string[] {
    const { phase } = this.now
    switch (kind) {
      case 'class':
        return phase === 'breakfast'
          ? EATING
          : phase === 'open'
            ? BEFORE
            : phase === 'homework'
              ? CARE.homework
              : phase === 'play'
                ? CARE.play
                : []
      case 'library':
        return READING
      case 'gym':
        return GYM
      case 'care':
        return phase === 'homework'
          ? CARE.homework
          : phase === 'play'
            ? CARE.play
            : CARE.lunch
      default:
        return []
    }
  }

  /** Notes rise where they sing. */
  private play(time: number) {
    const { stage } = this.around,
      { day, lesson } = this.now,
      focus = this.focus,
      sings =
        this.taught(focus) &&
        subjectOf(focus.group!, day, lesson) === 'Musik' &&
        this.pupils[focus.group!].filter(({ path }) => !path.length)
    this.notes.forEach((image, i) => {
      image.setVisible(!!sings)
      if (!sings || !sings.length) return
      const t = (time * 0.5 + i / 3) % 1,
        one = sings[(Math.floor(time * 0.5 + i / 3) * 3 + i * 4) % sings.length]
      image.setAlpha(1 - t)
      stage.change(
        image,
        stage.once(`note${i}`, () => note(i * 2)),
        one.x + 4 + Math.sin(t * 6) * 2,
        one.y - 30 - t * 12,
        ABOVE,
      )
    })
    // Balls fly across the gym while they stand and hop.
    const gym = this.room('gym'),
      busy =
        time % 44 > 30 &&
        this.people.some(
          ({ place, path }) => place?.room === gym && !path.length,
        )
    this.balls.forEach((image, i) => {
      image.setVisible(busy)
      if (!busy) return
      const t = (time * 0.7 + i * 0.3) % 2,
        p = t < 1 ? t : 2 - t,
        y = 40 + i * 22
      stage.change(
        image,
        stage.once(`ball${i}`, () => ball('#d9483a')),
        gym.x + 60 + p * 120,
        y - 10 - Math.sin(p * Math.PI) * 18,
        y,
      )
    })
  }

  /** A free seat beside the player. */
  private get free() {
    const { man } = this.around,
      room = this.school.at(man.x, man.y)
    if (!room || room.group === undefined) return null
    const spot = this.spots(room)
      .slice(SIZE)
      .find((s) => Math.hypot(s.x - man.x, s.y - man.y) < REACH)
    return spot ? { room, spot } : null
  }

  private sit() {
    const free = this.free
    if (!free) return
    const { x, y } = free.spot
    this.seat = free
    this.settling = true
    Object.assign(this.around.man, { x, y, side: 3, step: 0, air: 0 })
  }
  private stand() {
    const { seat } = this
    if (!seat) return
    // Back to the aisle beside the desk, where nothing is in the way.
    const [x, y] = seat.spot.way[0]
    Object.assign(this.around.man, { x, y })
    this.seat = null
  }

  private raise() {
    const { seat } = this,
      now = seat && this.task(seat.room)
    if (!now) return
    this.raised = now.n
    this.around.sound('tick')
    this.around.tell('Du meldest dich und kommst dran.')
  }

  /** Has the school closed meanwhile? */
  get over() {
    return this.now.phase === 'closed'
  }

  /** What can be done here, if it is not the same as before. */
  news(): Action[] | undefined {
    const { seat } = this,
      list: Action[] = []
    if (seat) {
      const now = this.task(seat.room),
        moment = momentOf(this.seconds(seat.room))
      if (
        now &&
        this.raised !== now.n &&
        (moment === 'asks' || moment === 'hands')
      )
        list.push({ label: 'Melden', button: 'A', run: () => this.raise() })
      list.push({
        label: 'Aufstehen',
        button: list.length ? 'L1' : 'A',
        run: () => this.stand(),
      })
    } else if (this.free)
      list.push({ label: 'Hinsetzen', button: 'A', run: () => this.sit() })
    const told = list.map(({ label }) => label).join()
    if (told === this.told) return
    this.told = told
    return list
  }
}
