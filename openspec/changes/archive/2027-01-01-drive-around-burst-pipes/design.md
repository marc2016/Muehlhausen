# Design

- **How far to wait.** A car changes to the side by 0.45 units for each unit on its way. The distance at which it waits follows from how far aside it has to go, instead of a fixed one.
- **Going back.** Only if it would get around from further back; otherwise a street that is wholly blocked would make cars go to and fro.
- **One-way streets** are written by hand in `tools/map/source/markings.json`, as the stored OpenStreetMap data do not tell them. The corners of the net stay connected both ways, as people walk both ways; `wrongWay` tells drivers.
- **Fixed rounds** (post, sweepers, winter service) get a detour where they lead against a one-way street. The second time they pass it they take its left half, so that all of it is cleared.
- **Closures.** Only wide streets that end at a closure get cars that turn round; other dead ends stay without.
