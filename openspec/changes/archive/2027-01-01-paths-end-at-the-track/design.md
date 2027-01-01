# Design

- **Paths and tracks**: the field of distances of the slabs is cut by that of the dirt roads. The data stay as they are, so nothing on the map moves. Public paths are only cut where they end at a track, not where they cross it.
- **What the data show otherwise**: `SEEN_FROM_ABOVE` corrects single ways by their number in OpenStreetMap, as the data are fetched again from time to time.
- **Turned bench**: the thing has `west` as its fourth value, the side that it looks to. Its foot is the southern end, but it is sorted by its northern one, so that whoever sits is drawn in front of it. The server and saved games still know of a seat only as a place.
