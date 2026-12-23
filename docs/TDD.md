# Technical design
Frontend: static ES modules on GitHub Pages; Three.js r128; js-aruco2 2.0.0.
M1 hit test: 2D, crosshair against the marker or practice target.
M2: Node + Colyseus on a separate host over WSS. Each phone estimates its pose from the shared marker (POSIT) and sends pose and fire intents. The server owns ammo, fire rate, rays, damage and score.
Remote play (M3): shared virtual coordinates; no knowledge of real positions.
Accounts and rewards (M4): Firebase Auth and Firestore; rewards written by the server only.
