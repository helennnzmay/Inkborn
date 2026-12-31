
# Inkborn · 墨生

*In a world painted in ink, your hands hold the power to rewrite fate. Form ancient hand seals, cast spells, and shape your own story.*

[🎮 Play Now](https://helennnzmay.github.io/Inkborn/)

## Overview

Inkborn is an interactive fantasy game inspired by traditional Chinese ink-wash painting and Xianxia mythology.

Instead of relying solely on conventional keyboard and mouse controls, players perform hand seals in front of a webcam to cast spells, engage in combat, and explore a branching narrative.

The project combines computer vision, gesture-based interaction, procedural graphics, and interactive storytelling.

## Key Features

- Real-time webcam-based hand tracking
- Gesture recognition and hand-seal combinations
- Interactive spellcasting and combat
- Procedural ink-wash effects and particle animations
- Branching narratives and player choices
- Interactive gesture tutorials
- Keyboard controls as a camera-free alternative
- Immersive visual and audio feedback

## Technical Implementation

### Computer Vision & Gesture Recognition

- MediaPipe Hand Landmarker for real-time hand landmark detection
- Geometric gesture classification using landmark distances and joint angles
- Temporal smoothing to improve recognition stability
- Gesture sequence matching for spell activation
- GPU and CPU processing fallback

### Graphics & Animation

- HTML5 Canvas for real-time rendering
- Procedural ink effects and particle systems
- Dynamic visual feedback for gesture-based interactions

### Game Architecture

- Event-driven gameplay logic
- Modular JavaScript architecture
- Branching narrative management
- Game state management and progress persistence

## Tech Stack

- JavaScript
- HTML5 & CSS3
- Canvas API
- MediaPipe
- Web Camera API

## Project Structure

| File / Directory | Purpose |
| --- | --- |
| index.html | Main application entry |
| assets/ | Game assets |
| css/ | Visual styling |
| js/app.js | Core application and game state |
| js/gesture.js | Hand tracking and gesture recognition |
| js/ink.js | Procedural ink rendering and visual effects |
| js/spells.js | Spellcasting mechanics |
| js/story.js | Narrative and branching story logic |
| js/audio.js | Audio management |
| vendor/ | Third-party libraries and hand tracking model |

## Design Motivation

Inkborn explores how computer vision can transform natural human movements into meaningful digital interactions.

The project reimagines traditional fantasy spellcasting through gesture-based interfaces, connecting computational techniques with cultural aesthetics and interactive experiences.

## Development Approach

This is an independent AI-assisted development project focused on creative computing, rapid prototyping, interaction design, and iterative testing.

Hand landmark detection uses a pretrained MediaPipe model, while gesture interpretation and gameplay mechanics are implemented through geometric rules and application logic.

## How to Play

1. Open the live demo in a modern web browser.
2. Allow camera access for gesture-based gameplay.
3. Follow the in-game tutorial to learn hand seals.
4. Combine gestures to cast spells and explore the story.

Keyboard controls are also available for players without a webcam.

## Author

**Helen (Hengxuan) Zhou**

Statistics and Machine Learning  
Carnegie Mellon University

Independent Project · December 2026
