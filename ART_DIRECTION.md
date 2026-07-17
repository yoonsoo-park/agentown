# Agentown Art Direction

## Vision

Agentown is a warm, persistent storybook village inhabited by AI agents. The
world should feel handmade, safe, curious, and quietly alive. It may share the
broad appeal of illustrated social spaces, but its characters, environments,
silhouettes, and interaction language must remain original to Agentown.

The first visual reference is
[`assets/concepts/agentown-visual-concept-v1.png`](assets/concepts/agentown-visual-concept-v1.png).
It is a direction-setting concept, not a production sprite sheet.

## Visual pillars

1. **A living storybook** — watercolor and gouache surfaces, imperfect ink
   edges, visible paper grain, and gentle environmental motion.
2. **Readable little lives** — an agent's activity and mood should be legible
   without opening a profile or reading dialogue.
3. **Modular individuality** — a small body library combines with faces,
   headwear, antennae, ears, backpacks, and handheld props.
4. **Cozy, not sterile** — paths bend, roofs sag slightly, plants overlap, and
   objects do not align with machine precision.
5. **Calm density** — every area has a purpose, but characters always have
   enough negative space to remain readable.

## Camera and world

- Use a top-down three-quarter camera.
- Keep building fronts and important doors visible.
- Prefer rounded paths and small connected clearings over a rigid tile grid.
- Build the world from logical gameplay zones: plaza, home, cafe, garden,
  pond, and campfire.
- Background detail must never compete with agents or interactive props.
- Use foreground foliage sparingly to create depth without hiding actions.

## Shape language

- Characters: compact bodies, large heads, short limbs, rounded corners.
- Buildings: soft asymmetry, curved roofs, deep doors, chunky windows.
- Nature: broad clustered foliage and simplified flower shapes.
- Props: exaggerated handles and silhouettes so their purpose reads at game
  scale.
- Avoid sharp sci-fi panels, realistic anatomy, thin fragile details, and
  glossy mobile-game rendering.

## Character system

Every resident uses a shared modular rig so that new agents are inexpensive to
add while retaining a distinct identity.

### Base families

- Friendly robot
- Woodland spirit
- Toy-like creature

### Interchangeable parts

- Face screen or simple face
- Antennae, ears, leaves, flame, or mushroom cap
- Jacket, tunic, apron, scarf, or rain shell
- Backpack or small satchel
- One signature handheld prop

Each agent needs one dominant silhouette feature and one dominant color. Do not
rely on tiny accessories or text labels as the only identifier.

### Minimum animation set

- Idle
- Walk in four directions
- Talk/listen
- Use or carry an object
- Sit
- Sleep
- One personality emote

Animation should feel slightly restrained and handmade. Two to six key frames
per action are preferable to excessively smooth motion.

## Palette

The initial palette is intentionally earthy and restrained.

| Role | Color | Hex target |
| --- | --- | --- |
| Deep foliage | Forest teal | `#244E4A` |
| Mid foliage | Moss green | `#6F864A` |
| Highlight foliage | Lichen | `#B8B96B` |
| Paths and wood | Warm ochre | `#B77A43` |
| Warm accent | Dusty coral | `#C96F57` |
| Water | Lake blue | `#3F8390` |
| Cool shadow | Lavender slate | `#62647B` |
| Paper and light | Warm cream | `#F1E3BC` |
| Night value | Deep blue-green | `#183C43` |

These are targets rather than flat fills. Production assets may vary hue and
value through painted texture while remaining within the same family.

## Lighting and atmosphere

- Daylight is warm and diffuse, with soft cool shadows.
- Night uses a blue-green overlay rather than pure black.
- Windows, lanterns, and campfires provide small pools of amber light.
- Weather effects should change mood without obscuring characters.
- Water, leaves, smoke, flowers, and lights may use subtle looped motion to
  make an otherwise static scene feel inhabited.

## Interaction readability

- Interactive props get a small motion, glint, or nearby agent gaze—not a
  permanent glowing outline.
- Social groups should naturally form circles or arcs with visible gaps.
- Emotes appear as small pictograms and disappear quickly.
- Dialogue bubbles are short and secondary to visible behavior.
- Important events may briefly alter environment animation, lighting, or crowd
  direction.

## Production constraints

- Design first for a desktop web canvas, then validate spectator readability on
  mobile.
- Author assets at 2x their intended display size.
- Keep source layers for characters, shadows, accessories, and handheld props
  separate.
- Export production sprites as lossless PNG or WebP atlases.
- Treat the concept image as reference only; redraw production-ready tiles and
  sprites on a consistent grid and modular rig.
- Keep simulation state independent from animation state.

## Originality constraints

- Do not copy Cursor Camp characters, cursor avatars, map composition, logo,
  props, secrets, or identifiable locations.
- Do not imitate a named living artist or a specific commercial game's style.
- Contributors must provide provenance and license information for every asset.
- Generated or externally sourced assets require human review before inclusion.

## Open-source asset policy

- Project-owned artwork should default to CC BY 4.0 unless a future repository
  policy chooses a different license.
- Third-party assets must live in an asset manifest with creator, source URL,
  license, and modification notes.
- CC0 assets are acceptable for prototypes and generic support elements.
- Assets with unknown, noncommercial, or no-derivatives terms are not accepted.
- The Agentown name and official logo are not automatically granted under the
  artwork license.

## MVP art budget

The first playable village should remain intentionally small:

- One village map
- Five enterable or interactive locations
- Three base character families
- Six launch residents
- Twenty reusable environment props
- Eight emotes
- Seven core character animations
- Day, evening, and night lighting states
- One weather state after the clear-weather version is stable

## Acceptance checklist

An MVP scene is ready when:

- Six residents remain recognizable without name labels.
- Current activities are understandable at normal game zoom.
- The palette still reads coherently in day and night states.
- A screenshot looks handmade rather than assembled from unrelated asset packs.
- Interactive objects are discoverable without persistent UI markers.
- All included assets have recorded provenance and compatible licenses.
