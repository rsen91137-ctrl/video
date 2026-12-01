// Minimal stand-in for the verse-1 phone scene (13.0-19.9 s), owned by the phone builder.
import React from "react";
import { AbsoluteFill } from "remotion";
import { C } from "./theme";

export const PhoneScene: React.FC = () => <AbsoluteFill style={{ background: C.purple }} />;
