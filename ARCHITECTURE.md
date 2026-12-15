# Architecture

The Next.js App Router groups the application by its public, dashboard, and admin routes. Server components query the published catalog and authenticated account state. Client components handle puzzle input, notes, account forms, and hosted checkout submission. Tailwind and shadcn-style source components share the visual system. Motion animates stage transitions and honors the browser’s reduced-motion preference.

| Path | Responsibility |
| --- | --- |
| `src/app` | Pages, server-rendered data, and API route handlers |
| `src/components` | Public navigation, gameplay, account screens, and administrative editors |
| `src/auth.ts` | Auth.js credentials and session configuration |
| `src/server` | Mongoose models, access checks, missions, wallet, email, and order fulfillment |
| `src/lib/payments/transactworld` | Provider configuration, hosted form protocol, signatures, token cache, and Inquiry |
| `scripts` | Seed/index setup and scheduled payment reconciliation |
| `tests` | Unit, MongoDB integration, and browser coverage |

New recruits receive a wallet and agent identity in the registration transaction. The stable NextAuth.js release of Auth.js encrypts the session cookie. Each protected server action looks up the account and checks its current role, suspension state, and session version.

The public mission catalog uses MongoDB when configured and includes a built-in catalog for public preview. Guest demo stages are validated on the server and saved in a signed, expiring browser cookie. Premium stages and notes persist in MongoDB.

The payment boundary freezes the package price, currency, and Points in an internal order. TransactWorld hosts checkout. Signed provider callbacks supply a payment reference, followed by authenticated Inquiry. Reconciliation and wallet mutations use MongoDB transactions.

## Original artwork

The built-in imagegen tool produced the original site visuals. The triptych was split into three crops and all four images were converted to WebP for the site.

**Hero prompt**

> Use case: stylized-concept. Website hero image only, wide landscape 3:2, cinematic realistic spy-thriller photography. At the far right x=70%, back view of a lone intelligence operative in an obsidian hooded weatherproof jacket, upper body and silhouette, facing a vast rainy nighttime city and industrial docks seen from a rooftop. Subtle deep blood red edge light around hood, vibrant scattered red neon in the distance, muted cold blue-black atmosphere, black negative space entire left 42% for white overlay typography, absolutely no text or letters. Sophisticated film grading, strong atmospheric depth, detailed realistic wet fabric, rainy mist, red haze strongest on right, city lower in frame, highlights restrained and dark photograph. No guns, no weapons, no masks or goggles, no watermark, no collaging.

**Mission art prompt**

> Use case: stylized-concept. Single landscape triptych contact sheet divided into EXACTLY three equal vertical panels, hard cuts at 1/3 and 2/3, no margins or gutters. Each panel is independent original photoreal cinematic environment for a dark espionage puzzle game. Left third: a distant lone raincoat operative viewed from behind at the end of a cold blue foggy shipyard corridor, crates and overhead industrial lamps. Center third: flooded midnight historical stone passage, an iron cryptographic artifact on a plinth in the foreground, amber lighting. Right third: a nighttime remote communications facility, towering aerial mast with red lights in mountains under storm clouds and red twilight. Moody atmospheric depth, textured realism, no lettering, no logos, no weapons. Compose each subject near the TOP MIDDLE of its third so a wide central crop remains usable. No borders. Premium movie still art direction.

- `public/art/hero.webp`
- `public/art/missing.webp`
- `public/art/cipher.webp`
- `public/art/blackout.webp`

## Operations Nexus artwork

The display typeface, Chakra Petch, is licensed under SIL Open Font License 1.1 in its Fontsource package. The built-in imagegen tool produced two new WebP assets for the redesign. The 2D map stays usable on mobile and when WebGL is unavailable. The optional desktop Three.js hologram loads only when its map is visible and motion is enabled.

- `public/art/operations-nexus.webp`. Use case: stylized-concept. Wide 3:2 cinematic realistic production environment for Mission Noir Operations Nexus, an original futuristic intelligence command center, viewed from eye level. Very deep near-black blue graphite industrial architecture, built-in workstations and low-lit corridors. On the RIGHT two thirds of the shot, a large bright mint-green holographic sphere made of thin triangulated wireframe with a precise concentric circular tactical projector directly underneath on a substantial angular island console, floor lines receding in perspective. A distant wall of understated mission monitors, tiny amber warning light accents. Quiet, credible premium science-fiction production design, hard surfaces and deep shadows, luminous emerald light spills onto black reflective floor, no people or weapons. The LEFT 40% must be dark empty architecture for website headline. Near-black navy and luminous mint teal, small understated orange accents. No signage, no legible words, no titles, no logos, no watermark. It should look like a cinematic high-end live-action movie still with an incredible luminous hologram, not a text-heavy GUI mockup.
- `public/art/sector-grid.webp`. Use case: stylized-concept. Wide landscape for an interactive fictional operations-map background in an intelligence video game. Orthographic straight overhead digital terrain rendering, coastline and estuary on the left, varied land on the right with city streets and finely engraved topographic contour layers, one cluster of mountain ridges top right. Graphite blue black with de-saturated dark slate teal contours and subtle mint accents. Entire map is subdued, low contrast, near-black, and full-bleed to support bright overlay markers. Premium tactical satellite survey art, crisp thin lines and textured terrain, original fictional geography. The image must have no text, numbers, labels, HUD, icons, dots, border, pin markers, military activity, or logos.

## Operations Archive artwork

Three original covers created with the built-in imagegen tool and saved as WebP.

- `public/art/embassy.webp`. Use case: stylized-concept. Landscape 3:2 cinematic videogame mission key art for a fictional intelligence mystery called the Glass Embassy. A striking modern angular glass diplomatic conservatory, front exterior at blue hour, elegant steel framing and enormous glowing frosted windows, soft electric mint and pale ice reflections on wet black stone, small amber safety lights, a suggestion of silhouettes far away only if needed. Building is the central subject, readable as a small wide game card. Rich navy blacks, deep cinematic contrast with restrained teal highlights, practical architectural lighting, photorealistic stealth-thriller film still, credible architectural detail, no logos, no text, no legible signs, no watermark, no weapons, no destruction.
- `public/art/dispatch.webp`. Use case: stylized-concept. Landscape 3:2 cinematic game mission cover for a fictional intelligence mystery called The Midnight Dispatch. An elegant dark night train rests at an empty art-deco station terminal, dramatic low perspective with an amber-lit carriage window and a sealed dispatch pouch on a bench in the near foreground, rails vanish into cobalt shadows, refined cinematic mist and orange sodium lights. Clean, readable centered composition, premium photoreal original stealth-thriller atmosphere, high detail and deep navy with burnt amber. No people, no text, no legible signs, no logos, no watermark, no weapons.
- `public/art/observatory.webp`. Use case: stylized-concept. Landscape 3:2 cinematic game mission artwork for a fictional case called The Silent Observatory. A remote monumental astronomical observatory dome and telescope slit, perched on a stone ridge above a sea of midnight clouds, enormous star field and a pale aurora overhead. Deep indigo blues, subtle violet atmosphere, tiny warm amber lights at the dome, crisp moonlit snow against dark cliff edges. Make the dome a clearly legible centered silhouette for a wide thumbnail. Photoreal original premium spy thriller, understated cinematic realism, no signage, letters, logos, watermark, weapons, or people.

## Field reconnaissance hero

The built-in imagegen tool created the original full-bleed hero artwork. The image uses responsive WebP delivery through Next.js Image.

- `public/art/nexus-field-recon.webp`. Create one original wide 3:2 cinematic photorealistic premium espionage game website background for Mission Noir, no UI or text in the art. Scene: Rainy blue-hour dusk above a dark fictional industrial harbor city, viewed from a dramatic rooftop. In the RIGHT half, a single stylish field operative shown from the back in an architectural charcoal raincoat and close-fitting hood, calm and observant, standing against a railing. Subject is a prominent waist-up silhouette with beautiful edge-lit wet fabric and teal reflections; place their head at about 71% across and 30% down, fully visible. Far below is a layered harbor full of mist and small warm amber lights, surrounded by blue-black buildings and a few cables. Through the fog, one wide far-away teal surveillance light cuts diagonally across the midground, birds-eye city lights and a low cloud ceiling. The RIGHT 65% is visually detailed and dramatic. The LEFT 36% remains very dark, low-contrast atmospheric negative space suitable as a background for a large white website headline, without a visible hard boundary. Industrial teal and the faint warmth of orange harbor lights on a shadowy deep midnight navy palette. Expensive live-action spy thriller production still, restrained color, rich texture, realistic water reflections, beautiful controlled chiaroscuro. Wide composition, detail in highlights but intentionally dark, with useful center-right crop on mobile. No characters other than the single operative. Absolutely no logos, title, typography, letters, patches, symbols, fake HUD, guns, violence, fantasy armor, or watermarks.
