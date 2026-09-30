import { loadFont as loadFredoka } from "@remotion/google-fonts/Fredoka";
import { loadFont as loadNunito } from "@remotion/google-fonts/Nunito";

// Loading is awaited by Remotion via delayRender inside @remotion/google-fonts.
const fredoka = loadFredoka("normal", { weights: ["500", "600", "700"], subsets: ["latin"] });
const nunito = loadNunito("normal", { weights: ["500", "700", "800"], subsets: ["latin"] });

export const DISPLAY = `${fredoka.fontFamily}, "Fredoka", sans-serif`;
export const BODY = `${nunito.fontFamily}, "Nunito", sans-serif`;
