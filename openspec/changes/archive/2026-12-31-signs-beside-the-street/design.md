# Design

A last step of the build, `tools/map/signs.py`, moves only the signs that need it. Correcting the search in `plant` instead would use other places and other random numbers, and trees and gardens would wander.

The step knows the size of each picture. It takes the nearest place whose foot is clear of streets, ways, water, houses, fences, rails, doors and other things, and which no tree hides. A board above the street costs extra distance. Signs that belong to one direction of traffic stay on their side of the street. Bus stops stay at the kerb, so their board may show above a street behind them.
