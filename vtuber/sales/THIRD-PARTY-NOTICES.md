# Third-party notices: Aiko Studio (bonus app)

Include this file in every ZIP that contains the Aiko Studio app.
The Miyu model itself contains no third-party assets.

Aiko Studio is built with these open-source libraries. Their licenses allow commercial
redistribution, provided the license notices stay with the software:

| Library | Version | License |
|---|---|---|
| three.js | 0.169.0 | MIT |
| @pixiv/three-vrm | 3.6.0 | MIT |
| React / React DOM | 18.3.1 | MIT |
| MediaPipe Tasks Vision (`@mediapipe/tasks-vision`) | 0.10.18 | Apache-2.0 |
| ws (optional bridge server) | 8.23.0 | MIT |

The full license texts are in each package's `LICENSE` file under `node_modules/`.
When you ship a built copy (`dist/`), copy those LICENSE files into an `AikoStudio/licenses/` folder.

The face-tracking model (`face_landmarker.task`) is downloaded from Google at runtime and is not bundled.
If you choose to bundle it, check Google's MediaPipe model terms first.
