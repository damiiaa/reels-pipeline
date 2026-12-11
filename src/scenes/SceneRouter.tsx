import React from "react";
import {COLORS, FONT_MONO} from "../lib/tokens";
import {Stage} from "./Stage";
import {HookScene} from "./HookScene";
import {ProblemScene} from "./ProblemScene";
import {SecretScene} from "./SecretScene";
import {TwistScene} from "./TwistScene";
import {CloseScene} from "./CloseScene";

/** id d'escena del storyboard → component. Les escenes noves de la Fase 2 s'afegeixen aquí. */
export const SceneRouter: React.FC<{id: string}> = ({id}) => {
  switch (id) {
    case "hook":
      return <HookScene />;
    case "problem":
      return <ProblemScene />;
    case "secret":
      return <SecretScene />;
    case "twist":
      return <TwistScene />;
    case "close":
      return <CloseScene />;
    default:
      return (
        <Stage label={id.toUpperCase()}>
          <div style={{position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontSize: 48, color: COLORS.muted}}>
            escena «{id}» sense implementar
          </div>
        </Stage>
      );
  }
};
