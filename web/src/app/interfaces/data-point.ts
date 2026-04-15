/* eslint-disable @typescript-eslint/no-explicit-any */
import { LngLat } from "@maptiler/sdk";

export interface DataPoint {
    category: string;
    id: any;
    score: any;
    manpower: any;
    lngLat: LngLat
}