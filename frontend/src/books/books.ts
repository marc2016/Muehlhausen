/**
 * The books of the shop at the market place, by the name they have in saved games. All of
 * them were written for the game.
 */
export const BOOKS = {
  donkeyBook: {
    title: 'Der Esel vom Brunnen',
    colour: '#c8432f',
    pages: [
      'Auf dem Markt in Unna steht ein Esel auf einem Brunnen. Tagsüber hält er ganz still, denn er hat einen guten Ruf zu verlieren. Die Tauben wissen es besser. Sie haben ihn gähnen sehen.',
      'Eines Nachts, als das letzte Fenster dunkel war, stieg er hinunter. Seine Hufe klapperten über das Pflaster, an den leeren Marktständen vorbei. Unter dem letzten lag eine Möhre. Sie war krumm und schmeckte nach Abenteuer.',
      'Er lief bis zum Hellweg und lauschte. Aus der Ferne pfiff ein Güterzug. „Einmal mitfahren“, dachte der Esel. Dann dachte er an die Kinder, die ihn morgens begrüßen, und kehrte um.',
      'Als die Sonne aufging, stand er wieder auf seinem Platz. Nur ein Stück Möhrengrün hing ihm noch im Maul. Ein Kind sah es und sagte nichts. Seitdem liegt jeden Freitag eine Möhre am Brunnen.',
    ],
  },
  trainBook: {
    title: 'Der letzte Zug nach Uelzen',
    colour: '#2f5a8f',
    pages: [
      'Frau Brandt fuhr seit vierzig Jahren mit dem letzten Zug nach Hause. Immer dritter Wagen, immer links am Fenster. An diesem Abend saß dort schon jemand: ein Koffer, und weit und breit niemand, dem er gehörte.',
      'Auf dem Anhänger stand nur: „Bitte mitnehmen.“ Der Schaffner hob die Schultern. „Den sehe ich seit drei Tagen“, sagte er. „Er steigt nie aus.“ Der Zug ruckelte durch die Felder, und im Koffer klirrte es leise.',
      'Kurz vor Uelzen hielt Frau Brandt es nicht mehr aus. Klick, machte das Schloss. Im Koffer lagen zwei Tassen, eine Thermoskanne und ein Zettel: „Für alle, die immer allein am Fenster sitzen.“',
      'Der Kakao war noch warm. Der Schaffner setzte sich dazu, nur bis zur nächsten Station. Am Morgen war die Kanne gespült und wieder gefüllt. Und der Koffer fuhr weiter, dritter Wagen, links am Fenster.',
    ],
  },
  starBook: {
    title: 'Sterne über dem Hellweg',
    colour: '#4a3f7a',
    pages: [
      'Such dir einen dunklen Platz, zum Beispiel einen Feldweg zwischen den Dörfern. Nach einer Viertelstunde haben sich deine Augen an die Nacht gewöhnt. Erst dann zeigen sich die schwachen Sterne.',
      'Der Große Wagen ist das ganze Jahr zu sehen. Verlängere die hintere Kante seines Kastens etwa fünfmal nach oben, dann triffst du den Polarstern. Er steht immer im Norden. So findest du nachts nach Hause.',
      'Im Winter steht der Orion im Süden. Drei Sterne in einer Reihe sind sein Gürtel. Links oben leuchtet rötlich die Beteigeuze, rechts unten bläulich der Rigel.',
      'Im Sommer bilden drei helle Sterne ein großes Dreieck: Wega, Deneb und Atair. Mitten hindurch zieht sich die Milchstraße. Und Mitte August fallen besonders viele Sternschnuppen. Wünschen nicht vergessen!',
    ],
  },
} as const
export type BookName = keyof typeof BOOKS

export const isBook = (name: string): name is BookName =>
  Object.hasOwn(BOOKS, name)
