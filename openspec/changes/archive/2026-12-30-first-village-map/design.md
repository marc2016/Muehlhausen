# Design

## Context

The drafts the owner approved draw ground, houses, trees and cars in code, pixel by pixel, without a tileset. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** a recognisable village; streets wide and connected enough for cars; the look of the drafts.

**Non-Goals:** driving rules and traffic (#6), farming, interiors, zooming out (#8), tractors (#9).

## Decisions

### Data from Overture Maps

Overture Maps redistributes OpenStreetMap as files that can be read for a small area. Only features whose geometry comes from OpenStreetMap are kept, so there is no machine-detected building. Some building heights are estimates by Microsoft, which are under the same licence. Business listings are left out, because many of them name private persons. The snapshot is in the repository, so rebuilding the map needs no network and gives the same result.

### Distances instead of tiles

A first version used 16-pixel tiles. Streets in Mühlhausen run at every angle and turned into staircases, and the map took 23 MB. Now `edges.png` holds the distance to the nearest edge of water, paved road and dirt road for every square metre, `walks.png` the same for pavements and garden paths, and `land.png` what covers the ground. The renderer computes each pixel from these, which gives smooth, organic edges as in the drafts. The game turns each 128-unit piece of ground into a Phaser texture when it comes into view.

### Scale: eight units are one metre

Real distances are kept. A car of the drafts is 50 units long, about six metres, and the narrowest drivable way is four metres wide. Village streets are drawn eight to 9.5 metres wide, wider than in reality, so that two cars pass each other easily.

### Buildings stand upright

The art shows houses from the front. Each group of touching buildings is therefore turned by its own angle until it is upright, then moved by at most six metres so that it leaves the streets free. Position and size stay close to reality. 

### What is real and what is invented

Real, where OpenStreetMap knows it: outlines of buildings, some roof shapes, floors and heights, traffic lights, zebra crossings, place signs, sports grounds, noise barriers and a few hedges and walls. From the aerial images: roof colours, solar panels, pools, trees outside the woods, and which fields carry corn. Invented, but the same on every build: façades, doors, most garden fences and hedges, shrubs, things in gardens, parked cars and street furniture. Street name signs show real names, but where they stand and which traffic signs a junction has follows from the kind of the streets. Photos of single houses can replace invented façades later.

### Aerial images are read once

The images are laid over the outlines from OpenStreetMap, which fit to about a metre. `read_aerial.py` stores only what it finds, about 100 KB, so the images need not be in the repository. Solar panels and pools were picked by eye, because dark roofs and panels have the same colour. The images are from early spring: fields that are green then carry corn that is ripe in summer.

### Heights as light and banks

The ground rises by about 45 metres from north to south. The map stays flat for walking and driving. Slopes are lit from the north-west, and on grass a bank marks every three metres of height where the ground is steep enough. The data have one value for about 30 metres, so walls, ditches and the railway embankment are not in them. Raising the picture itself was rejected, because buildings and streets would no longer fit the collisions.

### Two pixels per unit

All art is drawn in units of an eighth of a metre with two by two pixels each, so that the sizes of the drafts still hold and half units give the detail. The slowly changing values of the ground are computed for every second unit and blended, which keeps a 128-unit piece at about 17 ms.

### Paths and traffic lights

Buildings always show their front, whatever side the street is on. Slab paths therefore lead from each door around the house to the nearest street, and drives from the garages. Where a building hides a door, the door moves along the front. OpenStreetMap has several signal points for one way into a junction; one light is kept for each, on the right, and lights of opposing streets or of both sides of the railway bridge take turns.

### Collisions

Buildings, fences, trunks and street furniture block whole square metres. Water blocks where no road crosses it. The server can use the same files later.

### One renderer for game and preview

`frontend/src/map/` draws every picture on a canvas and says where it stands. The game shows these pictures as Phaser textures, sorted by their foot; the preview copies them to one canvas. Both therefore show the same. Textures leave the graphics memory when nothing in view uses them.

The game has one pixel for every pixel of the screen instead of the fixed 480 by 270 of the title, and enlarges the art by a whole number. The larger picture shows the fine art without blur on phones and desktops. Street name, height and credit are HTML above the canvas, so that the credit is a real link.

## Risks / Trade-offs

- [Four small buildings have no room beside the streets] → They are left out.
- [Lise-Meitner-Straße joins the other streets only south of the map] → It is visible but cannot be reached by road.
- [Drawing a piece of ground takes about 17 ms] → The game draws the next pieces ahead, one every few frames; zooming out (#8) will need a coarser picture of the ground.
