# Design

- **One function lays the leaves.** `tufts` puts tufts on a shifted grid, the lower ones over the upper ones. They depend only on the place, so the pieces of a hedge still fit together.
- **A tuft grows whole or not at all.** So the edge of a crown consists of leaves instead of a cut circle.
- **The shapes of tufts are drawn once** and stamped after that. Drawing a tree takes less time than before, and a hedge about as long.
- **The pictures keep their size,** so everything that stands, falls or grows on the map fits as before.
- Everything uses `pixels`, `R` and `drawImage`, which the drawing worker supports, too.
