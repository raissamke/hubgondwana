# Gondwana Hub

Create a web application for an internal learning platform called 'Trilha de Aprendizagem Gondwana'. The design should be modern, gamified, and responsive.

1. Color Palette and Style:

Main background color: Dark Blue (#143945)

Accent/Action color: Rust/Orange (#a2452a)

Text, panels, and contrast colors: Pale Yellow (#edcf9a) and Light Blue/Grey (#8da6ad).

Style: Elegant dark mode, with rounded corners (border-radius), soft shadows, and a gamified look.

2. Application Structure: The app must have two main screens:

Screen 1 (Login): A clean, centered screen with the title 'Trilha de Aprendizagem Gondwana' and a large, prominent 'Sign in with Google' button.

Screen 2 (Main Platform): After login, the user goes to the learning interface, following a Sidebar and Main Content Area layout.

3. Sidebar (Left):

Must list the content organized by 'Modules' (e.g., Gondwana Module, Tools Module, Sales Module).

Inside each module, there is a list of videos/lessons.

Visual gamification in the list:

Already watched videos must have a green 'Check' icon.

The current video must be highlighted.

Future (locked) videos must have reduced opacity and display a Padlock icon next to the name.

4. Main Area (Center/Right - Where the lesson happens): When a user clicks on an unlocked lesson, the main area should display from top to bottom:

Lesson title (large size, color #edcf9a).

A paragraph of descriptive text about what will be learned.

A large video container (use a placeholder simulating a YouTube player).

A supplementary materials section with a 'Download PDF' button.

UI Rule: A large 'Next Video' button (#a2452a) at the bottom of the page, but build it with the logic of being initially hidden or disabled (simulating that it only appears when the video ends).

5. Interactions and Effects (Gamification):

Create a 'Simulate video end' button (just for me to test the UI). When clicked:

The 'Next Video' button appears/becomes enabled.

A toast notification pops up saying: '🎉  Parabéns, nova fase liberada!'.

In the sidebar, the next video loses the padlock and becomes clickable.

Integrate the 'canvas-confetti' library (or similar). When the user finishes the last lesson of the last module, trigger a confetti rain on the screen."

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://hubgondwana.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ac904198-b418-4bb0-9dbf-19bcef4cf92a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
