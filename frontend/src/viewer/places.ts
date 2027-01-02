/** Where one can jump to, in metres, and how near the view then is. */
export interface Place {
  name: string
  x: number
  y: number
  zoom: number
}

/** The first one is what the viewer opens with. */
export const PLACES: readonly Place[] = [
  { name: 'Markt', x: -2525, y: 1706, zoom: 6 },
  { name: 'Ganz Unna', x: -2400, y: 1400, zoom: 0.35 },
  { name: 'Stadtkirche', x: -2404, y: 1666, zoom: 6 },
  { name: 'Bahnhof Unna', x: -2370, y: 1228, zoom: 5 },
  { name: 'Rathaus', x: -2422, y: 1271, zoom: 5 },
  { name: 'Polizei', x: -2858, y: 1216, zoom: 5 },
  { name: 'Klinikum', x: -2880, y: 1438, zoom: 4 },
  { name: 'Lindenbrauerei', x: -2865, y: 1650, zoom: 5 },
  { name: 'Kreishaus', x: -2695, y: 830, zoom: 5 },
  { name: 'Kurpark', x: -2892, y: 445, zoom: 3 },
  { name: 'Rettungswache', x: -1311, y: 1800, zoom: 5 },
]
