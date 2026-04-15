import { FeatureProperties } from "./feature-properties";
import { Geometry } from "./geometry";

export interface Feature {
    type: string;
    properties: FeatureProperties;
    geometry: Geometry;
}