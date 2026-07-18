src/assets — bundled images (optional)
=======================================

Use this folder only if you want an image processed by Vite's build
(hashed filename, inlined if small). Import it in a component:

  import logo from '../assets/logo.png'
  <img src={logo} alt="Kalanilayam" />

For the home page logo/flyer, prefer client/public/assets/ instead
(referenced as /assets/logo.png and /assets/flyer.jpg) — no import or
rebuild needed, just drop the file in and refresh.
