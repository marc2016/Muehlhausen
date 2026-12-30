# Design

## Context

The drafts the owner approved draw ground, houses, trees and cars in code, pixel by pixel, without a tileset. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** a recognisable village; streets wide and connected enough for cars; the look of the drafts.

**Non-Goals:** driving rules and traffic (#6), farming, interiors, zooming out (#8), tractors (#9).

## Decisions

### Data from Overture Maps

Overture Maps redistributes OpenStreetMap as files that can be read for a small area. Only features whose geometry comes from OpenStreetMap are kept, so there is one licence and no machine-detected building. Business listings are left out, because many of them name private persons. The snapshot is in the repository, so rebuilding the map needs no network and gives the same result.

### Distances instead of tiles

A first version used 16-pixel tiles. Streets in Mühlhausen run at every angle and turned into staircases, and the map took 23 MB. Now `edges.png` holds the distance to the nearest edge of water, paved road and dirt road for every square metre, and `land.png` what covers the ground. The renderer computes each pixel from these, which gives smooth, organic edges as in the drafts. The game can turn each 256-pixel piece of ground into a Phaser texture when it comes into view.

### Scale: eight pixels are one metre

Real distances are kept. A car of the drafts is 50 pixels long, about six metres, and the narrowest drivable way is four metres wide.

### Buildings stand upright

The art shows houses from the front. Each group of touching buildings is therefore turned by its own angle until it is upright, then moved by at most six metres so that it leaves the streets free. Position and size stay close to reality. Roofs, walls and doors are invented, but the same on every build.

### Collisions

Buildings, trunks and street furniture block whole square metres. Water blocks where no road crosses it. The server can use the same files later.

## Risks / Trade-offs

- [Four small buildings have no room beside the streets] → They are left out.
- [Lise-Meitner-Straße joins the other streets only south of the map] → It is visible but cannot be reached by road.
- [Drawing a piece of ground takes about 20 ms] → The preview draws the next pieces ahead while driving; zooming out (#8) will need a coarser picture of the ground.
