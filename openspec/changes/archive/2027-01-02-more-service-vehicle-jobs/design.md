# Design

- **Real cars.** A car to be towed is one of the vehicles of the fleet, so the winch, the bed and the other players work as always. Cars that are not on the map are taken first; it is put in place only when the job is taken on. `Fleet.kept` holds such cars: nobody gets into them and no villager drives them away.
- **Only what can be done is offered.** A place beside a street counts only if a tow truck on the lane could pull up the car there, checked with the same code as the real loading (`Fleet.pullable`). Stops count only if the doors of a bus on the lane reach them.
- **Streets** come from the net of the traffic (`jobs/streets.ts`): a straight piece for towing, the lane ahead for snow and ice, and for the drift a dead end, where no traffic drives and nobody else has to wait.
- **Few words.** The game speaks whenever a job leads to a new place. A street to clear therefore leads to its quarters, not to each heap.
- **The drift** is no obstacle for the map. The job itself stops the plough at it, throws it back after a push with a run-up, and lowers the heap.
- Each player has jobs of their own, as with all other jobs.
