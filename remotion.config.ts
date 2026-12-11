import {Config} from "@remotion/cli/config";

// Qualitat final: PNG evita banding en degradats foscos; CRF 16 + 320 kbps.
Config.setVideoImageFormat("png");
Config.setCrf(16);
Config.setAudioBitrate("320k");
Config.setPixelFormat("yuv420p");
Config.setOverwriteOutput(true);
// Necessari perquè @remotion/three (WebGL) es renderitzi correctament
Config.setChromiumOpenGlRenderer("angle");
