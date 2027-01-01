# Design

The jobs use the places and the pictures that the craftspeople of the village use (`crafts/`). `Crafts.places` leaves out those where one of them comes within 20 minutes or has just been. While a job runs, its place is `Crafts.own`, so that its lamp flickers and cars drive around its hole.

Who stands on a ladder or a roof stays on the ground for everything but the picture (`Walker.lift`), so that nobody gets stuck. Walking away ends it.
