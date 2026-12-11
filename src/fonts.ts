import {loadFont as loadInter} from "@remotion/google-fonts/Inter";
import {loadFont as loadJetBrainsMono} from "@remotion/google-fonts/JetBrainsMono";

export const inter = loadInter("normal", {
  weights: ["400", "600", "700", "800"],
  subsets: ["latin"],
});

export const jetBrainsMono = loadJetBrainsMono("normal", {
  weights: ["400", "700", "800"],
  subsets: ["latin"],
});
