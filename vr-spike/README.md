# Albamen ve Lara — Browser VR Demo

Open: `https://albaspace.com.tr/vr-spike/`

The page uses WebXR `immersive-vr` and hand tracking. On Meta Quest, open it in Quest Browser, allow the page to load, enable hand tracking in the headset if needed, then press **Войти в VR**. Pinch with thumb and index finger near the cube to grab it.

Three.js `0.181.0` is downloaded into `vendor/` by `get-vendor.sh` during the Cloudflare deployment workflow. The site serves these files locally; the service worker caches the complete demo for subsequent offline launches.
