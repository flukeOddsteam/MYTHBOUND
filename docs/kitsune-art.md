# Kitsune art notes

The three reference paintings were made with the built-in image generation tool using transparent output. Stage 1 was generated from the prompt below; stages 2 and 3 used the previous painting as a visual reference. The selected stage 3 was traced into eight visible tails and a ninth painted tail was rotated behind the fan in `scripts/prepare-kitsune.py`. Three teal effects were extracted from the first reference and arranged as separate foxfire and aura layers. The preparation script also traces the head, body and eyes and paints a closed eye alternate.

## Prompts

### Stage 1

Use case: stylized-concept. Asset: original 2D fantasy game creature source illustration, Kitsune stage 1, a small magical fox with exactly ONE tail. Square 1024 canvas, full body, three-quarter view facing LEFT, centered with generous 10% margins. Clean cel-shaded fantasy illustration, bold readable shapes, crisp dark plum outlines, 3-4 flat tones per material, warm ivory fur, burnt orange and vermilion markings, dark plum paws, teal blue spirit accents. Light from top left. Ears, face and eyes clearly separated, tail extends to the right with a clear silhouette and minimal overlap with body. No ground plane, no shadow beneath, no background, transparent alpha. No text, no border, no logo. Original design, elegant folkloric fox, not based on any existing game character.

### Stage 2

Edit the reference into Kitsune evolution stage 2. Preserve the exact fox character design, three-quarter view facing LEFT, ivory fur, vermilion markings, dark plum paws, teal accents and red rope and gold bell accessory. Same clean cel shaded fantasy illustration style, crisp dark plum outlines and top-left lighting. Show the entire fox, centered on a square transparent canvas with 8% margin. Replace the single tail with exactly THREE distinct large fluffy tails, fanned to the right with individually readable tips and minimal overlap. Keep the pose and head design close to reference. Remove all floating wisps and orbs; they will be separate effects. No ground, no shadow, no background, no text or border.

### Stage 3

Edit this exact Kitsune character into its final stage 3. Preserve the exact fox head, proportions, pose, three-quarter LEFT facing view, ivory fur, vermilion markings, dark plum paws, red rope and gold bell, teal scarf, and crisp cel-shaded fantasy illustration style with top-left lighting. Replace three tails with exactly NINE distinct large fluffy tails fanned out on the right, arranged like a layered fan with nine individually visible pointed tips. Expand the fan to fit while keeping the full fox centered on a square transparent canvas with generous margins. No floating orbs or flames outside the tails; effects will be separate parts. No ground, no shadow, no background, no text or border.

The follow-up requested two more visible tips. The selected result still needed the manual ninth tail described above.

## Editing

The PNG part files and manifest are the primary inputs. To regenerate the traced parts from the reference paintings, install Pillow in a local Python environment and run `python scripts/prepare-kitsune.py`. This overwrites the prepared part files, so preserve any manual edits first. Then run `npm run pixelize`.

For a flattened input, supply `full.png`, `mask.png` and a manifest with a unique RGB `maskColor` per part. Run `npm run pixelize -- --input=mask`. The eye closure alternate is supplied separately as `eyes-closed.png`.
