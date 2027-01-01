# Design

## Decisions

- **Only the look changes.** The list is applied after everything else is placed. No building, tree or path is added, moved or removed by it, apart from the shelter and the board.
- **Found by place.** An entry names a point inside its house. The build stops if there is no house, so a change in the map data is noticed.
- **Two more fields instead of house types.** `upper` and `gable` cover brick below timber framing, slate gables and boarded upper storeys.
- **Painters skip mixed fronts.** They paint whole plastered fronts, so houses with `upper` are not offered to them.
- **No photo in the repository.** Photos of Mapillary are under CC BY-SA 4.0. Only facts are read from them; names of firms, people and number plates are left out.
