# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Walk-up visitors at a fair. Adults and children stop at the booth, stand in front of a camera and play one 60-second session with their hands. They may be strangers to the tradition and to the kiosk, and may not read much English, so the text must work in short bursts.

## Product Purpose

A touchless puppet kiosk. Visitors move two Kathputli puppets, a man and a lady, by opening and closing their hands and pinching, in front of a camera. The product exists to give each visitor a fun, memorable puppet show they make themselves. Success for one session means the visitor plays the whole 60 seconds, learns the moves and enjoys the show.

## Positioning

Open. The product's mechanism is clear (hand tracking drives two puppets on a shared stage), but no one has yet confirmed what a neighbouring product could not copy. Record it when the user decides.

## Operating Context

- Runs in a browser, full screen, on a booth display with a camera pointed at the visitor.
- No touch input: visitors use only their hands, seen by the camera.
- Sessions are timed: 60 seconds per visitor, then the stage resets for the next person.
- Background music loops from the first tap, because browsers block autoplay. A sound on/off button sits in the footer.
- Shown at IITF 2026, per the project's own notes.

## Capabilities and Constraints

- Two puppets. Left hand works the man, right hand works the lady. Thumb and little finger move one arm each, middle finger turns the head, ring finger bends the waist, and a pinch spins the puppet (see the "Your Fingers" panel).
- A circle dance: open and close a hand three times within 4 seconds, and both puppets walk round each other and return to their places.
- Seven interface languages: English, Hindi, Marathi, Gujarati, Bengali, Tamil and Punjabi. Languages are chosen from the footer.
- Built with Vite and TypeScript. The stage is a 3D scene (Three.js). Hand tracking needs a camera.
- Terminology: "puppet", "session", "the stage", "the finger guide". Use the English words in code and copy.

## Brand Commitments

- Name: Kathputli (the spelling in the page title). The project folder and CLAUDE.md use "Katputli"; the user has not yet said which is the brand spelling for every surface. Open until confirmed.
- Tone: playful and warm, traditional without being solemn. Keep the puppet stage as the centre of attention.

## Evidence on Hand

- Puppet artwork and painted textures in `src/puppetArt.ts`.
- Background music recorded by the user, at `public/audio/loop.mp3`.
- Stage backdrop art in `public/stage/`, baked by `blender/post_stage.py`.
- Absent, and must not be invented: visitor numbers, testimonials, press, prices, sponsor logos, and any claim about the tradition beyond what the user supplies.

## Product Principles

- The visitor is the performer. Every control must answer the visitor's own hand.
- A session is short and self-contained, so the next visitor can start at once.
- Show the tradition in motion, not in long text.
- Every interface language should read as a first-class choice, not a translation afterthought.

## Accessibility & Inclusion

- Visitors may not read English. Text must be short and readable at a distance.
- Keyboard can start the session from the Play button and reach the footer controls; the focus ring must always show.
- Respect the reduced-motion setting for decorative animation.
