import { Feature } from "./feature";

export interface GeoJson {
    name: string;
    type: string;
    features: Feature[];
}