# Dragon Force

(Concept to Completion(sort of))

![Dragon Force title artwork](../images/title.png)

By Adrian Ashley, Daniel Downs, Jonathan Haynes  
And Javid Mahadvi.

## Section 1

### Basic Design Concept and Group formation

We originally formed our group around Christmas when Daniel sent out a mail to the whole games group asking if anyone was interesting in starting now to try and get a game going, in preparation for the Games Programming Assignment. After the formation of the group, it was quickly found that there were conflicting interests in the group on what to do. On one side, we had a mythological theme and on the other, a space combat based theme. Space and myth don’t mix too well so we had a brain storming session on how to integrate both trains of thought into one area that all members would find interesting. And so Dragon force was born.

The concept was simply a space force of humans fighting either a mechanical or biological dragon like horde.

After having set the basic idea for the game we realised that we would need an objective and as such the addition of an asteroid with a city was added to give the space fleet something to defend and the dragons something to attack.

### Actual game concept design information

#### Elements to consider for concept design

- Dragon
- space
- asteroid
- city on asteroid
- User vessel
- protect the city from this dragon
- user play's the part of a military force send to protect this city
- sort of a lone ranger
- space station
- asteroid field
- warp sequence to battle area (intro sequence)
- missile
- fuel levels
- ammo levels
- damage (shield) level
- time limit (to be assigned)

#### Game outcomes

**win**

- kill dragon(s) without running out of fuel / time.

**lose**

- get killed (crash)
- flee
- run out of time
- killed by dragon

#### Intro Storyboard: (basic)

distant civilisation is under attack, we intercept a distress signal and dispatch immediate assistance (our protector ( aka HALO)) ...... thus the story begins

Start Game > Warp Sequence (space station) Animation > Shuttle Take-off from the station > fly through asteroid field (fogged if poss.?) > fog clears from asteroid field to open a clear view to the asteroid city > proceed towards the city with hast > get scared to death by massive dragon(s) with deformed body(s) > attack > Game Over

#### Elements expanded

Start Game

Game will start with a basic user menu, START, ABOUT/HELP, CREDITS and EXIT.

Warp Sequence (space station) Animation Basic intro sequence showing the battle cruiser (space station) warping to the battle area

Shuttle Take-off from the station simple animation sequence

fly through asteroid field (fogged if poss.?)

User takes control of ship, and travels towards and though the asteroids

fog clears from asteroid field to open a clear view to the asteroid city.

proceed towards the city with hast

get scared to death by massive dragon(s) with deformed body(s)

Attack the player fly around the battle area, seeking out the enemy entities and then attempting attack and destroy each enemy in turn. During attack may need to refuel/rearm via picking up artefacts.

Game Over The game ends when an outcome (above) is reached.

### Technical development information

#### Basics (get the basic game up and running)

components

- camera
- lighting
- mesh
- input
- Pathing
- sky boxes
- starfield

#### Advance additions (to make the game playable)

- physics (bounding box )
- Scoring system
- menus
- damage
- fogging

#### Optional Advanced additions (to make it fantastic)

- Particles
- Sounds
- (maybe networking)

### Setting the scene (basic story line)

This was the storyline that spawned from our initial meetings:

After a fierce battle over earth in which Human race was almost totally wiped out by the hordes of the assaulting Draconian race, sees you as part of a broken earth force space fleet who are lost in the outer reaches of known space, seeking a new home and retribution on the Draconians for their acts.

During a routine patrol of sector X-90-67-853 you receive a distress call from an unknown race of people, the Narians. These people are a peaceful race of traders who live on large asteroids which they colonise and use to spread their race thought the galaxy. The distress signal, albeit broken called for help, they informed us that the Draconians were attacking their outpost. Quickly realising that this could be an opportunity to seek revenge on a few Draconians and to make a possible ally in this sector, commander Yai-lung placed our cruiser on RED ALERT and called for assault wing VOYGER to intercept. VOYGER wing launched but launching mechanisms on 7 of the 8 launch tubes failed leaving you to defeat the Draconian menace alone.

### Models

After deciding upon a basic game idea we ventured into the world of 3Dstudio and of 3Dmodeling / texturing after all a game is nothing without atmosphere.

There were really only 2 options on what to do about models for the game. 1 utilize free models that are available on the net or 2 create something of our own and in doing so highlight what we learnt from the 4 lessons on 3Dstudio prior to Christmas. For the space craft and the city we chose to create our own meshes.

Screen shots of the spacecraft construction follow:

#### Low Polly fighter and its creation

![Low polygon fighter in 3D Studio Max](../images/fighter.png)

Spacecraft cockpit

![Spacecraft cockpit](../images/cockpit.png)

Rocket engine

![Rocket engine](../images/engine.png)

Spacecraft body modelling

![Fighter fuselage](../images/body.png)

Spacecraft wing modelling

![Modelling the wing](../images/wing.png)

Spacecraft wing reshaping

![Reshaping the wings](../images/reshaping.png)

Spacecraft lowering the wing tips

![Lowering the wing tips](../images/wingtips.png)

Spacecraft rocket engine modelling on the top side of the craft

![Upper engine](../images/engine-top.png)

Spacecraft rocket engine modelling underneath the craft

![Lower engine](../images/engine-bottom.png)

Spacecraft basic modelling is completed – rear view

![Rear view of the basic mesh](../images/rear.png)

Spacecraft basic modelling is completed – topside front view

![Front view of the basic mesh](../images/front.png)

Spacecraft modelling – with smoothing

![Smoothed spacecraft](../images/smoothing.png)

Texture for Player’s Ship

![Texture for the player ship](../images/player-texture.png)

Texture for Prop Ship

![Texture for the prop ship](../images/prop-texture.png)

Final model (prop):

![Finished prop model](../images/prop.png)

#### Dragons (Draconians)

We used models that were freely available for our dragons and change only small elements such as texture quality and colour counts.

Our basic concept for the dragon and research pictures

![Pencil study of a dragon head](../images/dragon-sketch.jpg)

![Drawing of a coiled dragon](../images/dragon-study.png)

![Dragon reference image with landscape](../images/dragon-landscape.png)

![Winged dragon reference image](../images/dragon-art.jpg)

Actual dragon

![The dragon model](../images/dragon.jpg)

It was identified that we would need a set of flight paths for the Dragons to follow,

To create these curves and bounding boxes so that they would fit over the city mesh required an in-house developer tool.

Here is a screen shot of the tool with a Bezier curve path loaded:

![Dragon flight path and control points in the editor](../images/flight-path.png)

Notice that the highlighted/selected curve has four associated cross-hairs (shades of blue), these are the control points of the Bezier curve and describe how the curve should look. These can be moved by first a control, and then pressing the spacebar, this will move the selected control point to a point just in front of current view window. On moving a control point the editor will automatically update the control points in any associated curves (the curves either side of the selected curve in the linked path of curves) so to maintain the correct angle between them and the position of the end points.

In the above screen shot observe that the dragons rotate and roll so to follow the curve. Rotating the dragon to so that it always aligned to the curve was just some simple trigonometry; get the point at which the dragon is (P) at and a point just in front of first (P + δ), and work out the angle between the two for the x (horizontal) and y (vertical) fields of rotation.

Making the dragon tilt requires extra thought. Three points; P, (P + δ) and (P + 2δ) are required and then the angle that they make is to be found, this angle can then be used as a roll. The mathematical derivation of this is quoted (right).

![Handwritten derivation of the banking angle](../images/banking.png)

Asteroid City - Like the space craft we created the city using 3D Studio MAX; basically a collection of primitives and mesh objects textured and grouped together. Bounding boxes are also apart of the city so that collision of the player and the city can be detected.

The bounding boxes were set up in four partitions (referred to as sets in the code and the ddTheCity Class Detail document) to aid processing speed. Within the city folder you will notice files named `*Bound.dat` (where `*` is the name of a specific bound partition). Below are screen shots of the editor with each bounding partition loaded:

![Editor view of ryanBounds.dat](../images/ryan-bounds.png)

ryanBounds.dat

![Editor view of midBounds.dat](../images/mid-bounds.png)

midBounds.dat

![Editor view of flyThoughBounds.dat](../images/fly-through-bounds.png)

flyThoughBounds.dat

![Editor view of otherBounds.dat](../images/other-bounds.png)

otherBounds.dat

Notice that for each partition there is a bounding box that covers all the bounding boxes (referred to as ‘m_iBaseBound’ in ddTheCity Class Detail document).

### Playing the game

The original idea of how game play and game usage was that we would opt for a totally dynamic system (explained in unrealised ideas), however due to knowledge restrictions and time this was to be an unfulfilled area which we replaced with a scripted mission idea.

#### From Load up to Game Over (Advancement on initial storyboard)

From loading up the game the idea was to display a nice game logo which would lead into a basic and easy to use user interface. The user interface would consist of several buttons, Start, High Scores, Options, Credits and Exit. From this the user would be able to progress to their desired option. On selecting start, the user would be prompted with an opening movie to set the scene of the earth force / Draconians war which would see planet earth destroyed and the remaining earth force fleets fleeing into interstellar travel. It was hoped that this would provide the user with a propose and their role would be defined. Progressing from the movie (in which the user would have had their first mission brief ) they would find themselves launching from the carrier and after a short time being warped into the battle area. The battle area would consist of poorly lit surroundings with a mixture of asteroids and fog that as the user approached the asteroid city would clear to display the attacking Draconians. From this point on the objective is simple, kill off all Draconians or be killed and in the process of doing this collect fuel and ammo from floating containers. The ending result would depend on the out come of the battle, human win or draconian win.

## Section 2 documentation

### Game features

- Intro screens.
- intro animation sequences
- sky box's
- physics
- flight paths (dragons)
- bounding boxes
- hit calculations
- collision detection
- lighting
- mesh importing
- Advanced texturing
- Mip mapping (filtering)
- Direct input
- Direct sound
- Music
- Game outcomes (win / lose)
- Storyline
- Hyperspace
- bullets
- Transparency
- Hud
- In game text
- fuel gage system
- damage model
- Dragons
- space craft
- space station
- asteroid city

Everything that was intended to be in our game is fully implemented and working, we did have ideas that were thought of during the design, but were not implemented, (see Unrealised Ideas).

### Realising the idea

#### Models

Use used a basic class implementation of Pascale’s CMesh class as a foundation for importing Microsoft DirectX .x files so we could utilise them in our game.

#### Cockpit

Created by simply overlaying a texture (image) with transparency applied to a colour (area) which we had declared to be clear from the users view point. We found there we many ways to create a cockpit for a game but this was found to be the most adequate four our purposes.

#### City

We achieved the city effect by firstly creating a low polly mesh in 3DsMax and importing this via the CMesh class. The city was then positioned in an appropriate location and scaled to keep a standard game perspective.

#### HUD

The HUD is simply a text overlay effect produced using class CD3DFont

#### Controls

By using DirectInput and binding keys to certain game elements we were able to realise movement along all 3D axis.

#### Warp effect

This is a cylinder that is textured on the inside and then set spinning along the ‘z’ axis. The resulting effect is that of moving through tunnel like environment “hyperspace” illusion.

#### Hit boxes/ Physics

Created using material from lectures and advanced upon to provide us with simple 3dimentional boxes that encapsulate an object of our choice. Using simple maths we were then able to work out when one box had intersected another which we then used to determine a contact.

#### Game conditions

Game conditions are totally reliant on the Hit Box system we implemented. from that we were able to encapsulate a ship a dragon and a laser, then from this information work out when either the ships laser or the ship its self had made contact with the dragon. If contact was made, damage would be inflicted on the relevant party either a dragon or the ship.

### Actual game play guide

#### Playing the game

1. Press enter to proceed on from the intro screens.
2. Watch intro sequence
3. Once in cockpit use the keys as specified below to control the space craft
4. Seek out and shoot or ram the 4 Dragons before your fuel runs out
5. On game outcome press ESCAPE to exit
6. Have fun.

#### Keys:

| key | Description |
| --- | --- |
| Up | negative pitch |
| Down | positive pitch |
| Left | Roll left |
| Right | Roll right |
| M | Yaw right |
| N | Yaw left |
| Z or right control | Accelerate + |
| X or right shift | Decelerate - |
| F or SPACE | Fire |
| F2 (hold) | external camera view |
| ESCAPE | Quit |

### Machine Specification

#### Minimum requirements

- P2 350mhz
- 200mb spare hard drive space for installation
- 16mb gf2 gfx card
- 256mb system memory
- Sound card (generic)
- Keyboard

#### Recommended requirements

- P4 3.4Ghz
- 200mb spare hard drive space for installation
- 256mb FX5950
- 512Mb system memory
- Surround Sound card (generic)
- Keyboard

#### Ultimate requirements

- One Cray super computer (with sound :) )

### Unrealised ideas

With wiled imaginations rampant thought all our group members we found it difficult to add every aspect that everyone wanted. The brief list that follows highlights some of those ideas.

- Networking support
- Joystick support
- Advanced render functions
- LOD models
- Particle system
- Dynamic physics model
- Greater game content such as power-up’s, fuel pickup’s
- Dynamic pathing system which would enable the Dragons to adapt to a users flying style
- AI
- More detailed models with greater polly counts
- More in-depth missions and story
- Fully implemented OOP design on the code

Given more time and fewer other assignment’s anything is possible but due to these limitations we restricted our self’s in what we were going to create.
