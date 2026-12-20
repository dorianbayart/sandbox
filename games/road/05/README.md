# Neural Lab

A lab to watch a genetic algorithm train small neural networks to drive, and to see how
the network size changes the learning. Same idea as [Neural Race 2](../04/), rewritten
from scratch as a training tool.

## How it learns

- **A car**: rays measure how close the road borders and the traffic are, plus the car's
  own speed. In front, a fan of 7 to 15 curved rays, like the paths the car would follow
  holding its wheel still: they all leave straight ahead, around the curve the car follows
  now. The middle one (880 px) follows that curve: how far the car can go without touching
  the wheel. The others bend more and more to each side and are shorter (with 7 rays: radii
  of about 1,800, 450 and 200 px added to the car's curve, 613 to 300 px long). The ray that
  goes furthest tells how much the road bends (other shapes in `RAY_SHAPES`, `js/car.js`).
  Plus 8 short straight rays: ±90° (70 px) and ±120° (85 px) for the blind spots, a traffic car
  alongside or catching up while the AI slows down (they reach the far side of the next
  lane and no further: longer, they would mostly see the road border, which the fan
  already sees); ±160° (100 px) and ±175° (150 px) behind, to reverse safely.
- **Closing speed**: the 3 middle rays of the fan also compare the distance they see now
  with the one they saw at the previous step, like a driver who sees the car in front grow:
  (previous − current distance) / max speed, from −1 to 1, 0 when nothing is seen. A short
  memory of the sight, besides the free memory neurons.
- **Feel**: three inputs give what a driver feels in the seat and hears from the tyres:
  how hard the car turns (sideways g, positive to the right), speeds up or brakes (forward
  g), both from −2 to 2, and how much the tyres slip (0 = within the grip, 1 = the wheel
  asks for twice the turn the grip holds, or more). A driver who feels the limit can
  stay just under it.
- **Position**: the place in the race, 1 in the lead, −1 last, evenly in between; 1 when
  alone on the road (see *Race training*).
- **Car or border**: each ray also tells what it hits, 1 for a car, 0 for the road
  border or nothing. With the distance alone, both look the same.
- **Cut-ins**: two inputs read the traffic indicators, like a driver who sees the car in
  front about to change lane: a traffic car in the next lane on the left (or right),
  alongside or up to 500 px ahead, signalling towards the AI's lane or already moving into
  it. The value is how close it is (1 alongside, 0 at 500 px or none). Their weights start
  at 0 in a new training, so that mutations bring them in only when they help.
  A first version gave each ray the indicator of the car it hit (15 inputs): the networks
  did not learn to use them in 60 generations, and drove less well than networks that
  could not see the indicators at all (validation −15%).
- **Outputs**: where the network wants the throttle and the brake (stopped, holding the
  brake reverses; the throttle then brakes), and how fast it turns the steering wheel. The
  AIs are racers: no indicator of their own.
- **Driving like a real car** (*Car* settings, saved with an exported brain):
  - *Wheel and pedals*: the network turns the wheel like hands do: it says how fast, from
    −1 (to the left as fast as the hands can) to 1 (to the right), 0 = holding the wheel
    still; the wheel stops at full lock. As fast as the hands can is by default 1 s from
    full left to full right (about 900°/s with the 2.5 turns of the wheel shown, the
    quickest a driver turns it; 0.5 s, the old default, meant 1,800°/s). The hands are precise for small moves and coarse for big ones,
    like ours: the output goes through a progressive curve, output × |output| (0.5 turns the
    wheel at a quarter of the top speed), like the sensitivity curve of a game controller or
    the progressive steering of some cars; a human player would get the same curve. The
    arms and the wheel have a mass: the hands take 0.15 s by default to reach their top
    speed, and as long to stop, so turning the wheel back takes a moment; the network feels
    how fast its hands move (an input). The pedals move towards where the network wants them, 0.2 s to
    press one fully or release it. Three inputs tell the network where the wheel and the
    pedals are. Without these limits, the champions jumped the wheel by 0.8 to 1.5 per step
    on average: full left, full right, again and again.
  - *Decisions*: the network decides every 100 ms by default (like a reaction time: a
    driver corrects 2 to 4 times a second; rounded to 1/60 s steps); in between, the hands keep turning the wheel at the decided speed and
    the pedals keep moving towards the last decision. The sensors and the network work only then: training runs about 3 times faster.
  - *Turning radius*: the wheel at full lock (−1 or 1) turns the front wheels by 30°, and
    the car follows a circle of radius wheelbase / tan(wheel angle) (bicycle model): 52 px
    at full lock, about 5 m for a car of 4.5 m (50 px; 1 m ≈ 11 px). Stopped, it does not
    turn. On that circle, the car turns faster the faster it goes: at high speed, a small
    move of the wheel turns it a lot more (the yaw rate grows with the speed).
  - *Car response*: the front tyres push sideways as soon as the wheel moves, but the body
    takes time to follow (it must start to turn): 0.15 s by default for about 2/3 of a move
    of the wheel, 3 times as long for all of it. A quick back and forth of the wheel barely
    changes the course.
  - *Grip*: the tyres hold 1 g by default (about a road car), shared between speeding up
    or braking and turning (friction circle): braking hard leaves little grip to turn.
    Turning pushes the car sideways (speed² / radius). Beyond the grip left, the front
    slides: the car turns less than the wheel asks, goes wide (understeer, pink outline on
    the followed car) and the sliding tyres scrub speed, up to 0.1 g more the more it slides:
    asking for too much turn costs time, as for a real driver. Turning costs a little speed
    even within the grip: to push sideways, a tyre rolls slightly askew (about 6° at the
    limit), which brakes the car by 0.1 g at the limit, by the square of the push below it
    (0.025 g at half the grip). A smooth turn costs less than the same turn made of jerks,
    and sawing at the wheel brakes without turning: ±3° of front wheels 8 times a second at
    75 km/h costs 8% of the speed in 3 s, for a regular turn nothing more than before. The grip
    also fades with speed (10% less at top speed by default, less the slower: the traffic
    plans its bends with it too) and once a tyre slides (20% less when the wheel asks twice
    the grip or more): turning the wheel further past the limit makes the car turn less, not
    more, as with a real tyre past its best slip angle. At full speed
    (about 97 km/h at this scale), the tightest turn is then about 920 px; in a bend of
    140 px (a tight one in *medium*), the car must slow down to about 40 km/h. The traffic
    obeys the same grip: it looks 600 px ahead and slows down before tight bends.
  - *Engine and brakes* of a real car: full throttle gives 0.45 g from standstill, half of
    it at top speed (0 to 97 km/h in about 9.5 s); full brake 1 g, within the grip (97 km/h
    to a stop in about 34 m, 375 px: the long rays see 880 px ahead); pedals released, the
    car slows down by 0.1 g (rolling, air and engine braking). Before, the car reached top
    speed in half a second and braked at 11 g.
- **Memory** (0 to 32 neurons, 0 by default): extra outputs fed back as inputs at the next step. Nothing
  tells the network what to keep there; evolution finds out (a trend, a state…). Measured with 2
  (8 trainings): the values kept nothing from one second to the next, most stayed stuck near ±1
  and served as a constant. Hence 0 by default.
- **A race**: the whole population starts together on the same road with the same
  traffic (both generated from a seed), driving through each other. A crash (leaving the
  road, or any contact with a traffic car, even one running into it from behind: traffic
  ignores the AIs, so a car that lags gets caught up and must keep up or move aside) puts
  the car out, as in a race between AIs. Tried instead: 3 s or 10 s stopped, then a restart
  in the middle of the road (the rule of the heats). At 3 s the AIs got reckless (90 km/h
  on a free road, about 3 crashes a minute, 1 test race out of 160 finished); at 10 s,
  66 km/h and 29 finished; out at the first crash, 56 km/h and 78 finished, the furthest
  on average. A car is also out when it makes no progress for 3 s, or averages under 15% of
  its max speed over 5 s. These last two rules are lenient on purpose: slowing down to get
  round a group of cars stays possible, and different driving styles can appear. The race
  has a fixed length, so a slow car already scores less.
- **Fitness**: the distance reached, averaged over the tracks of the generation.
- **Validation**: the best car of each generation also drives alone on 10 fixed tracks
  never used for training (the same for every training), out at the first crash, as in a
  race between AIs. A car can be the best of its
  generation just because its track was easy; the validation score tells how well it
  drives anywhere. It picks the champion, and it is the curve to compare trainings with.
  There is one champion per track difficulty (a score on easy tracks says nothing about
  hard ones); the display and `Export` show the one of the selected difficulty.
- **Next generation**, two learning methods to choose from:
  - *Genetic algorithm*: the best ones are kept unchanged (elites), the others are
    children of two parents picked by tournament (best of 3 at random), mixing their
    parameters (uniform crossover), then mutated: a few parameters (*changes per child*,
    on average) move by a gaussian step of *size*. The size starts big to explore,
    decreases at each generation to fine-tune, and stops at a minimum so evolution never
    freezes.
  - *Evolution strategy* (OpenAI, 2017): one network, the mean (gold car), races with
    variations of itself in pairs, mean + *variation size* × noise and mean − the same
    noise. The mean then moves towards the variations that did well and away from those
    that did badly (ranks, not raw distances), with the Adam optimizer and a step of
    *learning rate*: an estimate of the gradient without backpropagation. Every try
    counts, the bad ones too. The mean is the network validated.

## Things to try

- **Defaults** (`8, 8, 6`, 7 rays in front, no memory neuron, population 75, 3 elites, 10
  changes per child, mutation size 0.5 decreasing by 1.5% per generation down to 0.1, 10
  tracks per generation, progressive tracks): tuned by simulation at equal computing budget
  (same number of car races), each champion tested on 20 unseen progressive tracks. A
  population of 75 over many generations beat 300 over few (+27%); a mutation size that
  stays above 0.1 beat one that shrinks to 0.05 (+18%); a bigger network (`16, 8`) or more
  elites did not help. Together, about +60% over the previous defaults.
- **Learning method** (default *evolution strategy*, variation size 0.1, learning rate 0.1):
  on 4 seeds, with the same budget, it beat the genetic algorithm by about 2% on unseen
  tracks and 9% in validation; learning rates of 0.2 or 0.3 did worse, variation sizes of
  0.1 and 0.15 did best. Telling cars from the border (car or border input) gave +6% with
  the genetic algorithm and +38% with the evolution strategy.
- **Car settings** (wheel 0.5 s, decisions every 50 ms, grip 1 g): measured with the
  evolution strategy, 2 seeds, same budget. The turning jolts of the champions are 30 to
  55 times smaller than with an instant wheel. Deciding every 50 ms instead of every step
  loses nothing and trains about 2 times faster. The grip costs about a quarter of the
  distance (the cars must slow down in bends), a wheel of 0.75 s about 15% more (noisy).
  With real engine, brakes and scrub (4 seeds), the champions reach about 7,000 px in
  validation (about 40 km/h on average, bends and traffic included); the scrub gives about
  +12% in validation over sliding for free, but the champions still slide about half of
  the time (often just over the limit). Doubling the budget did not help: learning levels
  off around generation 50 to 70. A diagnosis of the champions found why: 44% of their
  races ended in the first 4 s, hit from behind while speeding up. With the clear start and
  a more progressive traffic (4 seeds): about 8,900 px on unseen tracks (+80%) and 8,800 in
  validation (+42%), 58 races out of 80 driven to the end (23 before). The feel inputs
  gave no clear gain in distance (+1%, within the noise); the champions slid a little less
  (42% of the time instead of 49%) and left the road less (2 times instead of 6 out of
  80 races), but still ask for full lock about a third of the time. The wheel itself is
  rarely at full lock (2 to 3% of the time): the champions saw at it, turning it one way
  then the other 7 to 9 times per second. Turning the wheel by its speed instead of its
  position (4 seeds) cut that only a little (7.4 reversals per second instead of 8.7, 15%
  less wheel movement, sliding 41% of the time instead of 55%), for about 6% less distance
  on unseen tracks (the same in validation) and more races lost (45 driven to the end out
  of 80 instead of 61): distance alone gives no reason to drive smoothly.
  The car response (0.15 s), the cost of turning and decisions every 100 ms (4 seeds) made
  the course 2 to 3 times smoother, but the champions still turn the wheel back on about
  every other decision (4.9 reversals per second, out of 10 possible), for about 6% less
  validation (turning now costs speed) and fewer deaths in traffic (13 instead of 24 out of
  80 races). Fine-tuning them for the same budget on 100 tracks per generation (40
  generations) or 10 tracks (400 generations) gave +4 to +13% on unseen tracks, but no less
  sawing: the noise of the tracks was not hiding its cost. The reason: replayed without the
  tyre losses, the same champions drove at 73 km/h instead of 54 and left the road at half
  the distance. With the throttle down 90% of the time and the brake almost never used,
  they slowed down by sawing at the wheel beyond the grip: the sliding front (up to 0.5 g)
  was their brake. With a realistic loss when sliding (0.1 g more, 8 seeds), they use the
  pedals (full throttle 51% of the time instead of 88%, braking 5 to 10% instead of 1%) and
  depend half as much on the tyre losses, for the same distance, but still saw the wheel
  (4.6 reversals per second) and slide more than half of the time. A grip that fades with
  speed (10%) and once sliding (20%, 8 seeds) cut the sawing by about a sixth (3.8 reversals
  per second), for about 5% less distance on unseen tracks (less grip, so slower bends), but
  the champions still slide more than half of the time: their hands turn the wheel at full
  speed about half of the time, and one decision at that speed (0.1 s) moves the wheel about
  5 times further than the grip allows at 75 km/h. The progressive wheel output (8 seeds)
  changed nothing measurable (4.4 reversals per second, sliding 55%, the same distance):
  the champions still ask for the hands' top speed about half of the time, and a curve
  changes nothing at the ends of the range. They drive like on a keyboard: full left, full
  right or nothing. The mass of the arms and the wheel (hands 0.15 s to full speed, 8 seeds)
  halved the sawing (2.2 to 2.5 reversals per second, 30% less wheel movement), but the
  champions drove worse: about 10% less distance on unseen tracks, sliding about 70% of the
  time, more often at full lock (8 to 14%), and more races lost (82 out of 160 driven to the
  end instead of 109), half of them off the road on 4 seeds.
  Hands at a human speed (wheel 1 s from lock to lock instead of 0.5 s, 8 seeds): a much
  calmer wheel (beyond 60% of the lock 4% of the time instead of 40%, sliding 55% instead
  of 79%) for the same distance or a little more (+4%, noisy). Hence the new default.
  Why they drive slowly: compared with a perfect driver on the same road (full throttle,
  braking as late as possible, bends at the grip limit, on the middle line), the champions
  drive at the same 54 km/h on the easy part (where 86 km/h is possible) as on the medium
  part (53 km/h possible): they do not adapt their speed to the bends ahead, they keep one
  speed that suits the medium bends. Neither the engine nor the tyres hold them back: on a
  free easy road they brake 9 to 19% of the time and are at full throttle only half of it.
  The traffic sets that speed: trained without traffic (8 seeds), they drive at 77 to 79
  km/h on both parts and twice as far alone (11,332 px); cutting the bends across the 5
  lanes, that speed suits almost every bend, so they still do not need to change it. With
  the traffic (29 to 68 km/h), they learn the speed at which they can still avoid it.
  Curved rays (`RAY_SHAPES` in `js/car.js`, 8 seeds each: rays all leaving straight ahead
  and bending more and more towards the sides; the fan bent towards its sides; arcs around
  the car's current path) changed neither the speed nor the distance beyond the noise; the
  arcs around the current path halved the sliding (21% of the time instead of 48%): they
  are the default since lab05-21.
- **Network size**: compare with `8, 6`, no hidden layer, `3`, `16` or `32, 32`, on the
  same seed. The chart keeps the validation of your previous trainings as dashed lines. On this task the
  small networks learn faster: every extra parameter makes the search space bigger.
- **Same tracks every generation**: the fitness climbs more smoothly, but an exported
  champion may then drive badly on new tracks (overfitting).
- **Mutation**: the `?` buttons explain both settings. Changes per child: about 3 to 10;
  the rate (changes ÷ parameters) follows the network size. To fine-tune an exported
  champion, import it with a small size (0.1) and no decrease.
- **Population and elites**: bigger populations explore more but each generation takes
  longer; with 0 elites, the best brain can be lost.
- **Track difficulty** (above the track, *progressive* by default): every road has two long, wide bends (waves of
  320 and 170 px over about 10,000 and 5,000 px) under its smaller curves; then *easy*
  (gentle curves), *medium*, *hard*
  (tight curves, twisty stretches, lanes from 46 to 66 px wide instead of 56) or
  *progressive* (easy, then medium from 3,000 px, hard from 8,000 px). It applies from the
  next race, validation included, without restarting: train on easy, then switch to hard.
  The run label lists the difficulties used.

## Display

- The champion (green car) drives every training race with the generation, to compare
  them on the same road and traffic. It is not part of the population and the race does
  not wait for it; *Champion, this race* shows how far it got.
- `+` next to the generation: runs at full speed to the start of the next generation
  (click several times to skip several), even while paused.
- Zoom with the mouse wheel or a two-finger pinch, from ×4 down to the whole race (start
  to race limit); double-click resets it. Zoomed out, the camera no longer slides sideways
  (it stays on the middle of the road) and cars become dots.

## Race between AIs

*Race the AIs* (toolbar) pauses the training and runs a race on a new road
(`js/grandprix.js`):

- the grid: the champion of each training kept in the history (same simulation), the
  brains added with *Add brains…* (exported files), then cars of the current generation
  to fill it. The best validation score starts on pole; one car per row, alternately
  right and left of the middle lane;
- unlike in training, the AIs see each other (their rays see a car) and two AIs that
  touch are both out. They have no indicators: no cut-in input for them;
- each brain drives the car it learnt with (its wheel, pedals, grip…);
- ranking: by finish time, then by distance; click a line to follow that car.

Brains trained alone avoid the traffic, which keeps to its lanes, but not a rival weaving
next to them: in 10 races of six champions with traffic (60 starts), 32 cars went out in
a crash between AIs, most in the first 10 s.

**Race training** (*Cars per heat*, 5 by default; 1 = alone only): the AI first trains
alone. Once its last validation finished at least 6 of the 10 tracks (still on the road
after 60 s), every track of a generation is driven twice, alone (the race shown) and out
of sight in heats; if it drops below, it goes back to training alone. In heats, the
population is drawn into heats of that size, each on a staggered grid. The cars of a heat
see each other; the heats share the road and the traffic but drive through each other.
The score is the average over both: alone, the distance; in a heat, the distance plus a
bonus for the places held. The validation is always alone: the champion is the best
driver. A generation in heats takes about twice as long.

In a heat:
- a crash (border, traffic, or a rival: both cars) does not put a car out: it waits 3 s,
  then starts again from standstill in the middle of the road, once no car is within
  400 px behind. Out for good only when stalled or too slow;
- at every step, each car gets its place, by distance reached (a car out for good is
  last). The network reads it (input *position*: 1 in the lead, -1 last, 1 alone on the
  road; in a race between AIs too), and the score adds 3,000 px × the average share of
  the heat it was ahead of, over the whole race length: leading from start to finish
  is worth 3,000 px more than being last all along. A crash costs 3 s and places, so it
  is a cost, not the end of the race: the AIs can learn that overtaking pays.

First measures, before these two rules (two AIs that touched were both out, the score was
the distance only), with each mode alone (8 seeds, same budget, 60 starts in races of six
champions):

| Training | Alone on 20 unseen tracks | Crashes between AIs |
|---|---|---|
| Alone | 7,462 px, 88 races out of 160 finished | 32 |
| In heats of 5 from the start | 6,388 px, 39 finished (79 off the road) | 18 |
| Alone, then 40 generations in heats (learning rate 0.02) | 7,639 px, 83 finished | 26 |

Racing only halves the crashes between AIs but makes worse drivers: when a rival may take
you out anyway, caution pays less, and they leave the road more. Learning to drive alone
first, then to race, keeps the driving and cuts the crashes by a fifth. Hence both, the
heats once the AI drives.

With the restart and the place bonus (8 seeds, 80 generations, default settings, 20
unseen tracks; races of eight champions):

| Training | Alone on 20 unseen tracks | Races between AIs |
|---|---|---|
| In heats from the first generation, 2 memory neurons | 5,760 px (59% of the ideal driver), 34 finished | 10 finished out of 88 starts, 48 out by contact |
| Alone until 6 of 10 validation tracks finished, then heats; no memory | 7,015 px (72%), 78 finished | 14 finished out of 96 starts, 36 out by contact |

The heats started late (generation 42 at the earliest, never for 2 seeds out of 8): in
80 generations, the training is mostly alone. On a free road, the AIs drive at 56 km/h
where the ideal driver (full throttle, braking at the last moment, bends at the limit)
reaches 86 km/h.

A long training (500 generations, 8 seeds, default settings; champion of each one at
every 100 generations, on the 20 unseen tracks):

| Generation | Distance (share of the ideal driver) | Finished out of 160 | Free road, easy part |
|---|---|---|---|
| 100 | 7,706 px (79%) | 94 | 57 km/h |
| 200 | 8,098 px (83%) | 107 | 61 km/h |
| 500 | 8,228 px (84%) | 104 | 61 km/h |

It levels off after about 200 generations. The heats started between generations 26
and 69, and took 13% to 67% of the generations. In races of the eight champions (96
starts): 21 finished, 62 out by contact between AIs, about three quarters of them in the
first few hundred pixels after the start.

## Simulation

- Fixed time step: one step = 1/60 s of simulation, whatever the screen refresh rate.
  ×1 is real time; ×10, ×100 and Max run more steps per frame (Max ≈ 100× real time). Hide the track at high speed: all the time then goes to training.
- Track 1 of each generation is the race shown, at the chosen speed; the other tracks
  run at full speed in Web Workers, one per processor core (minus one for the page), and
  so does the validation. At ×1, a generation lasts one watched race; at Max, all the
  cores work. Without workers (Node), the same jobs run in place (`js/jobs.js`).
- The simulation (`js/road.js`, `traffic.js`, `car.js`, `network.js`, `genetics.js`,
  `es.js`, `race.js`, `jobs.js`, `trainer.js`) does not touch the page: it runs headless in
  Node and in the workers.
- Winding road (sum of sines), 5 lanes, traffic generated row by row, denser with
  distance (gaps of 420 to 500 px between rows at the start, 200 to 280 px from 12,000 px
  on, more lanes taken too). Rows appear far ahead, and also enter from behind the start:
  a car slower than the traffic gets caught up and never ends up alone on an empty road.
  The start is clear: no traffic on the first 400 px while the AIs speed up from
  standstill; the traffic from behind enters 8 s after the start, 400 px behind it.
  Before, a third of the races of a champion ended in the first 4 s, hit from behind while
  still speeding up. Each traffic car has its own speed (dark red = slow, light red = fast), sorted
  by lane: slow cars on the outer lanes, fast ones in the middle. It slows down behind a
  slower car, overtakes towards the centre lane when there is room, then goes back to
  its lane. Every 10 to 30 s (per driver), it also changes lane for no visible reason, and
  stays there 5 to 10 s: surprises for the AIs. Before any lane change, a traffic car turns
  its indicator on for 2 to 3.5 s (each driver its own delay, plus about 1 s during the
  move), then moves if there is still room, or gives up 3 s later.
  Where more than 6 cars share 1,000 px, the oldest car of an outer lane takes
  an exit (indicator on first): it leaves the road on its side and fades out on the roadside (cars never
  vanish on the road), so no long platoons build up late in the race.
  Traffic drives like real drivers: it speeds up calmly (0.2 g), plans its braking
  comfortably (0.35 g) behind a slower car or before a bend tighter than the grip allows
  (see *Grip*), and brakes harder (up to 0.8 g) only when planning was not enough (about
  0.2% of the time). Before, it braked up to 4 g.
  Traffic never closes all 5 lanes, and it ignores the AI cars: it only depends on the
  seed, the grip and the time, so every AI of a race meets the same traffic.

## Exported brains

`Export` saves the champion as JSON:

```json
{
  "format": "neural-race-brain", "version": 1, "physics": "lab05-22",
  "inputs": {
    "rays": 7, "sideRays": 8,
    "rayShape": "path",
    "rayAngles": [-3.0543, -2.7925, -2.0944, -1.5708, 0, 0, 0, ...],
    "rayLengths": [150, 100, 85, 70, 300, 412, 616, ...],
    "rayCurvatures": [0, 0, 0, 0, -0.005, -0.002222, -0.0005556, ...],
    "speed": true, "closingRays": [0, 0, 0],
    "cutIns": ["cut-in left", "cut-in right"], "carType": true,
    "controls": ["wheel", "hands", "throttle pedal", "brake pedal"],
    "feel": ["sideways g", "forward g", "slip"], "race": ["position"], "memory": 2
  },
  "outputs": ["throttle", "brake", "wheel speed", "memory1", "memory2"], "activation": "tanh",
  "driving": { "steeringTime": 1, "handTime": 0.15, "pedalTime": 0.2, "decisionTime": 0.1, "responseTime": 0.15, "grip": 1, "gripSpeedLoss": 0.1, "gripSlideLoss": 0.2 },
  "shape": [46, 8, 8, 6, 5], "fitness": 9000, "validationDifficulty": "medium", "generation": 30,
  "genome": [ ... ]
}
```

Ray angles are in radians from left to right, relative to the car; each ray bends with its
curvature (1 / radius in px, > 0 to the right), plus, for the fan with the `path` shape, the
curvature the car follows at that moment. The inputs are the rays,
the speed, the closing speeds of the `closingRays`, the two `cutIns`, what each ray hits (`carType`:
1 car, 0 border or nothing, same order as the rays), where the wheel is (−1 to 1), how fast
the hands turn it (−1 to 1) and where the pedals are (0 to 1) (`controls`), what the driver feels (`feel`), the place in the race (`race`: 1 in the lead, −1 last, 1 alone), then the `memory` values (the memory outputs of the previous step, 0 at the start).
The outputs say where the network wants the pedals (negative = released) and how fast it
turns the wheel (−1 to 1, a share of the hands' top speed; with `steeringTime` 0, where the
wheel is); `driving` gives how fast the wheel and the pedals move at most (seconds from one
end to the other), the time between two decisions (seconds), the time the car takes to follow
the wheel (`responseTime`, seconds) and the grip (g, 0 = no limit; the share of it gone at
top speed and once sliding): `Import`
restores them, since a brain only drives well with the car it learnt on.
`fitness` is the average distance on the validation tracks, of the difficulty
`validationDifficulty`. The genome lists, layer by layer, the weights (`weights[out * inputs + in]`) then the
biases. A brain only drives well in the simulation that trained it: `physics` changes
whenever the physics, sensors or inputs change, and `Import` refuses another version.

## Run

Any static server from the repository root, e.g. `python3 -m http.server`, then
http://localhost:8000/games/road/05/.
