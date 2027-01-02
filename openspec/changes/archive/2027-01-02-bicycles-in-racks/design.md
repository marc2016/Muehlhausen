# Design

The places follow from the racks in `world.things`, so that new racks get a bicycle by themselves. Some racks stand close to walls and bushes, so `parked()` tries several places around a rack and takes the first with room. A test on the real map finds racks that stay empty.
