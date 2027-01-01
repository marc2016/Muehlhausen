# Design

- **By hand.** The one-way streets are written in `tools/map/source/markings.json`, as the stored OpenStreetMap data do not tell them.
- **Only for drivers.** The corners of the net stay connected both ways, as people walk both ways; `wrongWay` tells drivers.
- **Fixed rounds** (post, sweepers, winter service) get a detour where they lead against a one-way street.
