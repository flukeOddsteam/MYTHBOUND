# Five additional Mythlings

Each family began as a transparent three-stage strip generated with the built-in image generation tool. The selected reference strips live in `art/source/<id>/reference/stages.png`. Each stage has its own aligned 1024×1024 part PNGs, full composite, mask, and manifest.

The shared prompt requested three separate left-facing, three-quarter creature paintings on a transparent landscape strip, with top-left lighting, clean flat cel shading, plum contours, generous gutters, no text or backdrop, and one complete juvenile, adolescent, and adult pose. The species directions are below.

| ID | Species direction | Parts traced for motion |
| --- | --- | --- |
| `naga` | Thai and Lao Phaya Nak. Jade and cerulean scales, pointed golden crests, coiled body, and exactly 1, 3, and 7 separately visible heads. | Each crested head and its neck, plus the tail |
| `garuda` | Thai and Indian Garuda. Deep red chick, young bird, and crowned bird warrior with dark blue shadows and gold trim. | Wings, head, and tail |
| `kappa` | Japanese Kappa. Mint and moss tones, turtle shell, ochre beak, dark hair, and blue head dish across three ages. | Shell, head, hair fringe, and dish water |
| `bennu` | Egyptian Bennu inspired firebird, with a heron silhouette, vermilion and gold feathers, and five adult tail plumes. The English selector displays Phoenix / Bennu. | Wings, head, crest flame, and individual tail plumes |
| `qilin` | Chinese deer-dragon from fawn to adult, with jade scales, crimson mane, gold antlers and hooves, and hanging whiskers. | Head, mane, tail, and whiskers |

To retrace from the references, run `python scripts/prepare-mythlings.py` with Pillow installed. This replaces the prepared source files. Then run `npm run pixelize` to regenerate the atlases. The converter fits eight additional OKLab colors while retaining Kitsune's 24 palette entries. Each atlas uses the same 32-color palette, including the colors for the eye stamps and blink poses.

The 96 px battle and 32 px follower exports use the same aligned source parts and animation recipes. Follower exports use the painted viewing angle. The separate legacy studio includes the original code-drawn directional follower previews.
